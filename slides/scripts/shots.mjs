#!/usr/bin/env node
// Visual QA: serve a built deck and screenshot every slide (all clicks shown), plus the
// presenter view, the notes view and talk-track.html.
//   node slides/scripts/shots.mjs <built-deck-dir> [--out DIR] [--base /field-workshops/<deck>/] [--clicks first|last]
// Uses the installed Google Chrome (channel "chrome"), so no browser download is needed.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-chromium'

const args = process.argv.slice(2)
const flag = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : dflt }
const out = path.resolve(flag('--out', 'slides-shots'))
const base = flag('--base', '/')
const clicks = flag('--clicks', 'last')
const dist = path.resolve(args[0] ?? 'dist')
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error(`No index.html in ${dist}`); process.exit(1) }

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0])
  if (!p.startsWith(base)) { res.writeHead(404).end(); return }
  p = path.join(dist, p.slice(base.length))
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' })
  fs.createReadStream(p).pipe(res)
}).listen(0)
const url = `http://localhost:${server.address().port}${base}`

fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`) })

// Production builds expose no slide count; walk forward until #/N stops landing on slide N.
let total = 0
for (let n = 1; n < 500; n++) {
  await page.goto(`${url}#/${n}${clicks === 'last' ? '?clicks=99' : ''}`)
  const landed = await page.waitForSelector(`.slidev-page-${n}.slidev-page-active`, { timeout: 4000 }).then(() => true, () => false)
  if (!landed) break
  await page.waitForTimeout(n === 1 ? 1500 : 900) // fonts, Mermaid, transitions
  await page.screenshot({ path: path.join(out, `slide-${String(n).padStart(2, '0')}.png`) })
  total = n
}
for (const [name, route] of [['presenter', '#/presenter/2'], ['notes', '#/notes'], ['talk-track', 'talk-track.html']]) {
  await page.goto(`${url}${route}`)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: name === 'talk-track' })
}
await browser.close()
server.close()
console.log(`${total} slides → ${out}`)
if (errors.length) { console.log('Browser errors:'); for (const e of [...new Set(errors)]) console.log('  ' + e) }
