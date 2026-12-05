<template>
  <div v-if="state && visible" class="recovery-banner" :class="tone">
    <span class="banner-icon" aria-hidden="true">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <polyline points="3 4 3 9 8 9" />
      </svg>
    </span>

    <div class="banner-body">
      <p class="banner-title">{{ title }}</p>
      <p class="banner-reason">{{ state.reason || fallbackReason }}</p>

      <!-- 待人工确认：只含工具名，不含参数或正文 -->
      <p v-if="state.pendingConfirmation" class="banner-confirm">
        等待确认：{{ state.pendingConfirmation }}
      </p>

      <!-- 待核对动作：逐条确认，不提供「一键重试」 -->
      <ul v-if="state.actions.length > 0" class="action-list">
        <li v-for="action in state.actions" :key="action.actionId" class="action-row">
          <span class="action-name">{{ action.toolName }}</span>
          <span class="action-status" :class="statusClass(action.status)">
            {{ statusLabel(action.status) }}
          </span>
          <span v-if="action.resultSummary" class="action-summary">{{ action.resultSummary }}</span>
          <span v-if="action.status === 'UNKNOWN_NEEDS_REVIEW'" class="action-actions">
            <button class="link-btn" :disabled="busy" @click="review(action, 'confirm')">
              已执行
            </button>
            <button class="link-btn" :disabled="busy" @click="review(action, 'dismiss')">
              未执行
            </button>
          </span>
        </li>
      </ul>

      <div class="banner-actions">
        <button
          v-if="state.resumable"
          class="primary-btn"
          :disabled="busy"
          @click="emit('resume', state.stateVersion)"
        >
          继续执行
        </button>
        <button class="ghost-btn" :disabled="busy" @click="emit('refresh')">刷新状态</button>
      </div>

      <p v-if="state.backupError" class="banner-backup">
        备份失败（{{ state.backupAttempts }} 次）：{{ state.backupError }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RecoveryAction, RecoveryState } from '@/api-custom/agent'

const props = defineProps<{
  state: RecoveryState | null
  busy?: boolean
}>()

const emit = defineEmits<{
  (e: 'resume', version: number | null): void
  (e: 'refresh'): void
  (e: 'review', actionId: string, decision: 'confirm' | 'dismiss'): void
}>()

// 横幅只在「用户需要做点什么」时出现：
//   - 有结果未知的动作 → 必须核对；
//   - 停在人工确认 → 必须确认；
//   - 已中断但可续跑（PAUSED_UNRECOVERABLE / FAILED 等）→ 必须给续跑入口；
//   - RUNNING 但服务端判定执行已失活（进程硬崩溃不会经过 catch 改状态，
//     持久行停在 RUNNING）→ 同样必须给续跑入口。
// 只有「仍有活跃执行在推进」才隐藏，避免每轮对话都打扰用户。
// 关键点：resumable 不能直接隐藏横幅——中断后能续跑的状态恰恰是最需要
// 「继续执行」按钮的时候；已完成则不给任何重放入口。
const visible = computed(() => {
  const state = props.state
  if (!state) return false
  if (state.runStatus === 'COMPLETED') return false
  if (state.pendingReviewCount > 0) return true
  if (state.runStatus === 'AWAITING_CONFIRMATION') return true
  // 活跃执行中（含刚建立、还没有状态推进）不打扰；失活遗留的 RUNNING 必须露出
  if (state.runStatus === 'RUNNING') return !state.activeExecution
  // 其余：中断、失败、不可恢复、可续跑——都需要用户看到并决定
  return true
})

const tone = computed(() => {
  if (props.state?.pendingReviewCount) return 'warn'
  if (props.state?.resumable) return 'info'
  return 'muted'
})

const title = computed(() => {
  if (!props.state) return ''
  if (props.state.pendingReviewCount > 0) return '有外部动作结果未知，需要核对'
  if (props.state.runStatus === 'AWAITING_CONFIRMATION') return '等待你确认下一步'
  if (props.state.runStatus === 'RUNNING' && props.state.resumable) {
    // 失活遗留的 RUNNING：进程多半已硬崩溃，明确说明而不是假装还在跑
    return '上次执行可能已中断'
  }
  if (props.state.resumable) return '可以从上次中断处继续'
  if (props.state.legacyArchiveOnly) return '只有历史消息，无法继续执行'
  return '当前无法自动继续'
})

const fallbackReason = computed(() => {
  if (!props.state) return ''
  if (props.state.runStatus === 'RUNNING' && props.state.resumable) {
    return '执行进程已有一段时间没有推进，可以从上次保存的状态继续'
  }
  return props.state.runStatus === 'COMPLETED' ? '' : '会话已暂停，历史消息仍可查看'
})

