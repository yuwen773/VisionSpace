<template>
  <section class="asset-result" :data-result-id="result.resultId" aria-label="站内找图结果">
    <header class="result-heading">
      <div>
        <span class="eyebrow">团队素材</span>
        <h4>检索结果</h4>
      </div>
      <button type="button" @click="$emit('refresh')">刷新状态</button>
    </header>
    <p v-if="result.items.length === 0" class="result-empty">未找到符合条件的素材</p>
    <div v-else class="result-grid">
      <article v-for="item in result.items" :key="item.position" class="asset-item">
        <template v-if="item.status !== 'UNAVAILABLE' && item.assetRef">
          <button
            v-if="item.display"
            type="button"
            class="asset-preview"
            aria-label="预览素材"
            @click="$emit('preview', contentSrc(item.display.contentRef))"
          >
            <img
              :src="contentSrc(item.display.contentRef)"
              alt="团队素材预览"
              loading="lazy"
              @error="$emit('previewError')"
            />
          </button>
          <div class="asset-facts">
            <strong v-if="item.verifiedFacts?.width && item.verifiedFacts?.height"
              >{{ item.verifiedFacts.width }} × {{ item.verifiedFacts.height }}</strong
            >
            <span v-if="item.verifiedFacts?.dominantColor" class="color-fact">
              <i :style="{ backgroundColor: item.verifiedFacts.dominantColor }" />{{
                item.verifiedFacts.dominantColor
              }}
            </span>
            <span v-if="item.status === 'STALE'" class="stale">依据已过期，请重新检索</span>
            <span v-else>符合筛选条件</span>
          </div>
        </template>
        <p v-else class="unavailable">素材不可用</p>
      </article>
    </div>
    <footer>检索依据来自图片记录</footer>
  </section>
</template>

<script setup lang="ts">
import type { AssetResult } from '@/api-custom/assetSearch'
import { contentSrc } from '@/utils'

defineProps<{ result: AssetResult }>()
defineEmits<{ refresh: []; preview: [url: string]; previewError: [] }>()
</script>

<style scoped>
.asset-result {
  padding: var(--vs-space-16);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-lg);
  background: var(--vs-surface);
  font-family: var(--vs-font-sans);
}
.result-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--vs-space-16);
  margin-bottom: 14px;
}
.eyebrow {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  letter-spacing: 0.1em;
}
h4 {
  margin: var(--vs-space-4) 0 0;
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}
.result-heading button {
  border: 0;
  background: transparent;
  color: var(--vs-accent);
  font-family: var(--vs-font-sans);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  white-space: nowrap;
}
.result-heading button:hover {
  color: var(--vs-accent-hover);
}
.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: var(--vs-space-12);
}
.asset-item {
  overflow: hidden;
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-md);
}
.asset-preview {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: var(--vs-raised);
  cursor: zoom-in;
}
.asset-preview img {
  display: block;
  width: 100%;
  aspect-ratio: 16/10;
  object-fit: cover;
}
.asset-facts {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}
.asset-facts strong {
  color: var(--vs-ink);
  font-variant-numeric: tabular-nums;
  font-size: var(--vs-text-body);
}
.color-fact {
  display: flex;
  align-items: center;
  gap: 6px;
}
.color-fact i {
  width: 10px;
  height: 10px;
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-pill);
}
.stale {
  color: var(--vs-warning);
}
.unavailable,
.result-empty {
  padding: var(--vs-space-20) var(--vs-space-12);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
}
footer {
  margin-top: var(--vs-space-12);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
}
button:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}
@media (max-width: 640px) {
  .asset-result {
    padding: var(--vs-space-12);
  }

  .result-grid {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: var(--vs-space-8);
  }
}
</style>
