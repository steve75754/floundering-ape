// Shapes, noise and painting. The textures and materials are in retro.js.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const V = THREE.Vector3;
let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const mix = (a, b, t) => a + (b - a) * t, clamp = x => Math.min(1, Math.max(0, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const H = new Float32Array(65536); for (let i = 0; i < 65536; i++) H[i] = rnd();
const wrap = (a, p) => ((a % p) + p) % p;
export function noise(x, y, p = 256) {  // smooth noise that repeats every p units
  const X = Math.floor(x), Y = Math.floor(y); let f = x - X, g = y - Y; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = wrap(X, p), b = wrap(X + 1, p), c = wrap(Y, p) * 256, d = wrap(Y + 1, p) * 256;
  return mix(mix(H[(a + c) & 65535], H[(b + c) & 65535], f), mix(H[(a + d) & 65535], H[(b + d) & 65535], f), g);
}
export function fbm(x, y, p = 256, n = 4) { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x + i * 7, y + i * 3, p); x *= 2; y *= 2; p = Math.min(256, p * 2); a /= 2; } return s / (1 - a * 2); }
export const noise3 = (x, y, z) => (fbm(x + 40, y + z * .7 + 40) + fbm(z + 90, x * .6 + y + 20)) / 2;

export function texture(w, h, f, srgb = true) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = f(x / w, y / h); for (let k = 0; k < 4; k++) d[i + k] = clamp(c[k] ?? 1) * 255; }
  return finish(d, w, h, srgb);
}
function finish(d, w, h, srgb) {
  const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// ---------- night sky ----------
export const SUN = new V(-.84, .36, .1).normalize();
export const HAZE = new THREE.Color(0xaab3b0);
export const NIGHT = texture(256, 128, (u, v) => { const y = (v - .5) * Math.PI, a = (u - .5) * Math.PI * 2, d = new V(Math.cos(y) * Math.cos(a), Math.sin(y), Math.cos(y) * Math.sin(a)), s = Math.max(0, d.dot(SUN)), h = clamp(d.y), k = fbm(u * 10 + 3, v * 40, 10, 4), c = step(.52, .78, k) * step(.02, .2, d.y) * .5, moon = step(.9975, .9988, s), st = d.y > .03 && noise(u * 512 * .73, v * 256 * .9) > .985 ? .35 : 0; return [mix(mix(.17, .05, h ** .5) + c * .12 + st, .95, moon), mix(mix(.19, .07, h ** .5) + c * .13 + st, .95, moon), mix(mix(.33, .17, h ** .5) + c * .16 + st, .86, moon)]; }); NIGHT.wrapT = THREE.ClampToEdgeWrapping;
// ---------- materials ----------
export const time = { value: 0 };
export const MAT = {}; // filled in by world.js

// ---------- shapes ----------
export const look = { light: null };
// what each kind of thing is made of
const KIND = { fur: 'r_fur', skin: 'r_plain', wet: 'r_plain', pebble: 'r_plain', wood: 'r_wood', rock: 'r_rock', bark: 'r_bark', grass: 'r_cloth', glow: 'r_lamp', bulb: 'r_bulb' };
const cache = {};
export const S = (d = 3) => (cache[d = Math.min(d, d > 2 ? 2 : 1)] ||= (() => { const g = new THREE.IcosahedronGeometry(1, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; })()).clone();
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy, sz));
const tint = new THREE.Color();
// Colour a shape: slightly faded, with one plain light painted on. `each` can change single points.
export function paint(kind, g, c, m, { fade = .2, each } = {}) {
  kind = KIND[kind] || kind; if (!g.index) g = mergeVertices(g); if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), o = new THREE.Color(), gain = /wood|bark|rock/.test(kind) ? 2.5 : kind === 'r_fur' ? 1.7 : 1.35;
  tint.set(c); const l = tint.r * .3 + tint.g * .59 + tint.b * .11; tint.lerp(o.setRGB(l, l, l), fade);
  for (let i = 0; i < p.count; i++) { o.copy(tint); if (each) each(o, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i); o.multiplyScalar(look.light(n.getX(i), n.getY(i), n.getZ(i)) * gain); o.toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  for (const x of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(x)) g.deleteAttribute(x);
  g.kind = kind; return g;
}
// Change one painted color to another on a finished model, keeping its light and dark patches.
const shade = (c, o) => { c = new THREE.Color(c); const l = c.r * .3 + c.g * .59 + c.b * .11; return c.lerp(o.setRGB(l, l, l), .2); };
export function dye(G, from, to) {
  const a = shade(from, new THREE.Color()), b = shade(to, new THREE.Color());
  G.traverse(m => { if (m.name !== 'r_fur') return; const g = m.geometry, c = g.attributes.color; let k = g.userData.dye;
    if (!k) { k = g.userData.dye = new Float32Array(c.count); for (let i = 0; i < c.count; i++) { const s = c.getX(i) / a.r; k[i] = Math.abs(c.getY(i) - a.g * s) < .02 * s && Math.abs(c.getZ(i) - a.b * s) < .02 * s ? s : 0; } }
    for (let i = 0; i < c.count; i++) if (k[i]) c.setXYZ(i, b.r * k[i], b.g * k[i], b.b * k[i]); c.needsUpdate = true; });
}
export function merge(list) {             // one mesh for each material
  const by = {}, G = new THREE.Group(); for (const g of list.flat()) (by[g.kind] ||= []).push(g);
  for (const k in by) { const m = new THREE.Mesh(mergeGeometries(by[k]), MAT[k]); m.name = k; G.add(m); } return G;
}
// The same, cut into squares of the map so that only what is in view gets drawn.
export function mergeChunks(list, size, far) {
  const by = {}, G = new THREE.Group(); for (const g of list.flat()) { g.computeBoundingBox(); const b = g.boundingBox, k = [g.kind, Math.floor((b.min.x + b.max.x) / 2 / size), Math.floor((b.min.z + b.max.z) / 2 / size)].join(); (by[k] ||= []).push(g); }
  for (const k in by) { const m = new THREE.Mesh(mergeGeometries(by[k]), MAT[k.split(',')[0]]); m.geometry.computeBoundingSphere(); m.far = /plain|cloth|fur|reed|lamp/.test(k) ? Math.min(far, 62) : far; /* small things vanish in the haze first */ m.name = k; m.matrixAutoUpdate = false; G.add(m); } return G;
}
// A smooth bent tube through points, with a radius at each.
export function tube(pts, rad, seg = 6, steps = 2) {
  seg = Math.min(seg, rad[0] > .15 ? 8 : 6); steps = Math.min(steps, pts.length > 4 ? 1 : 2);
  const c = new THREE.CatmullRomCurve3(pts), n = (pts.length - 1) * steps, pos = [], uv = [], idx = [], up = new V(.31, .1, .94), t = new V(), a = new V(), b = new V(), p = new V(); let len = 0, last = pts[0];
  for (let i = 0; i <= n; i++) { const f = i / n; c.getPoint(f, p); c.getTangent(f, t); len += p.distanceTo(last); last = p.clone(); a.crossVectors(Math.abs(t.dot(up)) > .95 ? new V(1, 0, 0) : up, t).normalize(); b.crossVectors(t, a); const x = f * (rad.length - 1), j = Math.min(rad.length - 2, x | 0), r0 = mix(rad[j], rad[j + 1], x - j);
    for (let s = 0; s <= seg; s++) { const q = s / seg * 6.28318, r = r0; pos.push(p.x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * r, p.y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * r, p.z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * r); uv.push(s / seg, len * .3); if (i < n && s < seg) { const o = i * (seg + 1) + s; idx.push(o, o + 1, o + seg + 1, o + 1, o + seg + 2, o + seg + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const o = i * (seg + 1), e = o + seg; t.set(N.getX(o) + N.getX(e), N.getY(o) + N.getY(e), N.getZ(o) + N.getZ(e)).normalize(); N.setXYZ(o, t.x, t.y, t.z); N.setXYZ(e, t.x, t.y, t.z); } return g;
}
