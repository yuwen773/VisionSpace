// Gate B 登录后页面截图采集：种子用户登录后逐页截图（双主题 × 双视口）。
// 由 GateBScreenshotIT 在隔离验收环境中调用；产物落到调用方给定的 artifacts 目录。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { startHttpEntry } from './fixture-server.mjs'

const [backendPort, ownerAccount, spaceId, publicPictureId, artifacts] = process.argv.slice(2)
assert.ok(backendPort && ownerAccount && spaceId && publicPictureId && artifacts, 'isolated fixture arguments required')
const server = await startHttpEntry(`http://127.0.0.1:${backendPort}`)
await server.listen()
const origin = `http://127.0.0.1:${server.port}`
fs.mkdirSync(artifacts, { recursive: true })
const browser = await chromium.launch({ headless: true })

async function offlinePage(options = {}) {
  const context = await browser.newContext(options)
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.(com|cn)\//,
    (route) => route.fulfill({ contentType: 'text/css', body: '' }))
  return context
}

async function post(page, pathname, body) {
  return page.evaluate(async ({ pathname, body }) => {
    const token = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('VS_CSRF='))
    const response = await fetch(`/api${pathname}`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token ? decodeURIComponent(token.slice(8)) : '' },
      body: JSON.stringify(body),
    })
    return response.json()
  }, { pathname, body })
}

const pages = [
  { name: 'explore', path: '/explore' },
  { name: 'detail', path: `/picture/${publicPictureId}` },
  { name: 'myspace', path: '/my_space' },
  { name: 'space', path: `/space/${spaceId}` },
  { name: 'agent', path: '/agent' },
  { name: 'usercenter', path: '/user/center' },
  { name: 'admin', path: '/admin/dashboard' },
]
const viewports = [
  { label: '1440', width: 1440, height: 900 },
  { label: '390', width: 390, height: 844 },
]

try {
  for (const theme of ['pop', 'aurora']) {
    for (const vp of viewports) {
      const context = await offlinePage({ viewport: { width: vp.width, height: vp.height } })
      await context.addInitScript((t) => localStorage.setItem('ycloud-theme', t), theme)
      const page = await context.newPage()
      await page.goto(`${origin}/user/login`, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(800)
      const login = await post(page, '/user/login', { userAccount: ownerAccount, userPassword: 'acceptance-password' })
      assert.equal(login.code, 0, `login failed: ${JSON.stringify(login)}`)
      for (const entry of pages) {
        await page.goto(`${origin}${entry.path}`, { waitUntil: 'domcontentloaded' }).catch(() => {})
        await page.waitForTimeout(1500)
        const file = path.join(artifacts, `${entry.name}-${vp.label}-${theme}.png`)
        await page.screenshot({ path: file, animations: 'disabled' })
        console.log('captured', file)
      }
      await context.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}
