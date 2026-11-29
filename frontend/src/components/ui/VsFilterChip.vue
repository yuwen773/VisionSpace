<script setup lang="ts">
/**
 * 筛选 chip（DESIGN.md：选中可辨识、允许换行、不可只靠颜色）。
 *
 * 选中态同时用 aria-pressed（语义）+ 对勾图标（视觉）表达，颜色只是附加信息。
 * 键盘可聚焦、可回车/空格触发；禁用用原生 disabled，不重复触发。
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
    <svg
      v-if="selected"
      class="vs-chip__check"
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span class="vs-chip__label"><slot /></span>
    <span v-if="count !== undefined" class="vs-chip__count">{{ count }}</span>
  </button>
</template>

<style scoped>
.vs-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  height: var(--vs-control-height-chip);
  padding: 0 var(--vs-space-12);
  border: 1px solid var(--vs-control-border);
  border-radius: var(--vs-radius-pill);
  background-color: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
}

.vs-chip:hover:not(:disabled) {
  border-color: var(--vs-accent);
  background-color: var(--vs-raised);
}

.vs-chip--selected {
  border-color: var(--vs-accent);
  background-color: var(--vs-accent-soft);
  color: var(--vs-ink);
}

.vs-chip--selected:hover:not(:disabled) {
  background-color: var(--vs-accent-soft);
}

.vs-chip:disabled {
  border-color: var(--vs-rule);
  color: var(--vs-ink-disabled);
  cursor: not-allowed;
}

.vs-chip__check {
  width: 14px;
  height: 14px;
  flex: none;
}

.vs-chip__count {
  font-variant-numeric: tabular-nums;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
}

.vs-chip--selected .vs-chip__count {
  color: var(--vs-ink);
}
</style>
