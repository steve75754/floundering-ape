// The map: everything you can see, and the matching solid shapes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, capsule, ball, ground, shore, inPond, POND } from './physics.js';
import { S, T, SKY, SUN, HAZE, MAT, time, at, paint, merge, tube, texture, rnd, noise, noise3, fbm, mix, step, clamp } from './surfaces.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

const P = [], AO = [];                   // scenery pieces, and soft dark patches where things touch the ground
const near = (x, z, r, a = .6) => AO.push([x, z, r, a]);
const WOOD = 0xc0a88a, DARK = 0x97806a;
// A worn plank: soft pale edges, grain along its length.
function plank(x, y, z, sx, sy, sz, c, ry = 0, rz = 0, rx = 0) {
  const g = new RoundedBoxGeometry(sx, sy, sz, 1, Math.min(sx, sy, sz) * .16), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, L = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2, o = rnd() * 9, q = [0, 0, 0], m = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { q[0] = p.getX(i); q[1] = p.getY(i); q[2] = p.getZ(i); m[0] = Math.abs(n.getX(i)); m[1] = Math.abs(n.getY(i)); m[2] = Math.abs(n.getZ(i)); const d = m.indexOf(Math.max(...m)), r = [0, 1, 2].filter(k => k !== L && k !== d), w = r.length > 1 ? r[0] : r[0]; u.setXY(i, q[w] * .8 + o, d === L ? q[r[1] ?? 0] * .8 : q[L] * .45 + o); }
  const edge = []; for (let i = 0; i < n.count; i++) edge.push(Math.max(Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))) < .96 ? 1.22 : 1);
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); const gi = mergeVertices(g), E = gi.attributes.edge.array.slice(), shade = .82 + rnd() * .3;
  P.push(paint('wood', gi, c, at(x, y, z, 1, 1, 1, rx, ry, rz), { each: (c, X, Y, Z, a, b, d, i) => c.multiplyScalar(E[i] * shade) }));
}
const solidPlank = (x, y, z, sx, sy, sz, c, o) => { box(x, y, z, sx, sy, sz, o); plank(x, y, z, sx, sy, sz, c); };
function post(a, b, r, c = DARK) { capsule(a, b, r); const m = a.clone().lerp(b, .5); m.x += (rnd() - .5) * r * .4; P.push(paint('wood', tube([a, m, b], [r * 1.08, r, r * .95], 9, 2, .1), c, null, { each: (c, x, y) => y < .25 && c.multiplyScalar(.6) }), paint('wood', S(1), c, at(b.x, b.y, b.z, r * .95, r * .4, r * .95))); near(a.x, a.z, r * 4); }
const moss = (amt = .5) => (c, x, y, z, nx, ny) => { const m = step(.35, .8, ny * amt + noise3(x * 1.3, y * 1.3, z * 1.3)); c.lerp(MOSS, m * .65); };
const MOSS = new THREE.Color(0x66703a);
function stone(x, y, z, r, c = 0x9c958c, amt = .5) {
  const g = S(r > .35 ? 3 : 1), p = g.attributes.position, o = rnd() * 50, t = v3();
  for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); const k = .9 + (noise3(t.x * 1.5 + o, t.y * 1.5, t.z * 1.5) - .5) * .42 + (noise3(t.x * 4 + o, t.y * 4, t.z * 4) - .5) * .12; p.setXYZ(i, t.x * k, t.y * k, t.z * k); } g.computeVertexNormals();
  P.push(paint('rock', g, c, at(x, y, z, r * 1.03, r * 1.03, r * 1.03, 0, rnd() * 6), { each: moss(amt) }));
}
function rock(x, z, r, c) { const y = ground(x, z) + r * .2; ball(x, y, z, r); stone(x, y, z, r, c); near(x, z, r * 1.7, .7); }

