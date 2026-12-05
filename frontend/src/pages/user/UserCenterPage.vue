<template>
  <div class="uc-page" :class="{ 'is-light': isLight }">
    <!-- 顶部静态液态光学光带：向上延伸至悬浮顶栏之下，柔和折射过右侧统计与快捷卡 -->
    <div class="uc-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="uc-frame">
      <!-- ============ 个人资料头 ============ -->
      <section class="uc-hero" aria-labelledby="uc-name">
        <div class="uc-avatar">
          <img
            v-if="loginUser.userAvatar && !avatarError"
            :src="loginUser.userAvatar"
            :alt="`${displayName} 的头像`"
            @error="avatarError = true"
          />
          <span v-else class="uc-avatar__initial" aria-hidden="true">{{ initial }}</span>
          <button
            type="button"
            class="uc-avatar__edit vs-glass vs-glass-g2 vs-shadow-2 vs-focus-ring"
            :disabled="avatarUploading"
            :aria-label="avatarUploading ? '正在上传头像' : '更换头像'"
            @click="triggerAvatarUpload"
          >
            <Loader2 v-if="avatarUploading" :size="18" class="uc-spin" aria-hidden="true" />
            <Pencil v-else :size="18" aria-hidden="true" />
          </button>
          <input
            ref="avatarInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            @change="handleAvatarChange"
          />
        </div>

        <div class="uc-identity">
          <div class="uc-name-row">
            <h1 id="uc-name" class="uc-name">{{ displayName }}</h1>
            <span v-if="isVip" class="uc-vip">
              <Crown :size="14" aria-hidden="true" />
              VIP
            </span>
          </div>
          <p class="uc-bio">{{ bio }}</p>
          <ul class="uc-meta">
            <li><Calendar :size="15" aria-hidden="true" />{{ memberSince }}</li>
            <li><AtSign :size="15" aria-hidden="true" />{{ loginUser.userAccount || '—' }}</li>
          </ul>
        </div>

        <div class="uc-side">
          <dl class="uc-stats" :aria-busy="statsLoading || spaceLoading">
            <div class="uc-stat">
              <dt>作品</dt>
              <dd>{{ statsLoading ? '—' : formatCount(stats.uploadCount) }}</dd>
            </div>
            <div class="uc-stat">
              <dt>空间</dt>
              <dd>{{ spaceLoading || spaceError ? '—' : formatCount(spaceTotal) }}</dd>
            </div>
            <div class="uc-stat">
              <dt>审核通过率</dt>
              <dd>{{ statsLoading ? '—' : formatRate(stats.reviewPassRate) }}</dd>
            </div>
          </dl>

          <div class="uc-quick">
            <router-link
              to="/my_space"
              class="uc-quick__card vs-glass vs-glass-g2 vs-shadow-2 vs-focus-ring"
            >
              <span class="uc-quick__icon" aria-hidden="true"><Folder :size="18" /></span>
              <span class="uc-quick__label">我的空间</span>
              <ArrowRight :size="16" class="uc-quick__arrow" aria-hidden="true" />
            </router-link>
            <router-link
              to="/add_picture"
              class="uc-quick__card vs-glass vs-glass-g2 vs-shadow-2 vs-focus-ring"
            >
              <span class="uc-quick__icon" aria-hidden="true"><Upload :size="18" /></span>
              <span class="uc-quick__label">上传作品</span>
              <ArrowRight :size="16" class="uc-quick__arrow" aria-hidden="true" />
            </router-link>
          </div>
        </div>
      </section>

      <!-- ============ 分区导航 + 工具 ============ -->
      <div class="uc-bar">
        <div class="uc-tabs" role="tablist" aria-label="用户中心分区">
          <template v-for="(tab, index) in tabs" :key="tab.key">
            <span v-if="tab.key === 'profile'" class="uc-tabs__sep" aria-hidden="true"></span>
            <button
              :id="`uc-tab-${tab.key}`"
              type="button"
              role="tab"
              class="uc-tab vs-focus-ring"
              :class="{ 'is-active': activeTab === tab.key }"
              :aria-selected="activeTab === tab.key"
              aria-controls="uc-panel"
              :tabindex="activeTab === tab.key ? 0 : -1"
              @click="selectTab(tab.key)"
              @keydown="onTabKey($event, index)"
            >
              <span>{{ tab.label }}</span>
              <span v-if="tab.count !== undefined" class="uc-tab__count">{{ tab.count }}</span>
            </button>
          </template>
        </div>

        <div v-if="activeTab === 'pictures'" class="uc-tools">
          <div class="uc-search vs-glass vs-glass-g1">
            <Search :size="16" class="uc-search__icon" aria-hidden="true" />
            <label class="sr-only" for="uc-search">搜索我的作品</label>
            <input
              id="uc-search"
              v-model="keyword"
              class="uc-search__input"
              type="search"
              placeholder="搜索我的作品"
              autocomplete="off"
            />
            <button
              v-if="keyword"
              type="button"
              class="uc-search__clear vs-focus-ring"
              aria-label="清除搜索"
              @click="keyword = ''"
            >
              <X :size="14" aria-hidden="true" />
            </button>
          </div>

          <div class="uc-filter vs-glass vs-glass-g1">
            <label class="sr-only" for="uc-category">按分类筛选</label>
            <select id="uc-category" v-model="category" class="uc-filter__select">
              <option value="">全部分类</option>
              <option v-for="item in categoryOptions" :key="item" :value="item">
                {{ item }}
              </option>
            </select>
            <ChevronDown :size="15" class="uc-filter__chevron" aria-hidden="true" />
          </div>

          <div class="uc-view vs-glass vs-glass-g1" role="group" aria-label="视图切换">
            <button
              type="button"
              class="uc-view__btn vs-focus-ring"
              :class="{ 'is-active': viewMode === 'grid' }"
              :aria-pressed="viewMode === 'grid'"
              title="网格视图"
              aria-label="网格视图"
              @click="viewMode = 'grid'"
            >
              <LayoutGrid :size="16" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="uc-view__btn vs-focus-ring"
              :class="{ 'is-active': viewMode === 'masonry' }"
              :aria-pressed="viewMode === 'masonry'"
              title="瀑布流视图"
              aria-label="瀑布流视图"
              @click="viewMode = 'masonry'"
            >
              <Rows3 :size="16" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <!-- ============ 分区内容 ============ -->
      <section
        id="uc-panel"
        class="uc-panel"
        role="tabpanel"
        :aria-labelledby="`uc-tab-${activeTab}`"
        tabindex="-1"
      >
        <!-- 作品 -->
        <template v-if="activeTab === 'pictures'">
          <div v-if="hasFilters && !picturesLoading" class="uc-summary">
            <span>显示 {{ filteredPictures.length }} / {{ pictures.length }} 件</span>
            <span v-if="keyword.trim()" class="uc-summary__chip"
              >名称或标签含「{{ keyword.trim() }}」</span
            >
            <span v-if="category" class="uc-summary__chip">分类：{{ category }}</span>
            <button type="button" class="uc-btn uc-btn--quiet vs-focus-ring" @click="clearFilters">
              清除筛选
            </button>
          </div>

          <div
            v-if="filteredPictures.length"
            class="uc-gallery"
            :class="viewMode === 'grid' ? 'is-grid' : 'is-masonry'"
          >
            <article v-for="picture in filteredPictures" :key="picture.id" class="uc-card">
              <VsImageCard
                :src="pictureImageSrc(picture)"
                :alt="picture.name || '作品'"
                :aspect-ratio="viewMode === 'grid' ? '1 / 1' : cardAspect(picture)"
                :width="picture.picWidth"
                :height="picture.picHeight"
              >
                <template #overlay>
                  <router-link
                    :to="`/picture/${picture.id}`"
                    class="uc-card__link vs-focus-ring"
                    :aria-label="`打开作品 ${picture.name || '未命名'}`"
                  >
                    <span class="uc-card__title">{{ picture.name || '未命名作品' }}</span>
                  </router-link>
                </template>
              </VsImageCard>
            </article>
          </div>

          <p v-else-if="picturesLoading" class="uc-loading" role="status">正在加载作品…</p>

          <VsEmptyState
            v-else-if="loadError"
            title="作品没有加载出来"
            description="请检查网络后重试。"
          >
            <template #icon><ImageOff :size="28" aria-hidden="true" /></template>
            <template #actions>
              <button type="button" class="uc-btn uc-btn--accent vs-focus-ring" @click="loadData">
                重试
              </button>
            </template>
          </VsEmptyState>

          <VsEmptyState
            v-else-if="hasFilters"
            title="没有匹配的作品"
            description="换一个关键词或分类，也可以清除筛选重新浏览。"
          >
            <template #icon><ImageOff :size="28" aria-hidden="true" /></template>
            <template #actions>
              <button type="button" class="uc-btn vs-focus-ring" @click="clearFilters">
                清除筛选
              </button>
            </template>
          </VsEmptyState>

          <VsEmptyState
            v-else
            title="还没有上传作品"
            description="上传第一张图片，它会出现在这里。"
          >
            <template #icon><ImageOff :size="28" aria-hidden="true" /></template>
            <template #actions>
              <router-link to="/add_picture" class="uc-btn uc-btn--accent vs-focus-ring">
                上传作品
              </router-link>
            </template>
          </VsEmptyState>

          <p v-if="pictures.length >= PICTURE_LIMIT" class="uc-note">
            这里只显示最近上传的 {{ PICTURE_LIMIT }} 件作品；更早的作品请到所属空间里查看。
          </p>
        </template>

        <!-- 空间 -->
        <template v-else-if="activeTab === 'spaces'">
          <ul v-if="spaces.length" class="uc-spaces">
            <li v-for="space in spaces" :key="space.id">
              <router-link
                :to="`/space/${space.id}`"
                class="uc-space vs-glass vs-glass-g2 vs-shadow-1 vs-focus-ring"
              >
                <span class="uc-space__icon" aria-hidden="true">
                  <Users v-if="space.spaceType === 1" :size="18" />
                  <Folder v-else :size="18" />
                </span>
                <span class="uc-space__body">
                  <span class="uc-space__name">{{ space.spaceName || '未命名空间' }}</span>
                  <span class="uc-space__meta">
                    {{ space.spaceType === 1 ? '团队空间' : '私有空间' }} ·
                    {{ formatCount(space.totalCount) }} 件作品 ·
                    {{ formatSize(space.totalSize || 0) }} / {{ formatSize(space.maxSize || 0) }}
                  </span>
                </span>
                <ArrowRight :size="16" class="uc-space__arrow" aria-hidden="true" />
              </router-link>
            </li>
          </ul>

          <p v-else-if="spaceLoading" class="uc-loading" role="status">正在加载空间…</p>

          <VsEmptyState
            v-else-if="spaceError"
            title="空间没有加载出来"
            description="请检查网络后重试。"
          >
            <template #actions>
              <button type="button" class="uc-btn uc-btn--accent vs-focus-ring" @click="loadData">
                重试
              </button>
            </template>
          </VsEmptyState>

          <VsEmptyState v-else title="还没有空间" description="创建空间后，可以把作品放进去管理。">
            <template #actions>
              <router-link to="/add_space" class="uc-btn uc-btn--accent vs-focus-ring">
                创建空间
              </router-link>
            </template>
          </VsEmptyState>
        </template>

        <!-- 资料与设置 -->
        <ProfileSection v-else-if="activeTab === 'profile'" />
        <VipSection v-else-if="activeTab === 'vip'" />
        <PreferenceSection v-else-if="activeTab === 'preference'" />
        <FeedbackSection v-else />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { message } from 'ant-design-vue'
