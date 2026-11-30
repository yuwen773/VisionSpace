<template>
  <div id="explorePage" class="explore-page" :class="{ 'is-light': isLight }">
    <div class="explore-frame">
      <h1 class="vs-visually-hidden">探索作品</h1>

      <section class="explore-search-zone" aria-label="搜索作品">
        <!-- 本区域唯一的光学艺术：静态缎带，仅作搜索框底衬，不参与命中测试 -->
        <div class="explore-art" aria-hidden="true">
          <svg viewBox="0 0 960 200" preserveAspectRatio="xMidYMid slice" focusable="false">
            <defs>
              <linearGradient id="vds33-ribbon" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#8b5cf6" stop-opacity="0.46" />
                <stop offset="0.45" stop-color="#60a5fa" stop-opacity="0.28" />
                <stop offset="1" stop-color="#f0abfc" stop-opacity="0.42" />
              </linearGradient>
              <linearGradient id="vds33-edge" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#c4b5fd" stop-opacity="0" />
                <stop offset="0.5" stop-color="#ede9fe" stop-opacity="0.7" />
                <stop offset="1" stop-color="#93c5fd" stop-opacity="0" />
              </linearGradient>
              <filter id="vds33-soft" x="-30%" y="-60%" width="160%" height="220%">
                <feGaussianBlur stdDeviation="14" />
              </filter>
            </defs>
            <g filter="url(#vds33-soft)">
              <path
                d="M-40 150 C 160 40, 340 210, 520 100 S 820 0, 1000 90 L 1000 220 L -40 220 Z"
                fill="url(#vds33-ribbon)"
              />
              <path
                d="M-40 120 C 210 230, 430 20, 640 120 S 880 200, 1000 120"
                fill="none"
                stroke="url(#vds33-ribbon)"
                stroke-width="34"
                stroke-linecap="round"
              />
            </g>
            <path
              d="M-20 140 C 190 50, 360 200, 545 105 S 820 15, 980 85"
              fill="none"
              stroke="url(#vds33-edge)"
              stroke-width="1.2"
            />
          </svg>
        </div>

        <form
          class="explore-search vs-glass vs-glass-g1 vs-shadow-1"
          role="search"
          @submit.prevent="submitSearch"
        >
          <Search class="explore-search__icon" :size="18" aria-hidden="true" />
          <label class="vs-visually-hidden" for="explore-search">搜索作品名称或简介</label>
          <input
            id="explore-search"
            ref="searchInputRef"
            v-model="searchText"
            type="search"
            class="explore-search__input"
            placeholder="搜索作品名称或简介"
            maxlength="60"
            autocomplete="off"
          />
          <button
            v-if="searchText"
            type="button"
            class="explore-search__clear vs-focus-ring"
            aria-label="清空搜索"
            @click="clearSearchInput"
          >
            <X :size="15" aria-hidden="true" />
          </button>
          <button type="submit" class="explore-search__submit vs-focus-ring" aria-label="搜索">
            <ArrowRight :size="17" aria-hidden="true" />
          </button>
        </form>
      </section>

      <div class="explore-toolbar">
        <div class="explore-toolbar__groups">
          <div class="explore-group" role="group" aria-label="推荐方式">
            <VsFilterChip
              v-for="feed in FEEDS"
              :key="feed.type"
              :selected="!isFiltering && currentType === feed.type"
              @toggle="selectFeed(feed.type)"
            >
              {{ feed.label }}
            </VsFilterChip>
          </div>
          <span class="explore-toolbar__sep" aria-hidden="true" />
          <div class="explore-group" role="group" aria-label="按分类筛选">
            <VsFilterChip
              v-for="cat in categoryList"
              :key="cat"
              :selected="selectedCategory === cat"
              @toggle="selectCategory(cat)"
            >
              {{ cat }}
            </VsFilterChip>
          </div>
        </div>
        <div class="explore-toolbar__meta">
          <p class="explore-count" aria-live="polite">{{ countLabel }}</p>
        </div>
      </div>

      <div v-if="isFiltering" class="explore-context">
        <p class="explore-context__label">{{ filterContext }}</p>
        <button type="button" class="explore-context__clear vs-focus-ring" @click="clearFilters">
          <X :size="14" aria-hidden="true" />
          <span>清除筛选</span>
        </button>
      </div>

      <section class="explore-gallery" aria-label="作品列表" :aria-busy="loading">
        <div v-if="loading && pictureList.length === 0" class="explore-skeleton" aria-hidden="true">
          <span v-for="n in 8" :key="n" class="explore-skeleton__tile" />
        </div>

        <div ref="galleryRef" class="explore-masonry">
          <div v-for="col in columnCount" :key="col" class="explore-column">
            <article
              v-for="picture in getColumnPictures(col - 1)"
              :key="picture.id"
              :ref="setImpressionRef"
              class="explore-card"
              :data-picture-id="picture.id"
            >
              <VsImageCard
                :src="pictureImageSrc(picture)"
                :alt="picture.name"
                :aspect-ratio="cardAspect(picture)"
                :width="picture.picWidth"
                :height="picture.picHeight"
              >
                <template #overlay>
                  <router-link
                    :to="`/picture/${picture.id}`"
                    class="explore-card__link"
                    :aria-label="`查看作品：${picture.name}`"
                    @click="reportClick(picture)"
                  />
                </template>
                <template #actions>
                  <button
                    type="button"
                    class="explore-card__action vs-focus-ring"
                    :class="{ 'is-liked': isLiked(picture) }"
                    :aria-pressed="isLiked(picture)"
                    :aria-label="
                      isLiked(picture) ? `取消喜欢：${picture.name}` : `喜欢：${picture.name}`
                    "
                    @click="toggleLike(picture)"
                  >
                    <Heart
                      :size="15"
                      :fill="isLiked(picture) ? 'currentColor' : 'none'"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    class="explore-card__action vs-focus-ring"
                    :aria-label="`分享作品：${picture.name}`"
                    @click="sharePicture(picture)"
                  >
                    <Share2 :size="15" aria-hidden="true" />
                  </button>
                </template>
              </VsImageCard>
            </article>
          </div>
        </div>

        <div ref="loaderRef" class="explore-tail">
          <div v-if="loading" class="explore-tail__loading" role="status" aria-live="polite">
            <span class="explore-tail__spinner" aria-hidden="true" />
            <span class="explore-tail__text">正在加载</span>
          </div>

          <div v-else-if="loadError" class="explore-tail__state">
            <p class="explore-tail__title">加载失败</p>
            <p class="explore-tail__desc">{{ loadError }}</p>
            <button type="button" class="explore-tail__btn vs-focus-ring" @click="retryLoad">
              <RefreshCw :size="15" aria-hidden="true" />
              <span>重试</span>
            </button>
          </div>

          <div v-else-if="pictureList.length === 0" class="explore-tail__state">
            <p class="explore-tail__title">
              {{ isFiltering ? '没有找到匹配的作品' : '这里还没有作品' }}
            </p>
            <p class="explore-tail__desc">
              {{
                isFiltering
                  ? '换一个关键词，或者回到全部作品看看。'
                  : '公开图库里暂时没有可展示的图片。上传一张，成为第一个。'
              }}
            </p>
            <button
              v-if="isFiltering"
              type="button"
              class="explore-tail__btn vs-focus-ring"
              @click="clearFilters"
            >
              <span>清除筛选</span>
            </button>
            <button
              v-else
              type="button"
              class="explore-tail__btn vs-focus-ring"
              @click="goToUpload"
            >
              <span>上传图片</span>
            </button>
          </div>

          <div v-else-if="!displayHasMore" class="explore-tail__state">
            <p class="explore-tail__title">已展示全部 {{ displayTotal }} 张作品</p>
            <div class="explore-tail__actions">
              <button type="button" class="explore-tail__btn vs-focus-ring" @click="refreshGallery">
                <RefreshCw :size="15" aria-hidden="true" />
                <span>{{ isFiltering ? '清除筛选' : '换一批' }}</span>
              </button>
              <button
                type="button"
                class="explore-tail__btn explore-tail__btn--ghost vs-focus-ring"
                @click="backToTop"
              >
                <ArrowUp :size="15" aria-hidden="true" />
                <span>回到顶部</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <Transition name="toast">
      <div v-if="toast" class="explore-toast" role="status" aria-live="polite">{{ toast }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, type ComponentPublicInstance } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, ArrowUp, Heart, RefreshCw, Search, Share2, X } from 'lucide-vue-next'
