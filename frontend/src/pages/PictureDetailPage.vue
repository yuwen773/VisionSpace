<template>
  <div
    id="pictureDetailPage"
    class="detail-page"
    :class="{ 'is-light': isLight }"
    :style="pageVars"
  >
    <!-- 静态液态光学光带：贴合右上与底缘，透过悬浮顶栏与右侧 G2 玻璃信息卡 -->
    <div class="detail-ribbon detail-ribbon--top" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>
    <div class="detail-ribbon detail-ribbon--bottom" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="detail-frame">
      <!-- 取不回作品：只写发生了什么、怎么恢复 -->
      <section v-if="loadError" class="detail-state" role="alert">
        <span class="detail-state__icon">
          <ImageOff :size="28" :stroke-width="1.5" aria-hidden="true" />
        </span>
        <h1 class="detail-state__title">作品信息没有取回来</h1>
        <p class="detail-state__hint">{{ loadError }}</p>
        <div class="detail-state__actions">
          <button
            type="button"
            class="detail-button detail-button--primary vs-focus-ring"
            @click="fetchDetailPicture"
          >
            <RefreshCw :size="16" aria-hidden="true" />
            重新加载
          </button>
          <router-link to="/explore" class="detail-button vs-focus-ring">回到探索</router-link>
        </div>
      </section>

      <template v-else>
        <div class="detail-main">
          <!-- 作品：画面占主位，操作浮在画面上 -->
          <section class="detail-stage" aria-label="作品画面">
            <div class="detail-viewer" :class="{ 'is-ready': imageLoaded }">
              <span
                v-if="!imageLoaded && !imageError"
                class="detail-viewer__skeleton"
                aria-hidden="true"
              />

              <img
                v-if="imageSrc && !imageError"
                :key="imageKey"
                ref="imageEl"
                :src="imageSrc"
                :alt="picture.name || '作品预览'"
                class="detail-viewer__img"
                :class="{ visible: imageLoaded }"
                draggable="false"
                @load="onImageLoad"
                @error="onImageError"
              />

              <div v-if="imageError" class="detail-viewer__fallback" role="alert">
                <ImageOff :size="26" :stroke-width="1.5" aria-hidden="true" />
                <p class="detail-viewer__fallback-title">画面暂时无法加载</p>
                <p class="detail-viewer__fallback-hint">文件可能已移动，或当前网络取不回内容</p>
                <button type="button" class="detail-viewer__retry" @click="retryImage">
                  <RefreshCw :size="14" aria-hidden="true" />
                  重新加载
                </button>
              </div>

              <!-- 前后浏览：只有真实存在相邻作品时才出现 -->
              <router-link
                v-if="prevPicture"
                :to="`/picture/${prevPicture.id}`"
                class="detail-nav detail-nav--prev"
                :aria-label="`上一张作品：${prevPicture.name || '未命名作品'}`"
                :title="`上一张：${prevPicture.name || '未命名作品'}`"
                @click="reportClick(prevPicture)"
              >
                <ChevronLeft :size="20" aria-hidden="true" />
              </router-link>
              <router-link
                v-if="nextPicture"
                :to="`/picture/${nextPicture.id}`"
                class="detail-nav detail-nav--next"
                :aria-label="`下一张作品：${nextPicture.name || '未命名作品'}`"
                :title="`下一张：${nextPicture.name || '未命名作品'}`"
                @click="reportClick(nextPicture)"
              >
                <ChevronRight :size="20" aria-hidden="true" />
              </router-link>

              <div v-if="imageLoaded" class="detail-controls" role="group" aria-label="作品操作">
                <button
                  type="button"
                  class="detail-control"
                  :class="{ 'is-liked': liked }"
                  :aria-pressed="liked"
                  :aria-label="liked ? '取消喜欢' : '喜欢'"
                  :title="liked ? '取消喜欢' : '喜欢'"
                  @click="toggleLike"
                >
                  <Heart :size="18" :fill="liked ? 'currentColor' : 'none'" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="detail-control"
                  aria-label="分享作品"
                  title="分享作品"
                  @click="doShare"
                >
                  <Share2 :size="18" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="detail-control"
                  aria-label="下载原图"
                  title="下载原图"
                  @click="doDownload"
                >
                  <Download :size="18" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="detail-control"
                  aria-label="全屏查看"
                  title="全屏查看"
                  @click="isFullscreen = true"
                >
                  <Maximize2 :size="18" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <!-- 说明：标题、来源、标签、色板、参数 -->
          <aside class="detail-panel vs-glass vs-glass-g2 vs-shadow-2" :aria-busy="loading">
            <template v-if="loading">
              <div class="detail-skeleton" aria-hidden="true">
                <span class="detail-skeleton__line detail-skeleton__line--title" />
                <span class="detail-skeleton__line detail-skeleton__line--short" />
                <span class="detail-skeleton__line" />
                <span class="detail-skeleton__line detail-skeleton__line--short" />
              </div>
              <span class="vs-visually-hidden" role="status">正在加载作品信息</span>
            </template>

            <template v-else>
              <header class="detail-panel__head">
                <h1 class="detail-title">{{ picture.name || '未命名作品' }}</h1>
                <a-dropdown
                  v-model:open="menuOpen"
                  placement="bottomRight"
                  :trigger="['click']"
                  :overlay-style="{ paddingTop: '6px' }"
                >
                  <button
                    ref="menuTriggerRef"
                    type="button"
                    class="detail-menu-trigger vs-focus-ring"
                    aria-label="更多操作"
                    aria-haspopup="menu"
                    :aria-expanded="menuOpen"
                    @keydown.esc="menuOpen = false"
                  >
                    <MoreHorizontal :size="18" aria-hidden="true" />
                  </button>
                  <template #overlay>
                    <a-menu :items="menuItems" class="vs-shell-menu" @click="onMenuClick" />
                  </template>
                </a-dropdown>
              </header>

              <p v-if="picture.introduction" class="detail-intro">{{ picture.introduction }}</p>

              <div class="detail-byline">
                <a-avatar
                  :src="picture.user?.userAvatar"
                  :size="40"
                  class="detail-byline__avatar"
                  :alt="picture.user?.userName || '作者头像'"
                >
                  {{ authorInitial }}
                </a-avatar>
                <div class="detail-byline__text">
                  <span class="detail-byline__name">{{
                    picture.user?.userName || '未知作者'
                  }}</span>
                  <span v-if="picture.user?.userAccount" class="detail-byline__handle">
                    @{{ picture.user.userAccount }}
                  </span>
                </div>
              </div>

              <ul v-if="picture.tags?.length" class="detail-tags" aria-label="标签">
                <li v-for="tag in picture.tags" :key="tag" class="detail-tag">{{ tag }}</li>
              </ul>

              <div v-if="palette.length" class="detail-palette">
                <p class="detail-palette__label">色板</p>
                <div class="detail-swatches" role="group" aria-label="作品色板，点击复制色值">
                  <button
                    v-for="hex in palette"
                    :key="hex"
                    type="button"
                    class="detail-swatch"
                    :class="{ 'is-copied': copiedHex === hex }"
                    :style="{ backgroundColor: hex }"
                    :aria-label="`复制色值 ${hex}`"
                    :title="hex"
                    @click="copyColor(hex)"
                  >
                    <span v-if="copiedHex === hex" class="detail-swatch__check" aria-hidden="true">
                      <Check :size="13" :stroke-width="2.5" />
                    </span>
                  </button>
                </div>
                <p class="detail-palette__hex" aria-live="polite">{{ activeHex }}</p>
              </div>

              <dl v-if="facts.length" class="detail-facts">
                <div v-for="fact in facts" :key="fact.label" class="detail-fact">
                  <dt class="detail-fact__label">
                    <component
                      :is="fact.icon"
                      :size="15"
                      :stroke-width="1.8"
                      class="detail-fact__icon"
                      aria-hidden="true"
                    />
                    <span>{{ fact.label }}</span>
                  </dt>
                  <dd>{{ fact.value }}</dd>
                </div>
              </dl>

              <div class="detail-grant">
                <PictureGrantPanel :picture-id="rawPictureId" />
              </div>
            </template>
          </aside>

          <section
            v-if="relatedVisible.length"
            class="detail-related"
            aria-labelledby="detail-related"
          >
            <h2 id="detail-related" class="detail-related__title">相关推荐</h2>
            <ul class="detail-related__list">
              <li v-for="item in relatedVisible" :key="item.id" class="detail-related__item">
                <VsImageCard
                  :src="pictureImageSrc(item)"
                  :alt="item.name || '作品'"
                  aspect-ratio="4 / 3"
                >
                  <template #overlay>
                    <router-link
                      :to="`/picture/${item.id}`"
                      class="detail-related__link"
                      :aria-label="`查看作品：${item.name || '未命名作品'}`"
                      @click="reportClick(item)"
                    />
                  </template>
                </VsImageCard>
              </li>
              <li v-if="relatedHasMore" class="detail-related__more-cell">
                <button
                  type="button"
                  class="detail-related__more vs-glass vs-glass-g1 vs-shadow-1 vs-focus-ring"
                  aria-label="换一批相关作品"
                  title="换一批"
                  @click="nextRelated"
                >
                  <ChevronRight :size="20" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </section>
        </div>
      </template>
    </div>

    <ImagePreview v-model:open="isFullscreen" :url="imageSrc" :alt="picture.name" />

    <ShareModal ref="shareModalRef" :link="shareLink" title="分享图片" />

    <Transition name="toast">
      <div
        v-if="toast"
        class="detail-toast vs-glass vs-glass-g2 vs-shadow-2"
        role="status"
        aria-live="polite"
      >
        {{ toast }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import type { MenuProps } from 'ant-design-vue'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crop,
  Download,
  FileImage,
  Heart,
  Image as ImageIcon,
  ImageOff,
  Layers,
  Link2,
  Maximize2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Share2,
  Trash2,
} from 'lucide-vue-next'
import {
  deletePictureUsingPost,
  getPictureVoByIdUsingGet,
  listPictureVoByPageUsingPost,
} from '@/api/pictureController.ts'
import { contentSrc, downloadImage, formatSize, toApiLongId, toId } from '@/utils'
import { pictureImageSrc } from '@/utils/pictureCard'
import { SPACE_PERMISSION_ENUM } from '@/constants/space.ts'
import ShareModal from '@/components/ShareModal.vue'
import ImagePreview from '@/components/ImagePreview.vue'
import PictureGrantPanel from '@/components/picture/PictureGrantPanel.vue'
import VsImageCard from '@/components/ui/VsImageCard.vue'
import { usePictureAction } from '@/composables/usePictureAction'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import { ActionTypeEnum, ActionSourceEnum } from '@/api-custom/picture'

