<template>
  <div id="spaceDetailPage" class="space-page" :class="{ 'is-light': isLight }">
    <!-- 顶部静态液态光学光带：向上延伸至悬浮顶栏之下，柔和折射过页头与搜索条 -->
    <div class="space-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="space-frame">
      <!-- 团队空间：返回 + 封面 / 团队身份 / 成员头像 + 分区标签 -->
      <template v-if="isTeam">
        <div class="space-team-back-row">
          <button
            type="button"
            class="space-back vs-glass vs-glass-g1 vs-shadow-1 vs-focus-ring"
            aria-label="返回上一页"
            title="返回"
            @click="goBack"
          >
            <ArrowLeft :size="16" aria-hidden="true" />
          </button>
        </div>

        <TeamHeader
          :space="space"
          :cover-src="coverSrc"
          :member-count="memberCount"
          :members="teamMembers"
          :teams="myTeams"
          :can-upload="canUploadPicture"
          :picture-total="displayTotal"
          @switch-team="switchTeam"
          @open-members="selectTab('members')"
          @upload="goToUpload"
        />

        <nav class="team-tabs" role="tablist" aria-label="团队空间分区">
          <button
            v-for="tab in teamTabs"
            :id="`team-tab-${tab.key}`"
            :key="tab.key"
            type="button"
            role="tab"
            class="team-tab vs-focus-ring"
            :aria-selected="activeTab === tab.key"
            :aria-controls="`team-panel-${tab.key}`"
            :tabindex="activeTab === tab.key ? 0 : -1"
            @click="selectTab(tab.key)"
            @keydown="onTabKeydown($event, tab.key)"
          >
            <span>{{ tab.label }}</span>
            <span v-if="tab.count !== null" class="team-tab__count">{{ tab.count }}</span>
          </button>
        </nav>
      </template>

      <!-- 私有空间页头：真实空间名 + 容量；标题只出现一次（全局导航已表达“空间”） -->
      <header v-else class="space-head">
        <div class="space-head__main">
          <div class="space-head__title-row">
            <button
              type="button"
              class="space-back vs-glass vs-glass-g1 vs-shadow-1 vs-focus-ring"
              aria-label="返回上一页"
              title="返回"
              @click="goBack"
            >
              <ArrowLeft :size="16" aria-hidden="true" />
            </button>
            <h1 class="space-title">{{ space.spaceName || '空间' }}</h1>
            <span class="space-type">{{ typeLabel }}</span>
          </div>
        </div>

        <div class="space-head__stats">
          <span class="space-stat">
            <Images :size="16" aria-hidden="true" />
            <b>{{ displayTotal }}</b>
            <span>张图片</span>
          </span>
          <span class="space-stat__sep" aria-hidden="true"></span>
          <span class="space-stat">
            <HardDrive :size="16" aria-hidden="true" />
            <span
              >{{ formatSize(space.totalSize || 0) }} / {{ formatSize(space.maxSize || 0) }}</span
            >
          </span>
        </div>
      </header>

      <!-- 作品分区：私有空间始终显示，团队空间只在「全部作品」标签下显示 -->
      <div
        v-show="!isTeam || activeTab === 'pictures'"
        :id="isTeam ? 'team-panel-pictures' : undefined"
        :class="isTeam ? 'space-panel' : undefined"
        :role="isTeam ? 'tabpanel' : undefined"
        :aria-labelledby="isTeam ? 'team-tab-pictures' : undefined"
      >
        <!-- 检索与视图 -->
        <section class="space-toolbar" aria-label="检索与视图">
          <form
            class="space-search vs-glass vs-glass-g1 vs-shadow-2"
            role="search"
            @submit.prevent="doSearch"
          >
            <Search class="space-search__icon" :size="18" aria-hidden="true" />
            <label class="vs-visually-hidden" for="space-search-input">搜索空间内作品名称</label>
            <input
              id="space-search-input"
              v-model="searchText"
              type="search"
              class="space-search__input"
              placeholder="搜索空间内的作品…"
              maxlength="60"
              autocomplete="off"
            />
            <button
              v-if="searchText"
              type="button"
              class="space-search__clear vs-focus-ring"
              aria-label="清空搜索"
              @click="clearSearchInput"
            >
              <X :size="14" aria-hidden="true" />
            </button>
            <!-- 真实能力：按颜色搜图。原生取色控件可键盘操作，不自造不可聚焦的色块 -->
            <input
              v-model="pickerColor"
              type="color"
              class="space-color vs-focus-ring"
              aria-label="按颜色找图"
              title="按颜色找图"
              @change="onColorChange(pickerColor)"
            />
          </form>

          <div class="space-toolbar__actions">
            <button
              v-if="canUploadPicture && !isTeam"
              type="button"
              class="space-btn vs-glass vs-glass-g1 vs-focus-ring"
              @click="goToUpload"
            >
              <Upload :size="16" aria-hidden="true" />
              <span>上传</span>
            </button>

            <label class="space-sort vs-glass vs-glass-g1">
              <span class="vs-visually-hidden">排序方式</span>
              <select v-model="sortKey" class="space-sort__select">
                <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
              <ChevronDown :size="14" class="space-sort__chevron" aria-hidden="true" />
            </label>

            <div class="space-view vs-glass vs-glass-g1" role="group" aria-label="视图切换">
              <button
                type="button"
                class="space-view__btn vs-focus-ring"
                :class="{ 'is-active': viewMode === 'grid' }"
                :aria-pressed="viewMode === 'grid'"
                title="网格视图"
                aria-label="网格视图"
                @click="setView('grid')"
              >
                <LayoutGrid :size="16" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="space-view__btn vs-focus-ring"
                :class="{ 'is-active': viewMode === 'masonry' }"
                :aria-pressed="viewMode === 'masonry'"
                title="瀑布流视图"
                aria-label="瀑布流视图"
                @click="setView('masonry')"
              >
                <Rows3 :size="16" aria-hidden="true" />
              </button>
            </div>

            <span class="space-toolbar__sep" aria-hidden="true"></span>

            <button
              v-if="canManageSpaceUsers && !isTeam"
              type="button"
              class="space-icon-btn vs-glass vs-glass-g1 vs-focus-ring"
              title="成员管理"
              aria-label="成员管理"
              @click="goToUserManage"
            >
              <Users :size="17" aria-hidden="true" />
            </button>
            <button
              v-if="canManageSpaceUsers && !isTeam"
              type="button"
              class="space-icon-btn vs-glass vs-glass-g1 vs-focus-ring"
              title="空间分析"
              aria-label="空间分析"
              @click="goToAnalyze"
            >
              <ChartColumn :size="17" aria-hidden="true" />
            </button>
            <button
              v-if="canEditPicture"
              type="button"
              class="space-icon-btn vs-glass vs-glass-g1 vs-focus-ring"
              title="批量编辑"
              aria-label="批量编辑"
              @click="doBatchEdit"
            >
              <PencilLine :size="17" aria-hidden="true" />
            </button>
          </div>
        </section>

        <!-- 分类：来自真实的 tag_category 接口 -->
        <div
          v-if="categoryList.length > 1"
          class="space-chips"
          role="group"
          aria-label="按分类筛选"
        >
          <VsFilterChip
            v-for="cat in categoryList"
            :key="cat"
            :selected="selectedCategory === cat"
            @toggle="selectCategory(cat)"
          >
            {{ cat }}
          </VsFilterChip>
        </div>

        <!-- 生效中的筛选 -->
        <div v-if="hasActiveFilters" class="space-filters">
          <span class="space-filters__label">筛选</span>
          <span v-if="activeName" class="space-filter-chip">名称含「{{ activeName }}」</span>
          <span v-if="selectedCategory !== '全部'" class="space-filter-chip">
            {{ selectedCategory }}
          </span>
          <span v-if="activeColor" class="space-filter-chip">
            <i
              class="space-filter-chip__swatch"
              :style="{ background: activeColor }"
              aria-hidden="true"
            ></i>
            {{ activeColor }}
          </span>
          <button type="button" class="space-filters__clear vs-focus-ring" @click="clearFilters">
            <X :size="13" aria-hidden="true" />
            <span>清除筛选</span>
          </button>
          <span class="space-filters__count" aria-live="polite">{{ total }} 件</span>
        </div>

        <!-- 作品 -->
        <section class="space-gallery" aria-labelledby="space-gallery-title" :aria-busy="loading">
          <h2 id="space-gallery-title" class="vs-visually-hidden">作品</h2>

          <div v-if="loading" class="space-skeleton" aria-hidden="true">
            <span v-for="n in 8" :key="n" class="space-skeleton__tile"></span>
          </div>

          <div
            v-else-if="dataList.length"
            class="space-list"
            :class="viewMode === 'grid' ? 'is-grid' : 'is-masonry'"
          >
            <article v-for="picture in dataList" :key="picture.id" class="space-card">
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
                    class="space-card__link vs-focus-ring"
                    :aria-label="`打开作品 ${picture.name || '未命名'}`"
                  >
                    <span class="space-card__title">{{ picture.name || '未命名作品' }}</span>
                  </router-link>
                </template>
                <template #actions>
                  <button
                    type="button"
                    class="space-card__op vs-focus-ring"
                    title="分享"
                    aria-label="分享作品"
                    @click.stop="doShare(picture)"
                  >
                    <Share2 :size="15" aria-hidden="true" />
                  </button>
                  <button
                    v-if="canEditPicture"
                    type="button"
                    class="space-card__op vs-focus-ring"
                    title="编辑"
                    aria-label="编辑作品"
                    @click.stop="doEdit(picture)"
                  >
                    <PencilLine :size="15" aria-hidden="true" />
                  </button>
                  <button
                    v-if="canDeletePicture"
                    type="button"
                    class="space-card__op space-card__op--danger vs-focus-ring"
                    title="删除"
                    aria-label="删除作品"
                    @click.stop="doDelete(picture)"
                  >
                    <Trash2 :size="15" aria-hidden="true" />
                  </button>
                </template>
              </VsImageCard>
            </article>
          </div>

          <VsEmptyState
            v-else
            :title="hasActiveFilters ? '没有匹配的作品' : '这个空间还没有作品'"
            :description="
              hasActiveFilters
                ? '换一个关键词或分类，也可以清除筛选重新浏览。'
                : canUploadPicture
                  ? '上传第一张图片，它会出现在这里。'
                  : '空间所有者上传作品后会显示在这里。'
            "
          >
            <template #icon>
              <ImageOff :size="28" aria-hidden="true" />
            </template>
            <template #actions>
              <button
                v-if="hasActiveFilters"
                type="button"
                class="space-btn vs-glass vs-glass-g1 vs-focus-ring"
                @click="clearFilters"
              >
                清除筛选
              </button>
              <button
                v-if="canUploadPicture && !isTeam && !hasActiveFilters"
                type="button"
                class="space-btn space-btn--accent vs-focus-ring"
                @click="goToUpload"
              >
                <Upload :size="16" aria-hidden="true" />
                <span>上传图片</span>
              </button>
            </template>
          </VsEmptyState>
        </section>

        <!-- 分页：颜色检索返回整份结果，不参与分页 -->
        <nav v-if="!activeColor && total > pageSize" class="space-pager" aria-label="分页">
          <button
            type="button"
            class="space-page-arrow vs-focus-ring"
            :disabled="currentPage <= 1"
            aria-label="上一页"
            @click="prevPage"
          >
            <ChevronLeft :size="16" aria-hidden="true" />
          </button>

          <button
            v-for="page in getVisiblePages()"
            :key="page"
            type="button"
            class="space-page-number vs-focus-ring"
            :class="{ 'is-active': page === currentPage, 'is-ellipsis': page === '...' }"
            :disabled="page === '...'"
            :aria-current="page === currentPage ? 'page' : undefined"
            @click="page !== '...' && goToPage(page)"
          >
            {{ page === '...' ? '…' : String(page).padStart(2, '0') }}
          </button>

          <button
            type="button"
            class="space-page-arrow vs-focus-ring"
            :disabled="currentPage >= getTotalPages()"
            aria-label="下一页"
            @click="nextPage"
          >
            <ChevronRight :size="16" aria-hidden="true" />
          </button>
        </nav>
      </div>

      <!-- 团队空间：成员与设置 -->
      <div
        v-if="isTeam"
        v-show="activeTab === 'members'"
        id="team-panel-members"
        class="space-team-panel"
        role="tabpanel"
        aria-labelledby="team-tab-members"
      >
        <TeamMembersPanel
          :members="teamMembers"
          :owner-user-id="space.userId"
          :current-user-id="loginUserStore.loginUser.id"
          :can-manage="canManageSpaceUsers"
          :loading="membersLoading"
          :error="membersError"
          :busy="memberBusy"
          @update-role="changeMemberRole"
          @remove="removeMember"
          @retry="fetchTeamMembers"
        />
      </div>

      <div
        v-if="isTeam"
        v-show="activeTab === 'settings'"
        id="team-panel-settings"
        class="space-team-panel"
        role="tabpanel"
        aria-labelledby="team-tab-settings"
      >
        <TeamSettingsPanel
          :space="space"
          :member-count="memberCount"
          :picture-total="displayTotal"
          :can-manage="isSpaceOwner"
          :can-analyze="canManageSpaceUsers"
          @renamed="onTeamRenamed"
          @open-analyze="goToAnalyze"
        />
      </div>
    </div>

    <!-- 批量编辑弹窗 -->
    <BatchEditPicture
      ref="batchEditPictureModalRef"
      :spaceId="id"
      :pictureList="dataList"
      :onSuccess="onBatchEditPictureSuccess"
    />

    <!-- 分享弹窗 -->
    <ShareModal ref="shareModalRef" :link="shareLink" title="分享图片" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  ArrowLeft,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HardDrive,
  ImageOff,
  Images,
  LayoutGrid,
  PencilLine,
  Rows3,
  Search,
  Share2,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-vue-next'