import {
  ActionSourceEnum,
  ActionTypeEnum,
  type PictureRecommendRequest,
} from '@/api-custom/picture'
import {
  listPictureTagCategoryUsingGet,
  listPictureVoByPageUsingPost,
} from '@/api/pictureController'
import VsFilterChip from '@/components/ui/VsFilterChip.vue'
import VsImageCard from '@/components/ui/VsImageCard.vue'
import { usePictureAction } from '@/composables/usePictureAction'
import { useRecommendPaging } from '@/composables/useRecommendPaging'
import { useTheme } from '@/composables/useTheme'
import { toId } from '@/utils'
import { pictureImageSrc } from '@/utils/pictureCard'

/** 推荐接口返回的图片字段（Long 可能以字符串序列化） */
interface ExplorePicture {
  id: number | string
  name: string
  url?: string
  thumbnailUrl?: string
  picWidth?: number
  picHeight?: number
  picFormat?: string
  tags?: string[]
}

type FeedType = NonNullable<PictureRecommendRequest['type']>

const FEEDS: { type: FeedType; label: string }[] = [
  { type: 'hot', label: '推荐' },
  { type: 'latest', label: '最新' },
  { type: 'quality', label: '精选' },
  { type: 'random', label: '随机' },
]

const PAGE_SIZE = 24
const BREAKPOINT_LG = 1024
const BREAKPOINT_SM = 640
/** 瀑布流列间距，与样式表保持一致 */
const COLUMN_GAP = 12