import {
  ArrowRight,
  AtSign,
  Calendar,
  ChevronDown,
  Crown,
  Folder,
  ImageOff,
  LayoutGrid,
  Loader2,
  Pencil,
  Rows3,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/userLogin'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'
import {
  getUserPictureStatsUsingGet,
  getUserRecentPicturesUsingGet,
  uploadAvatarUsingPost,
} from '@/api/userController'
import { listSpaceVoByPageUsingPost } from '@/api/spaceController'
import { listMyTeamSpaceUsingPost } from '@/api/spaceUserController'
import { formatSize } from '@/utils'
import { pictureImageSrc } from '@/utils/pictureCard'
import VsImageCard from '@/components/ui/VsImageCard.vue'
import VsEmptyState from '@/components/ui/VsEmptyState.vue'
import ProfileSection from '@/components/user-center/ProfileSection.vue'
import VipSection from '@/components/user-center/VipSection.vue'
import PreferenceSection from '@/components/user-center/PreferenceSection.vue'
import FeedbackSection from '@/components/user-center/FeedbackSection.vue'
import '@/styles/user-center.css'

type TabKey = 'pictures' | 'spaces' | 'profile' | 'vip' | 'preference' | 'feedback'

/** 后端一次最多返回 50 件最近上传；这里不假装能翻到更早 */
const PICTURE_LIMIT = 50
const SPACE_LIMIT = 20

const loginUserStore = useLoginUserStore()
const { currentTheme } = useTheme()
const isLight = computed(() => currentTheme.value === 'pop')
const ribbonAsset = computed(() =>
  isLight.value ? DS3_OPTICAL_RIBBON.light : DS3_OPTICAL_RIBBON.dark,
)
// setUserLogin / fetchUserLogin 会整体替换 store 里的对象：这里必须跟着 store 走，
// 否则保存昵称、兑换会员或换头像之后，资料头还停在旧对象上
const loginUser = computed(() => loginUserStore.loginUser)

const activeTab = ref<TabKey>('pictures')

const stats = ref<API.UserPictureStatsResponse>({
  uploadCount: 0,
  reviewPassCount: 0,
  reviewPassRate: 0,
})
const pictures = ref<API.PictureVO[]>([])
const spaces = ref<API.SpaceVO[]>([])
const spaceTotal = ref(0)
const statsLoading = ref(true)
const picturesLoading = ref(true)
const spaceLoading = ref(true)
const loadError = ref(false)
const spaceError = ref(false)

const keyword = ref('')
const category = ref('')
const viewMode = ref<'masonry' | 'grid'>('masonry')

const tabs = computed(() => [
  {
    key: 'pictures' as TabKey,
    label: '作品',
    count: statsLoading.value ? undefined : formatCount(stats.value.uploadCount),
  },
  {
    key: 'spaces' as TabKey,
    label: '空间',
    count: spaceLoading.value || spaceError.value ? undefined : formatCount(spaceTotal.value),
  },
  { key: 'profile' as TabKey, label: '个人资料' },
  { key: 'vip' as TabKey, label: '会员权益' },
  { key: 'preference' as TabKey, label: 'AI 偏好' },
  { key: 'feedback' as TabKey, label: '意见反馈' },
])

const displayName = computed(
  () => loginUser.value.userName || loginUser.value.userAccount || '未命名用户',
)
const initial = computed(() => displayName.value.slice(0, 1).toUpperCase())
const bio = computed(() => loginUser.value.userProfile || '还没有写下简介。')
const memberSince = computed(() =>
  loginUser.value.createTime
    ? `${dayjs(loginUser.value.createTime).format('YYYY 年 M 月')}加入`
    : '加入时间未知',
)
const isVip = computed(
  () =>
    Boolean(loginUser.value.vipExpireTime) && dayjs(loginUser.value.vipExpireTime).isAfter(dayjs()),
)

const formatCount = (value?: number) => Number(value ?? 0).toLocaleString('zh-CN')
const formatRate = (value?: number) => {
  if (typeof value !== 'number') return '—'
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`
}
const cardAspect = (picture: API.PictureVO) =>
  picture.picWidth && picture.picHeight ? `${picture.picWidth} / ${picture.picHeight}` : '4 / 3'

const categoryOptions = computed(() => {
  const set = new Set<string>()
  for (const picture of pictures.value) {
    if (picture.category) set.add(picture.category)
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'zh'))
})

const hasFilters = computed(() => keyword.value.trim() !== '' || category.value !== '')

/** 检索与分类只在已加载的作品里做：后端没有「我的全部作品」检索接口 */
const filteredPictures = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  return pictures.value.filter((picture) => {
    if (category.value && picture.category !== category.value) return false
    if (!text) return true
    const haystack =
      `${picture.name ?? ''} ${picture.introduction ?? ''} ${(picture.tags ?? []).join(' ')}`.toLowerCase()
    return haystack.includes(text)
  })
})

const clearFilters = () => {
  keyword.value = ''
  category.value = ''
}

// ---------- 分区导航 ----------
const tabFromHash = (): TabKey => {
  const key = window.location.hash.replace('#', '') as TabKey
  return tabs.value.some((tab) => tab.key === key) ? key : 'pictures'
}

/** 窄屏下标签栏横向滚动：把当前标签滚进可视范围，不动页面纵向位置 */
const revealActiveTab = () => {
  nextTick(() => {
    const tab = document.getElementById(`uc-tab-${activeTab.value}`)
    const list = tab?.parentElement
    if (!tab || !list) return
    const left = tab.offsetLeft
    const right = left + tab.offsetWidth
    if (left < list.scrollLeft) {
      list.scrollLeft = left
    } else if (right > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = right - list.clientWidth
    }
  })
}

const selectTab = (key: TabKey) => {
  activeTab.value = key
  revealActiveTab()
}

const onTabKey = (event: KeyboardEvent, index: number) => {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const list = tabs.value
  let next = index
  if (event.key === 'ArrowRight') next = (index + 1) % list.length
  if (event.key === 'ArrowLeft') next = (index - 1 + list.length) % list.length
  if (event.key === 'Home') next = 0
  if (event.key === 'End') next = list.length - 1
  selectTab(list[next].key)
  nextTick(() => document.getElementById(`uc-tab-${list[next].key}`)?.focus())
}

// 统计和空间数到账后标签会变宽，窄屏下要重新把当前标签滚进可视范围
watch(tabs, () => revealActiveTab())

watch(activeTab, (key) => {
  if (window.location.hash !== `#${key}`) {
    window.history.replaceState(null, '', `#${key}`)
  }
})