import {
  deletePictureUsingPost,
  listPictureTagCategoryUsingGet,
  listPictureVoByPageUsingPost,
  searchPictureByColorUsingPost,
} from '@/api/pictureController.ts'
import { getSpaceVoByIdUsingGet } from '@/api/spaceController.ts'
import {
  deleteSpaceUserUsingPost,
  editSpaceUserUsingPost,
  listMyTeamSpaceUsingPost,
  listSpaceUserUsingPost,
} from '@/api/spaceUserController.ts'
import { formatSize, toApiLongId } from '@/utils'
import { pictureImageSrc } from '@/utils/pictureCard'
import { SPACE_PERMISSION_ENUM, SPACE_TYPE_ENUM, SPACE_TYPE_MAP } from '@/constants/space.ts'
import { useLoginUserStore } from '@/stores/userLogin'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'
import BatchEditPicture from '@/components/BatchEditPicture.vue'
import ShareModal from '@/components/ShareModal.vue'
import TeamHeader from '@/components/space/TeamHeader.vue'
import TeamMembersPanel from '@/components/space/TeamMembersPanel.vue'
import TeamSettingsPanel from '@/components/space/TeamSettingsPanel.vue'
import VsFilterChip from '@/components/ui/VsFilterChip.vue'
import VsImageCard from '@/components/ui/VsImageCard.vue'
import VsEmptyState from '@/components/ui/VsEmptyState.vue'

