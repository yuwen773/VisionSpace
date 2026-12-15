<template>
  <header class="app-header">
    <div class="app-header__bar vs-glass vs-glass-g1 vs-shadow-1">
      <!-- 品牌：首页入口 -->
      <router-link to="/" class="app-header__brand vs-focus-ring" aria-label="VisionSpace 首页">
        <img src="@/assets/logo.svg" alt="" class="app-header__logo" width="26" height="26" />
        <span class="app-header__wordmark">VisionSpace</span>
      </router-link>

      <!-- 主导航：只放真实可用的路由，顺序按 DESIGN.md（探索 / 空间 / SpaceMind） -->
      <nav class="app-header__nav" aria-label="主导航">
        <router-link
          to="/explore"
          class="nav-link vs-focus-ring"
          :class="{ 'is-active': isExploreActive }"
          :aria-current="isExploreActive ? 'page' : undefined"
        >
          探索
        </router-link>

        <a-dropdown
          :open="spaceMenuOpen"
          :trigger="['hover', 'click']"
          placement="bottom"
          :overlay-style="{ paddingTop: '6px' }"
          @open-change="spaceMenuOpen = $event"
        >
          <button
            type="button"
            class="nav-link nav-link--trigger vs-focus-ring"
            :class="{ 'is-active': isSpaceRoute }"
            :aria-current="isSpaceRoute ? 'page' : undefined"
            aria-haspopup="menu"
            :aria-expanded="spaceMenuOpen"
            @keydown.esc="closeSpaceMenu"
          >
            空间
            <ChevronDown :size="14" aria-hidden="true" />
          </button>
          <template #overlay>
            <a-menu :items="spaceMenuItems" class="vs-shell-menu" @click="onSpaceMenuClick" />
          </template>
        </a-dropdown>

        <router-link
          to="/agent"
          class="nav-link vs-focus-ring"
          :class="{ 'is-active': isAgentActive }"
          :aria-current="isAgentActive ? 'page' : undefined"
        >
          SpaceMind
        </router-link>
      </nav>

      <!-- 操作区 -->
      <div class="app-header__actions">
        <router-link
          to="/add_picture"
          class="icon-button vs-focus-ring app-header__create"
          aria-label="创建图片"
          title="创建图片"
        >
          <Plus :size="18" aria-hidden="true" />
        </router-link>

        <button
          type="button"
          class="icon-button vs-focus-ring"
          :aria-label="currentTheme === 'aurora' ? '切换到浅色主题' : '切换到极光主题'"
          :title="currentTheme === 'aurora' ? '切换到浅色主题' : '切换到极光主题'"
          @click="toggleTheme"
        >
          <Sun v-if="currentTheme === 'aurora'" :size="18" aria-hidden="true" />
          <Moon v-else :size="18" aria-hidden="true" />
        </button>

        <!-- 登录态 -->
        <a-dropdown
          v-if="isLoggedIn"
          placement="bottomRight"
          :trigger="['click']"
          :open="userMenuOpen"
          @open-change="userMenuOpen = $event"
        >
          <button
            type="button"
            class="user-trigger vs-focus-ring"
            aria-label="用户菜单"
            aria-haspopup="menu"
            :aria-expanded="userMenuOpen"
            @keydown.esc="closeUserMenu"
          >
            <a-avatar :src="loginUserStore.loginUser.userAvatar" :size="28" class="user-avatar">
              {{ avatarInitial }}
            </a-avatar>
          </button>
          <template #overlay>
            <div class="user-menu vs-glass vs-glass-g2 vs-shadow-2">
              <div class="user-menu__identity">
                <span class="user-menu__name">{{ loginUserStore.loginUser.userAccount }}</span>
                <span class="user-menu__role">{{ roleText }}</span>
              </div>
              <a-menu :items="userMenuItems" class="vs-shell-menu" @click="onUserMenuClick" />
            </div>
          </template>
        </a-dropdown>

        <!-- 匿名态 -->
        <template v-else>
          <router-link to="/user/login" class="text-button vs-focus-ring app-header__login"
            >登录</router-link
          >
          <router-link to="/user/register" class="primary-button vs-focus-ring app-header__register"
            >注册</router-link
          >
          <router-link
            to="/user/login"
            class="icon-button vs-focus-ring app-header__login-icon"
            aria-label="登录"
            title="登录"
          >
            <LogIn :size="18" aria-hidden="true" />
          </router-link>
        </template>

        <!-- 移动端：次级入口抽屉 -->
        <button
          ref="drawerTrigger"
          type="button"
          class="icon-button vs-focus-ring app-header__drawer-trigger"
          :aria-label="drawerOpen ? '关闭菜单' : '打开菜单'"
          :aria-expanded="drawerOpen"
          @click="drawerOpen = !drawerOpen"
        >
          <Menu v-if="!drawerOpen" :size="18" aria-hidden="true" />
          <X v-else :size="18" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- 移动端抽屉：放底部导航之外的真实入口 -->
    <a-drawer
      v-model:open="drawerOpen"
      placement="right"
      :width="300"
      root-class-name="vs-shell-drawer"
      :body-style="{ padding: '8px 12px 24px' }"
    >
      <template #title>
        <span class="drawer-title">导航</span>
      </template>

      <nav class="drawer-nav" aria-label="完整菜单">
        <p class="drawer-nav__label">浏览</p>
        <router-link
          v-for="item in drawerBrowseItems"
          :key="item.to"
          :to="item.to"
          class="drawer-nav__item vs-focus-ring"
          :class="{ 'is-active': item.active }"
          :aria-current="item.active ? 'page' : undefined"
          @click="closeDrawer"
        >
          <component :is="item.icon" :size="18" aria-hidden="true" />
          <span>{{ item.label }}</span>
        </router-link>

        <p class="drawer-nav__label">账户</p>
        <template v-if="isLoggedIn">
          <router-link to="/my_space" class="drawer-nav__item vs-focus-ring" @click="closeDrawer">
            <Folder :size="18" aria-hidden="true" />
            <span>我的空间</span>
          </router-link>
          <router-link
            to="/user/center"
            class="drawer-nav__item vs-focus-ring"
            @click="closeDrawer"
          >
            <User :size="18" aria-hidden="true" />
            <span>用户中心</span>
          </router-link>
          <router-link
            v-if="isAdmin"
            to="/admin"
            class="drawer-nav__item vs-focus-ring"
            @click="closeDrawer"
          >
            <Settings :size="18" aria-hidden="true" />
            <span>后台管理</span>
          </router-link>
          <router-link
            v-if="isModerator"
            to="/moderation"
            class="drawer-nav__item vs-focus-ring"
            @click="closeDrawer"
          >
            <ShieldCheck :size="18" aria-hidden="true" />
            <span>内容处置</span>
          </router-link>
          <button
            type="button"
            class="drawer-nav__item drawer-nav__item--danger vs-focus-ring"
            @click="onDrawerLogout"
          >
            <LogOut :size="18" aria-hidden="true" />
            <span>退出登录</span>
          </button>
        </template>
        <template v-else>
          <router-link to="/user/login" class="drawer-nav__item vs-focus-ring" @click="closeDrawer">
            <LogIn :size="18" aria-hidden="true" />
            <span>登录</span>
          </router-link>
          <router-link
            to="/user/register"
            class="drawer-nav__item vs-focus-ring"
            @click="closeDrawer"
          >
            <UserPlus :size="18" aria-hidden="true" />
            <span>注册</span>
          </router-link>
        </template>
      </nav>
    </a-drawer>
  </header>
