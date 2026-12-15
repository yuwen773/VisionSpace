import { webSocketUrl } from '@/apiOrigin'

/** 服务端协作消息的形状：字段按需出现，未知字段原样保留。 */
export interface PictureEditMessage {
  type?: string
  message?: string
  sessionId?: string
  selfSessionId?: string
  leaseToken?: string
  editAction?: string
  leaseLost?: boolean
  user?: API.UserVO
  [key: string]: unknown
}

/** 心跳间隔：服务端按 45s 入站闲置判定半开连接，15s 一跳留足抖动余量。 */
const PING_INTERVAL_MS = 15000

export default class PictureEditWebSocket {
  private pictureId: number
  private socket: WebSocket | null
  private eventHandlers: Record<string, Array<(data?: unknown) => void>>
  private pingTimer: ReturnType<typeof setInterval> | null = null

  constructor(pictureId: number) {
    this.pictureId = pictureId // 当前编辑的图片 ID
    this.socket = null // WebSocket 实例
    this.eventHandlers = {} // 自定义事件处理器
  }

  /**
   * 初始化 WebSocket 连接
   *
   * 地址由当前页面来源推导：https 页面得到 wss，与 REST/SSE 共用同一入口，
   * 不再保留硬编码的公网地址，也不会在生产出现混合内容。
   */
  connect() {
    const url = webSocketUrl(`/api/ws/picture/edit?pictureId=${this.pictureId}`)
    this.socket = new WebSocket(url)

    // 设置携带 cookie
    this.socket.binaryType = 'blob'

    // 监听连接成功事件
    this.socket.onopen = () => {
      console.log('WebSocket 连接已建立')
      this.startPing()
      this.triggerEvent('open')
    }

    // 监听消息事件
    this.socket.onmessage = (event) => {
      // 损坏消息不会抛到全局：解析失败按 ERROR 处理，连接保持可用
      let message: PictureEditMessage
      try {
        message = JSON.parse(event.data) as PictureEditMessage
      } catch {
        console.error('收到无法解析的协作消息:', event.data)
        this.triggerEvent('ERROR', { type: 'ERROR', message: '协作消息格式错误' })
        return
      }
      if (!message || typeof message.type !== 'string') {
        this.triggerEvent('ERROR', { type: 'ERROR', message: '协作消息类型缺失' })
        return
      }
      // 根据消息类型触发对应事件
      const type = message.type
      this.triggerEvent(type, message)
    }

    // 监听连接关闭事件
    this.socket.onclose = (event) => {
      console.log('WebSocket 连接已关闭:', event)
      this.stopPing()
      this.triggerEvent('close', event)
    }

    // 监听错误事件
    this.socket.onerror = (error) => {
      console.error('WebSocket 发生错误:', error)
      this.triggerEvent('error', error)
    }
  }

  /**
   * 关闭 WebSocket 连接
   */
  disconnect() {
    this.stopPing()
    if (this.socket) {
      this.socket.close()
      console.log('WebSocket 连接已手动关闭')
    }
  }

  /** 周期心跳：让服务端区分「活着但闲置」与「半开死亡连接」，后者会被服务端关闭并释放租约。 */
  private startPing() {
    this.stopPing()
    this.pingTimer = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'PING' }))
      }
    }, PING_INTERVAL_MS)
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer)
      this.pingTimer = null
    }
  }

  /**
   * 返回 ture 已经关闭
   * 返回 false 开启状态
   */
  isActive() {
    return this.socket?.readyState === WebSocket.CLOSED
  }

  /**
   * 发送消息到后端
   * @param {Object} message 消息对象
   */
  sendMessage(message: object) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message))
      console.log('消息已发送:', message)
    } else {
      console.error('WebSocket 未连接，无法发送消息:', message)
    }
  }

  /**
   * 添加自定义事件监听
   * @param {string} type 消息类型
   * @param {Function} handler 消息处理函数
   */
  on<T = unknown>(type: string, handler: (data?: T) => void) {
    if (!this.eventHandlers[type]) {
      this.eventHandlers[type] = []
    }
    this.eventHandlers[type].push(handler as (data?: unknown) => void)
  }

  /**
   * 触发事件
   * @param {string} type 消息类型
   * @param {Object} data 消息数据
   */
  triggerEvent(type: string, data?: unknown) {
    const handlers = this.eventHandlers[type]
    if (handlers) {
      handlers.forEach((handler) => handler(data))
    }
  }
}
