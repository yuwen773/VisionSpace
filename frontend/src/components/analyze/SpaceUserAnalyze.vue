<template>
  <article class="sa-card vs-glass vs-glass-g2 vs-shadow-2">
    <header class="sa-card__head">
      <span class="sa-card__icon" aria-hidden="true">
        <TrendingUp :size="18" />
      </span>
      <h2 class="sa-card__title">用户上传趋势</h2>

      <div class="sa-time-switch" role="tablist" aria-label="统计周期">
        <button
          v-for="item in timeOptions"
          :key="item.value"
          type="button"
          role="tab"
          class="sa-time-btn vs-focus-ring"
          :class="{ 'is-active': timeDimension === item.value }"
          :aria-selected="timeDimension === item.value"
          @click="timeDimension = item.value"
        >
          {{ item.label }}
        </button>
      </div>
    </header>

    <div class="sa-card__body">
      <div v-if="loading" class="sa-state" role="status">
        <Loader2 :size="24" class="sa-spin" aria-hidden="true" />
      </div>
      <div v-else-if="!hasData" class="sa-state">
        <TrendingUp :size="28" aria-hidden="true" />
        <span>暂无上传趋势数据</span>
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
import { Loader2, TrendingUp } from 'lucide-vue-next'
import VChart from 'vue-echarts'
import 'echarts'
import { getSpaceUserAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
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
const timeDimension = ref<'day' | 'week' | 'month'>('day')
const dataList = ref<API.SpaceUserAnalyzeResponse[]>([])

const timeOptions = [
  { label: '日', value: 'day' as const },
  { label: '周', value: 'week' as const },
  { label: '月', value: 'month' as const },
]

const hasData = computed(() => dataList.value && dataList.value.length > 0)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceUserAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: toId(props.spaceId),
      timeDimension: timeDimension.value,
    })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取上传趋势失败')
    }
  } catch {
    message.error('获取上传趋势失败')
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
  const surface = isDark ? '#171B2D' : '#FFFFFF'
  const rule = isDark ? 'rgba(196, 181, 253, 0.14)' : 'rgba(109, 40, 217, 0.1)'
  const accent = isDark ? '#C4B5FD' : '#6D28D9'

  const periods = dataList.value?.map((item) => item.period) || []
  const counts = dataList.value?.map((item) => item.count || 0) || []

  return {
    tooltip: {
      trigger: 'axis',
      backgroundColor: isDark ? 'rgba(23, 27, 45, 0.94)' : 'rgba(255, 255, 255, 0.96)',
      borderColor: rule,
      textStyle: { color: ink },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      top: '14%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: periods,
      boundaryGap: false,
      axisLine: { lineStyle: { color: rule } },
      axisLabel: { color: muted, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      name: '上传数量',
      nameTextStyle: { color: muted },
      axisLine: { show: true, lineStyle: { color: accent } },
      axisLabel: { color: muted },
      splitLine: { lineStyle: { color: rule } },
    },
    series: [
      {
        name: '上传数量',
        type: 'line',
        data: counts,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: {
          color: accent,
          width: 2.5,
        },
        itemStyle: {
          color: accent,
          borderColor: surface,
          borderWidth: 2,
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: isDark ? 'rgba(196, 181, 253, 0.24)' : 'rgba(109, 40, 217, 0.18)',
              },
              { offset: 1, color: 'rgba(109, 40, 217, 0)' },
            ],
          },
        },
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
  flex-wrap: wrap;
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

.sa-time-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: var(--vs-radius-pill);
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
}

.sa-time-btn {
  min-width: 36px;
  min-height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    color: var(--vs-ink);
  }

  &.is-active {
    background: var(--vs-chip-selected-bg);
    color: var(--vs-chip-selected-ink);
    font-weight: var(--vs-weight-semibold);
    box-shadow: var(--vs-chip-selected-shadow);
  }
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
