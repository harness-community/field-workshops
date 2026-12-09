'use strict';

// HTML for the send page (phones) and the live results page (projector).
// The phone page is two designs behind one flag: "off" is the classic
// transfer form, "on" is QuickSend. Both carry the same task banner, so the
// only difference between the arms is the design.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Safe to drop inside <script>: no "</script>" breakout.
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const initials = (name) => name.split(' ').map((w) => w[0]).join('');

const head = (title, extra = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#101021">
<title>${esc(title)}</title>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html { -webkit-text-size-adjust: 100%; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; margin: 0; }
  ${extra}
</style></head>`;

// --- Phone page --------------------------------------------------------------

const phoneStyle = `
  body { background: #f4f5f8; color: #1d1e2c; min-height: 100vh; min-height: 100dvh; }
  main { max-width: 26rem; margin: 0 auto; padding: max(1rem, env(safe-area-inset-top)) 1rem calc(1rem + env(safe-area-inset-bottom)); }
  .task { background: #101021; color: #fff; border-radius: 14px; padding: .9rem 1rem; margin-bottom: 1rem;
          display: flex; gap: .8rem; align-items: center; }
  .task .icon { font-size: 1.8rem; }
  .task small { display: block; color: #a9abc6; font-size: .75rem; text-transform: uppercase; letter-spacing: .06em; }
  .task b { font-size: 1.1rem; }
  .done { text-align: center; padding: 2rem 1rem; }
  .done .check { width: 6rem; height: 6rem; border-radius: 50%; margin: 0 auto 1rem; display: grid; place-items: center;
                 font-size: 3.2rem; color: #fff; background: var(--accent, #1aa179); animation: pop .45s cubic-bezier(.2,1.6,.4,1); }
  .done h2 { margin: .2rem 0; font-size: 1.6rem; }
  .done .time { font-size: 3rem; font-weight: 800; margin: 1rem 0 .2rem; font-variant-numeric: tabular-nums; }
  .done p { color: #5e6078; margin: .3rem 0; }
  .done .look { margin-top: 1.4rem; font-weight: 700; color: #1d1e2c; }
  @keyframes pop { from { transform: scale(.3); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  .err { color: #c62828; font-weight: 600; min-height: 1.3rem; margin: .6rem 0; text-align: center; }
  footer { font-size: .72rem; color: #8a8ca5; text-align: center; margin-top: 1.5rem; line-height: 1.6; }
  footer code { background: #e6e7ef; color: #1d1e2c; padding: .1rem .4rem; border-radius: 5px; font-size: .8rem; user-select: all; }
  .flipped { background: #fff4d6; border: 1px solid #f2a516; color: #6b4a00; border-radius: 10px; padding: .6rem .8rem;
             font-size: .85rem; margin-bottom: 1rem; text-align: center; }

  /* Classic: the transfer form every bank has had for fifteen years. */
  .classic { background: #fff; border: 1px solid #c9ccd6; border-radius: 4px; font-size: .92rem; }
  .classic .bar { background: #3b4a63; color: #fff; padding: .55rem .8rem; font-size: .85rem; border-radius: 4px 4px 0 0; }
  .classic .crumbs { color: #6b7280; font-size: .72rem; padding: .5rem .8rem 0; }
  .classic h1 { font-size: 1.05rem; margin: .3rem .8rem .8rem; color: #2a3346; }
  .classic .body { padding: 0 .8rem .9rem; }
  .classic label { display: block; font-size: .78rem; font-weight: 600; color: #374151; margin: .7rem 0 .25rem; }
  .classic label i { color: #c62828; font-style: normal; }
  .classic select, .classic input { width: 100%; font-size: 16px; padding: .5rem; border: 1px solid #9aa1ae; border-radius: 3px;
                                    background: #fff; color: #111; font-family: inherit; }
  .classic .hint { font-size: .7rem; color: #6b7280; margin-top: .2rem; }
  .classic .btns { display: flex; gap: .5rem; margin-top: 1rem; }
  .classic button { font-size: .95rem; padding: .6rem 1rem; border-radius: 3px; border: 1px solid #2c3a52; background: #3b4a63;
                    color: #fff; font-family: inherit; }
  .classic button.sec { background: #fff; color: #3b4a63; }
  .classic table { width: 100%; border-collapse: collapse; font-size: .85rem; margin-top: .4rem; }
  .classic td { border-bottom: 1px solid #e3e5ea; padding: .5rem .2rem; }
  .classic td:first-child { color: #6b7280; width: 40%; }
  .classic .terms { font-size: .72rem; color: #6b7280; margin-top: .7rem; }

  /* QuickSend: the redesign. */
  .quick { background: #fff; border-radius: 22px; padding: 1.3rem 1.1rem 1.1rem; box-shadow: 0 6px 24px rgba(16,16,33,.08); }
  .quick h1 { font-size: 1.5rem; margin: 0 0 1rem; }
  .quick .who { display: flex; justify-content: space-between; gap: .4rem; margin-bottom: 1.2rem; }
  .quick .who button { flex: 1; background: none; border: 0; padding: 0; font-family: inherit; color: #1d1e2c; font-size: .8rem; }
  .quick .av { width: 3.6rem; height: 3.6rem; border-radius: 50%; margin: 0 auto .35rem; display: grid; place-items: center;
               color: #fff; font-weight: 700; font-size: 1.15rem; border: 3px solid #fff; box-shadow: 0 0 0 3px transparent; transition: box-shadow .15s, transform .15s; }
  .quick .who button.sel .av { box-shadow: 0 0 0 3px var(--accent); transform: scale(1.06); }
  .quick .who button.sel { font-weight: 700; }
  .quick .amt { text-align: center; font-size: 3.4rem; font-weight: 800; margin: .3rem 0 .8rem; font-variant-numeric: tabular-nums; }
  .quick .amt.empty { color: #c4c6d4; }
  .quick .chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: .5rem; margin-bottom: 1.3rem; }
  .quick .chips button { font-size: 1.05rem; font-weight: 700; padding: .75rem 0; border-radius: 12px; border: 2px solid #e3e4ee;
                         background: #fff; color: #1d1e2c; font-family: inherit; }
  .quick .chips button.sel { border-color: var(--accent); background: var(--accent); color: #fff; }
  .quick .go { width: 100%; font-size: 1.2rem; font-weight: 800; padding: 1.05rem; border-radius: 16px; border: 0;
               background: var(--accent); color: #fff; font-family: inherit; transition: opacity .15s; }
  .quick .go:disabled { opacity: .35; }
`;

function classicForm(payees) {
  const options = payees.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  return `<div class="classic">
  <div class="bar">Acme Bank Online Banking</div>
  <div class="crumbs">Home &rsaquo; Transfers &amp; Payments &rsaquo; Pay a Person</div>
  <h1>Pay a Person</h1>
  <div class="body" id="step1">
    <label for="from">From account <i>*</i></label>
    <select id="from"><option value="">-- Select an account --</option>
      <option value="chk">Everyday Checking ****4821</option><option value="sav">Savings ****9930</option></select>
    <label for="to">Pay to <i>*</i></label>
    <select id="to"><option value="">-- Select a payee --</option>${options}</select>
    <label for="amount">Amount (USD) <i>*</i></label>
    <input id="amount" inputmode="decimal" autocomplete="off" placeholder="0.00">
    <div class="hint">Enter the amount without the $ sign.</div>
    <label for="date">Send on <i>*</i></label>
    <select id="date"><option value="">-- Select a date --</option><option value="now">Today</option><option value="next">Next business day</option></select>
    <label for="memo">Memo (optional)</label>
    <input id="memo" maxlength="40" autocomplete="off">
    <div class="err" id="err1"></div>
    <div class="btns"><button id="cont">Continue</button><button class="sec" type="button">Cancel</button></div>
  </div>
  <div class="body" id="step2" hidden>
    <p style="margin:.2rem 0 .4rem;font-size:.85rem">Please review your payment details.</p>
    <table><tbody id="review"></tbody></table>
    <p class="terms">By selecting Confirm, you authorize Acme Bank to debit the account shown. Payments sent today cannot be cancelled.</p>
    <div class="err" id="err2"></div>
    <div class="btns"><button id="confirm">Confirm</button><button class="sec" id="edit">Edit</button></div>
  </div>
</div>`;
}

function quickForm(payees, look) {
  const people = payees.map((p) => `<button data-payee="${esc(p.id)}" data-name="${esc(p.name.split(' ')[0])}">
      <div class="av" style="background:${esc(p.color)}">${esc(initials(p.name))}</div>${esc(p.name.split(' ')[0])}</button>`).join('');
  const chips = [5, 10, 20, 50].map((n) => `<button data-amount="${n}">$${n}</button>`).join('');
  return `<div class="quick">
  <h1>Send money</h1>
  <div class="who">${people}</div>
  <div class="amt empty" id="amt">$0</div>
  <div class="chips">${chips}</div>
  <div class="err" id="err"></div>
  <button class="go" id="go" disabled>Pick someone</button>
</div>`;
}

function sendPage({ cfg, user, treatment, look, sent, payees, mission }) {
  const base = cfg.basePath;
  const target = payees.find((p) => p.id === mission.payee);
  const design = treatment === 'on' ? 'QuickSend' : 'Classic';
  return `${head(`Send $${mission.amount} to ${target.name}`, phoneStyle)}
<body><main id="main"${treatment === 'on' ? ` style="--accent:${esc(look.accent)}"` : ''}>
  <div id="flipped" class="flipped" hidden>Your screen just changed: the flag was flipped in Harness.</div>
  <div class="task"><div class="icon">🎯</div><div><small>Your task</small><b>Send $${esc(mission.amount)} to ${esc(target.name)}</b></div></div>
  <div id="app">${treatment === 'on' ? quickForm(payees, look) : classicForm(payees)}</div>
  <div id="done" class="done" hidden></div>
  <footer>You're on <b>${esc(design)}</b> · <span>${esc(cfg.flag)}: ${esc(treatment)}</span><br>
    user id <code>${esc(user)}</code> · v${esc(cfg.version)} · ${esc(cfg.envName)}</footer>
</main>
<script>
const BASE = ${json(base)};
// Keep ?user= (QA previews) on every call, or the poll and the send fall back to the cookie user.
const Q = new URLSearchParams(location.search).has('user') ? '?user=' + encodeURIComponent(new URLSearchParams(location.search).get('user')) : '';
const TREATMENT = ${json(treatment)};
const PAYEES = ${json(Object.fromEntries(payees.map((p) => [p.id, p.name])))};
const started = performance.now();
let sent = ${json(sent)};
let LOOK = ${json(look)};
let relabel = () => {};

if (sessionStorage.getItem('flipped')) { sessionStorage.removeItem('flipped'); document.getElementById('flipped').hidden = false; }

function showDone(s) {
  document.getElementById('app').hidden = true;
  const d = document.getElementById('done');
  d.replaceChildren();
  const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; d.append(e); return e; };
  add('div', 'check', '✓');
  add('h2', null, 'Sent!');
  add('p', null, '$' + s.amount + ' to ' + PAYEES[s.payee]);
  add('div', 'time', s.seconds.toFixed(1) + 's');
  add('p', null, s.correct ? 'from opening the page to sending' : 'Close! The task was $${esc(mission.amount)} to ${esc(target.name)}.');
  add('p', 'look', '👀 Look up at the screen');
  d.hidden = false;
}

async function submit(payee, amount, errEl) {
  errEl.textContent = '';
  const res = await fetch(BASE + '/api/send' + Q, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payee, amount, elapsedMs: Math.round(performance.now() - started) }) }).catch(() => null);
  if (!res || !res.ok) { errEl.textContent = 'Something went wrong. Please try again.'; return false; }
  const body = await res.json();
  sent = body.sent;
  showDone(sent);
  return true;
}

if (TREATMENT === 'on') {
  let payee = null, amount = null;
  const go = document.getElementById('go');
  const amt = document.getElementById('amt');
  const refresh = () => {
    go.disabled = !(payee && amount);
    const first = payee && document.querySelector('[data-payee="' + payee + '"]').dataset.name;
    go.textContent = !payee ? 'Pick someone' : !amount ? 'Pick an amount' : LOOK.cta + ' $' + amount + ' to ' + first;
    amt.textContent = '$' + (amount || 0);
    amt.classList.toggle('empty', !amount);
  };
  document.querySelectorAll('[data-payee]').forEach((b) => b.addEventListener('click', () => {
    payee = b.dataset.payee;
    document.querySelectorAll('[data-payee]').forEach((x) => x.classList.toggle('sel', x === b));
    refresh();
  }));
  document.querySelectorAll('[data-amount]').forEach((b) => b.addEventListener('click', () => {
    amount = Number(b.dataset.amount);
    document.querySelectorAll('[data-amount]').forEach((x) => x.classList.toggle('sel', x === b));
    refresh();
  }));
  relabel = refresh;
  go.addEventListener('click', async () => {
    go.disabled = true;
    if (!(await submit(payee, amount, document.getElementById('err')))) go.disabled = false;
  });
} else {
  const $ = (id) => document.getElementById(id);
  let pending = null;
  $('cont').addEventListener('click', () => {
    const amount = Number(String($('amount').value).replace(/[$,\\s]/g, ''));
    const missing = [];
    if (!$('from').value) missing.push('From account');
    if (!$('to').value) missing.push('Pay to');
    if (!(amount > 0)) missing.push('Amount');
    if (!$('date').value) missing.push('Send on');
    if (missing.length) { $('err1').textContent = 'Please complete the required fields: ' + missing.join(', ') + '.'; return; }
    $('err1').textContent = '';
    pending = { payee: $('to').value, amount };
    const rows = [['From', $('from').selectedOptions[0].text], ['Pay to', PAYEES[pending.payee]],
      ['Amount', '$' + amount.toFixed(2)], ['Send on', $('date').selectedOptions[0].text], ['Memo', $('memo').value || '(none)']];
    $('review').replaceChildren(...rows.map(([k, v]) => {
      const tr = document.createElement('tr');
      for (const t of [k, v]) { const td = document.createElement('td'); td.textContent = t; tr.append(td); }
      return tr;
    }));
    $('step1').hidden = true; $('step2').hidden = false;
    window.scrollTo(0, 0);
  });
  $('edit').addEventListener('click', () => { $('step2').hidden = true; $('step1').hidden = false; });
  $('confirm').addEventListener('click', async () => {
    $('confirm').disabled = true;
    if (!(await submit(pending.payee, pending.amount, $('err2')))) $('confirm').disabled = false;
  });
}

if (sent) showDone(sent);

// The kill switch, live: if this phone's treatment changes in FME (a kill,
// a rollout change, a beta target added), reload into the other design.
setInterval(async () => {
  if (document.hidden) return;
  const res = await fetch(BASE + '/api/flow' + Q, { cache: 'no-store' }).catch(() => null);
  if (!res || !res.ok) return;
  const flow = await res.json();
  if (flow.treatment !== TREATMENT) { sessionStorage.setItem('flipped', '1'); location.reload(); return; }
  // Dynamic config, live: restyle in place, so a half-finished send isn't lost.
  if (TREATMENT === 'on' && (flow.look.accent !== LOOK.accent || flow.look.cta !== LOOK.cta)) {
    LOOK = flow.look;
    document.getElementById('main').style.setProperty('--accent', LOOK.accent);
    relabel();
    const f = document.getElementById('flipped');
    f.textContent = 'Restyled live from Harness: the dynamic config changed.';
    f.hidden = false;
  }
}, 4000);
</script></body></html>`;
}

// --- Projector page ----------------------------------------------------------

const projectorStyle = `
  /* Sized off the viewport so one layout fills a 720p or 4K projector. */
  body { background: #101021; color: #f2f2f7; min-height: 100vh; display: flex; flex-direction: column; }
  header { padding: 2.2vw 2.5vw .5vw; display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; flex-wrap: wrap; }
  header h1 { margin: 0; font-size: clamp(1.6rem, 2.6vw, 3.6rem); }
  header .meta { color: #8a8ca5; font-size: clamp(.75rem, .8vw, 1.1rem); }
  main { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) clamp(15rem, 24vw, 34rem);
    gap: 2vw; padding: 1.2vw 2.5vw; align-items: stretch; }
  .arm { min-width: 0; background: #1c1c33; border-radius: 18px; padding: 2vw; border-top: 6px solid var(--c);
    display: flex; flex-direction: column; }
  .arm .tag { align-self: flex-start; padding: .15rem .6rem; border-radius: 6px; font-size: clamp(.75rem, .8vw, 1.1rem); font-weight: 700; background: var(--c); color: #fff; }
  .arm h2 { font-size: clamp(1.8rem, 2.8vw, 4rem); margin: .5rem 0 .2rem; }
  .arm .sub { color: #a9abc6; margin: 0 0 2vw; font-size: clamp(.95rem, 1.15vw, 1.6rem); }
  .nums { display: grid; grid-template-columns: 1fr 1fr; gap: 1vw; margin-bottom: 2vw; }
  .num { min-width: 0; }
  .num b { display: block; font-size: clamp(2.6rem, 5.6vw, 8rem); line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .num span { display: block; color: #a9abc6; font-size: clamp(.9rem, 1.1vw, 1.5rem); margin-top: .3rem; }
  .dots { flex: 1; display: flex; flex-wrap: wrap; gap: .6vw; align-content: center; }
  .dot { width: clamp(14px, 1.9vw, 48px); height: clamp(14px, 1.9vw, 48px); border-radius: 50%; background: #34344f; transition: background .4s; }
  .dot.on { background: var(--c); }
  .legend { color: #8a8ca5; font-size: clamp(.8rem, .95vw, 1.3rem); margin-top: auto; padding-top: 1vw; }
  .warn { color: #ff8a80; font-weight: 700; font-size: clamp(1rem, 1.3vw, 1.8rem); }
  .warn:not(:empty) { margin-top: .6rem; }
  .qr { background: #fff; border-radius: 18px; padding: 1.4vw; text-align: center; color: #1d1e2c;
    display: flex; flex-direction: column; justify-content: center; }
  .qr svg { width: 100%; height: auto; }
  .qr .big { font-size: clamp(1.1rem, 1.7vw, 2.4rem); font-weight: 800; margin: .3rem 0; }
  .qr p { margin: .5rem 0 0; font-size: clamp(.8rem, .95vw, 1.3rem); word-break: break-all; }
  .qr .task { background: #101021; color: #fff; border-radius: 10px; padding: .8vw; margin-top: .6vw; font-size: clamp(.95rem, 1.3vw, 1.8rem); font-weight: 700; }
  .qr.bench { text-align: left; justify-content: flex-start; gap: .7rem; background: #1c1c33; color: #f2f2f7; border-top: 6px solid #7b3fe4; padding: 1.6vw; }
  .qr.bench h3 { margin: 0; font-size: clamp(1.1rem, 1.5vw, 2rem); }
  .qr.bench p { margin: 0; color: #a9abc6; font-size: clamp(.82rem, .95vw, 1.2rem); word-break: normal; line-height: 1.45; }
  .qr.bench .sim-btns { display: flex; gap: .5rem; flex-wrap: wrap; margin-top: .3rem; }
  .qr.bench button { cursor: pointer; font-family: inherit; font-weight: 700; font-size: clamp(.85rem, 1vw, 1.2rem); padding: .65rem .95rem; border-radius: 10px; border: 0; background: #00ADE4; color: #fff; }
  .qr.bench button.sec { background: #2d2d4a; color: #d8d9ec; }
  .qr.bench button:disabled { opacity: .5; cursor: default; }
  .qr.bench .personas { display: flex; flex-direction: column; gap: .35rem; margin-top: .3rem; font-size: clamp(.8rem, .9vw, 1.1rem); }
  .qr.bench .personas a { color: #5cc8ff; text-decoration: none; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .qr.bench .personas a:hover { text-decoration: underline; }
  #sim-status { min-height: 1.3em; color: #5ce0a8; font-size: clamp(.8rem, .9vw, 1.1rem); font-weight: 600; }
  #note { padding: .4vw 2.5vw 1.5vw; color: #8a8ca5; font-size: clamp(.8rem, 1vw, 1.4rem); min-height: 1.5em; }
  @media (max-width: 900px) {
    body { display: block; }
    main { grid-template-columns: 1fr; padding: 1rem; gap: 1rem; }
    header { padding: 1rem 1rem 0; }
    .arm { padding: 1.2rem; }
    .num b { font-size: 3rem; }
    .dot { width: 14px; height: 14px; }
    .dots { gap: 5px; }
    .qr { order: -1; max-width: 18rem; margin: 0 auto; padding: 1rem; }
  }
`;

const ARMS = {
  off: { title: 'Classic', sub: 'The form we have today: four fields, review, confirm', tag: 'control · off', color: '#8a8ca5' },
  on: { title: 'QuickSend', sub: 'The redesign: tap a person, tap an amount, send', tag: 'challenger · on', color: '#00ADE4' },
};

function resultsPage({ cfg, results, appUrl, qrSvg, payees, mission }) {
  const base = cfg.basePath;
  const target = payees.find((p) => p.id === mission.payee);
  const arm = (t) => `<div class="arm" id="arm-${t}" style="--c:${ARMS[t].color}">
    <span class="tag">${esc(ARMS[t].tag)}</span><h2>${esc(ARMS[t].title)}</h2><p class="sub">${esc(ARMS[t].sub)}</p>
    <div class="nums"><div class="num"><b data-k="rate">–</b><span data-k="rateText">finished the task</span></div>
      <div class="num"><b data-k="time">–</b><span>median time to send</span></div></div>
    <div class="dots" data-k="dots"></div><div class="legend" data-k="legend"></div><div class="warn" data-k="warn"></div></div>`;
  const sidePanel = cfg.workshopMode
    ? `<div class="qr bench"><span class="tag" style="align-self:flex-start;padding:.15rem .6rem;border-radius:6px;font-size:.8rem;font-weight:700;background:#7b3fe4;color:#fff">workshop lab</span>
    <h3>Test Bench</h3>
    <div class="task" style="margin:0">🎯 Send $${esc(mission.amount)} to ${esc(target.name)}</div>
    <p>Drive synthetic users against your live FME flag and watch both arms update in real time:</p>
    <div class="sim-btns">
      <button id="sim-btn" type="button">▶ Simulate 50 Users</button>
      <button id="rst-btn" class="sec" type="button">Reset Board</button>
    </div>
    <div id="sim-status"></div>
    <p style="margin-top:.3rem"><strong>Preview a specific user</strong> (opens in a new tab):</p>
    <div class="personas">
      <a href="${esc(base || '')}/?user=qa-alice" target="_blank" rel="noopener">/?user=qa-alice (QA target)</a>
      <a href="${esc(base || '')}/?user=qa-bob" target="_blank" rel="noopener">/?user=qa-bob (QA target)</a>
      <a id="rand-user" href="${esc(base || '')}/?user=u-demo01" target="_blank" rel="noopener">/?user=u-demo01 (random user)</a>
    </div></div>`
    : `<div class="qr">${qrSvg}<div class="big">📱 Scan with your phone</div>
    <div class="task">🎯 Send $${esc(mission.amount)} to ${esc(target.name)}</div><p>${esc(appUrl)}</p></div>`;
  return `${head(`Classic vs QuickSend · ${cfg.envName}`, projectorStyle)}
<body>
<header><h1>Which design gets the money there?</h1>
  <div class="meta">Experiment <b>${esc(cfg.flag)}</b> · env <b>${esc(cfg.envName)}</b> · v${esc(cfg.version)}</div></header>
<main>
  ${arm('off')}
  ${arm('on')}
  ${sidePanel}
</main>
<div id="note"></div>
<script>
const BASE = ${json(base)};
const MAX_DOTS = 120;
function render(r) {
  let synthetic = 0;
  for (const t of ['off', 'on']) {
    const box = document.getElementById('arm-' + t);
    const q = (k) => box.querySelector('[data-k="' + k + '"]');
    const a = r.arms.find((x) => x.treatment === t) || { viewers: 0, senders: 0, medianSeconds: null, synthetic: 0, errors: 0 };
    synthetic += a.synthetic;
    q('rate').textContent = a.viewers ? Math.round((100 * a.senders) / a.viewers) + '%' : '–';
    q('rateText').textContent = a.senders + ' of ' + a.viewers + ' finished the task';
    q('time').textContent = a.medianSeconds == null ? '–' : a.medianSeconds.toFixed(1) + 's';
    // One dot per person (or per few, in a big room): filled once they've sent.
    const per = Math.max(1, Math.ceil(a.viewers / MAX_DOTS));
    const n = Math.ceil(a.viewers / per), filled = Math.floor(a.senders / per);
    const dots = q('dots');
    while (dots.children.length < n) { const d = document.createElement('div'); d.className = 'dot'; dots.append(d); }
    while (dots.children.length > n) dots.lastChild.remove();
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < filled));
    q('legend').textContent = a.viewers ? (per > 1 ? 'Each dot is ' + per + ' people. ' : 'Each dot is a person. ') + 'Filled: sent.' : 'Waiting for the first phone…';
    q('warn').textContent = a.errors ? '⚠ ' + a.errors + ' failed transfer' + (a.errors === 1 ? '' : 's') : '';
  }
  document.getElementById('note').textContent = synthetic
    ? synthetic + ' of these transfers came from the synthetic traffic generator, not people in the room.' : '';
}
render(${json(results)});
new EventSource(BASE + '/api/events').onmessage = (e) => render(JSON.parse(e.data));
const simBtn = document.getElementById('sim-btn');
if (simBtn) {
  const statusEl = document.getElementById('sim-status');
  const rstBtn = document.getElementById('rst-btn');
  const randLink = document.getElementById('rand-user');
  const rollRandom = () => {
    if (!randLink) return;
    const id = 'u-' + Math.random().toString(16).slice(2, 8);
    randLink.href = BASE + '/?user=' + id;
    randLink.textContent = '/?user=' + id + ' (random user)';
  };
  rollRandom();
  if (randLink) randLink.addEventListener('click', () => setTimeout(rollRandom, 200));
  simBtn.addEventListener('click', async () => {
    simBtn.disabled = true;
    statusEl.textContent = 'Sending 50 synthetic users…';
    const res = await fetch(BASE + '/api/simulate?users=50&duration=6', { method: 'POST' }).catch(() => null);
    if (res && res.ok) {
      const b = await res.json();
      statusEl.textContent = 'Sent ' + b.users + ' users (' + b.sent + ' completed' + (b.errors ? ', ' + b.errors + ' failed' : '') + ').';
    } else {
      statusEl.textContent = 'Simulation failed — check QuickSend pod.';
    }
    simBtn.disabled = false;
  });
  if (rstBtn) rstBtn.addEventListener('click', async () => {
    await fetch(BASE + '/api/reset', { method: 'POST' }).catch(() => null);
    statusEl.textContent = 'Board cleared.';
  });
}
</script></body></html>`;
}

module.exports = { sendPage, resultsPage, esc };
