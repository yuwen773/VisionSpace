import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 独立页面（无布局）
    {
      path: '/user/login',
      name: 'login',
      component: () => import('@/pages/user/UserLoginPage.vue'),
      meta: { title: '登录' },
    },
    {
      path: '/user/register',
      name: 'register',
      component: () => import('@/pages/user/UserRegisterPage.vue'),
      meta: { title: '注册' },
    },
    // 用户端路由（BasicLayout 包裹）
    {
      path: '/',
      component: () => import('@/layout/BasicLayout.vue'),
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/pages/LandingPage.vue'),
          meta: { fullWidth: true, showFooter: false },
        },
        {
          path: 'explore',
          name: 'Explore',
          component: () => import('@/pages/ExplorePage.vue'),
          meta: { fullWidth: true, showFooter: true, title: '探索图库' },
        },
        {
          path: 'add_picture',
          name: 'AddPicture',
          component: () => import('@/pages/AddPicturePage.vue'),
          meta: { fullWidth: true, title: '添加图片' },
        },
        {
          path: 'picture/:id',
          name: 'PictureDetail',
          component: () => import('@/pages/PictureDetailPage.vue'),
          props: true,
          meta: { fullWidth: true, title: '图片详情' },
        },
        {
          path: 'add_space',
          name: 'AddSpace',
          component: () => import('@/pages/user/AddSpacePage.vue'),
          meta: { fullWidth: true, title: '创建空间' },
        },
        {
          path: 'my_space',
          name: 'MySpace',
          component: () => import('@/pages/MySpacePage.vue'),
          meta: { fullWidth: true, showFooter: true, title: '我的空间' },
        },
        {
          path: 'space/:id',
          name: 'SpaceDetail',
          component: () => import('@/pages/SpaceDetailPage.vue'),
          props: true,
          meta: { fullWidth: true, title: '空间详情' },
        },
        {
          path: 'space_analyze',
          name: 'SpaceAnalyze',
          component: () => import('@/pages/SpaceAnalyzePage.vue'),
          props: true,
          meta: { fullWidth: true, showFooter: true, title: '空间分析' },
        },
        {
          path: 'spaceUserManage/:spaceId',
          name: 'SpaceUserManage',
          component: () => import('@/pages/admin/SpaceUserManagePage.vue'),
          props: true,
          meta: { fullWidth: true, title: '空间成员' },
        },
        {
          path: 'agent',
          name: 'AgentChat',
          component: () => import('@/pages/AgentChatPage.vue'),
          meta: { title: 'SpaceMind', fullScreen: true },
        },
        {
          path: 'user/center',
          name: 'UserCenter',
          component: () => import('@/pages/user/UserCenterPage.vue'),
          meta: { title: '用户中心', requiresAuth: true, fullWidth: true },
        },
        {
          // 违规资源处置：独立于平台管理员的处置角色
          path: 'moderation',
          name: 'Moderation',
          component: () => import('@/pages/moderation/ModerationPage.vue'),
          meta: { fullWidth: true, title: '内容处置', requiresAuth: true },
        },
      ],
    },
    // 管理端路由（AdminLayout 包裹）
    {
      path: '/admin',
      component: () => import('@/layout/AdminLayout.vue'),
      redirect: '/admin/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/pages/admin/DashboardPage.vue'),
          meta: { title: '控制台' },
        },
        {
          path: 'user_manage',
          name: 'UserManage',
          component: () => import('@/pages/admin/UserManagePage.vue'),
          meta: { title: '用户管理' },
        },
        {
          path: 'picture_manage',
          name: 'PictureManage',
          component: () => import('@/pages/admin/PictureManagePage.vue'),
          meta: { title: '图片管理' },
        },
        {
          path: 'space_manage',
          name: 'SpaceManage',
          component: () => import('@/pages/admin/SpaceManagePage.vue'),
          meta: { title: '空间管理' },
        },
        {
          path: 'storage_config_manage',
          name: 'StorageConfigManage',
          component: () => import('@/pages/admin/StorageConfigManagePage.vue'),
          meta: { title: '存储配置' },
        },
        {
          path: 'feedback_manage',
          name: 'FeedbackManage',
          component: () => import('@/pages/admin/FeedbackManagePage.vue'),
          meta: { title: '反馈管理' },
        },
      ],
    },
  ],
})

// DS3 共享 UI 基础件预览：仅开发环境注册。
// 生产构建里 import.meta.env.DEV 为 false，这个分支连同它引用的页面模块
// 一起被 Rollup 消除，不会进入产物，也不会对外暴露新路由。
if (import.meta.env.DEV) {
  router.addRoute({
    path: '/dev/ui-kit',
    name: 'DevUiKit',
    component: () => import('@/pages/dev/Ds3UiKitPage.vue'),
    meta: { title: 'DS3 UI Kit（仅开发环境）' },
  })
}

const APP_NAME = 'VisionSpace'
const DEFAULT_TITLE = 'VisionSpace · 视觉发现与 AI 创作空间'

// 每条路由在 meta.title 里声明页面名，导航后同步 document.title，
// 否则所有页面共用 index.html 的标题，历史记录与辅助技术都无法区分。
router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} · ${APP_NAME}` : DEFAULT_TITLE
})

export default router
