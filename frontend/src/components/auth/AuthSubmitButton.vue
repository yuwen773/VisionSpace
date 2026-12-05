<template>
  <button type="submit" class="auth-submit vs-focus-ring" :disabled="loading">
    <Loader2 v-if="loading" :size="17" class="spin" aria-hidden="true" />
    <span>{{ loading ? (loadingLabel ?? label) : label }}</span>
    <ArrowRight v-if="!loading" :size="17" class="submit-arrow" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { ArrowRight, Loader2 } from 'lucide-vue-next'

/**
 * 认证表单的提交按钮：等待态只换文案与图标，尺寸不变。
 */
withDefaults(
  defineProps<{
    label: string
    loadingLabel?: string
    loading?: boolean
  }>(),
  { loading: false },
)
</script>

<style scoped>
.auth-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  width: 100%;
  height: 52px;
  padding: 0 var(--vs-space-24);
  border: 1px solid transparent;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-cta-bg);
  box-shadow: var(--vs-cta-shadow);
  color: var(--vs-ink-on-accent);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
  font-weight: var(--vs-weight-semibold);
  cursor: pointer;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.auth-submit:hover:not(:disabled) {
  background: var(--vs-cta-bg-hover);
  transform: translateY(-0.5px);
}

.auth-submit:active:not(:disabled) {
  background: var(--vs-accent-pressed);
  transform: translateY(1px);
}

.auth-submit:disabled {
  opacity: 0.72;
  cursor: progress;
}

.submit-arrow {
  transition: transform var(--vs-duration-state) var(--vs-ease-out);
}

.auth-submit:hover:not(:disabled) .submit-arrow {
  transform: translateX(3px);
}

.spin {
  animation: auth-spin 0.9s linear infinite;
}

@keyframes auth-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 767px) {
  .auth-submit {
    height: 48px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .spin {
    animation: none;
  }

  .submit-arrow,
  .auth-submit {
    transition: none;
  }
}
</style>
