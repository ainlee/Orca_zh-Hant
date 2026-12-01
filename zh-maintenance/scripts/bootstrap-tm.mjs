import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readCatalog } from '../lib/catalog.mjs'
import { saveTM } from '../lib/tm.mjs'
import { discoverInstalled } from '../lib/installed.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))

let installed = new Map()
try { installed = discoverInstalled(config).catalog } catch { /* 正式版可能未安裝 */ }

for (const [label, dir] of [
  ['desktop', config.desktopCatalog],
  ['mobile', config.mobileCatalog],
]) {
  const zh = readCatalog(join(config.repo, dir), 'zh-Hant')
  const merged = new Map(label === 'desktop' ? [...installed, ...zh] : zh)
  const path = join(root, config.tmDir, `${label}.zh-Hant.json`)
  saveTM(path, merged)
  console.log(`${label}: 寫入 ${merged.size} 鍵 → ${path}`)
}