</template>

<script lang="ts" setup>
import { computed, h, nextTick, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { MenuProps } from 'ant-design-vue'
import { message } from 'ant-design-vue'
import {
  ChevronDown,
  Compass,
  Folder,
  FolderPlus,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import { userLogoutUsingPost } from '@/api/userController.ts'
import { SPACE_TYPE_ENUM } from '@/constants/space.ts'
import { listMyTeamSpaceUsingPost } from '@/api/spaceUserController.ts'
import { useTheme } from '@/composables/useTheme'

const loginUserStore = useLoginUserStore()
const route = useRoute()
const router = useRouter()
const { currentTheme, toggleTheme } = useTheme()

const drawerOpen = ref(false)
const drawerTrigger = ref<HTMLButtonElement | null>(null)
const spaceMenuOpen = ref(false)
const userMenuOpen = ref(false)
const closeUserMenu = () => {
  userMenuOpen.value = false
}

/*
 * antd 的 Dropdown 默认不响应 Esc（只处理 hover/click），
 * 这里接管打开状态，让键盘用户能用 Esc 关闭并把焦点留在触发按钮上。
 */
const closeSpaceMenu = () => {
  spaceMenuOpen.value = false
}

/*
 * 抽屉关闭后把焦点还给触发按钮：antd 会把焦点留在抽屉容器上，
 * 键盘用户会失去导航上下文（DESIGN.md：移动菜单要有键盘路径与焦点归还）。
 */
watch(drawerOpen, (open) => {
  if (!open) {
    void nextTick(() => drawerTrigger.value?.focus())
  }
})

/** 主导航与 DESIGN.md 一致：品牌是首页入口，中间只放探索 / 空间 / SpaceMind。 */
const isExploreActive = computed(() => route.path.startsWith('/explore'))
const isAgentActive = computed(() => route.path.startsWith('/agent'))

const isSpaceRoute = computed(() => {
  const path = route.path
  return (
    path === '/my_space' ||
    path === '/add_space' ||
    path === '/space' ||
    path.startsWith('/space/') ||
    path.startsWith('/space_analyze') ||
    path.startsWith('/spaceUserManage')
  )
})

const isLoggedIn = computed(() => Boolean(loginUserStore.loginUser.id))

/** 没有头像资源时用账号首字母，避免只留一个空色点 */
const avatarInitial = computed(() => {
  const account = loginUserStore.loginUser.userAccount ?? ''
  return account.slice(0, 1).toUpperCase() || 'U'
})
const isAdmin = computed(() => loginUserStore.loginUser.userRole === 'admin')
// 处置角色独立于平台管理员：管理身份本身不构成对私人内容的处置权
const isModerator = computed(() => loginUserStore.loginUser.userRole === 'moderator')

const roleText = computed(() => {
  const roleMap: Record<string, string> = {
    admin: '管理员',
    moderator: '内容处置员',
    user: '用户',
  }
  return roleMap[loginUserStore.loginUser.userRole ?? ''] ?? '用户'
})

/* ========== 团队空间列表（沿用既有接口与权限） ========== */
const teamSpaceList = ref<API.SpaceUserVO[]>([])

const fetchTeamSpaceList = async () => {
  try {
    const res = await listMyTeamSpaceUsingPost()
    teamSpaceList.value = res.data.data ?? []
  } catch (error) {
    console.error('获取团队空间列表失败', error)
  }
}

watchEffect(() => {
  if (isLoggedIn.value) {
    void fetchTeamSpaceList()
  } else {
    teamSpaceList.value = []
  }
})

const spaceMenuItems = computed<MenuProps['items']>(() => {
  const items: NonNullable<MenuProps['items']> = [
    {
      key: '/my_space',
      label: '我的空间',
      icon: () => h(Folder, { size: 16 }),
    },
  ]

  if (teamSpaceList.value.length > 0) {
    items.push({
      type: 'group',
      label: '团队空间',
      children: teamSpaceList.value.map((item) => ({
        key: `/space/${item.spaceId}`,
        label: item.space?.spaceName || '未命名空间',
        icon: () => h(Users, { size: 16 }),
      })),
    })
  }

  items.push(
    { type: 'divider' },
    { key: '/add_space', label: '创建空间', icon: () => h(FolderPlus, { size: 16 }) },
    {
      key: `/add_space?type=${SPACE_TYPE_ENUM.TEAM}`,
      label: '创建团队空间',
      icon: () => h(UserPlus, { size: 16 }),
    },
  )
  return items
})

const go = (key: string) => {
  const [path, queryString] = key.split('?')
  const query = queryString ? Object.fromEntries(new URLSearchParams(queryString).entries()) : {}
  void router.push({ path, query })
}

const onSpaceMenuClick = ({ key }: { key: string }) => go(key)

const userMenuItems = computed<MenuProps['items']>(() => {
  const items: MenuProps['items'] = [
    { key: '/my_space', label: '我的空间', icon: () => h(Folder, { size: 16 }) },
    { key: '/user/center', label: '用户中心', icon: () => h(User, { size: 16 }) },
  ]
  if (isAdmin.value) {
    items.push({ key: '/admin', label: '后台管理', icon: () => h(Settings, { size: 16 }) })
  }
  if (isModerator.value) {
    items.push({ key: '/moderation', label: '内容处置', icon: () => h(ShieldCheck, { size: 16 }) })
  }
  items.push({ type: 'divider' })
  items.push({
    key: 'logout',
    label: '退出登录',
    danger: true,
    icon: () => h(LogOut, { size: 16 }),
  })
  return items
})

const onUserMenuClick = ({ key }: { key: string }) => {
  if (key === 'logout') {
    void doLogout()
    return
  }
  go(key)
}

const doLogout = async () => {
  const res = await userLogoutUsingPost()
  if (res.data.code === 0) {
    loginUserStore.setUserLogin({ userName: '未登录' })
    message.success('已退出登录')
    await router.push('/user/login')
  } else {
    message.error(res.data.message)
  }
}

const onDrawerLogout = async () => {
  drawerOpen.value = false
  await doLogout()
}

const closeDrawer = () => {
  drawerOpen.value = false
}

/* ========== 抽屉里的完整入口 ========== */
interface DrawerItem {
  to: string
  label: string
  icon: unknown
  active: boolean
}

const drawerBrowseItems = computed<DrawerItem[]>(() => {
  const items: DrawerItem[] = [
    {
      to: '/explore',
      label: '探索',
      icon: Compass,
      active: route.path.startsWith('/explore'),
    },
    {
      to: '/agent',
      label: 'SpaceMind',
      icon: Sparkles,
      active: route.path.startsWith('/agent'),
    },
  ]

  for (const teamSpace of teamSpaceList.value) {
    items.push({
      to: `/space/${teamSpace.spaceId}`,
      label: teamSpace.space?.spaceName || '未命名空间',
      icon: Folder,
      active: route.path === `/space/${teamSpace.spaceId}`,
    })
  }

  items.push(
    {
      to: '/add_picture',
      label: '创建图片',
      icon: Plus,
      active: route.path.startsWith('/add_picture'),
    },
    {
      to: '/add_space',
      label: '创建空间',
      icon: UserPlus,
      active: route.path === '/add_space',
    },
  )

  return items
})
</script>

<style lang="less" scoped>
/* ========== 外壳：吸顶容器只负责定位，视觉全部在 bar 上 ========== */
.app-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  padding: var(--shell-header-gap) var(--shell-header-inset) 0;
  pointer-events: none;
}

/* ========== 导航条：悬浮 G1 轻玻璃胶囊（60px 高，对齐 components/01-core） ========== */
.app-header__bar {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  height: var(--shell-header-bar-height, var(--vs-header-height));
  max-width: 1392px;
  margin: 0 auto;
  padding: 0 14px 0 20px;
  border-radius: var(--vs-radius-pill);
}

/* ========== 品牌 ========== */
.app-header__brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink);
  text-decoration: none;
}

