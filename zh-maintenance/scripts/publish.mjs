import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const pub = config.publish
if (!pub?.repoUrl) {
  console.error('config.publish.repoUrl 未設定')
  process.exit(1)
}

const dryRun = process.argv.includes('--dry-run')
const branch = process.argv.find((a) => a.startsWith('--branch='))?.slice('--branch='.length) || pub.branch || 'i18n/zh-hant-coverage'
const baseBranch = pub.baseBranch || 'main'
const msg = process.argv.find((a) => a.startsWith('--message='))?.slice('--message='.length) || pub.commitMessage || '補齊桌面與行動版繁中翻譯缺漏'
const work = resolve(root, '.tmp-publish-zh-hant')

const run = (cmd, args, cwd, opts = {}) => {
  console.log('>', [cmd, ...args].join(' '))
  return execFileSync(cmd, args, { cwd, stdio: opts.capture ? 'pipe' : 'inherit', encoding: 'utf8', ...opts })
}

if (existsSync(work)) rmSync(work, { recursive: true, force: true })
mkdirSync(dirname(work), { recursive: true })

run('git', ['clone', '--depth=1', '--branch', baseBranch, pub.repoUrl, work], root)
try {
  run('git', ['checkout', '-B', branch, `origin/${baseBranch}`], work)
} catch {
  run('git', ['checkout', '-B', branch], work)
}

const mappings = [
  [join(config.repo, config.desktopCatalog, 'zh-Hant.json'), join(work, pub.desktopPath || 'src/renderer/src/i18n/locales/zh-Hant.json')],
  [join(config.repo, config.mobileCatalog, 'zh-Hant.json'), join(work, pub.mobilePath || 'mobile/src/i18n/locales/zh-Hant.json')],
]
if (pub.pluginLocalePath) {
  mappings.push([join(config.repo, config.desktopCatalog, 'zh-Hant.json'), join(work, pub.pluginLocalePath)])
}

for (const [src, dst] of mappings) {
  if (!existsSync(src)) {
    console.error('找不到來源檔:', src)
    process.exit(1)
  }
  mkdirSync(dirname(dst), { recursive: true })
  cpSync(src, dst)
  console.log('複製', src, '->', dst)
}

run('git', ['add', ...mappings.map(([, dst]) => dst)], work)
const status = run('git', ['status', '--short'], work, { capture: true }).trim()
if (!status) {
  console.log('沒有變更，不需要推送。')
  rmSync(work, { recursive: true, force: true })
  process.exit(0)
}
console.log(status)
run('git', ['commit', '-m', msg], work)

if (dryRun) {
  console.log('dry-run：已建立本機 commit，未推送。暫存目錄保留：', work)
  process.exit(0)
}

try {
  run('git', ['push', '-u', 'origin', branch], work)
} catch (e) {
  // 發佈分支以 zh-maintenance 產出的語系檔為準；遠端若有舊同名分支（歷史不同/已合併 PR），用 lease 強制更新。
  console.warn('一般 push 失敗，改用 --force-with-lease 更新發佈分支...')
  run('git', ['fetch', 'origin', branch], work)
  try {
    const remote = run('git', ['rev-parse', 'FETCH_HEAD'], work, { capture: true }).trim()
    run('git', ['push', '-u', 'origin', branch, `--force-with-lease=${branch}:${remote}`], work)
  } catch {
    run('git', ['push', '-u', 'origin', branch, '--force-with-lease'], work)
  }
}
rmSync(work, { recursive: true, force: true })
console.log('✅ 已推送到', pub.repoUrl, branch)
