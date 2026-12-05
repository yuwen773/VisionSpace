<template>
  <div class="agent-todo-list" :class="{ expanded }">
    <!-- 折叠行：单行展示 -->
    <div class="todo-collapsed" @click="emit('toggle')">
      <div class="steps-row">
        <span
          v-for="(step, index) in steps"
          :key="index"
          class="step-indicator"
          :class="getStepClass(index)"
        >
          <span class="step-icon">
            <svg
              v-if="step.status === 'completed'"
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span v-else-if="step.status === 'processing'" class="spin-dot"></span>
            <span v-else class="empty-dot"></span>
          </span>
          <span class="step-name">{{ step.title }}</span>
          <span v-if="index < steps.length - 1" class="step-arrow">→</span>
        </span>
      </div>
      <button class="expand-btn" aria-label="展开详情">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          :style="{ transform: expanded ? 'rotate(180deg)' : '' }"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>

    <!-- 展开详情 -->
    <transition name="slide-down">
      <div v-if="expanded" class="todo-expanded">
        <div v-for="(step, index) in steps" :key="index" class="todo-item" :class="step.status">
          <span class="item-dot"></span>
          <span class="item-title">{{ step.title }}</span>
          <span class="item-desc">{{ step.description }}</span>
          <span class="item-status">{{ getStatusLabel(step.status) }}</span>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
export interface TodoStep {
  title: string
  description: string
  status: 'pending' | 'processing' | 'completed'
}

interface Props {
  steps: TodoStep[]
  currentStep?: number
}

const props = withDefaults(defineProps<Props>(), {
  currentStep: 0,
  steps: () => [],
})

const emit = defineEmits<{
  (e: 'toggle'): void
}>()

const expanded = defineModel<boolean>('expanded', { default: false })

const getStepClass = (index: number) => {
  if (index < props.currentStep) return 'completed'
  if (index === props.currentStep) return 'processing'
  return 'pending'
}

const getStatusLabel = (status: string) => {
  if (status === 'completed') return '完成'
  if (status === 'processing') return '进行中'
  return '等待'
}
</script>

<style scoped>
.agent-todo-list {
  border-bottom: 1px solid var(--vs-rule);
  background: var(--vs-surface);
  font-family: var(--vs-font-sans);
  transition: background-color var(--vs-duration-state) var(--vs-ease-out);
}

.todo-collapsed {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px var(--vs-space-20);
  cursor: pointer;
  user-select: none;
}

.todo-collapsed:hover {
  background: var(--vs-raised);
}

.steps-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.step-indicator {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
}

.step-indicator.completed {
  color: var(--vs-success);
}

.step-indicator.processing {
  color: var(--vs-accent);
}

.step-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
}

.empty-dot {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-ink-muted);
  opacity: 0.45;
}

.spin-dot {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent);
  animation: dotPulse 1.2s ease-in-out infinite;
}

@keyframes dotPulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.8);
  }
}

.step-arrow {
  color: var(--vs-ink-muted);
  opacity: 0.6;
  margin: 0 2px;
  font-size: var(--vs-text-caption);
}

.expand-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  padding: var(--vs-space-4);
  border-radius: var(--vs-radius-xs);
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.expand-btn:hover {
  color: var(--vs-ink);
}

.expand-btn:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.expand-btn svg {
  transition: transform var(--vs-duration-state) var(--vs-ease-out);
}

/* Expanded list */
.todo-expanded {
  padding: var(--vs-space-8) var(--vs-space-20) var(--vs-space-12);
  border-top: 1px solid var(--vs-rule);
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.item-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--vs-radius-pill);
  flex-shrink: 0;
  background: var(--vs-ink-muted);
  opacity: 0.45;
}

.todo-item.completed .item-dot {
  background: var(--vs-success);
  opacity: 1;
}

.todo-item.processing .item-dot {
  background: var(--vs-accent);
  opacity: 1;
  animation: dotPulse 1.2s ease-in-out infinite;
}

.item-title {
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
  min-width: 60px;
}

.item-desc {
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  flex: 1;
}

.item-status {
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
}

.todo-item.completed .item-status {
  color: var(--vs-success);
}

.todo-item.processing .item-status {
  color: var(--vs-accent);
}

/* Transitions */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all var(--vs-duration-state) var(--vs-ease-out);
  overflow: hidden;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
}

@media (max-width: 768px) {
  .todo-collapsed {
    padding: var(--vs-space-8) var(--vs-space-12);
  }

  .steps-row {
    gap: var(--vs-space-4);
  }

  .item-title {
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-todo-list,
  .expand-btn,
  .expand-btn svg,
  .slide-down-enter-active,
  .slide-down-leave-active {
    transition: none;
  }

  .spin-dot,
  .todo-item.processing .item-dot {
    animation: none;
  }
}
</style>