.app-header__logo {
  display: block;
  width: 28px;
  height: 28px;
  border-radius: var(--vs-radius-sm);
}

.app-header__wordmark {
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.015em;
}

/* ========== 主导航 ========== */
.app-header__nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 auto;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 0 var(--vs-space-16);
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    background-color var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
    color: var(--vs-ink);
  }

  &:active {
    color: var(--vs-accent-pressed);
  }

  &.is-active {
    background: var(--vs-chip-selected-bg);
    color: var(--vs-chip-selected-ink);
    font-weight: var(--vs-weight-semibold);
    box-shadow: var(--vs-chip-selected-shadow);
  }
}

.nav-link--trigger {
  font: inherit;
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
}

/* ========== 操作区 ========== */
.app-header__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
    color: var(--vs-ink);
  }
}

.text-button {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 var(--vs-space-16);
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  transition: background-color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
  }
}

.primary-button {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 18px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-cta-bg);
  box-shadow: var(--vs-cta-shadow);
  color: var(--vs-ink-on-accent);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);

  &:hover {
    background: var(--vs-cta-bg-hover);
    color: var(--vs-ink-on-accent);
    transform: translateY(-0.5px);
  }

  &:active {
    background: var(--vs-accent-pressed);
    transform: translateY(0.5px);
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover,
    &:active {
      transform: none;
    }
  }
}

