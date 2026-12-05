<template>
  <div class="agent-message-list" ref="listRef">
    <div class="messages-container">
      <!-- 流式回复的读屏器播报通道：
           生成中只播状态，结束后一次播报正文开头，避免逐字刷屏 -->
      <p class="sr-only" role="status" aria-live="polite">{{ liveAnnouncement }}</p>
      <!-- Welcome Screen -->
      <div v-if="messages.length === 0" class="welcome">
        <div class="welcome-mark" aria-hidden="true">
          <span class="mark-ring mark-ring-1"></span>
          <span class="mark-ring mark-ring-2"></span>
          <span class="mark-core"></span>
        </div>

        <div class="welcome-text">
          <h2 class="welcome-title">今天想找什么画面</h2>
          <p class="welcome-desc">
            描述氛围、颜色或一个具体的场景。SpaceMind 会把它变成检索条件，或者直接开始创作。
          </p>
        </div>

        <div class="welcome-hints" role="group" aria-label="示例问题">
          <button
            v-for="(hint, i) in quickHints"
            :key="i"
            class="hint-card"
            @click="emit('send', hint)"
          >
            <span class="hint-text">{{ hint }}</span>
            <ArrowUpRight :size="14" :stroke-width="2" class="hint-arrow" />
          </button>
        </div>
      </div>

      <!-- Messages -->
      <template v-for="(msg, index) in messages" :key="index">
        <div class="msg-animate">
          <UserMessage
            v-if="msg.type === 'user'"
            :content="msg.content"
            :time="msg.time"
            :attachment-ids="msg.attachmentIds"
            :session-id="sessionId"
          />
          <template v-else-if="msg.type === 'asset-result' && msg.resultId">
            <AssetResultCard
              v-if="assetResults[msg.resultId]"
              :result="assetResults[msg.resultId]"
              @refresh="emit('refreshAsset', msg.resultId)"
              @preview="emit('previewAsset', $event)"
              @preview-error="emit('assetUnavailable', msg.resultId)"
            />
            <p v-else class="asset-unavailable">
              检索结果不可用，<button type="button" @click="emit('refreshAsset', msg.resultId)">
                刷新状态后重试
              </button>
            </p>
          </template>
          <RouterLink
            v-else-if="msg.type === 'board-proposal' && msg.taskId"
            :to="{ query: { task: msg.taskId } }"
            >读取候选板提案与当前状态</RouterLink
          >
          <RouterLink
            v-else-if="msg.type === 'board-updated' && msg.boardId"
            :to="{ query: { board: msg.boardId } }"
            >读取候选板 · 版本 {{ msg.revision }}</RouterLink
          >
          <ReasoningMessage
            v-else-if="msg.type === 'reasoning'"
            :content="msg.content"
            :streaming="Boolean(msg.isLoading)"
          />
          <AssistantMessage
            v-else-if="msg.type === 'assistant'"
            :content="msg.content"
            :isLoading="msg.isLoading"
            :busy="busy"
            @toggle-resources="(data: ResourceData) => emit('toggleResources', data)"
            @regenerate="emit('regenerate')"
          />
          <ErrorMessage v-else-if="msg.type === 'error'" :content="msg.content" />
          <ToolRequestMessage
            v-else-if="msg.type === 'tool-request'"
            :toolName="msg.toolName || '工具'"
            :toolCalls="msg.toolCalls"
            :content="msg.content"
          />
          <ToolResponseMessage
            v-else-if="msg.type === 'tool-response'"
            :toolName="msg.toolName || ''"
            :content="msg.content"
          />
          <ToolConfirmMessage
            v-else-if="['tool-confirm', 'mcp-confirm', 'interrupt'].includes(msg.type)"
            :message="msg.content"
          />
          <ActionUnknownMessage
            v-else-if="msg.type === 'action-unknown'"
            :content="msg.content"
            :toolName="msg.toolName"
          />
        </div>
      </template>

      <!-- Typing indicator -->
      <transition name="typing-fade">
        <div v-if="loading" class="typing-row">
          <div class="typing-pill vs-glass vs-glass-g2 vs-shadow-1">
            <span class="typing-bar"></span>
            <span class="typing-bar"></span>
            <span class="typing-bar"></span>
          </div>
        </div>
      </transition>
    </div>

    <!-- Scroll-to-bottom -->
    <transition name="scroll-reveal">
      <button
        v-if="showScrollBtn"
        class="scroll-btn"
        :class="{ 'has-unread': unreadCount > 0 }"
        @click="scrollToBottom"
        aria-label="滚动到底部"
      >
        <svg
          class="scroll-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="7 7 12 12 17 7" />
          <polyline points="7 13 12 18 17 13" opacity="0.4" />
        </svg>
        <span v-if="unreadCount > 0" class="scroll-badge">{{ unreadCount }}</span>
      </button>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted, computed } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'
