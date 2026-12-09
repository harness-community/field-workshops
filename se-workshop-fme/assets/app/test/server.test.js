'use strict';

// Runs the app with the FME SDK in localhost mode: flag treatments come from
// test/flags.yaml, and nothing talks to Harness.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadConfig, createFmeClient, createServer, resolveLook } = require('../src/server');

let server;
let client;
let base;

const sendMoney = (user, body) =>
  fetch(`${base}/api/send?user=${user}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
const results = async () => (await fetch(`${base}/api/results`)).json();
const arm = (r, t) => r.arms.find((a) => a.treatment === t);

before(async () => {
  const cfg = loadConfig({
    ENV_NAME: 'test-env',
    APP_VERSION: '1.2.3',
    BASE_PATH: '/test-env',
    FME_LOCALHOST_FILE: path.join(__dirname, 'flags.yaml'),
    ON_ERROR_RATE: '1',
  });
  client = createFmeClient(cfg);
  server = createServer(cfg, client);
  await new Promise((r) => server.listen(0, r));
  await client.whenReady();
  base = `http://127.0.0.1:${server.address().port}/test-env`;
});

after(async () => {
  server.close();
  server.closeAllConnections();
  await client.destroy();
});

test('health reports ready once the SDK is up', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok', fmeReady: true });
});

test('version reports build, environment and flag', async () => {
  const body = await (await fetch(`${base}/version`)).json();
  assert.deepEqual(body, { version: '1.2.3', env: 'test-env', flag: 'quicksend_redesign' });
});

test('the treatment picks the design, and "on" gets its dynamic config', async () => {
  const on = await (await fetch(`${base}/api/flow?user=qa-alice`)).json();
  const off = await (await fetch(`${base}/api/flow?user=someone-else`)).json();
  assert.equal(on.treatment, 'on');
  assert.equal(on.look.accent, '#7b3fe4');
  assert.equal(off.treatment, 'off');
  assert.equal(off.look.accent, '#00ADE4');
});

test('first visit sets a user cookie and serves the classic form', async () => {
  const res = await fetch(`${base}/`);
  assert.match(res.headers.get('set-cookie'), /^uid=u-[0-9a-f]{6}; Path=\/test-env;/);
  const html = await res.text();
  assert.match(html, /Pay a Person/);
  assert.match(html, /Send \$20 to Alex Kim/);
  assert.match(html, /width=device-width/);
});

test('the on treatment serves QuickSend', async () => {
  const html = await (await fetch(`${base}/?user=qa-alice`)).text();
  assert.match(html, /class="quick"/);
  assert.doesNotMatch(html, /Pay a Person/);
});

test('a user counts once: the first send is the one that counts', async () => {
  await fetch(`${base}/api/flow?user=dana`);
  await fetch(`${base}/api/flow?user=erin`); // looked, didn't send
  let body = await (await sendMoney('dana', { payee: 'alex', amount: 20, elapsedMs: 12345 })).json();
  assert.equal(body.first, true);
  assert.deepEqual(body.sent, { treatment: 'off', payee: 'alex', amount: 20, seconds: 12.3, correct: true });
  body = await (await sendMoney('dana', { payee: 'sam', amount: 5, elapsedMs: 1000 })).json();
  assert.equal(body.first, false);
  assert.equal(body.sent.payee, 'alex');
  const off = arm(await results(), 'off');
  assert.ok(off.viewers > off.senders, 'completion denominator counts people who looked and left');
  assert.equal(off.medianSeconds, 12.3);
});

test('a wrong payee or amount still sends, but is not correct', async () => {
  const body = await (await sendMoney('frank', { payee: 'priya', amount: 20, elapsedMs: 9000 })).json();
  assert.equal(body.sent.correct, false);
});

test('synthetic users are counted separately', async () => {
  await sendMoney('synth-test-1', { payee: 'alex', amount: 20, elapsedMs: 20000 });
  assert.equal(arm(await results(), 'off').synthetic, 1);
});

test('injected errors hit only the on treatment, and show on the projector', async () => {
  assert.equal((await sendMoney('qa-bob', { payee: 'alex', amount: 20, elapsedMs: 5000 })).status, 500);
  assert.equal((await sendMoney('gina', { payee: 'alex', amount: 20, elapsedMs: 5000 })).status, 200);
  assert.equal(arm(await results(), 'on').errors, 1);
});

test('bad sends are rejected', async () => {
  assert.equal((await sendMoney('hal', { payee: 'nobody', amount: 20 })).status, 400);
  assert.equal((await sendMoney('hal', { payee: 'alex', amount: -1 })).status, 400);
  assert.equal((await sendMoney('hal', { payee: 'alex', amount: 'lots' })).status, 400);
});