interface Props {
  id: number | string
}

/** 相关推荐与前后浏览只需要这几项 */
interface RelatedPicture {
  id: number | string
  name?: string
  url?: string
  thumbnailUrl?: string
  picWidth?: number
  picHeight?: number
}

/** 色板最多六个色：服务端主色在前，其余从画面像素里取 */
const PALETTE_MAX = 6
/** 一屏展示的相关作品数：桌面 4、平板 3、移动 2，与样式表的列数一致 */
const RELATED_COLUMNS = [
  { min: 1024, size: 4 },
  { min: 768, size: 3 },
  { min: 0, size: 2 },
]
const NEIGHBOR_PAGE_SIZE = 30
const RELATED_PAGE_SIZE = 12

const props = defineProps<Props>()
const pictureId = computed(() => toApiLongId(props.id))
// 授权面板按原始标识定位资源：图片标识是雪花值，超出 JavaScript 安全整数范围，
// 转成 number 会丢精度，服务端就找不到资源
const rawPictureId = computed(() =>
  props.id === undefined || props.id === null ? '' : String(props.id),
)
const router = useRouter()
const loginUserStore = useLoginUserStore()
const { report: reportAction } = usePictureAction()
const { currentTheme } = useTheme()
const isLight = computed(() => currentTheme.value === 'pop')
const ribbonAsset = computed(() =>
  isLight.value ? DS3_OPTICAL_RIBBON.light : DS3_OPTICAL_RIBBON.dark,
)

