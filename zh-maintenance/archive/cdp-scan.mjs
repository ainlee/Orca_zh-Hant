const { chromium } = await import('file:///F:/DevProjects/OrcaADE/orca-zh/node_modules/playwright-core/index.mjs')

const port = process.argv[2] || '9455'
const mode = process.argv[3] || 'scan'
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
const pages = browser.contexts().flatMap((c) => c.pages())
const page = pages.find((p) => !p.url().startsWith('devtools://')) || pages[0]
console.log(`page=${page.url()}`)

const allow = /^(orca|mobile|cli|terminal|github|linear|slack|jira|notion|figma|cursor|copilot|claude|gemini|opencode|openai|api|url|json|yaml|mcp|rpc|ssh|wsl|http|https|dns|vs|code|windows|macos|linux|android|ios|web|git|npm|pnpm|node|ai|new|name|content|project|projects|tasks|settings|automation|bots|bot|templates|template|search|hide|home|active|close|open|none|show|more|less|save|cancel|delete|create|edit|done|all|yes|no|on|off|error|warning|info|success|failed|update|updates|version|artifacts|agent|agents|workspace|workspaces|folder|folders|commands|command|hosts|host|orca mobile|terminal 1|terminal 2|task|tasks|in progress|todo|done)$/i

if (mode === 'click') {
  const target = process.argv[4]
  console.log(`clicking "${target}" count=${await page.getByText(target, { exact: false }).count()}`)
  await page.getByText(target, { exact: false }).first().click()
  await page.waitForTimeout(1500)
  console.log(`url=${page.url()}`)
} else if (mode === 'eval') {
  const result = await page.evaluate(process.argv[4])
  console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2))
} else {
  const info = await page.evaluate((allowSrc) => {
    const allowRe = new RegExp(allowSrc, 'i')
    const els = [...document.querySelectorAll('button, [role="button"], a, [role="tab"], [role="menuitem"]')]
    const clickables = els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }).map((e) => ({
      tag: e.tagName, role: e.getAttribute('role'), text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 80), title: e.getAttribute('title') || '',
    })).filter((e) => e.text)
    const text = document.body.innerText
    const words = text.match(/\b[A-Za-z][A-Za-z' -]{3,}\b/g) || []
    const englishWords = [...new Set(words)].filter((w) => !allowRe.test(w.trim())).slice(0, 150)
    const rawKeys = [...new Set((text.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*){2,}\b/g) || []))].slice(0, 60)
    return { clickables: clickables.slice(0, 150), englishWords, rawKeys, text: text.slice(0, 10000) }
  }, allow.source)
  console.log('--- clickables ---')
  console.log(JSON.stringify(info.clickables, null, 2))
  console.log('--- suspicious english ---')
  console.log(info.englishWords.join(' | '))
  console.log('--- raw keys ---')
  console.log(info.rawKeys.join(' | '))
  console.log('--- text ---')
  console.log(info.text)
}
await browser.close()