// ---------- 头像 ----------
const avatarInput = ref<HTMLInputElement>()
const avatarUploading = ref(false)
const avatarError = ref(false)

const triggerAvatarUpload = () => {
  avatarInput.value?.click()
}

const uploadAvatar = async (file: File) => {
  if (!file.type.startsWith('image/')) {
    message.error('请选择图片文件')
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    message.error('文件大小不能超过 2MB')
    return
  }
  avatarUploading.value = true
  try {
    const res = await uploadAvatarUsingPost(file)
    if (res.data.code === 0) {
      await loginUserStore.fetchUserLogin()
      avatarError.value = false
      message.success('头像更换成功')
    } else {
      message.error(res.data.message || '头像上传失败')
    }
  } catch {
    message.error('头像上传失败')
  } finally {
    avatarUploading.value = false
    if (avatarInput.value) avatarInput.value.value = ''
  }
}

const handleAvatarChange = async (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) await uploadAvatar(file)
}

// ---------- 数据 ----------
const loadUserSpaces = async () => {
  const { id: userId, userRole } = loginUser.value
  if (!userId) throw new Error('无法确认当前用户')
  const isAdmin = userRole === 'admin'
  // 普通用户的分页已限定可访问范围，管理员需要显式查询本人创建及加入的空间。
  const [listed, memberships] = await Promise.all([
    listSpaceVoByPageUsingPost({
      current: 1,
      pageSize: SPACE_LIMIT,
      userId: isAdmin ? userId : undefined,
    }),
    isAdmin ? listMyTeamSpaceUsingPost() : undefined,
  ])
  const page = listed.data.data
  if (listed.data.code !== 0 || !page) throw new Error('获取空间列表失败')
  const records = page.records ?? []
  const total = Number(page.total ?? records.length)
  if (!memberships) return { records, total }
  if (memberships.data.code !== 0) throw new Error('获取团队空间失败')

  const spacesById = new Map(records.map((space) => [String(space.id), space]))
  for (const { space } of memberships.data.data ?? []) {
    if (space?.id == null || String(space.userId) === String(userId)) continue
    spacesById.set(String(space.id), space)
  }
  return {
    records: [...spacesById.values()].slice(0, SPACE_LIMIT),
    total: total + spacesById.size - records.length,
  }
}