const router = useRouter()
const { currentTheme } = useTheme()
const isLight = computed(() => currentTheme.value === 'pop')

const { report: reportAction } = usePictureAction()
const {
  page: recommendPage,
  total: recommendTotal,
  totalValid: recommendTotalValid,
  hasMore: recommendHasMore,
  reset: resetPaging,
  loadPage,
  nextPage,
} = useRecommendPaging()

const galleryRef = ref<HTMLElement>()
const loaderRef = ref<HTMLElement>()
const searchInputRef = ref<HTMLInputElement>()

// 搜索与筛选：输入不触发请求，提交后才切换数据源
const searchText = ref('')
const activeSearch = ref('')
const currentType = ref<FeedType>('hot')
const selectedCategory = ref('全部')
const categoryList = ref<string[]>(['全部'])

const pictureList = ref<ExplorePicture[]>([])
// loading 从 true 开始：首屏直接进入加载态，避免空状态闪一下
const loading = ref(true)
const loadError = ref('')
// 每次重置让在途请求作废，避免旧响应把新的筛选结果盖掉
let loadToken = 0
const likedIds = ref<Set<string>>(new Set())

// 检索结果分页（公开图库接口）
const listPage = ref(1)
const listTotal = ref(0)
const listHasMore = ref(false)

// 瀑布流
const columnCount = ref(4)
const columnAssignment = ref<Map<string, number>>(new Map())
const columnHeights = ref<number[]>(new Array(4).fill(0))

// 曝光追踪
const observedPictures = ref<Set<string>>(new Set())
let impressionObserver: IntersectionObserver | null = null
let scrollObserver: IntersectionObserver | null = null

const toast = ref('')
let toastTimer: number | null = null
let resizeTimer: number | null = null

const isFiltering = computed(() => activeSearch.value !== '' || selectedCategory.value !== '全部')

const displayTotal = computed(() => {
  if (isFiltering.value) return listTotal.value
  return recommendTotalValid.value ? recommendTotal.value : pictureList.value.length
})

const displayHasMore = computed(() =>
  isFiltering.value ? listHasMore.value : recommendHasMore.value,
)

const countLabel = computed(() => {
  if (loadError.value) return '—'
  if (displayTotal.value > 0) return `${displayTotal.value} 张作品`
  if (isFiltering.value && !loading.value) return '0 张作品'
  return loading.value ? '加载中' : '作品持续更新'
})

const filterContext = computed(() => {
  const parts: string[] = []
  if (activeSearch.value) parts.push(`“${activeSearch.value}”`)
  if (selectedCategory.value !== '全部') parts.push(selectedCategory.value)
  return parts.join(' · ')
})

const cardAspect = (picture: ExplorePicture) =>
  picture.picWidth && picture.picHeight ? `${picture.picWidth} / ${picture.picHeight}` : '4 / 3'

const isLiked = (picture: ExplorePicture) => likedIds.value.has(String(picture.id))

const getColumnPictures = (colIndex: number) =>
  pictureList.value.filter((picture) => columnAssignment.value.get(String(picture.id)) === colIndex)

