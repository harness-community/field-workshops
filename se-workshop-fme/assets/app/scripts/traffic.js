#!/usr/bin/env node
'use strict';

// Synthetic users, so FME has impressions and events to show before the room
// joins in. These users are scripted, not real: each one opens the page and
// then sends with a probability, a speed and an accuracy that depend on the
// design it was served. Their ids start with "synth-", and the projector page
// counts their transfers separately. Turn it off when the room is playing.
//
//   node scripts/traffic.js --url https://quicksend.<id>.eastus.azurecontainerapps.io \
//     --users 300 --duration 120

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => {
    if (arg.startsWith('--')) pairs.push([arg.slice(2), all[i + 1]]);
    return pairs;
  }, []),
);

const url = (args.url || process.env.APP_URL || '').replace(/\/+$/, '');
if (!url) {
  console.error('usage: traffic.js --url <app base url> [--users N] [--duration S] [--concurrency N]');
  process.exit(2);
}
const users = Number(args.users || 300);
const durationMs = Number(args.duration || 120) * 1000;
const concurrency = Number(args.concurrency || 10);
const prefix = `synth-${args.prefix || Date.now().toString(36)}`;

// How each design behaves: share who finish, seconds to send (min-max), and
// share who send the right amount to the right person.
const profile = {
  on: { finish: Number(args['finish-on'] || 0.86), secs: [4, 11], accurate: 0.96 },
  off: { finish: Number(args['finish-off'] || 0.62), secs: [14, 40], accurate: 0.88 },
};
const PAYEES = ['alex', 'priya', 'sam', 'jordan'];
const AMOUNTS = [5, 10, 20, 50];

const stats = { users: 0, sent: 0, errors: 0, byTreatment: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const between = ([lo, hi]) => lo + Math.random() * (hi - lo);
const any = (xs) => xs[Math.floor(Math.random() * xs.length)];

async function visit(user) {
  const res = await fetch(`${url}/api/flow?user=${user}`);
  if (!res.ok) throw new Error(`flow ${res.status}`);
  const { treatment } = await res.json();
  stats.users += 1;
  const t = (stats.byTreatment[treatment] ||= { users: 0, sent: 0, errors: 0 });
  t.users += 1;

  const p = profile[treatment] || profile.off;
  if (Math.random() >= p.finish) return;
  const right = Math.random() < p.accurate;
  const body = {
    payee: right ? 'alex' : any(PAYEES),
    amount: right ? 20 : any(AMOUNTS),
    elapsedMs: Math.round(between(p.secs) * 1000),
  };
  const s = await fetch(`${url}/api/send?user=${user}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (s.ok) { stats.sent += 1; t.sent += 1; } else { stats.errors += 1; t.errors += 1; }
}

async function main() {
  console.log(`traffic: ${users} synthetic users over ${durationMs / 1000}s against ${url}`);
  const gap = durationMs / users;
  let next = 0;
  const worker = async () => {
    while (next < users) {
      const user = `${prefix}-${next++}`;
      try { await visit(user); } catch (err) { stats.errors += 1; console.error(`${user}: ${err.message}`); }
      await sleep(gap * concurrency);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  console.log(JSON.stringify(stats, null, 2));
  // Fail if the app was unreachable, not just unhealthy: a few failed sends
  // are the point of the fault-injection demo.
  if (stats.users === 0) process.exit(1);
}

main();
