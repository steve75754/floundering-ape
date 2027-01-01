// The far lands: a snowy peak, a volcano, jungle ruins, an island and a graveyard. Most of the secrets are out here.
import * as THREE from 'three';
import { box, slab, capsule, ball, ground, shore, seaAt, LAND, CRATER, SHAPES } from './physics.js';
import { S, at, paint, tube, rnd, noise3, clamp } from './surfaces.js';
import { P, near, plank, solidPlank, post, stone, rock, limb, tree, WOOD, DARK } from './world.js';
import { PLACES, signpost, person, banana, cannon, zipline, lantern, barrel, deadTree, palm, crystal, lamp, glow, strip, clear } from './regions.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);
const secret = (id, x, y, z, r) => PLACES.secrets.push({ id, p: v3(x, y, z), r });
const sign = (text, x, y, z, yaw, w, o = {}) => PLACES.labels.push({ text, x, y, z, yaw, w, ...o });
PLACES.secrets = [];

// a cut stone block you can grab
function block(x, y, z, w, h, d, c = 0x8f948a) {
  box(x, y, z, w, h, d); const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 2), 1, Math.ceil(d / 2)).translate(x, y, z), k = .88 + rnd() * .24;
  P.push(paint('rock', g, c, null, { each: (q, X, Y, Z) => { q.multiplyScalar(k); if (noise3(X * .7, Y * .9, Z * .7) > .56) q.lerp(new THREE.Color(0x56703c), .5); } }));
}
function pine(x, z, h) {
  const y = ground(x, z); capsule(v3(x, y - .3, z), v3(x, y + h, z), .2); P.push(paint('bark', tube([v3(x, y - .3, z), v3(x, y + h * .5, z)], [.22, .13], 6, 1), 0x6f6050)); near(x, z, 1.9, .6);
  for (let i = 0; i < 4; i++) { const f = i / 4, r = (1.5 - f * 1.15) * h / 4.6; P.push(paint('grass', new THREE.ConeGeometry(r, h * .36, 7, 1, true), 0x3f5a46, at(x, y + h * (.3 + f * .68), z, 1, 1, 1, 0, rnd() * 6), { each: (c, X, Y, Z, a, b) => { if (noise3(X * 1.7, Y * 1.7, Z * 1.7) > .47) c.set(0xcfd8dc); } })); }
}
const chest = (x, y, z, ry = 0) => { box(x, y + .25, z, .7, .5, .5); for (const [h, s, c] of [[.18, .36, 0x7a5636], [.44, .18, 0x8f6a40]]) plank(x, y + h, z, .8, s, .5, c, ry); P.push(paint('pebble', new THREE.BoxGeometry(.14, .16, .06), 0xd0a840, at(x + Math.sin(ry) * .27, y + .34, z + Math.cos(ry) * .27, 1, 1, 1, 0, ry))); };

