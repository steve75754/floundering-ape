// Runs the real room server on this computer and fills it with pretend players, nice ones and nasty ones.
process.env.WRANGLER_SEND_METRICS = 'false'; const { unstable_startWorker } = await import('wrangler'); import { WebSocket } from 'undici';
import { goodPose, possible, touching, fresh, DAY } from './server/checks.js'; import { RINGS, goodCode } from './src/shared.js';
const ok = (n, c, d = '') => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : d); if (!c) process.exitCode = 1; }, wait = ms => new Promise(r => setTimeout(r, ms));
const KEY = 'pretend owner key', GAME = 'https://game.test';
// started with the same settings file that Cloudflare uses
const serve = async b => { const w = await unstable_startWorker({ config: 'wrangler.jsonc', envFiles: [], bindings: Object.fromEntries(Object.entries({ ORIGINS: GAME, ...b }).map(([k, value]) => [k, { type: 'plain_text', value }])), dev: { server: { hostname: '127.0.0.1', port: 0 }, inspector: false, persist: false, watch: false, logLevel: 'error' } }); await w.ready; return { href: (await w.url).href, stop: () => w.dispose() }; };
const main = await serve({ OWNER_KEY: KEY }), base = main.href;
// waits until every message has had time to arrive: nothing new for a while, however slow this computer is
let heard = 0; const settle = async () => { const from = Date.now(); let n = heard, quiet = from; while (Date.now() - quiet < 250 && Date.now() - from < 3000) { await wait(20); if (heard !== n) { n = heard; quiet = Date.now(); } } }, until = async f => { for (let i = 0; i < 300 && !f(); i++) await wait(10); };
let ids = 1; const newId = () => (ids++).toString(16).padStart(32, '0'), people = [];
const pose = (x = 0, z = 20, y = 1.2) => [x, y, z, 0, 0, x - .3, y - .3, z - .3, x + .3, y - .3, z - .3, 0, 0, 0, 1, 0, 0, 0, 1, 3, 0, 0, 0];
async function join(path, o = {}) {
  const p = { id: o.id || newId(), got: [], why: null, origin: o.origin || GAME }; const ws = p.ws = new WebSocket((o.base || base).replace('http', 'ws') + path, { headers: { origin: p.origin } }); people.push(p);
  p.send = m => ws.readyState === 1 && ws.send(typeof m === 'string' ? m : JSON.stringify(m)); p.last = t => p.got.filter(m => m.t === t).at(-1); p.count = t => p.got.filter(m => m.t === t).length; p.leave = () => ws.close();
  ws.onmessage = e => { heard++; if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'no') p.why = m.why; if (m.t === 'in') Object.assign(p, { in: true, code: m.code, n: m.n, owner: m.owner }); if (m.t === 'add') (p.sees ||= {})[m.p.n] = m.p; if (m.t === 'bye' && p.sees) delete p.sees[m.n]; p.got.push(m); };
  ws.onclose = ws.onerror = () => p.closed = true; for (let i = 0; i < 300 && ws.readyState === 0; i++) await wait(10); if (ws.readyState !== 1) return p;
  if (!o.quiet) { p.send({ t: 'hi', id: p.id, name: o.name || [ids % 30, 0, 42], fur: [.1, .5, .5], hat: 'straw', rod: 0, blocks: o.blocks, key: o.key }); for (let i = 0; i < 250 && !p.in && !p.closed; i++) await wait(10); } return p;
}
const tag = (viewer, p) => viewer.sees?.[p.n]?.tag, same = (...a) => a.every(x => x === a[0]);

// plain sums
ok('silly poses are refused', goodPose(pose()) && ![null, [], pose().slice(1), [...pose().slice(1), NaN], pose(900), pose(0, 20, 500), pose().map((v, i) => i === 5 ? 50 : v)].some(goodPose));
ok('running is possible, teleporting is not', possible(pose(0), pose(1), .1) && possible(pose(0), pose(4), .1) && !possible(pose(0), pose(60), .1)); ok('touching needs to be close', touching(pose(0), pose(.6)) && !touching(pose(0), pose(3)));
ok('reports are forgotten after 30 days', fresh([{ when: 0 }, { when: 31 * DAY }], 32 * DAY).length === 1);