const getShortestColumn = () => {
  if (columnHeights.value.length === 0) return 0
  let shortest = 0
  for (let i = 1; i < columnHeights.value.length; i += 1) {
    if (columnHeights.value[i] < columnHeights.value[shortest]) shortest = i
  }
  return shortest
}

/** 按宽高比估算卡片高度，把新图放进当前最短的列 */
const calculatePictureHeight = (picture: ExplorePicture): number => {
  const wrapWidth = galleryRef.value?.clientWidth || Math.max(window.innerWidth - 96, 320)
  const cardWidth = Math.max(
    (wrapWidth - COLUMN_GAP * (columnCount.value - 1)) / columnCount.value,
    120,
  )
  const ratio = picture.picWidth && picture.picHeight ? picture.picHeight / picture.picWidth : 0.75
  return cardWidth * ratio + COLUMN_GAP
}

const assignPicturesToColumns = (pictures: ExplorePicture[]) => {
  pictures.forEach((picture) => {
    const shortest = getShortestColumn()
    columnAssignment.value.set(String(picture.id), shortest)
    columnHeights.value[shortest] += calculatePictureHeight(picture)
  })
}

/**
 * 列数变化后重新分配，否则旧列号会指向已经不存在的列，图片会直接消失
 */
const rebalanceColumns = () => {
  columnHeights.value = new Array(columnCount.value).fill(0)
  columnAssignment.value = new Map()
  if (pictureList.value.length > 0) assignPicturesToColumns(pictureList.value)
}

/**
 * 结果集只有几张图时按数量收敛列数，别让一张图孤零零地占着四分之一屏
 */
const resolveColumnCount = (width: number, total: number) => {
  const base = width >= BREAKPOINT_LG ? 4 : width >= BREAKPOINT_SM ? 3 : 2
  if (!total) return base
  return Math.min(base, Math.max(2, Math.ceil(Math.sqrt(total))))
}

/** 当前结果集的总量：检索用接口返回的 total，推荐流在总数不可信时退回已加载数量 */
const currentLayoutTotal = () => {
  if (isFiltering.value) return listTotal.value
  return recommendTotalValid.value && recommendTotal.value > 0
    ? recommendTotal.value
    : pictureList.value.length
}

const applyColumnCount = (total: number) => {
  const next = resolveColumnCount(window.innerWidth, total)
  if (next === columnCount.value) return
  columnCount.value = next
  columnHeights.value = new Array(next).fill(0)
  columnAssignment.value = new Map()
}

const updateColumnCount = () => {
  if (resizeTimer) window.clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(() => {
    resizeTimer = null
    const next = resolveColumnCount(window.innerWidth, currentLayoutTotal())
    if (next === columnCount.value) return
    columnCount.value = next
    rebalanceColumns()
  }, 120)
}

const resetGallery = () => {
  loadToken += 1
  resetPaging()
  listPage.value = 1
  listTotal.value = 0
  listHasMore.value = false
  loadError.value = ''
  pictureList.value = []
  columnAssignment.value = new Map()
  columnHeights.value = new Array(columnCount.value).fill(0)
}

/**
 * 公开图库检索：搜索词匹配名称/简介，分类为精确匹配
 */
const fetchFilteredPage = async () => {
  const res = await listPictureVoByPageUsingPost({
    current: listPage.value,
    pageSize: PAGE_SIZE,
    searchText: activeSearch.value || undefined,
    category: selectedCategory.value === '全部' ? undefined : selectedCategory.value,
    sortField: 'createTime',
  })
  const body = res.data
  if (body.code !== 0) {
    throw new Error(body.message || '检索失败')
  }
  const payload = body.data
  const records = (payload?.records ?? []) as ExplorePicture[]
  const total = Number(payload?.total ?? 0)
  listTotal.value = Number.isFinite(total) ? total : 0
  // total 缺失时退回「本页是否满页」判断，避免第一页就被判成没有更多
  listHasMore.value =
    records.length === PAGE_SIZE &&
    (listTotal.value === 0 || listPage.value * PAGE_SIZE < listTotal.value)
  return { records, page: listPage.value }
}

const fetchFeedPage = async () => {
  const records = (await loadPage(currentType.value)) as ExplorePicture[]
  // 接口返回业务错误时 data 为空且总数非法，别把它当成「图库为空」
  if (!recommendTotalValid.value && records.length === 0) {
    throw new Error('推荐服务暂时不可用')
  }
  return { records, page: recommendPage.value }
}

/**
 * 加载图片：page === 1 时整体替换，否则追加到最短列
 */