// 作品
const picture = ref<API.PictureVO>({})
const loading = ref(true)
const loadError = ref('')
const imageLoaded = ref(false)
const imageError = ref(false)
const imageKey = ref(0)
const imageEl = ref<HTMLImageElement>()
const isFullscreen = ref(false)
const liked = ref(false)

// 说明面板
const menuOpen = ref(false)
const menuTriggerRef = ref<HTMLButtonElement>()
const palette = ref<string[]>([])
const activeHex = ref('')
const copiedHex = ref('')
let copyTimer: ReturnType<typeof setTimeout> | undefined

// 前后浏览与相关推荐
const neighbors = ref<RelatedPicture[]>([])
const currentIndex = ref(-1)
const related = ref<RelatedPicture[]>([])
const relatedOffset = ref(0)
const relatedPageSize = ref(4)
let relatedToken = 0
let resizeTimer: number | null = null

const toast = ref('')
let toastTimer: number | null = null

const imageSrc = computed(() => contentSrc(picture.value.previewUrl || picture.value.url))
const artHex = computed(() => normalizeHex(picture.value.picColor))
// 画面按原图比例占位：宽高未知时按 3:2 兜底，极端比例收在可读范围内
const artRatio = computed(() => {
  const width = picture.value.picWidth
  const height = picture.value.picHeight
  if (!width || !height) return 1.5
  return Math.min(Math.max(width / height, 0.3), 3)
})
const pageVars = computed<Record<string, string>>(() => ({
  '--art-ratio': String(artRatio.value),
}))

const ratioLabel = computed(() => {
  const width = picture.value.picWidth
  const height = picture.value.picHeight
  if (!width || !height) return ''
  const divisor = gcd(Math.round(width), Math.round(height))
  return `${Math.round(width / divisor)} : ${Math.round(height / divisor)}`
})

/** 只列真实元数据：没有的字段不占行 */
const facts = computed(() => {
  const list: { label: string; value: string; icon: Component }[] = []
  const width = picture.value.picWidth
  const height = picture.value.picHeight
  if (width && height) {
    list.push({ label: '分辨率', value: `${width} × ${height}`, icon: ImageIcon })
  }
  if (ratioLabel.value) list.push({ label: '比例', value: ratioLabel.value, icon: Crop })
  if (picture.value.picSize) {
    list.push({ label: '大小', value: formatSize(picture.value.picSize), icon: Layers })
  }
  if (picture.value.picFormat) {
    list.push({ label: '格式', value: picture.value.picFormat.toUpperCase(), icon: FileImage })
  }
  return list
})

const authorInitial = computed(() =>
  (picture.value.user?.userName || picture.value.user?.userAccount || '?')
    .slice(0, 1)
    .toUpperCase(),
)

const prevPicture = computed(() =>
  currentIndex.value > 0 ? neighbors.value[currentIndex.value - 1] : undefined,
)
const nextPicture = computed(() =>
  currentIndex.value >= 0 && currentIndex.value < neighbors.value.length - 1
    ? neighbors.value[currentIndex.value + 1]
    : undefined,
)

const relatedVisible = computed(() =>
  related.value.slice(relatedOffset.value, relatedOffset.value + relatedPageSize.value),
)
const relatedHasMore = computed(() => related.value.length > relatedPageSize.value)

// 权限
const createPermissionChecker = (permission: string) =>
  computed(() => (picture.value.permissionList ?? []).includes(permission))
const canEdit = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_EDIT)
const canDelete = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_DELETE)