// getting in
const a = await join('make'); ok('making a room gives a code', a.in && goodCode(a.code), a.why); const J = 'join/' + a.code;
const b = await join(J), c = await join(J); await settle(); ok('friends with the code get in and see each other', b.in && c.in && Object.keys(a.sees).length === 2 && Object.keys(c.sees).length === 2);
ok('a wrong code does not work', (await join('join/' + (a.code === '000000' ? '111111' : '000000'))).why === 'NO ROOM WITH THAT CODE'); ok('other web pages cannot connect', !(await join(J, { origin: 'https://evil.test' })).in); ok('a made up name is refused', !(await join(J, { name: 'John Smith' })).in);
ok('nobody is told secret ids', !JSON.stringify(c.got).includes(a.id) && /^[0-9a-f]{16}$/.test(tag(c, a)));
b.send({ t: 'p', d: pose(3) }); await settle(); ok('moves are passed on, but not back to you', a.last('p')?.n === b.n && a.last('p').d[0] === 3 && !b.count('p'));
{ const n = a.count('p'); b.send({ t: 'p', d: pose(90) }); b.send({ t: 'p', d: [1, 2] }); await settle(); ok('teleporting is not passed on', a.count('p') === n); }
b.send({ t: 'look', name: [5, 5, 5], fur: [.9, .9, .9], hat: 'wizard', rod: 2 }); await settle(); ok('a new name and color is passed on', a.sees[b.n].name.join() === '5,5,5' && a.sees[b.n].hat === 'wizard');
b.send({ t: 'night', on: true }); await settle(); ok('day and night are shared', a.last('night')?.on === true);
a.send({ t: 'fish', name: 'Mudzilla', kg: 60 }); await wait(2100); a.send({ t: 'fish', name: 'Mudzilla', kg: 99999 }); a.send({ t: 'fish', name: 'Rude Word', kg: 1 }); await settle(); ok('catches are passed on, made up ones are not', b.count('fish') === 1);

// blocking
b.send({ t: 'block', tag: tag(b, a), on: true }); await until(() => !a.sees[b.n]); { const n = a.count('p'), m = b.count('p'), k = c.count('p'); b.send({ t: 'p', d: pose(3.2) }); a.send({ t: 'p', d: pose(1) }); await until(() => c.count('p') >= k + 2); ok('everybody else still sees them move', c.count('p') === k + 2); await settle(); ok('blocked people cannot see each other move', a.count('p') === n && b.count('p') === m && !a.sees[b.n] && !!b.sees[a.n]); }
{ const bt = [tag(b, a)], id = b.id; b.leave(); await settle(); const b2 = await join(J, { id, blocks: bt }); await settle(); ok('still blocked after leaving and coming back', !a.sees[b2.n] && !!b2.sees[a.n]); b2.send({ t: 'block', tag: bt[0], on: false }); await settle(); ok('unblocking brings them back', !!a.sees[b2.n]); b2.leave(); }

// reports
{ const r = await join('make'), K = 'join/' + r.code, bad = await join(K), r2 = await join(K), r3 = await join(K); await settle(); const t = tag(r, bad);
  for (let i = 0; i < 5; i++) r.send({ t: 'report', tag: t, why: 'HATE' }); r2.send({ t: 'report', tag: t, why: 'CREEPY' }); r3.send({ t: 'report', tag: t, why: 'BORING' }); bad.send({ t: 'report', tag: t, why: 'HATE' }); await settle(); ok('one person reporting five times, and two reports, do not kick', !bad.closed);
  ok('nobody is told about reports', !JSON.stringify(bad.got).includes('report')); r3.send({ t: 'report', tag: t, why: 'CHEATING' }); await settle(); ok('three different reports kick', bad.why === 'YOU WERE KICKED FROM THIS ROOM' && !r.sees[bad.n]); ok('a kicked player cannot come back', (await join(K, { id: bad.id })).why === 'YOU WERE KICKED FROM THIS ROOM'); ok('but is not banned from other rooms', (await join(J, { id: bad.id })).in); for (const q of [r, r2, r3]) q.leave(); people.filter(p => p.id === bad.id).forEach(p => p.leave()); }

