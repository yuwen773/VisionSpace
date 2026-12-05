import opticalRibbonLight from './optical-ribbon-light.webp'
import opticalRibbonDark from './optical-ribbon-dark.webp'
import platePeaks from './plate-peaks.webp'
import plateSilk from './plate-silk.webp'
import plateArch from './plate-arch.webp'
import plateIris from './plate-iris.webp'
import plateOcean from './plate-ocean.webp'

export interface BrandPlateAsset {
  id: string
  src: string
  width: number
  height: number
}

/** DS3 预渲染静态光学光带（浅色紫漾 / 深色极光） */
export const DS3_OPTICAL_RIBBON = {
  light: { src: opticalRibbonLight, width: 1376, height: 768 },
  dark: { src: opticalRibbonDark, width: 1376, height: 768 },
} as const

/** 首页 5 张统一光感极简色调的品牌氛围卡（纯装饰，不冒充站内作品） */
export const LANDING_BRAND_PLATES: readonly BrandPlateAsset[] = [
  { id: 'peaks', src: platePeaks, width: 538, height: 720 },
  { id: 'silk', src: plateSilk, width: 538, height: 720 },
  { id: 'arch', src: plateArch, width: 538, height: 720 },
  { id: 'iris', src: plateIris, width: 640, height: 640 },
  { id: 'ocean', src: plateOcean, width: 720, height: 538 },
]

/** 注册/登录页两侧 4 张统一色调的品牌氛围卡（与首页共用同一视觉家族） */
export const AUTH_BRAND_PLATES: readonly BrandPlateAsset[] = [
  { id: 'peaks', src: platePeaks, width: 538, height: 720 },
  { id: 'silk', src: plateSilk, width: 538, height: 720 },
  { id: 'arch', src: plateArch, width: 538, height: 720 },
  { id: 'iris', src: plateIris, width: 640, height: 640 },
]
