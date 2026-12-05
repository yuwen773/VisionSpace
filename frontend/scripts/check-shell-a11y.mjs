// VDS-32 外壳可访问性与对比度核对：需要先 npm run dev，并设置 BASE_URL（默认 http://localhost:5173）
import { chromium } from 'playwright-core'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:5173'
const FAKE_USER = { id: 1, userAccount: 'liangY', userRole: 'admin', userAvatar: '' }

const browser = await chromium.launch({ executablePath: CHROME, headless: true })

const mk = async (theme, width, height) => {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'zh-CN' })
  await context.addInitScript((t) => localStorage.setItem('ycloud-theme', t), theme)
  await context.route(
    (url) => new URL(url).pathname.startsWith('/api/'),
    (route) => {
      const p = new URL(route.request().url()).pathname
      if (p.startsWith('/api/user/get/login'))
        return route.fulfill({ json: { code: 0, data: FAKE_USER, message: 'ok' } })
      return route.fulfill({ json: { code: 0, data: [], message: 'mock' } })
    },
  )
  const page = await context.newPage()
  return { context, page }
}

const parseRgb = (s) => (s.match(/[\d.]+/g) || []).map(Number)
const lum = ([r, g, b]) => {
  const f = (c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}
const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const out = {}

for (const theme of ['pop', 'aurora']) {
  /* ---------- 桌面：焦点环、对比度 ---------- */
  {
    const { context, page } = await mk(theme, 1440, 900)
    await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)

    // 键盘进入导航
    await page.evaluate(() => document.querySelector('.app-header__brand')?.focus())
    await page.keyboard.press('Tab')
    const focus = await page.evaluate(() => {
      const el = document.activeElement
      const s = getComputedStyle(el)
      return {
        text: el?.textContent?.trim(),
        outlineStyle: s.outlineStyle,
        outlineWidth: s.outlineWidth,
        outlineColor: s.outlineColor,
        outlineOffset: s.outlineOffset,
      }
    })
    out[`${theme}-focus`] = focus

    // 采样导航条底色（取条内空白处）与其上文字色
    const colors = await page.evaluate(() => {
      const bar = document.querySelector('.app-header__bar')
      const muted = document.querySelector('.nav-link:not(.is-active)')
      const active = document.querySelector('.nav-link.is-active')
      const rect = bar.getBoundingClientRect()
      return {
        barRect: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
        mutedColor: getComputedStyle(muted).color,
        activeColor: getComputedStyle(active).color,
        activeBg: getComputedStyle(active).backgroundColor,
        barBg: getComputedStyle(bar).backgroundColor,
      }
    })

    // 用页面像素平均色代替 color(srgb ...) 解析
    const buf = await page.screenshot({
      clip: { x: 700, y: 20, width: 120, height: 30 },
      type: 'png',
    })
    const sampled = await page.evaluate(async (b64) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + b64
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(0, 0, c.width, c.height).data
      let r = 0,
        g = 0,
        bl = 0
      for (let i = 0; i < d.length; i += 4) {
        r += d[i]
        g += d[i + 1]
        bl += d[i + 2]
      }
      const n = d.length / 4
      return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)]
    }, buf.toString('base64'))

    const mutedRgb = parseRgb(colors.mutedColor)
    const activeRgb = parseRgb(colors.activeColor)
    const activeBgRgb = parseRgb(colors.activeBg)
    out[`${theme}-contrast`] = {
      barSampled: sampled,
      mutedColor: colors.mutedColor,
      mutedVsBar: +ratio(mutedRgb, sampled).toFixed(2),
      activeColor: colors.activeColor,
      activeBg: colors.activeBg,
      activeVsActiveBg: +ratio(activeRgb, activeBgRgb).toFixed(2),
      activeVsBar: +ratio(activeRgb, sampled).toFixed(2),
    }

    // 空间下拉的键盘路径：Enter 打开、Esc 关闭
    await page.evaluate(() => document.querySelector('.nav-link--trigger')?.focus())
    await page.keyboard.press('Enter')
    await page.waitForTimeout(400)
    const menuOpen = await page.evaluate(() =>
      [...document.querySelectorAll('.ant-dropdown')].some(
        (el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0,
      ),
    )
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    const menuClosed = await page.evaluate(
      () =>
        ![...document.querySelectorAll('.ant-dropdown')].some(
          (el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0,
        ),
    )
    const focusBack = await page.evaluate(() =>
      document.activeElement?.className?.includes('nav-link--trigger'),
    )
    out[`${theme}-space-menu-keyboard`] = {
      openedByEnter: menuOpen,
      closedByEsc: menuClosed,
      focusOnTrigger: focusBack,
    }
    await context.close()
  }

  /* ---------- 移动端：底部导航尺寸、焦点、与内容的关系 ---------- */
  {
    const { context, page } = await mk(theme, 390, 844)
    await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)

    const info = await page.evaluate(() => {
      const nav = document.querySelector('.bottom-nav')
      const items = [...document.querySelectorAll('.bottom-nav__item')].map((el) => {
        const r = el.getBoundingClientRect()
        return { label: el.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) }
      })
      const layout = document.querySelector('#basicLayout')
      return {
        navHeight: Math.round(nav.getBoundingClientRect().height),
        items,
        bottomPadding: getComputedStyle(layout).paddingBottom,
        safeAreaApplied: getComputedStyle(nav).bottom,
      }
    })
    out[`${theme}-bottom-nav`] = info

    // 键盘可达：Tab 到第一个底部导航项
    await page.evaluate(() => document.querySelector('.bottom-nav__item')?.focus())
    const focusNav = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement)
      return { outline: `${s.outlineStyle} ${s.outlineWidth}`, offset: s.outlineOffset }
    })
    out[`${theme}-bottom-nav-focus`] = focusNav

    // 抽屉焦点归还（真实焦点后再点开）
    await page.evaluate(() => document.querySelector('.app-header__drawer-trigger')?.focus())
    await page.keyboard.press('Enter')
    await page.waitForTimeout(400)
    const opened = await page.evaluate(() => Boolean(document.querySelector('.ant-drawer-open')))
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    const returned = await page.evaluate(() => ({
      drawerOpen: Boolean(document.querySelector('.ant-drawer-open')),
      focused: document.activeElement?.className,
    }))
    out[`${theme}-drawer`] = { opened, ...returned }
    await context.close()
  }
}

await browser.close()
console.log(JSON.stringify(out, null, 2))
