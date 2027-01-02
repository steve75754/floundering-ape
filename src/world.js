// The map: everything you can see, and the matching solid shapes.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, capsule, ball, ground, shore, inPond, POND, ARENA, CRATER, LAND, seaAt } from './physics.js';
import { buildRegions, PLACES, PATHS } from './regions.js';
import { BOSSHATS } from './extras.js';
import { shovelParts } from './bait.js';
import { buildLands } from './lands.js';
import { S, NIGHT, mergeChunks, HAZE, MAT, time, at, paint, merge, tube, texture, rnd, noise, noise3, fbm, mix, step, clamp, look } from './surfaces.js';
import { T2, MAT2, SKY2, LUM, LAMP, LIT, light } from './retro.js';
look.light = light; Object.assign(MAT, MAT2);
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

export const P = [], AO = [];                   // scenery pieces, and soft dark patches where things touch the ground
export const near = (x, z, r, a = .6) => AO.push([x, z, r, a]);
export const WOOD = 0xc0a88a, DARK = 0x97806a;
// A plank, with the grain along its length.
export function plank(x, y, z, sx, sy, sz, c, ry = 0, rz = 0, rx = 0) {
  const g = new THREE.BoxGeometry(sx, sy, sz), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, L = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2, o = rnd() * 9, q = [0, 0, 0], m = [0, 0, 0], shade = .82 + rnd() * .3;
  for (let i = 0; i < p.count; i++) { q[0] = p.getX(i); q[1] = p.getY(i); q[2] = p.getZ(i); m[0] = Math.abs(n.getX(i)); m[1] = Math.abs(n.getY(i)); m[2] = Math.abs(n.getZ(i)); const d = m.indexOf(Math.max(...m)), r = [0, 1, 2].filter(k => k !== L && k !== d), w = r.length > 1 ? r[0] : r[0]; u.setXY(i, q[w] * .72 + o, d === L ? q[r[1] ?? 0] * .72 : q[L] * .4 + o); }
  P.push(paint('wood', g, c, at(x, y, z, 1, 1, 1, rx, ry, rz), { each: c => c.multiplyScalar(shade) }));
}
export const solidPlank = (x, y, z, sx, sy, sz, c, o) => { box(x, y, z, sx, sy, sz, o); plank(x, y, z, sx, sy, sz, c); };
export function post(a, b, r, c = DARK) { capsule(a, b, r); P.push(paint('wood', tube([a, b], [r * 1.05, r * .95], 6, 1), c), paint('wood', new THREE.CircleGeometry(r * .95, 6).rotateX(-Math.PI / 2), c, at(b.x, b.y, b.z))); near(a.x, a.z, r * 4); }
export function stone(x, y, z, r, c = 0x9c958c) {
  const g = S(r > .9 ? 3 : r > .25 ? 2 : 1), p = g.attributes.position, o = rnd() * 50, t = v3();
  for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); const k = .9 + (noise3(t.x * 1.5 + o, t.y * 1.5, t.z * 1.5) - .5) * .42 + (noise3(t.x * 4 + o, t.y * 4, t.z * 4) - .5) * .12; p.setXYZ(i, t.x * k, t.y * k, t.z * k); } g.computeVertexNormals();
  P.push(paint('rock', g, c, at(x, y, z, r * 1.03, r * 1.03, r * 1.03, 0, rnd() * 6)));
}
export function rock(x, z, r, c) { const y = ground(x, z) + r * .2; ball(x, y, z, r); stone(x, y, z, r, c); near(x, z, r * 1.7, .7); }

export function leaves(x, y, z, r) { // a bunch of big flat cut-outs
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + rnd(), h = (rnd() - .5) * 1.1, s = r * (1.5 + rnd() * .7), k = .8 + rnd() * .35 + h * .2; P.push(paint('r_leaf', new THREE.PlaneGeometry(s, s), 0xffffff, at(x + Math.cos(a) * r * .55, y + h * r * .55, z + Math.sin(a) * r * .55, 1, 1, 1, (rnd() - .5) * 1.7, rnd() * 6.28, rnd() * 6.28), { fade: 0, each: q => q.setScalar(k * .72) })); }
}
export function limb(pts, rad, c, kind = 'bark') { for (let i = 1; i < pts.length; i++) capsule(pts[i - 1], pts[i], Math.max(.08, (rad[i - 1] + rad[i]) / 2)); P.push(paint(kind, tube(pts, rad, rad[0] > .2 ? 8 : 5, rad[0] > .2 ? 2 : 1), c)); }
// Boards nailed up a trunk, one above the other. You can climb them.
function nailed(x, z, r, y0, y1, a) { const d = v3(Math.cos(a), 0, Math.sin(a)), ry = Math.PI / 2 - a; { const p = v3(x, 0, z).addScaledVector(d, r + .05); plank(p.x, (y0 + y1) / 2, p.z, .17, y1 - y0 + .3, .05, 0x8f8672, ry); } for (let y = y0; y < y1; y += .42) { const o = (rnd() - .5) * .07, p = v3(x + d.z * o, y, z - d.x * o).addScaledVector(d, r + .11), e = .3 + rnd() * .05; capsule(v3(p.x - d.z * e, y, p.z + d.x * e), v3(p.x + d.z * e, y, p.z - d.x * e), .05); plank(p.x, y, p.z, e * 2, .1, .06, [0x9a5a48, 0x8c6a50, 0xa06a52][rnd() * 3 | 0], ry, (rnd() - .5) * .16); } }
// A plain metal ladder leaning on something
function ladder(a, b, w = .25) { const s = b.clone().sub(a).setY(0).normalize(), q = v3(-s.z * w, 0, s.x * w), n = Math.round(a.distanceTo(b) / .34); for (const k of [-1, 1]) P.push(paint('pebble', tube([a.clone().addScaledVector(q, k), b.clone().addScaledVector(q, k)], [.028, .028], 4, 1), 0x8f9aa0)); for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n), e = p.clone().add(q), f = p.clone().sub(q); capsule(e, f, .045); P.push(paint('pebble', tube([e, f], [.02, .02], 4, 1), 0x9aa4a8)); } }
export function tree(x, z) { // a straight round trunk, a few bare branches, big flat bunches of leaves
  const y = ground(x, z), h = 7 + rnd() * 3.2, r = .24 + rnd() * .16, c = [0xa39a8e, 0x948878, 0xaaa090][rnd() * 3 | 0], X = (rnd() - .5) * .7, Z = (rnd() - .5) * .7, top = v3(x + X, y + h, z + Z), on = f => v3(x, y - .4, z).lerp(top, f);
  limb([v3(x, y - .4, z), on(.5), top], [r * 1.25, r, r * .6], c); near(x, z, r * 5, .7); const a0 = rnd() * 6.28;
  for (let i = 0; i < 6; i++) { const f = i ? .45 + i * .09 : .32 + rnd() * .1, a = a0 + i * 2.2 + rnd() * .5, l = (i ? 2.6 - i * .22 : 2.4) + rnd() * .6, s = on(f), e = v3(s.x + Math.cos(a) * l, s.y + .5 + rnd() * .7, s.z + Math.sin(a) * l); limb([s, e], [r * .42, .05], c); leaves(e.x, e.y + .2, e.z, 1 + rnd() * .35); if (i) { const m = s.clone().lerp(e, .55); leaves(m.x, m.y + .35, m.z, .8); } }
  leaves(top.x, top.y + .2, top.z, 1.5); return [x, z, r, y];
}

