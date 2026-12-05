<template>
  <div class="resource-panel vs-glass vs-glass-g2 vs-shadow-2">
    <!-- 面板头部 -->
    <div class="panel-header">
      <div class="panel-title-group">
        <h3 class="panel-title">素材</h3>
        <span v-if="totalCount > 0" class="panel-count">{{ totalCount }}</span>
      </div>
      <button class="close-btn" @click="emit('close')" aria-label="关闭面板">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>

    <!-- Tab 切换 -->
    <div v-if="totalCount > 0" class="panel-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="tab-btn"
        :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
        <span v-if="tab.count > 0" class="tab-count">{{ tab.count }}</span>
      </button>
    </div>

    <!-- Tab 内容 -->
    <div class="panel-body">
      <AssetBoardEditor
        v-if="assetResults.length"
        :results="assetResults"
        :privacy-epoch="privacyEpoch"
        :thread-id="threadId"
        @preview="emit('previewImage', $event)"
        @access-denied="emit('privateAccessDenied')"
        @close-preview="emit('closePreview')"
        @session-bound="emit('sessionBound', $event)"
      />
      <div v-if="assetResults.length" class="asset-snapshots">
        <AssetResultCard
          v-for="result in assetResults"
          :key="result.resultId"
          :result="result"
          @refresh="emit('refreshAsset', result.resultId)"
          @preview="emit('previewImage', $event)"
          @preview-error="emit('assetUnavailable', result.resultId)"
        />
      </div>
      <!-- 空状态 -->
      <div v-if="totalCount === 0 && assetResults.length === 0" class="empty-state">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
        <p>暂无素材</p>
        <span>生成与检索的图片、链接会汇总在这里</span>
      </div>

      <!-- 图片 Tab -->
      <div v-else-if="activeTab === 'image'" class="image-grid">
        <div v-for="(img, index) in images" :key="index" class="image-item">
          <button
            type="button"
            class="image-item-preview"
            :aria-label="'预览图片：' + (img.title || index + 1)"
            @click="emit('previewImage', img.url)"
          >
            <img :src="img.url" :alt="img.title || '图片'" loading="lazy" />
          </button>
          <div class="image-overlay">
            <button
              type="button"
              class="overlay-btn"
              aria-label="下载图片"
              @click="emit('downloadImage', img.url)"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- 链接 Tab -->
      <div v-else-if="activeTab === 'link'" class="link-list">
        <SourceCard v-for="link in links" :key="link.url" :link="link" />
        <p v-if="links.length === 0" class="link-empty">这条回复没有附带链接</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { ImageResource, LinkResource } from './types'
import SourceCard from './SourceCard.vue'
import AssetResultCard from './AssetResultCard.vue'
import AssetBoardEditor from './AssetBoardEditor.vue'
import type { AssetResult } from '@/api-custom/assetSearch'

export type { ImageResource, LinkResource }

interface Props {
  images?: ImageResource[]
  links?: LinkResource[]
  assetResults?: AssetResult[]
  privacyEpoch?: number
  threadId?: string
}

const props = withDefaults(defineProps<Props>(), {
  images: () => [],
  links: () => [],
  assetResults: () => [],
  privacyEpoch: 0,
})

const emit = defineEmits<{
  (e: 'sessionBound', threadId: string): void
  (e: 'close'): void
  (e: 'previewImage', url: string): void
  (e: 'downloadImage', url: string): void
  (e: 'refreshAsset', resultId: string): void
  (e: 'assetUnavailable', resultId: string): void
  (e: 'privateAccessDenied'): void
  (e: 'closePreview'): void
}>()

const activeTab = ref<'image' | 'link'>('image')

// 只有链接没有图片时（例如纯检索结果）默认落到「链接」页，
// 否则用户打开面板看到的是空网格
watch(
  () => [props.images.length, props.links.length] as const,
  ([imageCount, linkCount]) => {
    if (imageCount === 0 && linkCount > 0) activeTab.value = 'link'
    else if (linkCount === 0 && imageCount > 0) activeTab.value = 'image'
  },
  { immediate: true },
)

const tabs = computed(() => [
  { key: 'image' as const, label: '图片', count: props.images.length },
  { key: 'link' as const, label: '链接', count: props.links.length },
])

const totalCount = computed(() => props.images.length + props.links.length)
</script>

<style scoped>
.asset-snapshots {
  display: grid;
  gap: var(--vs-space-12);
  padding: var(--vs-space-12);
}

/* 浮在画布上的 G2 玻璃卡（VDS-36） */
.resource-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border-radius: var(--vs-radius-xl);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
}

.panel-header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  padding: var(--vs-space-16);
  border-bottom: 1px solid color-mix(in oklab, var(--vs-rule) 52%, transparent);
}

.panel-title-group {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
}

.panel-title {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
}

.panel-count {
  padding: 1px 8px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  font-size: 11px;
  font-weight: 600;
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.close-btn:hover {
  background: color-mix(in oklab, var(--vs-ink) 6%, transparent);
  color: var(--vs-ink);
}

/* 分段式 Tab */
.panel-tabs {
  display: flex;
  flex-shrink: 0;
  gap: var(--vs-space-4);
  margin: var(--vs-space-12) var(--vs-space-12) 0;
  padding: 3px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: color-mix(in oklab, var(--vs-raised) 62%, transparent);
}

.tab-btn {
  display: inline-flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 32px;
  padding: 0 var(--vs-space-12);
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  font-family: inherit;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out);
}

.tab-btn:hover {
  color: var(--vs-ink);
}

.tab-btn.active {
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
}

.tab-count {
  padding: 0 5px;
  border-radius: var(--vs-radius-pill);
  background: color-mix(in oklab, var(--vs-ink) 8%, transparent);
  font-size: 10px;
  font-weight: 600;
}

.panel-body {
  flex: 1;
  padding: var(--vs-space-12);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--vs-edge-border) transparent;
}

.panel-body::-webkit-scrollbar {
  width: 4px;
}

.panel-body::-webkit-scrollbar-thumb {
  border-radius: 4px;
  background: var(--vs-edge-border);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  height: 100%;
  padding: var(--vs-space-40) var(--vs-space-20);
  color: var(--vs-ink-muted);
  text-align: center;
}

.empty-state svg {
  margin-bottom: var(--vs-space-4);
  opacity: 0.5;
}

.empty-state p {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-medium);
}

.empty-state span {
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

/* Image grid */
.image-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--vs-space-8);
}

.image-item {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: var(--vs-radius-md);
  background: var(--vs-raised);
}

.image-item-preview {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.image-item-preview:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: -2px;
}

.image-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s ease;
}

.image-item:hover img {
  transform: scale(1.04);
}

.image-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease;
}

.image-item:hover .image-overlay,
.image-item:focus-within .image-overlay {
  opacity: 1;
}

.overlay-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  cursor: pointer;
  pointer-events: auto;
  backdrop-filter: blur(8px);
  transition: background-color 0.15s ease;
}

.overlay-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* Link list */
.link-list {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-8);
}

.link-empty {
  margin: var(--vs-space-16) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  text-align: center;
}

/* ============ 响应式 ============ */
@media (max-width: 768px) {
  .asset-snapshots {
    gap: var(--vs-space-12);
    padding: var(--vs-space-12);
  }

  .panel-header {
    padding: var(--vs-space-12);
  }

  .image-grid {
    gap: 6px;
  }
}
</style>
