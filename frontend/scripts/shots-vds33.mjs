// VDS-33 Explore 截图与度量：先 `VDS33_MOCK=1 npm run dev -- --port 5176`，
// 再 `BASE_URL=http://localhost:5176 node scripts/shots-vds33.mjs`
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:5176'
const OUT = path.resolve('../docs/design/ds3/evidence/vds33')
mkdirSync(OUT, { recursive: true })

const errors = []
const results = {}
const browser = await chromium.launch({ executablePath: CHROME, headless: true })

for (const theme of ['pop', 'aurora']) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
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

  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(`${theme}: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${theme}: ${m.text()}`)
  })

  await page.goto(`${BASE}/explore`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.explore-card', { timeout: 30000 })
  // 等骨架全部换成图片，避免截图里一半是占位块
  await page
    .waitForFunction(() => document.querySelectorAll('.vs-image-card__skeleton').length === 0, {
      timeout: 25000,
    })
    .catch(() => {})
  await page.waitForTimeout(600)

  await page.screenshot({ path: path.join(OUT, `explore-desktop-${theme}.png`) })

  results[theme] = await page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
      }
    }
    const card = document.querySelector('.explore-card .vs-image-card')
    const cardStyle = card ? getComputedStyle(card) : null
    const search = document.querySelector('.explore-search')
    const searchStyle = search ? getComputedStyle(search) : null
    const firstCard = document.querySelector('.explore-card')?.getBoundingClientRect()
    const columns = [...document.querySelectorAll('.explore-column')]
    const firstColumnCards = columns[0] ? [...columns[0].querySelectorAll('.explore-card')] : []
    const gap =
      firstColumnCards.length > 1
        ? Math.round(
            firstColumnCards[1].getBoundingClientRect().top -
              firstColumnCards[0].getBoundingClientRect().bottom,
          )
        : null
    return {
      firstCardTop: firstCard ? Math.round(firstCard.top) : null,
      search: rect('.explore-search'),
      searchRadius: searchStyle?.borderTopLeftRadius,
      searchBg: searchStyle?.backgroundColor,
      cardRadius: cardStyle?.borderTopLeftRadius,
      cardWidth: cardStyle ? Math.round(parseFloat(cardStyle.width)) : null,
      columnGap: gap,
      columns: columns.length,
      cards: document.querySelectorAll('.explore-card').length,
      images: document.querySelectorAll('.vs-image-card__img').length,
      skeletons: document.querySelectorAll('.vs-image-card__skeleton').length,
      toolbarHeight: rect('.explore-toolbar')?.h ?? null,
      countLabel: document.querySelector('.explore-count')?.textContent?.trim() ?? null,
      mockBadge: document.querySelector('#vds33-mock-badge')?.textContent?.trim() ?? null,
      h1: document.querySelector('h1')?.textContent?.trim() ?? null,
      firstCardTitle:
        document.querySelector('.explore-card__link')?.getAttribute('aria-label') ?? null,
      horizontalOverflow: document.documentElement.scrollWidth - window.innerWidth,
    }
  })

  await context.close()
}

// 参考稿 vs 实际：两张图各自缩到 1200px 宽，纵向排列
const compareHtml = `<!doctype html><html><body style="margin:0;background:#141218;font-family:system-ui,'Microsoft YaHei',sans-serif">
<p style="margin:0;padding:16px 24px 8px;color:#f4f1ea;font-size:15px">参考稿 · docs/design/ds3/references/pages/02-explore.png</p>
<img src="${pathToFileURL(path.resolve('../docs/design/ds3/references/pages/02-explore.png')).href}" style="display:block;width:1200px;margin:0 auto">
<p style="margin:0;padding:24px 24px 8px;color:#f4f1ea;font-size:15px">实际 · Explore 1440×900 · 紫漾</p>
<img src="${pathToFileURL(path.join(OUT, 'explore-desktop-pop.png')).href}" style="display:block;width:1200px;margin:0 auto 24px">
</body></html>`

const comparePath = path.join(OUT, 'explore-compare.html')
const { writeFileSync } = await import('node:fs')
writeFileSync(comparePath, compareHtml, 'utf8')

const compareContext = await browser.newContext({
  viewport: { width: 1248, height: 900 },
  deviceScaleFactor: 1,
})
const comparePage = await compareContext.newPage()
await comparePage.goto(pathToFileURL(comparePath).href, { waitUntil: 'load' })
await comparePage.screenshot({ path: path.join(OUT, 'explore-compare.png'), fullPage: true })
await compareContext.close()
await browser.close()

console.log(JSON.stringify({ results, errors }, null, 2))
