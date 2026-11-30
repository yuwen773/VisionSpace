/**
 * VDS-33 视觉验收用的**仅开发环境** Mock 数据。
 *
 * 为什么需要它：本机 `.env` 仍是 MySQL 时代的配置，与迁移后的 PostgreSQL 部署不匹配，
 * 仓库里也没有可导入的 PG 种子数据。直接起后端只能得到空图库，无法用于视觉验收。
 * 真实接口不可用时，这里提供确定性数据，只用于看视觉。
 *
 * 约束（与任务要求一致）：
 * - 只在 `vite dev` 且显式设置 `VDS33_MOCK=1` 时挂载，生产构建不包含任何 mock 代码路径；
 * - 每个响应带 `X-VDS33-Mock: 1` 头，页面上的 DEV 标记也由 `__VDS33_MOCK__` 控制；
 * - 只接管下面列出的接口，其余 `/api` 请求原样走代理，真实错误照常暴露；
 * - 不改真实接口的调用方式与请求参数，不修改任何生产数据。
 */
import type { Plugin } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import nodePath from 'node:path'

export const MOCK_ENABLED = process.env.VDS33_MOCK === '1'

interface MockPicture {
  id: number
  name: string
  introduction: string
  category: string
  tags: string[]
  picWidth: number
  picHeight: number
  seed: string
}