const menuItems = computed<MenuProps['items']>(() => {
  const items: NonNullable<MenuProps['items']> = [
    { key: 'copy', label: '复制链接', icon: () => h(Link2, { size: 16 }) },
  ]
  if (canEdit.value) {
    items.push({ key: 'edit', label: '编辑作品', icon: () => h(Pencil, { size: 16 }) })
  }
  if (canDelete.value) {
    items.push({
      key: 'delete',
      label: '删除作品',
      danger: true,
      icon: () => h(Trash2, { size: 16 }),
    })
  }
  return items
})

const showToast = (text: string) => {
  toast.value = text
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.value = ''
    toastTimer = null
  }, 1800)
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'auto' })
}

// ---------- 作品 ----------

const fetchDetailPicture = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const res = await getPictureVoByIdUsingGet({ id: pictureId.value as number })
    if (res.data.code === 0 && res.data.data) {
      imageLoaded.value = false
      imageError.value = false
      picture.value = res.data.data
      // 详情页浏览：与曝光、点击一样进入同一套事件通道
      if (pictureId.value !== undefined) {
        await reportAction(pictureId.value, ActionTypeEnum.VIEW, ActionSourceEnum.DETAIL)
      }
    } else {
      loadError.value = res.data.message || '获取图片详情失败'
    }
  } catch (error: any) {
    loadError.value = error?.message || '网络请求失败，请稍后再试'
  } finally {
    loading.value = false
  }
}

const onImageLoad = () => {
  imageLoaded.value = true
  imageError.value = false
  buildPalette()
}

const onImageError = () => {
  if (!imageSrc.value) return
  imageLoaded.value = false
  imageError.value = true
}

const retryImage = () => {
  imageError.value = false
  imageLoaded.value = false
  imageKey.value += 1
}

const openFullscreen = () => {
  if (!imageLoaded.value) return
  isFullscreen.value = true
}

// ---------- 色板 ----------

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`

const parseHex = (hex: string): [number, number, number] => {
  const value = hex.replace('#', '')
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ]
}

const colorDistance = (a: string, b: string) => {
  const [r1, g1, b1] = parseHex(a)
  const [r2, g2, b2] = parseHex(b)
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2)
}

/**
 * 从已加载的画面里取主色：缩到 48×48 后按 4bit/通道分桶，按出现频次排序。
 * 跨源图片会污染画布而抛错，调用方退回服务端主色，不影响页面。
 */
const extractPalette = (img: HTMLImageElement): string[] => {
  const size = 48
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)

  const buckets = new Map<number, { count: number; r: number; g: number; b: number }>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4)
    const bucket = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 }
    bucket.count += 1
    bucket.r += data[i]
    bucket.g += data[i + 1]
    bucket.b += data[i + 2]
    buckets.set(key, bucket)
  }

  const ranked = [...buckets.values()].sort((a, b) => b.count - a.count)
  const result: string[] = []
  for (const bucket of ranked) {
    if (result.length >= PALETTE_MAX) break
    const hex = toHex(
      Math.round(bucket.r / bucket.count),
      Math.round(bucket.g / bucket.count),
      Math.round(bucket.b / bucket.count),
    )
    // 跳过与已选颜色过近的桶：色板里不该出现六个几乎一样的颜色
    if (result.some((existing) => colorDistance(existing, hex) < 48)) continue
    result.push(hex)
  }
  return result
}

const buildPalette = () => {
  let extracted: string[] = []
  if (imageEl.value) {
    try {
      extracted = extractPalette(imageEl.value)
    } catch {
      extracted = []
    }
  }
  const merged = artHex.value ? [artHex.value] : []
  for (const hex of extracted) {
    if (merged.length >= PALETTE_MAX) break
    if (merged.some((existing) => colorDistance(existing, hex) < 24)) continue
    merged.push(hex)
  }
  palette.value = merged
  activeHex.value = merged[0] ?? ''
  copiedHex.value = ''
}

const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // 剪贴板权限被拒时退回 execCommand，保证非安全上下文也能用
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  }
}

const copyColor = async (hex: string) => {
  activeHex.value = hex
  const copied = await copyToClipboard(hex)
  if (!copied) {
    showToast('复制失败，请手动选择色值')
    return
  }
  copiedHex.value = hex
  showToast(`已复制 ${hex}`)
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => (copiedHex.value = ''), 1600)
}

// ---------- 操作 ----------

const isLoggedIn = computed(() => Boolean(loginUserStore.loginUser.id))

/** 喜欢：服务端只有行为上报，没有收藏列表；登录后才上报，状态保留在本次会话 */
const toggleLike = () => {
  if (!isLoggedIn.value) {
    showToast('登录后才能喜欢作品')
    return
  }
  if (liked.value) {
    liked.value = false
    showToast('已取消喜欢')
    return
  }
  liked.value = true
  if (pictureId.value !== undefined) {
    void reportAction(pictureId.value, ActionTypeEnum.LIKE, ActionSourceEnum.DETAIL)
  }
  showToast('已加入喜欢')
}

const shareModalRef = ref()
const shareLink = ref('')

const currentShareLink = () =>
  `${window.location.protocol}//${window.location.host}/picture/${props.id}`

const doShare = () => {
  shareLink.value = currentShareLink()
  shareModalRef.value?.openModal()
  if (pictureId.value !== undefined) {
    void reportAction(pictureId.value, ActionTypeEnum.SHARE, ActionSourceEnum.DETAIL)
  }
}