// ---------- Frost Peak ----------
function frost() {
  const ICE = 0xbfd4dc; for (const [x, z, r] of [[-3, -106, 1.4], [0, -109.5, 1.1], [3.2, -106.5, 1.5], [5.8, -109, 1], [-5.5, -109, 1], [1, -103.4, 1.1]]) { box(x, -.02, z, r * 1.7, .22, r * 1.7); P.push(paint('skin', new THREE.CylinderGeometry(r, r * .9, .26, 7), ICE, at(x, -.02, z, 1, 1, 1, 0, rnd() * 6))); }
  // an igloo, built from snow blocks, open at one side
  const ix = -13, iz = -113, iy = ground(ix, iz), face = .5; for (let k = 0; k < 4; k++) { const e = k * .4, R = 2.5 * Math.cos(e), n = Math.max(1, Math.round(R * 6.283 / .95)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * .3, d = Math.abs(Math.atan2(Math.sin(a - face), Math.cos(a - face))); if (k < 3 && d < .46) continue; const x = ix + Math.cos(a) * R, z = iz + Math.sin(a) * R, y = iy + .35 + 2.5 * Math.sin(e); ball(x, y, z, .55); stone(x, y, z, .6, 0xd6dee2); } }
  ball(ix, iy + 2.75, iz, .9); stone(ix, iy + 2.75, iz, .95, 0xd6dee2); near(ix, iz, 3.4); clear(ix, iz, 4); person('pip', v3(ix - .7, ground(ix - .7, iz), iz - .4), 1.1); lamp(ix, iy + 1.9, iz, .12);
  // the peak, with somebody cold on top
  const sx = 20, sz = -120, sy = ground(sx, sz); for (const [h, r] of [[.38, .5], [1.05, .36], [1.55, .25]]) { ball(sx, sy + h, sz, r); P.push(paint('skin', S(2), 0xe2e8ea, at(sx, sy + h, sz, r))); } P.push(paint('skin', new THREE.ConeGeometry(.05, .3, 5), 0xd07a30, at(sx - .33, sy + 1.55, sz, 1, 1, 1, 0, 0, 1.57))); for (const k of [-.09, .09]) P.push(paint('pebble', S(0), 0x1c1a18, at(sx - .23, sy + 1.64, sz + k, .035))); secret('snowman', sx, sy + 1.1, sz, .75);
  for (let i = 0; i < 9; i++) { const a = i * .7 + rnd() * .3, r = 2.6 + rnd() * 5; rock(sx + Math.cos(a) * r, sz + Math.sin(a) * r, .4 + rnd() * .7, 0xaab2b8); }
  for (const [x, z, s, h] of [[11, -102, .3, 1.8], [12, -101.3, .2, 1.1], [-10.5, -105, .25, 1.4], [8, -116, .3, 1.6], [7.2, -117, .2, 1]]) crystal(x, ground(x, z) - .1, z, s, h, (rnd() - .5) * .5, (rnd() - .5) * .5, 0x9fc4d4);
  for (const [x, z, h] of [[-18, -104, 5], [-15, -121, 5.6], [-6, -120, 4.6], [1, -124, 5.2], [9, -122, 4.8], [24, -106, 5.4], [18, -101, 4.6], [-2, -95.5, 4.4], [27, -112, 4.8], [-9, -96, 4.2], [14, -111, 4]]) { pine(x, z, h); clear(x, z, 2); }
  cannon('frost', 11, -94, Math.PI * .1, ['village']); signpost(17, -91, [['Frost Peak', Math.PI * .6], ['Lake', -Math.PI / 2 + .3]]); banana(-3, .75, -106); banana(ix + .6, iy + .9, iz + .9);
}

// ---------- Mount Ember ----------
function ember() {
  const { x: cx, z: cz } = CRATER, hot = (pts, r) => glow(tube(pts.map(([x, z]) => v3(x, ground(x, z) + .02, z)), pts.map((_, i) => r * (1 - i / pts.length * .6)), 5, 2), 0xd8642a);
  for (let i = 0; i < 5; i++) { let a = .5 + i * 1.27 + rnd() * .3, l = []; for (let r = 5.8; r < 16; r += 1.7) { l.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); a += (rnd() - .5) * .28; } hot(l, .24); }
  for (let i = 0; i < 17; i++) { const a = i * .37 + rnd() * .2, r = 5.5 + rnd() * .7, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (i % 6 !== 2) rock(x, z, .35 + rnd() * .45, 0x5c5450); }
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.283, r = 9 + rnd() * 10; rock(cx + Math.cos(a) * r, cz + Math.sin(a) * r, .2 + rnd() * .6, 0x625a56); }
  secret('hottub', cx, CRATER.y, cz, 4);
  // a heap of boulders. One of them is not really there.
  const bx = -27, bz = 110, by = ground(bx, bz), C = 0x6d6560; for (let i = 0; i < 11; i++) { const a = i * .5712, x = bx + Math.cos(a) * 2.7, z = bz + Math.sin(a) * 2.7; if (i !== 8) ball(x, by + .7, z, 1); stone(x, by + .7, z, i === 8 ? 1.08 : 1.05, C); if (i !== 8) { ball(x * .9 + bx * .1, by + 1.9, z * .9 + bz * .1, .95); } stone(x * .9 + bx * .1, by + 1.9, z * .9 + bz * .1, 1, C); }
  ball(bx, by + 3.1, bz, 1.7); stone(bx, by + 3.1, bz, 1.75, C); near(bx, bz, 4.6, .7); clear(bx, bz, 5); chest(bx, by, bz); lamp(bx, by + 1.35, bz - .4, .1, 0xd8a04c); secret('boulder', bx, by + .7, bz, 1.05);
  const rim = v3(cx - 2, ground(cx - 2, cz - 6), cz - 6); banana(cx, CRATER.y + .1, cz); banana(rim.x, rim.y + .8, rim.z); person('cinder', v3(14, ground(14, 101), 101), -2.6);
  cannon('ember', 17, 90, -Math.PI * .55, ['village']); signpost(11, 82, [['Mount Ember', -Math.PI * .6], ['Village', Math.PI * .55]]); lantern(8, 88);
}