import UserMessage from './message/UserMessage.vue'
import AssistantMessage from './message/AssistantMessage.vue'
import ReasoningMessage from './message/ReasoningMessage.vue'
import ToolRequestMessage from './message/ToolRequestMessage.vue'
import ToolResponseMessage from './message/ToolResponseMessage.vue'
import ToolConfirmMessage from './message/ToolConfirmMessage.vue'
import ActionUnknownMessage from './message/ActionUnknownMessage.vue'
import ErrorMessage from './message/ErrorMessage.vue'
import type { ToolCallArg } from '@/composables/useAgentStream'
import type { ResourceData } from './types'
import AssetResultCard from './AssetResultCard.vue'
import type { AssetResult } from '@/api-custom/assetSearch'

interface Message {
  type: string
  content: string
  toolName?: string
  toolCalls?: ToolCallArg[]
  isLoading?: boolean
  time?: string
  images?: string[]
  /** 这条消息携带的图片资源标识 */
  attachmentIds?: string[]
  resultId?: string
  taskId?: string
  boardId?: string
  revision?: number
}

interface Props {
  messages: Message[]
  loading?: boolean
  /** 重新生成等后台动作在跑：禁用会重复发请求的按钮 */
  busy?: boolean
  /** 当前会话标识：附件按会话与资源双重授权后读取 */
  sessionId?: string
  assetResults?: Record<string, AssetResult>
}

const props = withDefaults(defineProps<Props>(), {
  messages: () => [],
  loading: false,
  busy: false,
  sessionId: '',
  assetResults: () => ({}),
})

const emit = defineEmits<{
  (e: 'send', text: string): void
  (e: 'toggleResources', data: ResourceData): void
  (e: 'refreshAsset', resultId: string): void
  (e: 'previewAsset', url: string): void
  (e: 'assetUnavailable', resultId: string): void
  (e: 'regenerate'): void
}>()

const quickHints = ['一张赛博朋克风格的城市夜景', '用水彩风格画一只猫', '复古海报风格的旅行插画']

// 读屏器播报：生成中只报状态，结束后播报正文开头
const liveAnnouncement = computed(() => {
  if (props.loading) return '正在生成回复'
  const last = [...props.messages].reverse().find((msg) => msg.type === 'assistant')
  if (!last || last.isLoading) return ''
  const text = last.content.replace(/\s+/g, ' ').trim()
  return text ? `回复完成：${text.slice(0, 160)}` : '回复完成'
})

const listRef = ref<HTMLElement | null>(null)
const unreadCount = ref(0)
const isAtBottom = ref(true)

const showScrollBtn = computed(() => !isAtBottom.value)

const scrollToBottom = () => {
  if (listRef.value) {
    listRef.value.scrollTo({ top: listRef.value.scrollHeight, behavior: 'smooth' })
    unreadCount.value = 0
    isAtBottom.value = true
  }
}

const checkBottom = () => {
  if (!listRef.value) return
  const el = listRef.value
  const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight
  isAtBottom.value = distanceToBottom < 80

  if (isAtBottom.value) {
    unreadCount.value = 0
  }
}

onMounted(() => {
  listRef.value?.addEventListener('scroll', checkBottom, { passive: true })
  nextTick(checkBottom)
})

onUnmounted(() => {
  listRef.value?.removeEventListener('scroll', checkBottom)
})

watch(
  () => props.messages.length,
  () => {
    nextTick(() => {
      if (isAtBottom.value) {
        scrollToBottom()
      } else {
        unreadCount.value++
      }
    })
  },
)

watch(
  () => props.loading,
  (val) => {
    if (val) {
      nextTick(() => {
        if (isAtBottom.value) scrollToBottom()
      })
    }
  },
)
</script>

<style scoped>
.agent-message-list {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 20px 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--vs-edge-border) transparent;
}

.agent-message-list::-webkit-scrollbar {
  width: 6px;
}

.agent-message-list::-webkit-scrollbar-track {
  background: transparent;
}

.agent-message-list::-webkit-scrollbar-thumb {
  border-radius: 10px;
  background: var(--vs-edge-border);
}

.agent-message-list::-webkit-scrollbar-thumb:hover {
  background: var(--vs-ink-muted);
}

.messages-container {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 0 20px;
}

