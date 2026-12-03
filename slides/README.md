# Workshop slides

Every workshop can have a deck in `<workshop>/slides/slides.md`. The decks are [Slidev](https://sli.dev)
markdown that share one Harness theme (`slides/theme/`), and all of them are published together to
GitHub Pages. Each deck carries its own talk track in the speaker notes, so a presenter needs only a
browser.

| What | URL (on Pages) |
|---|---|
| The deck | `…/<workshop>/` |
| Presenter view: slide, notes, next slide, timer | `…/<workshop>/#/presenter` |
| Notes only, for a second screen (same browser) | `…/<workshop>/#/notes` |
| Printable talk track, every slide's notes on one page | `…/<workshop>/talk-track.html` |
| Grid of every slide | `…/<workshop>/#/overview` |
| Deck with the lab invite filled in (QR code and link) | `…/<workshop>/?invite=<instruqt-invite-url>` |

`?invite=` is remembered for the rest of the browser session, so it only needs adding once. Keep
invite links out of the repo, because they would be public.

## The shape of a deck

A deck runs alongside the labs. It is not a lecture. Each block between labs is **5 minutes or less**
(the kickoff is 10):

```
cover → 🚀 launch your lab now → customer kickoff slot → agenda → why → what you'll build → (demo) → 🧭 your lab, in 60 seconds
  → lab slide → section → 2–3 concept slides → lab slide → … → wrap → customer wrap slot → bonus → end
```

- **Start the lab first.** The second slide gets everyone clicking the invite, because provisioning
  takes minutes. The kickoff talk then happens while their sandboxes spin up.
- **Show the lab interface before the first lab.** Every deck has a "Your lab, in 60 seconds 🧭"
  slide: one `<Tab>` badge per Instruqt tab, labelled exactly as the track labels it, with a few
  words on what it's for. Then Check and Skip get their own cards. Students see the screen before
  they reach it, and the lab slides reuse the same badges ("edit `showcase.yaml` in the
  <Tab>Editor</Tab>"). Copy the SDA deck's slide 10 and change the tabs.
- **One idea per slide.** A slide should be readable in about 5 seconds. Use emoji for emphasis, not
  decoration.
- **Every lab gets a `lab` slide:** what they'll do (3–4 steps that use the track's real tab names),
  a "watch for" box, and the standard Check / Skip / hand-up footer.
- **The concept slides set up the lab, not the product.** If a slide doesn't help students with the
  next lab, cut it.
- **Times are wall clock.** The notes' `⏱` lines add up to the workshop length, so the presenter
  always knows whether they're early or late.

## The talk track

Every slide ends with an HTML comment that becomes its speaker notes. Use this format:

```md
<!--
⏱ 0:22 · 1.5 min · 2 clicks (proposal, then accept)

- 3–5 cue bullets: what to point at, what to stress, the common snag
- …

**Say:** "One or two lines to say word for word. Short enough to remember."

**Transition:** "The line that leads into the next slide."
-->
```

- `⏱` gives the wall-clock start, then the slide's length, then any click count.
- Lab slides use `⏱ 0:26 → 0:51 · 25 min hands-on`, with the time to call "5 minutes" and the time to
  tell stragglers to Skip. The last line is **Transition (bring them back):**.
- The demo slide carries the demo script in the notes: setup, each step, the expected result, and a
  fallback if the demo breaks.
- Check the notes against the track's `assignment.md` files whenever the track changes. Names, tab
  labels and the deliberate failures must match.

## Theme reference

Point a deck at the theme with `theme: ../../slides/theme` in its headmatter. The headmatter keys are
`title`, `footer` (footer text, which defaults to the title), `event` (the cover subtitle) and
`inviteUrl` (best left as `''`; see `?invite=`).

**Layouts**

| Layout | Frontmatter | Use |
|---|---|---|
| `cover` | `image` (or `none`), `event` | First slide. Defaults to Captain Canary art |
| `section` | `block`, `minutes`, `emoji` | Opens a show block between labs |
| `lab` | `lab`, `minutes`, `emoji` | "Your turn." Put `::watch::` before the watch-for list |
| `end` | | Last slide |
| `default`, `center`, `two-cols`, … | | Slidev's built-in layouts, themed |

Footers show on content slides only. Set `footer: false` on a slide to hide it.

**Components**

| Component | Example | Notes |
|---|---|---|
| `Tab` | `<Tab>Editor</Tab>`, `<Tab kind="check">Check</Tab>` | An Instruqt tab or button. `kind` is `tab`, `check`, `skip` or `ai`. Tab labels must match the track's tabs (see below) |
| `Invite` | `<Invite />` | QR code plus a short link, from `?invite=`, then the `url` prop, then `inviteUrl` |
| `AgentChat` | `<AgentChat prompt="…" :lines="[…]" />` | Mock agent exchange: the prompt, the proposal (click 1), then accepted (click 2) |
| `CanaryStrip` | `<CanaryStrip :step="$clicks" mode="bad" from="1.2.0" to="1.3.0" />` | Animated canary rollout. `mode` is `bad` (rollback) or `good` (promote). Set `clicks: 4` on the slide |

**Classes:** `card`, `glow`, `shot` (screenshots), `kicker`, `blue`, `muted`, `hand` (handwritten yellow), `big-emoji`, plus
UnoCSS utilities (`grid grid-cols-3 gap-6`, `mt-8`, `text-lg`). Brand colours are CSS variables in
`theme/styles/harness.css` (`--h-blue`, `--h-green`, `--h-yellow`, `--h-violet`, …).

**Tab names are checked.** Every build checks each `<Tab>` label against the `tabs:` titles in the
track's `assignment.md` files, and fails if one doesn't match. Buttons (`kind="check"`, `skip`, `ai`)
are skipped. The track folder defaults to `<workshop>/instruqt-track`; to use another, set
`instruqtTrack: instruqt-track-ja` in the deck's headmatter (relative to the workshop folder). If a
track renames a tab, CI fails until the deck catches up. Run the check on its own with
`npm run check:tabs -- <workshop>`.

**Diagrams:** fenced ```` ```mermaid ```` blocks pick up the dark brand theme. Shiki has no Rego
grammar, so put Rego in a ```` ```python ```` block.

**Images:** put them in `<workshop>/slides/public/img/` and reference them as `/img/x.png`. The build
adds the Pages base path.

## Customer overlay (named deliveries)

The public deck is generic. For a named customer, keep a private folder **outside this repo**, for
example in your own drive:

```
my-customer/
├── kickoff.md     # replaces the deck's customer/kickoff.md slot (one or more slides, with notes)
├── wrap.md        # replaces customer/wrap.md
├── deck.json      # headmatter overrides, e.g. { "event": "Acme · Tampa · Dec 7", "inviteUrl": "https://play.instruqt.com/…" }
└── logo.png       # optional; reference as ./.customer/logo.png
```

```bash
npm run dev   -- se-workshop-sda --customer ~/path/to/my-customer     # present from your laptop
npm run build -- se-workshop-sda --customer ~/path/to/my-customer --out ~/path/to/out
```

The overlay is copied into `<workshop>/slides/.customer/` and `.customer.slides.md`, which are both
gitignored. Present it from `npm run dev`, or open a local build (it includes `talk-track.html`). Never
push a customer build to Pages.

## Commands

Run these from the repo root after `npm install`:

```bash
npm run dev -- se-workshop-sda                 # live-reloading deck at http://localhost:3030 (presenter: /#/presenter)
npm run build -- se-workshop-sda               # dist/se-workshop-sda/ (base /; add --base /path/ for a subfolder)
npm run build:all                              # every deck plus dist/index.html, as published to Pages
npm run check:tabs -- se-workshop-sda         # <Tab> labels vs the track's tab titles (builds run this too)
npm run shots -- dist/se-workshop-sda --out /tmp/shots # screenshot every slide (last click state), the presenter, notes and talk track
```

`shots` uses your local Chrome through Playwright. Check its output for browser errors and look at
every PNG before you merge a deck change.

## Publishing

`.github/workflows/slides.yml` builds every deck on pushes to `main` that touch `slides/` or a
`*/slides/` folder, then deploys them to GitHub Pages. Pages has to be enabled once for the repo
(Settings → Pages → Source: GitHub Actions).

## Adding a deck to another workshop

1. Copy `se-workshop-sda/slides/` to `<workshop>/slides/` and delete what doesn't apply.
2. Keep the shape above: launch, kickoff, "your lab, in 60 seconds", one block per lab, wrap. Write
   the talk track as you go. Use the track's own tab names in `<Tab>` badges.
3. `npm run dev -- <workshop>`, then `npm run shots` and look at every slide.
4. Link the deck from the workshop's `INSTRUCTOR.md` or README.