// ---------- Old Ruins ----------
function ruins() {
  const x = 88, z = 66, y = ground(x, z), T = 1.1; [8, 6, 4].forEach((h, i) => block(x, y + T * (i + .5) - (i ? 0 : .2), z, h * 2, T + (i ? 0 : .4), h * 2, [0x858a7c, 0x8f948a, 0x9a9c90][i]));
  for (let i = 0; i < 9; i++) { const top = T * 3 * (9 - i) / 10; block(x - 4.3 - i * .62, y + top / 2 - .1, z, .64, top + .2, 2.8, i % 2 ? 0x9a9c90 : 0x8a8f84); }
  { const a = v3(x - 10.2, y - .05, 0), b = v3(x - 3.9, y + T * 3, 0); slab((a.x + b.x) / 2 + .09, (a.y + b.y) / 2 - .16, z, a.distanceTo(b), .36, 2.8, 0, 0, Math.atan2(b.y - a.y, b.x - a.x)); } // a smooth ramp to walk on, hidden in the steps
  const top = y + T * 3; for (const a of [-1, 1]) for (const b of [-1, 1]) { const px = x + a * 2.9, pz = z + b * 2.9; block(px, top + 1.3, pz, .7, 2.6, .7, 0xa3a498); block(px, top + .15, pz, 1, .3, 1); } block(x, top + 2.85, z, 7.4, .5, 7.4, 0x8a8f84); block(x, top + 3.3, z, 4, .4, 4);
  // the stone idol, and four marks to press
  ball(x, top + .7, z, .8); stone(x, top + .7, z, .82, 0xa9a48c); for (const k of [-1, 1]) { stone(x, top + .95, z + k * .78, .26, 0xa9a48c); P.push(paint('wet', S(1), 0x26231d, at(x - .72, top + .85, z + k * .24, .09))); }
  ['sun', 'moon', 'fish', 'hand'].forEach((n, i) => { const a = i & 1 ? 1 : -1, b = i >> 1 ? 1 : -1; PLACES.buttons.push({ id: 'rune:' + n, x: x + a * 2.9 - .37, y: top + .95, z: z + b * 2.9, yaw: -Math.PI / 2, size: .56, flat: true }); });
  // the sealed room behind the temple
  const vx = x + 10.3, Y = y; for (const k of [-1, 1]) block(vx + k * 1.8, Y + 1.2, z, .7, 2.6, 4.3); block(vx, Y + 1.2, z - 1.8, 4.3, 2.6, .7); block(vx, Y + 2.7, z, 4.6, .5, 4.6); for (const k of [-1, 1]) block(vx + k * 1.35, Y + 1.2, z + 1.8, 1.2, 2.6, .7); box(vx, Y + 1.2, z + 1.8, 1.55, 2.6, .5, { slick: true, grab: false }); PLACES.vault = { shape: SHAPES.at(-1), x: vx, y: Y + 1.2, z: z + 1.8 }; chest(vx + .5, Y, z); lamp(vx - .5, Y + 2, z - .6, .1); secret('vault', vx, Y + .7, z, 1.1); clear(vx, z, 4); near(vx, z, 4);
  for (const [a, b, h] of [[74, 54, 3], [78, 52, 1.4], [70, 58, 2.2], [76, 82, 2.6], [82, 84, 1], [61, 70, 2]]) { block(a, ground(a, b) + h / 2 - .1, b, .8, h + .2, .8); clear(a, b, 1.5); near(a, b, 1.2); } block(66.5, .95, 55, 3, .7, .9); block(80, 1.3, 79, .8, .8, 3.2);
  for (let i = 0; i < 12; i++) { const a = i * .5236, X = 68 + Math.cos(a) * 7.3, Z = 77 + Math.sin(a) * 5.9; if (i % 4 !== 1) rock(X, Z, .35 + rnd() * .3, 0x8f948a); }
  near(x, z, 12, .5); clear(x - 2, z, 13); clear(68, 77, 8); banana(x, top + 4.3, z); banana(68, .9, 77.5); box(68, .1, 77, 1.5, .5, 1.5); stone(68, -.1, 77, .9, 0x8f948a); person('pebble', v3(73, ground(73, 62), 62), -1.8);
  zipline(v3(84.6, top + 4.9, 70.4), v3(56, ground(56, 84) + 2.6, 84)); cannon('ruins', 64, 61, -Math.PI * .65, ['village']); signpost(57, 62, [['Old Ruins', 0], ['Village', Math.PI]]); lantern(69, 65);
}

