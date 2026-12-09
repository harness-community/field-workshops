'use strict';

// QuickSend: a send-money screen with one FME flag. Half the room gets the
// classic transfer form ("off"), half gets the one-tap redesign ("on"), and
// everyone has the same task: send $20 to Alex Kim. The experiment asks
// which design gets more people to finish, and faster. Tallies live in
// memory (no database), so run one replica and expect a redeploy to reset
// the counts. FME keeps the experiment data.

const http = require('node:http');
const crypto = require('node:crypto');
const { SplitFactory } = require('@splitsoftware/splitio');
const QRCode = require('qrcode');
const { sendPage, resultsPage } = require('./pages');

const PAYEES = [
  { id: 'alex', name: 'Alex Kim', color: '#0278d5' },
  { id: 'priya', name: 'Priya Shah', color: '#e8476a' },
  { id: 'sam', name: 'Sam Rivera', color: '#1aa179' },
  { id: 'jordan', name: 'Jordan Lee', color: '#f2a516' },
];
const MISSION = { payee: 'alex', amount: 20 };
const payeeById = new Map(PAYEES.map((p) => [p.id, p]));

// ON_ERROR_RATE is a fraction from 0 to 1. Anything else ("None", "25") would
// otherwise turn fault injection silently off or up to 100%, so warn and clamp.
function rate(value) {
  if (value === undefined || value === '') return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 1) {
    console.warn(`ON_ERROR_RATE=${value} is not a fraction from 0 to 1; using ${Number.isFinite(n) && n > 1 ? 1 : 0}`);
    return Number.isFinite(n) && n > 1 ? 1 : 0;
  }
  return n;
}

function loadConfig(env = process.env) {
  const basePath = (env.BASE_PATH || '').replace(/\/+$/, '');
  return {
    port: Number(env.PORT || 8080),
    // Trimmed: a key file written with a trailing newline would otherwise fail auth.
    sdkKey: (env.FME_SDK_KEY || '').trim() || 'localhost',
    localhostFile: env.FME_LOCALHOST_FILE,
    flag: env.FLAG_NAME || 'quicksend_redesign',
    trafficType: env.TRAFFIC_TYPE || 'user',
    envName: env.ENV_NAME || 'local',
    version: env.APP_VERSION || 'dev',
    basePath: basePath === '/' ? '' : basePath,
    // Where the QR code points. Defaults to the Host header the request came in on.
    publicUrl: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
    // Fault injection for the "on" treatment: a bad release of the redesign,
    // so a run can show Metric Check failing and the kill switch. 0 is healthy.
    onErrorRate: rate(env.ON_ERROR_RATE),
    onLatencyMs: Math.max(0, Number(env.ON_LATENCY_MS) || 0),
    // Rehearsal without FME: in localhost mode, split users 50/50 by a hash
    // of their id instead of reading the flag file. Ignored with a real key.
    localSplit: env.LOCAL_SPLIT === '1' && ((env.FME_SDK_KEY || '').trim() || 'localhost') === 'localhost',
    // Instruqt workshop mode: replaces the phone QR code on /results with a
    // browser test bench and enables POST /api/simulate + POST /api/reset so
    // sandboxes and delegate steps can drive synthetic users without host Node.
    workshopMode: env.WORKSHOP_MODE === '1',
  };
}

function createFmeClient(cfg) {
  const settings = {
    core: { authorizationKey: cfg.sdkKey },
    startup: { readyTimeout: 10 },
    // Send every impression (no 1-hour OPTIMIZED dedupe) and flush quickly so
    // deterministic workshop user keys can be reused without inflating MTKs.
    sync: { impressionsMode: 'DEBUG' },
    scheduler: {
      featuresRefreshRate: 5,
      segmentsRefreshRate: 15,
      impressionsRefreshRate: 10,
      eventsPushRate: 5,
    },
    debug: cfg.sdkKey === 'localhost' ? false : 'WARN',
  };
  if (cfg.sdkKey === 'localhost' && cfg.localhostFile) {
    settings.features = cfg.localhostFile;
  }
  const factory = SplitFactory(settings);
  const client = factory.client();
  client._manager = factory.manager();
  return client;
}