const loadPictures = async () => {
  const token = (loadToken += 1)
  loading.value = true
  loadError.value = ''

  try {
    const result = isFiltering.value ? await fetchFilteredPage() : await fetchFeedPage()
    // 重置后到达的旧响应直接丢弃
    if (token !== loadToken) return
    if (result.page === 1) {
      const total = isFiltering.value
        ? listTotal.value
        : recommendTotalValid.value
          ? Number(recommendTotal.value) || 0
          : 0
      applyColumnCount(total || result.records.length)
      pictureList.value = result.records
      columnHeights.value = new Array(columnCount.value).fill(0)
      columnAssignment.value = new Map()
      assignPicturesToColumns(result.records)
    } else if (result.records.length > 0) {
      const fresh = result.records.filter(
        (picture: ExplorePicture) => !columnAssignment.value.has(String(picture.id)),
      )
      assignPicturesToColumns(fresh)
      pictureList.value.push(...result.records)
    }
  } catch (error) {
    if (token !== loadToken) return
    if (isFiltering.value) {
      loadError.value = '检索暂时不可用，请稍后再试。'
    } else {
      loadError.value =
        error instanceof Error && error.message === '推荐服务暂时不可用'
          ? '推荐服务暂时不可用，请稍后再试。'
          : '加载失败，请稍后再试。'
    }
    console.warn('加载图片失败', error)
  } finally {
    if (token === loadToken) {
      loading.value = false
      fillViewport()
    }
  }
}

/**
 * 首屏没填满时继续取下一页，避免无限滚动在没有滚动条的屏幕上停住
 */
const fillViewport = () => {
  if (loadError.value || !displayHasMore.value || loading.value || !loaderRef.value) return
  const rect = loaderRef.value.getBoundingClientRect()
  if (rect.top < window.innerHeight + 200) {
    window.setTimeout(() => {
      if (loading.value || !displayHasMore.value || !loaderRef.value) return
      // 列表渲染完成后 loader 可能已经被推下去，按新位置再判断一次
      if (loaderRef.value.getBoundingClientRect().top > window.innerHeight + 200) return
      loadMore()
    }, 60)
  }
}

const loadMore = () => {
  if (loadError.value || loading.value || !displayHasMore.value) return
  if (isFiltering.value) listPage.value += 1
  else nextPage()
  loadPictures()
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const backToTop = () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/**
 * 推荐流与分类/搜索是互斥的两种数据源：后端推荐接口不接受分类与关键词。
 * 点任何推荐方式都会回到推荐流；点分类则在公开图库里检索，可与关键词叠加。
 */
const selectFeed = (type: FeedType) => {
  if (!isFiltering.value && currentType.value === type) return
  currentType.value = type
  activeSearch.value = ''
  searchText.value = ''
  selectedCategory.value = '全部'
  resetGallery()
  loadPictures()
}

const selectCategory = (cat: string) => {
  if (selectedCategory.value === cat) return
  selectedCategory.value = cat
  resetGallery()
  loadPictures()
}

const submitSearch = () => {
  const next = searchText.value.trim()
  if (next === activeSearch.value) {
    if (next) {
      resetGallery()
      loadPictures()
    }
    return
  }
  activeSearch.value = next
  resetGallery()
  loadPictures()
}

const clearSearchInput = () => {
  searchText.value = ''
  searchInputRef.value?.focus()
  if (activeSearch.value) {
    activeSearch.value = ''
    resetGallery()
    loadPictures()
  }
}

const clearFilters = () => {
  searchText.value = ''
  activeSearch.value = ''
  selectedCategory.value = '全部'
  resetGallery()
  loadPictures()
}

const retryLoad = () => {
  loadError.value = ''
  loadPictures()
}

/** 换一批：推荐流重新取第一页；检索模式等于清除筛选回到推荐 */
const refreshGallery = () => {
  if (isFiltering.value) {
    clearFilters()
    backToTop()
    return
  }
  resetGallery()
  loading.value = true
  backToTop()
  window.setTimeout(() => loadPictures(), prefersReducedMotion() ? 0 : 300)
}

const goToUpload = () => {
  router.push('/add_picture')
}

const showToast = (message: string) => {
  toast.value = message
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.value = ''
    toastTimer = null
  }, 1800)
}

