import router from '@/router'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import { message } from 'ant-design-vue'

// 这些页面可先渲染；其他页面可能需要完整会话才能正确初始化。
const renderBeforeSession = new Set(['home', 'login', 'register'])
const loginRequiredPaths = ['/picture/']

// 处置角色与平台管理员的权限互不继承。
const roleRequiredPaths = [
  { prefix: '/admin', role: 'admin' },
  { prefix: '/moderation', role: 'moderator' },
]

let sessionRestored = false
let restoringSession: Promise<boolean> | undefined

router.beforeEach(async (to) => {
  const store = useLoginUserStore()
  if (!sessionRestored) {
    restoringSession ??= store.fetchUserLogin().then((reachable) => {
      sessionRestored = reachable
      restoringSession = undefined
      return reachable
    })
    if (typeof to.name === 'string' && renderBeforeSession.has(to.name)) return
    await restoringSession
  }

  const loginUser = store.loginUser
  const roleRequired = roleRequiredPaths.find(({ prefix }) => to.path.startsWith(prefix))
  const redirect = { name: 'login', query: { redirect: to.fullPath } }
  if (roleRequired && loginUser.userRole !== roleRequired.role) {
    message.error('对不起,您没有权限')
    return redirect
  }

  if (loginRequiredPaths.some((path) => to.path.startsWith(path)) && !loginUser.id) {
    message.error('请先登录后再访问')
    return redirect
  }
})