// Dynamic config on the "on" treatment restyles the redesign without a
// redeploy: {"accent":"#00ADE4","cta":"Send"}. Anything malformed is ignored.
function resolveLook(config) {
  const look = { accent: '#00ADE4', cta: 'Send' };
  if (!config) return look;
  let parsed;
  try { parsed = JSON.parse(config); } catch { return look; }
  if (!parsed || typeof parsed !== 'object') return look;
  if (typeof parsed.accent === 'string' && /^#[0-9a-f]{6}$/i.test(parsed.accent)) look.accent = parsed.accent;
  if (typeof parsed.cta === 'string' && parsed.cta.trim() && parsed.cta.length <= 20) look.cta = parsed.cta.trim();
  return look;
}

// In-memory tallies per treatment. Viewers and senders are keyed by user id,
// so reloads and repeat sends don't inflate the numbers: a user's first send
// is the one that counts.
function createStore() {
  const arms = new Map();
  const sent = new Map();

  const arm = (treatment) => {
    let a = arms.get(treatment);
    if (!a) {
      a = { treatment, viewers: new Set(), senders: new Map(), correct: 0, synthetic: 0, errors: 0 };
      arms.set(treatment, a);
    }
    return a;
  };

  return {
    view(treatment, user) { arm(treatment).viewers.add(user); },
    sentBy(user) { return sent.get(user) || null; },
    error(treatment) { arm(treatment).errors += 1; },
    // Returns true for the user's first send, false for a repeat.
    send(treatment, user, { payee, amount, seconds }) {
      if (sent.has(user)) return false;
      const a = arm(treatment);
      const correct = payee === MISSION.payee && amount === MISSION.amount;
      a.viewers.add(user);
      a.senders.set(user, seconds);
      if (correct) a.correct += 1;
      if (user.startsWith('synth-')) a.synthetic += 1;
      sent.set(user, { treatment, payee, amount, seconds, correct });
      return true;
    },
    reset() {
      arms.clear();
      sent.clear();
    },
    results() {
      return { arms: [...arms.values()].map(serialize) };
    },
  };
}

function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((x, y) => x - y);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function serialize(a) {
  const m = median([...a.senders.values()]);
  return {
    treatment: a.treatment, viewers: a.viewers.size, senders: a.senders.size, correct: a.correct,
    medianSeconds: m === null ? null : Math.round(m * 10) / 10, synthetic: a.synthetic, errors: a.errors,
  };
}

function send(res, status, body, type = 'application/json', headers = {}) {
  const payload = type === 'application/json' ? JSON.stringify(body) : body;
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers });
  res.end(payload);
}