const loadData = async () => {
  statsLoading.value = true
  picturesLoading.value = true
  spaceLoading.value = true
  loadError.value = false
  spaceError.value = false

  const [statsResult, picturesResult, spacesResult] = await Promise.allSettled([
    getUserPictureStatsUsingGet(),
    getUserRecentPicturesUsingGet({ count: PICTURE_LIMIT }),
    loadUserSpaces(),
  ])

  if (statsResult.status === 'fulfilled' && statsResult.value.data.code === 0) {
    stats.value = statsResult.value.data.data ?? stats.value
  } else {
    loadError.value = true
  }
  statsLoading.value = false

  if (picturesResult.status === 'fulfilled' && picturesResult.value.data.code === 0) {
    pictures.value = picturesResult.value.data.data ?? []
  } else {
    loadError.value = true
  }
  picturesLoading.value = false

  if (spacesResult.status === 'fulfilled') {
    spaces.value = spacesResult.value.records
    spaceTotal.value = spacesResult.value.total
  } else {
    spaces.value = []
    spaceError.value = true
  }
  spaceLoading.value = false
}

onMounted(() => {
  activeTab.value = tabFromHash()
  revealActiveTab()
  loadData()
})
</script>

<style scoped>
.uc-page {
  position: relative;
  /* 外层 .content-wrapper 是列向 flex：显式满宽并向上延伸到悬浮顶栏之下，让光带自然折射 */
  width: 100%;
  min-width: 0;
  min-height: 100%;
  margin-top: calc(var(--shell-header-offset, 72px) * -1);
  padding-top: var(--shell-header-offset, 72px);
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  isolation: isolate;
  overflow-x: clip;
}

