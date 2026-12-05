<template>
  <div class="agent-chat-layout">
    <!-- 窄屏侧栏改为浮层时的遮罩：点它收起当前面板 -->
    <div
      class="layout-scrim"
      :class="{ show: !leftCollapsed || rightExpanded }"
      aria-hidden="true"
      @mousedown.prevent
      @click="emit('closeOverlays')"
    />

    <!-- 左栏：历史列表 -->
    <aside
      id="agent-history-panel"
      ref="leftPanel"
      class="layout-left"
      :class="{ collapsed: leftCollapsed }"
      :inert="leftCollapsed"
      aria-label="对话历史"
    >
      <slot name="left" />
    </aside>

    <!-- 中间：消息+输入 -->
    <div class="layout-center">
      <slot name="center" />
    </div>

    <!-- 右栏：资源面板 -->
    <aside
      id="agent-resource-panel"
      ref="rightPanel"
      class="layout-right"
      :class="{ expanded: rightExpanded }"
      :inert="!rightExpanded"
      aria-label="资源"
    >
      <slot name="right" />
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  leftCollapsed?: boolean
  rightExpanded?: boolean
}>()

const emit = defineEmits<{
  (e: 'closeOverlays'): void
  (e: 'restoreFocus', panel: 'left' | 'right'): void
}>()

const leftPanel = ref<HTMLElement | null>(null)
const rightPanel = ref<HTMLElement | null>(null)

watch(
  () => props.leftCollapsed,
  (collapsed) => {
    if (collapsed && leftPanel.value?.contains(document.activeElement)) {
      emit('restoreFocus', 'left')
    }
  },
)

watch(
  () => props.rightExpanded,
  (expanded) => {
    if (!expanded && rightPanel.value?.contains(document.activeElement)) {
      emit('restoreFocus', 'right')
    }
  },
)
</script>

<style scoped>
.agent-chat-layout {
  position: relative;
  display: flex;
  height: 100%;
  overflow: hidden;
  background: transparent;
}

.layout-scrim {
  display: none;
}

.layout-left {
  width: 264px;
  flex-shrink: 0;
  transition:
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.25s ease;
  overflow: hidden;
  background: var(--vs-glass-g1-bg);
  -webkit-backdrop-filter: blur(var(--vs-glass-g1-blur)) saturate(var(--vs-glass-g1-saturate));
  backdrop-filter: blur(var(--vs-glass-g1-blur)) saturate(var(--vs-glass-g1-saturate));
  border-right: 1px solid color-mix(in oklab, var(--vs-rule) 52%, transparent);
}

.layout-left.collapsed {
  width: 0;
  opacity: 0;
  border-right-color: transparent;
}

.layout-center {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  background: transparent;
}

/* 右栏做成浮在画布上的玻璃卡，留出 12px 呼吸位 */
.layout-right {
  width: 0;
  flex-shrink: 0;
  padding: 0;
  transition:
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    padding 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  background: transparent;
}

.layout-right.expanded {
  width: 364px;
  padding: 12px 12px 12px 0;
}

@media (max-width: 1280px) {
  .layout-right.expanded {
    width: 324px;
  }
}

/*
 * 窄屏：左右两栏改为覆盖式抽屉。
 * 否则 276px 侧栏会挤掉消息区，手机上只剩一条窄缝。
 * （断点统一在下方 1024px 区块，这里不重复声明）
 */

/* 平板及以下：两侧栏改成浮层，不再挤压对话区
 * （375px 下左栏 260px 一开，中间只剩 115px，消息无法阅读） */
@media (max-width: 1024px) {
  .layout-left {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 30;
    width: min(280px, 86vw);
    background: var(--vs-surface);
    border-right: 1px solid var(--vs-edge-border);
    box-shadow: var(--vs-shadow-s3);
  }

  .layout-left.collapsed {
    width: 0;
    box-shadow: none;
    border-right: 0;
  }

  .layout-right.expanded {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    width: min(340px, 100vw);
  }

  .layout-scrim.show {
    display: block;
    position: absolute;
    inset: 0;
    z-index: 25;
    background: rgba(8, 10, 24, 0.45);
  }
}
</style>