function readBody(req, limit = 1024) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > limit) reject(new Error('body too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

// The FME key is the user id: ?user= for the traffic generator and tests,
// otherwise a cookie, minted on first visit.
function userFrom(req, url) {
  const fromQuery = url.searchParams.get('user');
  if (fromQuery && /^[A-Za-z0-9-]{1,64}$/.test(fromQuery)) return { user: fromQuery, cookie: null };
  const match = /(?:^|;\s*)uid=([A-Za-z0-9-]+)/.exec(req.headers.cookie || '');
  if (match) return { user: match[1], cookie: null };
  const user = `u-${crypto.randomBytes(3).toString('hex')}`;
  return { user, cookie: user };
}

function createServer(cfg, client) {
  let ready = false;
  const flagInfo = () => {
    try {
      const view = client._manager && client._manager.split(cfg.flag);
      return view
        ? { flag: cfg.flag, changeNumber: view.changeNumber, killed: view.killed, treatments: view.treatments }
        : { flag: cfg.flag, changeNumber: null };
    } catch {
      return { flag: cfg.flag, changeNumber: null };
    }
  };
  client.whenReady().then(() => { ready = true; }, () => { ready = false; });
  client.on(client.Event.SDK_READY, () => {
    ready = true;
    if (cfg.sdkKey !== 'localhost') console.log('fme sdk_ready', JSON.stringify(flagInfo()));
  });
  if (client.Event && client.Event.SDK_UPDATE) {
    client.on(client.Event.SDK_UPDATE, () => {
      if (cfg.sdkKey !== 'localhost') console.log('fme sdk_update', JSON.stringify(flagInfo()));
    });
  }

  const store = createStore();
  const listeners = new Set();
  const broadcast = () => {
    const frame = `data: ${JSON.stringify(store.results())}\n\n`;
    for (const res of listeners) res.write(frame);
  };
  // Keeps SSE connections open through proxies' idle timeouts.
  const heartbeat = setInterval(() => { for (const res of listeners) res.write(': ping\n\n'); }, 15000);
  heartbeat.unref();

  // "control" means the SDK isn't ready, the flag doesn't exist yet, or it
  // was killed with a default of "off": everyone gets the classic form.
  const evaluate = (user) => {
    const { treatment, config } = client.getTreatmentWithConfig(user, cfg.flag, { env: cfg.envName });
    let arm = treatment === 'on' ? 'on' : 'off';
    if (cfg.localSplit && arm === 'off') arm = crypto.createHash('sha1').update(user).digest()[0] % 2 ? 'on' : 'off';
    return { treatment: arm, look: resolveLook(arm === 'on' ? config : null) };
  };
  const track = (user, event, value, props) =>
    client.track(user, cfg.trafficType, event, value, { env: cfg.envName, ...props });

  // Synthetic user simulation for WORKSHOP_MODE=1: matches scripts/traffic.js
  // profiles so FME receives realistic impressions, transfer_sent, send_latency_ms
  // and (when ON_ERROR_RATE > 0) app_error events.
  const SIM_PROFILE = {
    on: { finish: 0.86, secs: [4, 11], accurate: 0.96 },
    off: { finish: 0.62, secs: [14, 40], accurate: 0.88 },
  };
  const PAYEE_IDS = PAYEES.map((p) => p.id);
  const AMOUNTS = [5, 10, 20, 50];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Each synthetic key rolls the same outcome on every run: a fresh roll per
  // run would give a key that gave up last time another chance to send, so
  // repeated simulations over the same key pool would push both arms toward
  // 100% completion and erase the difference the experiment is measuring.
  const roll = (user, salt) => crypto.createHash('sha1').update(`${user}:${salt}`).digest().readUInt32BE(0) / 0x100000000;

  async function simulateTraffic({ users = 60, durationSec = 8, concurrency = 10, prefix = '' } = {}) {
    const total = Math.max(1, Math.min(500, Math.round(Number(users) || 60)));
    const durMs = Math.max(0, Math.min(120, Number(durationSec) >= 0 ? Number(durationSec) : 8)) * 1000;
    const workers = Math.max(1, Math.min(20, Math.round(Number(concurrency) || 10)));
    // Default to a fixed synthetic key pool (synth-ws-0..N) so repeated lab
    // runs and multi-student workshops reuse the same ~300 MTKs instead of
    // minting hundreds of new Monthly Tracked Keys on every simulation.
    const pfx = `synth-${prefix || 'ws'}`;
    const gap = total > 0 ? durMs / total : 0;
    const stats = { users: 0, sent: 0, errors: 0, byTreatment: {} };
    let next = 0;

    const visitOne = async (u) => {
      const { treatment } = evaluate(u);
      store.view(treatment, u);
      stats.users += 1;
      const bucket = (stats.byTreatment[treatment] ||= { users: 0, sent: 0, errors: 0 });
      bucket.users += 1;
      // Ensure event timestamps are strictly after the impression timestamp.
      await sleep(5);

      const prof = SIM_PROFILE[treatment] || SIM_PROFILE.off;
      if (roll(u, 'finish') >= prof.finish) {
        broadcast();
        return;
      }
      const right = roll(u, 'accurate') < prof.accurate;
      const payee = right ? MISSION.payee : PAYEE_IDS[Math.floor(roll(u, 'payee') * PAYEE_IDS.length)];
      const amount = right ? MISSION.amount : AMOUNTS[Math.floor(roll(u, 'amount') * AMOUNTS.length)];
      const seconds = Math.round((prof.secs[0] + roll(u, 'secs') * (prof.secs[1] - prof.secs[0])) * 10) / 10;

      const started = Date.now();
      if (treatment === 'on' && cfg.onLatencyMs > 0) await sleep(cfg.onLatencyMs);
      if (treatment === 'on' && roll(u, 'error') < cfg.onErrorRate) {
        store.error(treatment);
        track(u, 'app_error', null, { route: 'send', treatment });
        stats.errors += 1;
        bucket.errors += 1;
        broadcast();
        return;
      }
      if (store.send(treatment, u, { payee, amount, seconds })) {
        track(u, 'transfer_sent', seconds, {
          treatment, payee, amount, correct: payee === MISSION.payee && amount === MISSION.amount,
        });
      }
      track(u, 'send_latency_ms', Date.now() - started, { treatment });
      stats.sent += 1;
      bucket.sent += 1;
      broadcast();
    };

    await Promise.all(Array.from({ length: Math.min(workers, total) }, async () => {
      while (next < total) {
        const u = `${pfx}-${next++}`;
        await visitOne(u);
        if (gap > 0) await sleep(gap * workers);
      }
    }));
    return stats;
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://app');
    let path = url.pathname;
    if (cfg.basePath && path.startsWith(cfg.basePath)) {
      path = path.slice(cfg.basePath.length) || '/';
    }

    try {
      if (req.method === 'GET' && path === '/health') {
        return send(res, ready ? 200 : 503, { status: ready ? 'ok' : 'starting', fmeReady: ready });
      }
      if (req.method === 'GET' && path === '/version') {
        return send(res, 200, { version: cfg.version, env: cfg.envName, flag: cfg.flag });
      }

      if (req.method === 'GET' && (path === '/' || path === '/api/flow')) {
        const { user, cookie } = userFrom(req, url);
        const { treatment, look } = evaluate(user);
        store.view(treatment, user);
        const headers = cookie
          ? { 'Set-Cookie': `uid=${cookie}; Path=${cfg.basePath || '/'}; Max-Age=2592000; HttpOnly; SameSite=Lax` }
          : {};
        const sent = store.sentBy(user);
        if (path === '/api/flow') return send(res, 200, { user, flag: cfg.flag, treatment, look, sent }, undefined, headers);
        return send(res, 200, sendPage({ cfg, user, treatment, look, sent, payees: PAYEES, mission: MISSION }),
          'text/html; charset=utf-8', headers);
      }

      if (req.method === 'POST' && path === '/api/send') {
        const { user } = userFrom(req, url);
        let body = {};
        try { body = JSON.parse((await readBody(req)) || '{}'); } catch { body = {}; }
        const pick = (k) => body[k] ?? url.searchParams.get(k);
        const payee = pick('payee');
        const amount = Number(pick('amount'));
        const elapsedMs = Number(pick('elapsedMs'));
        if (!payeeById.has(payee)) return send(res, 400, { error: 'unknown payee' });
        if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) return send(res, 400, { error: 'bad amount' });
        // The phone's own clock, from page load to the send tap. Clamp it, so
        // one tab left open over lunch can't skew the median.
        const seconds = Math.round(Math.min(Math.max(Number.isFinite(elapsedMs) ? elapsedMs : 0, 0), 600000) / 100) / 10;

        const { treatment } = evaluate(user);
        const started = Date.now();
        if (treatment === 'on' && cfg.onLatencyMs > 0) {
          await new Promise((r) => setTimeout(r, cfg.onLatencyMs));
        }
        if (treatment === 'on' && Math.random() < cfg.onErrorRate) {
          store.error(treatment);
          track(user, 'app_error', null, { route: 'send', treatment });
          broadcast();
          return send(res, 500, { treatment, error: 'transfer failed' });
        }

        const first = store.send(treatment, user, { payee, amount, seconds });
        // transfer_sent fires once per user: completion is "% of users with
        // transfer_sent", and its value is the seconds it took.
        if (first) {
          track(user, 'transfer_sent', seconds, {
            treatment, payee, amount, correct: payee === MISSION.payee && amount === MISSION.amount,
          });
        }
        track(user, 'send_latency_ms', Date.now() - started, { treatment });
        broadcast();
        return send(res, 200, { treatment, first, sent: store.sentBy(user) });
      }

      if (req.method === 'GET' && cfg.workshopMode && path === '/api/flag-info') {
        return send(res, 200, flagInfo());
      }

      if (req.method === 'POST' && cfg.workshopMode && path === '/api/reset') {
        store.reset();
        broadcast();
        return send(res, 200, { ok: true });
      }

      if (req.method === 'POST' && cfg.workshopMode && path === '/api/simulate') {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || '{}'); } catch { body = {}; }
        const pick = (k) => body[k] ?? url.searchParams.get(k);
        if (pick('reset') === '1' || pick('reset') === true || pick('reset') === 'true') {
          store.reset();
          broadcast();
        }
        const stats = await simulateTraffic({
          users: pick('users') ?? 60,
          durationSec: pick('duration') ?? 6,
          concurrency: pick('concurrency') ?? 10,
          prefix: String(pick('prefix') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 16),
        });
        return send(res, 200, { ...stats, flagInfo: flagInfo() });
      }

      if (req.method === 'GET' && path === '/api/results') {
        return send(res, 200, store.results());
      }

      if (req.method === 'GET' && path === '/api/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
        res.write(`data: ${JSON.stringify(store.results())}\n\n`);
        listeners.add(res);
        req.on('close', () => listeners.delete(res));
        return undefined;
      }

      if (req.method === 'GET' && path === '/results') {
        const proto = req.headers['x-forwarded-proto'] || 'http';
        const appUrl = `${cfg.publicUrl || `${proto}://${req.headers.host}${cfg.basePath}`}/`;
        const qrSvg = await QRCode.toString(appUrl, { type: 'svg', margin: 1 });
        return send(res, 200, resultsPage({ cfg, results: store.results(), appUrl, qrSvg, payees: PAYEES, mission: MISSION }),
          'text/html; charset=utf-8');
      }

      return send(res, 404, { error: 'not found' });
    } catch (err) {
      console.error(err);
      return send(res, 500, { error: 'internal error' });
    }
  });

  server.on('close', () => clearInterval(heartbeat));
  return server;
}

if (require.main === module) {
  const cfg = loadConfig();
  const client = createFmeClient(cfg);
  const server = createServer(cfg, client);
  server.listen(cfg.port, () => {
    console.log(`listening on :${cfg.port} env=${cfg.envName} version=${cfg.version} flag=${cfg.flag}`);
  });
  // On SIGTERM, destroy() flushes queued impressions and events so the last
  // minutes of data aren't lost. Open SSE streams would otherwise hold the
  // server open.
  const shutdown = () => {
    server.close();
    server.closeAllConnections();
    client.destroy().finally(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { loadConfig, createFmeClient, createServer, createStore, resolveLook, PAYEES, MISSION };