.uc-ribbon {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 0;
  height: 380px;
  overflow: hidden;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 40%,
    rgba(0, 0, 0, 0.45) 72%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 40%,
    rgba(0, 0, 0, 0.45) 72%,
    transparent 100%
  );
}

.uc-ribbon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: right top;
}

.uc-page:not(.is-light) .uc-ribbon img {
  opacity: 0.54;
}

.uc-frame {
  position: relative;
  z-index: 1;
  max-width: 1440px;
  width: 100%;
  min-width: 0;
  margin: 0 auto;
  padding: clamp(20px, 3.2vh, 36px) clamp(16px, 2.4vw, 32px) clamp(56px, 8vh, 88px);
}

/* ============ 个人资料头 ============ */
.uc-hero {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: clamp(20px, 2.4vw, 36px);
  align-items: center;
}

.uc-avatar {
  position: relative;
  flex: none;
  width: 156px;
  height: 156px;
}

.uc-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  border: 2px solid var(--vs-edge-border);
  border-radius: 50%;
  box-shadow: var(--vs-shadow-s2);
  object-fit: cover;
}

.uc-avatar__initial {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border: 2px solid var(--vs-edge-border);
  border-radius: 50%;
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-shadow-s2);
  font-size: 52px;
  font-weight: var(--vs-weight-semibold);
  line-height: 1;
}

