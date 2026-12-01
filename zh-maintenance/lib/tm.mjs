import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { flatten } from './catalog.mjs'

export function loadTM(path) {
  if (!existsSync(path)) return new Map()
  return flatten(JSON.parse(readFileSync(path, 'utf8')))
}

export function saveTM(path, map) {
  mkdirSync(dirname(path), { recursive: true })
  const obj = {}
  for (const [k, v] of [...map].sort(([a], [b]) => a.localeCompare(b))) obj[k] = v
  writeFileSync(path, JSON.stringify(obj, null, 2) + '\n', 'utf8')
}

/**
 * 以新版英文為骨架合併：
 *   1. 翻譯記憶庫（我們校過的譯文）優先
 *   2. 官方新版 zh-Hant 其次
 *   3. 都沒有就列入待譯
 * 已不存在於英文來源的舊鍵會被捨棄。
 */
export function mergeCatalogs({ en, tm, upstreamZh, currentZh }) {
  const merged = new Map()
  const needsTranslation = new Map()
  const from = { tm: 0, upstream: 0, current: 0, missing: 0 }

  // 保留既有檔案的鍵順序，新鍵才附加在後面，避免產生全檔 diff
  const orderedKeys = [...new Set([...currentZh.keys(), ...en.keys()])]
  for (const key of orderedKeys) {
    if (!en.has(key)) continue
    const english = en.get(key)
    if (tm.has(key) && tm.get(key)) {
      merged.set(key, tm.get(key))
      from.tm++
    } else if (upstreamZh.has(key) && upstreamZh.get(key)) {
      merged.set(key, upstreamZh.get(key))
      from.upstream++
    } else if (currentZh.has(key) && currentZh.get(key)) {
      merged.set(key, currentZh.get(key))
      from.current++
    } else {
      needsTranslation.set(key, english)
      from.missing++
    }
  }

  return { merged, needsTranslation, from }
}
