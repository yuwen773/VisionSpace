<template>
  <article class="sa-card vs-glass vs-glass-g2 vs-shadow-2">
    <header class="sa-card__head">
      <span class="sa-card__icon" aria-hidden="true">
        <Tag :size="18" />
      </span>
      <h2 class="sa-card__title">标签分布</h2>
      <span v-if="totalCount > 0" class="sa-badge">{{ totalCount }} 个标签</span>
    </header>

    <div class="sa-card__body">
      <div v-if="loading" class="sa-state" role="status">
        <Loader2 :size="24" class="sa-spin" aria-hidden="true" />
      </div>
      <div v-else-if="!hasData" class="sa-state">
        <Tag :size="28" aria-hidden="true" />
        <span>暂无标签数据</span>
      </div>
      <div v-else class="sa-cloud">
        <span
          v-for="item in tagData"
          :key="item.tag"
          class="sa-tag-chip"
          :class="{ 'is-hot': item.count / maxCount > 0.65 }"
        >
          <span>{{ item.tag }}</span>
          <em class="sa-tag-count">{{ item.count }}</em>
        </span>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { Loader2, Tag } from 'lucide-vue-next'
import { getSpaceTagAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
import { toId } from '@/utils'

interface Props {
  queryAll?: boolean
  queryPublic?: boolean
  spaceId?: number | string
}

const props = withDefaults(defineProps<Props>(), {
  queryAll: false,
  queryPublic: false,
})

const emit = defineEmits<{ (e: 'updateCount', count: number): void }>()

const loading = ref(false)
const dataList = ref<API.SpaceTagAnalyzeResponse[]>([])

const hasData = computed(() => dataList.value && dataList.value.length > 0)
const totalCount = computed(() => dataList.value?.length || 0)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceTagAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: toId(props.spaceId),
    })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data ?? []
      emit('updateCount', dataList.value.length)
    } else {
      message.error('获取标签分析失败')
    }
  } catch {
    message.error('获取标签分析失败')
  } finally {
    loading.value = false
  }
}

watchEffect(() => {
  void fetchData()
})

const tagData = computed(() => {
  if (!dataList.value) return []
  return dataList.value
    .filter((item) => item && item.tag && item.count)
    .map((item) => ({
      tag: String(item.tag || ''),
      count: Number(item.count) || 0,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
})

const maxCount = computed(() => {
  if (!tagData.value.length) return 1
  return Math.max(...tagData.value.map((t) => t.count))
})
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
  font-weight: var(--vs-weight-medium);
  font-variant-numeric: tabular-nums;
}

.sa-card__body {
  min-height: 280px;
}

.sa-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  height: 280px;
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

.sa-cloud {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 10px;
  padding: var(--vs-space-8) 0;
}

.sa-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: var(--vs-radius-pill);
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-chip-shadow);

  &.is-hot {
    background: var(--vs-accent-soft);
    border-color: color-mix(in oklab, var(--vs-accent) 26%, transparent);
    color: var(--vs-accent);
  }
}

.sa-tag-count {
  font-style: normal;
  font-family: var(--vs-font-mono);
  font-size: 11px;
  font-weight: var(--vs-weight-semibold);
  font-variant-numeric: tabular-nums;
  padding: 1px 7px;
  border-radius: var(--vs-radius-pill);
  background: color-mix(in oklab, var(--vs-accent) 14%, transparent);
  color: var(--vs-accent);
}
</style>
