<template>
  <div id="spaceAnalyzePage" class="sa-page" :class="{ 'is-dark': currentTheme === 'aurora' }">
    <div class="sa-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="sa-shell">
      <!-- 顶部导航栏 -->
      <header class="sa-header">
        <div class="sa-header__left">
          <button type="button" class="sa-pill-btn vs-focus-ring" @click="goBack">
            <ArrowLeft :size="16" aria-hidden="true" />
            <span>返回</span>
          </button>

          <div class="sa-title-group">
            <h1 class="sa-title">空间图库分析</h1>
            <span v-if="queryAll" class="sa-scope-pill">全部空间</span>
            <span v-else-if="queryPublic" class="sa-scope-pill">公共图库</span>
            <router-link
              v-else-if="spaceId"
              :to="`/space/${spaceId}`"
              class="sa-scope-pill sa-scope-pill--link vs-focus-ring"
            >
              <span>空间 {{ spaceId }}</span>
              <ArrowUpRight :size="13" aria-hidden="true" />
            </router-link>
          </div>
        </div>

        <button
          type="button"
          class="sa-pill-btn vs-focus-ring"
          :disabled="usageLoading"
          @click="refreshData"
        >
          <RefreshCw :size="15" :class="{ 'sa-spin': refreshing }" aria-hidden="true" />
          <span>刷新数据</span>
        </button>
      </header>

      <!-- 概览指标卡 -->
      <section class="sa-overview" aria-label="空间核心指标">
        <div class="sa-overview-grid">
          <article class="sa-kpi vs-glass vs-glass-g2 vs-shadow-1">
            <div class="sa-kpi__top">
              <span class="sa-kpi__label">存储使用</span>
              <span class="sa-kpi__icon" aria-hidden="true">
                <HardDrive :size="18" />
              </span>
            </div>
            <div class="sa-kpi__numbers">
              <span class="sa-kpi__value">{{
                usageData?.usedSize != null ? formatSize(usageData.usedSize) : '—'
              }}</span>
              <span v-if="usageData?.maxSize != null" class="sa-kpi__max"
                >/ {{ formatSize(usageData.maxSize) }}</span
              >
            </div>
            <div class="sa-kpi__bar" aria-hidden="true">
              <div
                class="sa-kpi__fill"
                :style="{ width: `${Math.min(100, usageData?.sizeUsageRatio || 0)}%` }"
              ></div>
            </div>
          </article>

          <article class="sa-kpi vs-glass vs-glass-g2 vs-shadow-1">
            <div class="sa-kpi__top">
              <span class="sa-kpi__label">图片数量</span>
              <span class="sa-kpi__icon" aria-hidden="true">
                <ImageIcon :size="18" />
              </span>
            </div>
            <div class="sa-kpi__numbers">
              <span class="sa-kpi__value">{{ usageData?.usedCount ?? '—' }}</span>
              <span v-if="usageData?.maxCount != null" class="sa-kpi__max"
                >/ {{ usageData.maxCount }}</span
              >
            </div>
            <div class="sa-kpi__bar" aria-hidden="true">
              <div
                class="sa-kpi__fill sa-kpi__fill--info"
                :style="{ width: `${Math.min(100, usageData?.countUsageRatio || 0)}%` }"
              ></div>
            </div>
          </article>

          <article class="sa-kpi vs-glass vs-glass-g2 vs-shadow-1">
            <div class="sa-kpi__top">
              <span class="sa-kpi__label">分类统计</span>
              <span class="sa-kpi__icon" aria-hidden="true">
                <Folder :size="18" />
              </span>
            </div>
            <div class="sa-kpi__numbers">
              <span class="sa-kpi__value">{{ categoryCount ?? '—' }}</span>
              <span class="sa-kpi__max">个分类</span>
            </div>
          </article>

          <article class="sa-kpi vs-glass vs-glass-g2 vs-shadow-1">
            <div class="sa-kpi__top">
              <span class="sa-kpi__label">标签统计</span>
              <span class="sa-kpi__icon" aria-hidden="true">
                <Tag :size="18" />
              </span>
            </div>
            <div class="sa-kpi__numbers">
              <span class="sa-kpi__value">{{ tagCount ?? '—' }}</span>
              <span class="sa-kpi__max">个标签</span>
            </div>
          </article>
        </div>
      </section>

      <!-- 分析图表网格 -->
      <section class="sa-charts" aria-label="维度分析图表">
        <div :key="refreshKey" class="sa-charts-grid">
          <div class="sa-chart-cell sa-chart-cell--wide">
            <SpaceUsageAnalyze :data="usageData" :loading="usageLoading" />
          </div>

          <div class="sa-chart-cell">
            <SpaceCategoryAnalyze
              :spaceId="spaceId"
              :queryAll="queryAll"
              :queryPublic="queryPublic"
              @updateCount="categoryCount = $event"
            />
          </div>

          <div class="sa-chart-cell">
            <SpaceTagAnalyze
              :spaceId="spaceId"
              :queryAll="queryAll"
              :queryPublic="queryPublic"
              @updateCount="tagCount = $event"
            />
          </div>

          <div class="sa-chart-cell">
            <SpaceSizeAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
          </div>

          <div class="sa-chart-cell">
            <SpaceUserAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
          </div>

          <div v-if="isAdmin" class="sa-chart-cell sa-chart-cell--wide">
            <SpaceRankAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  ArrowLeft,
  ArrowUpRight,
  Folder,
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  Tag,
} from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import { getSpaceUsageAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
import { formatSize, toId } from '@/utils'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'
import SpaceUsageAnalyze from '@/components/analyze/SpaceUsageAnalyze.vue'
import SpaceCategoryAnalyze from '@/components/analyze/SpaceCategoryAnalyze.vue'
import SpaceTagAnalyze from '@/components/analyze/SpaceTagAnalyze.vue'
import SpaceSizeAnalyze from '@/components/analyze/SpaceSizeAnalyze.vue'
import SpaceUserAnalyze from '@/components/analyze/SpaceUserAnalyze.vue'
import SpaceRankAnalyze from '@/components/analyze/SpaceRankAnalyze.vue'

const route = useRoute()
const router = useRouter()
const loginUserStore = useLoginUserStore()
const { currentTheme } = useTheme()

const ribbonAsset = computed(() =>
  currentTheme.value === 'aurora' ? DS3_OPTICAL_RIBBON.dark : DS3_OPTICAL_RIBBON.light,
)

const categoryCount = ref<number>()
const tagCount = ref<number>()
const refreshKey = ref(0)
const refreshing = ref(false)

const spaceId = computed(() => toId(route.query?.spaceId as string | undefined))
const queryAll = computed(() => !!route.query?.queryAll)
const queryPublic = computed(() => !!route.query?.queryPublic)
const isAdmin = computed(() => loginUserStore.loginUser.userRole === 'admin')

const usageData = ref<API.SpaceUsageAnalyzeResponse>()
const usageLoading = ref(true)

const fetchUsageData = async () => {
  usageLoading.value = true
  usageData.value = undefined
  try {
    const res = await getSpaceUsageAnalyzeUsingPost({
      queryAll: queryAll.value,
      queryPublic: queryPublic.value,
      spaceId: spaceId.value,
    })
    if (res.data.code === 0 && res.data.data) {
      usageData.value = res.data.data
    } else {
      // 与其余分析卡片一致：失败要给出可见提示，而不是只把指标留成「—」
      message.error('获取空间使用数据失败')
    }
  } catch (error) {
    console.error('获取空间使用数据失败', error)
    message.error('获取空间使用数据失败')
  } finally {
    usageLoading.value = false
  }
}

const goBack = () => router.back()

const refreshData = async () => {
  refreshing.value = true
  categoryCount.value = undefined
  tagCount.value = undefined
  refreshKey.value += 1
  await fetchUsageData()
  refreshing.value = false
}

onMounted(() => {
  void fetchUsageData()
})
</script>

<style scoped lang="less">
.sa-page {
  position: relative;
  min-height: calc(100vh - var(--shell-header-offset, 72px));
  margin-top: calc(var(--shell-header-offset, 72px) * -1);
  padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-24)) var(--vs-space-24)
    var(--vs-space-64);
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  overflow-x: clip;
}