const LEAFC = [0x8b9a58, 0x74884e, 0x9c9a52, 0x6d8459, 0xa8884a];
function leaves(x, y, z, r, c, n = 17) {  // a clump of leafy sprays around a dark core
  P.push(paint('pebble', S(1), 0x36401f, at(x, y, z, r * .62, r * .45, r * .62), { blotch: .5 }));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd(), h = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - h * h), d = v3(Math.cos(a) * q, h * .72, Math.sin(a) * q), s = r * (.95 + rnd() * .5), g = new THREE.PlaneGeometry(s, s), k = .8 + h * .25 + rnd() * .2;
    const m = new THREE.Matrix4().compose(v3(x, y, z).addScaledVector(d, r * .68), new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), d.clone().add(v3(rnd() - .5, rnd() - .5, rnd() - .5)).normalize()), v3(1, 1, 1));
    const e = paint('leaf', g, c, m, { k: .035, fade: .1, each: c => c.multiplyScalar(k * 1.25) }), N = e.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, d.x * .7, d.y * .7 + .5, d.z * .7); P.push(e);
  }
}
const barkTint = y0 => (c, x, y, z) => { c.multiplyScalar(mix(.55, 1, clamp((y - y0) / 1.1))); c.lerp(MOSS, step(.5, .75, noise3(x * 1.2, y * .8, z * 1.2)) * clamp(1 - (y - y0) / 3) * .55); };
function limb(pts, rad, c, y0) { for (let i = 1; i < pts.length; i++) capsule(pts[i - 1], pts[i], Math.max(.08, (rad[i - 1] + rad[i]) / 2)); P.push(paint('bark', tube(pts, rad, rad[0] > .2 ? 11 : 7, 3, .22), c, null, { each: barkTint(y0) })); }
function tree(x, z, h, r, kind = 0) {
  const y = ground(x, z), c = [0x8d7a68, 0x7c6a5a, 0x998b7c][rnd() * 3 | 0], lc = LEAFC[rnd() * 5 | 0], ba = rnd() * 6.28, b = .25 + rnd() * .7, X = Math.cos(ba) * b, Z = Math.sin(ba) * b;
  const p = [v3(x, y - .4, z), v3(x + X * .1, y + h * .3, z + Z * .1), v3(x + X * .9, y + h * .66, z + Z * .5), v3(x + X * .6 + (rnd() - .5), y + h, z + Z)];
  limb(p, [r * 1.45, r, r * .75, r * .4], c, y); near(x, z, r * 5.5, .75);
  for (let i = 0; i < 4; i++) { const a = ba + i * 1.57, q = v3(x + Math.cos(a) * r * 1.1, y + .1, z + Math.sin(a) * r * 1.1), e = v3(x + Math.cos(a) * r * 2.6, ground(x + Math.cos(a) * r * 2.6, z + Math.sin(a) * r * 2.6) - .05, z + Math.sin(a) * r * 2.6); P.push(paint('bark', tube([q, q.clone().lerp(e, .5).add(v3(0, .02, 0)), e], [r * .45, r * .3, r * .1], 6, 2), c, null, { each: barkTint(y) })); }
  const n = 4; for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(), f = .35 + .5 * (i + rnd() * .5) / n, s = f < .66 ? p[1].clone().lerp(p[2], (f - .3) / .36) : p[2].clone().lerp(p[3], (f - .66) / .34), l = 1.2 + rnd() * 1.2, e = v3(s.x + Math.cos(a) * l, s.y + .4 + rnd() * .5, s.z + Math.sin(a) * l), m = s.clone().lerp(e, .5); m.y -= .08;
    limb([s, m, e], [.13, .1, .06], c, y - 3); leaves(e.x, e.y + .3, e.z, .85 + rnd() * .35, lc, 13); }
  leaves(p[3].x, p[3].y + .6, p[3].z, 1.6, lc, 20); leaves(p[3].x + 1, p[3].y, p[3].z + .6, 1.1, lc, 13); leaves(p[3].x - .9, p[3].y + .1, p[3].z - .6, 1.15, lc, 13);
}

