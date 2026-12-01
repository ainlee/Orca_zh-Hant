import net from 'node:net'
import { mkdirSync } from 'node:fs'
const { chromium } = await import('file:///F:/DevProjects/OrcaADE/orca-zh/node_modules/playwright-core/index.mjs')

function isOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port })
    const done = (v) => { socket.destroy(); resolve(v) }
    socket.setTimeout(700)
    socket.on('connect', () => done(true))
    socket.on('error', () => done(false))
    socket.on('timeout', () => done(false))
  })
}

const argPort = process.argv[2]
const label = process.argv[3] || 'shot'
const ports = argPort && /^\d+$/.test(argPort) ? [Number(argPort)] : (await Promise.all(
  Array.from({ length: 200 }, (_, i) => 9333 + i).map(async (p) => [p, await isOpen(p)])
)).filter(([, ok]) => ok).map(([p]) => p)
if (!ports.length) { console.error('找不到 CDP port'); process.exit(1) }

let browser
for (const port of ports) {
  try { browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); console.log(`connected=${port}`); break }
  catch (err) { console.log(`port ${port} fail: ${err.message.split('\n')[0]}`) }
}
if (!browser) process.exit(1)

mkdirSync('F:/DevProjects/OrcaADE/zh-work/shots', { recursive: true })
const pages = browser.contexts().flatMap((c) => c.pages())
console.log(`pages=${pages.length}`)
for (let i = 0; i < pages.length; i++) {
  const p = pages[i]
  console.log(`\n=== PAGE ${i}: ${p.url()} ===`)
  try {
    console.log(`title=${await p.title()}`)
    const info = await p.evaluate(() => ({
      ready: document.readyState,
      lang: document.documentElement.lang,
      bodyChars: document.body?.innerText?.length ?? 0,
      localStorage: Object.fromEntries(Object.entries(localStorage).filter(([k]) => /lang|i18n|locale|setting|ui/i.test(k)).map(([k, v]) => [k, String(v).slice(0, 300)])),
      text: document.body?.innerText?.slice(0, 4000),
    }))
    console.log(`ready=${info.ready} lang=${info.lang} bodyChars=${info.bodyChars}`)
    console.log('--- localStorage ---')
    console.log(JSON.stringify(info.localStorage, null, 2))
    console.log('--- text ---')
    console.log(info.text)
    await p.screenshot({ path: `F:/DevProjects/OrcaADE/zh-work/shots/${label}-${i}.png` })
    console.log(`screenshot=shots/${label}-${i}.png`)
  } catch (err) {
    console.log(`page error: ${err.message.split('\n')[0]}`)
  }
}
await browser.close()
