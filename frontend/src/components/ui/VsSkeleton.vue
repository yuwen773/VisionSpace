<script setup lang="ts">
/**
 * 骨架占位（DESIGN.md Skeleton / Empty / Error：保留原尺寸，无假作品或假统计）。
 * 只做占位，不显示任何虚构内容；动画在 prefers-reduced-motion 下关闭。
 */
withDefaults(
  defineProps<{
    width?: string
    height?: string
    radius?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'pill' | 'none'
    /** 多行文本骨架：给定行数时按行渲染，最后一行收窄 */
    lines?: number
  }>(),
  { width: '100%', height: '1em', radius: 'sm' },
)
</script>

<template>
  <div
    v-if="lines && lines > 1"
    class="vs-skeleton-lines"
    :style="{ gap: 'var(--vs-space-8)' }"
    aria-hidden="true"
  >
    <span
      v-for="line in lines"
      :key="line"
      class="vs-skeleton"
      :class="`vs-skeleton--${radius}`"
      :style="{ width: line === lines ? '60%' : width, height }"
    />
  </div>
  <span
    v-else
    class="vs-skeleton"
    :class="`vs-skeleton--${radius}`"
    :style="{ width, height, display: 'block' }"
    aria-hidden="true"
  />
</template>

<style scoped>
.vs-skeleton-lines {
  display: flex;
  flex-direction: column;
}

.vs-skeleton {
  background-color: var(--vs-raised);
  border-radius: var(--vs-radius-sm);
  animation: vs-skeleton-pulse 1.6s var(--vs-ease-out) infinite;
}

.vs-skeleton--none {
  border-radius: var(--vs-radius-none);
}
.vs-skeleton--xs {
  border-radius: var(--vs-radius-xs);
}
.vs-skeleton--sm {
  border-radius: var(--vs-radius-sm);
}
.vs-skeleton--md {
  border-radius: var(--vs-radius-md);
}
.vs-skeleton--lg {
  border-radius: var(--vs-radius-lg);
}
.vs-skeleton--xl {
  border-radius: var(--vs-radius-xl);
}
.vs-skeleton--pill {
  border-radius: var(--vs-radius-pill);
}

@keyframes vs-skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vs-skeleton {
    animation: none;
  }
}
</style>