// the owner
{ const own = await join('make', { key: KEY }), K = 'join/' + own.code, fake = await join(K, { key: 'I am the owner!!' }), x = await join(K), y = await join(K); await settle(); ok('only the right key makes an owner', own.owner && !fake.owner && !x.owner && fake.last('in').badKey);
  for (const t of ['kick', 'ban']) { fake.send({ t, tag: tag(fake, x) }); y.send({ t, tag: tag(y, x) }); } y.send({ t: 'desk' }); await settle(); ok('nobody else can kick, ban or read reports', !x.closed && !y.count('desk'));
  for (const q of [fake, x, y]) q.send({ t: 'report', tag: tag(q, own), why: 'BULLYING' }); await settle(); ok('the owner cannot be kicked by reports', !own.closed);
  own.send({ t: 'desk' }); await settle(); ok('the owner can read reports', own.last('desk')?.reports.some(r => r.why === 'CREEPY') && !JSON.stringify(own.last('desk')).includes(fake.id)); own.send({ t: 'kick', tag: tag(own, y) }); await settle(); ok('the owner can kick', /KICKED/.test(y.why)); ok('a kick is not a ban', (await join(J, { id: y.id })).in); people.filter(p => p.id === y.id).forEach(p => p.leave());
  const xt = tag(own, x); own.send({ t: 'ban', tag: xt }); await settle(); ok('the owner can ban', x.closed && own.last('desk').bans.some(q => q.tag === xt)); ok('a banned player cannot join any room', (await join(J, { id: x.id })).why === 'YOU ARE BANNED' && (await join('make', { id: x.id })).why === 'YOU ARE BANNED'); own.send({ t: 'unban', tag: xt }); await settle(); ok('a ban can be undone', (await join(J, { id: x.id })).in); own.leave(); fake.leave(); people.filter(p => p.id === x.id).forEach(p => p.leave()); }
{ const m2 = await serve({}), q = await join('make', { base: m2.href, key: 'undefined' }); ok('with no key set, nobody is the owner', q.in && !q.owner); await m2.stop(); }

// rough treatment
{ const q = await join(J); q.send('not json'); await settle(); ok('broken messages are cut off', q.closed); const s = await join(J); for (let i = 0; i < 80; i++) s.send({ t: 'quit' }); await settle(); ok('flooding is cut off', s.closed); const l = await join(J); l.send({ t: 'x', s: 'x'.repeat(3000) }); await settle(); ok('huge messages are cut off', l.closed); const h = await join(J, { quiet: true }); h.send({ t: 'kick', tag: tag(a, c) }); h.send({ t: 'p', d: pose() }); await settle(); ok('nothing works before saying hello', !c.closed && !h.in); h.leave(); }
{ const many = []; for (let i = 0; i < 5; i++) many.push(await join(J)); ok('a room holds six', many.filter(q => q.in).length === 4 && many.at(-1).why === 'THE ROOM IS FULL', many.map(q => q.why).join()); many.forEach(q => q.leave()); await wait(80); }

// games: a race and tag at the same time, in two rooms
const race = (async () => { const r = await join('make'), s = await join('join/' + r.code); let x = RINGS[0][0], z = RINGS[0][1], i = 0; r.send({ t: 'p', d: pose(x, z) }); s.send({ t: 'p', d: pose(x, z) }); await wait(50); r.send({ t: 'start', m: 'race' }); await settle(); ok('everyone hears that a race starts', s.last('start')?.n === r.n); while (!r.last('g')?.on) await wait(100);
  while (i < RINGS.length) { const [a, b] = RINGS[i], d = Math.hypot(a - x, b - z), k = Math.min(1, 3 / (d || 1)); x += (a - x) * k; z += (b - z) * k; r.send({ t: 'p', d: pose(x, z) }); await wait(50); if (d <= 3) i++; } await wait(600); ok('the referee counts the rings', r.last('g')?.done[r.n] > 2 && s.last('g').r[s.n] <= 1, JSON.stringify(r.last('g'))); s.send({ t: 'quit' }); await wait(700); ok('the race ends and names the winner', r.last('end')?.rank[0][0] === r.n && r.last('end').rank[0][1] > 2, JSON.stringify(r.last('end'))); r.leave(); s.leave(); })();
const tagGame = (async () => { const r = await join('make'); r.send({ t: 'start', m: 'tag' }); await until(() => r.last('say')); ok('tag needs two players', r.last('say') && !r.count('g')); const s = await join('join/' + r.code), who = { [r.n]: r, [s.n]: s }; r.send({ t: 'p', d: pose(0, 50) }); s.send({ t: 'p', d: pose(8, 50) }); r.send({ t: 'start', m: 'tag' }); while (!r.last('g')?.it) await wait(100);
  const it = who[r.last('g').it], run = it === r ? s : r, at = it === r ? 0 : 8, to = 8 - at; it.send({ t: 'p', d: pose(at, 50) }); await settle(); ok('no tagging from far away', !r.count('tag')); await settle(); it.send({ t: 'p', d: pose(at + Math.sign(to - at) * 4, 50) }); await settle(); it.send({ t: 'p', d: pose(to - Math.sign(to - at) * .5, 50) }); await until(() => r.count('tag')); ok('touching someone tags them', r.last('tag')?.n === run.n && r.last('tag').by === it.n, JSON.stringify(r.last('tag'))); run.send({ t: 'p', d: pose(to, 50) }); await wait(80); ok('no tagging straight back', r.count('tag') === 1); s.leave(); await settle(); ok('tag stops when only one is left', r.last('end')?.m === 'tag'); r.leave(); })();
await Promise.all([race, tagGame]); people.forEach(p => p.leave()); await main.stop(); process.exit();