test('elapsed time is clamped to ten minutes', async () => {
  const body = await (await sendMoney('ivan', { payee: 'alex', amount: 20, elapsedMs: 9e9 })).json();
  assert.equal(body.sent.seconds, 600);
});

test('a malformed user id falls back to a cookie id', async () => {
  const body = await (await fetch(`${base}/api/flow?user=${encodeURIComponent('<script>')}`)).json();
  assert.match(body.user, /^u-[0-9a-f]{6}$/);
});

test('results page shows the QR code, the task and both arms', async () => {
  const html = await (await fetch(`${base}/results`)).text();
  assert.match(html, /<svg/);
  assert.match(html, /Scan with your phone/);
  assert.match(html, /Send \$20 to Alex Kim/);
  assert.match(html, /Classic/);
  assert.match(html, /QuickSend/);
});

test('event stream sends current results on connect', async () => {
  const ac = new AbortController();
  const res = await fetch(`${base}/api/events`, { signal: ac.signal });
  assert.equal(res.headers.get('content-type'), 'text/event-stream');
  const { value } = await res.body.getReader().read();
  ac.abort();
  assert.match(Buffer.from(value).toString(), /^data: \{"arms":/);
});

test('ON_ERROR_RATE outside 0..1 is clamped instead of silently ignored', () => {
  assert.equal(loadConfig({ ON_ERROR_RATE: '0.5' }).onErrorRate, 0.5);
  assert.equal(loadConfig({ ON_ERROR_RATE: 'None' }).onErrorRate, 0);
  assert.equal(loadConfig({ ON_ERROR_RATE: '25' }).onErrorRate, 1);
  assert.equal(loadConfig({}).onErrorRate, 0);
  assert.equal(loadConfig({ FME_SDK_KEY: ' abc\n' }).sdkKey, 'abc');
});

test('dynamic config falls back safely', () => {
  assert.deepEqual(resolveLook('{"accent":"#ff0000","cta":"Pay"}'), { accent: '#ff0000', cta: 'Pay' });
  assert.deepEqual(resolveLook('not json'), { accent: '#00ADE4', cta: 'Send' });
  assert.deepEqual(resolveLook('{"accent":"red; background:url(x)"}'), { accent: '#00ADE4', cta: 'Send' });
  assert.deepEqual(resolveLook(null), { accent: '#00ADE4', cta: 'Send' });
});

test('unknown routes 404, including workshop endpoints when WORKSHOP_MODE is off', async () => {
  assert.equal((await fetch(`${base}/nope`)).status, 404);
  assert.equal((await fetch(`${base}/api/simulate`, { method: 'POST' })).status, 404);
  assert.equal((await fetch(`${base}/api/reset`, { method: 'POST' })).status, 404);
});

test('WORKSHOP_MODE=1 shows Test Bench on /results and enables /api/simulate and /api/reset', async () => {
  const wCfg = loadConfig({
    ENV_NAME: 'workshop-env',
    FME_LOCALHOST_FILE: path.join(__dirname, 'flags.yaml'),
    LOCAL_SPLIT: '1',
    WORKSHOP_MODE: '1',
  });
  const wClient = createFmeClient(wCfg);
  const wServer = createServer(wCfg, wClient);
  await new Promise((r) => wServer.listen(0, r));
  await wClient.whenReady();
  const wBase = `http://127.0.0.1:${wServer.address().port}`;

  try {
    const html = await (await fetch(`${wBase}/results`)).text();
    assert.match(html, /Test Bench/);
    assert.match(html, /Simulate 50 Users/);
    assert.doesNotMatch(html, /Scan with your phone/);

    const sim = await (await fetch(`${wBase}/api/simulate?users=24&duration=0`, { method: 'POST' })).json();
    assert.equal(sim.users, 24);
    assert.ok(sim.sent > 0);

    const beforeReset = await (await fetch(`${wBase}/api/results`)).json();
    assert.ok(beforeReset.arms.length > 0);

    // Re-running over the same key pool repeats each key's outcome, so the
    // tallies don't drift toward 100% completion on both arms.
    await fetch(`${wBase}/api/simulate?users=24&duration=0`, { method: 'POST' });
    const rerun = await (await fetch(`${wBase}/api/results`)).json();
    assert.deepEqual(rerun.arms, beforeReset.arms);

    const rst = await fetch(`${wBase}/api/reset`, { method: 'POST' });
    assert.equal(rst.status, 200);
    const afterReset = await (await fetch(`${wBase}/api/results`)).json();
    assert.deepEqual(afterReset.arms, []);
  } finally {
    wServer.close();
    wServer.closeAllConnections();
    await wClient.destroy();
  }
});
