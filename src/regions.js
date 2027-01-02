// The lands around the lake: village, cove, swamp and cave.
import * as THREE from 'three';
import { box, slab, capsule, ball, ground, seaAt, SHAPES } from './physics.js';
import { S, at, paint, tube, rnd, noise3, mix, clamp } from './surfaces.js';
import { BOAT, FIXED } from './news.js';
import { P, near, plank, solidPlank, post, stone, rock, limb, leaves, tree, wall, WOOD, DARK } from './world.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

// Things the game needs to find again: where to put buttons, people, bananas and so on.
export const PLACES = { buttons: [], folk: [], bananas: [], floors: [], labels: [], clear: [], cannons: {}, fires: [] };
export const PATHS = [[[0, 19], [0, 72]], [[-12, 44], [12, 44]], [[-12, 57], [12, 57]], [[0, 30], [-26, 22], [-36, 4], [-50, 2]], [[0, 30], [28, 22], [44, 8]], [[28, 22], [33, 2], [22, -24], [20, -46], [19, -62], [13, -62]], [[-36, 4], [-33, -18], [-50, -30], [-57, -30]],
  [[22, -46], [26, -62], [27, -86], [14, -97], [-10, -99]], [[27, -62], [50, -72], [66, -78], [86, -78]], [[12, 50], [30, 62], [50, 64], [72, 64]], [[2, 76], [12, 84], [15, 96]], [[-3, 64], [-16, 66], [-30, 74], [-52, 80]]];
const clear = (x, z, r) => PLACES.clear.push([x, z, r]);
const glow = (g, c, m) => P.push(paint('glow', g, c, m, { fade: 0 }));
const lamp = (x, y, z, r = .1, c = 0xd8c48c) => { glow(S(1), c, at(x, y, z, r, r * 1.25, r)); };
const lantern = (x, z, h = 2.3) => { const y = ground(x, z); post(v3(x, y - .2, z), v3(x, y + h, z), .07); plank(x + .22, y + h - .08, z, .5, .06, .06, DARK); lamp(x + .42, y + h - .3, z, .11); };
const strip = (x, y, z, sx, sy, sz, c, ry = 0, rz = 0, rx = 0) => plank(x, y, z, sx, sy, sz, c, ry, rz, rx);

// A wooden house you can walk into. Its front (the door) faces the way `yaw` points; 0 is south.
function house({ x, z, w, d, h = 3, turns = 0, wood = WOOD, roof = 0x6d7f78, rise = 1.7, door = 1.7 }) {
  const y = ground(x, z), a = turns * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), t = .22;
  const at3 = (lx, ly, lz) => v3(x + lx * c + lz * s, y + ly, z - lx * s + lz * c), sz = (a, b, e) => c ? [a, b, e] : [e, b, a];
  const solid = (lx, ly, lz, a, b, e, o) => { const p = at3(lx, ly, lz); box(p.x, p.y, p.z, ...sz(a, b, e), o); };
  const board = (lx, ly, lz, a, b, e, col) => { const p = at3(lx, ly, lz); strip(p.x, p.y, p.z, ...sz(a, b, e), col); };
  const rows = Math.round(h / .375), side = (lx, lz, a, e) => { solid(lx, h / 2, lz, a, h, e); for (let i = 0; i < rows; i++) { const o = (rnd() - .5) * .05, k = rnd() < .25 ? DARK : wood; board(lx + (e > a ? o * .5 : 0), (i + .5) * h / rows, lz + (a > e ? o * .5 : 0), a + (a > e ? .12 : 0), h / rows - .025, e + (e > a ? .12 : 0), k); } };
  const fw = (w - door) / 2;
  side(0, -d / 2, w, t); side(-w / 2, 0, t, d); side(w / 2, 0, t, d); side(-(door + fw) / 2, d / 2, fw, t); side((door + fw) / 2, d / 2, fw, t);
  solid(0, h - .3, d / 2, door, .6, t); board(0, h - .3, d / 2, door + .1, .6, t + .04, DARK);
  for (const k of [-1, 1]) { board(k * (door / 2 + .05), (h - .6) / 2, d / 2, .14, h - .6, t + .1, DARK); for (const q of [-1, 1]) { const p = at3(k * w / 2, h / 2, q * d / 2); strip(p.x, p.y, p.z, .34, h + .1, .34, DARK); } }
  // floor, windows, beams
  { const q = sz(w, 0, d); PLACES.floors.push([x, z, q[0] / 2 - .05, q[2] / 2 - .05, y + h]); }
  const f = at3(0, .01, 0); box(f.x, f.y, f.z, ...sz(w, .1, d)); const n = Math.round(w / .5); for (let i = 0; i < n; i++) board(-w / 2 + (i + .5) * w / n, .02, 0, w / n, .1, d, i % 3 ? 0xb39a7c : 0xa08668);
  for (const k of [-1, 1]) { const wx = k * (door + fw) / 2; for (const o of [1, -1]) { const p = at3(wx, 1.6, d / 2 + o * .125); glow(new THREE.BoxGeometry(...sz(.9, .8, .02)), 0xb9b393, at(p.x, p.y, p.z)); for (const [bx, by, bw, bh] of [[0, .43, 1.1, .1], [0, -.43, 1.1, .1], [.5, 0, .1, .9], [-.5, 0, .1, .9], [0, 0, .05, .8], [0, 0, .9, .05]]) board(wx + bx, 1.6 + by, d / 2 + o * .145, bw, bh, .05, DARK); } }
  for (let i = -1; i <= 1; i += 2) { const p = at3(-w / 2, h - .15, i * d / 5), q = at3(w / 2, h - .15, i * d / 5); capsule(p, q, .1); P.push(paint('wood', tube([p, q], [.1, .1], 8, 1), DARK)); const l = at3(0, h - .75, i * d / 5); lamp(l.x, l.y, l.z, .13); P.push(paint('pebble', tube([l, l.clone().setY(y + h - .15)], [.008, .008], 4, 1), 0x3a322c)); }
  // gable roof: two slopes you can climb
  const half = d / 2 + .55, len = Math.hypot(half, rise), tilt = Math.atan2(rise, half);
  for (const k of [-1, 1]) {
    const p = at3(0, h + rise / 2 - .18, k * half / 2), e = c ? [k * c * tilt, 0, 0] : [0, 0, -k * s * tilt]; slab(p.x, p.y + .05, p.z, ...sz(w + 1, .16, len), ...e);
    const m = Math.round(len / .42); for (let i = 0; i < m; i++) { const q = (i + .5) / m, b = at3((rnd() - .5) * .08, h + rise * (1 - q) - .1 + (i % 2) * .015, k * half * q), E = c ? [0, 0, k * c * (tilt - .07)] : [0, -k * s * (tilt - .07), 0]; strip(b.x, b.y, b.z, ...sz(w + 1 + rnd() * .12, .07, len / m + .1), new THREE.Color(roof).multiplyScalar(.85 + rnd() * .3).getHex(), E[0], E[1], E[2]); }
    for (let i = 0; i < 4; i++) { const ww = d * (1 - (i + .5) / 4.3); board(k * w / 2, h + (i + .5) * rise / 4.3, 0, t, rise / 4.3 - .02, ww, wood); solid(k * w / 2, h + (i + .5) * rise / 4.3, 0, t, rise / 4.3, ww); }
  }
  { const p = at3(0, h + rise - .03, 0); strip(p.x, p.y, p.z, ...sz(w + 1.1, .13, .22), DARK); }
  { const p = at3(0, .075, d * .17), col = [0x7d5648, 0x5f6b62, 0x80694a, 0x675c56][rnd() * 4 | 0]; P.push(paint('grass', new THREE.CylinderGeometry(1, 1, .02, 12), col, at(p.x, p.y, p.z, ...sz(w * .26, 1, d * .2))));}
  near(x, z, Math.max(w, d) * .75, .4); clear(x, z, Math.max(w, d) * .75 + 2.5); const out = at3(0, 0, d / 2 + 2); clear(out.x, out.z, 2);
  return { at: at3, yaw: a, y, w, d, h, solid, board };
}
// Furniture, in a house's own directions.
const table = (H, x, z, w = 1.6, d = .8, h = .62) => { H.solid(x, h / 2, z, w, h, d); H.board(x, h, z, w + .1, .08, d + .1, 0xa88a68); H.board(x, h / 2, z, w - .15, h - .08, d - .15, DARK); };
const button = (H, id, x, y, z, turn = 0, size = .62) => { const p = H.at(x, y, z); PLACES.buttons.push({ id, x: p.x, y: p.y, z: p.z, yaw: H.yaw + turn, size }); };
const label = (H, text, x, y, z, w, turn = 0, big = false) => { const p = H.at(x, y, z); PLACES.labels.push({ text, x: p.x, y: p.y, z: p.z, yaw: H.yaw + turn, w, big }); };
const person = (who, p, yaw, lift = 0) => PLACES.folk.push({ who, x: p.x, y: p.y + lift, z: p.z, yaw });
const shopSign = (H, text) => { H.board(0, H.h + .32, H.d / 2 + .25, 4.1, .72, .1, 0x775c42); label(H, text, 0, H.h + .32, H.d / 2 + .32, 3.9); };
const banana = (x, y, z) => PLACES.bananas.push([x, y, z]);
export function signpost(x, z, arms) {
  const y = ground(x, z); post(v3(x, y - .3, z), v3(x, y + 2.3, z), .08); clear(x, z, 2);
  arms.forEach(([text, yaw], i) => { const h = y + 2.05 - i * .32, d = v3(Math.cos(yaw), 0, -Math.sin(yaw)); strip(x + d.x * .45, h, z + d.z * .45, 1.25, .26, .05, i % 2 ? WOOD : 0xa58a68, yaw); PLACES.labels.push({ text, x: x + d.x * .5 + d.z * -.032, y: h, z: z + d.z * .5 + d.x * .032, yaw, w: 1.15, both: [d.z * .064, -d.x * .064] }); });
}
// A cable you can hang from and slide along.
function zipline(a, b) {
  const mid = a.clone().lerp(b, .5); mid.y -= .1; capsule(a, b, .05, { zip: 9 }); P.push(paint('pebble', tube([a, b], [.022, .022], 5, 1), 0x6a645c));
  for (const p of [a, b]) { const y = ground(p.x, p.z); if (p.y - y < 5) { post(v3(p.x, y - .3, p.z), v3(p.x, p.y + .25, p.z), .1); } }
  for (let i = 0; i <= 24; i++) { const p = a.clone().lerp(b, i / 24); if (p.y - ground(p.x, p.z) < 10) clear(p.x, p.z, 3.4); }
}
function cannon(id, x, z, yaw, to) {
  const y = ground(x, z), d = v3(Math.sin(yaw), 0, Math.cos(yaw)), tip = v3(x + d.x * .9, y + 1.75, z + d.z * .9), tail = v3(x - d.x * .5, y + .5, z - d.z * .5); clear(x, z, 4.5); near(x, z, 1.6);
  capsule(tail, tip, .36); P.push(paint('pebble', tube([tail, tail.clone().lerp(tip, .25), tail.clone().lerp(tip, .8), tip], [.3, .42, .33, .4], 16, 3), 0xb8953f), paint('pebble', S(2), 0xb8953f, at(tail.x, tail.y, tail.z, .32)), paint('glow', new THREE.CircleGeometry(.3, 16), 0x120d0a, new THREE.Matrix4().compose(tip.clone().addScaledVector(tip.clone().sub(tail).normalize(), .012), new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), tip.clone().sub(tail).normalize()), v3(1, 1, 1))));
  for (const k of [-1, 1]) P.push(paint('wood', new THREE.CylinderGeometry(.42, .42, .12, 16), DARK, new THREE.Matrix4().compose(v3(x + d.z * k * .46, y + .42, z - d.x * k * .46), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(d.z, 0, -d.x)), v3(1, 1, 1))));
  PLACES.cannons[id] = { x: x - d.x * 1.6, z: z - d.z * 1.6 };
  // the control board stands beside it, facing away from where it fires
  const bx = x + d.z * 1.25 - d.x * .6, bz = z - d.x * 1.25 - d.z * .6; post(v3(bx, y - .2, bz), v3(bx, y + .5 + to.length * .28, bz), .05);
  to.forEach((t, i) => PLACES.buttons.push({ id: 'fly:' + t, x: bx - d.x * .09, y: y + .55 + i * .3, z: bz - d.z * .09, yaw: yaw + Math.PI, size: .6, flat: true }));
}

