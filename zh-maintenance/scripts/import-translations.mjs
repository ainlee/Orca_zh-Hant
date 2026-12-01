import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { loadTM, saveTM } from '../lib/tm.mjs'
import { placeholders } from '../lib/catalog.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const file = process.argv[2]
if (!file) {
  console.error('用法: node scripts/import-translations.mjs <translations/xxx.json>')
  process.exit(1)
}
const translations = JSON.parse(readFileSync(file, 'utf8'))
let failed = false

for (const label of ['desktop', 'mobile']) {
  const needPath = join(root, 'reports', `needs-translation-${label}.json`)
  const need = JSON.parse(readFileSync(needPath, 'utf8'))
  const given = translations[label] ?? {}
  const tmPath = join(root, config.tmDir, `${label}.zh-Hant.json`)
  const tm = loadTM(tmPath)

  for (const key of Object.keys(need)) {
    if (!given[key]) {
      console.log(`⚠ ${label} 未翻譯: ${key}`)
      failed = true
      continue
    }
    const ep = placeholders(need[key])
    const zp = placeholders(given[key])
    if (JSON.stringify(ep) !== JSON.stringify(zp)) {
      console.log(`⚠ ${label} 佔位符不一致: ${key} (${ep} vs ${zp})`)
      failed = true
      continue
    }
    tm.set(key, given[key])
  }
  const extraKeys = Object.keys(given).filter((k) => !(k in need))
  if (extraKeys.length) console.log(`${label} 非待譯鍵但一併寫入: ${extraKeys.length} 筆`)

  saveTM(tmPath, tm)
  console.log(`${label}: TM 更新為 ${tm.size} 鍵`)
}

if (failed) {
  console.error('\n有未完成項目，仍已寫入可用譯文。')
  process.exitCode = 1
} else {
  console.log('\n✅ 譯文已全部匯入')
}
