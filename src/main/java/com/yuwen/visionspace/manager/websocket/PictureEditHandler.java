package com.yuwen.visionspace.manager.websocket;

import cn.hutool.json.JSONUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.module.SimpleModule;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import com.yuwen.visionspace.manager.websocket.disruptor.PictureEditEventProducer;
import com.yuwen.visionspace.manager.websocket.lease.PictureEditLeaseManager;
import com.yuwen.visionspace.manager.websocket.lease.PictureEditLeaseCoordinator;
import com.yuwen.visionspace.manager.websocket.model.PictureEditActionEnum;
import com.yuwen.visionspace.manager.websocket.model.PictureEditRequestMessage;
import com.yuwen.visionspace.manager.websocket.model.PictureEditMessageTypeEnum;
import com.yuwen.visionspace.manager.websocket.model.PictureEditResponseMessage;
import com.yuwen.visionspace.manager.websocket.monitor.PictureEditMonitor;
import com.yuwen.visionspace.model.entity.User;
import com.yuwen.visionspace.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import jakarta.annotation.Resource;
import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 图片编辑 WebSocket 处理器。
 *
 * <p>编辑权由跨实例共享的租约决定（{@link PictureEditLeaseManager}），
 * 租约绑定到具体连接：同一用户的另一个标签页关闭不会误释放；
 * 过期接管后，旧连接的迟到消息与迟到断开事件既不能继续写入，
 * 也不能释放新持有者的租约。每条编辑消息经过
 * {@link WsEditAccessChecker} 复核会话与当前权限，授权不再只看握手。
 */
@Component
@Slf4j
public class PictureEditHandler extends TextWebSocketHandler {

    /** 默认租约期限：客户端按此节奏续期，服务端超时未续即视为失效。 */
    private static final Duration DEFAULT_LEASE_TTL = Duration.ofSeconds(30);

    private final Duration leaseTtl;

    public PictureEditHandler(@org.springframework.beans.factory.annotation.Value("${vision-space.websocket.lease-ttl-seconds:30}") long leaseTtlSeconds) {
        this.leaseTtl = leaseTtlSeconds > 0 ? Duration.ofSeconds(leaseTtlSeconds) : DEFAULT_LEASE_TTL;
    }

    /**
     * 续期任务读取的期限。
     */
    public Duration leaseTtl() {
        return leaseTtl;
    }

    /**
     * 遍历本实例上仍打开并持有租约的连接，供续期兜底任务使用。
     */
    public void forEachActiveLease(java.util.function.BiConsumer<Long, String> action) {
        pictureSessions.forEach((pictureId, sessions) -> {
            try {
                String holder = leaseManager.holderSessionId(pictureId).orElse(null);
                if (holder == null) {
                    return;
                }
                for (WebSocketSession session : sessions) {
                    if (session.isOpen() && session.getId().equals(holder)) {
                        if (!accessChecker.check(session.getAttributes()::get, pictureId).allowed()) {
                            monitor.onAuthRejection();
                            revokeLeaseOf(pictureId, holder);
                            sendError(session, "编辑权限已失效，请重新连接", true);
                            session.close(CloseStatus.POLICY_VIOLATION);
                            break;
                        }
                        action.accept(pictureId, holder);
                        break;
                    }
                }
            } catch (Exception e) {
                // 校验失败不续租，等待 TTL；一张图片的故障不影响其他连接。
                monitor.onProcessingFailure();
                log.warn("校验在线编辑租约失败: pictureId={}", pictureId, e);
            }
        });
    }

    private final ObjectMapper objectMapper;

    {
        objectMapper = new ObjectMapper();
        SimpleModule module = new SimpleModule();
        module.addSerializer(Long.class, ToStringSerializer.instance);
        module.addSerializer(Long.TYPE, ToStringSerializer.instance);
        objectMapper.registerModule(module);
    }

    @Resource
    private UserService userService;

    @Resource
    @Lazy
    private PictureEditEventProducer pictureEditEventProducer;

    @Resource
    private PictureEditLeaseManager leaseManager;

    @Resource
    private PictureEditLeaseCoordinator leaseCoordinator;

    @Resource
    private PictureEditMonitor monitor;

    @Resource
    private WsEditAccessChecker accessChecker;

    @Resource
    @Lazy
    private PictureEditBroadcastBus broadcastBus;

    // 保存所有连接的会话，key: pictureId, value: 用户会话集合
    private final Map<Long, Set<WebSocketSession>> pictureSessions = new ConcurrentHashMap<>();

    /** 单条入站消息上限（字节）：协议只有 type/editAction 两字段，超限直接拒绝不解析。 */
    private static final int MAX_PAYLOAD_BYTES = 8192;