// ---------- Driftwood Village ----------
function village() {
  const T = house({ x: 15, z: 43, w: 9, d: 8, turns: -1, h: 3.1 }); shopSign(T, 'Tackle Shop');
  T.solid(0, .4, -1.9, 5, .8, .6); for (let i = 0; i < 3; i++) T.board(0, .14 + i * .26, -1.9, 5, .25, .6, i % 2 ? WOOD : 0x95806a); T.board(0, .82, -1.9, 5.2, .07, .75, 0x8a7258);
  button(T, 'sell', -1.6, .44, -1.57); button(T, 'rod', -.53, .44, -1.57); button(T, 'bait', .53, .44, -1.57); button(T, 'bag', 1.6, .44, -1.57);
  for (const x of [-3.3, -2.9, -2.5, 2.5, 2.9, 3.3]) { const a = T.at(x, .1, -3.75), b = T.at(x + (rnd() - .5) * .2, 2.3, -3.85); P.push(paint('wood', tube([a, b], [.02, .006], 6, 3), [0x8f7152, 0xb5a064, 0x5d4a44, 0xb0665a][(x * 10 | 0) & 3])); }
  for (const [x, z] of [[-3.8, 1.5], [-3.7, 2.4], [3.8, 2.2]]) barrel(T.at(x, 0, z)); person('barnacle', T.at(0, 0, -2.8), T.yaw, .35); T.board(0, .18, -2.8, 1, .34, .9, DARK); banana(...T.at(0, 2.95 + .35, -1.6).toArray());

  const H = house({ x: -15, z: 58, w: 8, d: 9, turns: 1, h: 3, roof: 0x7a6a5a }); shopSign(H, 'Hat Shop');
  // the mirror: a hole in a wall with a hidden room behind it
  const mz = -.9; for (const k of [-1, 1]) { H.solid(k * 2.55, 1.5, mz, 2.8, 3, .14); for (let i = 0; i < 7; i++) H.board(k * 2.55, .21 + i * .43, mz, 2.8, .41, .14, 0xb39a7c); H.board(k * 1.12, 1.15, mz + .05, .14, 2.3, .2, 0xb08a45); }
  H.solid(0, 1.1, mz, 2.3, 2.2, .1); H.solid(0, 2.65, mz, 2.3, .75, .14); H.board(0, 2.65, mz, 2.3, .75, .14, 0xb39a7c); H.board(0, 2.28, mz + .05, 2.38, .14, .2, 0xb08a45); H.board(0, .05, mz + .05, 2.38, .1, .2, 0xb08a45);
  PLACES.mirror = { p: H.at(0, 0, mz), n: H.at(0, 0, mz + 1).sub(H.at(0, 0, mz)).setY(0) };
  ['straw', 'party', 'mushroom', 'pirate'].forEach((n, i) => button(H, 'hat:' + n, -3.83, .62 + (i % 2) * .5, .6 + (i >> 1) * .85, Math.PI / 2, .7)); button(H, 'hat:bucket', 3.83, .87, 2.3, -Math.PI / 2, .7); ['wizard', 'fish', 'crown', 'none'].forEach((n, i) => button(H, 'hat:' + n, 3.83, .62 + (i % 2) * .5, .6 + (i >> 1) * .85, -Math.PI / 2, .7));
  ['gulp', 'pincer', 'squid', 'lamp'].forEach((n, i) => button(H, 'hat:' + n, i < 2 ? -3.83 : 3.83, 1.62, .6 + (i % 2) * .85, i < 2 ? Math.PI / 2 : -Math.PI / 2, .7));
  person('hattie', H.at(-2.2, 0, .1), H.yaw + .5); banana(...H.at(0, 5.15, 0).toArray());

  const A = house({ x: -16, z: 43, w: 11, d: 9, turns: 1, h: 3.4, roof: 0x6b7070 }); shopSign(A, 'Fish Museum');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const p = A.at(-4.5 + i * 1.5, 2.55 - r * .95, -4.28); (PLACES.museum ||= []).push({ x: p.x, y: p.y, z: p.z, yaw: A.yaw }); A.board(-4.5 + i * 1.5, 2.55 - r * .95, -4.37, 1.36, .82, .05, 0x5d4a3c); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const p = A.at(-5.28, 2.55 - r * .95, -3.1 + i * 1.5); PLACES.museum.push({ x: p.x, y: p.y, z: p.z, yaw: A.yaw + Math.PI / 2 }); A.board(-5.37, 2.55 - r * .95, -3.1 + i * 1.5, .05, .82, 1.36, 0x5d4a3c); }
  PLACES.posters = [[A, 4.5], [T, -3.78]].map(([K, x]) => { const p = K.at(x, 1.6, K.d / 2 + .2); return { x: p.x, y: p.y, z: p.z, yaw: K.yaw }; });
  PLACES.museumAt = A.at(0, 1, 0); person('fig', A.at(3.6, 0, -2), A.yaw - .5); table(A, -3.6, 2, 1.8, .9); table(A, 3.6, 2, 1.8, .9); banana(...A.at(-3.6, .95, 2).toArray());

  const L = house({ x: 16, z: 58, w: 11, d: 9, turns: -1, h: 3.4, roof: 0x8a7350 }); shopSign(L, 'Games'); { const p = L.at(-4.5, 1.6, L.d / 2 + .2); PLACES.posters.push({ x: p.x, y: p.y, z: p.z, yaw: L.yaw }); }
  ['derby', 'race', 'hunt', 'run', 'lava', 'grab', 'frenzy', 'lap'].forEach((n, i) => { button(L, 'mode:' + n, -2.85 + (i % 4) * 1.5, i < 4 ? 1.28 : .6, -4.3, 0, 1); }); button(L, 'mode:slap', 3.15, 1.28, -4.3, 0, 1); button(L, 'mode:stop', 3.15, .6, -4.3, 0, 1); button(L, 'boss:join', 4.62, 1.28, -4.3, 0, 1); button(L, 'boss:call', 4.62, .6, -4.3, 0, 1); button(L, 'boss:big', 4.62, 1.96, -4.3, 0, 1); button(L, 'mode:king', 3.15, 1.96, -4.3, 0, 1); button(L, 'mode:beast', 1.65, 1.96, -4.3, 0, 1); button(L, 'gun', -2.85, 1.96, -4.3, 0, 1); label(L, 'Pick a game', -.6, 2.1, -4.3, 2.6);
  person('bongo', L.at(-4.6, 0, -2.6), L.yaw + .5); for (const x of [-3.4, 3.4]) { table(L, x, 1.4); for (const k of [-.6, .6]) stool(L.at(x + k, 0, 2.3)); } banana(...L.at(0, 3.6, 1.8).toArray());

  // the computer: a plain wooden box with a screen (see computer.js)
  { const y = .94, z = -.8, sh = 1.5 * 560 / 1024, turn = -Math.PI / 2;
    L.solid(5.2, .88, -.8, .38, 1.76, 1.96, { slick: true }); /* slick, so hands glide over it and dragging a slider never pushes you away */ for (let i = 0; i < 7; i++) L.board(5.2 + rnd() * .03, .14 + i * .25, -.8 + (rnd() - .5) * .08, .36, .24, 1.9 + rnd() * .12, [WOOD, 0x95806a, 0xa58a68, DARK][rnd() * 4 | 0]);
    for (const k of [-1, 1]) { L.board(4.97, y + k * (sh / 2 + .05), z, .16, .1, 1.76, DARK); L.board(4.97, y, z + k * .83, .16, sh + .28, .15, DARK); L.board(5.14, .06, -.8 + k * .8, .6, .14, .3, DARK); }
    L.board(4.96, 1.68, -.8, .07, .22, 1.3, 0x775c42); label(L, 'Computer', 4.9, 1.68, -.8, 1.15, turn);
    const p = L.at(4.935, y, z); PLACES.computer = { x: p.x, y: p.y, z: p.z, yaw: L.yaw + turn, doll: L.at(4.6, 0, .55), dollYaw: L.yaw - 2.2 }; }

  const K = house({ x: -11, z: 72, w: 7, d: 6, turns: 2, h: 2.8, roof: 0x7a6a50 }); shopSign(K, 'Kitchen'); table(K, 0, -.6, 3, .7); button(K, 'quest', -.5, .95, -.33, 0, .8); button(K, 'give', .6, .95, -.33, 0, .6); person('nana', K.at(0, 0, -1.6), K.yaw, .3);
  const sp = K.at(2.2, 0, -2); P.push(paint('pebble', new THREE.CylinderGeometry(.4, .3, .5, 16), 0x4a4540, at(sp.x, sp.y + .45, sp.z))); glow(new THREE.CircleGeometry(.36, 16), 0xc98a3c, at(sp.x, sp.y + .68, sp.z, 1, 1, 1, -Math.PI / 2)); ball(sp.x, sp.y + .4, sp.z, .4);
  const C = house({ x: 11, z: 72, w: 6, d: 6, turns: 2, h: 2.7, roof: 0x6d7f58 }); table(C, 1.5, -1.8, 1.8, 1.4, .4); C.board(1.5, .46, -1.8, 1.7, .1, 1.3, 0x7f7566); for (const k of [-.7, 2.6]) stool(C.at(k, 0, .6)); banana(...C.at(-2.2, .4, -2.2).toArray());

  // bell tower. Climb the beams. Ringing the bell changes day to night.
  const tx = 0, tz = 72, ty = ground(tx, tz); clear(tx, tz, 5); near(tx, tz, 3.5, .5);
  for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) post(v3(tx + a, ty - .4, tz + b), v3(tx + a, ty + 11.9, tz + b), .15);
  for (let i = 0; i < 10; i++) for (const k of [-1.3, 1.3]) { const h = ty + .9 + i * .9, x = i % 2; const a = x ? v3(tx - 1.3, h, tz + k) : v3(tx + k, h, tz - 1.3), b = x ? v3(tx + 1.3, h, tz + k) : v3(tx + k, h, tz + 1.3); capsule(a, b, .08); P.push(paint('wood', tube([a, b], [.08, .08], 7, 1), DARK)); }
  solidPlank(tx - 1, ty + 9.9, tz, 1.3, .12, 3.4, WOOD); solidPlank(tx + 1, ty + 9.9, tz, 1.3, .12, 3.4, WOOD); solidPlank(tx, ty + 9.9, tz + 1.25, .8, .12, .9, WOOD);
  for (const k of [-1, 1]) { slab(tx, ty + 12.5, tz + k * .95, 4, .14, 2.3, k * .6, 0, 0); for (let i = 0; i < 5; i++) strip(tx, ty + 13.05 - i * .26, tz + k * (.2 + i * .38), 4, .07, .5, 0x8a5f5a, 0, 0, k * .55); }
  for (const k of [-.27, .27]) P.push(paint('wood', tube([v3(k, ty - .2, tz - 1.5), v3(k, ty + 11, tz - 1.42)], [.045, .045], 6, 2), WOOD)); for (let h = .5; h < 10.9; h += .5) { const a = v3(-.32, ty + h, tz - 1.48), b = v3(.32, ty + h, tz - 1.48); capsule(a, b, .05); P.push(paint('wood', tube([a, b], [.045, .045], 6, 1), WOOD)); }
  const beam = [v3(tx - 1.3, ty + 11.8, tz), v3(tx + 1.3, ty + 11.8, tz)]; capsule(...beam, .09); P.push(paint('wood', tube(beam, [.09, .09], 7, 1), DARK));
  PLACES.bell = v3(tx, ty + 11.1, tz); PLACES.labels.push({ text: 'Bell: day or night', x: tx, y: ty + 3.1, z: tz - 1.69, yaw: Math.PI, w: 2.5 }); strip(tx, ty + 3.1, tz - 1.64, 2.6, .4, .05, 0x775c42); banana(tx, ty + 13.9, tz);
  zipline(v3(-1.9, ty + 12, tz - .2), v3(-50, ground(-50, 10) + 2.6, 10));

  // the green: a campfire, logs to sit on, lanterns, market crates
  const fy = ground(0, 51); PLACES.fires.push([0, fy + .1, 51]); for (let i = 0; i < 9; i++) { const a = i * .698; rock(Math.cos(a) * .8, 51 + Math.sin(a) * .8, .16 + rnd() * .06); } for (let i = 0; i < 5; i++) { const a = i * 1.257; P.push(paint('bark', tube([v3(Math.cos(a) * .55, fy + .05, 51 + Math.sin(a) * .55), v3(Math.cos(a) * .05, fy + .42, 51 + Math.sin(a) * .05)], [.07, .05], 7, 1), 0x4a3a30)); } near(0, 51, 2, .6);
  for (const a of [.8, 2.35, 3.93, 5.5]) { const p = v3(Math.cos(a) * 2.9, fy + .2, 51 + Math.sin(a) * 2.9), d = v3(-Math.sin(a) * .8, 0, Math.cos(a) * .8), e = [p.clone().sub(d), p.clone().add(d)]; capsule(...e, .22); P.push(paint('bark', tube(e, [.23, .21], 10, 2, .15), 0x7c6a5a)); e.forEach((q, i) => P.push(paint('wood', S(1), 0xb89a72, new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), d.clone().normalize()), v3(.21, .21, .04))))); near(p.x, p.z, 1.1); }
  for (const [x, z] of [[-3, 30], [3, 37], [-3, 44], [3, 50], [-3, 60], [3, 66], [-8, 51], [8, 51]]) lantern(x, z); for (const [x, z] of [[8.5, 38.5], [9.2, 39.3], [-9, 38], [9, 63.5], [-9, 64]]) { const y = ground(x, z), s = .6 + rnd() * .25; solidPlank(x, y + s / 2, z, s, s, s, WOOD); near(x, z, .9); }
  for (const [x, z] of [[9.8, 38.3], [-9.9, 38.3], [-8.7, 64.9]]) barrel(v3(x, ground(x, z), z));
  // an arch over the road
  for (const k of [-2.3, 2.3]) post(v3(k, ground(k, 31) - .3, 31), v3(k, ground(k, 31) + 3.4, 31), .14); solidPlank(0, ground(0, 31) + 3.3, 31, 5.2, .6, .16, 0x775c42); for (const k of [-1, 1]) PLACES.labels.push({ text: 'Village', x: 0, y: ground(0, 31) + 3.3, z: 31 + k * .1, yaw: k > 0 ? 0 : Math.PI, w: 4.6, big: true });
  cannon('village', -8, 33, Math.PI * 1.25, ['cove', 'swamp', 'cave']);
  cannon('far', 9, 31.5, Math.PI * .85, ['frost', 'ember', 'ruins', 'island']); signpost(2.6, 26.5, [['Village', -Math.PI / 2], ['Swamp', .2], ['Cave', .5], ['Cove', Math.PI - .1]]);
  for (let i = 0; i < 26; i++) { const x = (rnd() - .5) * 46, z = 34 + rnd() * 40; if (Math.abs(x) > 6 && !PLACES.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] - 1)) bush(x, z); }
}
function barrel(p) { ball(p.x, p.y + .35, p.z, .33); P.push(paint('wood', tube([v3(p.x, p.y, p.z), v3(p.x, p.y + .36, p.z), v3(p.x, p.y + .74, p.z)], [.25, .33, .25], 12, 3), 0xa08260), paint('wood', new THREE.CircleGeometry(.25, 12), DARK, at(p.x, p.y + .73, p.z, 1, 1, 1, -Math.PI / 2))); for (const h of [.16, .56]) P.push(paint('pebble', new THREE.TorusGeometry(.3, .014, 4, 14), 0x55504a, at(p.x, p.y + h, p.z, 1, 1, 1, Math.PI / 2))); near(p.x, p.z, .8); }
function stool(p) { box(p.x, p.y + .2, p.z, .4, .4, .4); P.push(paint('wood', new THREE.CylinderGeometry(.22, .17, .4, 10), 0x9a7f62, at(p.x, p.y + .2, p.z))); }
function bush(x, z) { const y = ground(x, z); leaves(x, y + .3, z, .55 + rnd() * .3, [0x74884e, 0x6d8459, 0x8b9a58][rnd() * 3 | 0], 9); near(x, z, 1.1); }

