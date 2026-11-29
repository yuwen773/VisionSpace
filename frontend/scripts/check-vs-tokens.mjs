/**
 * DS3 语义令牌自检（本地工具，不是 CI 门禁）。
 *
 *   npm run check:vs-tokens
 *
 * 检查三件事，任何一项失败都以非零码退出：
 * 1. 两套主题定义的主题级 --vs-* 名称集合完全一致（同一份语义契约）。
 * 2. DESIGN.md 里 colors.light / colors.dark 的每个角色，在 vs-tokens.css 里
 *    都有同名映射且十六进制值一致（数值可追溯到唯一数值源）。
 * 3. 源码里引用的每个 --vs-* 都在 vs-tokens.css 里有定义（不产生悬空引用）。
 *
 * 只支持 DESIGN.md 当前的 YAML 结构（缩进为 2 的空格层级 + 十六进制颜色），
 * 结构变了会直接报错，而不是静默放行。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const repoRoot = path.resolve(frontendRoot, '..')
const tokensFile = path.join(frontendRoot, 'src/styles/vs-tokens.css')
const designFile = path.join(repoRoot, 'DESIGN.md')

const errors = []
const fail = (msg) => errors.push(msg)

// ---------- 1. 解析 vs-tokens.css ----------
const css = fs.readFileSync(tokensFile, 'utf8')

const blockOf = (selector) => {
  const i = css.indexOf(selector)
  if (i === -1) throw new Error(`vs-tokens.css 里找不到选择器：${selector}`)
  const start = css.indexOf('{', i)
  let depth = 0
  let end = start
  for (; end < css.length; end += 1) {
    if (css[end] === '{') depth += 1
    else if (css[end] === '}') {
      depth -= 1
      if (depth === 0) break
    }
  }
  return css.slice(start, end)
}

const decls = (block) => {
  const map = new Map()
  for (const m of block.matchAll(/(--vs-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    map.set(m[1], m[2].trim())
  }
  return map
}

const rootTokens = decls(blockOf(':root {'))
const popTokens = decls(blockOf('.theme-pop,'))
const auroraTokens = decls(blockOf('.theme-aurora,'))

const allDefined = new Set([...rootTokens.keys(), ...popTokens.keys(), ...auroraTokens.keys()])

// ---------- 2. 两套主题的契约一致性 ----------
const popKeys = [...popTokens.keys()].sort()
const auroraKeys = [...auroraTokens.keys()].sort()
const missingInAurora = popKeys.filter((k) => !auroraTokens.has(k))
const missingInPop = auroraKeys.filter((k) => !popTokens.has(k))
if (missingInAurora.length) fail(`极光主题缺少主题级令牌：${missingInAurora.join(', ')}`)
if (missingInPop.length) fail(`紫漾主题缺少主题级令牌：${missingInPop.join(', ')}`)

// ---------- 3. 与 DESIGN.md 的数值对齐 ----------
const design = fs.readFileSync(designFile, 'utf8')
const yaml = design.split('---')[1] ?? ''
if (!yaml.includes('colors:')) throw new Error('DESIGN.md 里没有找到 YAML frontmatter 的 colors 段')

const colorRoles = {}
let section = null
for (const line of yaml.split('\n')) {
  const top = line.match(/^  (light|dark):\s*$/)
  if (top) {
    section = top[1]
    colorRoles[section] = {}
    continue
  }
  if (/^  \S/.test(line) && !top) {
    // 退回到其它顶层键（typography / rounded / spacing ...）
    section = null
    continue
  }
  if (!section) continue
  const kv = line.match(/^    ([a-z-]+):\s*'(#[0-9a-fA-F]{6})'\s*$/)
  if (kv) colorRoles[section][kv[1]] = kv[2].toLowerCase()
}

if (!colorRoles.light || !colorRoles.dark)
  throw new Error('DESIGN.md 的 colors.light / colors.dark 解析失败')

const ROLE_TO_TOKEN = {
  canvas: '--vs-canvas',
  surface: '--vs-surface',
  raised: '--vs-raised',
  ink: '--vs-ink',
  muted: '--vs-ink-muted',
  placeholder: '--vs-ink-placeholder',
  rule: '--vs-rule',
  'control-border': '--vs-control-border',
  accent: '--vs-accent',
  'accent-hover': '--vs-accent-hover',
  'accent-pressed': '--vs-accent-pressed',
  'accent-soft': '--vs-accent-soft',
  'on-accent': '--vs-ink-on-accent',
  focus: '--vs-focus',
  success: '--vs-success',
  warning: '--vs-warning',
  danger: '--vs-danger',
  info: '--vs-info',
}

for (const [theme, roles] of Object.entries(colorRoles)) {
  const block = theme === 'light' ? popTokens : auroraTokens
  for (const [role, value] of Object.entries(roles)) {
    const token = ROLE_TO_TOKEN[role]
    if (!token) {
      fail(`DESIGN.md 的 ${theme}.${role} 没有对应的 --vs-* 映射（子系统遗漏）`)
      continue
    }
    const actual = block.get(token)
    if (!actual) {
      fail(`${theme} 主题缺少 ${token}（对应 ${theme}.${role}）`)
      continue
    }
    if (actual.toLowerCase() !== value) {
      fail(`${theme}.${role}：DESIGN.md 为 ${value}，${token} 为 ${actual}`)
    }
  }
  // 反向：设计稿里没有的角色也要求登记映射，避免漏抄
  for (const role of Object.keys(roles)) {
    if (!(role in ROLE_TO_TOKEN)) fail(`未登记的 DESIGN.md 颜色角色：${theme}.${role}`)
  }
}

// ---------- 4. 悬空引用检查 ----------
const srcRoot = path.join(frontendRoot, 'src')
const walk = (dir) => {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(p))
    else if (/\.(css|vue)$/.test(entry.name)) out.push(p)
  }
  return out
}

const referenced = new Set()
for (const file of walk(srcRoot)) {
  const text = fs.readFileSync(file, 'utf8')
  for (const m of text.matchAll(/var\((--vs-[a-z0-9-]+)/g)) referenced.add(m[1])
}

// 模板拼接的引用（如 var(--vs-radius-${level})）只能检查前缀是否有定义
const isDynamic = (name) => name.endsWith('-')
const dynamic = [...referenced].filter(isDynamic)
const dangling = [...referenced].filter((name) => !isDynamic(name) && !allDefined.has(name)).sort()
if (dangling.length) fail(`源码引用了未定义的令牌：${dangling.join(', ')}`)

for (const name of dynamic) {
  const prefix = name.slice(0, -1)
  if (![...allDefined].some((defined) => defined.startsWith(prefix))) {
    fail(`动态令牌前缀没有对应的定义：${prefix}*`)
  }
}

// ---------- 输出 ----------
const summary = {
  root: rootTokens.size,
  'theme-pop': popTokens.size,
  'theme-aurora': auroraTokens.size,
  referenced: referenced.size,
}

if (errors.length) {
  console.error('✗ DS3 令牌自检失败：')
  for (const e of errors) console.error('  -', e)
  console.error('\n统计：', summary)
  process.exit(1)
}

console.log('✓ DS3 令牌自检通过')
console.log('  定义：', summary)
console.log(
  `  DESIGN.md 角色覆盖：light ${Object.keys(colorRoles.light).length} / dark ${Object.keys(colorRoles.dark).length}`,
)
