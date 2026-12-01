import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { loadTM, saveTM } from '../lib/tm.mjs'
import { discoverInstalled } from '../lib/installed.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
const path = join(root, config.tmDir, 'desktop.zh-Hant.json')
const tm = loadTM(path)
const installed = discoverInstalled(config).catalog
let added = 0
for (const [k, v] of installed) {
  if (!tm.has(k)) { tm.set(k, v); added++ }
}
saveTM(path, tm)
console.log(`回復安裝版專有鍵 ${added} 筆，TM 共 ${tm.size} 鍵`)