// ---------- Cove ----------
function palm(x, z, h) {
  const y = ground(x, z), a = rnd() * 6.28, b = 1 + rnd(), p = [v3(x, y - .3, z), v3(x + Math.cos(a) * b * .25, y + h * .4, z + Math.sin(a) * b * .25), v3(x + Math.cos(a) * b, y + h, z + Math.sin(a) * b)]; limb(p, [.2, .15, .12], 0xa08f78); near(x, z, 1.3); clear(x, z, 3);
  const t = p[2]; for (let i = 0; i < 9; i++) { const A = i * .698 + rnd() * .3, L = 1.7 + rnd() * .5, pos = [], idx = []; for (let j = 0; j <= 6; j++) { const f = j / 6, r = f * L, Y = t.y + .1 + Math.sin(f * 1.9) * .45 - f * f * 1.15, w = .34 * Math.sin(Math.min(1, f * 1.5 + .12) * 2.6) * (j % 2 ? 1 : .55) + .02, X = t.x + Math.cos(A) * r, Z = t.z + Math.sin(A) * r; pos.push(X - Math.sin(A) * w, Y - w * .45, Z + Math.cos(A) * w, X, Y, Z, X + Math.sin(A) * w, Y - w * .45, Z - Math.cos(A) * w); if (j) { const o = j * 3; idx.push(o - 3, o, o - 2, o, o + 1, o - 2, o - 2, o + 1, o - 1, o + 1, o + 2, o - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let q = 0; q < n.count; q++) n.setXYZ(q, n.getX(q) * .3, .9, n.getZ(q) * .3); P.push(paint('grass', g, [0x7f9150, 0x94984f, 0x6d8450][i % 3], null)); }
  for (let i = 0; i < 3; i++) P.push(paint('bark', S(1), 0x6b4f38, at(t.x + Math.cos(i * 2.1) * .17, t.y - .12, t.z + Math.sin(i * 2.1) * .17, .12)));
}
function cove() {
  // a pier out to deep water
  const y = .55; box(-62, y - .1, 2, 24, .2, 2.4); for (let i = 0; i < 48; i++) strip(-50.2 - i * .5, y - .04 + (rnd() - .5) * .02, 2 + (rnd() - .5) * .12, .46, .1, 2.4 + rnd() * .3, i % 4 ? WOOD : 0x8f7a62, (rnd() - .5) * .05);
  for (let x = -52; x > -75; x -= 5.4) for (const k of [.85, 3.15]) post(v3(x, ground(x, k) - .4, k), v3(x, y + .7, k), .11); lantern(-49.5, 3.8); lamp(-73.4, y + .95, .85, .12); lamp(-73.4, y + .95, 3.15, .12); clear(-50, 2, 4);
  // a wrecked boat, leaning in the shallows. Its deck is a ramp.
  const sx = -66, sz = 27, sy = .15, lean = .2, B = (lx, ly, lz) => v3(lx, ly, lz).applyEuler(new THREE.Euler(0, .5, lean)).add(v3(sx, sy, sz)), E = [0, .5, lean];
  const part = (lx, ly, lz, a, b, c, col, solid = true) => { const p = B(lx, ly, lz); if (solid) slab(p.x, p.y, p.z, a, b, c, ...E); P.push(paint('wood', new THREE.BoxGeometry(a, b, c), col, at(p.x, p.y, p.z, 1, 1, 1, ...E))); };
  const pz = [1.1, 1.75, 2.1, 2.1, 1.9, 1.3]; for (let i = 0; i < 6; i++) { const lx = -6.25 + i * 2.5, w = pz[i]; if (i !== 3) part(lx, .55, 0, 2.5, .16, w * 2, WOOD); for (const k of [-1, 1]) for (let r = 0; r < 5; r++) { const hole = i === 4 && k > 0 && r < 3; if (!hole || BOAT > 3 - r) part(lx, .95 - r * .42, k * (w - r * r * .07), 2.56, .4, .14, hole ? 0xc9a878 : r % 2 ? DARK : 0x86705a, r < 4); } }
  part(-4.9, 1.45, 0, 3, 1.7, .14, 0x95806a); part(-6.3, 1.45, 0, .14, 1.7, 2.6, 0x95806a); part(-4.9, 2.35, 0, 3.4, .14, 3.1, WOOD); const m0 = B(.8, -1, 0), m1 = B(.8, 8.4, 0); capsule(m0, m1, .19); P.push(paint('bark', tube([m0, m1], [.24, .14], 10, 3, .1), 0x8a7460)); const y0 = B(.8, 6, -2.4), y1 = B(.8, 6, 2.4); capsule(y0, y1, .1); P.push(paint('bark', tube([y0, y1], [.1, .08], 7, 1), 0x8a7460)); part(.8, 7.7, 0, 1.3, .12, 1.3, WOOD);
  { const g = new THREE.PlaneGeometry(4, 3.2, 8, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); p.setXYZ(i, X, Y < -1 ? Y + (noise3(X * 2, 1, 3) - .2) * 1.3 : Y, Math.sin(X * 1.2 + Y) * .22 + .2); } g.computeVertexNormals(); const q = B(.8, 4.3, 0); P.push(paint('grass', g, 0xc9b99a, at(q.x, q.y, q.z, 1, 1, 1, 0, .5 + Math.PI / 2, 0))); }
  for (let h = 1.6; h < 7.4; h += .75) { const a = B(.8 - .42, h, 0), b = B(.8 + .42, h, 0); capsule(a, b, .05); P.push(paint('wood', tube([a, b], [.05, .05], 6, 1), DARK)); } banana(...B(.8, 8.1, .4).toArray()); banana(...B(1.5, -.5, 0).toArray());
  // it gets repaired, one step for each update: 1 the builders arrive, 2 to 4 the hole in the side is closed. The steps after that come with their updates
  if (BOAT) { const beam = (a, b, r, c = 0xb89a6c) => { capsule(a, b, r); P.push(paint('wood', tube([a, b], [r, r], 5, 1), c)); }, deck = (p, a, b, c, ry) => { slab(p.x, p.y, p.z, a, b, c, 0, ry, 0); P.push(paint('wood', new THREE.BoxGeometry(a, b, c), 0xc9a878, at(p.x, p.y, p.z, 1, 1, 1, 0, ry, 0))); };
    const top = 1.15, feet = [[2.3, 2.9], [5.2, 2.9], [2.3, 4.2], [5.2, 4.2]].map(([a, b]) => { const p = B(a, 0, b); return v3(p.x, ground(p.x, p.z) - .2, p.z); }); feet.forEach((f, i) => beam(f, f.clone().setY(top + (i > 1 ? 1 : 0)), .07)); beam(feet[2].clone().setY(top + .9), feet[3].clone().setY(top + .9), .05); beam(feet[2].clone().setY(.1), feet[3].clone().setY(top - .1), .04); { const m = feet[0].clone().add(feet[3]).multiplyScalar(.5).setY(top); deck(m, 3.3, .1, 1.5, .5); }
    const px = -53.6, pz = 29.5, py = ground(px, pz); for (let i = 0; i < 7; i++) { const p = v3(px + (i % 3 - 1) * .34, py + .1 + (i / 3 | 0) * .12, pz + (i % 2) * .1); deck(p, .3, .1, 2.6, i * .03); } // new planks, ready to use
    const bx = -53.5, bz = 25.6, by = ground(bx, bz); for (const k of [-.8, .8]) beam(v3(bx, by - .3, bz + k), v3(bx, by + 1.75, bz + k), .06, DARK); box(bx, by + 1.3, bz, .08, .8, 2.1); P.push(paint('wood', new THREE.BoxGeometry(.08, .8, 2.1), 0x775c42, at(bx, by + 1.3, bz))); PLACES.labels.push({ text: 'FIXING THE BOAT', x: bx + .06, y: by + 1.47, z: bz, yaw: Math.PI / 2, w: 1.9 }, { text: `${Math.round(BOAT / FIXED * 100)}% DONE`, x: bx + .06, y: by + 1.15, z: bz, yaw: Math.PI / 2, w: 1.5 }); clear(bx, bz, 2); clear(px, pz, 2); PLACES.boat = { x: sx, z: sz, sign: [bx, by, bz], stand: feet[0].clone().add(feet[3]).multiplyScalar(.5).setY(top) }; }
  // lighthouse. Climb the iron-stained stones up the side.
  const lx = -59, lz = -31, ly = ground(lx, lz); capsule(v3(lx, ly, lz), v3(lx, ly + 11, lz), 1.5, { slick: true, grab: false }); near(lx, lz, 4, .7); clear(lx, lz, 5); for (let i = 0; i < 5; i++) P.push(paint('rock', new THREE.CylinderGeometry(1.67 - i * .07, 1.74 - i * .07, 2.56, 9, 1, true), i % 2 ? 0x8f5f52 : 0xb5b0a4, at(lx, ly + .88 + i * 2.56, lz)));
  for (let i = 0; i < 12; i++) { const a = .3 + i * .33, Y = ly + 1.2 + i * .95, x = lx + Math.cos(a) * 1.55, z = lz + Math.sin(a) * 1.55; ball(x, Y, z, .2); stone(x, Y, z, .21, 0xc99f68, -.6); }
  box(lx, ly + 12.5, lz, 4, .2, 4); for (let i = 0; i < 10; i++) strip(lx - 1.8 + i * .4, ly + 12.5, lz, .37, .2, 4, WOOD); for (const a of [-1.9, 1.9]) for (const b of [-1.9, 1.9]) post(v3(lx + a, ly + 12.5, lz + b), v3(lx + a, ly + 13.5, lz + b), .07); glow(S(2), 0xe0d6a8, at(lx, ly + 13.8, lz, .55, .75, .55)); ball(lx, ly + 13.6, lz, .6); P.push(paint('wood', new THREE.ConeGeometry(1.3, 1, 14), 0x8a4f44, at(lx, ly + 15.3, lz))); for (const a of [-.8, .8]) for (const b of [-.8, .8]) P.push(paint('wood', tube([v3(lx + a, ly + 12.6, lz + b), v3(lx + a, ly + 14.9, lz + b)], [.05, .05], 6, 1), DARK)); banana(lx + 1.5, ly + 13, lz + 1.5);
  person('salt', v3(-54.5, ground(-54.5, -25), -25), .9); cannon('cove', -47, -7, Math.PI * .5, ['village']);
  for (const [x, z, h] of [[-51, 9, 5], [-53, 15, 4.4], [-50, -5, 5.4], [-54, -14, 4.6], [-52, -19, 5.2], [-57, 20, 4.8], [-48, 22, 5.5], [-61, 36, 5], [-56, -40, 4.6], [-46, 14, 4.2]]) palm(x, z, h);
  for (let i = 0; i < 22; i++) { const z = (rnd() - .5) * 84, x = seaAt(z) + 1 - rnd() * 5, r = .25 + rnd() * rnd() * 1.1; if (Math.abs(z - 2) > 4 && Math.hypot(x - sx, z - sz) > 9) rock(x, z, r, 0x8a8078); }
  { const x = -71, z = -18, y = ground(x, z); for (let i = 0; i < 4; i++) { ball(x + i * 1.1 - 1.6, y + 2.6 + (i % 2), z + (i % 3) * .8, 1.5); stone(x + i * 1.1 - 1.6, y + 2.6 + (i % 2), z + (i % 3) * .8, 1.5, 0x8a8078); } banana(x, y + 5.9, z + .6); }
  signpost(-44, 5, [['Cove', Math.PI], ['Lighthouse', Math.PI * .65], ['Lake', 0]]);
}

// ---------- Swamp ----------
function mushroom(x, z, h, r, c, bounce = true) {
  const y = ground(x, z), b = .3 + rnd() * .5, a = rnd() * 6.28, top = v3(x + Math.cos(a) * b, y + h, z + Math.sin(a) * b); limb([v3(x, y - .4, z), v3(x + Math.cos(a) * b * .2, y + h * .5, z + Math.sin(a) * b * .2), top.clone()], [r * .3, r * .2, r * .22], 0xa39a86, 'skin'); near(x, z, r * 1.5, .55); clear(x, z, r + 1.2);
  const R = r * 1.12, cy = top.y - R * .45; ball(top.x, cy, top.z, R, bounce ? { bounce: 9 + r } : {}); const g = new THREE.SphereGeometry(R, 12, 5, 0, 6.28318, 0, 1.22); P.push(paint('fur', g, c, at(top.x, cy, top.z), { each: (q, X, Y, Z) => { if (noise3(X * 2.4 + 7, Y * 2.4, Z * 2.4) > .585) q.set(0xd9cba6); } }), paint('grass', new THREE.ConeGeometry(R * Math.sin(1.22), R * .22, 12, 1, true), 0xa39a86, at(top.x, cy + R * Math.cos(1.22) + R * .11, top.z), { each: q => q.multiplyScalar(.5) })); return v3(top.x, cy + R, top.z);
}
function swamp() {
  const pal = [0x94594a, 0x85766a, 0x9a7a50, 0x6f7468];
  const big = mushroom(66, -3, 5.6, 2.6, pal[0]); banana(big.x, big.y + 2.4, big.z); [[60.5, -5.5, 1.7, 1.3, 1], [58, 10, 2.4, 1.7, 2], [70, 9, 3.4, 2, 3], [63, 15, 1.5, 1.2, 0], [73, -7, 2.2, 1.5, 1], [54, -4, 1.3, 1, 3], [50, 12, 1.9, 1.4, 0], [66, -14, 2.7, 1.8, 2], [76, 4, 1.6, 1.2, 1], [69.5, 1.5, 3.4, 1.5, 2]].forEach(([x, z, h, r, c]) => mushroom(x, z, h, r, pal[c]));
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, r = rnd() * 21, x = 63 + Math.cos(a) * r, z = 4 + Math.sin(a) * r, y = ground(x, z), s = .07 + rnd() * .1, c = pal[rnd() * 4 | 0]; if (y < .05) continue; P.push(paint('skin', tube([v3(x, y - .05, z), v3(x, y + s * 2, z)], [s * .3, s * .25], 6, 1), 0xcbbb9c)); if (i % 3) P.push(paint('skin', new THREE.SphereGeometry(s, 10, 4, 0, 6.283, 0, 1.4), c, at(x, y + s * 1.7, z))); else glow(new THREE.SphereGeometry(s, 10, 4, 0, 6.283, 0, 1.4), 0xa9b39a, at(x, y + s * 1.7, z)); }
  // crooked boardwalk
  const W = [[43, 7], [49, 4], [55, 5], [60, 2], [64, 5], [68, 5.5]]; for (let i = 1; i < W.length; i++) { const a = v3(W[i - 1][0], .5, W[i - 1][1]), b = v3(W[i][0], .5, W[i][1]), L = a.distanceTo(b), t = Math.atan2(-(b.z - a.z), b.x - a.x), m = a.clone().lerp(b, .5); slab(m.x, .4, m.z, L + .5, .18, 1.5, 0, t, 0); const n = Math.round(L / .45); for (let j = 0; j < n; j++) { const p = a.clone().lerp(b, (j + .5) / n); strip(p.x, .44 + (rnd() - .5) * .04, p.z, .4, .1, 1.5 + rnd() * .3, j % 4 ? 0x9a8a72 : DARK, t + (rnd() - .5) * .12, 0, (rnd() - .5) * .05); } post(v3(b.x, ground(b.x, b.z + .8) - .4, b.z + .85), v3(b.x, .95 + rnd() * .3, b.z + .85), .08); if (i % 2) lamp(b.x, 1.35, b.z + .85, .09, 0xd8c48c); clear(m.x, m.z, L / 2); }
  // the charm shop, a hut on stilts
  const hx = 71, hz = 6.5, top = .55; { const h = house({ x: 73.5, z: 14.5, w: 6, d: 5.5, turns: 2, h: 2.7, roof: 0x5c6b42, rise: 2.4, wood: 0x8f8570 }); shopSign(h, 'Charm Shop'); table(h, 0, -.8, 2.6, .6); button(h, 'charm', 0, .98, -.55, 0, .8); person('moss', h.at(0, 0, -1.7), h.yaw, .3); banana(...h.at(2.2, .5, 1.8).toArray()); }
  for (let i = 0; i < 24; i++) { const a = rnd() * 6.28, r = rnd() * 17, x = 63 + Math.cos(a) * r, z = 4 + Math.sin(a) * r, R = .35 + rnd() * .3; if (ground(x, z) > -.25) continue; box(x, .0, z, R * 1.4, .08, R * 1.4, { grab: false }); P.push(paint('skin', new THREE.CircleGeometry(R, 14, .3, 5.9), 0x6f8548, at(x, .045, z, 1, 1, 1, -Math.PI / 2, 0, rnd() * 6))); if (i % 4 === 0) P.push(paint('skin', S(1), 0xd0a0a8, at(x + .1, .1, z, .1, .08, .1))); }
  for (const [x, z] of [[52, -13], [57, 19], [78, -4], [61, -12], [49, 17], [75, -13]]) deadTree(x, z); cannon('swamp', 45, 14, -Math.PI * .6, ['village']); signpost(41, 9.5, [['Swamp', .15], ['Lake', Math.PI - .5]]);
}
function deadTree(x, z) { const y = ground(x, z), h = 3.5 + rnd() * 2, a = rnd() * 6, p = [v3(x, y - .4, z), v3(x + Math.cos(a) * .3, y + h * .5, z + Math.sin(a) * .3), v3(x + Math.cos(a) * 1.2, y + h, z + Math.sin(a) * 1.2)]; limb(p, [.38, .24, .08], 0x6f675c); near(x, z, 1.9); clear(x, z, 2.5); for (let i = 0; i < 4; i++) { const s = p[1].clone().lerp(p[2], i / 5), b = a + 1 + i * 1.9, e = v3(s.x + Math.cos(b) * 1.5, s.y + .7, s.z + Math.sin(b) * 1.5); limb([s, s.clone().lerp(e, .5).add(v3(0, -.1, 0)), e], [.11, .08, .03], 0x6f675c); for (let j = 0; j < 4; j++) { const q = s.clone().lerp(e, .3 + j * .2), l = .5 + rnd() * .8; P.push(paint('grass', new THREE.PlaneGeometry(.1, l, 1, 2).translate(0, -l / 2, 0), 0x8a9468, at(q.x, q.y, q.z, 1, 1, 1, 0, rnd() * 3))); } } }