interface Props {
  id: number | string
}

const props = defineProps<Props>()
const spaceId = computed(() => toApiLongId(props.id))
const router = useRouter()
const loginUserStore = useLoginUserStore()
const { currentTheme } = useTheme()
const isLight = computed(() => currentTheme.value === 'pop')
const ribbonAsset = computed(() =>
  isLight.value ? DS3_OPTICAL_RIBBON.light : DS3_OPTICAL_RIBBON.dark,
)

/** 排序项全部对应后端 SortKeyResolver.PICTURE_KEYS 里允许的字段 */
const SORT_OPTIONS = [
  { value: 'newest', label: '最近上传', sortField: 'createTime', sortOrder: 'descend' },
  { value: 'oldest', label: '最早上传', sortField: 'createTime', sortOrder: 'ascend' },
  { value: 'name', label: '名称 A–Z', sortField: 'name', sortOrder: 'ascend' },
] as const

// Refs
const batchEditPictureModalRef = ref()
const shareModalRef = ref()
const shareLink = ref('')

// State
const space = ref<API.SpaceVO>({})
const dataList = ref<API.PictureVO[]>([])
const total = ref(0)
const loading = ref(false)
const searchText = ref('')
const activeName = ref('')
const activeColor = ref('')
const pickerColor = ref('#b9a6ff')
const viewMode = ref<'grid' | 'masonry'>('masonry')
const sortKey = ref<(typeof SORT_OPTIONS)[number]['value']>('newest')
const categoryList = ref<string[]>(['全部'])
const selectedCategory = ref('全部')