.uc-avatar__edit {
  position: absolute;
  right: 2px;
  bottom: 2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border-radius: 50%;
  color: var(--vs-ink);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.uc-avatar__edit:hover:not(:disabled) {
  background-color: var(--vs-chip-bg-hover);
  color: var(--vs-accent);
  transform: translateY(-1px);
}

.uc-avatar__edit:disabled {
  cursor: progress;
}

.uc-spin {
  animation: uc-spin 0.9s linear infinite;
}

@keyframes uc-spin {
  to {
    transform: rotate(360deg);
  }
}

.uc-identity {
  min-width: 0;
}

.uc-name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-12);
}

.uc-name {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-hero);
  line-height: var(--vs-leading-hero);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.02em;
  word-break: break-word;
}

.uc-vip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-semibold);
}

.uc-bio {
  max-width: 52ch;
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
  text-wrap: pretty;
}

.uc-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-8) var(--vs-space-20);
  margin: var(--vs-space-12) 0 0;
  padding: 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  list-style: none;
}

.uc-meta li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.uc-side {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-16);
  min-width: 0;
}

.uc-stats {
  display: flex;
  margin: 0;
}

.uc-stat {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  min-width: 108px;
  padding: 0 var(--vs-space-24);
}

.uc-stat + .uc-stat {
  border-left: 1px solid color-mix(in oklab, var(--vs-rule) 65%, transparent);
}

.uc-stat dt {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.uc-stat dd {
  margin: 0 0 2px;
  color: var(--vs-ink);
  font-size: 28px;
  line-height: 36px;
  font-weight: var(--vs-weight-semibold);
  font-variant-numeric: tabular-nums;
}

.uc-quick {
  display: flex;
  gap: var(--vs-space-12);
}

.uc-quick__card {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  min-width: 184px;
  height: 54px;
  padding: 0 var(--vs-space-16);
  border-radius: var(--vs-radius-lg);
  color: var(--vs-ink);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.uc-quick__card:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
  background-color: var(--vs-chip-bg-hover);
  transform: translateY(-1px);
}

.uc-quick__card:active {
  transform: translateY(0);
}

.uc-quick__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: var(--vs-radius-md);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
}

.uc-quick__label {
  flex: 1;
  white-space: nowrap;
}

.uc-quick__arrow {
  flex: none;
  color: var(--vs-ink-muted);
  transition: transform var(--vs-duration-hover) var(--vs-ease-out);
}

.uc-quick__card:hover .uc-quick__arrow {
  color: var(--vs-accent);
  transform: translateX(2px);
}

/* ============ 分区导航 + 工具 ============ */
.uc-bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--vs-space-12) var(--vs-space-24);
  margin-top: clamp(24px, 3.6vh, 36px);
  border-bottom: 1px solid color-mix(in oklab, var(--vs-rule) 65%, transparent);
}

.uc-tabs {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--vs-space-4);
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.uc-tabs::-webkit-scrollbar {
  display: none;
}

.uc-tab {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  flex: none;
  gap: var(--vs-space-8);
  height: 48px;
  padding: 0 var(--vs-space-16);
  border: 0;
  border-radius: var(--vs-radius-sm) var(--vs-radius-sm) 0 0;
  background: transparent;
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body-large);
  line-height: 48px;
  font-weight: var(--vs-weight-medium);
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.uc-tab::after {
  content: '';
  position: absolute;
  right: var(--vs-space-16);
  bottom: -1px;
  left: var(--vs-space-16);
  height: 2.5px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-cta-bg);
  opacity: 0;
  transition: opacity var(--vs-duration-state) var(--vs-ease-out);
}