/* ============ Welcome Screen ============ */
.welcome {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 56vh;
  padding: var(--vs-space-48) var(--vs-space-24);
  text-align: center;
}

.welcome-mark {
  position: relative;
  width: 72px;
  height: 72px;
  margin-bottom: var(--vs-space-24);
  animation: welcome-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.mark-ring {
  position: absolute;
  inset: 0;
  border: 1px solid var(--vs-edge-border);
  border-radius: 50%;
  opacity: 0.9;
}

.mark-ring-2 {
  inset: 14px;
  border-color: color-mix(in oklab, var(--vs-accent) 42%, transparent);
}

.mark-core {
  position: absolute;
  inset: 31px;
  border-radius: 50%;
  background: var(--vs-cta-bg);
  box-shadow:
    0 0 0 6px var(--vs-accent-soft),
    var(--vs-cta-shadow);
}

@keyframes welcome-in {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.welcome-text {
  animation: welcome-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
}

.welcome-title {
  margin: 0 0 var(--vs-space-12);
  color: var(--vs-ink);
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.01em;
}

.welcome-desc {
  max-width: 30em;
  margin: 0 auto;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.welcome-hints {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--vs-space-8);
  max-width: 720px;
  margin-top: var(--vs-space-32);
  animation: welcome-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
}

.hint-card {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  min-block-size: 40px;
  padding: 8px var(--vs-space-16);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.hint-card:hover {
  border-color: transparent;
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
  transform: translateY(-1px);
}

.hint-arrow {
  flex-shrink: 0;
  opacity: 0.5;
  transition:
    opacity var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.hint-card:hover .hint-arrow {
  color: var(--vs-accent);
  opacity: 1;
}

/* ============ Typing Indicator ============ */
.typing-row {
  padding: 16px 16px 16px 20px;
}

.typing-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 10px 18px;
  border-radius: 18px 18px 18px 4px;
}

.typing-bar {
  display: block;
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: var(--vs-accent);
  opacity: 0.35;
  animation: barPulse 1.6s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  will-change: transform, opacity;
}

.typing-bar:nth-child(1) {
  animation-delay: 0s;
}
.typing-bar:nth-child(2) {
  animation-delay: 0.18s;
}
.typing-bar:nth-child(3) {
  animation-delay: 0.36s;
}

@keyframes barPulse {
  0%,
  100% {
    transform: scaleY(0.55);
    opacity: 0.3;
  }
  40% {
    transform: scaleY(1);
    opacity: 0.9;
  }
}

/* ============ Scroll Button ============ */
.scroll-btn {
  position: sticky;
  bottom: 16px;
  z-index: 50;
  display: flex;
  flex: none;
  align-self: flex-end;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-right: 28px;
  border: 0;
  border-radius: 50%;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  cursor: pointer;
  box-shadow: var(--vs-cta-shadow);
  transition:
    transform var(--vs-duration-hover) var(--vs-ease-out),
    background var(--vs-duration-hover) var(--vs-ease-out);
}

.scroll-btn:hover {
  background: var(--vs-cta-bg-hover);
  transform: translateY(-2px);
}

.scroll-btn:active {
  transform: scale(0.94);
}

.scroll-icon {
  flex-shrink: 0;
}

/* Badge */
.scroll-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--vs-danger);
  color: var(--vs-ink-on-accent);
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
  pointer-events: none;
}

/* Scroll button reveal animation */
.scroll-reveal-enter-active {
  transition: all 0.3s var(--vs-ease-out);
}

.scroll-reveal-leave-active {
  transition: all 0.2s ease-in;
}

.scroll-reveal-enter-from {
  opacity: 0;
  transform: translateY(12px) scale(0.85);
}

.scroll-reveal-leave-to {
  opacity: 0;
  transform: scale(0.85);
}

/* ============ Message Animation ============ */
.msg-animate {
  padding: 12px 20px;
  animation: msgIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes msgIn {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Typing indicator fade */
.typing-fade-enter-active {
  transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.typing-fade-leave-active {
  transition: opacity 0.2s ease;
}

.typing-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.typing-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .welcome-mark,
  .welcome-text,
  .welcome-hints,
  .msg-animate {
    animation: none;
  }

  .typing-bar {
    animation: none;
  }
}

/* ============ 响应式 ============ */
@media (max-width: 768px) {
  .agent-message-list {
    padding: 12px 0;
  }

  .messages-container {
    padding: 0 12px;
  }

  .welcome-desc {
    max-width: 100%;
  }

  .welcome-hints {
    gap: var(--vs-space-8);
    margin-top: var(--vs-space-20);
  }
}
</style>