.user-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  cursor: pointer;
  transition: background-color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
  }
}

.user-avatar {
  display: block;
}

.user-menu {
  min-width: 208px;
  padding: var(--vs-space-8);
  border-radius: var(--vs-radius-lg);
}

.user-menu :deep(.ant-dropdown-menu),
.user-menu :deep(.ant-menu) {
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}

.user-menu__identity {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--vs-space-8) var(--vs-space-12) var(--vs-space-8);
  border-bottom: 1px solid var(--vs-rule);
  margin-bottom: var(--vs-space-4);
}

.user-menu__name {
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-menu__role {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
}

/* ========== 移动端 ========== */
.app-header__login-icon,
.app-header__drawer-trigger {
  display: none;
}

@media (max-width: 767px) {
  .app-header__bar {
    padding: 0 16px 0 16px;
    gap: var(--vs-space-8);
  }

  .app-header__wordmark {
    font-size: var(--vs-text-control);
  }

  .app-header__nav,
  .app-header__create,
  .app-header__login,
  .app-header__register {
    display: none;
  }

  .icon-button,
  .user-trigger {
    width: 44px;
    height: 44px;
  }

  .app-header__drawer-trigger,
  .app-header__login-icon {
    display: inline-flex;
  }
}

/* ========== 抽屉内容 ========== */
.drawer-title {
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-semibold);
}

.drawer-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.drawer-nav__label {
  margin: var(--vs-space-16) var(--vs-space-12) var(--vs-space-4);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);

  &:first-child {
    margin-top: var(--vs-space-4);
  }
}

.drawer-nav__item {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-12);
  border: 0;
  border-radius: var(--vs-radius-sm);
  background: transparent;
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  &:hover {
    background: var(--vs-raised);
  }

  &.is-active {
    background: var(--vs-accent-soft);
    color: var(--vs-accent);
  }
}

.drawer-nav__item--danger {
  color: var(--vs-danger);
}
</style>
