import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { flatten } from '../lib/catalog.mjs'
import { checkPair, summarizeIssues } from '../lib/checks.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const repo = execFileSync('git', ['-C', config.repo, 'rev-parse', 'HEAD'],
  { encoding: 'utf8' }).trim()
const oldRef = process.argv[2] || '526e4e6f1c8'
const showJson = (ref, path) => flatten(JSON.parse(
  execFileSync('git', ['-C', config.repo, 'show', `${ref}:${path}`],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })))

for (const [label, dir] of [
  ['desktop', config.desktopCatalog],
  ['mobile', config.mobileCatalog],
]) {
  const needPath = join(root, 'reports', `needs-translation-${label}.json`)
  const need = JSON.parse(readFileSync(needPath, 'utf8'))
  const oldEn = showJson(oldRef, `${dir}/en.json`)
  const tm = flatten(JSON.parse(readFileSync(join(root, config.tmDir, `${label}.zh-Hant.json`), 'utf8')))

  // 英文原文 → 既有繁中譯文（來自舊 en + TM）
  const phrase = new Map()
  for (const [key, english] of oldEn) {
    const zh = tm.get(key)
    if (zh && !phrase.has(english)) phrase.set(english, zh)
  }

  const suggest = {}
  const fresh = {}
  for (const [key, english] of Object.entries(need)) {
    if (phrase.has(english)) suggest[key] = phrase.get(english)
    else fresh[key] = english
  }

  const en = showJson(repo, `${dir}/en.json`)
  const zh = flatten(JSON.parse(readFileSync(join(config.repo, dir, 'zh-Hant.json'), 'utf8')))
  const issues = checkPair(en, zh, config)

  console.log(`\n=== ${label} ===`)
  console.log(`待譯 ${Object.keys(need).length}：可沿用舊譯 ${Object.keys(suggest).length}、需新譯 ${Object.keys(fresh).length}`)
  console.log('驗證問題:', issues.length, summarizeIssues(issues))
  for (const i of issues) console.log(`  [${i.type}] ${i.key}: ${i.detail}`)

  for (const [name, data] of [['suggest', suggest], ['fresh', fresh]]) {
    const p = join(root, 'reports', `${name}-${label}.json`)
    const sorted = Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(p, JSON.stringify(sorted, null, 2) + '\n', 'utf8')
    console.log(`  → ${p}`)
  }
}
