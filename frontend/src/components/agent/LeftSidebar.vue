<template>
  <div class="left-sidebar">
    <!-- Header -->
    <div class="sidebar-header">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <!-- 连线 -->
            <line x1="12" y1="3" x2="4" y2="9" class="mark-line mark-line-1" />
            <line x1="12" y1="3" x2="20" y2="9" class="mark-line mark-line-2" />
            <line x1="4" y1="9" x2="12" y2="21" class="mark-line mark-line-3" />
            <line x1="20" y1="9" x2="12" y2="21" class="mark-line mark-line-4" />
            <line x1="4" y1="9" x2="20" y2="9" class="mark-line mark-line-5" />
            <!-- 节点 -->
            <circle cx="12" cy="3" r="2" class="mark-node mark-node-top" />
            <circle cx="4" cy="9" r="1.6" class="mark-node mark-node-left" />
            <circle cx="20" cy="9" r="1.6" class="mark-node mark-node-right" />
            <circle cx="12" cy="21" r="2.4" class="mark-node mark-node-core" />
          </svg>
        </div>
        <span class="brand-name">SpaceMind</span>
        <button
          class="collapse-btn"
          @click="emit('collapse')"
          aria-label="收起侧边栏"
          title="收起侧边栏"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>
      <button class="new-chat-btn" @click="emit('newChat')">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        <span>新对话</span>
      </button>
    </div>

    <!-- History list -->
    <div class="sidebar-body">
      <div v-if="histories.length === 0" class="empty-state">
        <div class="empty-icon">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <span class="empty-text">开始一段新对话</span>
      </div>

      <template v-else>
        <div v-for="group in groupedHistories" :key="group.label" class="history-group">
          <div class="group-label">{{ group.label }}</div>
          <button
            v-for="item in group.items"
            :key="item.id"
            class="history-item"
            :class="{ active: activeId === item.id }"
            @click="emit('select', item.id)"
          >
            <div class="history-indicator" aria-hidden="true"></div>
            <div class="history-content">
              <span class="history-title">{{ item.title || '新对话' }}</span>
              <span class="history-time">{{ item.time }}</span>
            </div>
          </button>
        </div>
      </template>
    </div>

    <!-- Footer -->
    <div class="sidebar-footer">
      <button class="footer-btn" title="设置" aria-label="设置" @click="emit('settings')">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"
          />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface HistoryItem {
  id: string
  title: string
  /** 展示用的短时间（月日 + 时分） */
  time: string
  /** 分组用的原始时间戳；缺省时退回 time */
  updatedAt?: string
}

interface Props {
  histories: HistoryItem[]
  activeId?: string
}

const props = withDefaults(defineProps<Props>(), {
  histories: () => [],
  activeId: '',
})

const emit = defineEmits<{
  (e: 'newChat'): void
  (e: 'select', id: string): void
  (e: 'collapse'): void
  (e: 'settings'): void
}>()

const groupedHistories = computed(() => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterday = today - 86400000

  const groups: { label: string; items: HistoryItem[] }[] = [
    { label: '今天', items: [] },
    { label: '昨天', items: [] },
    { label: '更早', items: [] },
  ]

  for (const item of props.histories) {
    try {
      const itemDate = new Date(item.updatedAt ?? item.time).getTime()
      if (Number.isNaN(itemDate)) throw new Error('invalid time')
      if (itemDate >= today) {
        groups[0].items.push(item)
      } else if (itemDate >= yesterday) {
        groups[1].items.push(item)
      } else {
        groups[2].items.push(item)
      }
    } catch {
      groups[2].items.push(item)
    }
  }

  return groups.filter((g) => g.items.length > 0)
})
</script>

<style scoped>
/* VDS-36：侧栏只承担会话导航，不做品牌动效；颜色全部走 DS3 语义令牌 */
.left-sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
}

/* ============ Header ============ */
.sidebar-header {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
  padding: var(--vs-space-16) var(--vs-space-12) var(--vs-space-12);
  border-bottom: 1px solid color-mix(in oklab, var(--vs-rule) 48%, transparent);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  padding: 0 var(--vs-space-4);
}

.brand-mark {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
}

.mark-line {
  stroke: var(--vs-accent);
  stroke-width: 1.2;
  opacity: 0.45;
  stroke-linecap: round;
}

.mark-node {
  fill: var(--vs-accent);
  opacity: 0.9;
}

.mark-node-core {
  fill: var(--vs-accent);
  opacity: 1;
}

.brand-name {
  flex: 1;
  color: var(--vs-ink);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.01em;
}

/* Collapse button */
.collapse-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: var(--vs-radius-sm);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.collapse-btn:hover {
  background: color-mix(in oklab, var(--vs-ink) 6%, transparent);
  color: var(--vs-ink);
}

/* New Chat Button */
.new-chat-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  width: 100%;
  min-height: 40px;
  padding: 0 var(--vs-space-12);
  border: 1px solid transparent;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
  font-family: inherit;
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.new-chat-btn:hover {
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.new-chat-btn:active {
  transform: translateY(1px);
}

/* ============ Body ============ */
.sidebar-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--vs-space-16);
  min-height: 0;
  padding: var(--vs-space-8) var(--vs-space-12);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--vs-edge-border) transparent;
}

.sidebar-body::-webkit-scrollbar {
  width: 4px;
}

.sidebar-body::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar-body::-webkit-scrollbar-thumb {
  background: var(--vs-edge-border);
  border-radius: 4px;
}

/* Empty state */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-12);
  padding: var(--vs-space-48) var(--vs-space-16);
}

.empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--vs-radius-md);
  background: var(--vs-raised);
  color: var(--vs-ink-muted);
}

.empty-text {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

/* History groups */
.history-group {
  margin-bottom: var(--vs-space-4);
}

.group-label {
  padding: var(--vs-space-8) var(--vs-space-12) var(--vs-space-4);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
  letter-spacing: 0.04em;
}

/* History item */
.history-item {
  position: relative;
  display: flex;
  align-items: stretch;
  width: 100%;
  padding: var(--vs-space-8) var(--vs-space-12) var(--vs-space-8) var(--vs-space-8);
  border: 0;
  border-radius: var(--vs-radius-md);
  background: transparent;
  cursor: pointer;
  text-align: left;
  transition: background-color var(--vs-duration-hover) var(--vs-ease-out);
}

.history-indicator {
  flex-shrink: 0;
  width: 3px;
  min-height: 28px;
  margin-right: var(--vs-space-12);
  border-radius: 2px;
  background: transparent;
  transition: background-color var(--vs-duration-hover) var(--vs-ease-out);
}

.history-item:hover {
  background: color-mix(in oklab, var(--vs-ink) 5%, transparent);
}

.history-item.active {
  background: var(--vs-chip-selected-bg);
  box-shadow: var(--vs-chip-selected-shadow);
}

.history-item.active .history-indicator {
  background: var(--vs-accent);
}

.history-item.active .history-title {
  color: var(--vs-chip-selected-ink);
}

.history-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.history-title {
  overflow: hidden;
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.history-time {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-variant-numeric: tabular-nums;
}

/* ============ Footer ============ */
.sidebar-footer {
  padding: var(--vs-space-8) var(--vs-space-12);
  border-top: 1px solid color-mix(in oklab, var(--vs-rule) 48%, transparent);
}

.footer-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.footer-btn:hover {
  background: color-mix(in oklab, var(--vs-ink) 6%, transparent);
  color: var(--vs-ink);
}

/* ============ 响应式 ============ */
@media (max-width: 1024px) {
  .sidebar-header {
    padding: var(--vs-space-12);
  }
}
</style>
