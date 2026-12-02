#!/usr/bin/env node
/**
 * 自動化發版流程（對齊指定官方版本號）。
 * 使用方式（在 zh-maintenance 目錄）：
 *   node scripts/release-orchestrator.mjs --version 1.4.284
 * 可選：
 *   --no-fetch        不 fetch upstream（沿用現有 fetch 結果）
 *   --skip-push       只做到本地 commit/tag，不 push（除非你手動 push）
 *   --publish-branch <name>  覆寫 publish 分支（預設用 config.publish.branch）
 *
 * 行為：
 * - 若 Orca_zh-Hant 上已存在 v<version> tag（remote），直接結束（不重複）。
 * - 執行 rebase（可能合併 orca-zh/upstream），有缺鍵或驗證問題會停止並輸出 reports 路徑，需補 TM 後重跑。
 * - 執行 check，必須通過。
 * - publish 語系到 Orca_zh-Hant i18n 分支，合併進 main，改版號、打 tag、push。
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))

const args = process.argv.slice(2)
function getArg(name) {
  const i = args.indexOf(name)
  if (i >= 0 && args[i + 1]) return args[i + 1]
  const pref = args.find((a) => a.startsWith(name + '='))
  if (pref) return pref.slice(name.length + 1)
  return undefined
}
const hasFlag = (name) => args.includes(name)

function resolveZhHantRepoRoot() {
  // zh-maintenance 的上一層就是 Orca_zh-Hant
  return dirname(root)
}

const orcaZh = config.repo
const zhHantRepo = resolveZhHantRepoRoot()

const targetVersion = getArg('--version')
if (!targetVersion || !/^\d+\.\d+\.\d+$/.test(targetVersion)) {
  console.error('錯誤：必須提供 --version X.Y.Z（例如 --version 1.4.284）')
  process.exit(2)
}

const noFetch = hasFlag('--no-fetch')
const skipPush = hasFlag('--skip-push')
const publishBranchOverride = getArg('--publish-branch')

function run(cmd, cmdArgs, cwd, opts = {}) {
  const label = [cmd, ...cmdArgs].join(' ')
  if (!opts.silent) console.log('\n$', label)
  try {
    const out = execFileSync(cmd, cmdArgs, {
      cwd,
      encoding: 'utf8',
      stdio: opts.capture ? 'pipe' : 'inherit',
      maxBuffer: 128 * 1024 * 1024,
      shell: process.platform === 'win32' && (cmd === 'npm' || cmd === 'npx'),
    })
    return opts.capture ? String(out).trim() : ''
  } catch (err) {
    if (opts.allowFail) return opts.capture ? String(err.stdout ?? '').trim() : ''
    throw err
  }
}

function runCapture(cmd, cmdArgs, cwd) {
  return run(cmd, cmdArgs, cwd, { capture: true, silent: true })
}

function git(cwd, args, opts = {}) {
  return run('git', args, cwd, opts)
}

function gitCapture(cwd, args) {
  return runCapture('git', args, cwd)
}

function logStep(title) {
  console.log('\n' + '='.repeat(72))
  console.log(title)
  console.log('='.repeat(72))
}

// ---------- Step 0: 檢查是否已發版 ----------
logStep(`Step 0：檢查 Orca_zh-Hant 是否已是 v${targetVersion}`)
const pluginJsonPath = join(zhHantRepo, 'orca-plugin.json')
if (!existsSync(pluginJsonPath)) {
  console.error('找不到', pluginJsonPath)
  process.exit(1)
}
const pluginJson = JSON.parse(readFileSync(pluginJsonPath, 'utf8'))
console.log('目前 orca-plugin.json.version =', pluginJson.version)

let remoteHasTag = false
try {
  const tags = gitCapture(zhHantRepo, ['ls-remote', '--tags', 'origin', `refs/tags/v${targetVersion}`])
  remoteHasTag = tags.includes(`refs/tags/v${targetVersion}`)
} catch (e) {
  console.warn('檢查 remote tag 失敗（可能無網路），改用本地 tag 檢查：', e.message)
}
let localHasTag = false
try {
  const localTags = gitCapture(zhHantRepo, ['tag', '-l', `v${targetVersion}`])
  localHasTag = localTags.split(/\r?\n/).map(s => s.trim()).includes(`v${targetVersion}`)
} catch { /* ignore */ }

