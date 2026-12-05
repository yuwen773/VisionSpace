<template>
  <article class="sa-card vs-glass vs-glass-g2 vs-shadow-2">
    <header class="sa-card__head">
      <span class="sa-card__icon" aria-hidden="true">
        <Folder :size="18" />
      </span>
      <h2 class="sa-card__title">分类分布分析</h2>
    </header>

    <div class="sa-card__body">
      <div v-if="loading" class="sa-state" role="status">
        <Loader2 :size="24" class="sa-spin" aria-hidden="true" />
      </div>
      <div v-else-if="!hasData" class="sa-state">
        <Folder :size="28" aria-hidden="true" />
        <span>暂无分类数据</span>
      </div>
      <div v-else class="sa-chart-box">
        <v-chart :option="options" autoresize style="height: 280px; width: 100%" />
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { Folder, Loader2 } from 'lucide-vue-next'
import VChart from 'vue-echarts'
import 'echarts'
import { getSpaceCategoryAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
import { toId } from '@/utils'
import { useTheme } from '@/composables/useTheme'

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
const { currentTheme } = useTheme()

const loading = ref(false)
const dataList = ref<API.SpaceCategoryAnalyzeResponse[]>([])

const hasData = computed(() => dataList.value && dataList.value.length > 0)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceCategoryAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: toId(props.spaceId),
    })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data ?? []
      emit('updateCount', dataList.value.length)
    } else {
      message.error('获取分类分析失败')
    }
  } catch {
    message.error('获取分类分析失败')
  } finally {
    loading.value = false
  }
}

watchEffect(() => {
  void fetchData()
})

const options = computed(() => {
  const isDark = currentTheme.value === 'aurora'
  const ink = isDark ? '#F5F5FC' : '#17182A'
  const muted = isDark ? '#BEC3D8' : '#555A70'
  const rule = isDark ? 'rgba(196, 181, 253, 0.14)' : 'rgba(109, 40, 217, 0.1)'
  const accent = isDark ? '#C4B5FD' : '#6D28D9'
  const secondary = isDark ? '#93C5FD' : '#1D4ED8'

  const categories = dataList.value?.map((item) => item.category || '未分类') || []
  const countData = dataList.value?.map((item) => item.count || 0) || []
  const sizeData =
    dataList.value?.map((item) => Number(((item.totalSize || 0) / (1024 * 1024)).toFixed(2))) || []

  return {
    tooltip: {
      trigger: 'axis',
      backgroundColor: isDark ? 'rgba(23, 27, 45, 0.94)' : 'rgba(255, 255, 255, 0.96)',
      borderColor: rule,
      textStyle: { color: ink },
    },
    legend: {
      data: ['图片数量', '总大小 (MB)'],
      bottom: 0,
      textStyle: { color: muted },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '16%',
      top: '12%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisLine: { lineStyle: { color: rule } },
      axisLabel: { color: muted },
    },
    yAxis: [
      {
        type: 'value',
        name: '数量',
        nameTextStyle: { color: muted },
        position: 'left',
        axisLine: { show: true, lineStyle: { color: accent } },
        axisLabel: { color: muted },
        splitLine: { lineStyle: { color: rule } },
      },
      {
        type: 'value',
        name: '大小 (MB)',
        nameTextStyle: { color: muted },
        position: 'right',
        axisLine: { show: true, lineStyle: { color: secondary } },
        axisLabel: { color: muted },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '图片数量',
        type: 'bar',
        data: countData,
        itemStyle: {
          color: accent,
          borderRadius: [6, 6, 0, 0],
        },
        barMaxWidth: 28,
      },
      {
        name: '总大小 (MB)',
        type: 'bar',
        data: sizeData,
        yAxisIndex: 1,
        itemStyle: {
          color: secondary,
          borderRadius: [6, 6, 0, 0],
        },
        barMaxWidth: 28,
      },
    ],
  }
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
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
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
</style>