// Search params
const searchParams = ref({ current: 1, pageSize: 24 })

// Permission checks
const createPermissionChecker = (permission: string) => {
  return computed(() => (space.value.permissionList ?? []).includes(permission))
}

const canManageSpaceUsers = createPermissionChecker(SPACE_PERMISSION_ENUM.SPACE_USER_MANAGE)
const canUploadPicture = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_UPLOAD)
const canEditPicture = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_EDIT)
const canDeletePicture = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_DELETE)

// ===== 团队空间：页头、成员与设置 =====
type TeamTabKey = 'pictures' | 'members' | 'settings'

const activeTab = ref<TeamTabKey>('pictures')
const teamMembers = ref<API.SpaceUserVO[]>([])
const myTeams = ref<API.SpaceUserVO[]>([])
const membersLoading = ref(false)
const membersError = ref('')
const memberBusy = ref(false)
const coverSrc = ref('')

const isTeam = computed(() => space.value.spaceType === SPACE_TYPE_ENUM.TEAM)
/** 改名只对空间创建者开放（后端 checkSpaceAuth 的口径） */
const isSpaceOwner = computed(() => {
  const userId = loginUserStore.loginUser.id
  return userId !== undefined && String(userId) === String(space.value.userId ?? '')
})
/** 成员列表需要管理权限；拿不到就返回 null，页头不画头像组 */
const memberCount = computed(() => (canManageSpaceUsers.value ? teamMembers.value.length : null))

const teamTabs = computed<{ key: TeamTabKey; label: string; count: number | null }[]>(() => {
  const tabs: { key: TeamTabKey; label: string; count: number | null }[] = [
    { key: 'pictures', label: '全部作品', count: displayTotal.value },
  ]
  if (canManageSpaceUsers.value) {
    tabs.push({ key: 'members', label: '成员', count: teamMembers.value.length })
  }
  tabs.push({ key: 'settings', label: '设置', count: null })
  return tabs
})

const applyHashTab = () => {
  const hash = window.location.hash.replace('#', '')
  const keys: TeamTabKey[] = ['pictures', 'members', 'settings']
  const next: TeamTabKey = keys.includes(hash as TeamTabKey) ? (hash as TeamTabKey) : 'pictures'
  activeTab.value = next === 'members' && !canManageSpaceUsers.value ? 'pictures' : next
}

