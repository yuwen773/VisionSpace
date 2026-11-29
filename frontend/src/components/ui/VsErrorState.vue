<script setup lang="ts">
/**
 * 错误态（DESIGN.md：错误写发生什么及恢复方式，保留用户输入）。
 *
 * - `message` 说明发生了什么，不要只写"出错了"。
 * - `retryable` 为 true 时给出重试按钮；重试中禁用，避免重复提交。
 * - 状态用图标 + 文字表达，不只靠颜色（色相不作唯一信号）。
 */
withDefaults(
  defineProps<{
    message: string
    detail?: string
    retryable?: boolean
    retrying?: boolean
    retryLabel?: string
    headingLevel?: 2 | 3 | 4
  }>(),
  { retryable: false, retrying: false, retryLabel: '重试', headingLevel: 3 },
)

const emit = defineEmits<{ (e: 'retry'): void }>()
</script>

<template>
  <div class="vs-error" role="alert">
    <svg class="vs-error__icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="M10 6v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="10" cy="14" r="1" fill="currentColor" />
    </svg>
    <component :is="`h${headingLevel}`" class="vs-error__title">{{ message }}</component>
    <p v-if="detail" class="vs-error__detail">{{ detail }}</p>
    <button
      v-if="retryable"
      type="button"
      class="vs-error__retry vs-interactive vs-focus-ring"
      :disabled="retrying"
      @click="emit('retry')"
    >
      {{ retrying ? '正在重试…' : retryLabel }}
    </button>
    <slot />
  </div>
</template>

<style scoped>
.vs-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--vs-space-8);
  padding: var(--vs-space-16) var(--vs-space-20);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-md);
  background-color: var(--vs-surface);
  color: var(--vs-ink-muted);
}

.vs-error__icon {
  width: 20px;
  height: 20px;
  color: var(--vs-danger);
}

.vs-error__title {
  margin: 0;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
}

.vs-error__detail {
  margin: 0;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.vs-error__retry {
  min-height: var(--vs-control-height-button);
  padding: 0 var(--vs-space-20);
  border: 1px solid var(--vs-control-border);
  border-radius: var(--vs-radius-md);
  background-color: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
}

.vs-error__retry:hover:not(:disabled) {
  background-color: var(--vs-raised);
}

.vs-error__retry:disabled {
  color: var(--vs-ink-disabled);
  cursor: not-allowed;
}
</style>
