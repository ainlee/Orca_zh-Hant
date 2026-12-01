import { createRequire } from 'node:module'
import { placeholders, tags } from './catalog.mjs'

let converter
function getConverter(openccPath) {
  if (converter) return converter
  const require = createRequire(`${openccPath}/package.json`)
  const OpenCC = require('opencc-js').default ?? require('opencc-js')
  converter = OpenCC.Converter({ from: 'cn', to: 'tw' })
  return converter
}

export function checkPair(en, zh, config, { allowExtra = false } = {}) {
  const issues = []
  const exceptions = new Map(Object.entries(config.knownTagExceptions ?? {}))
  const ignoreSimplified = new Set(config.ignoreSimplifiedKeys ?? [])
  const legal = new Set(config.legalOpenccChars ?? [])
  let conv
  try { conv = getConverter(config.openccPath) } catch { conv = null }

  for (const [key, english] of en) {
    if (!zh.has(key)) {
      issues.push({ type: 'missing', key, detail: english })
      continue
    }
    const value = zh.get(key)
    if (typeof value !== 'string') {
      issues.push({ type: 'not-string', key, detail: String(value) })
      continue
    }
    if (exceptions.has(key)) {
      const [expectedEn, expectedZh] = exceptions.get(key)
      if (english === expectedEn && value === expectedZh) continue
    }
    const ep = placeholders(english)
    const zp = placeholders(value)
    if (JSON.stringify(ep) !== JSON.stringify(zp)) {
      issues.push({ type: 'placeholder', key, detail: `en=${ep.join(',')} zh=${zp.join(',')}` })
    }
    const et = tags(english)
    const zt = tags(value)
    const exempt = exceptions.has(key) &&
      JSON.stringify(et) === JSON.stringify(exceptions.get(key)[0]) &&
      JSON.stringify(zt) === JSON.stringify(exceptions.get(key)[1])
    if (!exempt && JSON.stringify(et) !== JSON.stringify(zt)) {
      issues.push({ type: 'tag', key, detail: `en=${et.join(',')} zh=${zt.join(',')}` })
    }
    if (conv && !ignoreSimplified.has(key)) {
      const converted = conv(value)
      const bad = [...new Set([...value].filter((ch, i) => ch !== converted[i] && /[\u4e00-\u9fff]/.test(ch) && !legal.has(ch)))]
      if (bad.length) issues.push({ type: 'simplified', key, detail: `${bad.join('')} :: ${value} → ${converted}` })
    }
  }

  if (!allowExtra) {
    for (const key of zh.keys()) {
      if (!en.has(key)) issues.push({ type: 'extra', key, detail: zh.get(key) })
    }
  }
  return issues
}

export function summarizeIssues(issues) {
  const byType = {}
  for (const i of issues) byType[i.type] = (byType[i.type] ?? 0) + 1
  return byType
}