const GALLERY: MockPicture[] = [
  {
    id: 1801,
    name: '光与结构',
    introduction: '光沿着结构走了一遍。',
    category: '风景',
    tags: ['山', '雾'],
    picWidth: 900,
    picHeight: 1200,
    seed: 'vds33-a1',
  },
  {
    id: 1802,
    name: '层叠',
    introduction: '层层压出纵深。',
    category: '自然',
    tags: ['海', '光'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a2',
  },
  {
    id: 1803,
    name: '曲面',
    introduction: '半透明的曲面折出第二层光。',
    category: '建筑',
    tags: ['拱', '光'],
    picWidth: 1000,
    picHeight: 1250,
    seed: 'vds33-a3',
  },
  {
    id: 1804,
    name: '静默',
    introduction: '安静的一瞬。',
    category: '艺术',
    tags: ['玻璃', '抽象'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a4',
  },
  {
    id: 1805,
    name: '折线',
    introduction: '折线切开画面。',
    category: '自然',
    tags: ['苔', '远山'],
    picWidth: 900,
    picHeight: 1350,
    seed: 'vds33-a5',
  },
  {
    id: 1806,
    name: '呼吸',
    introduction: '画面在呼吸。',
    category: '风景',
    tags: ['樱', '水'],
    picWidth: 1200,
    picHeight: 900,
    seed: 'vds33-a6',
  },
  {
    id: 1807,
    name: '边界',
    introduction: '两种材质在边界相遇。',
    category: '自然',
    tags: ['浪', '岩'],
    picWidth: 1000,
    picHeight: 1400,
    seed: 'vds33-a7',
  },
  {
    id: 1808,
    name: '留白',
    introduction: '只剩下留白。',
    category: '风景',
    tags: ['沙', '曲线'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a8',
  },
  {
    id: 1809,
    name: '浮光',
    introduction: '光浮在表面。',
    category: '艺术',
    tags: ['玻璃', '球'],
    picWidth: 1000,
    picHeight: 1000,
    seed: 'vds33-a9',
  },
  {
    id: 1810,
    name: '间隙',
    introduction: '缝隙里透出一点亮。',
    category: '静物',
    tags: ['花', '紫'],
    picWidth: 900,
    picHeight: 1200,
    seed: 'vds33-a10',
  },
  {
    id: 1811,
    name: '潮汐',
    introduction: '潮水留下痕迹。',
    category: '建筑',
    tags: ['拱', '海'],
    picWidth: 1200,
    picHeight: 900,
    seed: 'vds33-a11',
  },
  {
    id: 1812,
    name: '秩序',
    introduction: '重复里生出秩序。',
    category: '风景',
    tags: ['雪', '暮色'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a12',
  },
  {
    id: 1813,
    name: '平行',
    introduction: '两条平行线各走各的。',
    category: '街拍',
    tags: ['街', '灯'],
    picWidth: 1000,
    picHeight: 1250,
    seed: 'vds33-a13',
  },
  {
    id: 1814,
    name: '低语',
    introduction: '低低地说了一句。',
    category: '建筑',
    tags: ['石阶', '树影'],
    picWidth: 900,
    picHeight: 1350,
    seed: 'vds33-a14',
  },
  {
    id: 1815,
    name: '起伏',
    introduction: '起伏构成节奏。',
    category: '静物',
    tags: ['秋', '陶'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a15',
  },
  {
    id: 1816,
    name: '切片',
    introduction: '切下一片截面。',
    category: '风景',
    tags: ['麦田', '天空'],
    picWidth: 1200,
    picHeight: 675,
    seed: 'vds33-a16',
  },
  {
    id: 1817,
    name: '溯源',
    introduction: '一路回到源头。',
    category: '街拍',
    tags: ['港', '蓝'],
    picWidth: 1000,
    picHeight: 1000,
    seed: 'vds33-a17',
  },
  {
    id: 1818,
    name: '门与光',
    introduction: '门里是另一片光。',
    category: '建筑',
    tags: ['门', '光'],
    picWidth: 900,
    picHeight: 1200,
    seed: 'vds33-a18',
  },
  {
    id: 1819,
    name: '隐匿',
    introduction: '藏在暗处。',
    category: '风景',
    tags: ['沙', '晨光'],
    picWidth: 1200,
    picHeight: 900,
    seed: 'vds33-a19',
  },
  {
    id: 1820,
    name: '柔软',
    introduction: '柔和的过渡。',
    category: '自然',
    tags: ['雾', '谷'],
    picWidth: 1000,
    picHeight: 1400,
    seed: 'vds33-a20',
  },
  {
    id: 1821,
    name: '停顿',
    introduction: '停在此处。',
    category: '静物',
    tags: ['花', '窗'],
    picWidth: 900,
    picHeight: 1200,
    seed: 'vds33-a21',
  },
  {
    id: 1822,
    name: '倒影',
    introduction: '湖面把山翻了过来。',
    category: '风景',
    tags: ['湖', '倒影'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a22',
  },
  {
    id: 1823,
    name: '磨损',
    introduction: '被时间磨过的表面。',
    category: '建筑',
    tags: ['墙', '纹理'],
    picWidth: 1000,
    picHeight: 1250,
    seed: 'vds33-a23',
  },
  {
    id: 1824,
    name: '暖意',
    introduction: '一点暖意。',
    category: '静物',
    tags: ['柿', '陶'],
    picWidth: 1000,
    picHeight: 1000,
    seed: 'vds33-a24',
  },
  {
    id: 1825,
    name: '回声',
    introduction: '回声还在。',
    category: '街拍',
    tags: ['雨', '巷'],
    picWidth: 900,
    picHeight: 1350,
    seed: 'vds33-a25',
  },
  {
    id: 1826,
    name: '远景',
    introduction: '远处的轮廓。',
    category: '风景',
    tags: ['灯塔', '雾'],
    picWidth: 1200,
    picHeight: 900,
    seed: 'vds33-a26',
  },
  {
    id: 1827,
    name: '纹理',
    introduction: '一层一层的纹理。',
    category: '自然',
    tags: ['岩', '纹理'],
    picWidth: 1200,
    picHeight: 800,
    seed: 'vds33-a27',
  },
  {
    id: 1828,
    name: '空地',
    introduction: '林间的空地。',
    category: '自然',
    tags: ['林', '光'],
    picWidth: 900,
    picHeight: 1200,
    seed: 'vds33-a28',
  },
  {
    id: 1829,
    name: '切割',
    introduction: '切开之后。',
    category: '静物',
    tags: ['橘', '金属'],
    picWidth: 1000,
    picHeight: 1000,
    seed: 'vds33-a29',
  },
  {
    id: 1830,
    name: '蓝调',
    introduction: '日落后的二十分钟。',
    category: '风景',
    tags: ['蓝调', '暮色'],
    picWidth: 1200,
    picHeight: 675,
    seed: 'vds33-a30',
  },
]

const CATEGORY_LIST = ['全部', '风景', '自然', '建筑', '艺术', '静物', '街拍']
const TAG_LIST = ['山', '海', '雾', '光', '玻璃', '花', '建筑', '沙', '岩', '暮色']

/**
 * 图片走 dev server 自己：先用 `node scripts/cache-vds33-images.mjs` 把原图缓存到
 * `.vds33-images/`（不进版本库），再由下面的中间件以同源地址发出。
 * 这样截图不受外网图片 CDN 抖动影响，也不需要 CSP 放行新的图片主机。
 */
function imageUrl(picture: MockPicture): string {
  return `/vds33-mock/img/${picture.seed}.jpg`
}

function toRecord(picture: MockPicture) {
  return {
    id: picture.id,
    name: picture.name,
    introduction: picture.introduction,
    category: picture.category,
    tags: picture.tags,
    url: imageUrl(picture),
    thumbnailUrl: imageUrl(picture),
    picWidth: picture.picWidth,
    picHeight: picture.picHeight,
    picFormat: 'jpg',
    picSize: 240_000,
    userId: '1',
    createTime: new Date(Date.UTC(2026, 10, 1, 8, 0, 0) - picture.id * 60_000).toISOString(),
  }
}

/**
 * 推荐流：同一类型的分页顺序固定，换页只是往后取。
 * hot / quality 用固定优先级，latest 按 id 倒序，random 按页轮转（同一页稳定）。
 */
function recommendRank(type: string): MockPicture[] {
  const byId = [...GALLERY].sort((a, b) => a.id - b.id)
  if (type === 'latest') return byId.reverse()
  if (type === 'hot') return [...byId.slice(10), ...byId.slice(0, 10)]
  if (type === 'quality') return [...byId.slice(5), ...byId.slice(0, 5)]
  return byId
}

function readBody(req: {
  on: (event: string, cb: (chunk?: unknown) => void) => void
}): Promise<string> {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += String(chunk ?? '')
    })
    req.on('end', () => resolve(raw))
  })
}

export function vds33MockPlugin(): Plugin {
  return {
    name: 'vds33-dev-mock',
    apply: 'serve',
    /**
     * DEV 标记由插件注入，而不是写进页面源码：这样生产构建里连「模拟数据」
     * 这几个字都不会出现，页面也不会因为判断开关而多出一条分支。
     */
    transformIndexHtml() {
      if (!MOCK_ENABLED) return
      return [
        {
          tag: 'div',
          attrs: {
            id: 'vds33-mock-badge',
            style:
              'position:fixed;left:16px;bottom:16px;z-index:9999;padding:5px 10px;border-radius:999px;background:rgba(18,16,30,.82);color:#fff;font:12px/1.5 system-ui,sans-serif;letter-spacing:.04em;pointer-events:none',
          },
          children: 'DEV · 模拟数据',
          injectTo: 'body',
        },
      ]
    },
    configureServer(server) {
      if (!MOCK_ENABLED) return

      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const path = url.pathname

        // 同源图片：只从 .vds33-images 读缓存文件，不做任意路径读取
        if (path.startsWith('/vds33-mock/img/') && req.method === 'GET') {
          const file = path.slice('/vds33-mock/img/'.length)
          if (!/^[a-z0-9-]+\.jpg$/i.test(file)) {
            res.statusCode = 400
            res.end('bad image name')
            return
          }
          const target = nodePath.resolve(process.cwd(), '.vds33-images', file)
          if (!existsSync(target)) {
            res.statusCode = 404
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(
              JSON.stringify({
                message: 'mock image not cached; run node scripts/cache-vds33-images.mjs',
              }),
            )
            return
          }
          res.statusCode = 200
          res.setHeader('Content-Type', 'image/jpeg')
          res.setHeader('Cache-Control', 'public, max-age=3600')
          res.setHeader('X-VDS33-Mock', '1')
          res.end(readFileSync(target))
          return
        }

        if (!path.startsWith('/api/')) return next()

        const send = (body: unknown) => {
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('X-VDS33-Mock', '1')
          res.end(JSON.stringify(body))
        }

        if (path === '/api/picture/recommend/list' && req.method === 'GET') {
          const type = url.searchParams.get('type') ?? 'hot'
          const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
          const size = Math.max(1, Number(url.searchParams.get('size')) || 24)
          const ranked = recommendRank(type)
          // random 每次换页轮转起点；其余类型用固定顺序
          const offset = type === 'random' ? ((page - 1) * size) % ranked.length : 0
          const rotated = [...ranked.slice(offset), ...ranked.slice(0, offset)]
          const records = rotated.slice((page - 1) * size, page * size).map(toRecord)
          send({
            code: 0,
            message: 'ok',
            data: {
              records,
              total: String(ranked.length),
              context: `mock-${type}`,
              contextValid: true,
            },
          })
          return
        }

        if (path === '/api/picture/tag_category' && req.method === 'GET') {
          send({
            code: 0,
            message: 'ok',
            data: { categoryList: CATEGORY_LIST, tagList: TAG_LIST },
          })
          return
        }

        if (path === '/api/picture/list/page/vo' && req.method === 'POST') {
          void readBody(req).then((raw) => {
            let query: {
              current?: number
              pageSize?: number
              searchText?: string
              category?: string
            } = {}
            try {
              query = raw ? JSON.parse(raw) : {}
            } catch {
              query = {}
            }
            const current = Math.max(1, Number(query.current) || 1)
            const pageSize = Math.max(1, Number(query.pageSize) || 24)
            const keyword = (query.searchText ?? '').trim().toLowerCase()
            const filtered = GALLERY.filter((picture) => {
              if (query.category && picture.category !== query.category) return false
              if (!keyword) return true
              const haystack =
                `${picture.name} ${picture.introduction} ${picture.tags.join(' ')}`.toLowerCase()
              return haystack.includes(keyword)
            }).sort((a, b) => b.id - a.id)
            send({
              code: 0,
              message: 'ok',
              data: {
                records: filtered.slice((current - 1) * pageSize, current * pageSize).map(toRecord),
                total: filtered.length,
                current,
                size: pageSize,
              },
            })
          })
          return
        }

        // 未登录状态与真实后端一致：HTTP 200 + 业务码 40100，不伪造登录态
        if (path === '/api/user/get/login' && req.method === 'GET') {
          send({ code: 40100, message: '未登录', data: null })
          return
        }

        if (path === '/api/picture/action/report' && req.method === 'POST') {
          void readBody(req).then(() => send({ code: 0, message: 'ok', data: true }))
          return
        }

        // 其余 /api 请求交给真实代理，真实接口错误不被隐藏
        next()
      })
    },
  }
}
