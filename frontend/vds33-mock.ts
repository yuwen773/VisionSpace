/**
 * VDS-33（探索）/ VDS-34（详情）视觉验收用的**仅开发环境** Mock 数据。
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
/** 详情页需要登录态才能通过路由守卫；只在显式设置时生效 */
export const MOCK_LOGIN_ENABLED = MOCK_ENABLED && process.env.VDS34_MOCK_LOGIN === '1'
/** SpaceMind 演示会话：只给版式截图用，默认关闭 */
export const MOCK_CHAT_ENABLED = MOCK_ENABLED && process.env.VDS36_MOCK_CHAT === '1'
/** 个人空间（VDS-37）：只给版式截图用，默认关闭 */
export const MOCK_SPACE_ENABLED = MOCK_ENABLED && process.env.VDS37_MOCK_SPACE === '1'
/** 认证页（VDS-38）：只返回业务错误，用来看错误态版式；绝不伪造登录成功 */
export const MOCK_AUTH_ENABLED = MOCK_ENABLED && process.env.VDS38_MOCK_AUTH === '1'
/** 用户中心（VDS-39）：登录用户资料、统计、最近上传、空间列表与 AI 偏好；默认关闭 */
export const MOCK_USER_ENABLED = MOCK_ENABLED && process.env.VDS39_MOCK_USER === '1'
/** 用户中心（VDS-39）：额外给一个未过期的会员到期时间，用来看 VIP 徽标；默认关闭 */
export const MOCK_USER_VIP_ENABLED = MOCK_USER_ENABLED && process.env.VDS39_MOCK_VIP === '1'
/** 团队空间（VDS-40）：两个团队空间、成员与改名 / 角色 / 移除；默认关闭 */
export const MOCK_TEAM_ENABLED = MOCK_ENABLED && process.env.VDS40_MOCK_TEAM === '1'
const MOCK_SPACE_ID = 9001
const MOCK_SPACE_SIZE = 240_000