// The monkey: our own character. Rusty fur, big round ears, a striped curly tail and a straw hat.
export const FUR = 0xa8633f, CREAM = 0xd9b895;
export function makeMonkey() {
  const l = [], s = (k, c, x, y, z, a, b = a, d = a) => l.push(paint(k, S(a > .1 ? 3 : 2), c, at(x, y, z, a, b, d)));
  s('fur', FUR, 0, .42, 0, .24, .32, .2); s('fur', CREAM, 0, .4, .09, .17, .24, .14); s('fur', FUR, 0, .9, 0, .25, .23, .22);
  s('skin', CREAM, -.08, .93, .13, .11, .12, .11); s('skin', CREAM, .08, .93, .13, .11, .12, .11); s('skin', CREAM, 0, .83, .15, .13, .085, .11);
  for (const k of [-1, 1]) {
    s('fur', FUR, k * .28, .93, 0, .12, .13, .05); s('skin', 0xc98f7c, k * .28, .93, .04, .08, .09, .03);
    s('wet', 0xf2ece0, k * .085, .95, .22, .045, .055, .03); s('wet', 0x2a1a1e, k * .08, .95, .245, .025, .032, .015); s('fur', FUR, k * .15, .1, .1, .1, .09, .15);
    l.push(paint('fur', tube([v3(k * .19, .62, 0), v3(k * .33, .5, .04), v3(k * .37, .36, .15)], [.07, .06, .055], 9), FUR)); s('skin', CREAM, k * .37, .33, .16, .065);
  }
  s('wet', 0x4b2a2c, 0, .865, .262, .03, .02, .02); l.push(paint('skin', tube([v3(-.07, .815, .245), v3(0, .795, .262), v3(.07, .815, .245)], [.006, .008, .006], 5), 0x5b3430));
  l.push(tail(v3(0, .2, -.18), 1));
  l.push(paint('wood', new THREE.CylinderGeometry(.4, .43, .03, 24), 0xc9ab68, at(0, 1.08, 0, 1, 1, 1, .05)), paint('wood', new THREE.CylinderGeometry(.15, .21, .17, 20), 0xc9ab68, at(0, 1.17, 0)), paint('skin', new THREE.CylinderGeometry(.213, .22, .05, 20), 0x55807a, at(0, 1.12, 0)));
  return merge(l);
}
export function tail(o, k) { const p = []; for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 6; p.push(v3(o.x + .2 * t * k, o.y + t * .5 + Math.sin(a) * .1, o.z - (Math.sin(t * 3) * .24 + (1 - Math.cos(a)) * .05) * k)); } const c = new THREE.Color(CREAM); let n = 0; return paint('fur', tube(p, [.05, .045, .03], 7, 3, 0), FUR, null, { each: (q, x, y, z, a, b, d, i) => { if (((i / 8 | 0) / 3 | 0) % 2) q.copy(c).multiplyScalar(.85); } }); }
export function makeFrog() {
  const l = [], g = 0x6f9a48, warts = (c, x, y, z, a, b) => { if (b > .1 && noise3(x * 30, y * 30, z * 30) > .56) c.multiplyScalar(.62); }, s = (c, x, y, z, a, b = a, d = a) => l.push(paint('wet', S(2), c, at(x, y, z, a, b, d), { freq: 14, blotch: .4, each: c === g ? warts : null }));
  s(g, 0, .09, 0, .11, .085, .12); s(0xc9cf9c, 0, .07, .035, .085, .06, .095); s(g, 0, .16, .05, .09, .06, .08);
  for (const k of [-1, 1]) { s(g, k * .05, .215, .06, .035); s(0xd9b84a, k * .055, .222, .078, .026); s(0x14180f, k * .058, .224, .098, .014, .008, .01); s(g, k * .1, .045, -.01, .045, .045, .08); s(g, k * .075, .012, .11, .035, .012, .045); l.push(paint('wet', tube([v3(k * .07, .09, .08), v3(k * .095, .05, .1), v3(k * .08, .015, .11)], [.022, .018, .014], 7), g)); }
  l.push(paint('wet', tube([v3(-.06, .15, .108), v3(0, .14, .131), v3(.06, .15, .108)], [.004, .005, .004], 5), 0x3b4f28));
  return merge(l);
}
export function makeFish(f) {
  const L = f.len / 2, l = [], dots = (c, x, y, z, a, b) => { c.multiplyScalar(noise3(x * 9 / L, y * 9 / L, z * 5 / L) > .55 && b > -.2 ? .55 : 1); if (b < -.3) c.lerp(PALE, .7); }, o = { freq: 5 / L, each: dots };
  if (f.sly) {                          // flat, speckled, both eyes on top
    l.push(paint('wet', S(3), 0xa08a62, at(0, 0, 0, L * .62, L * .1, L * .85), o), paint('wet', S(3), 0x846c48, at(0, -.005, 0, L * .78, L * .035, L * .95), o), paint('wet', S(2), 0x846c48, at(0, 0, -L * 1.05, L * .3, L * .03, L * .25), o));
    for (const k of [0, 1]) l.push(paint('wet', S(2), 0xc2ad78, at(L * (.06 + k * .2), L * .11, L * (.58 - k * .08), L * .085)), paint('wet', S(1), 0x14110c, at(L * (.06 + k * .2), L * .17, L * (.6 - k * .08), L * .045)));
    return merge(l);
  }
  l.push(paint('wet', S(3), f.c, at(0, 0, 0, L * .27, L * .42, L * .85), o));
  for (const [y, k] of [[.24, .5], [-.24, -.5]]) l.push(paint('wet', S(2), f.c, at(0, L * y, -L * .98, L * .035, L * .33, L * .15, k), o)); l.push(paint('wet', S(2), f.c, at(0, L * .42, -L * .05, L * .03, L * .2, L * .34, -.25), o));
  for (const k of [-1, 1]) l.push(paint('wet', S(1), f.c, at(k * L * .27, -L * .1, L * .25, L * .03, L * .1, L * .2, .5, k * .5), o), paint('wet', S(1), 0xe8dfc4, at(k * L * .17, L * .1, L * .53, L * .075)), paint('wet', S(1), 0x111111, at(k * L * .215, L * .1, L * .55, L * .05)));
  return merge(l);
}
const PALE = new THREE.Color(0xd9cfb4);

