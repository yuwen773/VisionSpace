<template>
  <a-modal
    :open="open"
    :title="null"
    :footer="null"
    :width="'min(960px, calc(100vw - 24px))'"
    :mask-closable="true"
    centered
    wrap-class-name="vs-settings-modal-wrap"
    @cancel="handleClose"
  >
    <div class="settings-container">
      <!-- 左侧导航（窄屏转为顶部条） -->
      <aside class="settings-sidebar" aria-label="SpaceMind 设置导航">
        <div class="sidebar-header">
          <h2 class="sidebar-title">设置</h2>
        </div>
        <nav class="sidebar-nav" aria-label="设置分区">
          <button
            type="button"
            class="nav-item"
            :class="{ active: activeTab === 'mcp' }"
            :aria-current="activeTab === 'mcp' ? 'page' : undefined"
            @click="activeTab = 'mcp'"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              width="18"
              height="18"
            >
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span>MCP 配置</span>
          </button>
          <router-link
            to="/user/center#preference"
            class="nav-item nav-item--link"
            @click="handleClose"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              width="18"
              height="18"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>AI 偏好</span>
            <span class="nav-ext" aria-hidden="true">↗</span>
          </router-link>
        </nav>
      </aside>

      <!-- 右侧内容 -->
      <div class="settings-content">
        <div v-if="activeTab === 'mcp'" class="content-section">
          <McpServicePanel />
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import McpServicePanel from './McpServicePanel.vue'

interface Props {
  open: boolean
}

interface Emits {
  (e: 'update:open', value: boolean): void
}

defineProps<Props>()
const emit = defineEmits<Emits>()

const activeTab = ref<'mcp'>('mcp')

const handleClose = () => {
  emit('update:open', false)
}
</script>

<style scoped>
.settings-container {
  display: flex;
  height: min(680px, calc(100dvh - 88px));
  min-height: 420px;
  margin: -20px -24px;
  background: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  overflow: hidden;
  border-radius: var(--vs-radius-xl);
}

/* 左侧导航 */
.settings-sidebar {
  width: 216px;
  flex-shrink: 0;
  background: color-mix(in oklab, var(--vs-raised) 56%, transparent);
  border-right: 1px solid var(--vs-rule);
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: var(--vs-space-20) var(--vs-space-20) var(--vs-space-16);
  border-bottom: 1px solid var(--vs-rule);
}

.sidebar-title {
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
  margin: 0;
}

.sidebar-nav {
  padding: var(--vs-space-12) var(--vs-space-8);
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-4);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-12);
  border: 1px solid transparent;
  background: transparent;
  border-radius: var(--vs-radius-md);
  cursor: pointer;
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
  text-decoration: none;
  text-align: left;
  width: 100%;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.nav-item:hover {
  background: var(--vs-raised);
  color: var(--vs-ink);
}

.nav-item:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.nav-item.active {
  background: var(--vs-accent-soft);
  border-color: color-mix(in oklab, var(--vs-accent) 24%, transparent);
  color: var(--vs-accent);
  font-weight: var(--vs-weight-semibold);
}

.nav-item.active svg {
  stroke: var(--vs-accent);
}

.nav-ext {
  margin-left: auto;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

/* 右侧内容 */
.settings-content {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.content-section {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

@media (max-width: 720px) {
  .settings-container {
    flex-direction: column;
    height: min(760px, calc(100dvh - 48px));
    min-height: 360px;
    margin: -16px -16px;
    border-radius: var(--vs-radius-lg);
  }

  .settings-sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--vs-rule);
  }

  .sidebar-header {
    padding: var(--vs-space-16) 48px var(--vs-space-12) var(--vs-space-16);
    border-bottom: none;
  }

  .sidebar-nav {
    flex-direction: row;
    padding: 0 var(--vs-space-12) var(--vs-space-12);
    overflow-x: auto;
  }

  .nav-item {
    width: auto;
    white-space: nowrap;
    flex-shrink: 0;
  }
}

@media (forced-colors: active) {
  .settings-sidebar {
    border-color: CanvasText;
  }

  .nav-item.active {
    border-color: Highlight;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav-item {
    transition: none;
  }
}
</style>