const selectTab = (key: TeamTabKey) => {
  if (key === 'members' && !canManageSpaceUsers.value) return
  activeTab.value = key
  if (!isTeam.value) return
  const hash = key === 'pictures' ? '' : `#${key}`
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}${hash}`,
  )
  if (key === 'members' && !teamMembers.value.length && !membersLoading.value) {
    void fetchTeamMembers()
  }
}

const onTabKeydown = (event: KeyboardEvent, key: TeamTabKey) => {
  const keys = teamTabs.value.map((tab) => tab.key)
  const index = keys.indexOf(key)
  let next = -1
  if (event.key === 'ArrowRight') next = (index + 1) % keys.length
  else if (event.key === 'ArrowLeft') next = (index - 1 + keys.length) % keys.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = keys.length - 1
  if (next < 0) return
  event.preventDefault()
  const target = keys[next]
  selectTab(target)
  void nextTick(() => document.getElementById(`team-tab-${target}`)?.focus())
}

const fetchTeamMembers = async () => {
  if (!isTeam.value || !canManageSpaceUsers.value) {
    teamMembers.value = []
    return
  }
  membersLoading.value = true
  membersError.value = ''
  try {
    const res = await listSpaceUserUsingPost({ spaceId: spaceId.value })
    if (res.data.code === 0) {
      teamMembers.value = res.data.data ?? []
    } else {
      membersError.value = res.data.message || '获取成员失败'
    }
  } catch {
    membersError.value = '获取成员失败，请检查网络后重试'
  } finally {
    membersLoading.value = false
  }
}

const fetchMyTeams = async () => {
  if (!isTeam.value) {
    myTeams.value = []
    return
  }
  try {
    const res = await listMyTeamSpaceUsingPost()
    if (res.data.code === 0 && res.data.data) {
      myTeams.value = res.data.data.filter((item) => item.space?.spaceType === SPACE_TYPE_ENUM.TEAM)
    }
  } catch {
    // 团队切换是可选入口：拿不到成员关系就只显示当前空间
  }
}

const changeMemberRole = async (member: API.SpaceUserVO, role: string) => {
  if (member.id === undefined || memberBusy.value) return
  memberBusy.value = true
  try {
    const res = await editSpaceUserUsingPost({ id: member.id, spaceRole: role })
    if (res.data.code === 0 && res.data.data) {
      message.success('角色已更新')
    } else {
      message.error(res.data.message || '角色更新失败')
    }
  } catch {
    message.error('角色更新失败')
  } finally {
    memberBusy.value = false
    await fetchTeamMembers()
  }
}

const removeMember = async (member: API.SpaceUserVO) => {
  if (member.id === undefined || memberBusy.value) return
  memberBusy.value = true
  try {
    const res = await deleteSpaceUserUsingPost({ id: member.id })
    if (res.data.code === 0 && res.data.data) {
      message.success('已移除成员')
    } else {
      message.error(res.data.message || '移除成员失败')
    }
  } catch {
    message.error('移除成员失败')
  } finally {
    memberBusy.value = false
    await fetchTeamMembers()
  }
}

const switchTeam = (id: string) => {
  if (id === String(props.id)) return
  void router.push(`/space/${id}`)
}

const onTeamRenamed = (name: string) => {
  space.value = { ...space.value, spaceName: name }
  myTeams.value = myTeams.value.map((item) =>
    String(item.space?.id) === String(space.value.id)
      ? { ...item, space: { ...item.space, spaceName: name } }
      : item,
  )
}

// Derived
const typeLabel = computed(() =>
  space.value.spaceType !== undefined ? SPACE_TYPE_MAP[space.value.spaceType] : '空间',
)
/** 页头统计用空间自身的作品总数；接口没给时退回当前结果集 */
const displayTotal = computed(() => Number(space.value.totalCount ?? total.value))
const hasActiveFilters = computed(
  () => !!activeName.value || !!activeColor.value || selectedCategory.value !== '全部',
)
const currentSort = computed(
  () => SORT_OPTIONS.find((option) => option.value === sortKey.value) ?? SORT_OPTIONS[0],
)

const cardAspect = (picture: API.PictureVO) =>
  picture.picWidth && picture.picHeight ? `${picture.picWidth} / ${picture.picHeight}` : '4 / 3'

// Fetch space detail
const fetchDetailSpace = async () => {
  const id = spaceId.value
  if (id === undefined) return
  try {
    const res = await getSpaceVoByIdUsingGet({ id })
    if (res.data.code === 0) {
      if (res.data.data) space.value = res.data.data
    } else {
      message.error('获取空间详情失败')
    }
  } catch (error: any) {
    message.error(error.message)
  }
}

// Fetch pictures
const fetchData = async () => {
  const id = spaceId.value
  if (id === undefined) return
  loading.value = true
  const sort = currentSort.value
  const params: API.PictureQueryRequest = {
    spaceId: id,
    current: searchParams.value.current,
    pageSize: searchParams.value.pageSize,
    name: activeName.value || undefined,
    category: selectedCategory.value === '全部' ? undefined : selectedCategory.value,
    sortField: sort.sortField,
    sortOrder: sort.sortOrder,
  }
  try {
    const res = await listPictureVoByPageUsingPost(params)
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data.records ?? []
      total.value = Number(res.data.data.total ?? 0)
      // 团队封录用最新一张、无筛选时的首页作品，避免翻页或筛选时封面乱跳
      if (
        isTeam.value &&
        !hasActiveFilters.value &&
        searchParams.value.current === 1 &&
        sortKey.value === 'newest'
      ) {
        const first = res.data.data.records?.[0]
        coverSrc.value = first ? pictureImageSrc(first) : ''
      }
    } else {
      message.error('获取数据失败')
    }
  } catch (error: any) {
    message.error(error.message)
  } finally {
    loading.value = false
  }
}

// Navigation
const goBack = () => router.back()
const goToUpload = () => router.push(`/add_picture?spaceId=${props.id}`)
const goToUserManage = () => router.push(`/spaceUserManage/${props.id}`)
const goToAnalyze = () => router.push(`/space_analyze?spaceId=${props.id}`)

// Search
const doSearch = () => {
  activeColor.value = ''
  activeName.value = searchText.value.trim()
  searchParams.value.current = 1
  fetchData()
}

const clearSearchInput = () => {
  searchText.value = ''
  if (activeName.value) {
    activeName.value = ''
    searchParams.value.current = 1
    fetchData()
  }
}

// Category
const selectCategory = (cat: string) => {
  const next = selectedCategory.value === cat ? '全部' : cat
  if (next === selectedCategory.value) return
  selectedCategory.value = next
  activeColor.value = ''
  searchParams.value.current = 1
  fetchData()
}

// Color search
let colorTimer: number | null = null

const onColorChange = (color: string) => {
  if (!color || color === activeColor.value) return
  if (colorTimer) window.clearTimeout(colorTimer)
  // 取色器拖动时会连续触发，等手停下来再发请求
  colorTimer = window.setTimeout(() => {
    colorTimer = null
    void runColorSearch(color)
  }, 260)
}

const runColorSearch = async (color: string) => {
  searchText.value = ''
  activeName.value = ''
  selectedCategory.value = '全部'
  activeColor.value = color
  loading.value = true
  try {
    const res = await searchPictureByColorUsingPost({ picColor: color, spaceId: spaceId.value })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data
      total.value = res.data.data.length
    } else {
      message.error('按颜色搜图出错')
    }
  } catch {
    message.error('按颜色搜图出错')
  } finally {
    loading.value = false
  }
}

// Clear filters
const clearFilters = () => {
  searchText.value = ''
  activeName.value = ''
  activeColor.value = ''
  selectedCategory.value = '全部'
  pickerColor.value = '#b9a6ff'
  searchParams.value.current = 1
  fetchData()
}

// View switch
const setView = (mode: 'grid' | 'masonry') => {
  viewMode.value = mode
}

// Batch edit
const doBatchEdit = () => {
  batchEditPictureModalRef.value?.openModal()
}

const onBatchEditPictureSuccess = () => {
  fetchData()
}

// Picture actions
const doShare = (picture: any) => {
  shareLink.value = `${window.location.protocol}//${window.location.host}/picture/${picture.id}`
  shareModalRef.value?.openModal()
}

const doEdit = (picture: any) => {
  router.push({ path: '/add_picture', query: { id: picture.id, spaceId: picture.spaceId } })
}

