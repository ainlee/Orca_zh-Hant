import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'

const scripts = dirname(fileURLToPath(import.meta.url))
const run = (name) => {
  console.log(`\n########## ${name} ##########`)
  execFileSync(process.execPath, [join(scripts, name)], { stdio: 'inherit' })
}

try {
  run('rebase.mjs')
  run('check.mjs')
  run('apply.mjs')
  console.log('\n✅ refresh 完成')
} catch (err) {
  console.error(`\nrefresh 中止於步驟，exit=${err.status ?? err.code}`)
  process.exit(err.status ?? 1)
}
