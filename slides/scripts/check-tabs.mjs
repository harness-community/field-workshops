// Check that every <Tab> badge in a deck names a real Instruqt tab, so a renamed tab can't leave a
// deck out of date. Tab titles come from the `tabs:` frontmatter of the track's assignment.md files.
// The track folder is the deck's `instruqtTrack` headmatter key (relative to the workshop folder,
// default `instruqt-track`). Badges with kind="check" | "skip" | "ai" are buttons, so they're skipped.
//
//   node slides/scripts/check-tabs.mjs <deck>        # e.g. se-workshop-sda; exits 1 on a mismatch
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const front = (md) => { const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/); return m ? YAML.parse(m[1]) ?? {} : {} }

function trackTabs(trackDir) {
  const tabs = new Set()
  for (const ch of fs.readdirSync(trackDir)) {
    const f = path.join(trackDir, ch, 'assignment.md')
    if (fs.existsSync(f)) for (const t of front(fs.readFileSync(f, 'utf8')).tabs ?? []) if (t.title) tabs.add(t.title)
  }
  return tabs
}

// dir: <workshop>/slides. entryFile: the deck file that was built (slides.md or .customer.slides.md).
// Returns a list of problems; empty means OK (or there's no track to check against).
export function checkTabs(dir, entryFile = 'slides.md') {
  const entry = path.join(dir, entryFile)
  const head = front(fs.readFileSync(entry, 'utf8'))
  const trackDir = path.resolve(dir, '..', head.instruqtTrack ?? 'instruqt-track')
  if (!fs.existsSync(trackDir)) return []
  const tabs = trackTabs(trackDir)
  // The entry plus every markdown file it pulls in with src:
  const files = [entry]
  for (const m of fs.readFileSync(entry, 'utf8').matchAll(/^src:\s*(\S+)/gm)) {
    const f = path.resolve(dir, m[1])
    if (fs.existsSync(f)) files.push(f)
  }
  const problems = []
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/<Tab(\s[^>]*)?>([^<]*)<\/Tab>/g)) {
        if (/kind="(check|skip|ai)"/.test(m[1] ?? '')) continue
        const label = m[2].trim()
        if (!tabs.has(label)) problems.push(`${path.relative(process.cwd(), f)}:${i + 1}: <Tab>${label}</Tab> isn't a tab in ${path.relative(process.cwd(), trackDir)} (tabs: ${[...tabs].join(', ')})`)
      }
    })
  }
  return problems
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
  const problems = checkTabs(path.join(root, process.argv[2] ?? '', 'slides'))
  for (const p of problems) console.error(p)
  console.log(problems.length ? `${problems.length} tab name(s) don't match the track` : 'Tab names match the track')
  process.exit(problems.length ? 1 : 0)
}