    /** EDIT_ACTION 入口令牌桶：容量与补充速率。缩放/旋转按钮的合法节奏远低于此，线速洪泛在此被廉价丢弃。 */
    private static final double EDIT_ACTION_BUCKET_CAPACITY = 120;
    private static final double EDIT_ACTION_REFILL_PER_SECOND = 60;

    /** 每连接最近入站时间（nanoTime）：心跳闲置检测依据。 */
    private final Map<String, Long> lastInboundNanos = new ConcurrentHashMap<>();

    /** 每连接 EDIT_ACTION 令牌桶。 */
    private final Map<String, TokenBucket> editActionBuckets = new ConcurrentHashMap<>();

    /** 简单同步令牌桶：synchronized 保证并发消息下额度记账一致，入队前 O(1) 判定。 */
    private static final class TokenBucket {
        private double tokens;
        private long lastRefillNanos;

        TokenBucket(double capacity, long nowNanos) {
            this.tokens = capacity;
            this.lastRefillNanos = nowNanos;
        }

        synchronized boolean tryAcquire(long nowNanos) {
            double elapsedSeconds = (nowNanos - lastRefillNanos) / 1_000_000_000.0;
            tokens = Math.min(EDIT_ACTION_BUCKET_CAPACITY, tokens + elapsedSeconds * EDIT_ACTION_REFILL_PER_SECOND);
            lastRefillNanos = nowNanos;
            if (tokens >= 1.0) {
                tokens -= 1.0;
                return true;
            }
            return false;
        }
    }

