// 把 VDS-33 dev mock 用到的图片缓存到 frontend/.vds33-images/（不进版本库）。
// 用法：cd frontend && node scripts/cache-vds33-images.mjs
// 走系统 curl（会读取 HTTP(S)_PROXY），失败时保留已缓存的文件并返回非零。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const source = readFileSync(path.join(root, 'vds33-mock.ts'), 'utf8')
const outDir = path.join(root, '.vds33-images')
mkdirSync(outDir, { recursive: true })

// 从 mock 数据里取比例，保证缓存图的裁剪比例与卡片占位一致
const entries = [...source.matchAll(/picWidth: (\d+),\s*picHeight: (\d+),\s*seed: '([^']+)'/g)].map(
  (m) => ({ width: Number(m[1]), height: Number(m[2]), seed: m[3] }),
)

const TARGET_WIDTH = 900
let failed = 0

for (const entry of entries) {
  const target = path.join(outDir, `${entry.seed}.jpg`)
  if (existsSync(target) && statSync(target).size > 1024) continue
  const height = Math.round((TARGET_WIDTH * entry.height) / entry.width)
  const url = `https://picsum.photos/seed/${entry.seed}/${TARGET_WIDTH}/${height}`
  try {
    execFileSync('curl', ['-fsSL', '--max-time', '40', '-o', target, url], { stdio: 'pipe' })
  } catch {
    failed += 1
    console.warn(`failed: ${entry.seed}`)
  }
}

console.log(`cached ${entries.length - failed}/${entries.length} -> ${outDir}`)
process.exit(failed > 0 ? 1 : 0)
