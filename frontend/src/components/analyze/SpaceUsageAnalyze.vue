<template>
  <article class="sa-card vs-glass vs-glass-g2 vs-shadow-2">
    <header class="sa-card__head">
      <span class="sa-card__icon" aria-hidden="true">
        <HardDrive :size="18" />
      </span>
      <h2 class="sa-card__title">空间存储概览</h2>
    </header>

    <div v-if="data" class="sa-usage-body">
      <div class="sa-gauges">
        <!-- 存储空间仪表 -->
        <div class="sa-gauge">
          <div class="sa-gauge__ring">
            <svg viewBox="0 0 180 180" class="sa-gauge__svg" aria-hidden="true">
              <circle cx="90" cy="90" r="76" class="sa-gauge__track" />
              <circle
                cx="90"
                cy="90"
                r="76"
                class="sa-gauge__arc"
                :stroke-dasharray="CIRCUMFERENCE"
                :stroke-dashoffset="storageDashOffset"
              />
            </svg>
            <div class="sa-gauge__center">
              <span class="sa-gauge__pct">{{ Math.round(data?.sizeUsageRatio || 0) }}%</span>
              <span class="sa-gauge__caption">容量占比</span>
            </div>
          </div>
          <div class="sa-gauge__meta">
            <span class="sa-gauge__used">{{ formatSize(data?.usedSize || 0) }}</span>
            <template v-if="data.maxSize != null">
              <span class="sa-gauge__sep">/</span>
              <span class="sa-gauge__max">{{ formatSize(data.maxSize) }}</span>
            </template>
          </div>
        </div>

        <!-- 图片数量仪表 -->
        <div class="sa-gauge">
          <div class="sa-gauge__ring">
            <svg viewBox="0 0 180 180" class="sa-gauge__svg" aria-hidden="true">
              <circle cx="90" cy="90" r="76" class="sa-gauge__track" />
              <circle
                cx="90"
                cy="90"
                r="76"
                class="sa-gauge__arc sa-gauge__arc--info"
                :stroke-dasharray="CIRCUMFERENCE"
                :stroke-dashoffset="countDashOffset"
              />
            </svg>
            <div class="sa-gauge__center">
              <span class="sa-gauge__pct">{{ Math.round(data?.countUsageRatio || 0) }}%</span>
              <span class="sa-gauge__caption">数量占比</span>
            </div>
          </div>
          <div class="sa-gauge__meta">
            <span class="sa-gauge__used">{{ data?.usedCount || 0 }}</span>
            <template v-if="data.maxCount != null">
              <span class="sa-gauge__sep">/</span>
              <span class="sa-gauge__max">{{ data.maxCount }}</span>
            </template>
          </div>
        </div>
      </div>

      <dl class="sa-detail-list">
        <div class="sa-detail-row">
          <dt class="sa-detail-label">
            <ImageIcon :size="15" aria-hidden="true" />
            <span>图片总数</span>
          </dt>
          <dd class="sa-detail-val">{{ data?.usedCount || 0 }} 张</dd>
        </div>
        <div class="sa-detail-row">
          <dt class="sa-detail-label">
            <HardDrive :size="15" aria-hidden="true" />
            <span>已用容量</span>
          </dt>
          <dd class="sa-detail-val">{{ formatSize(data?.usedSize || 0) }}</dd>
        </div>
        <div class="sa-detail-row">
          <dt class="sa-detail-label">
            <Gauge :size="15" aria-hidden="true" />
            <span>单张均重</span>
          </dt>
          <dd class="sa-detail-val">{{ avgSize }}</dd>
        </div>
      </dl>
    </div>
    <p v-else class="sa-usage-status" role="status">
      {{ loading ? '正在加载空间用量…' : '空间用量暂时无法加载，请刷新数据。' }}
    </p>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Gauge, HardDrive, Image as ImageIcon } from 'lucide-vue-next'
import { formatSize } from '@/utils'

const props = defineProps<{ data?: API.SpaceUsageAnalyzeResponse; loading: boolean }>()

const CIRCUMFERENCE = 2 * Math.PI * 76

const storageDashOffset = computed(() => {
  const pct = Math.max(0, Math.min(100, props.data?.sizeUsageRatio || 0))
  return CIRCUMFERENCE * (1 - pct / 100)
})

const countDashOffset = computed(() => {
  const pct = Math.max(0, Math.min(100, props.data?.countUsageRatio || 0))
  return CIRCUMFERENCE * (1 - pct / 100)
})

const avgSize = computed(() => {
  if (!props.data?.usedSize || !props.data?.usedCount) return '0 KB'
  return formatSize(props.data.usedSize / props.data.usedCount)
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

.sa-usage-body {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.85fr);
  gap: var(--vs-space-24);
  align-items: center;
}

.sa-usage-status {
  color: var(--vs-ink-muted);
}

.sa-gauges {
  display: flex;
  justify-content: space-around;
  align-items: center;
  gap: var(--vs-space-24);
  flex-wrap: wrap;
}

.sa-gauge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--vs-space-12);
}

.sa-gauge__ring {
  position: relative;
  width: 144px;
  height: 144px;
}

.sa-gauge__svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.sa-gauge__track {
  fill: none;
  stroke: var(--vs-raised);
  stroke-width: 11;
}

.sa-gauge__arc {
  fill: none;
  stroke: var(--vs-accent);
  stroke-width: 11;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.6s var(--vs-ease-out);

  &--info {
    stroke: var(--vs-info);
  }
}

.sa-gauge__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}

.sa-gauge__pct {
  font-size: 26px;
  line-height: 1.1;
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.sa-gauge__caption {
  margin-top: 4px;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.sa-gauge__meta {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}

.sa-gauge__used {
  font-size: var(--vs-text-body-large);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.sa-gauge__sep,
.sa-gauge__max {
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.sa-detail-list {
  margin: 0;
  padding: var(--vs-space-16);
  border-radius: var(--vs-radius-lg);
  background: color-mix(in oklab, var(--vs-raised) 65%, transparent);
  border: 1px solid var(--vs-rule);
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.sa-detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-12);
}

.sa-detail-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: var(--vs-text-body);
  color: var(--vs-ink-muted);

  svg {
    color: var(--vs-accent);
  }
}

.sa-detail-val {
  margin: 0;
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-code);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 820px) {
  .sa-usage-body {
    grid-template-columns: 1fr;
  }
}
</style>
