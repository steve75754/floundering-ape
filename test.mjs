import * as THREE from 'three';
import { Gore, makeBeast } from './src/beast.js';
import { Net } from './src/net.js';
import fs from 'fs';
// Plays the game with pretend hands, without a headset. Run: npm test
import { Vector3 as V, Quaternion, Scene, Object3D, BoxGeometry, Mesh } from 'three';
import assert from 'assert';
import { Mover, ground, waterAt, query, hit, focus } from './src/physics.js';
import { Fishing, FISH, RODS, LAIRS, lair, zoneOf, pick } from './src/fishing.js';
import { buildWorld, BRANCH } from './src/world.js';
import { Splash, Hat, HeldFish, SLAP, shoves } from './src/shove.js';
import { Arena, SPOT, SHAPE } from './src/boss.js'; import { gild, rainAt, Chest, NOTES, BOSSHATS, GOLD } from './src/extras.js';
import { NEWS } from './src/news.js';
import { HATS as HATLIST, BOSSHAT, earned as earnedBy, onDock } from './src/shared.js';
import { graves, GRAVES } from './src/music.js';
import { TABS as MENU } from './src/menu.js';
import { THINGS, POSTERS } from './src/clues.js';
import { Digger, onHook, nextBait, eat, gain, atBack, POCKET } from './src/bait.js';
import { BOAT, FIXED } from './src/news.js';
import { notes, BARS, SONG, small, SMALL, lake, LAKE, piano, PIANO } from './src/music.js';
import { BossHost, Fight, PERIOD, WARN, LAST, TOUGH, BIG, AFTER, lasts, tough } from './src/shared.js';
import { bend, joint, fore as half, UPPER, FORE, REACH } from './src/arms.js';
let seed = 5; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same luck every run
buildWorld(new Scene());
const dt = 1 / 72, H = new V(0, 1.5, 0), rest = () => [new V(-.25, 1.1, -.25), new V(.25, 1.1, -.25)];
const make = (x, y, z) => { const m = new Mover(); m.pos.set(x, y - 1.5, z); m.head.set(x, y, z); return m; };
const settle = (m, n = 150, l = rest(), g = [false, false]) => { for (let i = 0; i < n; i++) m.update(dt, H, l, g); return l; };
const ok = (n, c, d = '') => { console.log(c ? 'ok  ' : 'FAIL', n, d); if (!c) process.exitCode = 1; };

{ // run: both hands reach forward, press down, sweep back
  const m = make(0, 2, 30); settle(m); const z = m.head.z;
  ok('rests on the ground', Math.abs(m.head.y - ground(m.head.x, m.head.z) - .57) < .08, m.head.y.toFixed(2));
  for (let i = 0; i < 72 * 3; i++) { const a = i / 72 * 2 * Math.PI * 1.5, y = 1.5 - .5 + Math.sin(a) * .25, zz = Math.cos(a) * .35; m.update(dt, H, [new V(-.25, y, zz), new V(.25, y, zz)], [false, false]); }
  ok('arm swings move you', Math.hypot(m.head.z - z, m.head.x) > 3, 'moved ' + (m.head.z - z).toFixed(1) + ' m in 3 s'); }
{ // jump: push down hard with both hands
  const m = make(0, 2, 30); settle(m); let top = 0; const y0 = m.head.y;
  for (let i = 0; i < 100; i++) { const y = Math.max(.75, 1.1 - i * dt * 5); m.update(dt, H, [new V(-.25, y, -.2), new V(.25, y, -.2)], [false, false]); top = Math.max(top, m.head.y - y0); }
  ok('pushing down jumps', top > .6, top.toFixed(2) + ' m'); }
