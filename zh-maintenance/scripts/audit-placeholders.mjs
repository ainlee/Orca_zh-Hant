import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { flatten } from '../lib/catalog.mjs'

const repo = 'orca-zh'
const pairs = [
  ['desktop', join(repo, 'src/renderer/src/i18n/locales')],
  ['mobile', join(repo, 'mobile/src/i18n/locales')],
]

const placeholderRe = /\{\{[^}]+\}\}/g
const tagRe = /<\/?[a-zA-Z][^>]*>/g

let problems = 0
for (const [label, dir] of pairs) {
  const en = flatten(JSON.parse(readFileSync(join(dir, 'en.json'), 'utf8')))
  const zh = flatten(JSON.parse(readFileSync(join(dir, 'zh-Hant.json'), 'utf8')))
  for (const [key, enText] of en) {
    const zhText = zh.get(key)
    if (zhText === undefined) {
      console.log(`[${label}] MISSING ${key}`)
      problems++
      continue
    }
    const enPh = (enText.match(placeholderRe) ?? []).sort().join(',')
    const zhPh = (zhText.match(placeholderRe) ?? []).sort().join(',')
    if (enPh !== zhPh) {
      console.log(`[${label}] PLACEHOLDER ${key}\n  EN ${enPh}\n  ZH ${zhPh}`)
      problems++
    }
    const enTag = (enText.match(tagRe) ?? []).sort().join(',')
    const zhTag = (zhText.match(tagRe) ?? []).sort().join(',')
    if (enTag !== zhTag) {
      console.log(`[${label}] TAG ${key}\n  EN ${enTag}\n  ZH ${zhTag}`)
      problems++
    }
  }
  for (const key of zh.keys()) {
    if (!en.has(key)) {
      console.log(`[${label}] EXTRA ${key}`)
      problems++
    }
  }
  console.log(`[${label}] en=${en.size} zh=${zh.size}`)
}
console.log(problems ? `問題 ${problems}` : '全部通過')