// The monkey: our own character. Rusty fur, a striped curly tail and a straw hat.
export const FUR = 0xa8633f, CREAM = 0xd9b895;
export const HATS = {
  straw: () => [paint('wood', new THREE.CylinderGeometry(.4, .43, .03, 24), 0xc9ab68, at(0, .18, 0, 1, 1, 1, .05)), paint('wood', new THREE.CylinderGeometry(.15, .21, .17, 20), 0xc9ab68, at(0, .27, 0)), paint('skin', new THREE.CylinderGeometry(.213, .22, .05, 20), 0x55807a, at(0, .22, 0))],
  party: () => [paint('skin', new THREE.ConeGeometry(.15, .38, 18), 0xb0584a, at(0, .38, 0), { each: (c, x, y) => { if ((y * 14 | 0) % 2) c.set(0xd9c88a); } }), paint('fur', S(1), 0xd9c88a, at(0, .58, 0, .05))],
  mushroom: () => [paint('fur', new THREE.SphereGeometry(.33, 20, 8, 0, 6.283, 0, 1.4), 0xa8503f, at(0, .12, 0), { each: (c, x, y, z) => { if (noise3(x * 9, y * 9, z * 9) > .58) c.set(0xe0d4b4); } })],
  pirate: () => [paint('skin', S(2), 0x2f2a30, at(0, .21, 0, .22, .17, .21)), paint('skin', S(2), 0x2f2a30, at(0, .2, .13, .36, .15, .05, -.25)), paint('skin', S(2), 0x2f2a30, at(0, .2, -.13, .36, .15, .05, .25)), paint('skin', S(1), 0xe0d8c4, at(0, .23, .185, .05, .055, .02))],
  wizard: () => [paint('skin', new THREE.CylinderGeometry(.38, .4, .025, 22), 0x4a4f86, at(0, .17, 0)), paint('skin', tube([new V(0, .15, 0), new V(0, .4, 0), new V(.05, .6, -.03), new V(.16, .7, -.07)], [.22, .15, .07, .015], 14, 4), 0x4a4f86, null, { each: (c, x, y, z) => { if (noise3(x * 16, y * 16, z * 16) > .6) c.set(0xe0c870); } })],
  fish: () => makeFish({ len: .75, c: 0x6f98a8, raw: true }).map(g => g.applyMatrix4(at(0, .33, 0, 1, 1, 1, 0, .5))),
  crown: () => [paint('wet', new THREE.CylinderGeometry(.2, .18, .1, 20, 1), 0xd8ab3e, at(0, .24, 0), { fade: 0 }), ...[0, 1, 2, 3, 4, 5].map(i => paint('wet', new THREE.ConeGeometry(.045, .14, 6), 0xd8ab3e, at(Math.cos(i * 1.047) * .17, .34, Math.sin(i * 1.047) * .17), { fade: 0 })), paint('wet', S(1), 0xb0384a, at(0, .25, .2, .03), { fade: 0 })],
  bucket: () => [paint('wet', new THREE.CylinderGeometry(.25, .19, .26, 14, 1, true).rotateX(Math.PI), 0x6f8fa0, at(0, .27, 0), { each: (c, x, y) => { if (y > .3 && y < .34) c.set(0xe0b040); } }), paint('wet', new THREE.CylinderGeometry(.19, .19, .02, 14), 0x6f8fa0, at(0, .4, 0)), paint('wet', new THREE.TorusGeometry(.24, .012, 4, 12, Math.PI), 0x3a342c, at(0, .18, 0, 1, 1, 1, 2.3))],
  ...BOSSHATS,
  none: () => [],
};
export const makeHat = kind => merge(HATS[kind]());
// The face: one bent sheet over the front of the head, with a small hand-drawn picture on it (see FACE in retro.js).
function face(lite) {
  const n = lite ? 9 : 13, g = new THREE.PlaneGeometry(.44, .4, n, n), p = g.attributes.position, egg = (x, y, cy, cz, a, b, c) => { const q = 1 - (x / a) ** 2 - ((y - cy) / b) ** 2; return q > 0 ? cz + c * Math.sqrt(q) : -1; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .9, e = Math.hypot((Math.abs(x) - .088) / .05, (y - .955) / .04), z = Math.max(egg(x, y, .9, 0, .262, .242, .232), egg(x, y, .935, .1, .2, .14, .135) + .018 * Math.exp(-(((y - 1.015) / .028) ** 2)) - .016 * Math.exp(-e * e), egg(x, y, .825, .13, .155, .11, .145)); p.setXYZ(i, x, y, z < 0 ? .03 : z + .004); }
  g.computeVertexNormals(); return paint('r_face', g, 0xffffff, null, { fade: 0 });
}
export const SEAT = .1; // no feet: the belly starts this far up, so anybody who stands still is put this much lower
export function makeMonkey({ fur: FUR = 0xa8633f, hat = 'straw', lite = false, arms = true, shovel = false } = {}) {
  const l = [], s = (k, c, x, y, z, a, b = a, d = a) => l.push(paint(k, S(a > .1 && !lite ? 3 : a > .1 ? 2 : lite ? 1 : 2), c, at(x, y, z, a, b, d)));
  s('fur', FUR, 0, .42, 0, .24, .32, .2); s('fur', CREAM, 0, .4, .09, .17, .24, .14); s('fur', FUR, 0, .9, 0, .25, .23, .22);
  l.push(face(lite));
  for (const k of [-1, 1]) {
    if (arms) l.push(paint('fur', tube([v3(k * .19, .62, 0), v3(k * .33, .5, .04), v3(k * .37, .36, .15)], [.1, .092, .08], 9), FUR)); if (arms) s('skin', CREAM, k * .37, .33, .16, .08);
  }
  l.push(tail(v3(0, .2, -.18), 1, FUR), ...HATS[hat]().map(g => g.applyMatrix4(at(0, .9, 0))));
  if (shovel) l.push(...shovelParts(at(.02, .58, -.24, 1, 1, 1, Math.PI / 2, .5)));
  return merge(l);
}
export function tail(o, k, FUR = 0xa8633f) { const p = []; for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 6; p.push(v3(o.x + .2 * t * k, o.y + t * .5 + Math.sin(a) * .1, o.z - (Math.sin(t * 3) * .24 + (1 - Math.cos(a)) * .05) * k)); } const c = new THREE.Color(CREAM); let n = 0; return paint('fur', tube(p, [.05, .045, .03], 7, 3, 0), FUR, null, { each: (q, x, y, z, a, b, d, i) => { if (((i / 8 | 0) / 3 | 0) % 2) q.copy(c).multiplyScalar(.85); } }); }
export function makeFrog() {
  const l = [], g = 0x6f9a48, warts = (c, x, y, z, a, b) => { if (b > .1 && noise3(x * 30, y * 30, z * 30) > .56) c.multiplyScalar(.62); }, s = (c, x, y, z, a, b = a, d = a) => l.push(paint('wet', S(2), c, at(x, y, z, a, b, d), { each: c === g ? warts : null }));
  s(g, 0, .09, 0, .11, .085, .12); s(0xc9cf9c, 0, .07, .035, .085, .06, .095); s(g, 0, .16, .05, .09, .06, .08);
  for (const k of [-1, 1]) { s(g, k * .05, .215, .06, .035); s(0xd9b84a, k * .055, .222, .078, .026); s(0x14180f, k * .058, .224, .098, .014, .008, .01); s(g, k * .1, .045, -.01, .045, .045, .08); s(g, k * .075, .012, .11, .035, .012, .045); l.push(paint('wet', tube([v3(k * .07, .09, .08), v3(k * .095, .05, .1), v3(k * .08, .015, .11)], [.022, .018, .014], 7), g)); }
  l.push(paint('wet', tube([v3(-.06, .15, .108), v3(0, .14, .131), v3(.06, .15, .108)], [.004, .005, .004], 5), 0x3b4f28));
  return merge(l);
}
export function makeFish(f) {
  const L = f.len / 2, l = [], dots = (c, x, y, z, a, b) => { c.multiplyScalar(noise3(x * 9 / L, y * 9 / L, z * 5 / L) > .55 && b > -.2 ? .55 : 1); if (b < -.3) c.lerp(PALE, .7); }, o = { each: dots };
  if (f.sly) {                          // flat, speckled, both eyes on top
    l.push(paint('wet', S(3), 0xa08a62, at(0, 0, 0, L * .62, L * .1, L * .85), o), paint('wet', S(3), 0x846c48, at(0, -.005, 0, L * .78, L * .035, L * .95), o), paint('wet', S(2), 0x846c48, at(0, 0, -L * 1.05, L * .3, L * .03, L * .25), o));
    for (const k of [0, 1]) l.push(paint('wet', S(2), 0xc2ad78, at(L * (.06 + k * .2), L * .11, L * (.58 - k * .08), L * .085)), paint('wet', S(1), 0x14110c, at(L * (.06 + k * .2), L * .17, L * (.6 - k * .08), L * .045)));
    return merge(l);
  }
  l.push(paint('wet', S(3), f.c, at(0, 0, 0, L * .27, L * .42, L * .85), o));
  for (const [y, k] of [[.24, .5], [-.24, -.5]]) l.push(paint('wet', S(2), f.c, at(0, L * y, -L * .98, L * .035, L * .33, L * .15, k), o)); l.push(paint('wet', S(2), f.c, at(0, L * .42, -L * .05, L * .03, L * .2, L * .34, -.25), o));
  for (const k of [-1, 1]) l.push(paint('wet', S(1), f.c, at(k * L * .27, -L * .1, L * .25, L * .03, L * .1, L * .2, .5, k * .5), o), paint('wet', S(1), 0xe8dfc4, at(k * L * .17, L * .1, L * .53, L * .075)), paint('wet', S(1), 0x111111, at(k * L * .215, L * .1, L * .55, L * .05)));
  if (f.drags) l.push(paint('wet', new THREE.SphereGeometry(L * .3, 8, 4, 0, 6.283, 0, 1.5), 0xd83838, at(0, L * .32, L * .42), { fade: 0 }), paint('wet', new THREE.CylinderGeometry(L * .3, L * .3, L * .05, 8), 0xd83838, at(0, L * .34, L * .66), { fade: 0 }), paint('wet', S(1), 0xf2ece0, at(0, -L * .16, L * .76, L * .16, L * .07, L * .1), { fade: 0 })); // a red cap and a cheeky grin
  return f.raw ? l : merge(l);
}
const PALE = new THREE.Color(0xd9cfb4);