.uc-tab:hover {
  color: var(--vs-ink);
}

.uc-tab.is-active {
  color: var(--vs-accent);
  font-weight: var(--vs-weight-semibold);
}

.uc-tab.is-active::after {
  opacity: 1;
}

.uc-tab__count {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  font-variant-numeric: tabular-nums;
}

.uc-tab.is-active .uc-tab__count {
  color: color-mix(in oklab, var(--vs-accent) 78%, var(--vs-ink-muted));
}

.uc-tabs__sep {
  flex: none;
  width: 1px;
  height: 18px;
  margin: 0 var(--vs-space-8);
  background-color: color-mix(in oklab, var(--vs-rule) 75%, transparent);
}

.uc-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  padding-bottom: var(--vs-space-8);
}

.uc-search {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  width: 268px;
  height: var(--vs-control-height-button);
  padding: 0 var(--vs-space-16);
  border-radius: var(--vs-radius-pill);
  transition:
    border-color var(--vs-duration-focus) var(--vs-ease-out),
    box-shadow var(--vs-duration-focus) var(--vs-ease-out);
}

.uc-search:focus-within {
  border-color: color-mix(in oklab, var(--vs-accent) 55%, transparent);
  box-shadow:
    inset 0 1px 1px var(--vs-edge-highlight),
    var(--vs-shadow-s1),
    0 0 0 3px var(--vs-focus-halo);
}

.uc-search__icon {
  flex: none;
  color: var(--vs-ink-muted);
}

.uc-search__input {
  flex: 1;
  min-width: 0;
  /* 命中区盖满整个 44px 控件（含 1px 描边），不只是文字行高 */
  align-self: center;
  height: calc(100% + 2px);
  border: 0;
  background: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  outline: none;
}

.uc-search__input::placeholder {
  color: var(--vs-ink-placeholder);
}

.uc-search__input::-webkit-search-cancel-button {
  display: none;
}

.uc-search__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
}

.uc-search__clear:hover {
  background-color: var(--vs-raised);
  color: var(--vs-ink);
}

/* 触屏上把清除按钮的命中区撑到 44px，不改变按钮本身的尺寸 */
@media (hover: none), (max-width: 767px) {
  .uc-search__clear {
    position: relative;
  }

  .uc-search__clear::after {
    content: '';
    position: absolute;
    inset: -10px;
  }
}

.uc-filter {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: var(--vs-control-height-button);
  border-radius: var(--vs-radius-pill);
}

.uc-filter__select {
  display: block;
  height: 100%;
  margin: 0;
  padding: 0 34px 0 var(--vs-space-16);
  border: 0;
  border-radius: inherit;
  background: transparent;
  background-image: none;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: calc(var(--vs-control-height-button) - 2px);
  font-weight: var(--vs-weight-medium);
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  cursor: pointer;
  outline: none;
}

.uc-filter__select::picker-icon {
  display: none;
}

.uc-filter__select:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.uc-filter__chevron {
  position: absolute;
  right: 12px;
  color: var(--vs-ink-muted);
  pointer-events: none;
}

.uc-view {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--vs-control-height-button);
  padding: 3px;
  border-radius: var(--vs-radius-pill);
}

.uc-view__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out);
}

.uc-view__btn:hover {
  color: var(--vs-ink);
}

.uc-view__btn.is-active {
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
}

/* ============ 分区内容 ============ */
.uc-panel {
  padding-top: var(--vs-space-24);
  outline: none;
}

.uc-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-8) var(--vs-space-12);
  margin-bottom: var(--vs-space-16);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.uc-summary__chip {
  padding: 4px 12px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
}

.uc-loading {
  margin: 0;
  padding: var(--vs-space-40) 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  text-align: center;
}