const copyLink = async () => {
  const copied = await copyToClipboard(currentShareLink())
  showToast(copied ? '链接已复制' : '复制失败，请手动复制')
  if (copied && pictureId.value !== undefined) {
    void reportAction(pictureId.value, ActionTypeEnum.SHARE, ActionSourceEnum.DETAIL)
  }
}

const doDownload = () => {
  downloadImage(picture.value.url)
  if (pictureId.value !== undefined) {
    void reportAction(pictureId.value, ActionTypeEnum.DOWNLOAD, ActionSourceEnum.DETAIL)
  }
}

const doEdit = () => {
  router.push({
    path: '/add_picture',
    query: { id: pictureId.value, spaceId: picture.value.spaceId },
  })
}

const doDelete = async () => {
  const id = pictureId.value
  if (id === undefined) return
  try {
    const res = await deletePictureUsingPost({ id })
    if (res.data.code === 0) {
      message.success('图片已删除')
      router.push({ name: 'home' })
    } else {
      message.error('删除失败：' + res.data.message)
    }
  } catch {
    message.error('删除失败')
  }
}

const confirmDelete = () => {
  Modal.confirm({
    title: '删除作品',
    content: `删除后无法恢复，确认删除《${picture.value.name || '未命名作品'}》？`,
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: doDelete,
  })
}

const onMenuClick = ({ key }: { key: string }) => {
  menuOpen.value = false
  if (key === 'copy') void copyLink()
  else if (key === 'edit') doEdit()
  else if (key === 'delete') confirmDelete()
}

// 菜单关闭后把焦点还给触发按钮：antd 的 Dropdown 不会自己归还
watch(menuOpen, (open) => {
  if (!open) void nextTick(() => menuTriggerRef.value?.focus())
})

// ---------- 前后浏览与相关推荐 ----------

/**
 * 相邻作品来自公开图库的真实列表：当前作品不在列表里（例如空间内的私有作品）
 * 时不显示箭头，不伪造浏览上下文。
 */
const fetchNeighbors = async () => {
  neighbors.value = []
  currentIndex.value = -1
  const query = { pageSize: NEIGHBOR_PAGE_SIZE, sortField: 'id', sortOrder: 'descend' }
  try {
    const res = await listPictureVoByPageUsingPost({ ...query, current: 1 })
    if (res.data.code !== 0 || !res.data.data) return
    const records = (res.data.data.records ?? []) as RelatedPicture[]
    const index = records.findIndex((item) => String(item.id) === rawPictureId.value)
    neighbors.value = records
    currentIndex.value = index

    // Only read the second page for an item at the page boundary or outside the first page.
    if (records.length < NEIGHBOR_PAGE_SIZE || (index >= 0 && index < records.length - 1)) return
    if (res.data.data.total != null && Number(res.data.data.total) <= NEIGHBOR_PAGE_SIZE) return

    const next = await listPictureVoByPageUsingPost({ ...query, current: 2 })
    if (next.data.code !== 0) return
    const seen = new Set(records.map((item) => String(item.id)))
    const nextRecords = (next.data.data?.records ?? []) as RelatedPicture[]
    neighbors.value = [...records, ...nextRecords.filter((item) => !seen.has(String(item.id)))]
    currentIndex.value = neighbors.value.findIndex((item) => String(item.id) === rawPictureId.value)
  } catch (error) {
    console.warn('获取相邻作品失败', error)
  }
}

/** 相关推荐：同分类的公开作品；作品没有分类时退回最新公开作品 */
const fetchRelated = async () => {
  const token = (relatedToken += 1)
  related.value = []
  relatedOffset.value = 0
  try {
    const res = await listPictureVoByPageUsingPost({
      current: 1,
      pageSize: RELATED_PAGE_SIZE,
      category: picture.value.category || undefined,
      sortField: 'createTime',
    })
    if (token !== relatedToken) return
    if (res.data.code !== 0 || !res.data.data) return
    const records = (res.data.data.records ?? []) as RelatedPicture[]
    related.value = records.filter((item) => String(item.id) !== String(props.id))
  } catch (error) {
    console.warn('获取相关作品失败', error)
  }
}

const nextRelated = () => {
  const next = relatedOffset.value + relatedPageSize.value
  relatedOffset.value = next >= related.value.length ? 0 : next
}

const applyRelatedPageSize = () => {
  const width = window.innerWidth
  const next = RELATED_COLUMNS.find((entry) => width >= entry.min)?.size ?? 2
  if (next === relatedPageSize.value) return
  relatedPageSize.value = next
  relatedOffset.value = 0
}

const onResize = () => {
  if (resizeTimer) window.clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(() => {
    resizeTimer = null
    applyRelatedPageSize()
  }, 120)
}

const reportClick = (item: RelatedPicture) => {
  const id = toId(String(item.id))
  if (id !== undefined) void reportAction(id, ActionTypeEnum.CLICK, ActionSourceEnum.DETAIL)
}

const loadPicture = async () => {
  liked.value = false
  scrollToTop()
  await fetchDetailPicture()
  if (loadError.value) return
  void fetchNeighbors()
  void fetchRelated()
}