/** 喜欢：当前没有收藏接口，这里上报 LIKE 行为并保留本地状态 */
const toggleLike = (picture: ExplorePicture) => {
  const id = String(picture.id)
  const next = new Set(likedIds.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
    const numericId = toId(id)
    if (numericId !== undefined) {
      void reportAction(numericId, ActionTypeEnum.LIKE, ActionSourceEnum.HOME_RECOMMEND)
    }
    showToast('已加入喜欢')
  }
  likedIds.value = next
}

const reportClick = (picture: ExplorePicture) => {
  const numericId = toId(String(picture.id))
  if (numericId !== undefined) {
    void reportAction(numericId, ActionTypeEnum.CLICK, ActionSourceEnum.HOME_RECOMMEND)
  }
}

/**
 * 复制文本：剪贴板权限被拒时退回 execCommand，保证不是安全上下文也能用
 */
const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  }
}

/** 分享：优先系统分享面板，失败或桌面端不支持时复制链接 */
const sharePicture = async (picture: ExplorePicture) => {
  const url = `${window.location.origin}/picture/${picture.id}`
  let shared = false

  if (navigator.share) {
    try {
      await navigator.share({ title: picture.name, url })
      shared = true
    } catch (error) {
      // 用户主动取消：给个反馈，不再退到复制
      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('已取消分享')
        return
      }
    }
  }

  if (!shared) {
    const copied = await copyToClipboard(url)
    showToast(copied ? '链接已复制' : '复制失败，请手动复制')
  }

  const numericId = toId(String(picture.id))
  if (numericId !== undefined) {
    void reportAction(numericId, ActionTypeEnum.SHARE, ActionSourceEnum.HOME_RECOMMEND)
  }
}

const reportImpression = async (pictureId: number) => {
  await reportAction(pictureId, ActionTypeEnum.IMPRESSION, ActionSourceEnum.HOME_RECOMMEND)
}

const setImpressionRef = (el: Element | ComponentPublicInstance | null) => {
  if (!(el instanceof HTMLElement)) return
  if (impressionObserver) impressionObserver.observe(el)
}

const initImpressionObserver = () => {
  impressionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const pictureId = (entry.target as HTMLElement).dataset.pictureId
        if (!pictureId || observedPictures.value.has(pictureId)) return
        observedPictures.value.add(pictureId)
        const id = toId(pictureId)
        if (id !== undefined) void reportImpression(id)
      })
    },
    { threshold: 0.5 },
  )
}

const initScrollObserver = () => {
  if (!loaderRef.value) return

  scrollObserver = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting || loadError.value || !displayHasMore.value || loading.value) {
        return
      }
      // 首屏列表渲染后 loader 会被推下去，先按新位置复核一次，避免一次加载两页
      window.requestAnimationFrame(() => {
        if (loadError.value || loading.value || !displayHasMore.value || !loaderRef.value) return
        if (loaderRef.value.getBoundingClientRect().top > window.innerHeight + 200) return
        loadMore()
      })
    },
    { root: null, rootMargin: '200px', threshold: 0 },
  )

  scrollObserver.observe(loaderRef.value)
}

/**
 * 按 `/` 聚焦搜索框
 */
const onWindowKeydown = (event: KeyboardEvent) => {
  if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  if (
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  ) {
    return
  }
  event.preventDefault()
  searchInputRef.value?.focus()
}

onMounted(() => {
  columnCount.value = resolveColumnCount(window.innerWidth, 0)
  columnHeights.value = new Array(columnCount.value).fill(0)

  void listPictureTagCategoryUsingGet()
    .then((res) => {
      if (res.data.code !== 0 || !res.data.data) return
      const cats = (res.data.data.categoryList || []).filter((cat) => cat !== '全部').slice(0, 8)
      categoryList.value = ['全部', ...cats]
    })
    .catch((error) => console.warn('获取分类失败', error))

  initImpressionObserver()
  initScrollObserver()
  void loadPictures()

  window.addEventListener('resize', updateColumnCount)
  window.addEventListener('keydown', onWindowKeydown)
})

onUnmounted(() => {
  if (impressionObserver) impressionObserver.disconnect()
  if (scrollObserver) scrollObserver.disconnect()
  if (resizeTimer) window.clearTimeout(resizeTimer)
  if (toastTimer) window.clearTimeout(toastTimer)
  window.removeEventListener('resize', updateColumnCount)
  window.removeEventListener('keydown', onWindowKeydown)
})
</script>

<style scoped>
/* ========== 页面与框架 ========== */
.explore-page {
  position: relative;
  min-height: 100%;
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  isolation: isolate;
}