const mockClock = (offsetMinutes: number) => {
  const d = new Date(Date.now() - offsetMinutes * 60000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const DEMO_SESSION = {
  sessionId: 'vds36-demo',
  title: '未来感视觉作品',
  lastMessage: '好的，为你生成以下 4 张图像：',
  messageCount: 2,
  summaryContent: null,
  createdTime: mockClock(30),
  updatedTime: mockClock(2),
}

const DEMO_MESSAGES = [
  {
    id: 1,
    role: 'USER',
    subType: null,
    content: '基于这张图片的色彩和质感，生成一组具有未来感的视觉作品。',
    isSummary: false,
    createdTime: mockClock(6),
  },
  {
    id: 2,
    role: 'ASSISTANT',
    subType: null,
    content: [
      '好的，为你生成以下 4 张图像：',
      '',
      '![未来感视觉 1](/vds33-mock/img/vds33-a3.jpg)',
      '![未来感视觉 2](/vds33-mock/img/vds33-a9.jpg)',
      '![未来感视觉 3](/vds33-mock/img/vds33-a14.jpg)',
      '![未来感视觉 4](/vds33-mock/img/vds33-a21.jpg)',
    ].join('\n'),
    isSummary: false,
    createdTime: mockClock(5),
  },
]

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
 * mock 的服务端主色：真实环境由后端聚类得出，这里按缓存图的实际画面取色，
 * 避免详情页色板首色与画面无关。取值由 `scripts/derive-vds34-main-colors.mjs`
 * 用与页面相同的分桶算法算出；换图后重跑该脚本。
 */
const MAIN_COLORS: Record<string, string> = {
  'vds33-a1': '#ddd7e3',
  'vds33-a2': '#2c2c2c',
  'vds33-a3': '#cad5db',
  'vds33-a4': '#030402',
  'vds33-a5': '#060b09',
  'vds33-a6': '#fefefd',
  'vds33-a7': '#7699a6',
  'vds33-a8': '#e0ebf1',
  'vds33-a9': '#182b46',
  'vds33-a10': '#565a6b',
  'vds33-a11': '#d2dce7',
  'vds33-a12': '#06080a',
  'vds33-a13': '#b6b9a8',
  'vds33-a14': '#010101',
  'vds33-a15': '#c8c8c8',
  'vds33-a16': '#e7faed',
  'vds33-a17': '#37363a',
  'vds33-a18': '#29211d',
  'vds33-a19': '#b8a9a7',
  'vds33-a20': '#f8f4f5',
  'vds33-a21': '#673617',
  'vds33-a22': '#372d26',
  'vds33-a23': '#b7b6b6',
  'vds33-a24': '#151617',
  'vds33-a25': '#031429',
  'vds33-a26': '#797975',
  'vds33-a27': '#f7f7f8',
  'vds33-a28': '#484848',
  'vds33-a29': '#19120a',
  'vds33-a30': '#e2e4ab',
}

/** 个人空间演示：固定 18 件作品，容量与件数都和返回数据一致 */
const MOCK_SPACE_PICTURES = GALLERY.slice(0, 18)
const MOCK_SPACE = {
  id: MOCK_SPACE_ID,
  spaceName: '我的空间',
  spaceType: 0,
  spaceLevel: 0,
  maxSize: 100 * 1024 * 1024,
  maxCount: 200,
  totalSize: MOCK_SPACE_PICTURES.length * MOCK_SPACE_SIZE,
  totalCount: MOCK_SPACE_PICTURES.length,
  status: 0,
  userId: '1',
  createTime: '2026-09-01T08:00:00.000Z',
  editTime: '2026-11-30T08:00:00.000Z',
  permissionList: [
    'spaceUser:manage',
    'picture:view',
    'picture:upload',
    'picture:edit',
    'picture:delete',
  ],
}

const toSpaceRecord = (picture: MockPicture) => ({
  ...toRecord(picture),
  spaceId: MOCK_SPACE_ID,
})

// ---------- 用户中心（VDS-39） ----------
const MOCK_TEAM_SPACE_ID = 9002
const MOCK_EMPTY_SPACE_ID = 9003

/** 登录用户：资料取自 mock 文案，createTime 固定；头像指向已缓存的图 */
const createInitialUser = () => ({
  id: '1',
  userName: '林深',
  userAccount: 'linshen',
  userAvatar: imageUrl(GALLERY[0]),
  userProfile: '喜欢在清晨和傍晚拍照，偏爱自然光与建筑。',
  userRole: 'user',
  createTime: '2024-05-18T08:00:00.000Z',
  vipExpireTime: MOCK_USER_VIP_ENABLED ? '2027-06-30T08:00:00.000Z' : null,
})

const MOCK_USER = createInitialUser()

/** 用户自己的作品：前 18 件在个人空间，其余在团队空间；统计与列表都从这里算 */
const MOCK_USER_PICTURES = GALLERY.map((picture, index) => ({
  ...toRecord(picture),
  spaceId: index < 18 ? MOCK_SPACE_ID : MOCK_TEAM_SPACE_ID,
}))

const MOCK_USER_SPACES = [
  {
    ...MOCK_SPACE,
    id: MOCK_SPACE_ID,
    spaceName: '我的空间',
    spaceType: 0,
    maxSize: 100 * 1024 * 1024,
    maxCount: 200,
    totalCount: 18,
    totalSize: 18 * MOCK_SPACE_SIZE,
  },
  {
    ...MOCK_SPACE,
    id: MOCK_TEAM_SPACE_ID,
    spaceName: '工作室',
    spaceType: 1,
    maxSize: 500 * 1024 * 1024,
    maxCount: 1000,
    totalCount: 12,
    totalSize: 12 * MOCK_SPACE_SIZE,
  },
  {
    ...MOCK_SPACE,
    id: MOCK_EMPTY_SPACE_ID,
    spaceName: '旅行素材',
    spaceType: 0,
    maxSize: 100 * 1024 * 1024,
    maxCount: 200,
    totalCount: 0,
    totalSize: 0,
  },
]

// ---------- 团队空间（VDS-40） ----------
const MOCK_TEAM_TWO_ID = 9004

type MockTeamMember = {
  id: number
  spaceId: number
  userId: string
  spaceRole: string
  createTime: string
  user: {
    id: string
    userName: string
    userAccount: string
    userAvatar: string
  }
}

const createInitialTeamSpaces = () => [
  {
    ...MOCK_SPACE,
    id: MOCK_TEAM_SPACE_ID,
    spaceName: '工作室',
    spaceType: 1,
    maxSize: 500 * 1024 * 1024,
    maxCount: 1000,
    totalCount: 12,
    totalSize: 12 * MOCK_SPACE_SIZE,
    createTime: '2026-03-12T09:20:00.000Z',
    editTime: '2026-11-28T09:20:00.000Z',
    user: { id: '1', userName: '林深', userAccount: 'linshen' },
  },
  {
    ...MOCK_SPACE,
    id: MOCK_TEAM_TWO_ID,
    spaceName: '品牌视觉组',
    spaceType: 1,
    maxSize: 500 * 1024 * 1024,
    maxCount: 1000,
    totalCount: 6,
    totalSize: 6 * MOCK_SPACE_SIZE,
    createTime: '2026-05-08T02:40:00.000Z',
    editTime: '2026-11-20T02:40:00.000Z',
    user: { id: '1', userName: '林深', userAccount: 'linshen' },
  },
]

const mockTeamSpaces = createInitialTeamSpaces()

const createInitialTeamMembers = (): MockTeamMember[] => [
  {
    id: 9101,
    spaceId: MOCK_TEAM_SPACE_ID,
    userId: '1',
    spaceRole: 'admin',
    createTime: '2026-03-12T09:20:00.000Z',
    user: { id: '1', userName: '林深', userAccount: 'linshen', userAvatar: imageUrl(GALLERY[0]) },
  },
  {
    id: 9102,
    spaceId: MOCK_TEAM_SPACE_ID,
    userId: '2',
    spaceRole: 'editor',
    createTime: '2026-03-14T06:10:00.000Z',
    user: { id: '2', userName: '白鹭', userAccount: 'bailu', userAvatar: imageUrl(GALLERY[3]) },
  },
  {
    id: 9103,
    spaceId: MOCK_TEAM_SPACE_ID,
    userId: '3',
    spaceRole: 'editor',
    createTime: '2026-04-02T11:05:00.000Z',
    user: { id: '3', userName: '陈屿', userAccount: 'chenyu', userAvatar: imageUrl(GALLERY[6]) },
  },
  {
    id: 9104,
    spaceId: MOCK_TEAM_SPACE_ID,
    userId: '4',
    spaceRole: 'viewer',
    createTime: '2026-05-19T03:30:00.000Z',
    user: { id: '4', userName: '周栎', userAccount: 'zhouli', userAvatar: imageUrl(GALLERY[9]) },
  },
  {
    id: 9105,
    spaceId: MOCK_TEAM_SPACE_ID,
    userId: '5',
    spaceRole: 'viewer',
    createTime: '2026-06-07T08:45:00.000Z',
    // 没有头像的成员，用来验证首字母兜底
    user: { id: '5', userName: '何岸', userAccount: 'hean', userAvatar: '' },
  },
  {
    id: 9106,
    spaceId: MOCK_TEAM_SPACE_ID,
    userId: '6',
    spaceRole: 'viewer',
    createTime: '2026-07-22T10:15:00.000Z',
    user: { id: '6', userName: '苏禾', userAccount: 'suhe', userAvatar: imageUrl(GALLERY[12]) },
  },
  {
    id: 9201,
    spaceId: MOCK_TEAM_TWO_ID,
    userId: '1',
    spaceRole: 'admin',
    createTime: '2026-05-08T02:40:00.000Z',
    user: { id: '1', userName: '林深', userAccount: 'linshen', userAvatar: imageUrl(GALLERY[0]) },
  },
  {
    id: 9202,
    spaceId: MOCK_TEAM_TWO_ID,
    userId: '7',
    spaceRole: 'editor',
    createTime: '2026-05-11T07:00:00.000Z',
    user: { id: '7', userName: '江迟', userAccount: 'jiangchi', userAvatar: imageUrl(GALLERY[15]) },
  },
  {
    id: 9203,
    spaceId: MOCK_TEAM_TWO_ID,
    userId: '8',
    spaceRole: 'viewer',
    createTime: '2026-06-30T09:00:00.000Z',
    user: { id: '8', userName: '许诺', userAccount: 'xunuo', userAvatar: imageUrl(GALLERY[18]) },
  },
]

const mockTeamMembers = createInitialTeamMembers()

/** 团队空间的作品：9002 取后 12 件，9004 取后 6 件；列表接口按 spaceId 取对应子集 */
const teamPicturesOf = (spaceId: number): MockPicture[] => {
  if (spaceId === MOCK_TEAM_SPACE_ID) return GALLERY.slice(18, 30)
  if (spaceId === MOCK_TEAM_TWO_ID) return GALLERY.slice(24, 30)
  return []
}

const MOCK_SPACE_LEVELS = ['普通版', '专业版', '旗舰版'].map((text, value) => {
  const maxCount = 100 * 10 ** value
  return { text, value, maxCount, maxSize: maxCount * 1024 * 1024 }
})

const mockCounts = (keys: string[]) => {
  const counts = new Map<string, number>()
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
  return [...counts.entries()]
}

const mockPeriod = (timestamp: string, dimension?: string) => {
  if (dimension === 'month') return timestamp.slice(0, 7)
  const day = timestamp.slice(0, 10)
  if (dimension !== 'week') return day
  const thursday = new Date(`${day}T00:00:00Z`)
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7))
  const year = thursday.getUTCFullYear()
  const week = Math.ceil(((thursday.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7)
  return `${year}-${String(week).padStart(2, '0')}`
}

const mockSpaceAnalysis = (endpoint: string, space: typeof MOCK_SPACE, timeDimension?: string) => {
  const pictures = space.id === MOCK_SPACE_ID ? MOCK_SPACE_PICTURES : teamPicturesOf(space.id)
  switch (endpoint) {
    case 'usage':
      return {
        usedSize: space.totalSize,
        maxSize: space.maxSize,
        usedCount: space.totalCount,
        maxCount: space.maxCount,
        sizeUsageRatio: (space.totalSize * 100) / space.maxSize,
        countUsageRatio: (space.totalCount * 100) / space.maxCount,
      }
    case 'category':
      return mockCounts(pictures.map((picture) => picture.category)).map(([category, count]) => ({
        category,
        count,
        totalSize: count * MOCK_SPACE_SIZE,
      }))
    case 'tag':
      return mockCounts(pictures.flatMap((picture) => picture.tags))
        .sort((a, b) => b[1] - a[1])
        .map(([tag, count]) => ({ tag, count }))
    case 'size':
      // Every fixture picture has the same size in toRecord.
      return [
        { sizeRange: '<100KB', count: 0 },
        { sizeRange: '100KB-500KB', count: pictures.length },
        { sizeRange: '500KB-1MB', count: 0 },
        { sizeRange: '>1MB', count: 0 },
      ]
    case 'user':
      return mockCounts(
        pictures.map((picture) => mockPeriod(toRecord(picture).createTime, timeDimension)),
      )
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([period, count]) => ({ period, count }))
    default:
      return undefined
  }
}

/** AI 偏好：写操作在 mock 里真的改这份状态，刷新后保持 */ const createInitialPreference = () => ({
  autoLearn: true,
  explicit: {
    liked_styles: ['水彩', '极简'],
    disliked_styles: [] as string[],
    liked_colors: ['亮色系'],
    notes: '整体偏亮，避免暗色调。',
  },
  learned: {
    liked_styles: ['自然光'],
    disliked_styles: [] as string[],
    liked_colors: [] as string[],
  },
  feedbackHistory: [{ id: 'fb-1', signal: 'like', target: 'vds33-a3' }],
})

const mockPreference = createInitialPreference()

const mockPreferenceView = () => ({
  autoLearn: mockPreference.autoLearn,
  explicit: { ...mockPreference.explicit },
  learned: { ...mockPreference.learned },
  feedbackHistory: [...mockPreference.feedbackHistory],
  preferenceVersion: 1,
  dataEpoch: 1,
})

/** 详情接口比列表多出的字段：作者、主色、体积与行为计数 */
function toDetail(picture: MockPicture) {
  return {
    ...toRecord(picture),
    previewUrl: imageUrl(picture),
    picColor: MAIN_COLORS[picture.seed] ?? '',
    picScale: Number((picture.picWidth / picture.picHeight).toFixed(4)),
    userId: '1',
    spaceId: null,
    user: {
      id: '1',
      userName: '林深',
      userAccount: 'linshen',
      userAvatar: '',
    },
    permissionList: [],
    viewCount: 128,
    likeCount: 12,
    collectCount: 0,
    downloadCount: 7,
    shareCount: 3,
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

        // 只给本地自检用：把用户中心 mock 状态复位，截图与交互脚本可以反复跑
        if (path === '/vds33-mock/reset-user' && req.method === 'POST') {
          Object.assign(MOCK_USER, createInitialUser())
          Object.assign(mockPreference, createInitialPreference())
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ code: 0, message: 'ok', data: true }))
          return
        }

        // 团队空间自检复位：改名、角色、移除都会改内存状态
        if (path === '/vds33-mock/reset-team' && req.method === 'POST') {
          mockTeamSpaces.splice(0, mockTeamSpaces.length, ...createInitialTeamSpaces())
          mockTeamMembers.splice(0, mockTeamMembers.length, ...createInitialTeamMembers())
          const listed = MOCK_USER_SPACES.find((space) => space.id === MOCK_TEAM_SPACE_ID)
          if (listed) listed.spaceName = '工作室'
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ code: 0, message: 'ok', data: true }))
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

        // 详情页（VDS-34）：列表里的作品都有详情；不存在的标识按真实后端返回业务码
        if (path === '/api/picture/get/vo' && req.method === 'GET') {
          const id = Number(url.searchParams.get('id'))
          const found = GALLERY.find((picture) => picture.id === id)
          if (!found) {
            send({ code: 40400, message: '图片不存在', data: null })
            return
          }
          send({ code: 0, message: 'ok', data: toDetail(found) })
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

        // 个人空间（VDS-37）与团队空间（VDS-40）：详情、空间内作品与按颜色搜图
        if (
          path === '/api/space/get/vo' &&
          req.method === 'GET' &&
          (MOCK_SPACE_ENABLED || MOCK_TEAM_ENABLED)
        ) {
          const id = Number(url.searchParams.get('id'))
          const team = MOCK_TEAM_ENABLED
            ? mockTeamSpaces.find((space) => space.id === id)
            : undefined
          if (team) {
            send({ code: 0, message: 'ok', data: team })
            return
          }
          if (MOCK_SPACE_ENABLED && id === MOCK_SPACE_ID) {
            send({ code: 0, message: 'ok', data: MOCK_SPACE })
            return
          }
          send({ code: 40400, message: '空间不存在', data: null })
          return
        }

        if (path === '/api/picture/search/color' && req.method === 'POST' && MOCK_SPACE_ENABLED) {
          void readBody(req).then(() => {
            // 颜色相似度不在 mock 里计算：给一份固定的子集，只验证版式与筛选状态
            const records = MOCK_SPACE_PICTURES.filter((_, index) => index % 3 === 0).map(
              toSpaceRecord,
            )
            send({ code: 0, message: 'ok', data: records })
          })
          return
        }

        if (path === '/api/space/list/level' && req.method === 'GET' && MOCK_SPACE_ENABLED) {
          send({ code: 0, message: 'ok', data: MOCK_SPACE_LEVELS })
          return
        }

        if (
          path.startsWith('/api/space/analyze/') &&
          req.method === 'POST' &&
          (MOCK_SPACE_ENABLED || MOCK_TEAM_ENABLED)
        ) {
          void readBody(req).then((raw) => {
            try {
              const { spaceId, timeDimension, queryAll, queryPublic } = JSON.parse(raw || '{}')
              if (queryAll || queryPublic || path.endsWith('/rank')) {
                send({ code: 40101, message: '无权限', data: null })
                return
              }
              const id = Number(spaceId)
              const space =
                MOCK_SPACE_ENABLED && id === MOCK_SPACE_ID
                  ? MOCK_SPACE
                  : MOCK_TEAM_ENABLED
                    ? mockTeamSpaces.find((team) => team.id === id)
                    : undefined
              if (!space) {
                send({ code: 40400, message: '空间不存在', data: null })
                return
              }
              const data = mockSpaceAnalysis(path.split('/').at(-1) ?? '', space, timeDimension)
              send(
                data === undefined
                  ? { code: 40000, message: '不支持的分析类型', data: null }
                  : { code: 0, message: 'ok', data },
              )
            } catch {
              send({ code: 40000, message: '请求参数错误', data: null })
            }
          })
          return
        }

        // 团队空间（VDS-40）：成员列表 / 我的团队 / 角色调整 / 移除成员
        const teamSpaceUserRoute = [
          '/api/spaceUser/list',
          '/api/spaceUser/list/my',
          '/api/spaceUser/edit',
          '/api/spaceUser/delete',
        ].includes(path)

        if (MOCK_TEAM_ENABLED && teamSpaceUserRoute && req.method === 'POST') {
          void readBody(req).then((raw) => {
            let body: { id?: number; spaceId?: number; spaceRole?: string } = {}
            try {
              body = raw ? JSON.parse(raw) : {}
            } catch {
              body = {}
            }
            if (path === '/api/spaceUser/list') {
              const rows = mockTeamMembers.filter(
                (member) => member.spaceId === Number(body.spaceId),
              )
              send({ code: 0, message: 'ok', data: rows })
              return
            }
            if (path === '/api/spaceUser/list/my') {
              const rows = mockTeamMembers
                .filter((member) => member.userId === '1')
                .map((member) => ({
                  ...member,
                  space: mockTeamSpaces.find((space) => space.id === member.spaceId),
                }))
              send({ code: 0, message: 'ok', data: rows })
              return
            }
            if (path === '/api/spaceUser/edit') {
              const member = mockTeamMembers.find((item) => item.id === Number(body.id))
              if (!member) {
                send({ code: 40400, message: '成员不存在', data: null })
                return
              }
              if (!['viewer', 'editor', 'admin'].includes(body.spaceRole ?? '')) {
                send({ code: 40000, message: '空间角色不合法', data: null })
                return
              }
              member.spaceRole = body.spaceRole as string
              send({ code: 0, message: 'ok', data: true })
              return
            }
            const index = mockTeamMembers.findIndex((item) => item.id === Number(body.id))
            if (index < 0) {
              send({ code: 40400, message: '成员不存在', data: null })
              return
            }
            mockTeamMembers.splice(index, 1)
            send({ code: 0, message: 'ok', data: true })
          })
          return
        }

        // 团队改名：同时改用户中心空间列表里的同一条，切页后名字保持一致
        if (MOCK_TEAM_ENABLED && path === '/api/space/edit' && req.method === 'POST') {
          void readBody(req).then((raw) => {
            let body: { id?: number; spaceName?: string } = {}
            try {
              body = raw ? JSON.parse(raw) : {}
            } catch {
              body = {}
            }
            const target = mockTeamSpaces.find((space) => space.id === Number(body.id))
            const name = (body.spaceName ?? '').trim()
            if (!target) {
              send({ code: 40400, message: '空间不存在', data: null })
              return
            }
            if (!name || name.length > 30) {
              send({ code: 40000, message: '空间名称长度必须在 1 到 30 之间', data: null })
              return
            }
            target.spaceName = name
            const listed = MOCK_USER_SPACES.find((space) => space.id === target.id)
            if (listed) listed.spaceName = name
            send({ code: 0, message: 'ok', data: true })
          })
          return
        }

        if (path === '/api/picture/list/page/vo' && req.method === 'POST') {
          void readBody(req).then((raw) => {
            let query: {
              current?: number
              pageSize?: number
              searchText?: string
              name?: string
              category?: string
              spaceId?: number
              sortField?: string
              sortOrder?: string
            } = {}
            try {
              query = raw ? JSON.parse(raw) : {}
            } catch {
              query = {}
            }
            const current = Math.max(1, Number(query.current) || 1)
            const pageSize = Math.max(1, Number(query.pageSize) || 24)
            if (pageSize > 30) {
              send({ code: 40000, message: '请求参数错误', data: null })
              return
            }

            const requestedSpaceId = Number(query.spaceId)
            const spacePictures =
              MOCK_SPACE_ENABLED && requestedSpaceId === MOCK_SPACE_ID
                ? MOCK_SPACE_PICTURES
                : MOCK_TEAM_ENABLED
                  ? teamPicturesOf(requestedSpaceId)
                  : []

            if (spacePictures.length) {
              const keyword = (query.name ?? query.searchText ?? '').trim().toLowerCase()
              const rows = spacePictures.filter((picture) => {
                if (query.category && picture.category !== query.category) return false
                if (!keyword) return true
                return `${picture.name} ${picture.introduction} ${picture.tags.join(' ')}`
                  .toLowerCase()
                  .includes(keyword)
              })
              if (query.sortField === 'name') {
                rows.sort((a, b) => a.name.localeCompare(b.name, 'zh'))
              } else {
                // createTime 随 id 增大而变早：id 升序 = 最近上传
                rows.sort((a, b) => (query.sortOrder === 'ascend' ? b.id - a.id : a.id - b.id))
              }
              send({
                code: 0,
                message: 'ok',
                data: {
                  records: rows
                    .slice((current - 1) * pageSize, current * pageSize)
                    .map((picture) => ({ ...toRecord(picture), spaceId: requestedSpaceId })),
                  total: rows.length,
                  current,
                  size: pageSize,
                },
              })
              return
            }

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

        // 认证页（VDS-38）：登录与注册都只回业务错误，文案取自后端真实校验
        if (path === '/api/user/login' && req.method === 'POST' && MOCK_AUTH_ENABLED) {
          void readBody(req).then(() => send({ code: 40000, message: '用户密码错误', data: null }))
          return
        }

        if (path === '/api/user/register' && req.method === 'POST' && MOCK_AUTH_ENABLED) {
          void readBody(req).then(() => send({ code: 40000, message: '账号重复', data: null }))
          return
        }

        // 用户中心（VDS-39）：资料、统计、最近上传、空间列表与 AI 偏好
        if (MOCK_USER_ENABLED && path === '/api/user/picture/stats' && req.method === 'GET') {
          const uploadCount = MOCK_USER_PICTURES.length
          const reviewPassCount = uploadCount - 3
          send({
            code: 0,
            message: 'ok',
            data: {
              uploadCount,
              reviewPassCount,
              reviewPassRate: Number(((reviewPassCount * 100) / uploadCount).toFixed(2)),
              // 后端该字段恒为 0（收藏列表暂无实现），页面不展示
              likeCount: 0,
            },
          })
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/user/picture/recent' && req.method === 'GET') {
          const count = Math.min(50, Math.max(1, Number(url.searchParams.get('count')) || 6))
          send({ code: 0, message: 'ok', data: MOCK_USER_PICTURES.slice(0, count) })
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/space/list/page/vo' && req.method === 'POST') {
          void readBody(req).then(() =>
            send({
              code: 0,
              message: 'ok',
              data: {
                records: MOCK_USER_SPACES,
                total: MOCK_USER_SPACES.length,
                current: 1,
                size: MOCK_USER_SPACES.length,
              },
            }),
          )
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/user/update' && req.method === 'POST') {
          void readBody(req).then((raw) => {
            try {
              const body = JSON.parse(raw || '{}') as { userName?: string; userProfile?: string }
              if (typeof body.userName === 'string') MOCK_USER.userName = body.userName
              if (typeof body.userProfile === 'string') MOCK_USER.userProfile = body.userProfile
            } catch {
              // 保持原值
            }
            send({ code: 0, message: 'ok', data: true })
          })
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/user/avatar/upload' && req.method === 'POST') {
          void readBody(req).then(() => {
            // 与真实后端一致：上传成功后重新拉登录态就能拿到新头像
            MOCK_USER.userAvatar = imageUrl(GALLERY[4])
            send({ code: 0, message: 'ok', data: MOCK_USER.userAvatar })
          })
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/agent/preference' && req.method === 'GET') {
          send({ code: 0, message: 'ok', data: mockPreferenceView() })
          return
        }

        if (
          MOCK_USER_ENABLED &&
          path === '/api/agent/preference/auto-learn' &&
          req.method === 'POST'
        ) {
          void readBody(req).then((raw) => {
            try {
              const body = JSON.parse(raw || '{}') as { enabled?: boolean }
              mockPreference.autoLearn = Boolean(body.enabled)
            } catch {
              // 保持原值
            }
            send({ code: 0, message: 'ok', data: mockPreferenceView() })
          })
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/agent/preference/update' && req.method === 'POST') {
          void readBody(req).then((raw) => {
            try {
              const body = JSON.parse(raw || '{}') as {
                explicit?: Record<string, unknown>
              }
              const explicit = body.explicit ?? {}
              const asList = (value: unknown) =>
                Array.isArray(value) ? value.map(String) : ([] as string[])
              mockPreference.explicit = {
                liked_styles: asList(explicit['liked_styles']),
                disliked_styles: asList(explicit['disliked_styles']),
                liked_colors: asList(explicit['liked_colors']),
                notes: typeof explicit['notes'] === 'string' ? explicit['notes'] : '',
              }
            } catch {
              // 保持原值
            }
            send({ code: 0, message: 'ok', data: mockPreferenceView() })
          })
          return
        }

        if (MOCK_USER_ENABLED && path === '/api/agent/preference/clear' && req.method === 'POST') {
          mockPreference.autoLearn = false
          mockPreference.explicit = {
            liked_styles: [],
            disliked_styles: [],
            liked_colors: [],
            notes: '',
          }
          mockPreference.learned = { liked_styles: [], disliked_styles: [], liked_colors: [] }
          mockPreference.feedbackHistory = []
          send({ code: 0, message: 'ok', data: mockPreferenceView() })
          return
        }

        // 未登录状态与真实后端一致：HTTP 200 + 业务码 40100，不伪造登录态。
        // 详情页（VDS-34）被路由守卫要求登录，只有显式设置 VDS34_MOCK_LOGIN=1 时
        // 才返回一个 mock 用户，用于在登录态下看详情页版式；默认仍是匿名。
        if (path === '/api/user/get/login' && req.method === 'GET') {
          if (MOCK_USER_ENABLED) {
            send({ code: 0, message: 'ok', data: { ...MOCK_USER } })
            return
          }
          if (MOCK_LOGIN_ENABLED) {
            send({
              code: 0,
              message: 'ok',
              data: {
                id: '1',
                userName: '林深',
                userAccount: 'linshen',
                userAvatar: '',
                userRole: 'user',
              },
            })
            return
          }
          send({ code: 40100, message: '未登录', data: null })
          return
        }

        // mock 登录态没有真实会话，页头查团队空间会被真实后端拒绝（403），
        // 报错与页面无关但会污染控制台；登录态下直接给空列表
        if (path === '/api/spaceUser/list/my' && req.method === 'POST' && MOCK_LOGIN_ENABLED) {
          void readBody(req).then(() => send({ code: 0, message: 'ok', data: [] }))
          return
        }

        // 我的空间列表同理：mock 会话在真实后端没有空间数据，给空分页
        if (path === '/api/space/list/page/vo' && req.method === 'POST' && MOCK_LOGIN_ENABLED) {
          void readBody(req).then(() =>
            send({
              code: 0,
              message: 'ok',
              data: { records: [], total: 0, current: 1, size: 10 },
            }),
          )
          return
        }

        // SpaceMind 演示会话（VDS-36）：只用于版式截图，生成结果仍走真实图片缓存。
        // 未显式打开 VDS36_MOCK_CHAT=1 时不生效，正常开发仍打真实接口。
        if (MOCK_CHAT_ENABLED && path === '/api/agent/sessions' && req.method === 'GET') {
          send({ code: 0, message: 'ok', data: [DEMO_SESSION] })
          return
        }

        if (MOCK_CHAT_ENABLED && path.startsWith('/api/agent/history/') && req.method === 'GET') {
          send({
            code: 0,
            message: 'ok',
            data: { messages: DEMO_MESSAGES, hasMore: false, nextCursor: null },
          })
          return
        }

        if (MOCK_CHAT_ENABLED && path.startsWith('/api/agent/recovery/') && req.method === 'GET') {
          send({ code: 0, message: 'ok', data: null })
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