function normalizeHex(input?: string): string {
  if (!input) return ''
  const raw = input.trim().replace(/^#/, '').replace(/^0x/i, '')
  if (!/^[0-9a-f]{6}$/i.test(raw)) return ''
  return `#${raw.toLowerCase()}`
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

onMounted(() => {
  applyRelatedPageSize()
  window.addEventListener('resize', onResize)
  void loadPicture()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  if (resizeTimer) window.clearTimeout(resizeTimer)
  if (toastTimer) window.clearTimeout(toastTimer)
  clearTimeout(copyTimer)
})

watch(
  () => props.id,
  () => {
    imageLoaded.value = false
    imageError.value = false
    void loadPicture()
  },
)
</script>

<style scoped lang="less">
/* =========================================================
   图片详情（VDS-34）：画面主导，右侧浮层 G2 玻璃信息卡
   顶部与底缘微弱光学光带自然透过悬浮顶栏与右侧玻璃卡片
   ========================================================= */

.detail-page {
  position: relative;
  margin-top: calc(var(--shell-header-offset, 72px) * -1);
  padding-top: var(--shell-header-offset, 72px);
  min-height: 100%;
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  isolation: isolate;
  overflow-x: clip;
}

.detail-ribbon {
  position: absolute;
  right: 0;
  left: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.detail-ribbon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-ribbon--top {
  top: 0;
  height: 400px;
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 38%,
    rgba(0, 0, 0, 0.45) 70%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 38%,
    rgba(0, 0, 0, 0.45) 70%,
    transparent 100%
  );
}

.detail-ribbon--top img {
  object-position: right top;
}

.detail-ribbon--bottom {
  bottom: 0;
  height: 240px;
  opacity: 0.46;
  -webkit-mask-image: linear-gradient(to top, #000 0%, rgba(0, 0, 0, 0.48) 54%, transparent 100%);
  mask-image: linear-gradient(to top, #000 0%, rgba(0, 0, 0, 0.48) 54%, transparent 100%);
}

.detail-ribbon--bottom img {
  object-position: right bottom;
  transform: scaleY(-1);
}

.detail-page:not(.is-light) .detail-ribbon--top img {
  opacity: 0.56;
}

.detail-page:not(.is-light) .detail-ribbon--bottom {
  opacity: 0.34;
}

.detail-frame {
  position: relative;
  z-index: 1;
  max-width: 1440px;
  margin: 0 auto;
  padding: 16px clamp(16px, 2.4vw, 32px) clamp(64px, 8vh, 96px);
}

/* ========== 主体：画面 + 说明 ========== */

.detail-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 372px;
  grid-template-areas:
    'stage panel'
    'related panel';
  column-gap: var(--vs-space-24);
  row-gap: var(--vs-space-32);
  align-items: start;
}

.detail-stage {
  grid-area: stage;
  min-width: 0;
}

/* 画面框按原图比例占位，高度受视口约束，保证相关推荐在首屏内可见 */
.detail-viewer {
  position: relative;
  width: min(100%, calc(max(360px, calc(100svh - 360px)) * var(--art-ratio, 1.5)));
  aspect-ratio: var(--art-ratio, 1.5);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-xl);
  background-color: var(--vs-raised);
  box-shadow: var(--vs-shadow-s2);
}

.detail-viewer__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity var(--vs-duration-state) var(--vs-ease-out);
}

.detail-viewer__img.visible {
  opacity: 1;
}

.detail-viewer__skeleton {
  position: absolute;
  inset: 0;
  background-color: var(--vs-raised);
  animation: detail-pulse 1.6s var(--vs-ease-out) infinite;
}

.detail-viewer__fallback {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  padding: var(--vs-space-24);
  color: var(--vs-ink-muted);
  text-align: center;
}

.detail-viewer__fallback-title,
.detail-viewer__fallback-hint {
  margin: 0;
}

.detail-viewer__fallback-title {
  color: var(--vs-ink);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
}

.detail-viewer__fallback-hint {
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.detail-viewer__retry {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  min-block-size: var(--vs-control-height-button);
  margin-top: var(--vs-space-8);
  padding: 0 var(--vs-space-20);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  box-shadow: var(--vs-chip-shadow);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.detail-viewer__retry:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background: var(--vs-chip-bg-hover);
}

/* ---------- 浮在画面上的控件：与 05-picture-detail / Explore 对齐的轻盈磨砂玻璃胶囊 ---------- */

.detail-nav,
.detail-controls {
  border: 1px solid color-mix(in srgb, var(--vs-surface) 80%, transparent);
  background-color: color-mix(in srgb, var(--vs-surface) 84%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 8px 24px -4px rgba(30, 26, 70, 0.16);
  color: var(--vs-ink);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  backdrop-filter: blur(14px) saturate(150%);
}

.detail-page:not(.is-light) .detail-nav,
.detail-page:not(.is-light) .detail-controls {
  border-color: rgba(255, 255, 255, 0.22);
  background-color: rgba(23, 27, 45, 0.74);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 10px 26px -4px rgba(0, 0, 0, 0.48);
  color: #f5f5fc;
}

.detail-nav {
  position: absolute;
  top: 50%;
  display: grid;
  place-items: center;
  min-inline-size: var(--vs-touch-target);
  min-block-size: var(--vs-touch-target);
  border-radius: var(--vs-radius-pill);
  transform: translateY(-50%);
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.detail-nav:hover {
  border-color: #ffffff;
  background-color: #ffffff;
  color: var(--vs-accent);
}

.detail-page:not(.is-light) .detail-nav:hover {
  border-color: rgba(196, 181, 253, 0.42);
  background-color: rgba(36, 40, 64, 0.92);
  color: var(--vs-accent);
}

.detail-nav--prev {
  left: var(--vs-space-16);
}

.detail-nav--next {
  right: var(--vs-space-16);
}

.detail-controls {
  position: absolute;
  right: var(--vs-space-16);
  bottom: var(--vs-space-16);
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 5px;
  border-radius: var(--vs-radius-lg);
}

.detail-control {
  display: grid;
  place-items: center;
  min-inline-size: 38px;
  min-block-size: 38px;
  border: 0;
  border-radius: var(--vs-radius-md);
  background: none;
  color: inherit;
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.detail-control:hover {
  background-color: color-mix(in oklab, var(--vs-accent) 10%, transparent);
  color: var(--vs-accent);
}

.detail-page:not(.is-light) .detail-control:hover {
  background-color: rgba(255, 255, 255, 0.12);
  color: var(--vs-accent);
}

.detail-control:active {
  transform: translateY(1px);
}

.detail-control.is-liked {
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
}

.detail-nav:focus-visible,
.detail-control:focus-visible,
.detail-viewer__retry:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

/* ========== 说明面板（G2 悬浮磨砂卡） ========== */

.detail-panel {
  position: relative;
  grid-area: panel;
  padding: var(--vs-space-24);
  border-radius: var(--vs-radius-xl);
}

.detail-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--vs-space-12);
}

.detail-title {
  margin: 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.015em;
  overflow-wrap: anywhere;
}

.detail-menu-trigger {
  display: grid;
  flex: none;
  place-items: center;
  min-inline-size: 36px;
  min-block-size: 36px;
  margin: -2px -6px 0 0;
  border: 1px solid transparent;
  border-radius: var(--vs-radius-pill);
  background: none;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.detail-menu-trigger:hover {
  border-color: var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
}

.detail-intro {
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  overflow-wrap: anywhere;
}

.detail-byline {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  margin-top: var(--vs-space-16);
  padding: 10px 12px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-lg);
  background: color-mix(in oklab, var(--vs-surface) 48%, transparent);
}

.detail-byline__avatar {
  flex: none;
  border: 1px solid var(--vs-edge-border);
}

.detail-byline__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.detail-byline__name {
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-semibold);
  overflow-wrap: anywhere;
}

.detail-byline__handle {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  margin: var(--vs-space-16) 0 0;
  padding: 0;
  list-style: none;
}

.detail-tag {
  display: inline-flex;
  align-items: center;
  min-block-size: 30px;
  padding: 0 12px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
}

/* ---------- 色板 ---------- */

.detail-palette {
  margin-top: var(--vs-space-20);
  padding-top: var(--vs-space-16);
  border-top: 1px solid color-mix(in oklab, var(--vs-rule) 62%, transparent);
}

.detail-palette__label {
  margin: 0 0 var(--vs-space-8);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
}

.detail-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.detail-swatch {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-sm);
  forced-color-adjust: none;
  box-shadow:
    inset 0 0 0 1px rgba(23, 24, 42, 0.14),
    0 2px 6px -2px rgba(30, 26, 70, 0.14);
  cursor: pointer;
  transition:
    transform var(--vs-duration-pressed) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out);
}

