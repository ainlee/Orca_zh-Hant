import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readCatalog } from '../lib/catalog.mjs'
import { loadTM } from '../lib/tm.mjs'
import { discoverInstalled, buildPatch, backupInstalled, clearCache, closeApp, launchApp } from '../lib/installed.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const noRestart = process.argv.includes('--no-restart')
const dryRun = process.argv.includes('--dry-run')
const allowGrow = process.argv.includes('--allow-grow')

const repoZh = readCatalog(join(config.repo, config.desktopCatalog), 'zh-Hant')
const tm = loadTM(join(root, config.tmDir, 'desktop.zh-Hant.json'))
const installed = discoverInstalled(config)
const { buf, union, padding, grown } = buildPatch(installed.buf, installed.catalog, repoZh, tm, { allowGrow })

let changed = 0
let fromTm = 0
let fromInstalled = 0
for (const [k, installedValue] of installed.catalog) {
  const v = union.get(k)
  if (v !== installedValue) changed++
  if (v === repoZh.get(k)) continue
  if (v === tm.get(k)) fromTm++
  else fromInstalled++
}

console.log('=== 套用到正式安裝版 ===')
console.log('語系檔:', installed.path)
console.log(`repo 譯文=${repoZh.size} 安裝版鍵=${installed.catalog.size} 套用後=${union.size}`)
console.log(`需更新=${changed}（TM 補回=${fromTm}、保留官方=${fromInstalled}）`)
console.log(`補空白=${padding} bytes，寫入大小=${buf.length} bytes（原 ${installed.size} bytes）${grown ? ' ⚠ 檔案變大' : ''}`)

if (dryRun) {
  console.log(`\n--dry-run，未寫入。`)
  process.exit(0)
}
if (Buffer.compare(installed.buf, buf) === 0) {
  console.log('\n內容已相同，無須寫入。')
  process.exit(0)
}
if (grown) {
  console.log('\n⚠ 注意：語系檔大小改變，請確認升級後仍正常顯示（建議先保留備份）。')
}

const backup = backupInstalled(installed.path, join(root, 'backups'))
console.log('備份:', backup)
writeFileSync(installed.path, buf)
console.log('已寫入語系檔。')

if (!noRestart) {
  console.log('\n關閉正式版...')
  const closed = closeApp(config)
  console.log('關閉結果:', JSON.stringify(closed))
  const cache = clearCache(config)
  console.log('清快取:', JSON.stringify(cache))
  if (cache.skipped.length) console.log('  (略過：' + cache.skipped.join(', ') + '，可能仍被其他程序占用)')
  const pid = launchApp(config)
  console.log('已重新啟動 pid=' + pid)
  console.log('請確認 Orca 視窗已出現，並檢查「設定 > 一般」是否為繁中。')
} else {
  const cache = clearCache(config)
  console.log('清快取:', JSON.stringify(cache))
  console.log('\n已跳過重啟，請自行關閉並重開 Orca 讓語系生效。')
}