.explore-frame {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 0 clamp(64px, 8vh, 96px);
}

/* ========== 搜索区 ========== */
.explore-search-zone {
  position: relative;
  width: 100%;
  max-width: 940px;
  margin: 0 auto;
  padding-top: 12px;
}

/* 唯一的静态光学艺术：只衬在搜索框下方，超出本区域即被裁掉 */
.explore-art {
  position: absolute;
  top: -70px;
  left: 50%;
  z-index: 0;
  width: min(100%, 1080px);
  height: 156px;
  overflow: hidden;
  opacity: 1;
  transform: translateX(-50%);
  pointer-events: none;
  /* 向下淡出：光学艺术只衬在搜索区，不在筛选行形成整条色带 */
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.85) 0%,
    rgba(0, 0, 0, 0.5) 45%,
    rgba(0, 0, 0, 0) 100%
  );
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.85) 0%,
    rgba(0, 0, 0, 0.5) 45%,
    rgba(0, 0, 0, 0) 100%
  );
}

.explore-art svg {
  display: block;
  width: 100%;
  height: 100%;
}

.explore-page.is-light .explore-art {
  opacity: 0.85;
}

.explore-search {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--vs-control-height-search);
  padding: 0 8px 0 18px;
  border-radius: var(--vs-radius-pill);
  box-shadow:
    inset 0 1px 0 var(--vs-edge-highlight),
    var(--vs-shadow-s1);
  transition:
    border-color var(--vs-duration-state) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.explore-search:focus-within {
  border-color: var(--vs-accent);
  box-shadow:
    inset 0 1px 0 var(--vs-edge-highlight),
    var(--vs-shadow-s2),
    0 0 0 var(--vs-focus-width) var(--vs-focus);
}

.explore-search__icon {
  flex: none;
  color: var(--vs-ink-muted);
}

.explore-search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
}

.explore-search__input::placeholder {
  color: var(--vs-ink-placeholder);
}

.explore-search__input::-webkit-search-cancel-button {
  display: none;
}

.explore-search__clear {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: none;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    color var(--vs-duration-hover) var(--vs-ease-out),
    background-color var(--vs-duration-hover) var(--vs-ease-out);
}

.explore-search__clear:hover {
  background: var(--vs-raised);
  color: var(--vs-ink);
}

.explore-search__submit {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent);
  color: var(--vs-ink-on-accent);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.explore-search__submit:hover {
  background: var(--vs-accent-hover);
}

.explore-search__submit:active {
  transform: translateY(1px);
}

/* ========== 筛选工具条 ========== */
.explore-toolbar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
}

