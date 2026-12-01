import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, rmSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { flatten, unflatten } from './catalog.mjs'

export function discoverInstalled(config) {
  const { resourcesDir, catalogGlob } = config.installedApp
  const dir = dirname(join(resourcesDir, catalogGlob))
  const pattern = new RegExp(`^${basename(catalogGlob).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\*', '.*')}$`)
  const files = readdirSync(dir).filter((f) => pattern.test(f))
  if (files.length !== 1) {
    throw new Error(`安裝版語系檔應恰好 1 個，實際找到 ${files.length} 個：${files.join(', ')} (${dir})`)
  }
  const path = join(dir, files[0])
  const buf = readFileSync(path)
  return { path, buf, catalog: flatten(JSON.parse(buf.toString('utf8'))), size: buf.length }
}

/**
 * 以「安裝版實際擁有的鍵集」為準，逐鍵套用譯文：
 *   repo 譯文 → TM（含安裝版專有鍵的官方中文）→ 安裝版原值
 * 這樣不會把安裝版程式碼根本不會用到的新版鍵塞進檔案，
 * 也不會遺漏官方隨安裝版附上、但 repo 還沒有的中文譯文。
 * minify 後補空白到完全等長（除非 --allow-grow）。
 */
export function buildPatch(installedBuf, installedCatalog, repoCatalog, tm = new Map(), { allowGrow = false } = {}) {
  const union = new Map()
  for (const [key, installedValue] of installedCatalog) {
    union.set(key, repoCatalog.get(key) ?? tm.get(key) ?? installedValue)
  }
  const json = Buffer.from(JSON.stringify(unflatten(union)), 'utf8')
  const target = installedBuf.length
  if (json.length > target && !allowGrow) {
    throw new Error(
      `新語系 ${json.length} bytes 超過原檔 ${target} bytes（多 ${json.length - target}）。` +
      `可加 --allow-grow 允許檔案變大，或等本體升級後再試。`
    )
  }
  const finalLength = Math.max(target, json.length)
  const padded = Buffer.concat([json, Buffer.alloc(finalLength - json.length, 0x20)])
  JSON.parse(padded.toString('utf8')) // 確保補空白後仍可解析
  return { buf: padded, union, padding: finalLength - json.length, grown: finalLength > target }
}

export function backupInstalled(path, backupsDir) {
  mkdirSync(backupsDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-')
  const target = join(backupsDir, `${stamp}-${basename(path)}`)
  copyFileSync(path, target)
  return target
}

export function clearCache(config) {
  const cleared = []
  const skipped = []
  for (const name of ['Cache', 'Code Cache']) {
    const p = join(config.installedApp.userDataDir, name)
    if (!existsSync(p)) continue
    try {
      rmSync(p, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 })
      cleared.push(name)
    } catch {
      skipped.push(name)
    }
  }
  return { cleared, skipped }
}

function ps(script) {
  return execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8' }).trim()
}

function mainPids(config) {
  const root = dirname(config.installedApp.resourcesDir)
  const exe = basename(config.installedApp.exeName)
  const out = ps(`Get-CimInstance Win32_Process | Where-Object { $_.Name -eq '${exe}' -and $_.CommandLine -notmatch '--type=' -and $_.ExecutablePath -like '${root.replace(/'/g, "''")}*' } | ForEach-Object { $_.ProcessId }`)
  return out ? out.split(/\s+/).map(Number).filter(Boolean) : []
}

export function closeApp(config) {
  const before = mainPids(config)
  for (const pid of before) {
    try {
      ps(`$p=Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if($p){$null=$p.CloseMainWindow()}`)
    } catch { /* ignore */ }
  }
  if (mainPids(config).length) {
    try { ps(`Start-Sleep -Seconds 6; 'ok'`) } catch { /* ignore */ }
  }
  const still = mainPids(config)
  if (still.length) {
    for (const pid of still) {
      try { ps(`taskkill /PID ${pid} /T /F 2>&1 | Out-Null`) } catch { /* ignore */ }
    }
  }
  return { closed: before, forced: still }
}

export function launchApp(config) {
  const root = dirname(config.installedApp.resourcesDir)
  const exe = join(root, config.installedApp.exeName)
  const child = spawn(exe, [], { detached: true, stdio: 'ignore', cwd: root })
  child.unref()
  return child.pid
}

export function restartApp(config) {
  const closed = closeApp(config)
  return { ...closed, started: launchApp(config) }
}

export function readVersion(config) {
  const root = dirname(config.installedApp.resourcesDir)
  const exe = join(root, config.installedApp.exeName)
  if (!existsSync(exe)) return null
  try {
    const out = ps(`(Get-Item '${exe.replace(/'/g, "''")}').VersionInfo.ProductVersion`)
    return out || null
  } catch { return null }
}

export function installedSummary(config) {
  const installed = discoverInstalled(config)
  return {
    path: installed.path,
    size: installed.size,
    keys: installed.catalog.size,
    version: readVersion(config),
  }
}
