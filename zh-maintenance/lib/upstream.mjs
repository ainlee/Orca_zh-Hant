import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { flatten } from './catalog.mjs'

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
}).trim()

export function fetchUpstream(config) {
  return git(config.repo, ['fetch', config.upstreamRemote, config.upstreamBranch, '--prune'])
}

export function upstreamRef(config) {
  return `${config.upstreamRemote}/${config.upstreamBranch}`
}

export function upstreamCommit(config) {
  return git(config.repo, ['rev-parse', '--short', upstreamRef(config)])
}

export function readUpstreamCatalog(config, relPath) {
  const ref = upstreamRef(config)
  const text = git(config.repo, ['show', `${ref}:${relPath}`])
  return flatten(JSON.parse(text))
}

export function currentBranch(config) {
  return git(config.repo, ['branch', '--show-current'])
}

export function isDirty(config) {
  return git(config.repo, ['status', '--short']) !== ''
}

export function isMerged(config) {
  try {
    git(config.repo, ['merge-base', '--is-ancestor', upstreamRef(config), 'HEAD'])
    return true
  } catch { return false }
}

export function mergeUpstream(config) {
  try {
    return git(config.repo, ['merge', '--no-edit', upstreamRef(config)])
  } catch (err) {
    return err.stdout?.toString() ?? String(err.message)
  }
}

export function abortMerge(config) {
  try { git(config.repo, ['merge', '--abort']) } catch { /* ignore */ }
}

export function inMerge(config) {
  return existsSync(join(config.repo, '.git', 'MERGE_HEAD'))
}

/** 列出仍在衝突中的檔案 */
export function unmergedPaths(config) {
  const out = git(config.repo, ['diff', '--name-only', '--diff-filter=U'])
  return out ? out.split('\n').filter(Boolean) : []
}

/** 衝突時以官方（theirs）版本為基底；若檔案未衝突則不做事 */
export function checkoutTheirs(config, relPath) {
  if (!unmergedPaths(config).includes(relPath)) return
  git(config.repo, ['checkout', '--theirs', '--', relPath])
  git(config.repo, ['add', '--', relPath])
}

export function commitAll(config, message) {
  git(config.repo, ['add', '-A'])
  return git(config.repo, ['commit', '--no-edit', '-m', message])
}

export function dirtyPaths(config) {
  const out = git(config.repo, ['status', '--short'])
  if (!out) return []
  return out.split('\n').map((line) => line.slice(3).trim()).filter(Boolean)
}