// ---------- Lost Island ----------
function island() {
  const [x, z] = LAND.island; for (const [a, r, h] of [[.4, 7.4, 4.6], [1.5, 6.6, 5], [2.8, 7.8, 4.2], [4.3, 7, 5.2], [5.5, 7.6, 4.4]]) palm(x + Math.cos(a) * r, z + Math.sin(a) * r, h);
  const X = x - 5.4, Z = z + 4.6, Y = ground(X, Z); for (const k of [-1, 1]) P.push(paint('bark', tube([v3(X - .32, Y + .03, Z - k * .3), v3(X + .3, Y + .03, Z + k * .32)], [.035, .03], 5, 1), 0x8a7460)); secret('treasure', X, Y, Z, .6);
  const hx = x - 2, hz = z - 4.5, hy = ground(hx, hz); for (const a of [-1.2, 1.2]) for (const b of [-1, 1]) post(v3(hx + a, hy - .3, hz + b), v3(hx + a, hy + 2.1, hz + b), .08); box(hx, hy + 2.2, hz, 3, .14, 2.6); for (let i = 0; i < 7; i++) plank(hx - 1.28 + i * .43, hy + 2.2 + rnd() * .04, hz, .4, .08, 2.7 + rnd() * .3, 0x94866c); person('coco', v3(hx, hy, hz), .6); barrel(v3(hx + .9, hy, hz - .5)); banana(hx, hy + 2.9, hz);
  PLACES.fires.push([x + 1, ground(x + 1, z + 3) + .05, z + 3]); for (let i = 0; i < 7; i++) rock(x + 1 + Math.cos(i * .9) * .7, z + 3 + Math.sin(i * .9) * .7, .15); cannon('island', x + 3, z - 1, Math.PI * .5, ['village']);
  for (let i = 0; i < 12; i++) { const a = rnd() * 6.283; rock(x + Math.cos(a) * 11.5, z + Math.sin(a) * 11.5, .3 + rnd() * .8, 0x8a8078); }
}