.explore-toolbar__groups {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.explore-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.explore-toolbar__sep {
  flex: none;
  width: 1px;
  height: 20px;
  background: var(--vs-rule);
}

.explore-toolbar__meta {
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
}

.explore-count {
  margin: 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ========== 筛选上下文（仅检索时出现） ========== */
.explore-context {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  padding: 8px 12px;
  border-radius: var(--vs-radius-sm);
  background: var(--vs-raised);
}

.explore-context__label {
  margin: 0;
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  color: var(--vs-ink);
  overflow-wrap: anywhere;
}

.explore-context__clear {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  padding: 4px 2px;
  border: 0;
  background: none;
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  cursor: pointer;
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.explore-context__clear:hover {
  color: var(--vs-ink);
}

/* ========== 画廊 ========== */
.explore-gallery {
  margin-top: 20px;
}

.explore-masonry {
  display: flex;
  gap: 12px;
  width: 100%;
}

.explore-column {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  gap: 12px;
}

.explore-card {
  position: relative;
  min-width: 0;
}

.explore-card :deep(.vs-image-card) {
  transition: box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.explore-card :deep(.vs-image-card__img) {
  transition: transform 320ms var(--vs-ease-out);
}

.explore-card:hover :deep(.vs-image-card) {
  box-shadow: var(--vs-shadow-s2);
}

.explore-card:hover :deep(.vs-image-card__img) {
  transform: scale(1.02);
}

.explore-card:focus-within :deep(.vs-image-card) {
  box-shadow:
    0 0 0 var(--vs-focus-width) var(--vs-focus),
    var(--vs-shadow-s1);
}

.explore-card__link {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

/* 整卡入口的焦点环画在卡片内缘，避免被卡壳裁掉 */
.explore-card__link:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 var(--vs-focus-width) var(--vs-focus);
}

.explore-card__action {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: var(--vs-radius-pill);
  background: rgba(17, 14, 32, 0.55);
  color: #fff;
  cursor: pointer;
  -webkit-backdrop-filter: blur(6px) saturate(1.1);
  backdrop-filter: blur(6px) saturate(1.1);
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.explore-card__action:hover {
  border-color: rgba(255, 255, 255, 0.46);
  background: rgba(17, 14, 32, 0.74);
}

.explore-card__action:active {
  transform: translateY(1px);
}

.explore-card__action.is-liked {
  border-color: var(--vs-accent);
  background: var(--vs-accent-soft);
  color: var(--vs-accent);
}

/* ========== 首屏骨架 ========== */
.explore-skeleton {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.explore-skeleton__tile {
  aspect-ratio: 3 / 4;
  border-radius: var(--vs-radius-md);
  background: var(--vs-raised);
  animation: explore-pulse 1.6s var(--vs-ease-out) infinite;
}

.explore-skeleton__tile:nth-child(3n + 1) {
  aspect-ratio: 4 / 3;
}

.explore-skeleton__tile:nth-child(4n + 2) {
  aspect-ratio: 1 / 1;
}

@keyframes explore-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

/* ========== 列表尾部：加载 / 失败 / 空 / 结束 ========== */
.explore-tail {
  margin-top: 24px;
  min-height: 96px;
}

.explore-tail__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 32px 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.explore-tail__spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--vs-rule);
  border-top-color: var(--vs-accent);
  border-radius: var(--vs-radius-pill);
  animation: explore-spin 0.9s linear infinite;
}

@keyframes explore-spin {
  to {
    transform: rotate(360deg);
  }
}

.explore-tail__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px 16px;
  text-align: center;
}

.explore-tail__title {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
}

.explore-tail__desc {
  max-width: 34em;
  margin: 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  text-wrap: pretty;
}

.explore-tail__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}

.explore-tail__btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  margin-top: 4px;
  padding: 0 18px;
  border: 1px solid var(--vs-control-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-surface);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.explore-tail__actions .explore-tail__btn {
  margin-top: 0;
}

.explore-tail__btn:hover {
  border-color: var(--vs-accent);
  background: var(--vs-raised);
}

.explore-tail__btn--ghost {
  border-color: transparent;
  background: transparent;
  color: var(--vs-ink-muted);
}

.explore-tail__btn--ghost:hover {
  border-color: var(--vs-control-border);
  background: var(--vs-surface);
  color: var(--vs-ink);
}

/* ========== 轻提示 ========== */
.explore-toast {
  position: fixed;
  left: 50%;
  bottom: calc(24px + var(--shell-bottom-nav-space, 0px));
  z-index: 60;
  padding: 10px 18px;
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-surface);
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  box-shadow: var(--vs-shadow-s2);
  transform: translateX(-50%);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-state) var(--vs-ease-out);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

/* ========== 响应式 ========== */
@media (max-width: 1023px) {
  .explore-skeleton {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 899px) {
  .explore-toolbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .explore-toolbar__meta {
    align-self: stretch;
    justify-content: space-between;
    flex-direction: row-reverse;
  }

  .explore-count {
    text-align: left;
  }
}

@media (max-width: 767px) {
  .explore-frame {
    padding: 0 0 clamp(56px, 10vh, 80px);
  }

  .explore-search-zone {
    padding-top: 8px;
  }

  .explore-art {
    top: -16px;
    height: 128px;
  }

  .explore-search {
    gap: 8px;
    padding-left: 14px;
  }

  .explore-search__input {
    font-size: var(--vs-text-body);
    line-height: var(--vs-leading-body);
  }

  .explore-toolbar__sep {
    display: none;
  }

  .explore-gallery {
    margin-top: 16px;
  }

  .explore-skeleton {
    grid-template-columns: repeat(2, 1fr);
  }

  .explore-context {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .explore-card:hover :deep(.vs-image-card__img) {
    transform: none;
  }

  .explore-skeleton__tile,
  .explore-tail__spinner {
    animation: none;
  }

  .explore-search,
  .explore-search__submit,
  .explore-card :deep(.vs-image-card),
  .explore-card :deep(.vs-image-card__img),
  .explore-card__action,
  .explore-tail__btn,
  .toast-enter-active,
  .toast-leave-active {
    transition: none;
  }
}
</style>
