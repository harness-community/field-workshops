// Render a deck's speaker notes as one printable page: <out>/talk-track.html.
// Slidev's own print view (/#/presenter/print) needs `download: true`, which also makes every build
// export a PDF through Playwright, so we render the notes ourselves instead.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { parseSync } from '@slidev/parser'

const require = createRequire(import.meta.url)
const MarkdownIt = require('markdown-it')
const mdi = new MarkdownIt({ html: true, linkify: true })

const icon = 'data:image/svg+xml,' + encodeURIComponent(fs.readFileSync(new URL('../theme/assets/harness-mark.svg', import.meta.url), 'utf8').replace(/\s+/g, ' ').trim())
const strip = (s) => s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/[*_`]/g, '').trim()

// Flatten src: imports (one level deep is all the decks use).
function slides(file) {
  const out = []
  for (const s of parseSync(fs.readFileSync(file, 'utf8'), file).slides) {
    const src = s.frontmatter?.src
    if (src) {
      const f = path.resolve(path.dirname(file), src)
      if (fs.existsSync(f)) out.push(...slides(f))
    } else out.push(s)
  }
  return out
}

export function talkTrack(dir, entryFile, out) {
  const list = slides(path.join(dir, entryFile))
  const head = list[0]?.frontmatter ?? {}
  const deckTitle = head.title ?? path.basename(path.dirname(dir))
  const rows = list.map((s, i) => {
    const n = i + 1
    const fm = s.frontmatter ?? {}
    const h = s.title ? strip(s.title) : (i === 0 ? deckTitle : fm.layout === 'end' ? 'End' : `Slide ${n}`)
    const tag = fm.lab != null ? `Lab ${fm.lab}` : fm.layout === 'section' ? 'Section' : ''
    const note = s.note ? mdi.render(s.note) : '<p class="none">No notes.</p>'
    return `<section${fm.layout === 'lab' ? ' class="lab"' : fm.layout === 'section' ? ' class="sec"' : ''}>
<h2><a href="./#/${n}">${n}</a> ${h}${tag ? ` <small>${tag}</small>` : ''}</h2>
${note}</section>`
  }).join('\n')
  fs.writeFileSync(path.join(out, 'talk-track.html'), `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="${icon}">
<title>Talk track · ${strip(deckTitle)}</title>
<style>
body{font:17px/1.55 system-ui,-apple-system,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1.2rem;color:#1b1e2b}
header h1{font-size:1.5rem;margin:0 0 .2rem;color:#090b30} header p{margin:0 0 1.5rem;color:#5b6478}
section{border-top:1px solid #d9dee8;padding:.6rem 0 .4rem;break-inside:avoid}
section.sec{border-top:3px solid #00ade4} section.lab{border-top:3px solid #3ddc84;background:#f3fbf6;padding-left:.6rem;padding-right:.6rem}
h2{font-size:1.08rem;margin:.3rem 0 .4rem} h2 a{display:inline-block;min-width:1.8rem;color:#00ade4;text-decoration:none}
h2 small{font-weight:500;font-size:.75rem;color:#5b6478;border:1px solid #c7cedb;border-radius:1rem;padding:0 .45rem;margin-left:.3rem;vertical-align:middle}
p,ul,ol{margin:.3rem 0} ul,ol{padding-left:1.3rem} li{margin:.1rem 0}
code{font-size:.88em;background:#eef1f6;padding:0 .25rem;border-radius:3px} pre{background:#eef1f6;padding:.5rem;overflow:auto}
strong{color:#090b30} .none{color:#98a1b3;font-style:italic}
button{font:inherit;font-size:.85em;cursor:pointer;border:1px solid #00ade4;background:#fff;color:#007fa8;border-radius:.4rem;padding:.1rem .55rem}
@media print{body{font-size:11pt;margin:0;max-width:none} a{color:inherit} header p{display:none}}
</style>
<header><h1>Talk track · ${deckTitle}</h1>
<p>${list.length} slides · <a href="./">open the deck</a> · <a href="./#/presenter">presenter view</a> · <button onclick="print()">🖨️ Print or save as PDF</button></p></header>
${rows}
</html>
`)
  return list.length
}

// Standalone: node slides/scripts/talk-track.mjs <deck-slides-dir> <out-dir>
if (import.meta.url === `file://${process.argv[1]}`) {
  const [dir, out] = process.argv.slice(2)
  console.log(`talk-track.html: ${talkTrack(path.resolve(dir), 'slides.md', path.resolve(out ?? '.'))} slides`)
}