.uc-note {
  margin: var(--vs-space-16) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.uc-gallery.is-masonry {
  column-count: 4;
  column-gap: 14px;
}

.uc-gallery.is-masonry .uc-card {
  margin-bottom: 14px;
}

.uc-gallery.is-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.uc-card {
  min-width: 0;
  break-inside: avoid;
}

.uc-card :deep(.vs-image-card) {
  border-radius: var(--vs-radius-lg);
  transition: box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.uc-card:hover :deep(.vs-image-card) {
  box-shadow: var(--vs-shadow-s2);
}

.uc-card :deep(.vs-image-card__img) {
  transition: transform 360ms var(--vs-ease-out);
}

.uc-card:hover :deep(.vs-image-card__img),
.uc-card:focus-within :deep(.vs-image-card__img) {
  transform: scale(1.025);
}

.uc-card__link {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  padding: var(--vs-space-12);
  text-decoration: none;
}

.uc-card__link::before {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 56%;
  background: linear-gradient(180deg, transparent 0%, rgba(8, 6, 18, 0.56) 100%);
  opacity: 0;
  transition: opacity var(--vs-duration-state) var(--vs-ease-out);
}

.uc-card__title {
  position: relative;
  max-width: 78%;
  overflow: hidden;
  color: #fff;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.55);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-state) var(--vs-ease-out);
}

.uc-card:hover .uc-card__link::before,
.uc-card:focus-within .uc-card__link::before {
  opacity: 1;
}

.uc-card:hover .uc-card__title,
.uc-card:focus-within .uc-card__title {
  opacity: 1;
  transform: none;
}

/* 触屏没有 hover：作品名常驻 */
@media (hover: none) {
  .uc-card__link::before,
  .uc-card__title {
    opacity: 1;
    transform: none;
  }
}

.uc-spaces {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--vs-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.uc-space {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  min-height: 76px;
  padding: var(--vs-space-16) var(--vs-space-20);
  border-radius: var(--vs-radius-xl);
  color: var(--vs-ink);
  text-decoration: none;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.uc-space:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
  background-color: var(--vs-chip-bg-hover);
  box-shadow: var(--vs-shadow-s2);
  transform: translateY(-1px);
}

.uc-space__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: var(--vs-radius-md);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
}

.uc-space__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.uc-space__name {
  overflow: hidden;
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.uc-space__meta {
  overflow: hidden;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.uc-space__arrow {
  flex: none;
  color: var(--vs-ink-muted);
  transition: transform var(--vs-duration-hover) var(--vs-ease-out);
}

.uc-space:hover .uc-space__arrow {
  color: var(--vs-accent);
  transform: translateX(2px);
}

/* ============ 响应式 ============ */
@media (max-width: 1199px) {
  .uc-hero {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .uc-side {
    grid-column: 1 / -1;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
  }

  .uc-gallery.is-masonry {
    column-count: 3;
  }

  .uc-gallery.is-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .uc-spaces {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .uc-frame {
    padding: 16px 12px clamp(56px, 10vh, 80px);
  }

  .uc-ribbon {
    height: 240px;
  }

  .uc-avatar {
    width: 96px;
    height: 96px;
  }

  .uc-avatar__initial {
    font-size: 36px;
  }

  .uc-name {
    font-size: var(--vs-text-hero-mobile);
    line-height: var(--vs-leading-hero-mobile);
  }

  .uc-side {
    flex-direction: column;
    align-items: stretch;
  }

  .uc-stats {
    justify-content: space-between;
  }

  .uc-stat {
    flex: 1;
    min-width: 0;
    padding: 0 var(--vs-space-12);
  }

  .uc-stat:first-child {
    padding-left: 0;
  }

  .uc-quick {
    flex-direction: column;
  }

  .uc-quick__card {
    width: 100%;
  }

  .uc-tab {
    height: 44px;
    line-height: 44px;
  }

  /* 标签总宽约 584px，窄屏必然横向滚动：右侧渐隐提示还有更多标签 */
  .uc-tabs {
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent);
    mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent);
  }

  .uc-tools {
    width: 100%;
  }

  .uc-search {
    width: 100%;
    height: var(--vs-touch-target);
  }

  .uc-filter,
  .uc-view {
    height: var(--vs-touch-target);
  }

  .uc-filter__select {
    line-height: calc(var(--vs-touch-target) - 2px);
  }

  .uc-view__btn {
    width: var(--vs-touch-target);
    height: var(--vs-touch-target);
  }

  .uc-gallery.is-masonry {
    column-count: 2;
    column-gap: var(--vs-space-12);
  }

  .uc-gallery.is-masonry .uc-card {
    margin-bottom: var(--vs-space-12);
  }

  .uc-gallery.is-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--vs-space-12);
  }

  .uc-spaces {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .uc-spin {
    animation: none;
  }

  .uc-card :deep(.vs-image-card),
  .uc-card :deep(.vs-image-card__img),
  .uc-card__link::before,
  .uc-card__title,
  .uc-quick__card,
  .uc-quick__arrow,
  .uc-space,
  .uc-space__arrow,
  .uc-avatar__edit {
    transition: none;
  }

  .uc-quick__card:hover,
  .uc-space:hover,
  .uc-avatar__edit:hover {
    transform: none;
  }
}
</style>