export const FROGS = [v3(-.3, .97, 8.95), v3(.3, .97, 8.95)], SHOP = v3(6.5, 0, 22.5), BRANCH = v3(-12.3, 1.11, 0);

export function buildWorld(scene) {
  // dock and bench: crooked boards over one flat solid
  box(0, .33, 13.7, 3, .24, 11.4);
  for (let i = 0; i < 27; i++) plank((rnd() - .5) * .14, .395 + (rnd() - .5) * .02, 8.22 + i * .42, 2.95 + rnd() * .3, .1, .38 - rnd() * .03, i % 5 ? WOOD : 0x8f7a62, (rnd() - .5) * .05, (rnd() - .5) * .012);
  for (const x of [-1.1, 1.1]) plank(x, .25, 13.7, .18, .2, 11.2, DARK);
  for (const z of [8.3, 12, 15.7]) for (const k of [-1.45, 1.45]) post(v3(k, ground(k, z) - .3, z), v3(k + (rnd() - .5) * .08, 1.05 + rnd() * .2, z), .11);
  box(0, .88, 8.95, 1.5, .1, .42); plank(0, .885, 8.84, 1.52, .09, .2, WOOD, .01); plank(.02, .88, 9.06, 1.48, .09, .2, 0x95806a, -.012); for (const k of [-.6, .6]) solidPlank(k, .64, 8.95, .1, .4, .36, DARK);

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
  const keeper = makeMonkey(); keeper.scale.setScalar(1.25); keeper.position.set(sx, sy + .95, sz + .85); keeper.rotation.y = Math.PI; scene.add(keeper);

  // cliff with the secret pond on top. Its walls are too slippery to climb without the handholds.
  const sl = { slick: true, grab: false };
  const wall = (x, y, z, w, h, d, c = 0x9a8d82) => { box(x, y, z, w, h, d, sl); let g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / .7), Math.ceil(h / .7), Math.ceil(d / .9)).translate(x, y, z); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), top = Y > 8.4 ? 0 : 1; p.setXYZ(i, X + (noise3(X, Y * 1.6, Z + 9) - .5) * .3, Y, Z + (noise3(X * .9 + 5, Y * 1.5, Z) - .5) * .34 * (top || .3)); } g.computeVertexNormals();
    P.push(paint('rock', g, c, null, { blotch: .6, freq: .8, each: (c, X, Y, Z, a, b) => { c.multiplyScalar(.86 + noise(Y * 2.2 + X * .15, X * .1 + 3) * .3); if (Math.abs(X) < 3.4 && Z > -24) c.multiplyScalar(.62); c.lerp(MOSS, step(.52, .72, noise3(X * .7, Y * .7, Z)) * .5 + (Y > 8.3 ? .35 : 0)); } })); };
  wall(-6.1, 2.5, -26, 7.8, 13, 6); wall(6.1, 2.5, -26, 7.8, 13, 6); wall(0, 2, -26, 4.4, 12, 6, 0x7f7a74); wall(0, 2.5, -41, 20, 13, 6); wall(-7.5, 2.5, -33.5, 5, 13, 9); wall(7.5, 2.5, -33.5, 5, 13, 9); wall(0, 1.7, -33.5, 10, 11.4, 9, 0x8c8470);
  for (let i = 0, y = 1.5; y < 8.9; i++, y += .85 + i * .035) { const x = 6.3 + (i % 2 ? .42 : -.42) + Math.sin(i * 2) * .15; ball(x, y, -22.95, .2); stone(x, y, -22.95, .215, 0xc99f68, -.6); }
  for (const [x, z, r] of [[-2.5, -23.6, .45], [2.6, -23.8, .5], [-2.6, -28.6, .4], [-7, -36, .8], [7.5, -37, .7], [-7, -25, .6], [5.1, -31, .35], [-5.2, -33, .45]]) { ball(x, 9.1, z, r); stone(x, 9.1, z, r); near(x, z, r * 1.6); }
  for (const [x, z, r] of [[-3, -22.3, .7], [3.1, -22.2, .6], [-2.2, -21.6, .4]]) { const y = -.1; ball(x, y, z, r); stone(x, y, z, r, 0x7d7a76, .3); }

  // the fishing branch over the lake, then trees and rocks
  const by = ground(-17.6, 0), bc = 0x86725f; near(-17.6, 0, 2.6, .75);
  limb([v3(-17.7, by - .4, 0), v3(-17.5, 1.9, .1), v3(-17.2, 3.6, -.1), v3(-16.8, 5.6, .1)], [.72, .5, .45, .28], bc, by);
  limb([v3(-17.4, 1.35, 0), v3(-14, 1.19, 0), v3(-10.6, 1.03, 0)], [.17, .13, .09], bc, by - 3); limb([v3(-17.2, 3.4, 0), v3(-15, 3.2, .6), v3(-13.4, 2.8, 1.4)], [.16, .12, .07], bc, by - 3);
  for (const [x, y, z, r] of [[-16.8, 6.3, .1, 1.9], [-15.6, 5.8, 1, 1.4], [-18, 5.9, -1, 1.5], [-17.6, 5.6, 1.5, 1.3], [-15.8, 6.2, -1.2, 1.3], [-13.3, 3, 1.5, .8], [-10.5, 1.35, 0, .5]]) leaves(x, y, z, r, LEAFC[1], r > 1 ? 17 : 10);
  tree(-4.6, -5.2, 4.5, .3); rock(-2.7, -4, .6);
  const spots = [[0, 22], [6.5, 22], [-17.6, 0], [6, -21], [0, 14], [4.5, 17.6]];
  for (let n = 0, k = 0; n < 30 && k < 900; k++) {
    const a = rnd() * 6.283, r = 21 + rnd() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (r < shore(x, z) + 2.2 || (z < -12 && Math.abs(x) < 17) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 4.6)) continue;
    spots.push([x, z]); n++; tree(x, z, 3.8 + rnd() * 3.6, .22 + rnd() * .2);
  }
  for (const a of [.3, .9, 2.2, 2.6, 3.7, 4.1, 5.4, 5.9]) { const r = shore(Math.cos(a), Math.sin(a)) + .2, s = .4 + rnd() * rnd() * 1.3; rock(Math.cos(a) * r, Math.sin(a) * r, s); for (let j = 0; j < 2; j++) { const b = a + (rnd() - .5) * .16, q = r + .4 + rnd() * .9; rock(Math.cos(b) * q, Math.sin(b) * q, .16 + rnd() * .22); } }

  // ---------- one picture of the whole ground: soft contact shadows, grass or sand, dirt, large blotches ----------
  const W = 92, M = 512, onCliff = (x, z) => z < -22.8 && Math.abs(x) < 10.2;
  const grassy = (x, z) => onCliff(x, z) ? 1 : step(.25, 1.1, ground(x, z) + (fbm(x * .5 + 50, z * .5 + 50) - .5) * .9);
  const path = (x, z) => step(1.7, .5, Math.abs(x - Math.sin(z) * .2) + (noise(x * 1.5 + 30, z * 1.5 + 30) - .5)) * step(17, 19, z) * step(27, 24, z) + step(.62, .75, fbm(x * .22 + 70, z * .22 + 70)) * .7;
  const shade = new Float32Array(M * M).fill(1); for (const [x, z, r, a] of AO) { const X = (x / W + .5) * M, Z = (z / W + .5) * M, R = r / W * M; for (let j = Math.max(0, Z - R | 0); j <= Math.min(M - 1, Z + R + 1); j++) for (let i = Math.max(0, X - R | 0); i <= Math.min(M - 1, X + R + 1); i++) { const d = Math.hypot(i + .5 - X, j + .5 - Z) / R; if (d < 1) shade[j * M + i] *= 1 - a * (1 - d) ** 1.4; } }
  const map = texture(M, M, (u, v) => { const x = (u - .5) * W, z = (v - .5) * W; return [shade[Math.round(v * M) * M + Math.round(u * M)], grassy(x, z), clamp(path(x, z)), fbm(x * .35 + 80, z * .35 + 80)]; }, false); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const gm = new THREE.MeshLambertMaterial({ color: 0xffffff });
  gm.onBeforeCompile = s => { Object.assign(s.uniforms, { map_: { value: map }, tg: { value: T.grass }, ts: { value: T.sand } });
    s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wp=position;');
    s.fragmentShader = 'varying vec3 wp; uniform sampler2D map_,tg,ts;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec4 m=texture2D(map_,wp.xz/${W}.+.5); vec3 g=texture2D(tg,wp.xz*.3).rgb, sa=texture2D(ts,wp.xz*.37).rgb;
      float e=(sa.g-.45)*1.1; float gr=smoothstep(.35,.65,m.g+e*.5-.1), di=smoothstep(.3,.7,m.b+e*.4);
      g*=mix(vec3(.7,.78,.68),vec3(1.3,1.18,1.),m.a); vec3 dirt=sa*vec3(.62,.47,.36); g=mix(g,dirt,di*.85); sa*=mix(.8,1.12,m.a);
      float wetS=smoothstep(.22,.02,wp.y)*step(wp.y,7.); sa*=mix(vec3(1.),vec3(.62,.58,.55),wetS); if(wp.y<7.) sa*=mix(vec3(1.),vec3(.5,.62,.6),smoothstep(-.3,-3.,wp.y));
      diffuseColor.rgb=mix(sa,g,gr)*m.r;`); };
  const land = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, gm); m.receiveShadow = true; scene.add(m); return m; };
  land(new THREE.PlaneGeometry(W, W, 130, 130).rotateX(-Math.PI / 2), ground);
  for (const [x, z, w, d] of [[0, -41, 20.1, 6.1], [-6.1, -26, 7.8, 6.1], [6.1, -26, 7.8, 6.1], [-7.5, -33.5, 5, 9], [7.5, -33.5, 5, 9]]) land(new THREE.PlaneGeometry(w, d, 12, 10).rotateX(-Math.PI / 2).translate(x, 0, z), (X, Z) => 9.015);

  // far hills: one ring, fading into the haze
  const hill = new THREE.PlaneGeometry(1, 1, 120, 10), hp = hill.attributes.position; for (let j = 0, i = 0; j <= 10; j++) for (let k = 0; k <= 120; k++, i++) { const a = k / 120 * 6.28318, f = j / 10, r = 44.5 + f * 42, b = k % 120, h = f * 16 * (.45 + fbm(b * .2, 3 + f, 24, 4) * 1.25) + (noise(b * .5, j * .9, 60) - .5) * 4 * f; hp.setXYZ(i, Math.cos(a) * r, ground(Math.cos(a) * 44.5, Math.sin(a) * 44.5) - .3 + h, Math.sin(a) * r); }
  hill.computeVertexNormals(); { const n = hill.attributes.normal; if (n.getY(300) < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const x = hill.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } } hill.deleteAttribute('uv');
  const hills = merge([paint('pebble', hill, 0x5f6b45, null, { blotch: .9, freq: .35, each: (c, x, y) => c.lerp(FARC, clamp(y / 24) * .5) })]); hills.children[0].material = MAT.hill; scene.add(hills);

  const scenery = merge(P); scenery.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(scenery);

  // ---------- small details: grass blades, reeds, pebbles, fallen leaves ----------
  const blades = (list, spread) => { const pos = [], nor = [], col = [], K = [], c = new THREE.Color(); for (const [x, y, z, h, n, hex] of list) for (let b = 0; b < n; b++) { const a = rnd() * 6.283, r = rnd() * spread, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, w = .012 + h * .03, q = rnd() * 6.283, H = h * (.6 + rnd() * .6), lx = (rnd() - .5) * H * .8, lz = (rnd() - .5) * H * .8; pos.push(X - Math.cos(q) * w, y - .03, Z - Math.sin(q) * w, X + Math.cos(q) * w, y - .03, Z + Math.sin(q) * w, X + lx, y + H, Z + lz); for (let j = 0; j < 3; j++) { nor.push(0, 1, 0); c.set(hex).multiplyScalar((j < 2 ? .42 : 1.1) * (.8 + rnd() * .35)); col.push(c.r, c.g, c.b); K.push(j < 2 ? 0 : H * .13); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); const m = new THREE.Mesh(g, MAT.grass); m.receiveShadow = true; scene.add(m); return m; };
  const tufts = [[], []], reeds = [], D = [];
  for (let i = 0; i < 9000; i++) { const a = rnd() * 6.283, r = 15 + Math.pow(rnd(), 1.3) * 25, x = Math.cos(a) * r, z = Math.sin(a) * r; if (onCliff(x, z) || grassy(x, z) < .55 || path(x, z) > .35 || Math.abs(x - SHOP.x) < 1.5 && Math.abs(z - SHOP.z - .7) < 1.5) continue; tufts[i % 2].push([x, ground(x, z), z, .13 + rnd() * .2, 5, [0x8c9455, 0x76854a, 0xa59c5c][i % 3]]); }
  for (let i = 0; i < 500; i++) { const x = (rnd() - .5) * 19, z = -23.3 - rnd() * 20; if (!inPond(x, z) && Math.abs(x) < 9.6) tufts[i % 2].push([x, 9.01, z, .13 + rnd() * .2, 5, 0x84904f]); }
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, r0 = shore(Math.cos(a), Math.sin(a)); if (Math.abs(a - 1.571) < .2 || Math.abs(a - 4.712) < .45 || Math.abs(a - 3.14) < .2) continue; for (let j = 0; j < 5; j++) { const b = a + (rnd() - .5) * .09, r = r0 - .9 + rnd() * 1.1, x = Math.cos(b) * r, z = Math.sin(b) * r, y = ground(x, z); reeds.push([x, y, z, 1.1 + rnd() * .6, 5, 0x8d9159]); if (j < 2) { const h = 1.1 + rnd() * .4, e = v3(x + .08, y + h, z); D.push(paint('grass', tube([v3(x, y, z), e], [.009, .007], 4, 1), 0x7d7f4c), paint('pebble', S(1), 0x5b3d28, at(e.x, e.y, e.z, .028, .1, .028))); } } }
  const grassNear = blades(tufts[0], .16), grassExtra = blades(tufts[1], .16); blades(reeds, .22);
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = shore(Math.cos(a), Math.sin(a)) + (rnd() * 1.6 - .6) * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .025 + rnd() * rnd() * .11; if (z < -22.5) continue; D.push(paint('pebble', S(1), [0x9a9188, 0x7f776f, 0xb3a28c][i % 3], at(x, ground(x, z) + s * .2, z, s * 1.3, s * .7, s, 0, rnd() * 6))); }
  for (let i = 0; i < 520; i++) { const t = spots[6 + (rnd() * (spots.length - 6) | 0)], a = rnd() * 6.283, r = .5 + rnd() * 2.6, x = t[0] + Math.cos(a) * r, z = t[1] + Math.sin(a) * r, g = new THREE.BufferGeometry(), s = .05 + rnd() * .04; g.setAttribute('position', new THREE.Float32BufferAttribute([-s, 0, 0, 0, .012, s * .5, s, .02, 0, 0, .012, -s * .5], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); D.push(paint('grass', g, [0xa9743f, 0x8a5a36, 0xb5924a][i % 3], at(x, ground(x, z) + .025, z, 1, 1, 1, (rnd() - .5) * .5, rnd() * 6))); }
  const details = merge(D); details.traverse(m => m.receiveShadow = true); scene.add(details);

  // ---------- sky ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { s: { value: SKY } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D s; varying vec3 d; void main(){ vec3 n=normalize(d); gl_FragColor=linearToOutputTexel(vec4(texture2D(s,vec2(atan(n.z,n.x)/6.28318+.5,asin(n.y)/3.14159+.5)).rgb,1.)); }' })); sky.renderOrder = -1; scene.add(sky);

  // ---------- water ----------
  const U = { t: time, rip: { value: T.ripple }, sky: { value: SKY }, sun: { value: SUN }, haze: { value: HAZE } };
  const VS = 'attribute float deep; varying float d; varying vec3 w; void main(){ d=deep; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
  const lake = (geo, f, top) => { const q = geo.attributes.position, a = new Float32Array(q.count); for (let i = 0; i < q.count; i++) a[i] = f(q.getX(i), q.getZ(i)); geo.setAttribute('deep', new THREE.BufferAttribute(a, 1));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, top: { value: top } }, vertexShader: VS, fragmentShader: `uniform float t,top; uniform sampler2D rip,sky; uniform vec3 sun,haze; varying float d; varying vec3 w;
      void main(){ if(d<-.12) discard; vec3 v=w-cameraPosition; float D=length(v); v/=D; float run=top*smoothstep(-31.,-26.,w.z);
        vec4 a=texture2D(rip,w.xz*.16+vec2(t*.016,t*.011-run*t*.25)), b=texture2D(rip,w.xz*vec2(.41,.37)+vec2(-t*.03,t*.02-run*t*.5));
        float far=1./(1.+D*.035); vec2 s=((a.xy-.5)*.8+(b.xy-.5)*.7)*far; vec3 n=normalize(vec3(s.x,1.,s.y)); if(v.y>0.) n=-n;
        float fr=.03+.97*pow(1.-clamp(dot(-v,n),0.,1.),4.); vec3 r=reflect(v,n); r.y=abs(r.y);
        vec3 sk=texture2D(sky,vec2(atan(r.z,r.x)/6.28318+.5,asin(clamp(r.y,0.,1.))/3.14159+.5)).rgb;
        vec3 body=mix(vec3(.16,.25,.2),vec3(.025,.085,.11),smoothstep(.1,2.6,d)); float al=mix(.18,.9,smoothstep(0.,2.4,d));
        vec3 c=mix(body,sk,fr); al=max(al,fr); c+=vec3(1.,.62,.32)*pow(max(dot(r,sun),0.),240.)*2.2; 
        float no=a.a*.6+b.b*.4, foam=smoothstep(.16,.02,d+(no-.5)*.16+sin(t*.9+w.x*.4+w.z*.3)*.03)*.65;
        float q=length((w.xz-vec2(0.,-22.5))*vec2(.62,1.)); foam=mix(max(foam,smoothstep(.5,.85,no+1.05-q*.42)),max(smoothstep(.5,.75,no)*run*.45,smoothstep(-24.,-23.1,w.z)*.8),top);
        c=mix(c,vec3(.86,.74,.7),foam); al=max(al,foam*.95); c=mix(c,haze,smoothstep(30.,130.,D)*.7); gl_FragColor=linearToOutputTexel(vec4(c,al)); }` })); scene.add(m); return m; };
  lake(new THREE.PlaneGeometry(56, 47, 112, 94).rotateX(-Math.PI / 2).translate(0, 0, .5), (x, z) => -ground(x, z), 0);
  lake(new THREE.PlaneGeometry(10, 9).rotateX(-Math.PI / 2).translate(0, POND.y, -33.5), () => 1.3, 1);
  lake(new THREE.PlaneGeometry(4.4, 6, 4, 12).rotateX(-Math.PI / 2).translate(0, POND.y, -26), () => .8, 1);
  for (const k of [1, 2]) {             // two sheets of falling water, curving out from the lip
    const g = new THREE.PlaneGeometry(4.5, POND.y + .1, 10, 24).translate(0, POND.y / 2 - .05, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -22.98 + Math.sqrt(Math.max(0, POND.y - p.getY(i))) * .2 * k); g.setAttribute('deep', new THREE.BufferAttribute(new Float32Array(p.count), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, k: { value: k } }, vertexShader: VS, fragmentShader: `uniform float t,k; uniform sampler2D rip; varying vec3 w;
      void main(){ float y=max(0.,8.9-w.y), f=sqrt(y+.2)*.62-t*(.62+k*.1), x=w.x*.2+k*.37; float a=texture2D(rip,vec2(x,f*.22)).a, b=texture2D(rip,vec2(x*2.3,f*.5)).b, c=texture2D(rip,vec2(x*4.7,f*.9)).b;
        float s=a*.45+b*.33+c*.22, wh=smoothstep(.4,.68,s)*.85+smoothstep(.6,0.,y)*.3+smoothstep(2.4,0.,w.y)*.7; vec3 o=mix(vec3(.13,.2,.23),vec3(.88,.77,.76),clamp(wh,0.,1.));
        float e=abs(w.x)/2.2+(a-.5)*.5+(c-.5)*.15; float al=(1.-smoothstep(.72,1.,e))*(k>1.5?smoothstep(.42,.62,s)*.85:.5+.5*clamp(wh,0.,1.)); gl_FragColor=linearToOutputTexel(vec4(o,al)); }` })); m.renderOrder = k; scene.add(m);
  }
  const puff = texture(64, 64, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2; return [1, 1, 1, clamp(1 - d) ** 1.5 * (.45 + fbm(u * 5, v * 5, 8) * .8)]; }, true, false), mist = Array.from({ length: 11 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xf0cfc4, transparent: true, depthWrite: false })); m.renderOrder = 4; scene.add(m); return m; });
  const animate = dt => { time.value += dt; mist.forEach((m, i) => { const t = (time.value * .2 + i / mist.length) % 1, a = i * 2.4; m.position.set(Math.sin(a) * (1.8 + t * 1.2), .2 + t * 2, -21.9 + Math.cos(a * 1.7) * .6 + t * 1.3); m.scale.setScalar(1.3 + t * 2.4); m.material.rotation = a + t; m.material.opacity = Math.sin(t * Math.PI) * .5; }); };
  // called when the headset can't keep up: each step removes something you'd miss least
  let level = 0; const simpler = () => { level++; if (level === 1) grassExtra.visible = false; else if (level === 2) mist.splice(5).forEach(m => m.removeFromParent()); else if (level === 3) grassNear.visible = details.visible = false; else return false; return level; };
  return { animate, keeper, simpler, sign: { x: nx, y: ny + 2.24, z: nz, turn }, board: signs };
}
const FARC = new THREE.Color(0x8d6c7c);