const doDelete = async (picture: any) => {
  const confirmed = await new Promise((resolve) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除图片 "${picture.name}" 吗？`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  })
  if (!confirmed) return

  try {
    const res = await deletePictureUsingPost({ id: picture.id })
    if (res.data.code === 0) {
      message.success('图片已删除')
      fetchDetailSpace()
      fetchData()
    } else {
      message.error('删除失败')
    }
  } catch {
    message.error('删除失败')
  }
}

// Pagination
const pageSize = computed(() => searchParams.value.pageSize)
const currentPage = computed(() => searchParams.value.current)
const getTotalPages = () => Math.ceil(total.value / pageSize.value)

const getVisiblePages = () => {
  const totalPages = getTotalPages()
  const current = currentPage.value
  const pages: (number | '...')[] = []

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    if (current <= 3) {
      pages.push(1, 2, 3, 4, '...', totalPages)
    } else if (current >= totalPages - 2) {
      pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
    } else {
      pages.push(1, '...', current - 1, current, current + 1, '...', totalPages)
    }
  }
  return pages
}

const prevPage = () => {
  if (currentPage.value > 1) {
    searchParams.value.current = currentPage.value - 1
    fetchData()
  }
}

const nextPage = () => {
  if (currentPage.value < getTotalPages()) {
    searchParams.value.current = currentPage.value + 1
    fetchData()
  }
}

const goToPage = (page: number) => {
  searchParams.value.current = page
  fetchData()
}

// 排序变化立即生效；颜色检索是一份不分页的结果集，排序时退出颜色模式
watch(sortKey, () => {
  activeColor.value = ''
  searchParams.value.current = 1
  fetchData()
})

onMounted(async () => {
  await fetchDetailSpace()
  if (isTeam.value) {
    applyHashTab()
    void fetchMyTeams()
    void fetchTeamMembers()
  }
  void listPictureTagCategoryUsingGet()
    .then((res) => {
      if (res.data.code !== 0 || !res.data.data) return
      const cats = (res.data.data.categoryList || []).filter((cat) => cat !== '全部').slice(0, 8)
      categoryList.value = ['全部', ...cats]
    })
    .catch((error) => console.warn('获取分类失败', error))
  fetchData()
})

onUnmounted(() => {
  if (colorTimer) window.clearTimeout(colorTimer)
})

watch(
  () => props.id,
  async () => {
    searchText.value = ''
    activeName.value = ''
    activeColor.value = ''
    selectedCategory.value = '全部'
    searchParams.value.current = 1
    activeTab.value = 'pictures'
    teamMembers.value = []
    myTeams.value = []
    membersError.value = ''
    coverSrc.value = ''
    await fetchDetailSpace()
    if (isTeam.value) {
      applyHashTab()
      void fetchMyTeams()
      void fetchTeamMembers()
    }
    fetchData()
  },
)
</script>

<style scoped>
/* ========== 页面骨架 ========== */
.space-page {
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

.space-ribbon {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 0;
  height: 360px;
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

.space-ribbon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: right top;
}

.space-page:not(.is-light) .space-ribbon img {
  opacity: 0.54;
}

.space-frame {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: clamp(16px, 2.6vh, 26px) clamp(16px, 2.4vw, 32px) clamp(56px, 8vh, 88px);
}

/* ========== 团队空间：返回行、分区标签 ========== */
.space-team-back-row {
  display: flex;
  margin-bottom: var(--vs-space-12);
}

.team-tabs {
  display: flex;
  gap: var(--vs-space-4);
  margin-top: var(--vs-space-24);
  border-bottom: 1px solid color-mix(in oklab, var(--vs-rule) 65%, transparent);
  overflow-x: auto;
  scrollbar-width: none;
}

.team-tabs::-webkit-scrollbar {
  display: none;
}

.team-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  flex: none;
  height: 48px;
  padding: 0 var(--vs-space-16);
  border: 0;
  background: transparent;
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
  font-weight: var(--vs-weight-medium);
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.team-tab::after {
  content: '';
  position: absolute;
  right: var(--vs-space-16);
  bottom: -1px;
  left: var(--vs-space-16);
  height: 2.5px;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  transition: opacity var(--vs-duration-hover) var(--vs-ease-out);
}

.team-tab:hover {
  color: var(--vs-ink);
}

.team-tab[aria-selected='true'] {
  color: var(--vs-accent);
  font-weight: var(--vs-weight-semibold);
}

.team-tab[aria-selected='true']::after {
  background: var(--vs-cta-bg);
}

.team-tab__count {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-variant-numeric: tabular-nums;
}

.team-tab[aria-selected='true'] .team-tab__count {
  color: color-mix(in oklab, var(--vs-accent) 78%, var(--vs-ink-muted));
}

.space-panel {
  padding-top: var(--vs-space-24);
}

.space-team-panel {
  padding-top: var(--vs-space-24);
}

/* ========== 页头 ========== */
.space-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--vs-space-24);
  padding-bottom: var(--vs-space-20);
}

.space-head__main {
  min-width: 0;
}

.space-head__title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-12);
}

.space-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.space-back:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background: var(--vs-chip-bg-hover);
  color: var(--vs-accent);
}

.space-title {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.015em;
  overflow-wrap: anywhere;
}

.space-type {
  flex: none;
  padding: 4px 11px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
}

.space-head__stats {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex: none;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-variant-numeric: tabular-nums;
}

.space-stat {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  white-space: nowrap;
}

.space-stat b {
  color: var(--vs-ink);
  font-weight: var(--vs-weight-semibold);
}

.space-stat__sep {
  width: 1px;
  height: 16px;
  background: color-mix(in oklab, var(--vs-rule) 65%, transparent);
}

/* ========== 检索与视图 ========== */
.space-toolbar {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  flex-wrap: wrap;
}

.space-search {
  display: flex;
  flex: 1 1 420px;
  align-items: center;
  gap: var(--vs-space-12);
  min-width: 0;
  height: var(--vs-control-height-search);
  padding: 0 var(--vs-space-8) 0 var(--vs-space-20);
  border-radius: var(--vs-radius-pill);
  transition:
    border-color var(--vs-duration-state) var(--vs-ease-out),
    background-color var(--vs-duration-state) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.space-search:focus-within {
  border-color: color-mix(in oklab, var(--vs-accent) 55%, transparent);
  box-shadow:
    inset 0 1px 1px var(--vs-edge-highlight),
    var(--vs-shadow-s2),
    0 0 0 3px var(--vs-focus-halo);
}

.space-search__icon {
  flex: none;
  color: var(--vs-ink-muted);
}

.space-search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--vs-ink);
  font-family: inherit;
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
  outline: none;
}

.space-search__input::placeholder {
  color: var(--vs-ink-placeholder);
}

.space-search__input::-webkit-search-cancel-button {
  display: none;
}

.space-search__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.space-search__clear:hover {
  background: var(--vs-raised);
  color: var(--vs-ink);
}

/* 原生取色控件只保留一个圆形色块，作为搜索框内的真实能力入口 */
.space-color {
  flex: none;
  width: 34px;
  height: 34px;
  padding: 0;
  overflow: hidden;
  border: 2px solid var(--vs-edge-border);
  border-radius: 50%;
  background: transparent;
  box-shadow: var(--vs-shadow-s1);
  forced-color-adjust: none;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  transition: transform var(--vs-duration-hover) var(--vs-ease-out);
}

.space-color:hover {
  transform: scale(1.06);
}

.space-color::-webkit-color-swatch-wrapper {
  padding: 0;
}

.space-color::-webkit-color-swatch {
  border: 0;
  border-radius: 50%;
}

.space-color::-moz-color-swatch {
  border: 0;
  border-radius: 50%;
}

.space-toolbar__actions {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  flex-wrap: wrap;
}

.space-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  min-block-size: var(--vs-control-height-button);
  padding: 0 var(--vs-space-16);
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink);
  font-family: inherit;
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.space-btn:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background-color: var(--vs-chip-bg-hover);
  color: var(--vs-accent);
}

.space-btn:active {
  transform: translateY(1px);
}

.space-btn--accent {
  border: 1px solid transparent;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.space-btn--accent:hover {
  border-color: transparent;
  background: var(--vs-cta-bg-hover);
  color: var(--vs-ink-on-accent);
}

/* 原生 select：两种主题下都由令牌控制，不引入浅色下拉面板 */
.space-sort {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: var(--vs-control-height-button);
  border-radius: var(--vs-radius-pill);
}

.space-sort__select {
  display: block;
  height: 100%;
  margin: 0;
  padding: 0 34px 0 var(--vs-space-16);
  border: 0;
  border-radius: inherit;
  background: transparent;
  background-image: none;
  color: var(--vs-ink);
  font-family: inherit;
  font-size: var(--vs-text-control);
  line-height: calc(var(--vs-control-height-button) - 2px);
  font-weight: var(--vs-weight-medium);
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  cursor: pointer;
  outline: none;
}

.space-sort__select::picker-icon {
  display: none;
}

.space-sort__select:focus-visible {
  outline: 2px solid var(--vs-focus);
  outline-offset: 2px;
}

.space-sort__chevron {
  position: absolute;
  right: 12px;
  color: var(--vs-ink-muted);
  pointer-events: none;
}

.space-view {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--vs-control-height-button);
  padding: 3px;
  border-radius: var(--vs-radius-pill);
}

.space-view__btn {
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

.space-view__btn:hover {
  color: var(--vs-ink);
}

.space-view__btn.is-active {
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
}

.space-toolbar__sep {
  width: 1px;
  height: 18px;
  margin: 0 var(--vs-space-4);
  background: color-mix(in oklab, var(--vs-rule) 72%, transparent);
}

.space-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--vs-control-height-button);
  height: var(--vs-control-height-button);
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.space-icon-btn:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background-color: var(--vs-chip-bg-hover);
  color: var(--vs-accent);
}

/* ========== 分类与筛选 ========== */
.space-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  margin-top: var(--vs-space-16);
}

.space-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  margin-top: 14px;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.space-filters__label {
  font-weight: var(--vs-weight-medium);
}

.space-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
}

.space-filter-chip__swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  forced-color-adjust: none;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.16);
}

.space-filters__clear {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 0 var(--vs-space-8);
  border: 0;
  border-radius: var(--vs-radius-sm);
  background: transparent;
  color: var(--vs-ink-muted);
  font-family: inherit;
  font-size: inherit;
  cursor: pointer;
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.space-filters__clear:hover {
  color: var(--vs-ink);
}

.space-filters__count {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

/* ========== 作品 ========== */
.space-gallery {
  margin-top: var(--vs-space-20);
}

.space-list.is-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.space-list.is-masonry {
  column-count: 4;
  column-gap: 14px;
}

.space-list.is-masonry .space-card {
  display: block;
  margin-bottom: 14px;
  break-inside: avoid;
}

.space-card {
  min-width: 0;
}

.space-card :deep(.vs-image-card) {
  border-radius: var(--vs-radius-lg);
  transition: box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.space-card:hover :deep(.vs-image-card) {
  box-shadow: var(--vs-shadow-s2);
}

.space-card :deep(.vs-image-card__img) {
  transition: transform 360ms var(--vs-ease-out);
}

.space-card:hover :deep(.vs-image-card__img),
.space-card:focus-within :deep(.vs-image-card__img) {
  transform: scale(1.025);
}

.space-card__link {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  padding: var(--vs-space-12);
  text-decoration: none;
}

.space-card__link::before {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 56%;
  background: linear-gradient(180deg, transparent 0%, rgba(8, 6, 18, 0.56) 100%);
  opacity: 0;
  transition: opacity var(--vs-duration-state) var(--vs-ease-out);
}

.space-card__title {
  position: relative;
  max-width: 72%;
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

.space-card:hover .space-card__link::before,
.space-card:focus-within .space-card__link::before {
  opacity: 1;
}

.space-card:hover .space-card__title,
.space-card:focus-within .space-card__title {
  opacity: 1;
  transform: none;
}

/* 卡片悬停操作圆钮：与 ExplorePage / PictureDetailPage 保持一致的轻盈磨砂玻璃圆钮 */
.space-card__op {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 4px 14px -2px rgba(30, 26, 70, 0.18);
  color: #17182a;
  cursor: pointer;
  -webkit-backdrop-filter: blur(10px) saturate(140%);
  backdrop-filter: blur(10px) saturate(140%);
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.space-card__op:hover {
  background: #ffffff;
  color: var(--vs-accent);
  transform: translateY(-1px);
}

.space-page:not(.is-light) .space-card__op {
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(23, 27, 45, 0.76);
  box-shadow: 0 6px 16px -2px rgba(0, 0, 0, 0.42);
  color: #f5f5fc;
}

.space-page:not(.is-light) .space-card__op:hover {
  border-color: rgba(196, 181, 253, 0.42);
  background: rgba(36, 40, 64, 0.92);
  color: var(--vs-accent);
}

.space-card__op--danger:hover,
.space-page:not(.is-light) .space-card__op--danger:hover {
  border-color: transparent;
  background: var(--vs-danger);
  color: #ffffff;
}

/* 触屏没有 hover：标题与操作常驻，不能依赖悬停才出现 */
@media (hover: none) {
  .space-card__link::before,
  .space-card__title {
    opacity: 1;
    transform: none;
  }

  .space-card__op {
    width: 44px;
    height: 44px;
  }
}

/* 骨架 */
.space-skeleton {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.space-skeleton__tile {
  aspect-ratio: 4 / 5;
  border-radius: var(--vs-radius-lg);
  background: var(--vs-raised);
  animation: space-pulse 1.6s var(--vs-ease-out) infinite;
}

.space-skeleton__tile:nth-child(2n) {
  aspect-ratio: 3 / 4;
}

.space-skeleton__tile:nth-child(3n) {
  aspect-ratio: 1 / 1;
}

@keyframes space-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

/* ========== 分页 ========== */
.space-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  margin-top: var(--vs-space-32);
}

.space-page-arrow,
.space-page-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  padding: 0 var(--vs-space-8);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink-muted);
  font-family: inherit;
  font-size: var(--vs-text-caption);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.space-page-arrow:hover:not(:disabled),
.space-page-number:hover:not(:disabled) {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background: var(--vs-chip-bg-hover);
  color: var(--vs-ink);
}

.space-page-number.is-active {
  border-color: transparent;
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
  font-weight: var(--vs-weight-semibold);
}

.space-page-arrow:disabled,
.space-page-number:disabled {
  color: var(--vs-ink-disabled);
  cursor: not-allowed;
}

.space-page-number.is-ellipsis {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
}

/* ========== 响应式 ========== */
@media (max-width: 1023px) {
  .space-list.is-grid,
  .space-skeleton {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .space-list.is-masonry {
    column-count: 3;
  }
}

@media (max-width: 767px) {
  .space-frame {
    padding: 12px 12px clamp(56px, 10vh, 80px);
  }

  .space-ribbon {
    height: 240px;
  }

  .space-head {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--vs-space-12);
    padding-bottom: var(--vs-space-16);
  }

  .space-head__stats {
    gap: var(--vs-space-12);
    font-size: var(--vs-text-caption);
    line-height: var(--vs-leading-caption);
  }

  .space-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .space-search {
    flex: none;
    width: 100%;
    height: 52px;
    padding-left: var(--vs-space-16);
    padding-right: var(--vs-space-4);
  }

  .space-search__input {
    font-size: var(--vs-text-body);
  }

  .space-search__clear {
    width: 36px;
    height: 36px;
  }

  .space-color {
    width: 44px;
    height: 44px;
  }

  .space-back {
    width: 44px;
    height: 44px;
  }

  .space-toolbar__actions {
    width: 100%;
  }

  .space-list.is-grid,
  .space-skeleton {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--vs-space-12);
  }

  .space-list.is-masonry {
    column-count: 2;
    column-gap: var(--vs-space-12);
  }

  .space-list.is-masonry .space-card {
    margin-bottom: var(--vs-space-12);
  }

  .space-toolbar__sep {
    display: none;
  }

  .space-btn,
  .space-icon-btn {
    min-block-size: 44px;
  }

  .space-icon-btn {
    width: 44px;
  }

  .space-view {
    height: 44px;
  }

  .space-view__btn {
    width: 38px;
    height: 38px;
  }

  .space-sort {
    height: 44px;
  }

  .space-sort__select {
    line-height: calc(var(--vs-touch-target) - 2px);
  }

  .space-card__op {
    width: 44px;
    height: 44px;
  }

  .space-team-back-row {
    margin-bottom: var(--vs-space-8);
  }

  .team-tabs {
    margin-top: var(--vs-space-16);
    scroll-snap-type: x proximity;
  }

  .team-tab {
    height: var(--vs-touch-target);
    scroll-snap-align: start;
  }

  .space-panel {
    padding-top: var(--vs-space-16);
  }

  .space-team-panel {
    padding-top: var(--vs-space-20);
  }
}

@media (prefers-reduced-motion: reduce) {
  .space-skeleton__tile {
    animation: none;
  }

  .space-card :deep(.vs-image-card),
  .space-card :deep(.vs-image-card__img),
  .space-card__title,
  .space-card__link::before,
  .space-card__op {
    transition-duration: 1ms;
  }
}
</style>