if (pluginJson.version === targetVersion && (remoteHasTag || localHasTag)) {
  console.log(`\n✅ 已存在 v${targetVersion}（plugin.version=${pluginJson.version}，tag 存在）。無需重複，流程結束。`)
  process.exit(0)
}
if (pluginJson.version === targetVersion && !remoteHasTag && !localHasTag) {
  console.log(`plugin.version 已是 ${targetVersion} 但未找到 tag，將補打 tag 並發版（若需要）。`)
} else {
  console.log(`需要發版到 v${targetVersion}（目前 plugin.version=${pluginJson.version}）。`)
}

// ---------- Step 1: orca-zh fetch + rebase ----------
logStep('Step 1：在 orca-zh 同步上游並執行 rebase（產生/更新語系與 TM）')
const rebaseArgs = ['scripts/rebase.mjs']
if (noFetch) rebaseArgs.push('--no-fetch')

try {
  const rebaseScript = join(zhHantRepo, 'zh-maintenance', 'scripts', 'rebase.mjs')
  run('node', [rebaseScript, ...(noFetch ? ['--no-fetch'] : [])], zhHantRepo)
} catch (err) {
  console.error('\n❌ rebase 失敗。')
  console.error('常見原因：')
  console.error('  - orca-zh 有非語系檔未提交（需先處理）')
  console.error('  - 合併出現非 zh-Hant.json 的衝突（高危，需人工處理）')
  console.error('  - 有缺鍵/驗證問題：請查看 zh-maintenance/reports/needs-translation-*.json，補齊 zh-maintenance/tm/*.json 後重跑此指令。')
  process.exit(1)
}

// rebase.mjs 在有缺鍵或驗證問題時會設定 exitCode 2，但我們用 npm run rebase 包裝，需再檢查實際結果：
// 上面若 throw 表示非零退出；若沒有 throw，但 rebase 內部 exitCode 2，npm 也會回傳非零，所以上面會進 catch。
// 所以此處不會到達「有問題」狀態（已在 catch 處理）。若要更細判斷，可改為直接 node 呼叫並檢查 exit code。

logStep('Step 2：執行 check（必須通過）')
try {
  run('npm', ['run', 'check'], join(zhHantRepo, 'zh-maintenance'))
} catch (err) {
  console.error('\n❌ check 未通過，請修正後重跑。')
  process.exit(1)
}

// ---------- Step 3: 確認 orca-zh 語系變更已提交 ----------
logStep('Step 3：確認 orca-zh 工作區狀態')
const orcaZhStatus = gitCapture(orcaZh, ['status', '--short'])
if (orcaZhStatus) {
  console.log('orca-zh 尚有變更：\n' + orcaZhStatus)
  // 嘗試自動提交 zh-Hant 與 TM 相關（但 rebase 通常會處理 merge commit；若還有殘留，提示）
  console.warn('⚠️  orca-zh 有未提交變更。若為語系/TM 檔，請手動 commit 或檢查 rebase 流程；若為其他檔，請先處理。')
  // 不自動 commit 非預期變更
  const lines = orcaZhStatus.split(/\r?\n/).filter(Boolean)
  const bad = lines.filter((l) => {
    const p = l.slice(3).trim()
    return !(p.endsWith('zh-Hant.json') || p.includes('tm/') || p.startsWith('zh-maintenance/reports/'))
  })
  if (bad.length) {
    console.error('偵測到非語系/TM 的變更，停止：', bad)
    process.exit(1)
  }
  // 僅語系相關變更：嘗試提交
  console.log('嘗試提交 orca-zh 的語系/TM 變更…')
  try {
    git(orcaZh, ['add', '-A'])
    git(orcaZh, ['commit', '-m', `i18n(zh-Hant): 對齊上游語系並準備 v${targetVersion}`], { allowFail: true })
  } catch (e) {
    console.warn('提交或無需提交：', e.message)
  }
} else {
  console.log('orca-zh 工作區乾淨。')
}

