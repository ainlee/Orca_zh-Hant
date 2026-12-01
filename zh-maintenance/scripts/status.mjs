import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readCatalog } from '../lib/catalog.mjs'
import { loadTM } from '../lib/tm.mjs'
import { discoverInstalled, installedSummary } from '../lib/installed.mjs'
import * as up from '../lib/upstream.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))

console.log('=== Orca 繁中維護現況 ===')
console.log('分支:', up.currentBranch(config), up.isDirty(config) ? '(有未提交變更)' : '(乾淨)')
console.log('上游:', up.upstreamCommit(config))

const repoZh = new Map()
for (const [label, dir] of [
  ['桌面', config.desktopCatalog],
  ['行動', config.mobileCatalog],
]) {
  const en = readCatalog(join(config.repo, dir), 'en')
  const zh = readCatalog(join(config.repo, dir), 'zh-Hant')
  if (label === '桌面') for (const [k, v] of zh) repoZh.set(k, v)
  const missing = [...en.keys()].filter((k) => !zh.has(k)).length
  const extra = [...zh.keys()].filter((k) => !en.has(k)).length
  console.log(`${label}: en=${en.size} zh=${zh.size} 缺鍵=${missing} 多餘鍵=${extra}`)
}

for (const label of ['desktop', 'mobile']) {
  const tm = loadTM(join(root, config.tmDir, `${label}.zh-Hant.json`))
  console.log(`翻譯記憶庫(${label}):`, tm.size, '鍵')
}

try {
  const inst = installedSummary(config)
  console.log('\n--- 正式安裝版 ---')
  console.log('版本:', inst.version)
  console.log('語系檔:', inst.path)
  console.log('大小:', inst.size, 'bytes / 鍵數:', inst.keys)
  const full = discoverInstalled(config)
  const onlyInstalled = [...full.catalog.keys()].filter((k) => !repoZh.has(k))
  const notInstalled = [...repoZh.keys()].filter((k) => !full.catalog.has(k))
  console.log('僅安裝版有（官方中文，TM 保留）:', onlyInstalled.length, '鍵')
  console.log('新版鍵（目前安裝版程式碼還沒用到）:', notInstalled.length, '鍵')
  if (notInstalled.length) console.log('  範例:', notInstalled.slice(0, 8).join(', '))
} catch (err) {
  console.log('\n正式安裝版:', err.message)
}