// climb the handholds hand over hand, up to the secret pond
const holds = []; for (let i = 0, y = 1.5; y < 8.9; i++, y += .85 + i * .035) holds.push(new V(6.3 + (i % 2 ? .42 : -.42) + Math.sin(i * 2) * .15, y, -22.95));
{ const m = make(6.3, 1.5, -22.6); const hold = [false, false]; let hands = rest();
  m.update(dt, H, hands, hold);
  const go = (i, target, n) => { for (let k = 0; k < n; k++) { const l = target.clone().sub(m.head); l.clampLength(0, .75).add(H); hands[i].lerp(l, .25); m.update(dt, H, hands, hold); } };
  let good = true;
  for (let i = 0; i < holds.length; i++) { const a = i % 2, b = 1 - a, t = holds[i].clone().add(new V(0, 0, .22));
    if (hold[b]) for (let k = 0; k < 40; k++) { hands[b].lerp(m.hands[b].last.clone().sub(new V((6.3 + holds[i].x) / 2, holds[i - 1].y + .4, -22.5)).clampLength(0, .75).add(H), .15); m.update(dt, H, hands, hold); } // pull up
    hold[a] = false; go(a, t, 40); hold[a] = true; go(a, t, 2); if (!m.hands[a].held) { good = false; console.log('  missed hold', i, m.head.toArray().map(x => +x.toFixed(2)), 'hand', m.hands[a].last.distanceTo(t).toFixed(2)); break; }
    hold[b] = false; }
  ok('handholds can be climbed', good && m.head.y > 7.5, 'head at ' + m.head.y.toFixed(2)); }
{ // the cliff itself is too slippery
  const m = make(8.7, 1.5, -22.4); let top = 0;
  for (let i = 0; i < 400; i++) { const a = i * .15; m.update(dt, H, [0, 1].map(k => new V(k ? .2 : -.2, 1.5 + Math.sin(a + k * 3) * .5, -.55 - Math.cos(a + k * 3) * .15)), [true, true]); top = Math.max(top, m.head.y); }
  ok('bare cliff cannot be climbed', top < 3, top.toFixed(2)); }
{ // hang from the branch with one hand, reach fish with the other, without swimming
  const m = make(BRANCH.x, 1.0, .3), l = [new V(-.15, 1.9, -.3), new V(.2, 1, -.1)];
  for (let k = 0; k < 30; k++) { l[0].lerp(new V(BRANCH.x, 1.25, .1).sub(m.head).clampLength(0, .75).add(H), .5); m.update(dt, H, l, [true, false]); if (m.hands[0].held) break; }
  const held = m.hands[0].held; for (let i = 0; i < 60; i++) { l[0].lerp(new V(-.15, 2.05, -.05), .1); l[1].lerp(new V(.2, .75, -.1), .1); m.update(dt, H, l, [true, false]); }
  ok('one hand hangs, the other reaches the water', held && m.hands[0].held && m.hands[1].last.y < .05, `head ${m.head.y.toFixed(2)}, hand ${m.hands[1].last.y.toFixed(2)}`); }
{ // swimming: floats, strokes move you
  const m = make(5, .5, 3); settle(m, 300); ok('floats', m.swimming && m.head.y > .15 && m.head.y < .6, m.head.y.toFixed(2)); const z = m.head.z;
  for (let i = 0; i < 216; i++) { const a = i / 72 * 6.28, l = [-.3, .3].map(x => new V(x, 1.2 + Math.sin(a) * .35, Math.cos(a) * .4)); m.update(dt, H, l, [false, false]); } ok('strokes swim', z - m.head.z > .8, (z - m.head.z).toFixed(2) + ' m'); }