.sa-ribbon {
  position: absolute;
  inset: 0 0 auto 0;
  height: 440px;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 22%;
    opacity: 0.7;
  }
}

.sa-page.is-dark .sa-ribbon img {
  opacity: 0.52;
}

.sa-shell {
  position: relative;
  z-index: 1;
  max-width: 1320px;
  margin: 0 auto;
}

/* ========== 顶部栏 ========== */
.sa-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
  margin-bottom: var(--vs-space-24);
}

.sa-header__left {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
}

.sa-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-chip-shadow);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
    color: var(--vs-accent);
  }
}

.sa-spin {
  animation: sa-rotate 0.8s linear infinite;
}

@keyframes sa-rotate {
  to {
    transform: rotate(360deg);
  }
}

.sa-title-group {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  flex-wrap: wrap;
}

.sa-title {
  margin: 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--vs-ink);
}

.sa-scope-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 22%, transparent);
  color: var(--vs-accent);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
}

.sa-scope-pill--link:hover {
  background: color-mix(in oklab, var(--vs-accent) 18%, transparent);
}

/* ========== KPI 概览 ========== */
.sa-overview {
  margin-bottom: var(--vs-space-24);
}

.sa-overview-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--vs-space-16);
}

.sa-kpi {
  padding: var(--vs-space-20);
  border-radius: var(--vs-radius-xl);
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.sa-kpi__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-8);
}

.sa-kpi__label {
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
}

.sa-kpi__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--vs-radius-md);
  background: var(--vs-accent-soft);
  color: var(--vs-accent);
}

.sa-kpi__numbers {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}

.sa-kpi__value {
  font-size: 24px;
  line-height: 30px;
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.sa-kpi__max {
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.sa-kpi__bar {
  height: 6px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-raised);
  overflow: hidden;
}

.sa-kpi__fill {
  height: 100%;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent);
  transition: width 0.5s var(--vs-ease-out);
}

.sa-kpi__fill--info {
  background: var(--vs-info);
}

/* ========== 图表网格 ========== */
.sa-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--vs-space-20);
}

.sa-chart-cell {
  min-width: 0;

  &--wide {
    grid-column: span 2;
  }
}

@media (max-width: 1024px) {
  .sa-overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sa-charts-grid {
    grid-template-columns: 1fr;
  }

  .sa-chart-cell--wide {
    grid-column: span 1;
  }
}

@media (max-width: 640px) {
  .sa-page {
    padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-16)) var(--vs-space-16)
      var(--vs-space-48);
  }

  .sa-overview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
