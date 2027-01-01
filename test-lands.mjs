// Checks the far lands, the secrets and the newer game modes.
import { Vector3 as V, Scene } from 'three';
import { Mover, SHAPES, ground, waterAt, query, hit } from './src/physics.js';
import { buildWorld } from './src/world.js';
import { RULES, ruleLines } from './src/rules.js';
import { LAND, CRATER } from './src/physics.js';
import { SECRETS } from './src/shared.js';
import { Modes, RINGS, LAP, LAPS, Bot, GREEN, GREEN_R } from './src/modes.js';
import { FISH, zoneOf, pick, perks } from './src/fishing.js';
let seed = 5; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same luck every run
const w = buildWorld(new Scene()), P = w.places, dt = 1 / 72, H = new V(0, 1.2, 0);
const ok = (n, c, d = '') => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : d); if (!c) process.exitCode = 1; };
const clearAt = (x, y, z, r) => query(new V(x, y, z)) > r, make = (x, y, z) => { const m = new Mover(); m.pos.set(x, y - 1.2, z); m.head.set(x, y, z); return m; }, step = m => m.update(dt, H, [null, null], [false, false]);
// walk like the keyboard player, towards points
const walk = (m, pts, secs = 9) => { for (const [x, z] of pts) { let t = 0; while (Math.hypot(m.head.x - x, m.head.z - z) > .5) { const a = Math.atan2(z - m.head.z, x - m.head.x), k = 1 - Math.exp(-12 * dt); m.vel.x += (Math.cos(a) * 4.6 - m.vel.x) * k; m.vel.z += (Math.sin(a) * 4.6 - m.vel.z) * k; step(m); if ((t += dt) > secs) return false; } } return true; };