export const FROGS = [v3(-.3, .97, 8.95), v3(.3, .97, 8.95)], SHOP = v3(6.5, 0, 22.5), BRANCH = v3(-12.3, 1.11, 0);

const sl = { slick: true, grab: false };
export const wall = (x, y, z, w, h, d, c = 0x9c9890) => { box(x, y, z, w, h, d, sl); const q = 1.5; let g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / q), Math.ceil(h / q), Math.ceil(d / (q + .2))).translate(x, y, z); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), top = z > -45 && Y > 8.4 ? 0 : 1; p.setXYZ(i, X + (noise3(X, Y * 1.6, Z + 9) - .5) * .55, Y, Z + (noise3(X * .9 + 5, Y * 1.5, Z) - .5) * .6 * (top || .3)); } g.computeVertexNormals();
    P.push(paint('rock', g, c, null, { each: (c, X, Y, Z) => { if (Math.abs(X) < 3.4 && Z > -24 && Z < -20) c.multiplyScalar(.6); } })); };

// how dark it is inside the cave, with daylight under the hole in the roof
const dim = (x, y, z) => .46 + .5 * Math.exp(-((x - 1) ** 2 + (z + 66) ** 2) / 22) + .3 * Math.exp(-((x - 17) ** 2 + (z + 62) ** 2) / 20);

