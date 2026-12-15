<template>
  <article class="sa-card vs-glass vs-glass-g2 vs-shadow-2">
    <header class="sa-card__head">
      <span class="sa-card__icon" aria-hidden="true">
        <PieChart :size="18" />
      </span>
      <h2 class="sa-card__title">图片大小分布</h2>
    </header>

    <div class="sa-card__body">
      <div v-if="loading" class="sa-state" role="status">
        <Loader2 :size="24" class="sa-spin" aria-hidden="true" />
      </div>
      <div v-else-if="!hasData" class="sa-state">
        <PieChart :size="28" aria-hidden="true" />
        <span>暂无大小分布数据</span>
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
import { Loader2, PieChart } from 'lucide-vue-next'
import VChart from 'vue-echarts'
import 'echarts'
import { getSpaceSizeAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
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

const { currentTheme } = useTheme()
const loading = ref(false)
const dataList = ref<API.SpaceSizeAnalyzeResponse[]>([])

const hasData = computed(() => dataList.value && dataList.value.length > 0)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceSizeAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: toId(props.spaceId),
    })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取图片大小分布失败')
    }
  } catch {
    message.error('获取图片大小分布失败')
  } finally {
    loading.value = false
  }
}

watchEffect(() => {
  void fetchData()
})

const options = computed(() => {
  const isDark = currentTheme.value === 'aurora'
  // 图表色从当前主题的语义令牌读取（读取失败时用对应主题的已知角色值兜底）
  const rootStyle =
    typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null
  const token = (name: string, fallback: string) =>
    rootStyle?.getPropertyValue(name).trim() || fallback
  const ink = token('--vs-ink', isDark ? '#F5F5FC' : '#17182A')
  const muted = token('--vs-ink-muted', isDark ? '#BEC3D8' : '#555A70')
  const surface = token('--vs-surface', isDark ? '#171B2D' : '#FFFFFF')
  const rule = token('--vs-rule', isDark ? 'rgba(196, 181, 253, 0.14)' : 'rgba(109, 40, 217, 0.12)')
  const pieColors = [
    token('--vs-accent', isDark ? '#C4B5FD' : '#6D28D9'),
    token('--vs-info', isDark ? '#93C5FD' : '#1D4ED8'),
    token('--vs-success', isDark ? '#6EE7B7' : '#047857'),
    token('--vs-warning', isDark ? '#FCD34D' : '#B45309'),
    token('--vs-danger', isDark ? '#FCA5A5' : '#B91C1C'),
  ]

  const pieData =
    dataList.value?.map((item, index: number) => ({
      name: item.sizeRange || '未知',
      value: item.count || 0,
      itemStyle: {
        color: pieColors[index % pieColors.length],
      },
    })) || []

  const total = pieData.reduce((sum, item) => sum + item.value, 0)

  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: isDark ? 'rgba(23, 27, 45, 0.94)' : 'rgba(255, 255, 255, 0.96)',
      borderColor: rule,
      textStyle: { color: ink },
      formatter: '{b}: {c} ({d}%)',
    },
    legend: {
      orient: 'vertical',
      right: '4%',
      top: 'center',
      textStyle: { color: muted },
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
    },
    series: [
      {
        name: '图片大小',
        type: 'pie',
        radius: ['48%', '72%'],
        center: ['36%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 6,
          borderColor: surface,
          borderWidth: 2,
        },
        label: {
          show: false,
          position: 'center',
        },
        emphasis: {
          label: {
            show: true,
            formatter: () => `{total|${total}}\n{label|张图片}`,
            rich: {
              total: {
                fontSize: 24,
                fontWeight: 600,
                color: ink,
              },
              label: {
                fontSize: 12,
                color: muted,
                padding: [6, 0, 0, 0],
              },
            },
          },
        },
        labelLine: {
          show: false,
        },
        data: pieData,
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
