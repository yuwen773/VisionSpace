<template>
  <article class="sa-card vs-glass vs-glass-g2 vs-shadow-2">
    <header class="sa-card__head">
      <span class="sa-card__icon" aria-hidden="true">
        <BarChart3 :size="18" />
      </span>
      <h2 class="sa-card__title">空间使用排行</h2>
      <span class="sa-badge">TOP 10</span>
    </header>

    <div class="sa-card__body">
      <div v-if="loading" class="sa-state" role="status">
        <Loader2 :size="24" class="sa-spin" aria-hidden="true" />
      </div>
      <div v-else-if="!hasData" class="sa-state">
        <BarChart3 :size="28" aria-hidden="true" />
        <span>暂无排行数据</span>
      </div>
      <ol v-else class="sa-rank-list">
        <li v-for="(space, index) in dataList" :key="space.id" class="sa-rank-item">
          <span class="sa-rank-pos" :class="{ 'is-top': index < 3 }">
            {{ index + 1 }}
          </span>
          <div class="sa-rank-info">
            <span class="sa-rank-name">{{ space.spaceName || `空间 ${space.id}` }}</span>
            <div class="sa-rank-bar" aria-hidden="true">
              <div
                class="sa-rank-fill"
                :style="{ width: `${getPercent(space.totalSize ?? 0)}%` }"
              ></div>
            </div>
          </div>
          <span class="sa-rank-val">{{ formatSize(space.totalSize || 0) }}</span>
        </li>
      </ol>
    </div>
  </article>
</template>

<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { BarChart3, Loader2 } from 'lucide-vue-next'
import { getSpaceRankAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
import { formatSize } from '@/utils'

interface Props {
  queryAll?: boolean
  queryPublic?: boolean
  spaceId?: number | string
}

withDefaults(defineProps<Props>(), {
  queryAll: false,
  queryPublic: false,
})

const loading = ref(false)
const dataList = ref<API.Space[]>([])

const hasData = computed(() => dataList.value && dataList.value.length > 0)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceRankAnalyzeUsingPost({ topN: 10 })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取空间排行失败')
    }
  } catch {
    message.error('获取空间排行失败')
  } finally {
    loading.value = false
  }
}

watchEffect(() => {
  void fetchData()
})

const maxSize = computed(() => {
  if (!dataList.value.length) return 0
  return Math.max(...dataList.value.map((s) => s.totalSize || 0))
})

const getPercent = (size: number) => {
  if (!maxSize.value) return 0
  return Math.min(100, ((size || 0) / maxSize.value) * 100)
}
</script>

<style scoped lang="less">
.sa-card {
  height: 100%;
  padding: var(--vs-space-24);
  border-radius: var(--vs-radius-xl);
}

.sa-card__head {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  margin-bottom: var(--vs-space-20);
}

.sa-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--vs-radius-md);
  background: var(--vs-accent-soft);
  color: var(--vs-accent);
}

.sa-card__title {
  margin: 0;
  flex: 1;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.sa-badge {
  padding: 4px 12px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 22%, transparent);
  color: var(--vs-accent);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: 0.04em;
}

.sa-card__body {
  min-height: 220px;
}

.sa-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  height: 220px;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
}

.sa-spin {
  color: var(--vs-accent);
  animation: sa-rotate 0.8s linear infinite;
}

@keyframes sa-rotate {
  to {
    transform: rotate(360deg);
  }
}

.sa-rank-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sa-rank-item {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  padding: 12px var(--vs-space-16);
  border-radius: var(--vs-radius-md);
  background: color-mix(in oklab, var(--vs-raised) 65%, transparent);
  border: 1px solid var(--vs-rule);
}

.sa-rank-pos {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: var(--vs-radius-sm);
  background: var(--vs-chip-bg);
  border: 1px solid var(--vs-chip-border);
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-mono);
  font-size: 12px;
  font-weight: var(--vs-weight-semibold);
  font-variant-numeric: tabular-nums;

  &.is-top {
    background: var(--vs-accent-soft);
    border-color: color-mix(in oklab, var(--vs-accent) 30%, transparent);
    color: var(--vs-accent);
  }
}

.sa-rank-info {
  flex: 1;
  min-width: 0;
}

.sa-rank-name {
  display: block;
  margin-bottom: 6px;
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sa-rank-bar {
  height: 6px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-surface);
  overflow: hidden;
}

.sa-rank-fill {
  height: 100%;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent);
  transition: width 0.5s var(--vs-ease-out);
}

.sa-rank-val {
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-code);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