// ---------- Graveyard ----------
const STONES = ['My first rod', 'Lost to a minnow', 'He did rule 7', 'My good hat', 'Bait. 60 bits', 'AFK since 2026', 'The last banana', 'Skipped the signs'];
function graves() {
  const [x, z] = LAND.graves; STONES.forEach((t, i) => { const a = x - 4.5 + (i % 4) * 3, b = z - 1 + (i >> 2) * 4.5, y = ground(a, b), q = (rnd() - .5) * .14; box(a, y + .5, b, 1.3, 1.1, .24); P.push(paint('rock', new THREE.BoxGeometry(1.5, 1.05, .22), 0x8b9092, at(a, y + .5, b, 1, 1, 1, 0, 0, q)), paint('rock', new THREE.CylinderGeometry(.75, .75, .22, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 0x8b9092, at(a, y + 1, b, 1, .5, 1, 0, 0, q))); near(a, b, 1.3); sign(t, a, y + .62, b + .125, 0, 1.42, { seen: 9, thin: true }); });
  // a little stone house with its back to you. The marks on it are the order for the ruins.
  const m = z - 9, y = ground(x, m); block(x, y + 1.1, m, 4, 2.6, 3, 0x7f8486); block(x, y + 2.6, m, 4.6, .4, 3.6, 0x74797c); block(x, y + 3, m, 2.6, .4, 2.6, 0x7f8486); P.push(paint('glow', new THREE.BoxGeometry(1.3, 1.8, .04), 0x14120f, at(x, y + .85, m + 1.51))); sign('Fish Moon Hand Sun', x, y + 1.2, m - 1.52, Math.PI, 2.9, { seen: 7, thin: true }); banana(x, y + 4, m);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 14.5, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, q = ground(X, Z); if (Math.abs(Math.atan2(Math.sin(a - 2.9), Math.cos(a - 2.9))) < .32) continue; post(v3(X, q - .2, Z), v3(X, q + 1 + rnd() * .3, Z), .07); if (i % 5) P.push(paint('wood', tube([v3(X, q + .7, Z), v3(x + Math.cos(a + .2417) * r, ground(x + Math.cos(a + .2417) * r, z + Math.sin(a + .2417) * r) + .7, z + Math.sin(a + .2417) * r)], [.05, .05], 5, 1), 0x6f675c)); }
  for (const [a, b] of [[-9, 6], [9, 7], [-10, -6], [8, -8]]) deadTree(x + a, z + b); PLACES.ghost = v3(x + 7, ground(x + 7, z + 2) + 1, z + 2); secret('ghost', x + 7, ground(x + 7, z + 2) + 1, z + 2, .8); signpost(58, -73, [['Graveyard', .2], ['Cave', Math.PI - .2]]); lantern(64, -80);
}

// ---------- a puddle nobody knows about ----------
function puddle() {
  const [x, z] = LAND.puddle; for (let i = 0; i < 17; i++) { const a = i * .3696, r = 6.2 + rnd() * .6; if (i === 11) continue; rock(x + Math.cos(a) * r, z + Math.sin(a) * r, .95 + rnd() * .5); }
  const X = x + 2.2, Z = z - 3.4, y = ground(X, Z); post(v3(X, y - .2, Z), v3(X, y + 1, Z), .05); plank(X, y + 1, Z + .06, 1.5, .34, .05, WOOD); sign('No big kids', X, y + 1, Z + .095, 0, 1.4, { seen: 12 }); secret('puddle', x, .4, z, 3.2); clear(x, z, 8);
}

export function buildLands(road) {
  frost(); ember(); ruins(); island(); graves(); puddle();
  // more woods, thickest around the ruins
  const all = []; for (let n = 0, k = 0; n < 74 && k < 4000; k++) {
    const jungle = n < 22, a = rnd() * 6.283, r = jungle ? 9 + rnd() * 20 : 84 + rnd() * 40, x = (jungle ? 82 : 0) + Math.cos(a) * r, z = (jungle ? 66 : 0) + Math.sin(a) * r;
    if (ground(x, z) < .6 || Math.hypot(x, z) > 124 || Math.hypot(x, z) < 84 || x < seaAt(z) + 8 || road(x, z) < 2.8 || Math.hypot(x - 63, z - 4) < 24 || (Math.abs(x) < 22 && z < -40 && z > -90) || PLACES.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .8) || ['frost', 'ember', 'graves', 'puddle'].some(l => Math.hypot(x - LAND[l][0], z - LAND[l][1]) < LAND[l][2] + 1) || all.some(s => Math.hypot(s[0] - x, s[1] - z) < (jungle ? 3.6 : 5))) continue;
    all.push([x, z]); n++; tree(x, z);
  }
}
