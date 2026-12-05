import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import '@/utils/copy-code'
import '@/styles/code-theme.css'

// antd 样式基座；组件由 unplugin-vue-components 按需引入
import 'ant-design-vue/dist/reset.css'
import VueCropper from 'vue-cropper'
import 'vue-cropper/dist/index.css'

// 设计令牌入口：生产与 harness 共用同一份来源（VDS-31A / Q10）
import '@/styles/tokens.css'

// 引入主题管理 - 预加载两个主题的 CSS
import '@/styles/global.css'
import '@/styles/global-ziyan.css'
import '@/styles/antd-theme.css'
import '@/styles/antd-theme-ziyan.css'
// antd ↔ --vs-* 桥接：放在两个主题文件之后，压制运行时注入的默认表面/文字色
import '@/styles/antd-vs-bridge.css'
import '@/styles/award-page.css'
import '@/styles/signature.css'

// 引入主题管理
import { useTheme } from '@/composables/useTheme'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(VueCropper)

// 初始化主题（必须在 mount 之前，避免 FOUC）
const { initTheme } = useTheme()
initTheme()

// 路由级异常（懒加载 chunk 取不到、守卫里未捕获的错误）会让
// <router-view> 一直空白，这里至少给出可读提示。
// message 动态加载：否则整个 antd 的消息/通知栈会跟着首屏一起进来。
router.onError((error) => {
  console.error('[router]', error)
  void import('ant-design-vue/es/message').then(({ default: message }) => {
    message.error('页面加载失败，请刷新重试')
  })
})

app.mount('#app')
