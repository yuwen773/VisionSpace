<script setup lang="ts">
/**
 * 空态（DESIGN.md：空态仅写原因和下一步，不写产品介绍，不放假数据）。
 *
 * 结构固定为：图标（可选，装饰）→ 标题（原因）→ 说明（下一步）→ 操作。
 * 标题在结构上使用 h3，调用方可用 `headingLevel` 调整，避免破坏文档大纲。
 */
withDefaults(
  defineProps<{
    title: string
    description?: string
    headingLevel?: 2 | 3 | 4
  }>(),
  { headingLevel: 3 },
)
</script>

<template>
  <div class="vs-empty" role="status">
    <div v-if="$slots.icon" class="vs-empty__icon" aria-hidden="true">
      <slot name="icon" />
    </div>
    <component :is="`h${headingLevel}`" class="vs-empty__title">{{ title }}</component>
    <p v-if="description" class="vs-empty__desc">{{ description }}</p>
    <div v-if="$slots.actions" class="vs-empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.vs-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--vs-space-8);
  padding: var(--vs-space-40) var(--vs-space-24);
  text-align: center;
  color: var(--vs-ink-muted);
}

.vs-empty__icon {
  color: var(--vs-ink-muted);
  margin-bottom: var(--vs-space-4);
}

.vs-empty__title {
  margin: 0;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
}

.vs-empty__desc {
  margin: 0;
  max-width: 42ch;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.vs-empty__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--vs-space-8);
  margin-top: var(--vs-space-8);
}
</style>
