// VDS-33 Explore 交互自检：搜索、分类、推荐切换、键盘与触摸入口。
import { chromium } from 'playwright-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:5176'
const errors = []

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  locale: 'zh-CN',
})
await context.addInitScript(() => {
  localStorage.setItem('ycloud-theme', 'pop')
  const style = document.createElement('style')
  style.textContent =
    '#__vue-devtools-container__, #vue-inspector-container, .vite-plugin-vue-devtools__trigger { display:none!important }'
  document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style))
})
const page = await context.newPage()
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`)
})

const steps = []
const snap = async (label) => {
  const state = await page.evaluate(() => ({
    count: document.querySelector('.explore-count')?.textContent?.trim(),
    cards: document.querySelectorAll('.explore-card').length,
    context: document.querySelector('.explore-context__label')?.textContent?.trim() ?? null,
    selectedChips: [...document.querySelectorAll('.vs-chip--selected')].map((el) =>
      el.textContent.trim(),
    ),
    firstTitle: document.querySelector('.explore-card__link')?.getAttribute('aria-label') ?? null,
  }))
  steps.push({ label, ...state })
}

await page.goto(`${BASE}/explore`, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.explore-card')
await snap('初始（推荐流）')

// 搜索：输入后提交
await page.fill('#explore-search', '光')
await page.press('#explore-search', 'Enter')
await page.waitForTimeout(600)
await snap('搜索「光」')

// 分类筛选
await page.fill('#explore-search', '')
await page.click('.explore-group:nth-of-type(2) .vs-chip:has-text("建筑")')
await page.waitForTimeout(600)
await snap('分类「建筑」')

// 回到推荐流
await page.click('.explore-group:nth-of-type(1) .vs-chip:has-text("最新")')
await page.waitForTimeout(600)
await snap('推荐方式「最新」')

// 键盘：Tab 到卡片链接并回车
await page.keyboard.press('Tab')
const focused = await page.evaluate(() => {
  const el = document.activeElement
  return { tag: el?.tagName, cls: el?.className, label: el?.getAttribute('aria-label') }
})
steps.push({ label: '键盘焦点', ...focused })

// 触摸设备（hover:none）下操作按钮常驻
const touchContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  locale: 'zh-CN',
})
const touchPage = await touchContext.newPage()
await touchPage.goto(`${BASE}/explore`, { waitUntil: 'domcontentloaded' })
await touchPage.waitForSelector('.explore-card')
await touchPage.waitForTimeout(800)
const touchState = await touchPage.evaluate(() => {
  const actions = document.querySelector('.vs-image-card__actions')
  const style = actions ? getComputedStyle(actions) : null
  const card = document.querySelector('.explore-card .vs-image-card')
  return {
    actionsOpacity: style?.opacity,
    actionsVisible: style?.opacity !== '0',
    columns: document.querySelectorAll('.explore-column').length,
    cardWidth: card ? Math.round(parseFloat(getComputedStyle(card).width)) : null,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }
})
steps.push({ label: '移动端 390（触屏）', ...touchState })
await touchPage.screenshot({ path: '../docs/design/ds3/evidence/vds33/explore-mobile-390-pop.png' })
await touchContext.close()

await browser.close()
console.log(JSON.stringify({ steps, errors }, null, 2))