const STATUS_LABELS: Record<string, string> = {
  EXECUTING: '执行中',
  SUCCEEDED: '已完成',
  FAILED: '明确失败',
  UNKNOWN_NEEDS_REVIEW: '结果未知',
  DISMISSED: '已核对未执行',
}

const statusLabel = (status: string) => STATUS_LABELS[status] || status

const statusClass = (status: string) => ({
  ok: status === 'SUCCEEDED',
  failed: status === 'FAILED',
  unknown: status === 'UNKNOWN_NEEDS_REVIEW',
  running: status === 'EXECUTING',
})

const review = (action: RecoveryAction, decision: 'confirm' | 'dismiss') => {
  emit('review', action.actionId, decision)
}
</script>

<style scoped>
.recovery-banner {
  display: flex;
  gap: 10px;
  margin: var(--vs-space-8) var(--vs-space-16) 0;
  padding: var(--vs-space-12) 14px;
  border-radius: var(--vs-radius-md);
  border: 1px solid var(--vs-rule);
  background: var(--vs-surface);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
}

.recovery-banner.warn {
  border-color: color-mix(in oklab, var(--vs-warning) 36%, var(--vs-rule));
  background: color-mix(in oklab, var(--vs-warning) 8%, var(--vs-surface));
}

.recovery-banner.info {
  border-color: color-mix(in oklab, var(--vs-info) 36%, var(--vs-rule));
}

.banner-icon {
  flex-shrink: 0;
  display: flex;
  color: var(--vs-ink-muted);
}

.recovery-banner.warn .banner-icon {
  color: var(--vs-warning);
}

.banner-body {
  flex: 1;
  min-width: 0;
}

.banner-title {
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
  margin-bottom: 2px;
}

.banner-reason {
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  line-height: var(--vs-leading-caption);
}

.banner-confirm {
  margin-top: 6px;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  white-space: pre-line;
}

.action-list {
  list-style: none;
  margin: var(--vs-space-8) 0 0;
  padding: 0;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--vs-space-8);
  font-size: var(--vs-text-caption);
  padding: var(--vs-space-4) 0;
  color: var(--vs-ink-muted);
}

.action-name {
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.action-status.ok {
  color: var(--vs-success);
}

.action-status.failed {
  color: var(--vs-danger);
}

.action-status.unknown {
  color: var(--vs-warning);
}

.action-summary {
  color: var(--vs-ink-muted);
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-actions {
  display: inline-flex;
  gap: 6px;
}

.link-btn {
  border: none;
  background: transparent;
  color: var(--vs-accent);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-caption);
  cursor: pointer;
  padding: 0 2px;
}

.link-btn:hover:not(:disabled) {
  color: var(--vs-accent-hover);
  text-decoration: underline;
}

.link-btn:disabled {
  color: var(--vs-ink-disabled);
  cursor: not-allowed;
}

.banner-actions {
  display: flex;
  gap: var(--vs-space-8);
  margin-top: 10px;
}

.primary-btn,
.ghost-btn {
  padding: 6px 14px;
  border-radius: var(--vs-radius-sm);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-semibold);
  cursor: pointer;
  border: 1px solid transparent;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.primary-btn {
  background: var(--vs-accent);
  color: var(--vs-ink-on-accent);
}

.primary-btn:hover:not(:disabled) {
  background: var(--vs-accent-hover);
}

.ghost-btn {
  background: transparent;
  border-color: var(--vs-rule);
  color: var(--vs-ink-muted);
}

.ghost-btn:hover:not(:disabled) {
  background: var(--vs-raised);
  color: var(--vs-ink);
}

.primary-btn:focus-visible,
.ghost-btn:focus-visible,
.link-btn:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.primary-btn:disabled,
.ghost-btn:disabled {
  background: var(--vs-raised);
  border-color: var(--vs-rule);
  color: var(--vs-ink-disabled);
  cursor: not-allowed;
}

.banner-backup {
  margin-top: var(--vs-space-8);
  font-size: var(--vs-text-caption);
  color: var(--vs-danger);
}

@media (max-width: 768px) {
  .recovery-banner {
    margin: var(--vs-space-8) 10px 0;
    padding: 10px var(--vs-space-12);
    flex-wrap: wrap;
  }

  .banner-actions {
    flex-wrap: wrap;
    gap: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .primary-btn,
  .ghost-btn {
    transition: none;
  }
}
</style>
