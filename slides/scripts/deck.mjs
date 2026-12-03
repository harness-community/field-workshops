#!/usr/bin/env node
// Run, build, and publish the workshop decks (any <workshop>/slides/slides.md).
//
//   npm run dev   -- <deck> [--customer DIR] [--port 3030]
//   npm run build -- <deck> [--customer DIR] [--out DIR] [--base /path/]
//   npm run build:all                       # every deck → dist/<deck>/ + dist/index.html (for GitHub Pages)
//
// Every build also writes talk-track.html next to the deck (all speaker notes on one printable page),
// and first checks every <Tab> badge against the Instruqt track's tab titles (check-tabs.mjs).
//
// <deck> is the workshop folder, e.g. se-workshop-sda.
// --customer DIR swaps in a private customer overlay: DIR/kickoff.md and DIR/wrap.md replace the deck's
// customer/ slots, and DIR/deck.json ({ "event": "...", "inviteUrl": "..." }) overrides the headmatter.
// The overlay is copied to <deck>/slides/.customer/ and .customer.slides.md (both gitignored), so nothing
// from DIR is committed. Images for the overlay can sit in DIR and be referenced as ./.customer/<file>.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { talkTrack } from './talk-track.mjs'
import { checkTabs } from './check-tabs.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const [cmd, ...rest] = process.argv.slice(2)
const opts = {}
const pos = []
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) opts[rest[i].slice(2)] = rest[++i]
  else pos.push(rest[i])
}

const decks = () => fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'slides', 'slides.md'))).sort()

function deckDir(name) {
  const dir = path.join(root, name ?? '', 'slides')
  if (!name || !fs.existsSync(path.join(dir, 'slides.md'))) {
    console.error(`Usage: deck.mjs ${cmd} <deck>. Decks: ${decks().join(', ')}`)
    process.exit(1)
  }
  return dir
}

// Write the overlay entry file and return its name, or slides.md when there's no overlay.
function entry(dir, customer) {
  if (!customer) return 'slides.md'
  const cdir = path.resolve(customer)
  if (!fs.existsSync(cdir)) { console.error(`No such customer folder: ${cdir}`); process.exit(1) }
  // Slidev ignores src: imports from outside the deck, so copy the overlay in (gitignored).
  const local = path.join(dir, '.customer')
  fs.rmSync(local, { recursive: true, force: true })
  fs.cpSync(cdir, local, { recursive: true })
  let md = fs.readFileSync(path.join(dir, 'slides.md'), 'utf8')
  for (const slot of ['kickoff', 'wrap']) {
    if (fs.existsSync(path.join(local, `${slot}.md`))) md = md.replace(`src: ./customer/${slot}.md`, `src: ./.customer/${slot}.md`)
  }
  const cfg = fs.existsSync(path.join(cdir, 'deck.json')) ? JSON.parse(fs.readFileSync(path.join(cdir, 'deck.json'), 'utf8')) : {}
  const end = md.indexOf('\n---', 4)
  let head = md.slice(0, end)
  for (const [k, v] of Object.entries(cfg)) {
    const line = `${k}: ${JSON.stringify(v)}`
    head = new RegExp(`^${k}:.*$`, 'm').test(head) ? head.replace(new RegExp(`^${k}:.*$`, 'm'), line) : `${head}\n${line}`
  }
  fs.writeFileSync(path.join(dir, '.customer.slides.md'), head + md.slice(end))
  console.log(`Customer overlay from ${cdir}`)
  return '.customer.slides.md'
}

// Fail before building if a <Tab> badge names a tab the Instruqt track doesn't have.
function tabCheck(dir, file) {
  const problems = checkTabs(dir, file)
  if (!problems.length) return
  for (const p of problems) console.error(p)
  console.error(`${problems.length} <Tab> label(s) don't match the track's tab titles. Fix the slide, or the track.`)
  process.exit(1)
}

function slidev(dir, args) {
  const bin = path.join(root, 'node_modules', '.bin', 'slidev')
  const r = spawnSync(bin, args, { cwd: dir, stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

function title(dir) {
  const m = fs.readFileSync(path.join(dir, 'slides.md'), 'utf8').match(/^title:\s*(.+)$/m)
  return m ? m[1].replace(/^['"]|['"]$/g, '') : path.basename(path.dirname(dir))
}

if (cmd === 'dev') {
  const dir = deckDir(pos[0])
  slidev(dir, [entry(dir, opts.customer), '--open', '--port', opts.port ?? '3030'])
} else if (cmd === 'build') {
  const dir = deckDir(pos[0])
  const out = path.resolve(opts.out ?? path.join(root, 'dist', pos[0]))
  const file = entry(dir, opts.customer)
  tabCheck(dir, file)
  slidev(dir, ['build', file, '--out', out, '--base', opts.base ?? '/'])
  talkTrack(dir, file, out)
  console.log(`Built ${pos[0]} → ${out}`)
} else if (cmd === 'build-all') {
  const base = (process.env.SLIDES_BASE ?? '/field-workshops/').replace(/\/?$/, '/')
  const dist = path.join(root, 'dist')
  fs.rmSync(dist, { recursive: true, force: true })
  const built = []
  for (const name of decks()) {
    const dir = path.join(root, name, 'slides')
    tabCheck(dir, 'slides.md')
    slidev(dir, ['build', 'slides.md', '--out', path.join(dist, name), '--base', `${base}${name}/`])
    talkTrack(dir, 'slides.md', path.join(dist, name))
    built.push({ name, title: title(dir) })
  }
  const items = built.map((d) => `<li><a href="./${d.name}/">${d.title}</a> <code>${d.name}</code> · <a href="./${d.name}/#/presenter">presenter</a> · <a href="./${d.name}/talk-track.html">talk track</a></li>`).join('\n')
  fs.writeFileSync(path.join(dist, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Harness workshop decks</title>
<style>body{font:18px/1.6 system-ui,sans-serif;background:#0b0d12;color:#eef1f5;max-width:52rem;margin:4rem auto;padding:0 1.5rem}a{color:#00ade4}code{color:#93a0b4;font-size:.85em}h1{color:#00ade4}</style>
<h1>Harness workshop decks</h1><ul>${items}</ul>
<p>Source: <a href="https://github.com/harness-community/field-workshops">harness-community/field-workshops</a>, <code>&lt;workshop&gt;/slides/</code>. How to write one: <code>slides/README.md</code>.</p>\n`)
  fs.writeFileSync(path.join(dist, '.nojekyll'), '')
  console.log(`Built ${built.length} deck(s) → ${dist}`)
} else {
  console.error('Usage: deck.mjs dev|build <deck> [--customer DIR] | build-all')
  process.exit(1)
}