for (const firm of [false, true]) { // a big one pulls, with and without holding on to a dock post
  const m = make(1.1, 1.3, 8.9), l = rest(); settle(m, 100, l); const post = new V(1.45, .8, 8.3);
  if (firm) for (let k = 0; k < 60; k++) { l[0].lerp(post.clone().sub(m.head).clampLength(0, .8).add(H), .3); m.update(dt, H, l, [true, false]); }
  const log = [], f = new Fishing(e => log.push(e)); f.state = 'hooked'; f.fish = { ...FISH[5], kg: 50 }; f.phase = 'surge'; f.t = 2.2; f.bob.set(1, 0, 0); const at = m.head.clone();
  for (let i = 0; i < 150; i++) { m.pull = f.update(dt, m.head, false, m.holding, RODS[0], m.swimming); m.update(dt, H, l, [firm, false]); }
  ok(firm ? 'holding the post keeps you on the dock' : 'not holding gets you yanked in', firm ? m.hands[0].held && m.head.distanceTo(at) < .05 && !log.includes('yanked') : log.includes('yanked'), `moved ${m.head.distanceTo(at).toFixed(2)} ${log}`); }
{ // every fish can be landed by easing off, and big ones snap if you never ease off
  let out = {}; for (const f0 of FISH.filter(f => !f.sly)) { let won = 0; for (let n = 0; n < 40; n++) { let r = ''; const f = new Fishing(e => { if (/caught|snap|far|yanked/.test(e)) r = e; }); const pond = f0.zone === 'pond'; f.state = 'hooked'; f.fish = { ...f0, kg: 1 }; f.t = 1.5; f.bob.set(0, pond ? 8.7 : 0, pond ? -36 : 0); const tip = new V(0, pond ? 10 : 1.5, pond ? -28 : 9); let t = 0; while (!r && (t += dt) < 180) f.update(dt, tip, f.phase === 'calm' || f.phase === 'warn', true, RODS[0], false); won += r === 'caught'; } out[f0.name] = won; }
  ok('all fish can be landed', Object.values(out).every(x => x > 35), JSON.stringify(out)); }
{ // the flounder: hidden in deep water, and the hardest to land, for a player who reacts in 0.35 s
  ok('flounder lairs are under water', LAIRS.every(l => ground(l.x, l.z) < -1.2), LAIRS.map(l => ground(l.x, l.z).toFixed(1)).join());
  ok('flounder bites at its lair', pick(zoneOf(lair)).sly === true);
  const rate = (f0, rod, lag) => { let won = 0; for (let n = 0; n < 200; n++) { let r = ''; const f = new Fishing(e => { if (/caught|snap|far|yanked/.test(e)) r = e; }); f.state = 'hooked'; f.fish = { ...f0, kg: 1 }; f.t = 1.5; f.bob.set(0, 0, -1); const tip = new V(0, 1.5, 9); let t = 0, seen = []; while (!r && (t += dt) < 90) { seen.push(f.phase); const p = seen[Math.max(0, seen.length - 1 - Math.round(lag / dt))]; f.update(dt, tip, p === 'calm' || p === 'warn', true, rod, false); } won += r === 'caught'; } return won / 2; };
  const fl = FISH.find(f => f.sly), moss = FISH[5], a = RODS.map(r => rate(fl, r, .35)), b = RODS.map(r => rate(moss, r, .35));
  console.log('     landed within 90 s, by rod: flounder', a.join('/') + '%', ' Old Mossback', b.join('/') + '%');
  const fight = (rod, start, smart) => { let won = 0, quick = 99; for (let n = 0; n < 150; n++) { let r = '', t = 0; const f = new Fishing(e => { if (/caught|snap|far|yanked/.test(e)) r = e; }), seen = []; f.state = 'hooked'; f.fish = { ...fl, kg: 1 }; f.t = 1.5; f.bob.set(0, 0, 0); const tip = new V(0, 1.5, start); let pull = true; while (!r && (t += dt) < 180) { seen.push(f.phase); const p = seen[Math.max(0, seen.length - 26)]; if (f.tension > .7) pull = false; if (f.tension < .25) pull = true; f.update(dt, tip, (p === 'calm' || p === 'warn') && (pull || !smart), true, rod, false); } if (r === 'caught') { won++; quick = Math.min(quick, t); } } return [Math.round(won / 1.5), +quick.toFixed(0)]; };
  const near = RODS.map(r => fight(r, 2, true)), mid = RODS.map(r => fight(r, 9, true)), hold = RODS.map(r => fight(r, 2, false)); console.log('     flounder, % landed and quickest seconds: tossed close', near.join(' / '), ' cast 9 m', mid.join(' / '), ' tossed close, trigger held', hold.join(' / '));
  ok('a short cast does not beat the flounder', near.every(x => x[1] >= 12));
  ok('short tugs can land the flounder with any rod, holding the trigger cannot', [...near, ...mid].every(x => x[0] > 50) && hold.every(x => x[0] < 10) && a.every(x => x < 10) && b.every(x => x > 90)); }
{ // arms that hang down do not lift you, but a real push does
  const up = rest(), down = [-.22, .22].map(x => new V(x, .68, -.1)), mix = (a, b, k) => a.map((v, i) => v.clone().lerp(b[i], Math.min(1, k))), eyes = m => m.head.y - ground(m.head.x, m.head.z);
  const m = make(0, 2, 24); settle(m, 150, up); const a = eyes(m); let top = 0;
  for (let i = 0; i < 220; i++) { m.update(dt, H, mix(up, down, i * dt / .5), [false, false]); top = Math.max(top, eyes(m)); }
  ok('hanging arms do not lift you', top < a + .08 && Math.abs(eyes(m) - a) < .05, `${a.toFixed(2)} then ${top.toFixed(2)}`);
  settle(m, 60, up); top = 0; for (let i = 0; i < 40; i++) { m.update(dt, H, mix(up, down, i * dt / .1), [false, false]); top = Math.max(top, eyes(m)); }
  ok('a fast push still jumps', top > a + .4, top.toFixed(2)); }
{ // arms have one elbow and never stretch
  const arm = joint(new Object3D(), new Object3D()).clone(), sh = new V(0, 1, 0), out = new V(1, 0, 0), back = new V(0, 0, 1), fore = half(arm), at = h => { bend(arm, sh, h, out, back); arm.updateMatrixWorld(true); return [fore.getWorldPosition(new V()), fore.localToWorld(new V(0, FORE, 0))]; }; let miss = 0, moved = 0;
  for (let i = 0; i < 2000; i++) { const h = sh.clone().add(new V(Math.random() - .5, Math.random() - .6, -Math.random()).multiplyScalar(1.8)), far = h.distanceTo(sh); if (far < .1) continue; const [e, w] = at(h); miss = Math.max(miss, w.distanceTo(h), Math.abs(e.distanceTo(arm.position) - UPPER), Math.abs(e.distanceTo(w) - FORE)); if (far < REACH * .99) moved = Math.max(moved, arm.position.distanceTo(sh)); }
  ok('arms never stretch and always reach the hand', miss < .001 && moved < .001, miss);
  const angle = z => { const [e, w] = at(new V(.1, .8, z)); return sh.clone().sub(e).angleTo(w.sub(e)); }; ok('a closer hand bends the elbow more', angle(-.65) > angle(-.45) && angle(-.45) > angle(-.2)); }
{ // a shoved hat floats, lands on the ground, and comes back. Splashes stop by themselves
  const world = { water: waterAt, solid: p => { focus(p); return query(p); } }, go = (at, dir) => { const t = new Hat(new Object3D(), world); t.fly(at, dir); let top = 0, n = 0; while (t.rest === null && n++ < 400) { t.update(dt); top = Math.max(top, t.root.position.y); } const there = t.root.position.clone(), rest = t.rest; while (t.off && n++ < 2000) t.update(dt); return { t, top, there, rest, n }; };
  const a = go(new V(1.5, 1.3, 13), new V(1, 0, 0)), g = go(new V(0, ground(0, 30) + .6, 30), new V(0, 0, 1));
  ok('a shoved hat floats on the lake', a.t.wet && Math.abs(a.rest - .03) < .01 && a.top > 1.8 && !a.t.root.visible, [a.rest, a.top].join()); ok('on land it lies on the ground', !g.t.wet && Math.abs(g.there.y - ground(g.there.x, g.there.z)) < .15, g.there.toArray().join());
  { const h = new BossHost(), T = PERIOD * 9; ok('a boss comes every ten minutes', !h.at(T - WARN - 1e3) && h.at(T - WARN + 1).start === T && h.at(T + LAST - 1).start === T && !h.at(T + LAST + 1) && h.next(T + LAST + 1) < PERIOD);
    h.at(T); h.act(1, { do: 'join' }, T); h.act(2, { do: 'join' }, T); ok('more players, tougher boss', h.fight.hp === TOUGH * 2 && !h.act(1, { do: 'join' }, T)); ok('only real shots count', !h.act(3, { do: 'hit', p: 3 }, T + 1) && !h.act(1, { do: 'hit', p: 500 }, T + 1) && !h.act(1, { do: 'hit', p: -3 }, T + 1)); for (let i = 0; i < 50; i++) h.act(1, { do: 'hit', p: 10 }, T + 1e3); ok('nobody shoots too fast', h.fight.by[1] === 20, h.fight.by[1]); h.act(2, { do: 'leave' }, T); ok('weaker when somebody leaves', h.fight.max === TOUGH && h.fight.hp < TOUGH && h.fight.hp > TOUGH * .9);
    for (let i = 2; i < 40; i++) h.act(1, { do: 'hit', p: 10 }, T + i * 1e3); ok('it can be beaten, and stays beaten', h.fight.won && h.at(T + 90e3).won && !h.act(4, { do: 'join' }, T + 90e3)); ok('only the owner can call one', !h.act(1, { do: 'call' }, T + LAST + 9e3) && h.act(1, { do: 'call' }, T + LAST + 9e3, true)); }
  { const h = new BossHost(), T = PERIOD * 8; ok('every other one is the big one', h.at(T).kind === BIG && new BossHost().at(T + PERIOD).kind !== BIG && new BossHost().nextBig(T + PERIOD) === PERIOD); h.act(1, { do: 'join' }, T); const all = T + lasts(BIG) - 1e3; h.act(1, { do: 'hit', p: 10 }, all); h.fight.hp = 5; h.act(1, { do: 'hit', p: 10 }, all + 1); const c = h.card(all + 9e3), b = new BossHost(); b.hear(JSON.parse(JSON.stringify(c)), all + 9e3); ok('there is time for the nuke, and friends see it at the same moment', h.fight.won && h.at(all + AFTER - 1e3)?.won && !h.at(all + AFTER + 1e3) && Math.abs(b.fight.wonAt - all) < 2, JSON.stringify(c)); }
  { const l = notes(); ok('the boss song fits, with one beat of nothing before every drop', l.every(([, b, n]) => b >= 0 && b < BARS * 4 && n > 0) && [8, 56, 120].every(d => !l.some(([, b, n]) => b < d * 4 && b + n > d * 4 - .5) && l.some(([w, b]) => w === 'kick' && b === d * 4)), JSON.stringify([8, 56, 120].map(d => l.filter(([, b, n]) => b < d * 4 && b + n > d * 4 - .5)))); ok('the boss song is long', SONG > 180); const q = small(), late = SMALL.drops.flatMap(d => q.filter(([, b, n]) => b < d * 4 && b + n > d * 4 - .5)); ok('so does the song of the little bosses', q.every(([, b, n]) => b >= 0 && b < SMALL.BARS * 4 && n > 0) && !late.length, JSON.stringify(late)); ok('the lake song ends before it starts again, with a rest', lake().every(([, b, n]) => b >= 0 && n > 0 && b + n < LAKE.BARS * 4 - 12) && piano().every(([, b, n]) => b >= 0 && n > 0 && b + n < PIANO.BARS * 4 - 12)); }
  { const play = (kind, move, shoot) => { let hurt = 0, ouch = 0; const a = new Arena((w, d) => { if (w === 'hurt') hurt += d.pts; if (w === 'ouch') ouch++; }); a.start(kind); const head = new V(.5, 1.8, 12), c = new V(); let air = false; for (let i = 0; i < 72 * 60; i++) { if (move) { /* like somebody who pays attention: step out of the red circles and away from what is coming */ const go = new V(); for (const d of a.drops) { const x = head.x - d.x, z = head.z - d.z, r = Math.hypot(x, z) || .01; if (r < 1.9) go.x += x / r / r, go.z += z / r / r; } if (a.balls.length) go.x += i % 720 < 360 ? 1 : -1; if (go.lengthSq() > .01) head.addScaledVector(go.normalize(), 4 / 72); else { head.x -= head.x * .01; head.z += (12 - head.z) * .01; } air = a.wave > 0; } if (shoot && i % 15 === 0) a.fire(head, a.spot(SHAPE[kind].weak, c).clone().sub(head)); a.update(1 / 72, { up: 1, fight: true, low: i > 2160, head, air }); } return [hurt, ouch]; };
    const still = [0, 1, 2, 3].map(k => play(k, false, true)), run = [0, 1, 2, 3].map(k => play(k, true, true)); ok('every boss can be hurt, more when it opens up', still.every(r => r[0] > 330 && r[0] < 900), JSON.stringify(still)); ok('standing still hurts', still.every(r => r[1] > 4), JSON.stringify(still)); ok('you can dodge nearly everything', run.every(r => r[1] <= 6), JSON.stringify(run)); }
  { const swing = (dist, w) => { const f = new HeldFish(new Object3D(), .6), t = new Quaternion(), hand = new V(), head = new V(0, .25, -dist), up = new V(0, 1, 0); let hits = 0; for (let i = 0; i < 30; i++) f.update(1 / 72, hand, t.setFromAxisAngle(up, 1.2), true); for (let i = 0; i < 40; i++) { const a = 1.2 - i / 72 * w; t.setFromAxisAngle(up, Math.max(-1.2, a)); f.update(1 / 72, hand, t, true); hits += f.hits(head); } return hits; };
    { const f = new HeldFish(new Object3D(), .6), t = new Quaternion(), head = new V(0, .25, -2), me = new V(), hand = new V(); let hits = 0; for (let i = 0; i < 60; i++) { me.z -= 5 / 72; f.update(1 / 72, hand.copy(me).setY(-.3), t, true, me); hits += f.hits(head); } ok('running at somebody with a fish is not a slap', !hits, hits); }
    ok('a swung fish slaps somebody in reach, a still one does not', swing(.6, 8) > 0 && !swing(.6, 0) && !swing(1.6, 8), [swing(.6, 8), swing(.6, 0), swing(1.6, 8)]); ok('every fish fits in a hand', SLAP({ len: .2 }) === .4 && SLAP({ len: 1.9 }) === .95); }
  ok('only a fast hand close to you is a shove', shoves(new V(0, 1, .2), new V(0, 0, -3), new V(0, 1.2, 0)) && !shoves(new V(0, 1, .2), new V(0, 0, -1), new V(0, 1.2, 0)) && !shoves(new V(0, 1, .2), new V(0, 0, 3), new V(0, 1.2, 0)) && !shoves(new V(0, 1, 1), new V(0, 0, -3), new V(0, 1.2, 0)));
  const sp = new Splash(new Mesh(new BoxGeometry())); sp.make(new V(), 1); const on = sp.mesh.visible; for (let i = 0; i < 200; i++) sp.update(dt); ok('a splash ends', on && !sp.mesh.visible); focus(new V(0, 1, 20)); }