.detail-page:not(.is-light) .detail-swatch {
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.2),
    0 2px 8px -2px rgba(0, 0, 0, 0.4);
}

.detail-swatch:hover {
  transform: translateY(-2px) scale(1.06);
}

.detail-swatch:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.detail-swatch.is-copied {
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.45),
    0 0 0 var(--vs-focus-width) var(--vs-focus);
}

.detail-swatch__check {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: var(--vs-radius-pill);
  background: rgba(17, 14, 32, 0.56);
  color: #ffffff;
}

.detail-palette__hex {
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-code);
  line-height: var(--vs-leading-code);
}

/* ---------- 参数 ---------- */

.detail-facts {
  margin: var(--vs-space-16) 0 0;
  padding-top: var(--vs-space-16);
  border-top: 1px solid color-mix(in oklab, var(--vs-rule) 62%, transparent);
}

.detail-fact {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-16);
  padding: 7px 0;
}

.detail-fact__label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.detail-fact__icon {
  flex: none;
  color: var(--vs-ink-muted);
  opacity: 0.82;
}

.detail-fact dd {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-medium);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.detail-grant:not(:empty) {
  margin-top: var(--vs-space-20);
  padding-top: var(--vs-space-16);
  border-top: 1px solid color-mix(in oklab, var(--vs-rule) 62%, transparent);
}

/* ---------- 面板骨架 ---------- */

.detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.detail-skeleton__line {
  height: 14px;
  border-radius: var(--vs-radius-xs);
  background-color: var(--vs-raised);
  animation: detail-pulse 1.6s var(--vs-ease-out) infinite;
}

.detail-skeleton__line--title {
  width: 72%;
  height: 24px;
}

.detail-skeleton__line--short {
  width: 44%;
}

/* ========== 相关推荐 ========== */

.detail-related {
  grid-area: related;
  min-width: 0;
}

