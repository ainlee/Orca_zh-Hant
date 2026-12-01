import { existsSync, readFileSync, writeFileSync } from 'node:fs'

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function flatten(obj, prefix = '', out = new Map()) {
  if (typeof obj === 'string') {
    out.set(prefix, obj)
    return out
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out
  for (const [k, v] of Object.entries(obj)) {
    flatten(v, prefix ? `${prefix}.${k}` : k, out)
  }
  return out
}

export function unflatten(flatMap) {
  const root = {}
  for (const [key, value] of flatMap) {
    const parts = key.split('.')
    let cur = root
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]
      if (!cur[part] || typeof cur[part] !== 'object' || Array.isArray(cur[part])) {
        cur[part] = {}
      }
      cur = cur[part]
    }
    cur[parts.at(-1)] = value
  }
  return root
}

export function readCatalog(dir, locale = 'en') {
  return flatten(readJson(`${dir}/${locale}.json`))
}

export function writeCatalog(path, flatMap, { crlf = true } = {}) {
  if (existsSync(path)) crlf = readFileSync(path, 'utf8').includes('\r\n')
  let text = JSON.stringify(unflatten(flatMap), null, 2)
  if (crlf) text = text.replace(/\n/g, '\r\n')
  writeFileSync(path, text + (crlf ? '\r\n' : '\n'), 'utf8')
}

export function placeholders(text) {
  return [...String(text).matchAll(/\{\{[^}]+\}\}/g)].map((m) => m[0]).sort()
}

export function tags(text) {
  return [...String(text).matchAll(/<\/?([a-zA-Z][\w-]*)[^>]*>/g)].map((m) => m[0]).sort()
}

export function chineseChars(text) {
  return [...String(text).matchAll(/[\u4e00-\u9fff]/g)].map((m) => m[0])
}