// ---------- the big update ----------
{ let n = 0; const f = { name: 'x', c: 1, kg: 1, value: 10 }; for (let i = 0; i < 20000; i++) if (gild(f).gold) n++; ok('golden fish are rare', n > 420 && n < 800, n); const g = gild(f, () => 0); ok('and worth five times as much', g.value === 50 && g.c === GOLD && f.value === 10); ok('the Phantom and the Little Brother are never golden', !gild({ sly: true }, () => 0).gold && !gild({ drags: 2 }, () => 0).gold); }
{ let wet = 0, jump = 0, old = rainAt(0); for (let t = 1; t <= 7200; t++) { const k = rainAt(t * 1000); if (k > .5) wet++; jump = Math.max(jump, Math.abs(k - old)); old = k; } ok('it rains three minutes out of twelve, and starts softly', wet > 1650 && wet < 1810 && jump < .2, [wet, jump].join()); }
{ const run = (move, secs = 3, free = true) => { const c = new Chest(), head = new V(0, 1.2, 0); let hits = 0, done = 0; for (let i = 0; i < 72 * secs; i++) { const r = c.update(1 / 72, head, move(i / 72), 0, free); hits += r > 0; done += r === 2; } return [hits, done]; }, fist = (t, p) => .22 + .2 * Math.max(0, Math.sin(t * 12 + p));
  ok('pounding your chest works', run(t => [new V(-.1, .78, -.1 - fist(t, 0)), new V(.1, .78, -.1 - fist(t, Math.PI))])[1] >= 1); ok('one hand is not enough', run(t => [new V(-.1, .78, -.1 - fist(t, 0)), new V(.4, .2, 0)])[1] === 0); ok('walking on your hands is not pounding', run(t => [0, Math.PI].map(p => new V(p ? .28 : -.28, .15 + .25 * Math.max(0, Math.sin(t * 9 + p)), -.2 - .35 * Math.cos(t * 9 + p))), 10)[1] === 0); ok('not with a gun in your hand', run(t => [new V(-.1, .78, -.1 - fist(t, 0)), new V(.1, .78, -.1 - fist(t, Math.PI))], 3, false)[0] === 0); }
