import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readCatalog, writeCatalog } from '../lib/catalog.mjs'
import { loadTM, saveTM, mergeCatalogs } from '../lib/tm.mjs'
import { checkPair, summarizeIssues } from '../lib/checks.mjs'
import * as up from '../lib/upstream.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const noFetch = process.argv.includes('--no-fetch')
const doCommit = process.argv.includes('--commit')

const dirtyPaths = up.dirtyPaths(config)
const blocking = dirtyPaths.filter((p) => !p.endsWith('/zh-Hant.json'))
if (blocking.length) {
  console.error('repo 有非語系檔的未提交變更，請先處理再 rebase：', blocking.join(', '))
  process.exit(1)
}

if (!noFetch) {
  console.log('抓取上游...', up.fetchUpstream(config) || '完成')
}
console.log('上游 commit:', up.upstreamCommit(config))

// 先合併上游程式碼，確保 inline default 與 en.json 一致
if (!up.isMerged(config)) {
  console.log('\n合併上游 main（連同程式碼）...')
  const out = up.mergeUpstream(config)
  console.log(out)
  if (up.inMerge(config)) {
    console.log('合併衝突：以官方版本為基底，稍後再用 TM 重寫語系。')
    for (const dir of [config.desktopCatalog, config.mobileCatalog]) {
      for (const name of ['en.json', 'zh-Hant.json']) {
        up.checkoutTheirs(config, `${dir}/${name}`)
      }
    }
    const leftover = up.unmergedPaths(config)
    if (leftover.length) {
      up.abortMerge(config)
      console.error('還有非語系檔的合併衝突，已中止合併，請手動處理：', leftover.join(', '))
      process.exit(1)
    }
  }
}

const reportsDir = join(root, 'reports')
mkdirSync(reportsDir, { recursive: true })

let totalMissing = 0
let totalIssues = 0

for (const [label, dir] of [
  ['desktop', config.desktopCatalog],
  ['mobile', config.mobileCatalog],
]) {
  const en = readCatalog(join(config.repo, dir), 'en')
  const upstreamZh = readCatalog(join(config.repo, dir), 'zh-Hant')
  const tmPath = join(root, config.tmDir, `${label}.zh-Hant.json`)
  const tm = loadTM(tmPath)

  const { merged, needsTranslation, from } = mergeCatalogs({ en, tm, upstreamZh, currentZh: new Map() })
  writeCatalog(join(config.repo, dir, 'zh-Hant.json'), merged)
  // 保留舊 TM 中目前不在 en.json 的譯文，未來版本可能重新引入
  saveTM(tmPath, new Map([...tm, ...merged]))

  const reportPath = join(reportsDir, `needs-translation-${label}.json`)
  writeFileSync(reportPath, JSON.stringify(Object.fromEntries(needsTranslation), null, 2) + '\n', 'utf8')

  const issues = checkPair(en, merged, config)
  totalMissing += needsTranslation.size
  totalIssues += issues.length

  console.log(`\n=== ${label} ===`)
  console.log(`英文鍵=${en.size} 合併後=${merged.size} 來源: TM=${from.tm} 官方=${from.upstream} 待譯=${from.missing}`)
  console.log(`驗證問題: ${issues.length}`, summarizeIssues(issues))
  if (issues.length) for (const i of issues.slice(0, 20)) console.log(`  [${i.type}] ${i.key}: ${i.detail}`)
  console.log(`待譯清單: ${reportPath}`)
}

if (up.inMerge(config)) {
  up.commitAll(config, `合併上游 ${config.upstreamBranch}@${up.upstreamCommit(config)} 並套用繁中譯文`)
  console.log('\n合併衝突已解決並提交。')
} else if (doCommit && totalMissing === 0 && totalIssues === 0) {
  const msg = `同步上游 ${config.upstreamBranch}@${up.upstreamCommit(config)} 的繁中語系`
  up.commitAll(config, msg)
  console.log('\n已提交。')
} else if (doCommit) {
  console.log('\n有待譯或驗證問題，未提交。')
}

console.log(`\n完成：待譯 ${totalMissing} 鍵，驗證問題 ${totalIssues} 項。`)
if (totalMissing || totalIssues) process.exitCode = 2