// ---------- Cave ----------
function crystal(x, y, z, r, h, rx, rz, c, solid = true) {
  const g = new THREE.CylinderGeometry(r * .75, r, h, 6).translate(0, h / 2, 0), t = new THREE.ConeGeometry(r * .75, r * 1.5, 6).translate(0, h + r * .75, 0), m = at(x, y, z, 1, 1, 1, rx, 0, rz), o = { fade: 0, each: (q, X, Y, Z, a, b, d) => q.multiplyScalar(.75 + .3 * (a * .75 + d * .55)) };
  const facet = q => { q = q.toNonIndexed(); q.computeVertexNormals(); return q; };
  P.push(paint('skin', facet(g), c, m, o), paint('skin', facet(t), c, m, o)); if (solid) { const e = v3(0, h + r, 0).applyEuler(new THREE.Euler(rx, 0, rz)).add(v3(x, y, z)); capsule(v3(x, y, z), e, r * .8); }
}
function cave() {
  const R = 0x938f8a; const w = (x, y, z, a, b, c) => wall(x, y, z, a, b, c, R);
  w(-16, 3, -65, 5, 13, 36); w(0, 3, -81, 28, 13, 5); w(0, 3, -49.5, 28, 13, 5); w(16, 3, -54, 5, 13, 11); w(16, 3, -74, 5, 13, 18.5); w(16, 7.2, -62, 5, 4.6, 6.2);
  // the roof, with one rocky hole to climb out of. Pieces overlap so no sky shows between them.
  w(0, 9.6, -57.2, 29, 2.4, 12.8); w(0, 9.6, -74.3, 29, 2.4, 11.8); w(-8.2, 9.55, -66, 13.4, 2.3, 7); w(9.3, 9.55, -66, 11.6, 2.3, 7);
  for (let i = 0; i < 26; i++) { const a = i * .483 + rnd() * .2, up = i % 2, r = 2.75 + rnd() * .35, s = .62 + rnd() * .35, x = 1 + Math.cos(a) * r, z = -66 + Math.sin(a) * r, y = up ? 10.6 : 8.8; ball(x, y, z, s); stone(x, y, z, s, up ? 0x938a84 : 0x7d7480, up ? .7 : .1); }
  for (let i = 0; i < 15; i++) { const a = i * 1.7, x = 1 + Math.cos(a) * 2.2, z = -66 + Math.sin(a) * 2.2, l = .8 + rnd() * 1.8, p = v3(x, 9.4, z); P.push(paint('bark', tube([p, v3(x + .08, 9.4 - l * .5, z), v3(x - .05, 9.4 - l, z + .06)], [.018, .014, .006], 5, 2), 0x5f6b3c)); for (let j = 0; j < 5; j++) P.push(paint('grass', new THREE.CircleGeometry(.07, 5), 0x7f9150, at(x + (rnd() - .5) * .12, 9.3 - l * (j + .5) / 5, z + (rnd() - .5) * .12, 1, 1.5, 1, rnd() * 2, rnd() * 6))); }
  const C = [0x8fa6b0, 0x9a93ac, 0xaf9a9c, 0x94aba0];
  // the pillar: climb its branches up to the daylight
  crystal(1, -3, -66, .7, 12, 0, 0, C[1]); for (let i = 0; i < 10; i++) { const a = i * 1.15, y = 1 + i * .95; crystal(1 + Math.cos(a) * .4, y, -66 + Math.sin(a) * .4, .17, .75, Math.sin(a) * 1.15, -Math.cos(a) * 1.15, C[(i + 1) % 4]); }
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, x = Math.cos(a) * (11 + rnd() * 2), z = -65 + Math.sin(a) * (12 + rnd() * 1.5); if (x > 8 && Math.abs(z + 62) < 4) continue; const s = .12 + rnd() * .3; crystal(x, ground(x, z) - .1, z, s, .5 + rnd() * 1.9, (rnd() - .5) * .9, (rnd() - .5) * .9, C[rnd() * 4 | 0], s > .2); }
  for (let i = 0; i < 40; i++) { const x = (rnd() - .5) * 25, z = -51 - rnd() * 27; if (x > -5 && x < 7 && z < -59 && z > -73) continue; const l = .5 + rnd() * 1.6; P.push(paint('rock', new THREE.ConeGeometry(.12 + l * .13, l, 8), R, at(x, 8.5 - l / 2, z, 1, 1, 1, Math.PI))); if (i % 5 === 0) crystal(x + .4, 8.5, z, .12, .6, Math.PI, 0, C[i % 4], false); }
  for (const [x, z, r] of [[19.5, -57.5, 1], [19.8, -66.5, 1.3], [-9, -60, .9], [9, -73, 1.1], [-6, -75, .8], [20, -49, 1.5], [-20, -50, 1.4], [24, -49, .8]]) rock(x, z, r); PLACES.labels.push({ text: 'Cave', x: 18.72, y: 5.4, z: -62, yaw: Math.PI / 2, w: 3.6, big: true }); strip(18.62, 5.4, -62, .1, .8, 3.9, 0x775c42);
  banana(-11, 1, -76); banana(-3.5, 11.6, -76); banana(11, 1, -52.5); cannon('cave', 25, -56, -.4, ['village']); signpost(21.5, -44, [['Cave', Math.PI / 2], ['Lake', -Math.PI / 2]]);
  zipline(v3(13, 12.7, -60), v3(46, ground(46, -4) + 2.6, -4)); clear(0, -65, 26);
}
export { house, table, button, label, person, banana, cannon, zipline, lantern, barrel, deadTree, palm, crystal, bush, lamp, glow, strip, clear };
// A concrete bunker by the dock. The door looks at the path. Nothing here is random, so the rest of the map stays the same.
function bunker(x, z, w, d) {
  const y = Math.max(...[-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => ground(x + i * w / 2, z + j * d / 2)))) + .04, t = .5, h = 2.6, C = 0x8b8d86, wall = (cx, cy, cz, a, b, c, col = C) => { box(cx, cy, cz, a, b, c); P.push(paint('rock', new THREE.BoxGeometry(a, b, c, Math.ceil(a / 2), 1, Math.ceil(c / 2)), col, at(cx, cy, cz))); }, yellow = 0xc9a23a;
  wall(x, y - .5, z, w, 1, d, 0x77786f); wall(x, y + h + .25, z, w + .6, .5, d + .6, 0x7c7e77); wall(x - w / 2 + t / 2, y + h / 2, z, t, h, d); for (const k of [-1, 1]) { wall(x, y + h / 2, z + k * (d - t) / 2, w, h, t); const s = (d - 1.9) / 2; wall(x + w / 2 - t / 2, y + h / 2, z + k * (.95 + s / 2), t, h, s); } wall(x + w / 2 - t / 2, y + h - .2, z, t, .4, 1.9);
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) P.push(paint('pebble', new THREE.BoxGeometry(.04, .36, .2), i % 2 ? 0x26231d : yellow, at(x + w / 2 + .02, y + .2 + i * .4, z + k * 1.07))); 
  { const L = 3.2, x0 = x + w / 2 - .05, drop = Math.max(.05, y - ground(x0 + L, z) + .05), a = Math.atan2(drop, L), c = [x0 + L / 2, y - drop / 2 - .1, z]; slab(...c, Math.hypot(L, drop), .2, 2.3, 0, 0, -a); P.push(paint('rock', new THREE.BoxGeometry(Math.hypot(L, drop), .2, 2.3, 3), 0x77786f, at(...c, 1, 1, 1, 0, 0, -a))); } // a ramp
  box(x - w / 2 + t + .35, y + .25, z, .6, .5, d - 2, {}); strip(x - w / 2 + t + .35, y + .25, z, .6, .5, d - 2, WOOD); lamp(x, y + h - .2, z, .14, 0xd8664a); for (const [a, b] of [[.9, -1], [.9, 1]]) { const cz = z + b * (d / 2 - t - .35); box(x + a, y + .3, cz, .6, .6, .6); strip(x + a, y + .3, cz, .6, .6, .6, DARK); }
  PLACES.labels.push({ text: 'BUNKER', x: x + w / 2 + .32, y: y + h + .25, z, yaw: Math.PI / 2, w: 2.6, big: true }); PLACES.floors.push([x, z, w / 2 - .1, d / 2 - .1, y + h]); near(x, z, w * .8, .5); clear(x, z, 6); clear(x + w / 2 + 2, z, 2);
  PLACES.bunker = { x, y, z, w, d, h };
}
// A tower to jump off, with two boards over the lake, and two trampolines beside it. Nothing here is random either
function tower(x, z, yaw) {
  const y = ground(x, z), s = Math.sin(yaw), c = Math.cos(yaw), to = (a, h, b) => v3(x + a * c + b * s, y + h, z - a * s + b * c), lo = 3, hi = 6.5;
  const part = (a, h, b, w, t, d, col, o) => { const p = to(a, h, b); slab(p.x, p.y, p.z, w, t, d, 0, yaw, 0, o); P.push(paint('wood', new THREE.BoxGeometry(w, t, d), col, at(p.x, p.y, p.z, 1, 1, 1, 0, yaw, 0))); };
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const top = hi, p = to(a, -.4, b), q = to(a, top, b); capsule(p, q, .11); P.push(paint('wood', tube([p, q], [.13, .1], 6, 1), DARK)); near(p.x, p.z, .5); }
  part(0, lo, .1, 2.3, .14, 2.3, WOOD); part(0, lo, 2.6, .8, .1, 2.9, 0xb0584a); part(0, hi, .1, 2.3, .14, 2.3, WOOD); part(0, hi, 2.9, .8, .1, 3.5, 0xb0584a);
  for (const h of [1.5, 4.8]) for (const a of [-1, 1]) { const p = to(a, h, -1), q = to(a, h + .9, 1); capsule(p, q, .06); P.push(paint('wood', tube([p, q], [.05, .05], 5, 1), DARK)); }
  // the ladder. Above the top floor it is only two handles, so that you can step in between them
  const holds = []; for (const a of [-.55, .55]) { const p = to(a, 0, -1.34), q = to(a, hi + 1.5, -1.34); P.push(paint('wood', tube([p, q], [.05, .045], 5, 1), DARK)); capsule(to(a, hi, -1.34), q, .05); } for (let h = .4; h < hi + .15; h += .42) { const p = to(-.55, h, -1.34), q = to(.55, h, -1.34); capsule(p, q, .05); P.push(paint('wood', tube([p, q], [.045, .045], 5, 1), 0x9a5a48)); holds.push(to(0, h, -1.34)); }
  const tramps = [[3.1, -1.6], [-3.1, -2.2]].map(([a, b]) => { const p = to(a, 0, b), g = ground(p.x, p.z); box(p.x, g + .3, p.z, 1.9, .16, 1.9, { bounce: 9.5, grab: false }); P.push(paint('skin', new THREE.CylinderGeometry(.98, .98, .05, 12), 0x35404a, at(p.x, g + .36, p.z)), paint('pebble', new THREE.TorusGeometry(1, .07, 5, 12).rotateX(Math.PI / 2), 0xb0584a, at(p.x, g + .36, p.z))); for (let i = 0; i < 4; i++) { const k = i * Math.PI / 2 + .785, f = v3(p.x + Math.cos(k), g - .1, p.z + Math.sin(k)); P.push(paint('pebble', tube([f, f.clone().setY(g + .34)], [.04, .04], 5, 1), 0x6f7671)); } near(p.x, p.z, 1.5); clear(p.x, p.z, 2); return p.setY(g + .38); });
  clear(x, z, 4); PLACES.tower = { x, z, y, yaw, hi, lo, holds, tramps, end: to(0, hi, 5.2), tops: [-.55, .55].map(a => to(a, hi + .9, -1.34)), deck: to(0, hi, .2), back: to(0, 0, -2.4) };
}
export function buildRegions() {
  bunker(-13, 20.5, 6.4, 5.4);
  village(); cove(); swamp(); cave(); tower(15.7, 9.1, Math.atan2(-.866, -.5));
  // from the secret pond, back over the lake to the village road
  zipline(v3(8, 10.9, -25), v3(3.4, ground(3.4, 29) + 2.6, 29));
  banana(-7, 9.5, -40); banana(-13.6, 3.2, 1.35); banana(40, ground(40, 36) + .6, 36); banana(-38, ground(-38, 38) + .6, 38); banana(42, ground(42, -38) + .6, -38); banana(0, -1.2, 4);
  for (const [x, z] of [[40, 36], [-38, 38], [42, -38]]) clear(x, z, 5); // no trees on the hilltops, the bananas are there
  for (const [x, z, r] of [[40, 36, .8], [-38, 38, .8], [42, -38, .8]]) for (let i = 0; i < 4; i++) rock(x + Math.cos(i * 1.6) * 2, z + Math.sin(i * 1.6) * 2, r * (.5 + rnd() * .6));
}
