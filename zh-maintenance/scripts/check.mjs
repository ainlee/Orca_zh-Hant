import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readCatalog } from '../lib/catalog.mjs'
import { checkPair, summarizeIssues } from '../lib/checks.mjs'
import { discoverInstalled } from '../lib/installed.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
let failed = false

for (const [label, dir] of [
  ['桌面', config.desktopCatalog],
  ['行動', config.mobileCatalog],
]) {
  const en = readCatalog(join(config.repo, dir), 'en')
  const zh = readCatalog(join(config.repo, dir), 'zh-Hant')
  const issues = checkPair(en, zh, config)
  console.log(`${label}: en=${en.size} zh=${zh.size} 問題=${issues.length}`, summarizeIssues(issues))
  for (const i of issues.slice(0, 30)) console.log(`  [${i.type}] ${i.key}: ${i.detail}`)
  if (issues.length) failed = true
}

try {
  const inst = discoverInstalled(config)
  const issues = checkPair(inst.catalog, inst.catalog, config, { allowExtra: true })
  console.log(`\n安裝版簡體掃描: 鍵=${inst.catalog.size} 問題=${issues.length}`, summarizeIssues(issues))
  for (const i of issues.slice(0, 20)) console.log(`  [${i.type}] ${i.key}: ${i.detail}`)
} catch (err) {
  console.log('\n安裝版掃描略過:', err.message)
}

if (failed) process.exitCode = 1
else console.log('\n✅ 檢查通過')
