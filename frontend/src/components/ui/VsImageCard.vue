<script setup lang="ts">
/**
 * 图片卡基础契约（DESIGN.md ImageCard / Gallery）。
 *
 * 覆盖验收要求：固定宽高比预留尺寸（不跳动）、alt 必填、加载骨架、
 * 失败可重试、hover/focus 才显示操作、触屏有显式入口。
 * 本组件只定义契约，不绑定任何业务字段；页面迁移（VDS-33..36）再接入。
 */
import { ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src: string
    /** 必填：图片内容的替代文本 */
    alt: string
    /** CSS aspect-ratio，默认 4:3，避免加载完成后的布局跳动 */
    aspectRatio?: string
    objectFit?: 'cover' | 'contain'
    /** 是否已经知道原始宽高（有则直接使用，进一步减少跳动） */
    width?: number
    height?: number
    loading?: 'lazy' | 'eager'
  }>(),
  { aspectRatio: '4 / 3', objectFit: 'cover', loading: 'lazy' },
)

const status = ref<'loading' | 'loaded' | 'error'>('loading')
const attempt = ref(0)

// src 变化时重开一轮加载，避免沿用上一张图的成功/失败状态
watch(
  () => props.src,
  () => {
    status.value = 'loading'
    attempt.value = 0
  },
)

const retry = () => {
  status.value = 'loading'
  attempt.value += 1
}
</script>

<template>
  <figure class="vs-image-card" :style="{ aspectRatio }">
    <img
      v-if="status !== 'error'"
      :key="attempt"
      class="vs-image-card__img"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="loading"
      decoding="async"
      :style="{ objectFit }"
      @load="status = 'loaded'"
      @error="status = 'error'"
    />

    <div v-if="status === 'loading'" class="vs-image-card__skeleton" aria-hidden="true" />

    <div v-else-if="status === 'error'" class="vs-image-card__error" role="group">
      <p class="vs-image-card__error-text">图片加载失败</p>
      <button type="button" class="vs-image-card__retry vs-focus-ring" @click="retry">重试</button>
    </div>

    <!-- 整卡入口（如详情链接）铺在图片上，操作按钮始终位于它之上 -->
    <div v-if="$slots.overlay" class="vs-image-card__overlay">
      <slot name="overlay" />
    </div>

    <!-- 操作只在 hover / 键盘聚焦时出现；触屏通过下方显式按钮进入 -->
    <figcaption v-if="$slots.actions" class="vs-image-card__actions">
      <slot name="actions" />
    </figcaption>
  </figure>
</template>

<style scoped>
.vs-image-card {
  position: relative;
  margin: 0;
  overflow: hidden;
  border-radius: var(--vs-radius-md);
  background-color: var(--vs-raised);
  /* 图片本身不加滤镜、不加玻璃；卡壳不做常驻描边 */
}

.vs-image-card__img {
  display: block;
  width: 100%;
  height: 100%;
}

.vs-image-card__skeleton {
  position: absolute;
  inset: 0;
  background-color: var(--vs-raised);
  animation: vs-image-card-pulse 1.6s var(--vs-ease-out) infinite;
}

.vs-image-card__error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  padding: var(--vs-space-16);
  text-align: center;
  background-color: var(--vs-surface);
  /* 虚线框说明这是失败占位，而不是一块空白 */
  box-shadow: inset 0 0 0 1px var(--vs-rule);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.vs-image-card__error-text {
  margin: 0;
}

.vs-image-card__retry {
  position: relative;
  z-index: 1;
  min-height: 32px;
  padding: 0 var(--vs-space-12);
  border: 1px solid var(--vs-control-border);
  border-radius: var(--vs-radius-sm);
  background-color: transparent;
  color: var(--vs-ink);
  font: inherit;
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition: background-color var(--vs-duration-hover) var(--vs-ease-out);
}

.vs-image-card__retry:hover {
  background-color: var(--vs-raised);
}

.vs-image-card__actions {
  position: absolute;
  inset: auto 0 0 0;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  gap: var(--vs-space-8);
  padding: var(--vs-space-8);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-state) var(--vs-ease-out);
}

/* 整卡入口层：不抢操作按钮的命中区域 */
.vs-image-card__overlay {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.vs-image-card:hover .vs-image-card__actions,
.vs-image-card:focus-within .vs-image-card__actions {
  opacity: 1;
  transform: none;
}

/* 触屏没有 hover：操作入口常驻，不能依赖悬停才出现 */
@media (hover: none) {
  .vs-image-card__actions {
    opacity: 1;
    transform: none;
  }
}

@keyframes vs-image-card-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vs-image-card__skeleton {
    animation: none;
  }
  .vs-image-card__actions {
    transition-duration: 1ms;
  }
}
</style>
