// VDS-32 截图与外壳度量：需要先 npm run dev，并设置 BASE_URL（默认 http://localhost:5173）
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:5173'
const OUT = path.resolve('../docs/design/ds3/evidence/vds32')
mkdirSync(OUT, { recursive: true })

const FAKE_USER = {
  id: 1,
  userAccount: 'liangY',
  userName: 'liangY',
  userAvatar: '',
  userRole: 'admin',
  userProfile: '探索不止',
}
const TEAM_SPACES = [
  { spaceId: 11, space: { spaceName: '产品设计组', spaceType: 1 } },
  { spaceId: 12, space: { spaceName: '素材归档', spaceType: 1 } },
]

const results = []
const errors = []

async function newPage(browser, { width, height, theme }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  })
  await context.addInitScript((t) => {
    localStorage.setItem('ycloud-theme', t)
    const style = document.createElement('style')
    style.textContent =
      '#__vue-devtools-container__, #vue-inspector-container, .vite-plugin-vue-devtools__trigger { display:none!important }'
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style))
  }, theme)

  // 只拦截真正的 /api 后端请求；/src/api/*.ts 这类模块请求必须放行
  const isApi = (url) => {
    const { pathname } = new URL(url)
    return pathname.startsWith('/api/')
  }
  await context.route(isApi, (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname.startsWith('/api/user/get/login')) {
      return route.fulfill({ json: { code: 0, data: FAKE_USER, message: 'ok' } })
    }
    if (pathname.startsWith('/api/spaceUser/list/my')) {
      return route.fulfill({ json: { code: 0, data: TEAM_SPACES, message: 'ok' } })
    }
    return route.fulfill({ json: { code: 0, data: null, message: 'mock' } })
  })

  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(`${theme} ${width}: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${theme} ${width}: ${m.text()}`)
  })
  return { context, page }
}

async function measure(page) {
  return page.evaluate(() => {
    const bar = document.querySelector('.app-header__bar')
    const header = document.querySelector('.app-header')
    const bottom = document.querySelector('.bottom-nav')
    const layout = document.querySelector('#basicLayout')
    const styles = (el) => (el ? getComputedStyle(el) : null)
    const barStyle = styles(bar)
    const headerStyle = styles(header)
    const activeLink = document.querySelector('.nav-link.is-active, .bottom-nav__item.is-active')
    return {
      barHeight: barStyle?.height,
      barRadius: barStyle?.borderTopLeftRadius,
      barBg: barStyle?.backgroundColor,
      headerOffset: header ? header.getBoundingClientRect().height : 0,
      headerTop: headerStyle?.position,
      bottomNavVisible: bottom ? styles(bottom).display !== 'none' : false,
      bottomNavRect: bottom ? bottom.getBoundingClientRect().toJSON() : null,
      activeBg: activeLink ? getComputedStyle(activeLink).backgroundColor : null,
      activeColor: activeLink ? getComputedStyle(activeLink).color : null,
      themeClass: document.documentElement.className,
      dataTheme: document.documentElement.getAttribute('data-theme'),
      horizontalOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      canvasBg: layout ? styles(layout).backgroundColor : null,
      headerVarOffset: getComputedStyle(
        document.querySelector('#basicLayout') || document.documentElement,
      )
        .getPropertyValue('--shell-header-offset')
        .trim(),
    }
  })
}

const shot = async (page, name, opts = {}) => {
  await page.screenshot({ path: path.join(OUT, name), ...opts })
  results.push(name)
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true })

/* ---------- 桌面 ---------- */
for (const theme of ['pop', 'aurora']) {
  {
    const { context, page } = await newPage(browser, { width: 1440, height: 900, theme })
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    await shot(page, `01-${theme}-desktop-landing.png`)
    results.push({ [`measure-landing-${theme}`]: await measure(page) })
    await context.close()
  }
  {
    const { context, page } = await newPage(browser, { width: 1440, height: 900, theme })
    await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    await shot(page, `02-${theme}-desktop-explore.png`)
    results.push({ [`measure-explore-${theme}`]: await measure(page) })

    // 空间下拉
    await page.evaluate(() => {
      const trigger = document.querySelector('.nav-link--trigger')
      trigger?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      trigger?.click()
    })
    await page.waitForTimeout(500)
    await shot(page, `03-${theme}-desktop-space-menu.png`)
    await context.close()
  }
}

/* ---------- 平板边界 768 ---------- */
{
  const { context, page } = await newPage(browser, { width: 768, height: 1024, theme: 'pop' })
  await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await shot(page, '04-pop-tablet-768-explore.png')
  results.push({ 'measure-tablet-768': await measure(page) })
  await context.close()
}

/* ---------- 移动端 ---------- */
for (const theme of ['pop', 'aurora']) {
  const { context, page } = await newPage(browser, { width: 390, height: 844, theme })
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await shot(page, `05-${theme}-mobile-390-landing.png`)
  results.push({ [`measure-mobile-landing-${theme}`]: await measure(page) })

  await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  await shot(page, `06-${theme}-mobile-390-explore.png`)
  results.push({ [`measure-mobile-explore-${theme}`]: await measure(page) })

  if (theme === 'pop') {
    // 抽屉
    await page.evaluate(() => document.querySelector('.app-header__drawer-trigger')?.click())
    await page.waitForTimeout(500)
    await shot(page, '07-pop-mobile-drawer.png')
    // 抽屉内键盘焦点
    await page.keyboard.press('Tab')
    await page.waitForTimeout(150)
    const focusInfo = await page.evaluate(() => {
      const el = document.activeElement
      const s = el ? getComputedStyle(el) : null
      return {
        tag: el?.tagName,
        cls: el?.className,
        outline: s?.outlineStyle,
        width: s?.outlineWidth,
      }
    })
    results.push({ 'drawer-focus': focusInfo })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const afterEsc = await page.evaluate(() => ({
      drawerOpen: Boolean(document.querySelector('.ant-drawer-open')),
      active: document.activeElement?.className,
    }))
    results.push({ 'drawer-esc': afterEsc })
  }
  await context.close()
}

/* ---------- 320 窄屏 + 全屏路由 ---------- */
{
  const { context, page } = await newPage(browser, { width: 320, height: 700, theme: 'pop' })
  await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await shot(page, '08-pop-mobile-320-explore.png')
  results.push({ 'measure-mobile-320': await measure(page) })
  await context.close()
}
{
  const { context, page } = await newPage(browser, { width: 390, height: 844, theme: 'aurora' })
  await page.goto(`${BASE}/agent`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  await shot(page, '09-aurora-mobile-agent-fullscreen.png')
  results.push({ 'measure-agent-mobile': await measure(page) })
  await context.close()
}

await browser.close()

console.log(JSON.stringify({ shots: results, errors }, null, 2))