.detail-related__title {
  margin: 0 0 var(--vs-space-16);
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
}

.detail-related__list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) var(--vs-touch-target);
  gap: var(--vs-space-16);
  align-items: center;
  margin: 0;
  padding: 0;
  list-style: none;
}

.detail-related__item {
  min-width: 0;
}

.detail-related__item :deep(.vs-image-card) {
  border-radius: var(--vs-radius-lg);
  transition: box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.detail-related__item :deep(.vs-image-card__img) {
  transition: transform 320ms var(--vs-ease-out);
}

.detail-related__item:hover :deep(.vs-image-card) {
  box-shadow: var(--vs-shadow-s2);
}

.detail-related__item:hover :deep(.vs-image-card__img) {
  transform: scale(1.02);
}

.detail-related__item:focus-within :deep(.vs-image-card) {
  box-shadow:
    0 0 0 var(--vs-focus-width) var(--vs-focus),
    var(--vs-shadow-s1);
}

.detail-related__link {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.detail-related__link:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 var(--vs-focus-width) var(--vs-focus);
}

.detail-related__more-cell {
  display: flex;
  justify-content: center;
}

.detail-related__more {
  display: grid;
  place-items: center;
  min-inline-size: var(--vs-touch-target);
  min-block-size: var(--vs-touch-target);
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.detail-related__more:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 40%, transparent);
  background-color: var(--vs-chip-bg-hover);
  color: var(--vs-accent);
}

.detail-related__more:active {
  transform: translateY(1px);
}

/* ========== 取不回作品 ========== */

.detail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--vs-space-8);
  padding: clamp(48px, 12vh, 120px) var(--vs-space-16);
  text-align: center;
}

.detail-state__icon {
  color: var(--vs-ink-muted);
}

.detail-state__title {
  margin: var(--vs-space-8) 0 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
}

.detail-state__hint {
  max-width: 34em;
  margin: 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  text-wrap: pretty;
}

.detail-state__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--vs-space-12);
  margin-top: var(--vs-space-16);
}

.detail-button {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  min-block-size: var(--vs-control-height-button);
  padding: 0 var(--vs-space-20);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  box-shadow: var(--vs-chip-shadow);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out);
}

.detail-button:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 36%, transparent);
  background: var(--vs-chip-bg-hover);
}

.detail-button--primary {
  border-color: transparent;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.detail-button--primary:hover {
  border-color: transparent;
  background: var(--vs-cta-bg-hover);
}

/* ========== 轻提示 ========== */

.detail-toast {
  position: fixed;
  left: 50%;
  bottom: calc(24px + var(--shell-bottom-nav-space, 0px));
  z-index: 60;
  padding: 10px 18px;
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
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

@keyframes detail-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

/* ========== 响应式 ========== */

@media (max-width: 1023px) {
  .detail-main {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'stage'
      'panel'
      'related';
    row-gap: var(--vs-space-24);
  }

  .detail-related__list {
    grid-template-columns: repeat(3, minmax(0, 1fr)) var(--vs-touch-target);
  }
}

@media (max-width: 767px) {
  .detail-frame {
    padding: 8px 12px clamp(48px, 10vh, 80px);
  }

  .detail-ribbon--top {
    height: 240px;
  }

  .detail-ribbon--bottom {
    display: none;
  }

  .detail-viewer {
    border-radius: var(--vs-radius-lg);
  }

  .detail-nav--prev {
    left: var(--vs-space-8);
  }

  .detail-nav--next {
    right: var(--vs-space-8);
  }

  .detail-controls {
    right: var(--vs-space-12);
    bottom: var(--vs-space-12);
  }

  /* 触屏没有 hover：操作区按 44px 命中 */
  .detail-control {
    min-inline-size: var(--vs-touch-target);
    min-block-size: var(--vs-touch-target);
  }

  .detail-panel {
    padding: var(--vs-space-20);
    border-radius: var(--vs-radius-lg);
  }

  .detail-related__list {
    grid-template-columns: repeat(2, minmax(0, 1fr)) var(--vs-touch-target);
    gap: var(--vs-space-12);
  }
}

/* 触屏：色块与菜单按钮的可见尺寸小于 44px，用透明外扩区把命中区补足；
   色块间距同时放大到 16px，让相邻的外扩区不互相覆盖 */
@media (pointer: coarse) {
  .detail-swatch,
  .detail-menu-trigger {
    position: relative;
  }

  .detail-swatches {
    gap: var(--vs-space-16);
  }

  .detail-swatch::after,
  .detail-menu-trigger::after {
    content: '';
    position: absolute;
    inset: -6px;
  }
}

@media (forced-colors: active) {
  .detail-nav,
  .detail-controls,
  .detail-tag,
  .detail-button {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
    box-shadow: none;
    backdrop-filter: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .detail-viewer__img,
  .detail-viewer__skeleton,
  .detail-skeleton__line,
  .detail-control,
  .detail-nav,
  .detail-swatch,
  .detail-related__item :deep(.vs-image-card),
  .detail-related__item :deep(.vs-image-card__img),
  .detail-related__more,
  .detail-button,
  .toast-enter-active,
  .toast-leave-active {
    transition: none;
    animation: none;
  }

  .detail-related__item:hover :deep(.vs-image-card__img),
  .detail-swatch:hover {
    transform: none;
  }
}
</style>