ok('every boss has its own hat', BOSSHAT.length === 4 && BOSSHAT.every(h => HATLIST.includes(h) && BOSSHATS[h]().length > 2)); ok('the new badges are earned', earnedBy({ golds: 1 }).gold && earnedBy({ beat: [3] }).lights && !earnedBy({ beat: [0, 1, 2] }).lights && !earnedBy({}).gold);
ok('the update log fits on its board', NEWS[0].lines.length <= 12 && NEWS[0].lines.every(l => l.length * 6 < 180)); ok('bottle messages fit on two lines', NOTES.every(n => n.length < 62)); ok('the graveyard song ends in time', graves().every(([, b, n]) => b >= 0 && b + n <= GRAVES.BARS * 4 + .1)); ok('the dock is the dock', onDock(0, 1.2, 12) && !onDock(0, 1.2, 21) && !onDock(3, 1.2, 12) && !onDock(0, 0, 12));
// ---------- bait and the boat ----------
{ const d = new Digger(), a = new V(3, 1, 30), b = new V(6, 1, 30); ok('three hits dig a hole', d.strike(a) === 'hit' && d.strike(a) === 'hit' && d.strike(a) === 'done'); ok('then that spot is empty', d.strike(a) === 'empty'); ok('hits on different spots do not add up', d.strike(b) === 'hit' && d.strike(new V(9, 1, 30)) === 'hit' && d.strike(b) === 'hit' && d.strike(b) === 'hit' && d.strike(b) === 'done'); }
{ const s = { worms: 0, flies: 0, hook: 'worm' }; ok('no bait, empty hook', onHook(s) === null && eat(s) === null && nextBait(s) === 'none'); gain(s, 'worm', 2); gain(s, 'fly', 1); ok('you choose what goes on the hook', onHook(s) === 'worm' && nextBait(s) === 'fly' && nextBait({ ...s, hook: 'fly' }) === 'none' && nextBait({ ...s, hook: 'none' }) === 'worm' && onHook({ ...s, hook: 'none' }) === null); eat(s); eat(s); ok('when the worms run out, a firefly takes over', s.worms === 0 && onHook(s) === 'fly'); ok('your pocket gets full', gain(s, 'worm', 99) === POCKET && gain(s, 'worm', 1) === 0); }
{ const h = new V(0, 1.2, 0); ok('the shovel is behind your shoulder', atBack(h, new V(.2, 1.15, .15), 0) && atBack(h, new V(-.2, 1.1, .2), 0)); ok('also when you turn around', atBack(h, new V(.1, 1.15, -.2), Math.PI) && !atBack(h, new V(.1, 1.15, .2), Math.PI) && atBack(h, new V(.2, 1.15, 0), Math.PI / 2)); ok('not in front of you, and not at your hips', !atBack(h, new V(.2, 1.1, -.3), 0) && !atBack(h, new V(.3, .6, .1), 0) && !atBack(h, new V(.3, .8, .05), 0)); }
ok('the boat is repaired by updates only, and the log always says so', BOAT >= 1 && BOAT <= FIXED && NEWS[0].boat && NEWS.every(n => !n.boat === !n.lines.includes('THE BOAT GOT MORE FIXED')));
// ---------- clues ----------
{ const all = [...THINGS.map(t => t.says), ...POSTERS.flatMap(p => p.lines.map(l => l[0])), ...NEWS.flatMap(n => [n.name, ...n.lines])].join(' '); ok('the clues never say where they are from', !/city|lobst/i.test(all.replace(/BLUE LOBS\b/g, ''))); ok('clues fit on two lines, and none is there twice', THINGS.every(t => t.says.length < 62) && new Set(THINGS.map(t => t.id)).size === THINGS.length); }
// ---------- the start menu ----------
ok('the start menu has every part it needs', (() => { const h = fs.readFileSync('page.html', 'utf8'); return MENU.every(t => h.includes(`id="t-${t}"`)) && ['panel', 'page', 'own', 'key', 'keep', 'vr', 'play', 'note'].every(t => h.split(`id="${t}"`).length === 2) && !/owner/i.test(h); })());
// ---------- be the monster ----------
{ const g = new Gore(40), D = new THREE.Vector3(0, 2, 0); g.make(D, 1, 0xa8633f, true); for (let i = 0; i < 200; i++) g.update(.02); const on = g.bits.filter(b => b.t > 0); ok('ripped pieces land on the ground and stay there', on.length === 34 && on.every(b => b.down && b.p.y >= 1 && b.p.y < 1.3)); for (let i = 0; i < 200; i++) g.update(.02); ok('and are gone after a while', !g.mesh.visible);
  g.make(D, 1, 0xa8633f, false); ok('no red without blood', !g.bits.some(b => b.t > 0 && b.red)); const box = new THREE.Box3().setFromObject(makeBeast()); ok('the swamp monster stands on the ground and is bigger than an ape', box.min.y > -.05 && box.max.y > 1.4 && box.max.y < 2, JSON.stringify(box)); }
{ const n = new Net({ url: 'x', me: () => ({}) }); n.n = 2; n.hear({ t: 'g', m: 'beast', on: true, left: 90, mon: [1, 'x'], r: { 1: 0, 2: 0, 3: 0 } }); ok('the board tells you to run', n.status().join() === '1:30   RUN!,1 MONSTER'); n.hear({ t: 'g', m: 'beast', on: true, left: 90, mon: [1, 2], r: { 1: 0, 2: 0, 3: 0 } }); ok('and a monster what to do', n.status().join() === '1:30   RIP THEM,1 APE LEFT'); }
