import { fileURLToPath, URL } from 'node:url'

import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import Components from 'unplugin-vue-components/vite'
import { AntDesignVueResolver } from 'unplugin-vue-components/resolvers'
import { cspPlugin } from './src/utils/csp'
import { vds33MockPlugin } from './vds33-mock'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 只读 VITE_ 前缀的键，且仅用于生成 CSP 目标清单
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [
      vue(),
      // antd 组件按需引入：不再在 main.ts 里 app.use(Antd) 把整个组件库打进首屏。
      // vitest 下不启用：单元测试刻意不注册 antd，未解析的 a-* 原样渲染便于断言
      // （见 src/__tests__/mcpServerForm.spec.ts）。
      ...(mode === 'test'
        ? []
        : [
            Components({
              resolvers: [AntDesignVueResolver({ importStyle: false })],
              dts: false,
            }),
          ]),
      vueDevTools(),
      cspPlugin({
        plantumlServer: env.VITE_PLANTUML_SERVER,
        imageHosts: env.VITE_CSP_IMAGE_HOSTS,
      }),
      // 仅开发环境的确定性 mock；插件自身带 apply: 'serve'，生产构建不会加载
      vds33MockPlugin(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // 仅影响 vitest；构建产物不受影响
    test: {
      environment: 'jsdom',
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
    },
    server: {
      allowedHosts: process.env.VITE_DEV_HOST ? [process.env.VITE_DEV_HOST] : [],
      proxy: {
        '/api': {
          target: 'http://localhost:8081',
          changeOrigin: true,
        },
      },
    },
    build: {
      // 重依赖按用途拆包：首屏只加载当前路由需要的块
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return
            if (id.includes('/three/')) return 'vendor-three'
            if (id.includes('/echarts/') || id.includes('/zrender/')) return 'vendor-echarts'
            if (id.includes('/mxgraph/')) return 'vendor-mxgraph'
            // antd 不再手工合并：它按组件粒度被各路由引用，强行塞进一个
            // vendor-antd 会让首屏（只要 header 的 dropdown）连带下载后台
            // 表格/穿梭框/日期选择器的全部代码。交给 Rollup 默认分包。
            return undefined
          },
        },
      },
    },
  }
})