    /**
     * 连接建立成功
     */
    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        if (session instanceof org.springframework.web.socket.adapter.standard.StandardWebSocketSession standard) {
            // Tomcat 的同步发送也有期限，慢接收者不能永久占住消费/广播线程。
            standard.getNativeSession().getUserProperties()
                    .put("org.apache.tomcat.websocket.BLOCKING_SEND_TIMEOUT", 5000L);
        }
        User user = (User) session.getAttributes().get("user");
        Long pictureId = (Long) session.getAttributes().get("pictureId");
        lastInboundNanos.put(session.getId(), System.nanoTime());
        editActionBuckets.put(session.getId(), new TokenBucket(EDIT_ACTION_BUCKET_CAPACITY, System.nanoTime()));
        pictureSessions.compute(pictureId, (id, sessions) -> {
            if (sessions == null) sessions = ConcurrentHashMap.newKeySet();
            sessions.add(session);
            return sessions;
        });
        PictureEditResponseMessage welcome = PictureEditMessages.welcome(session.getId());
        synchronized (session) {
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(welcome)));
        }
        // 构造响应，发送加入编辑的消息通知
        PictureEditResponseMessage pictureEditResponseMessage = PictureEditMessages.info(
                PictureEditMessages.joined(user.getUserName()), userService.getUserVO(user));
        // 广播给所有用户
        broadcastToPicture(pictureId, pictureEditResponseMessage);
        // 新标签需要获知已有编辑者，否则 UI 会错误显示可进入编辑。
        synchronized (session) {
            var holder = leaseManager.currentLease(pictureId);
            if (holder.isPresent()) {
                PictureEditResponseMessage state = PictureEditMessages.holder(
                        holder.get().sessionId(),
                        userService.getUserVO(userService.getById(holder.get().userId())));
                session.sendMessage(new TextMessage(objectMapper.writeValueAsString(state)));
            }
        }
    }

    /**
     * 收到前端发送的消息，转发到 Disruptor 队列（背压由生产者控制）。
     */
    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        monitor.onReceived();
        lastInboundNanos.put(session.getId(), System.nanoTime());
        if (message.getPayloadLength() > MAX_PAYLOAD_BYTES) {
            monitor.onInvalidMessage();
            sendError(session, "消息过长");
            return;
        }
        // 获取消息内容，将 JSON 转换为 PictureEditRequestMessage
        PictureEditRequestMessage pictureEditRequestMessage;
        try {
            pictureEditRequestMessage = JSONUtil.toBean(message.getPayload(), PictureEditRequestMessage.class);
        } catch (Exception e) {
            // 损坏消息只影响当前连接的错误反馈，不进队列、不中断其他消息
            monitor.onInvalidMessage();
            sendError(session, "消息格式错误");
            return;
        }
        // 心跳：只更新存活时间并回 PONG，不进队列、不触发任何编辑语义
        if (PictureEditMessageTypeEnum.PING.getValue().equals(pictureEditRequestMessage.getType())) {
            try {
                synchronized (session) {
                    session.sendMessage(new TextMessage(objectMapper.writeValueAsString(PictureEditMessages.pong())));
                }
            } catch (Exception e) {
                log.warn("发送心跳响应失败: sessionId={}", session.getId(), e);
            }
            return;
        }
        // EDIT_ACTION 是扇出放大面（每条触发逐接收者复核+同步发送）：入口令牌桶超限直接丢弃，
        // 不回错（洪泛时逐条回错本身也是写放大）。ENTER/EXIT 豁免，保证通道可用性语义不变。
        if (PictureEditMessageTypeEnum.EDIT_ACTION.getValue().equals(pictureEditRequestMessage.getType())) {
            TokenBucket bucket = editActionBuckets.computeIfAbsent(session.getId(),
                    id -> new TokenBucket(EDIT_ACTION_BUCKET_CAPACITY, System.nanoTime()));
            if (!bucket.tryAcquire(System.nanoTime())) {
                return;
            }
        }
        // 从 Session 属性中获取到公共参数
        User user = (User) session.getAttributes().get("user");
        Long pictureId = (Long) session.getAttributes().get("pictureId");
        // 生产消息到 Disruptor 环形队列（满时拒绝并反馈，不阻塞 IO 线程）
        pictureEditEventProducer.publishEvent(pictureEditRequestMessage, session, user, pictureId);
    }

    /**
     * 关闭入站闲置超限的连接（半开检测）：TCP 静默死亡后容器可能迟迟不察觉，
     * 无入站心跳即主动关闭，走正常关闭清理（释放租约、移除会话），
     * 使「断线租约按 TTL 过期接管」的故障转移承诺真正成立。
     * 由续期任务周期调用。
     */
    public void closeIdleSessions(Duration idleTimeout) {
        long now = System.nanoTime();
        long timeoutNanos = idleTimeout.toNanos();
        pictureSessions.forEach((pictureId, sessions) -> {
            for (WebSocketSession session : sessions) {
                Long last = lastInboundNanos.get(session.getId());
                if (last == null || now - last <= timeoutNanos || !session.isOpen()) {
                    continue;
                }
                try {
                    log.info("协作连接入站闲置超限，关闭连接: sessionId={}, pictureId={}", session.getId(), pictureId);
                    session.close(CloseStatus.GOING_AWAY);
                } catch (Exception e) {
                    log.warn("关闭闲置协作连接失败: sessionId={}", session.getId(), e);
                }
            }
        });
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        log.warn("协作连接传输错误，主动关闭: sessionId={}", session.getId(), exception);
        try {
            session.close(CloseStatus.SERVER_ERROR);
        } catch (Exception e) {
            log.warn("传输错误后关闭连接失败: sessionId={}", session.getId(), e);
        }
    }

    /**
     * 进入编辑状态（Disruptor 消费线程调用，已经过访问复核）
     */
    public void handleEnterEditMessage(PictureEditRequestMessage pictureEditRequestMessage, WebSocketSession session, User user, Long pictureId) throws IOException {
        if (!session.isOpen()) {
            return;
        }
        String token = java.util.UUID.randomUUID().toString() + java.util.UUID.randomUUID();
        PictureEditLeaseManager.LeaseAcquireResult result;
        try {
            result = leaseCoordinator.acquire(pictureId, session.getId(), user.getId(), leaseTtl, token);
        } catch (RuntimeException e) {
            leaseManager.release(pictureId, session.getId());
            throw e;
        }
        if (result.acquired() && !session.isOpen()) {
            leaseManager.release(pictureId, session.getId());
            return;
        }
        if (result.acquired() && !accessChecker.check(session.getAttributes()::get, pictureId).allowed()) {
            leaseManager.release(pictureId, session.getId());
            monitor.onAuthRejection();
            sendError(session, "编辑权限已失效，请重新连接", true);
            return;
        }
        if (!result.acquired()) {
            monitor.onLeaseConflict();
            PictureEditResponseMessage pictureEditResponseMessage =
                    PictureEditMessages.editingToo(userService.getUserVO(user));
            synchronized (session) {
                session.sendMessage(new TextMessage(objectMapper.writeValueAsString(pictureEditResponseMessage)));
            }
            return;
        }
        try {
            PictureEditResponseMessage credential = PictureEditMessages.leaseCredential(token);
            synchronized (session) {
                session.sendMessage(new TextMessage(objectMapper.writeValueAsString(credential)));
            }
        } catch (IOException | RuntimeException e) {
            leaseManager.release(pictureId, session.getId());
            throw e;
        }
        // 构造响应，发送进入编辑的消息通知
        PictureEditResponseMessage pictureEditResponseMessage = PictureEditMessages.enteredEditing(
                session.getId(), user.getUserName(), userService.getUserVO(user));
        // 广播给所有用户
        broadcastToPicture(pictureId, pictureEditResponseMessage);
    }

    /**
     * 处理编辑操作（Disruptor 消费线程调用，已经过访问复核）
     */
    public void handleEditActionMessage(PictureEditRequestMessage pictureEditRequestMessage, WebSocketSession session, User user, Long pictureId) throws IOException {
        String editAction = pictureEditRequestMessage.getEditAction();
        PictureEditActionEnum actionEnum = PictureEditActionEnum.getEnumByValue(editAction);
        if (actionEnum == null) {
            log.warn("无效的编辑动作: {}", editAction);
            monitor.onInvalidMessage();
            sendError(session, "无效的编辑动作");
            return;
        }
        // 构造响应，发送具体操作的通知
        PictureEditResponseMessage pictureEditResponseMessage = PictureEditMessages.editAction(
                session.getId(), user.getUserName(), actionEnum.getText(), editAction,
                userService.getUserVO(user));
        // 广播给除了当前客户端之外的其他用户，否则会造成重复编辑
        if (!broadcastBus.publishEditIfHolder(pictureId, session.getId(), pictureEditResponseMessage)) {
            monitor.onLeaseConflict();
            revokeLeaseOf(pictureId, session.getId());
            sendError(session, "编辑操作未受理，请重新获取编辑权", true);
            return;
        }
        deliverLocally(pictureId, pictureEditResponseMessage, session.getId());
    }


    /**
     * 退出编辑状态（Disruptor 消费线程调用，已经过访问复核）
     */
    public void handleExitEditMessage(PictureEditRequestMessage pictureEditRequestMessage, WebSocketSession session, User user, Long pictureId) throws IOException {
        // 归属验证：只有租约持有连接能退出，旧连接的迟到 EXIT 不影响新租约
        if (!leaseCoordinator.release(pictureId, session.getId())) {
            return;
        }
        // 构造响应，发送退出编辑的消息通知
        PictureEditResponseMessage pictureEditResponseMessage = PictureEditMessages.exitedEditing(
                session.getId(), user.getUserName(), userService.getUserVO(user));
        broadcastToPicture(pictureId, pictureEditResponseMessage);
    }

    /**
     * 关闭连接：只移除当前连接、只释放当前连接持有的租约。
     * 同用户其他标签页不受影响。
     */
    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        // 从 Session 属性中获取到公共参数
        User user = (User) session.getAttributes().get("user");
        Long pictureId = (Long) session.getAttributes().get("pictureId");
        // 只按连接释放租约（归属验证在租约管理器内）
        try {
            if (leaseCoordinator.release(pictureId, session.getId())) {
                PictureEditResponseMessage pictureEditResponseMessage = PictureEditMessages.exitedEditing(
                        session.getId(), user.getUserName(), userService.getUserVO(user));
                broadcastToPicture(pictureId, pictureEditResponseMessage);
            }
        } catch (Exception e) {
            // 关闭路径上的广播失败不阻断会话清理
            monitor.onBroadcastFailure();
            log.warn("关闭连接时广播退出编辑失败: pictureId={}", pictureId, e);
        }
        // 删除会话（pictureId 为空时跳过集合清理，避免 ConcurrentHashMap 空键异常中断清理）
        lastInboundNanos.remove(session.getId());
        editActionBuckets.remove(session.getId());
        if (pictureId != null) {
            pictureSessions.computeIfPresent(pictureId, (id, sessions) -> {
                sessions.remove(session);
                return sessions.isEmpty() ? null : sessions;
            });
        }
        // 通知其他用户，该用户已经离开编辑
        try {
            PictureEditResponseMessage pictureEditResponseMessage = PictureEditMessages.info(
                    PictureEditMessages.left(user.getUserName()), userService.getUserVO(user));
            broadcastToPicture(pictureId, pictureEditResponseMessage);
        } catch (Exception e) {
            monitor.onBroadcastFailure();
            log.warn("关闭连接时广播离开信息失败: pictureId={}", pictureId, e);
        }
    }

    /**
     * 广播给该图片的所有用户（支持排除掉某个 Session）。
     *
     * <p>先扇出到跨实例总线，再本地直发（排除发送者）：总线消息各实例
     * 收到后按 senderSessionId 去重，同一台机器上不会重复。
     */
    private void broadcastToPicture(Long pictureId, PictureEditResponseMessage pictureEditResponseMessage, WebSocketSession excludeSession) {
        if (broadcastBus != null) {
            String senderId = excludeSession != null ? excludeSession.getId() : null;
            broadcastBus.publish(pictureId, senderId, pictureEditResponseMessage);
        }
        deliverLocally(pictureId, pictureEditResponseMessage,
                excludeSession != null ? excludeSession.getId() : null);
    }

    /**
     * 总线订阅端回放：把其他实例扇出的消息投递给本实例会话（排除原发送者）。
     *
     * @return 实际投递的会话数
     */
    public int relayBusMessage(long pictureId, PictureEditBroadcastBus.BusMessage bus) {
        try {
            PictureEditResponseMessage message = objectMapper.readValue(bus.payload(), PictureEditResponseMessage.class);
            return deliverLocally(pictureId, message, bus.senderSessionId());
        } catch (Exception e) {
            monitor.onProcessingFailure();
            log.warn("协作总线消息解析失败: pictureId={}", pictureId, e);
            return 0;
        }
    }

    /**
     * 本地投递（跨实例消息与本地广播共用）。
     */
    private int deliverLocally(Long pictureId, PictureEditResponseMessage pictureEditResponseMessage, String excludeSessionId) {
        Set<WebSocketSession> sessionSet = pictureSessions.get(pictureId);
        if (cn.hutool.core.collection.CollUtil.isEmpty(sessionSet)) {
            return 0;
        }
        // 序列化为 JSON 字符串
        String message;
        try {
            message = objectMapper.writeValueAsString(pictureEditResponseMessage);
        } catch (Exception e) {
            monitor.onProcessingFailure();
            log.error("广播消息序列化失败", e);
            return 0;
        }
        TextMessage textMessage = new TextMessage(message);
        int sent = 0;
        for (WebSocketSession session : sessionSet) {
            // 排除掉的 session（按 id 比较，兼容总线回放）不发送
            if (excludeSessionId != null && session.getId().equals(excludeSessionId)) {
                continue;
            }
            if (!session.isOpen()) {
                // 死会话即时摘除，不再为它支付逐接收者复核成本（关闭回调也会清，这里先行收敛）
                sessionSet.remove(session);
                continue;
            }
            try {
                if (!accessChecker.checkView(session.getAttributes()::get, pictureId).allowed()) {
                    monitor.onAuthRejection();
                    continue;
                }
                synchronized (session) {
                    session.sendMessage(textMessage);
                }
                sent++;
            } catch (Exception e) {
                // 单个接收端失败只影响它自己，不中断其他接收端
                monitor.onBroadcastFailure();
                log.warn("广播到单个会话失败: sessionId={}", session.getId(), e);
            }
        }
        if (sent > 0) {
            monitor.onBroadcastSent(sent);
        }
        return sent;
    }

    private void broadcastToPicture(Long pictureId, PictureEditResponseMessage pictureEditResponseMessage) {
        broadcastToPicture(pictureId, pictureEditResponseMessage, null);
    }

    private void sendError(WebSocketSession session, String text) {
        sendError(session, text, false);
    }

    private void sendError(WebSocketSession session, String text, boolean leaseLost) {
        if (!session.isOpen()) {
            return;
        }
        try {
            PictureEditResponseMessage error = PictureEditMessages.error(text, leaseLost);
            synchronized (session) {
                session.sendMessage(new TextMessage(objectMapper.writeValueAsString(error)));
            }
        } catch (Exception e) {
            log.warn("发送错误消息失败: sessionId={}", session.getId(), e);
        }
    }

    /**
     * 监控桥接：消费端把非法消息、复核拒绝、处理失败计入监控。
     */
    public void noteInvalidMessage() {
        monitor.onInvalidMessage();
    }

    /**
     * 收回指定连接持有的租约（复核拒绝时调用，防止续期任务给无权连接续租）。
     */
    public void revokeLeaseOf(Long pictureId, String sessionId) {
        if (pictureId != null && leaseCoordinator.release(pictureId, sessionId)) {
            PictureEditResponseMessage state = PictureEditMessages.leaseRevoked(sessionId);
            broadcastToPicture(pictureId, state);
        }
    }

    public long activeLocalLeases() {
        java.util.concurrent.atomic.AtomicLong count = new java.util.concurrent.atomic.AtomicLong();
        pictureSessions.forEach((pictureId, sessions) -> leaseManager.holderSessionId(pictureId)
                .filter(holder -> sessions.stream().anyMatch(s -> s.isOpen() && s.getId().equals(holder)))
                .ifPresent(holder -> count.incrementAndGet()));
        return count.get();
    }

    public void noteAuthRejection() {
        monitor.onAuthRejection();
    }

    public void noteProcessingFailure() {
        monitor.onProcessingFailure();
    }
}
