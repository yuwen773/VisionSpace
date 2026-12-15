<script setup lang="ts">
/**
 * 筛选 chip（对齐 components/01-core 与 pages/02-explore）。
 *
 * 无生硬灰框与冗余对勾：未选中为轻盈半透明白胶囊，选中为柔紫实心胶囊 + 字重提升
 * + 光学微影；语义由 aria-pressed 承载，高对比/强制色彩模式自动强化轮廓。
 */
withDefaults(
  defineProps<{
    selected?: boolean
    disabled?: boolean
    /** 结果数量等附加信息；为 undefined 时不渲染 */
    count?: number
  }>(),
  { selected: false, disabled: false },
)

const emit = defineEmits<{ (e: 'toggle', selected: boolean): void }>()

const onToggle = (event: MouseEvent, selected: boolean) => {
  if ((event.currentTarget as HTMLButtonElement).disabled) return
  emit('toggle', !selected)
}
</script>

<template>
  <button
    type="button"
    class="vs-chip vs-interactive vs-focus-ring"
    :class="{ 'vs-chip--selected': selected }"
    :aria-pressed="selected"
    :disabled="disabled"
    @click="onToggle($event, selected)"
  >
    <span class="vs-chip__label"><slot /></span>
    <span v-if="count !== undefined" class="vs-chip__count">{{ count }}</span>
  </button>
</template>

<style scoped>
.vs-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  min-block-size: var(--vs-control-height-chip);
  padding: 0 15px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  white-space: nowrap;
  cursor: pointer;
}

.vs-chip:hover:not(:disabled) {
  border-color: color-mix(in oklab, var(--vs-accent) 26%, transparent);
  background: var(--vs-chip-bg-hover);
  color: var(--vs-ink);
  transform: translateY(-0.5px);
}

.vs-chip--selected {
  border-color: transparent;
  background: var(--vs-chip-selected-bg);
  box-shadow: var(--vs-chip-selected-shadow);
  color: var(--vs-chip-selected-ink);
  font-weight: var(--vs-weight-semibold);
}

.vs-chip--selected:hover:not(:disabled) {
  border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
}

.vs-chip:disabled {
  border-color: var(--vs-rule);
  background: transparent;
  box-shadow: none;
  color: var(--vs-ink-disabled);
  transform: none;
}

.vs-chip__count {
  font-variant-numeric: tabular-nums;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-regular);
}

.vs-chip--selected .vs-chip__count {
  /* 不透明：opacity 叠加后对比度跌破 4.5:1，分层靠字重而非透明度 */
  color: var(--vs-chip-selected-ink);
  opacity: 1;
}

@media (pointer: coarse) {
  .vs-chip {
    min-block-size: var(--vs-touch-target);
    padding: 0 18px;
  }
}

@media (prefers-contrast: more) {
  .vs-chip {
    border-color: var(--vs-control-border);
  }
  .vs-chip--selected {
    border-color: var(--vs-accent);
  }
}

@media (forced-colors: active) {
  .vs-chip {
    border: 1px solid ButtonText;
    box-shadow: none;
  }
  .vs-chip--selected {
    border: 2px solid Highlight;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