// ---------- Step 4: publish 到 Orca_zh-Hant（i18n 分支） ----------
logStep('Step 4：發佈語系檔到 Orca_zh-Hant（publish.mjs）')
const pubArgs = ['scripts/publish.mjs']
if (publishBranchOverride) pubArgs.push(`--branch=${publishBranchOverride}`)
try {
  const pubScript = join(zhHantRepo, 'zh-maintenance', 'scripts', 'publish.mjs')
  run('node', [pubScript], zhHantRepo)
} catch (err) {
  console.error('\n❌ publish 失敗，請檢查網路與權限。')
  process.exit(1)
}

// ---------- Step 5: 在 Orca_zh-Hant main 合併 i18n 分支、改版號、tag、push ----------
logStep('Step 5：在 Orca_zh-Hant 更新 main、設定版本、打 tag 並 push')
const pubBranch = publishBranchOverride || config.publish?.branch || 'i18n/zh-hant-coverage'

git(zhHantRepo, ['fetch', 'origin'])
// 確保在 main
const curBranch = gitCapture(zhHantRepo, ['branch', '--show-current'])
if (curBranch !== 'main') {
  git(zhHantRepo, ['checkout', 'main'])
}
git(zhHantRepo, ['pull', '--ff-only', 'origin', 'main'], { allowFail: true })

// merge i18n branch
try {
  git(zhHantRepo, ['merge', '--no-ff', `origin/${pubBranch}`, '-m', `chore: 同步 ${pubBranch}（對齊 ${targetVersion}）`])
} catch (err) {
  console.error('\n❌ 合併 origin/' + pubBranch + ' 到 main 失敗，可能有衝突，需手動處理。')
  process.exit(1)
}

// 更新 orca-plugin.json
const pj = JSON.parse(readFileSync(pluginJsonPath, 'utf8'))
if (pj.version !== targetVersion) {
  pj.version = targetVersion
  writeFileSync(pluginJsonPath, JSON.stringify(pj, null, 2) + '\n', 'utf8')
  git(zhHantRepo, ['add', 'orca-plugin.json'])
  git(zhHantRepo, ['commit', '-m', `chore: 版本對齊官方 ${targetVersion} 並發版`])
  console.log(`已更新 orca-plugin.json -> ${targetVersion} 並 commit。`)
} else {
  console.log(`orca-plugin.json 已是 ${targetVersion}，略過版本 commit。`)
}

// tag
const tagName = `v${targetVersion}`
const existingLocalTag = gitCapture(zhHantRepo, ['tag', '-l', tagName]).trim()
if (!existingLocalTag) {
  git(zhHantRepo, ['tag', '-a', tagName, '-m', `chore: 版本對齊官方 ${targetVersion}`])
  console.log(`已建立 tag ${tagName}。`)
} else {
  console.log(`tag ${tagName} 已存在，略過建立。`)
}

if (skipPush) {
  console.log('\n⚠️ --skip-push 已設定，未 push。請手動執行：')
  console.log(`  cd "${zhHantRepo}"`)
  console.log('  git push origin main')
  console.log(`  git push origin ${tagName}`)
  process.exit(0)
}

// push
git(zhHantRepo, ['push', 'origin', 'main'])
try {
  git(zhHantRepo, ['push', 'origin', tagName])
} catch (err) {
  console.error(`\n❌ push tag ${tagName} 失敗（可能已存在於 remote 且指向不同 commit）。請檢查。`)
  process.exit(1)
}

logStep('完成')
console.log(`✅ 已完成：對齊官方 ${targetVersion}，已 push main 與 tag ${tagName}。`)
console.log('社群目錄會依規則掃描 main 上的 version 與對應 tag 更新。')
