package com.yuwen.visionspace.manager.websocket.lease;

import com.yuwen.visionspace.manager.websocket.PictureEditHandler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.Resource;
import java.time.Duration;

/**
 * 租约续期兜底任务。
 *
 * <p>续期以「连接仍然打开」为前提，按固定节奏把所有仍在线持有者的租约
 * 延长到完整期限。断线、进程崩溃的持有者无法续期，租约按 TTL 自然过期，
 * 其他实例上的连接即可接管——这是跨实例故障转移的核心机制。
 *
 * <p>半开连接（TCP 静默死亡、容器未察觉）仅靠 {@code isOpen()} 判不出来：
 * 本任务同时按入站心跳水位关闭闲置连接（见
 * {@link PictureEditHandler#closeIdleSessions(Duration)}），关闭走正常清理
 * 释放租约，故障转移承诺才真正成立。
 */
@Component
@Slf4j
public class PictureEditLeaseRenewJob {

    @Resource
    private PictureEditLeaseManager leaseManager;

    @Resource
    private PictureEditHandler pictureEditHandler;

    /** 续期间隔（毫秒）。必须 ≤ 租约 TTL 的 1/3，否则在线持有者会在续期到达前先过期。 */
    @Value("${vision-space.websocket.lease-renew-interval-ms:10000}")
    private long renewIntervalMs;

    /** 入站闲置判定（秒）：前端每 15s 发 PING，45s 无任何入站即视为半开连接并关闭。 */
    @Value("${vision-space.websocket.idle-timeout-seconds:45}")
    private long idleTimeoutSeconds;

    @PostConstruct
    public void validateConfiguration() {
        Duration ttl = pictureEditHandler.leaseTtl();
        long maxIntervalMs = ttl.toMillis() / 3;
        if (renewIntervalMs <= 0 || renewIntervalMs > maxIntervalMs) {
            throw new IllegalStateException(
                    "续期间隔配置不合法: lease-renew-interval-ms=" + renewIntervalMs
                            + " 必须在 (0, lease-ttl/3=" + maxIntervalMs + "] 内（ttl=" + ttl + "）");
        }
        if (idleTimeoutSeconds <= 0) {
            throw new IllegalStateException("入站闲置超时配置不合法: idle-timeout-seconds=" + idleTimeoutSeconds);
        }
    }

    /**
     * 每 10 秒续期一次（期限的 1/3 节奏，Redis TTL 在续期间隔内不会自然到期）。
     */
    @Scheduled(fixedDelayString = "${vision-space.websocket.lease-renew-interval-ms:10000}")
    public void renewActiveLeases() {
        pictureEditHandler.closeIdleSessions(Duration.ofSeconds(idleTimeoutSeconds));
        pictureEditHandler.forEachActiveLease((pictureId, sessionId) -> {
            try {
                leaseManager.renew(pictureId, sessionId, pictureEditHandler.leaseTtl());
            } catch (Exception e) {
                log.warn("租约续期失败: pictureId={}", pictureId, e);
            }
        });
    }
}