const bad = (l, f) => l.map((x, i) => f(x) ? null : i).filter(x => x !== null);
let b;
// the far lands
{ let m = 0; for (let r = 88; r < 123; r += 1.5) for (let a = 0; a < 6.283; a += .02) { const x = Math.cos(a) * r, z = Math.sin(a) * r, y = ground(x, z); if (y > -2) m = Math.max(m, Math.hypot(ground(x + .5, z) - y, ground(x, z + .5) - y) * 2); } ok('no sudden cliffs in the far lands', m < 2.4, m.toFixed(2)); }
b = bad(LAP, ([x, z]) => ground(x, z) > .05 && clearAt(x, ground(x, z) + .9, z, .45)); ok('Big Lap rings are on open ground', !b.length, b.map(i => LAP[i].join()));
{ const m = make(0, 2, 46); let t = 0; const stuck = LAP.find(r => !walk(m, [r], 30)); ok('the whole Big Lap can be run', !stuck, `stuck before ${stuck} at ${m.head.toArray().map(x => x.toFixed(1))}`); }
ok('every fishing spot has its own water', [[1, -107, 0, 'frost'], [CRATER.x, CRATER.z, CRATER.y, 'ember'], [68, 79.5, 0, 'ruins'], [-104, 55, 0, 'island'], [LAND.puddle[0], LAND.puddle[1], 0, 'puddle']].every(([x, z, y, k]) => { const p = new V(x, y, z), g = waterAt(p) === y && y - ground(x, z) > .5 && zoneOf(p) === k; if (!g) console.log('    ', k, waterAt(p), ground(x, z), zoneOf(p)); return g; }));
ok(`${SECRETS} secrets`, P.secrets.length === SECRETS && new Set(P.secrets.map(s => s.id)).size === SECRETS, P.secrets.map(s => s.id));
{ const s = id => P.secrets.find(s => s.id === id).p, c = s('boulder'); const ways = Array.from({ length: 11 }, (_, i) => i * .5712).filter(a => { const m = make(c.x + Math.cos(a) * 6, ground(c.x + Math.cos(a) * 6, c.z + Math.sin(a) * 6) + 1, c.z + Math.sin(a) * 6); return walk(m, [[c.x + Math.cos(a) * .9, c.z + Math.sin(a) * .9]], 4); }); ok('only one side of the boulders is fake', ways.length && ways.length < 3 && ways.at(-1) - ways[0] < .6, ways); }
{ const v = P.vault, y = ground(v.x, v.z + 5), go = () => walk(make(v.x, y + 1, v.z + 5), [[v.x, v.z - 1.4]], 4), shut = !go(); const old = v.shape.c.y; v.shape.c.y = -40; const open = go(); v.shape.c.y = old; ok('the vault is shut until it opens', shut && open, [shut, open]); }
{ const c = P.secrets.find(s => s.id === 'puddle').p, ways = Array.from({ length: 36 }, (_, i) => i * .1745).filter(a => walk(make(c.x + Math.cos(a) * 10, ground(c.x + Math.cos(a) * 10, c.z + Math.sin(a) * 10) + 1, c.z + Math.sin(a) * 10), [[c.x + Math.cos(a) * 4.4, c.z + Math.sin(a) * 4.4]], 4)); ok('there is a way in to the puddle', ways.length > 0, ways); }
{ const x = 88, z = 66, m = make(73, ground(73, z) + 1, z); ok('you can walk up into the temple', walk(m, [[78, z], [x - 2, z]], 9) && m.head.y > ground(x, z) + 3.3, m.head.toArray().map(x => x.toFixed(1))); }
{ let best = 0; for (let i = 0; i < 14 && best < .1; i++) { const a = i * .449, q = make(CRATER.x + Math.cos(a) * 19, ground(CRATER.x + Math.cos(a) * 19, CRATER.z + Math.sin(a) * 19) + 1, CRATER.z + Math.sin(a) * 19); if (walk(q, [[CRATER.x + Math.cos(a) * 3, CRATER.z + Math.sin(a) * 3]], 12)) best = 1; } ok('you can walk up the volcano', best > 0); }
const game = () => { const log = []; let coins = 0; const m = new Modes({ say: t => log.push(t), win: c => coins += c, sound() {}, best: {} }); return { m, log, coins: () => coins }; };
{ const g = game(); g.m.start('lap'); for (let i = 0; i < 230; i++) g.m.update(dt, new V(0, 2, 46), []); for (const [x, z] of LAP) for (let i = 0; i < 300; i++) g.m.update(dt, new V(x, ground(x, z) + 1, z), []); console.log('     lap:', g.log.at(-1)); ok('the Big Lap finishes with a medal', !g.m.name && g.coins() >= 100); let d = 0; [[0, 46], ...LAP].reduce((a, c) => (d += Math.hypot(a[0] - c[0], a[1] - c[1]), c)); ok('gold on the Big Lap is possible but fast', d / LAPS[0][0] > 2.8 && d / LAPS[0][0] < 4.6, (d / LAPS[0][0]).toFixed(1) + ' m/s'); }
{ const go = y => { const g = game(); g.m.start('lava'); let t = 0; while (g.m.name && t < 90) { g.m.update(dt, new V(0, y, 50), []); t += dt; } return [t, g.coins()]; }, low = go(ground(0, 50) + 1), roof = go(8), top = go(ground(0, 72) + 9.96 + 1); ok('lava catches you low, and the bell tower can win', low[0] > 9 && low[0] < 32 && roof[0] > low[0] + 10 && roof[0] < 75 && top[1] === 150, [low, roof, top].join(' ')); }
{ const g = game(); g.m.start('grab'); let n = 0, high = 0, badSpot = 0; for (let i = 0; i < 230; i++) g.m.update(dt, new V(0, 90, 0), []); while (g.m.name && n < 300) { const s = g.m.spot.clone(); if (query(s) < .4 || Math.hypot(s.x, s.z - 50) > 23) badSpot++; high += s.y > ground(s.x, s.z) + 3; n++; for (let i = 0; i < 20 && g.m.name; i++) g.m.update(dt, s, []); } ok('bananas pop up in good places', !badSpot && n > 100 && g.coins() > 0, [n, high, badSpot]); }
{ const go = slap => { const g = game(), h = new V(0, 2, 50); g.m.start('frenzy'); let t = 0, most = 0; while (g.m.name && t < 70) { const f = g.m.fish.find(f => !f.hit && f.p.distanceTo(h) < .8); g.m.update(dt, h, slap && f ? [f.p.clone()] : [h.clone().setY(1)]); most = Math.max(most, g.m.fish.length); t += dt; } return [g.coins(), most]; }, a = go(true), c = go(false); ok('fish can be slapped, and missing them pays nothing', a[0] > 100 && c[0] < a[0] / 4 && a[1] <= 7, [a, c].join(' ')); }