export function buildWorld(scene) {
  buildRegions();
  // dock and bench: crooked boards over one flat solid
  box(0, .33, 13.7, 3, .24, 11.4);
  for (let i = 0; i < 27; i++) plank((rnd() - .5) * .14, .395 + (rnd() - .5) * .02, 8.22 + i * .42, 2.95 + rnd() * .3, .1, .38 - rnd() * .03, i % 5 ? WOOD : 0x8f7a62, (rnd() - .5) * .05, (rnd() - .5) * .012);
  for (const x of [-1.1, 1.1]) plank(x, .25, 13.7, .18, .2, 11.2, DARK);
  for (const z of [8.3, 12, 15.7]) for (const k of [-1.45, 1.45]) post(v3(k, ground(k, z) - .3, z), v3(k + (rnd() - .5) * .08, 1.05 + rnd() * .2, z), .11);
  box(0, .88, 8.95, 1.5, .1, .42); plank(0, .885, 8.84, 1.52, .09, .2, WOOD, .01); plank(.02, .88, 9.06, 1.48, .09, .2, 0x95806a, -.012); for (const k of [-.6, .6]) solidPlank(k, .64, 8.95, .1, .4, .36, DARK);

  // the boss fight sign, next to the dock
  { const x = 2.15, z = 20.3, y = ground(x, z); for (const k of [-.5, .5]) post(v3(x + k, y - .3, z - .1), v3(x + k, y + 1.75, z - .1), .06); solidPlank(x, y + 1.15, z - .1, 1.35, .9, .08, DARK); near(x, z, 1.4); PLACES.buttons.push({ id: 'boss:join', x, y: y + 1.15, z: z - .04, yaw: 0, size: 1.15 }); }

  // the big name sign. The planks are solid, so you can climb it.
  const nx = 4.5, nz = 17.6, ny = ground(nx, nz), turn = -.45, side = v3(Math.cos(turn), 0, -Math.sin(turn));
  for (const k of [-1.9, 1.9]) post(v3(nx, ny - .4, nz).addScaledVector(side, k), v3(nx, ny + 3.3 + rnd() * .15, nz).addScaledVector(side, k * 1.02), .15);
  for (let i = 0; i < 4; i++) { const c = v3(nx, ny + 1.55 + i * .46, nz); capsule(c.clone().addScaledVector(side, -2), c.clone().addScaledVector(side, 2), .2); plank(c.x, c.y, c.z, 4.6 - rnd() * .35, .45, .36, i % 2 ? 0x94775a : 0x856a50, turn, (rnd() - .5) * .025); }
  const signs = v3(-3.6, ground(-3.6, 20.5), 20.5); for (const k of [-.9, .9]) post(v3(signs.x + k * .88, signs.y - .3, signs.z - k * .48 - .1), v3(signs.x + k * .88, signs.y + 2.3, signs.z - k * .48 - .1), .07);

  // shop
  const sy = ground(SHOP.x, SHOP.z), sx = SHOP.x, sz = SHOP.z; SHOP.y = sy;
  box(sx, sy + .42, sz, 2.6, .9, .6); for (let i = 0; i < 4; i++) plank(sx, sy + .1 + i * .225, sz, 2.55 + rnd() * .1, .215, .58, i % 2 ? WOOD : 0x927a60, 0, (rnd() - .5) * .01); plank(sx, sy + .92, sz, 2.8, .07, .75, 0x8a7258);
  box(sx, sy + 1.2, sz + 1.8, 2.8, 2.6, .15); for (let i = 0; i < 9; i++) plank(sx - 1.24 + i * .31, sy + 1.25, sz + 1.8, .3, 2.6 + rnd() * .1, .1, DARK, 0, (rnd() - .5) * .015);
  for (const k of [-1.3, 1.3]) post(v3(sx + k, sy - .2, sz - .2), v3(sx + k, sy + 2.75, sz - .2), .08);
  box(sx, sy + 2.9, sz + .8, 3.4, .14, 2.8); for (let i = 0; i < 9; i++) plank(sx - 1.56 + i * .39, sy + 2.9 + rnd() * .03, sz + .8, .38, .09, 2.85 + rnd() * .2, 0x5f7f78, (rnd() - .5) * .02);
  plank(sx, sy + .46, sz + .9, .9, .98, .7, DARK); near(sx, sz + .5, 2.6, .7);
  const keeper = makeMonkey(); keeper.scale.setScalar(1.25); keeper.position.set(sx, sy + .95 - SEAT * 1.25, sz + .85); keeper.rotation.y = Math.PI; scene.add(keeper);

  // cliff with the secret pond on top. Its walls are too slippery to climb without the handholds.
  wall(-6.1, 2.5, -26, 7.8, 13, 6); wall(6.1, 2.5, -26, 7.8, 13, 6); wall(0, 2, -26, 4.4, 12, 6); wall(0, 2.5, -41, 20, 13, 6); wall(-7.5, 2.5, -33.5, 5, 13, 9); wall(7.5, 2.5, -33.5, 5, 13, 9); wall(0, 1.7, -33.5, 10, 11.4, 9);
  for (let i = 0, y = 1.5; y < 8.9; i++, y += .85 + i * .035) { const x = 6.3 + (i % 2 ? .42 : -.42) + Math.sin(i * 2) * .15; ball(x, y, -22.95, .2); stone(x, y, -22.95, .215, 0xc9c2b2, -.6); }
  for (const [x, z, r] of [[-2.5, -23.6, .45], [2.6, -23.8, .5], [-2.6, -28.6, .4], [-7, -36, .8], [7.5, -37, .7], [-7, -25, .6], [5.1, -31, .35], [-5.2, -33, .45]]) { ball(x, 9.1, z, r); stone(x, 9.1, z, r); near(x, z, r * 1.6); }
  for (const [x, z, r] of [[-3, -22.3, .7], [3.1, -22.2, .6], [-2.2, -21.6, .4]]) { const y = -.1; ball(x, y, z, r); stone(x, y, z, r, 0x7d7a76, .3); }

  // the fishing branch over the lake, then trees and rocks
  const by = ground(-17.6, 0), bc = 0x86725f; near(-17.6, 0, 2.6, .75);
  limb([v3(-17.7, by - .4, 0), v3(-17.5, 1.9, .1), v3(-17.2, 3.6, -.1), v3(-16.8, 5.6, .1)], [.72, .5, .45, .28], bc);
  limb([v3(-17.4, 1.35, 0), v3(-14, 1.19, 0), v3(-10.6, 1.03, 0)], [.17, .13, .09], bc); limb([v3(-17.2, 3.4, 0), v3(-15, 3.2, .6), v3(-13.4, 2.8, 1.4)], [.16, .12, .07], bc);
  for (const [x, y, z, r] of [[-16.8, 6.3, .1, 1.9], [-15.6, 5.8, 1, 1.4], [-18, 5.9, -1, 1.5], [-17.6, 5.6, 1.5, 1.3], [-15.8, 6.2, -1.2, 1.3], [-13.3, 3, 1.5, .8], [-10.5, 1.35, 0, .5]]) leaves(x, y, z, r);
  tree(-4.6, -5.2); rock(-2.7, -4, .6);
  PLACES.clear.push([-4.4, 23.4, 3.2]); // keep the rules board in view
  const plain = [], spots = [[17, -43], [0, 22], [6.5, 22], [-17.6, 0], [6, -21], [0, 14], [4.5, 17.6]], road = (x, z) => { let d = 99; for (const l of PATHS) for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], bx = l[i][0] - ax, bz = l[i][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return d; };
  for (let n = 0, k = 0; n < 92 && k < 5000; k++) {
    const a = rnd() * 6.283, r = n < 24 ? 21 + rnd() * 20 : 38 + rnd() * 50, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (r < shore(x, z) + 2.2 || (z < -12 && Math.abs(x) < 17) || ground(x, z) < .6 || x < seaAt(z) + 8 || Math.hypot(x - 63, z - 4) < 20 || road(x, z) < 2.6 || PLACES.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .6) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 4.6)) continue;
    spots.push([x, z]); n++; plain.push(tree(x, z));
  }
  // things knocked together by hand: boards up three trees near the dock, a board seat in one, a ladder on the shop
  plain.sort((a, b) => Math.hypot(a[0], a[1] - 18) - Math.hypot(b[0], b[1] - 18)); plain.slice(0, 3).forEach(([x, z, r, y], i) => { const a = Math.atan2(18 - z, -x); nailed(x, z, r, y + .35, y + 2.9 + i * .5, a); if (!i) for (const k of [-.3, 0, .3]) { const d = v3(-Math.cos(a), 0, -Math.sin(a)); solidPlank(x + d.x * (r + .05) + k * -d.z, y + 3.3, z + d.z * (r + .05) + k * d.x, 1.5, .07, 1.5 * .2 + .1, 0x8f8672); } });
  ladder(v3(sx + 2.5, ground(sx + 2.5, sz + .6), sz + .6), v3(sx + 1.62, sy + 3.25, sz + .6));
  for (let i = 0; i < 230; i++) { const a = rnd() * 6.283, d = Math.sqrt(400 + rnd() * 6200), x = Math.cos(a) * d, z = Math.sin(a) * d; if (ground(x, z) < .5 || x < seaAt(z) + 7 || PLACES.clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2]) || Math.hypot(x, z) < shore(x, z) + 1.5 || (z < -18 && Math.abs(x) < 12) || road(x, z) < 2.2 || Math.hypot(x - 5, z - 21) < 6) continue; const y = ground(x, z), s = .7 + rnd() * .7; for (let k = 0; k < 3; k++) P.push(paint('r_leaf', new THREE.PlaneGeometry(s * 1.5, s), 0xffffff, at(x + (rnd() - .5) * .4, y + s * .32, z + (rnd() - .5) * .4, 1, 1, 1, (rnd() - .5) * .7, k * 1.05 + rnd()), { fade: 0, each: q => q.setScalar(1 + rnd() * .1) })); }
  for (const a of [.3, .9, 2.2, 2.6, 3.7, 4.1, 5.4, 5.9]) { const r = shore(Math.cos(a), Math.sin(a)) + .2, s = .4 + rnd() * rnd() * 1.3; rock(Math.cos(a) * r, Math.sin(a) * r, s); for (let j = 0; j < 2; j++) { const b = a + (rnd() - .5) * .16, q = r + .4 + rnd() * .9; rock(Math.cos(b) * q, Math.sin(b) * q, .16 + rnd() * .22); } }

  // the rules, on a big board by the start
  const ruleTurn = 1.4, rules = v3(-5.9, ground(-5.9, 23.7) + 1.75, 23.7), along = v3(Math.cos(ruleTurn), 0, -Math.sin(ruleTurn));
  for (const k of [-1.3, 1.3]) { const p = rules.clone().addScaledVector(along, k); post(v3(p.x, ground(p.x, p.z) - .3, p.z), v3(p.x, rules.y + 1.3, p.z), .09); }
  for (let i = 0; i < 6; i++) { const y = rules.y - 1 + i * .4; capsule(v3(rules.x, y, rules.z).addScaledVector(along, -1.4), v3(rules.x, y, rules.z).addScaledVector(along, 1.4), .15); plank(rules.x + Math.sin(ruleTurn) * .1, y, rules.z + Math.cos(ruleTurn) * .1, 2.96, .39, .08, 0x94866c, ruleTurn); }

  buildLands(road);

  // ---------- one picture of the whole ground: soft contact shadows, grass or sand, dirt, large blotches ----------
  const W = 280, M = 1280, onCliff = (x, z) => z < -22.8 && z > -44.2 && Math.abs(x) < 10.2, inCave = (x, z) => Math.abs(x) < 18 && z < -47 && z > -83.5;
  const grassy = (x, z) => onCliff(x, z) ? 1 : inCave(x, z) ? 0 : step(.25, 1.1, ground(x, z) + (fbm(x * .5 + 50, z * .5 + 50) - .5) * .9);
  const path = (x, z) => inCave(x, z) ? 1 : Math.max(step(2.1, .9, road(x + Math.sin(z) * .2, z) + (noise(x * 1.5 + 30, z * 1.5 + 30) - .5)), step(6, 3, Math.hypot(x, z - 51) + noise(x, z) * 2)) + step(.62, .75, fbm(x * .22 + 70, z * .22 + 70)) * .7;
  const shade = new Float32Array(M * M).fill(1); for (const [x, z, r, a] of AO) { const X = (x / W + .5) * M, Z = (z / W + .5) * M, R = r / W * M; for (let j = Math.max(0, Z - R | 0); j <= Math.min(M - 1, Z + R + 1); j++) for (let i = Math.max(0, X - R | 0); i <= Math.min(M - 1, X + R + 1); i++) { const d = Math.hypot(i + .5 - X, j + .5 - Z) / R; if (d < 1) shade[j * M + i] *= 1 - a * (1 - d) ** 1.4; } }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = (i / M - .5) * W, z = (j / M - .5) * W; if (inCave(x, z)) shade[j * M + i] *= dim(x, 0, z); }
  const Q = 400, slow = new Float32Array((Q + 1) * (Q + 1) * 3); for (let j = 0, o = 0; j <= Q; j++) for (let i = 0; i <= Q; i++, o += 3) { const x = (i / Q - .5) * W, z = (j / Q - .5) * W; slow[o] = grassy(x, z); slow[o + 1] = clamp(path(x, z)); slow[o + 2] = fbm(x * .35 + 80, z * .35 + 80); }
  const map = texture(M, M, (u, v) => { const x = u * Q, y = v * Q, i = x | 0, j = y | 0, f = x - i, g = y - j, o = (j * (Q + 1) + i) * 3, d = (Q + 1) * 3, s = k => mix(mix(slow[o + k], slow[o + 3 + k], f), mix(slow[o + d + k], slow[o + d + 3 + k], f), g); return [shade[Math.round(v * M) * M + Math.round(u * M)], s(0), s(1), s(2)]; }, false); map.magFilter = THREE.LinearFilter; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  // square pixels, hard edges between kinds of ground, one flat light
  const gm = new THREE.MeshBasicMaterial();
  gm.onBeforeCompile = s => { Object.assign(s.uniforms, { map_: { value: map }, t2: { value: T2.litter }, t3: { value: T2.dirt }, t4: { value: T2.mud }, lum: LUM, lamp: LAMP });
    s.vertexShader = 'varying vec3 wp; varying float sh,vD;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vD=length(mvPosition.xyz);').replace('#include <begin_vertex>', `#include <begin_vertex>\n wp=position; sh=.66+.36*max(0.,dot(normal,vec3(${new V(-.35, .85, .4).normalize().toArray().map(v => v.toFixed(4))})))+.06*normal.y;`);
    s.fragmentShader = 'varying vec3 wp; varying float sh,vD; uniform float lamp; uniform sampler2D map_,t2,t3,t4; uniform vec3 lum;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 c=(floor(wp.xz*25.6)+.5)/25.6, uv=wp.xz/5.; vec4 k=texture2D(map_,c/${W}.+.5); float j=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5)*.3-.15;
      vec3 a=texture2D(t2,uv).rgb*mix(.8,1.2,k.a), b2=texture2D(t3,uv).rgb*1.05, d2=texture2D(t4,uv).rgb; if(c.x<-44.) d2*=vec3(1.3,1.22,1.05);
      vec3 o=k.b*.85+(.5-k.a)*.9+j>.5?b2:a; if(k.g+j*.7<.5||k.b+j*1.5>.9) o=d2;
      float J=j*9.+(k.a-.5)*9.; if(length(c-vec2(6.,-112.))+J<25.) o=mix(vec3(.27,.31,.36),vec3(.46,.5,.55),d2.g*2.4)*(k.b+j*1.5>.9?.8:1.);
      if(length(c-vec2(-6.,106.))+J<20.) o=a.rrr*.55+vec3(.05,.035,.035); if(length(c-vec2(78.,-78.))+J<18.) o=mix(o,o.ggg*.8,.65);
      if(length(c-vec2(-104.,34.))<18.) o=wp.y>1.1+j?a:d2*vec3(1.3,1.22,1.05); if(wp.y<.12) o*=.72; if(wp.y<7.) o*=mix(1.,.55,clamp(-wp.y/2.5,0.,1.));
      diffuseColor.rgb=o*1.45*sh*mix(1.,k.r,.7)*${LIT};`); };
  // Neighbouring pieces of ground have more or fewer corners, so their edges do not quite meet. A hem hanging down from every edge hides the cracks.
  const hem = (g, q) => { const p = g.attributes.position, n = g.attributes.normal, N = p.count, row = q + 1, e = []; for (let i = 0; i < q; i++) e.push([i + 1, i], [q * row + i, q * row + i + 1], [i * row, (i + 1) * row], [(i + 1) * row + q, i * row + q]);
    const P = [...p.array], Q = [...n.array], ix = [...g.index.array], low = new Map(), drop = k => { if (!low.has(k)) { low.set(k, P.length / 3); P.push(p.getX(k), p.getY(k) - .9, p.getZ(k)); Q.push(n.getX(k), n.getY(k), n.getZ(k)); } return low.get(k); };
    for (const [a, b] of e) { const c = drop(a), d = drop(b); ix.push(a, c, b, b, c, d); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.deleteAttribute('uv'); g.setIndex(ix); g.computeBoundingSphere(); };
  // how many squares a far tile needs, so that what you see is never more than a few centimetres from what your hands feel
  const detail = (X, Z) => { for (const q of [10, 16, 22, 27]) { const e = 40 / q; let bad = 0; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const x = X - 20 + i * e, z = Z - 20 + j * e; if (Math.hypot(x, z) > 126) continue; bad = Math.max(bad, Math.abs(ground(x + e / 2, z + e / 2) - (ground(x + e, z) + ground(x, z + e)) / 2)); } if (bad < .2) return q; } return 31; };
  const land = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, gm); scene.add(m); return m; };
  for (let J = 0; J < 7; J++) for (let I = 0; I < 7; I++) { const i = I - 1, j = J - 1; if (Math.hypot(i - 2, j - 2) > 3.7) continue; const far = i < 0 || j < 0 || i > 4 || j > 4, q = i === 2 && j === 2 ? 46 : far ? detail(I * 40 - 120, J * 40 - 120) : Math.abs(i - 2) + Math.abs(j - 2) < 2 || j === 2 || (i === 0 && j === 3) ? 36 : Math.max(24, detail(-80 + i * 40, -80 + j * 40)), under = (x, z) => ground(x, z) - (PLACES.floors.some(f => Math.abs(x - f[0]) < f[2] && Math.abs(z - f[1]) < f[3]) ? .3 : 0), m = land(new THREE.PlaneGeometry(40, 40, q, q).rotateX(-Math.PI / 2).translate(-80 + i * 40, 0, -80 + j * 40), under), n = m.geometry.attributes.normal, p = m.geometry.attributes.position, t = v3(); for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); t.set(ground(x - .8, z) - ground(x + .8, z), 1.6, ground(x, z - .8) - ground(x, z + .8)).normalize(); n.setXYZ(k, t.x, t.y, t.z); } hem(m.geometry, q); }
  for (const [x, z, w, d] of [[0, -41, 20.1, 6.1], [-6.1, -26, 7.8, 6.1], [6.1, -26, 7.8, 6.1], [-7.5, -33.5, 5, 9], [7.5, -33.5, 5, 9]]) land(new THREE.PlaneGeometry(w, d, 12, 10).rotateX(-Math.PI / 2).translate(x, 0, z), (X, Z) => 9.015);

  // far hills: one ring, fading into the haze
  const hill = new THREE.PlaneGeometry(1, 1, 120, 10), hp = hill.attributes.position; for (let j = 0, i = 0; j <= 10; j++) for (let k = 0; k <= 120; k++, i++) { const a = k / 120 * 6.28318, f = j / 10, r = 131 + f * 62, b = k % 120, open = step(-.45, -.75, Math.cos(a)), h = (1 - open) * f * 26 * (.45 + fbm(b * .2, 3 + f, 24, 4) * 1.25) + (noise(b * .5, j * .9, 60) - .5) * 4 * f * (1 - open) - open * (4 + f * 20); hp.setXYZ(i, Math.cos(a) * r, ground(Math.cos(a) * 131, Math.sin(a) * 131) - .3 + h, Math.sin(a) * r); }
  hill.computeVertexNormals(); { const n = hill.attributes.normal; if (n.getY(300) < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const x = hill.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } } hill.deleteAttribute('uv');
  const hills = merge([paint('r_hill', hill, 0x7f8a72, null, { each: (c, x, y) => c.lerp(FARC, clamp(y / 34) * .6) })]); scene.add(hills);

  // darker indoors
  const rooms = PLACES.floors; for (const g of P) { if (g.kind === 'r_lamp') continue; const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = inCave(x, z) && y < 8.7 && x < 17 ? dim(x, y, z) : rooms.some(f => Math.abs(x - f[0]) < f[2] && Math.abs(z - f[1]) < f[3] && y < f[4]) ? .74 : 1; if (k < 1) c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
  const chunks = [], keep = G => { chunks.push(...G.children); scene.add(G); return G; }, outer = g => { const p = g.attributes.position; return Math.hypot(p.getX(0), p.getZ(0)) > 88; }; keep(mergeChunks(P.filter(g => !outer(g)), 40, 104)); keep(mergeChunks(P.filter(outer), 40, 88));

  // ---------- small details: reeds and pebbles ----------
  const D = [];
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, r = shore(Math.cos(a), Math.sin(a)) - .7 + rnd() * .8; if (Math.abs(a - 1.571) < .2 || Math.abs(a - 4.712) < .45 || Math.abs(a - 3.14) < .2) continue; const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1 + rnd() * .6, q = rnd() * 3; for (const k of [0, 1.57]) D.push(paint('r_reed', new THREE.PlaneGeometry(1.1, h).translate(0, h / 2, 0), 0xffffff, at(x, ground(x, z) - .05, z, 1, 1, 1, 0, q + k), { fade: 0, each: c => c.setScalar(.95) })); }
  for (let i = 0; i < 170; i++) { const a = rnd() * 6.283, r = rnd() * 20, x = 63 + Math.cos(a) * r, z = 4 + Math.sin(a) * r, y = ground(x, z); if (y > .2 || y < -.6 || i > 80) continue; const h = .9 + rnd() * .6, q = rnd() * 3; for (const k of [0, 1.57]) D.push(paint('r_reed', new THREE.PlaneGeometry(1, h).translate(0, h / 2, 0), 0xffffff, at(x, y - .05, z, 1, 1, 1, 0, q + k), { fade: 0, each: c => c.setScalar(.95) })); }
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = shore(Math.cos(a), Math.sin(a)) + (rnd() * 1.6 - .6) * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .025 + rnd() * rnd() * .11; if (z < -22.5 || i > 90) continue; D.push(paint('pebble', S(0), [0x9a9188, 0x7f776f, 0xb3a28c][i % 3], at(x, ground(x, z) + s * .2, z, s * 1.3, s * .7, s, 0, rnd() * 6))); }
  for (let i = 0; i < 200; i++) { const z = (rnd() - .5) * 90, x = seaAt(z) + (rnd() - .35) * 7, s = .03 + rnd() * .05; D.push(paint('pebble', S(0), [0xb3aa98, 0x9a8f84, 0xa9a097][i % 3], at(x, ground(x, z) + s * .2, z, s * 1.3, s * .6, s, 0, rnd() * 6))); }
  const details = keep(mergeChunks(D, 40, 45));

  // ---------- sky ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { s: { value: SKY2 }, k: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D s; uniform float k; varying vec3 d; void main(){ vec3 n=normalize(d); gl_FragColor=linearToOutputTexel(vec4(texture2D(s,vec2(atan(n.z,n.x)/6.28318+.5,asin(n.y)/3.14159+.5)).rgb*k,1.)); }' })); sky.renderOrder = -1; scene.add(sky);

  // ---------- water ----------
  const VS = 'attribute float deep; varying float d; varying vec3 w; void main(){ d=deep; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
  const flat = (geo, f, fall) => { // murky, see-through, not shiny: one small picture sliding along
    const q = geo.attributes.position, a = new Float32Array(q.count); for (let i = 0; i < q.count; i++) a[i] = f(q.getX(i), q.getZ(i)); geo.setAttribute('deep', new THREE.BufferAttribute(a, 1));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: time, tx: { value: fall ? T2.falls : T2.water }, haze: { value: HAZE }, lum: LUM }, vertexShader: VS, fragmentShader: `uniform float t; uniform sampler2D tx; uniform vec3 haze,lum; varying float d; varying vec3 w;
      void main(){ if(d<-.05) discard; ${fall ? 'vec3 c=texture2D(tx,vec2(w.x*.3,w.y*.13+t*.5)).rgb; float al=abs(w.x)+c.r*.5>2.35?0.:.93; if(al<.1) discard;' : 'float T=floor(t*12.)/12.; vec3 c=texture2D(tx,w.xz/5.+vec2(T*.02,T*.012)).rgb*1.5; float al=mix(.5,.88,clamp(d/1.6,0.,1.));'}
        c*=lum; c=mix(c,haze,smoothstep(24.,145.,length(w-cameraPosition))); gl_FragColor=linearToOutputTexel(vec4(c,al)); }` })); scene.add(m); return m; };
  flat(new THREE.PlaneGeometry(56, 47, 60, 50).rotateX(-Math.PI / 2).translate(0, 0, .5), (x, z) => -ground(x, z), 0);
  flat(new THREE.PlaneGeometry(36, 150, 26, 80).rotateX(-Math.PI / 2).translate(-71, 0, 0), (x, z) => -ground(x, z)); flat(new THREE.PlaneGeometry(40, 300, 20, 90).rotateX(-Math.PI / 2).translate(-109, 0, 0), (x, z) => -ground(x, z)); flat(new THREE.PlaneGeometry(150, 300).rotateX(-Math.PI / 2).translate(-204, 0, 0), () => 4);
  flat(new THREE.PlaneGeometry(21, 18, 24, 20).rotateX(-Math.PI / 2).translate(1, 0, -107), (x, z) => -ground(x, z)); flat(new THREE.PlaneGeometry(17, 14, 20, 16).rotateX(-Math.PI / 2).translate(68, 0, 77), (x, z) => -ground(x, z)); flat(new THREE.PlaneGeometry(8, 8, 12, 12).rotateX(-Math.PI / 2).translate(-62, 0, 84), (x, z) => -ground(x, z));
  flat(new THREE.PlaneGeometry(11, 11, 16, 16).rotateX(-Math.PI / 2).translate(CRATER.x, CRATER.y, CRATER.z), (x, z) => CRATER.y - ground(x, z));
  flat(new THREE.PlaneGeometry(46, 46, 66, 66).rotateX(-Math.PI / 2).translate(63, 0, 4), (x, z) => -ground(x, z) + .0); flat(new THREE.PlaneGeometry(20, 22, 30, 32).rotateX(-Math.PI / 2).translate(4, 0, -66), (x, z) => -ground(x, z));
  flat(new THREE.PlaneGeometry(10, 9).rotateX(-Math.PI / 2).translate(0, POND.y, -33.5), () => 1.3);
  flat(new THREE.PlaneGeometry(4.4, 6, 4, 12).rotateX(-Math.PI / 2).translate(0, POND.y, -26), () => .8);
  { const g = new THREE.PlaneGeometry(4.5, POND.y + .1, 4, 6).translate(0, POND.y / 2 - .05, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -22.75 + Math.sqrt(Math.max(0, POND.y - p.getY(i))) * .22); flat(g, () => 1, true).renderOrder = 1; }
  const animate = dt => { time.value += dt; };
  // called when the headset can't keep up: each step removes something you'd miss least
  let level = 0, reach = 1; const simpler = () => { if (level > 2) return false; reach = [.8, .62, .48][level++]; return level; };
  const lod = p => { for (const m of chunks) { const b = m.geometry.boundingSphere; m.visible = p.distanceTo(b.center) - b.radius < m.far * reach; } };
  const night = on => { sky.material.uniforms.s.value = on ? NIGHT : SKY2; LUM.value.set(on ? 0x6f7fa8 : 0xffffff); HAZE.set(on ? 0x20263f : 0xaab3b0); return HAZE; };
  // k: 0 as usual, 1 almost black, for the big boss
  const dark = (k, on) => { night(on); LUM.value.lerp(new THREE.Color(0x1c2230), k); HAZE.lerp(new THREE.Color(0x020304), k); sky.material.uniforms.k.value = 1 - k * .96; return HAZE; };
  return { dark, animate, keeper, simpler, lod, night, places: PLACES, sign: { x: nx, y: ny + 2.24, z: nz, turn }, board: signs, rules: { x: rules.x + Math.sin(ruleTurn) * .16, y: rules.y, z: rules.z + Math.cos(ruleTurn) * .16, turn: ruleTurn } };
}
const FARC = new THREE.Color(0x9a9a92);
