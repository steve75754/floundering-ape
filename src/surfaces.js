// Textures and materials. Every texture is made in code. Everything is matte except wet things and water.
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

export function texture(w, h, f, srgb = true, mips = true) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = f(x / w, y / h); for (let k = 0; k < 4; k++) d[i + k] = clamp(c[k] ?? 1) * 255; }
  return finish(d, w, h, srgb, mips);
}
function finish(d, w, h, srgb, mips) {
  const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.generateMipmaps = mips; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mips ? 2 : 1; t.needsUpdate = true; return t;
}
const grey = (v, r = 1, g = 1, b = 1, a = 1) => [v * r, v * g, v * b, a], N = 256;
export const T = {
  grass: texture(N, N, (u, v) => { const a = fbm(u * 8, v * 8, 8), s = noise(u * 90 + fbm(u * 6, v * 6, 6) * 9, v * 26, 256) * .5 + noise(u * 30, v * 100 + a * 8, 256) * .5, y = step(.52, .8, fbm(u * 5 + 3, v * 5, 5)), k = .5 + s * .6 + (a - .5) * .4; return [k * mix(.43, .62, y), k * mix(.5, .55, y), k * mix(.25, .32, y)]; }),
  sand: texture(N, N, (u, v) => { const g = noise(u * 128, v * 128, 128), a = fbm(u * 6, v * 6, 6), r = Math.sin((v * 9 + a * 1.6) * 6.283) * .035, sp = g > .93 ? -.22 : 0, k = .78 + (g - .5) * .16 + (a - .5) * .3 + r + sp; return [k, k * .88, k * .7]; }),
  bark: texture(N, N, (u, v) => { const w = fbm(u * 4, v * 4, 4) * 1.4, r = Math.abs(noise(u * 12 + w, v * 3 + w, 12) - .5) * 2, f = noise(u * 64, v * 20, 64), k = .36 + Math.pow(r, .6) * .6 + (f - .5) * .25, m = step(.56, .75, fbm(u * 3 + 5, v * 3, 3)); return [k * mix(1, .78, m), k * mix(.93, .95, m), k * mix(.85, .6, m)]; }),
  wood: texture(N, N, (u, v) => { const w = fbm(u * 4, v * 2, 4, 3), g = Math.sin((u * 9 + w * 2.6) * 6.283) * .5 + .5, f = noise(u * 110, v * 5, 110), kx = ((u * 2 + .3) % 1) - .5, ky = ((v * 1 + .2) % 1) - .5, kn = step(.07, .02, Math.hypot(kx, ky * 1.6)), sc = noise(u * 50 + v * 6, v * 4 + 9, 50) > .86 ? .15 : 0, k = .74 + g * .16 + (f - .5) * .34 + (w - .5) * .4 - kn * .35 + sc; return grey(k, 1, .96, .9); }),
  rock: texture(N, N, (u, v) => { const a = fbm(u * 5, v * 5, 5, 5), c = 1 - Math.abs(fbm(u * 4 + 9, v * 4, 4) - .5) * 2, g = noise(u * 100, v * 100, 100), li = step(.6, .72, fbm(u * 9, v * 9 + 4, 9)), k = .45 + a * .6 - step(.965, 1, c) * .12 + (g - .5) * .17 + li * .13; return [k * mix(1, 1, li), k * .98, k * mix(.95, .84, li)]; }),
  fur: texture(N, N, (u, v) => { const w = fbm(u * 5, v * 5, 5) * 2.5, s = noise(u * 64 + w, v * 11, 64), s2 = noise(u * 120 + w, v * 22, 120), b = fbm(u * 3, v * 3, 3), k = .42 + s * .4 + s2 * .26 + (b - .5) * .4; return [k, k * .96, k * .9, noise(u * 100 + w, v * 40, 100)]; }),
  skin: texture(N, N, (u, v) => { const a = fbm(u * 6, v * 6, 6), g = noise(u * 90, v * 90, 90), s = step(.62, .7, fbm(u * 11 + 2, v * 11, 11)), k = .72 + (a - .5) * .5 + (g - .5) * .16 - s * .18; return grey(k + .1, 1, .98, .95); }),
  ripple: (() => { const h = (u, v) => fbm(u * 6, v * 6, 6, 4), e = 1 / N; return texture(N, N, (u, v) => { const c = h(u, v); return [.5 + (c - h(u + e, v)) * 9, .5 + (c - h(u, v + e)) * 9, noise(u * 32, v * 32, 32), c]; }, false); })(),
  leaf: (() => {                         // a spray of little leaves with see-through gaps
    const d = new Uint8Array(N * N * 4); for (let i = 0; i < d.length; i += 4) { d[i] = 105; d[i + 1] = 120; d[i + 2] = 60; }
    for (let n = 0; n < 125; n++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 105, cx = 128 + Math.cos(a) * r, cy = 128 + Math.sin(a) * r, t = a + (rnd() - .5) * 1.6, L = 15 + rnd() * 9, W = L * .42, k = .55 + rnd() * .5, y = rnd() * .25;
      for (let j = -L; j <= L; j++) for (let i = -L; i <= L; i++) { const p = i * Math.cos(t) + j * Math.sin(t), q = -i * Math.sin(t) + j * Math.cos(t), w = W * (1 - (p / L) ** 2) * (1 - p / L * .3); if (Math.abs(p) > L || Math.abs(q) > w) continue; const X = Math.round(cx + i), Y = Math.round(cy + j); if (X < 1 || Y < 1 || X > 254 || Y > 254) continue; const o = (Y * N + X) * 4, s = k * (Math.abs(q) < .8 ? 1.2 : 1 - Math.abs(q) / W * .2); d[o] = Math.min(255, s * (165 + y * 190)); d[o + 1] = Math.min(255, s * 190); d[o + 2] = Math.min(255, s * 95); d[o + 3] = 255; } }
    return finish(d, N, N, true, true);
  })(),
};

// ---------- sunset sky, baked once. The water reflects this same picture. ----------
export const SUN = new V(-.84, .36, .1).normalize();
export const HAZE = new THREE.Color(0xd3a093);
export const NIGHT = texture(512, 256, (u, v) => { const y = (v - .5) * Math.PI, a = (u - .5) * Math.PI * 2, d = new V(Math.cos(y) * Math.cos(a), Math.sin(y), Math.cos(y) * Math.sin(a)), s = Math.max(0, d.dot(SUN)), h = clamp(d.y), k = fbm(u * 10 + 3, v * 40, 10, 4), c = step(.52, .78, k) * step(.02, .2, d.y) * .5, moon = step(.9975, .9988, s), g = s ** 30 * .28 + s ** 5 * .08, st = d.y > .03 && noise(u * 512 * .73, v * 256 * .9) > .985 ? .35 : 0; return [mix(mix(.17, .05, h ** .5) + c * .12 + g + st, .95, moon), mix(mix(.19, .07, h ** .5) + c * .13 + g + st, .95, moon), mix(mix(.33, .17, h ** .5) + c * .16 + g * 1.2 + st, .86, moon)]; }, true, false); NIGHT.wrapT = THREE.ClampToEdgeWrapping;
export const SKY = (() => { const c = h => new THREE.Color(h).convertLinearToSRGB(), stops = [[0, c(0xf0ae7c)], [.07, c(0xeb9a80)], [.2, c(0xcf8296)], [.42, c(0x94739f)], [1, c(0x4f5484)]], o = new THREE.Color(), d = new V(), cl = new THREE.Color(), warm = c(0xffcf9a), dusk = c(0xa9748f);
  return texture(1024, 512, (u, v) => { const y = (v - .5) * Math.PI, a = (u - .5) * Math.PI * 2; d.set(Math.cos(y) * Math.cos(a), Math.sin(y), Math.cos(y) * Math.sin(a));
    const s = Math.max(0, d.dot(SUN)), h = clamp(d.y); let i = 0; while (i < 3 && h > stops[i + 1][0]) i++; o.copy(stops[i][1]).lerp(stops[i + 1][1], clamp((h - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
    if (d.y > .01) { const k = fbm(u * 10 + 3, v * 44, 10, 5), b = step(.5, .74, k) * step(.01, .12, d.y) * step(.95, .45, d.y); cl.copy(dusk).lerp(warm, clamp(s * 1.1 * (1.3 - k))); o.lerp(cl, b * .75); }
    o.lerp(warm, Math.pow(s, 7) * .5 + Math.pow(s, 90) * .5); const sun = step(.9982, .9991, s); return [mix(o.r, 1, sun), mix(o.g, .95, sun), mix(o.b, .8, sun)]; }, true, false); })();
SKY.wrapT = THREE.ClampToEdgeWrapping;

// ---------- materials ----------
export const time = { value: 0 };
function make(key, o) {
  const { tex, tri, sway, shells, wet, ...rest } = o, M = wet ? THREE.MeshPhongMaterial : THREE.MeshLambertMaterial;
  const m = new M({ vertexColors: true, ...(wet ? { shininess: 45, specular: 0x6b5c52 } : {}), ...(tri || !tex ? {} : { map: tex }), ...rest });
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tx: { value: tex }, time });
    s.vertexShader = 'varying vec3 vP,vO; varying float vK; attribute float k; uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vP=position; vO=normal; vK=k; ${sway ? 'transformed.x+=sin(time*1.4+position.x*.6+position.z*.8)*k; transformed.z+=cos(time*1.1+position.x*.9)*k*.6;' : ''}`);
    s.fragmentShader = 'varying vec3 vP,vO; varying float vK; uniform sampler2D tx;\n' + s.fragmentShader;
    if (tri) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 b=abs(vO); b=b*b*b*b; b/=b.x+b.y+b.z; vec3 q=vP*${tri.toFixed(2)};
      vec4 tt=texture2D(tx,q.zy)*b.x+texture2D(tx,q.xz)*b.y+texture2D(tx,q.xy)*b.z; ${shells ? 'if(vK>.01&&tt.a<.32+vK*.3) discard; diffuseColor.rgb*=.8+vK*.45;' : ''} diffuseColor.rgb*=tt.rgb*1.25;`);
  };
  return m;
}
export const MAT = {
  bark: make('bark', { tex: T.bark }), wood: make('wood', { tex: T.wood }), rock: make('rock', { tex: T.rock, tri: .37 }), hill: make('hill', { tex: T.rock, tri: .05 }), pebble: make('pebble', { tex: T.rock, tri: 2 }),
  leaf: make('leaf', { tex: T.leaf, alphaTest: .45, side: THREE.DoubleSide, sway: true }), grass: make('grass', { sway: true, side: THREE.DoubleSide }),
  fur: make('fur', { tex: T.fur, tri: 3.2, shells: true }), skin: make('skin', { tex: T.skin, tri: 3 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), wet: make('wet', { tex: T.skin, tri: 4, wet: true }),
};

// ---------- shapes ----------
// While the new look is switched on, everything painted uses the low-res materials and simpler shapes.
export const look = { on: false, light: null }; export function retro(on, f) { const was = look.on; look.on = on; if (!f) return; try { return f(); } finally { look.on = was; } }
const RK = { fur: 'r_fur', skin: 'r_plain', wet: 'r_plain', pebble: 'r_plain', wood: 'r_wood', rock: 'r_rock', bark: 'r_bark' };
const cache = {};
export const S = (d = 3) => (cache[d = look.on ? Math.min(d, d > 2 ? 2 : 1) : d] ||= (() => { const g = new THREE.IcosahedronGeometry(1, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; })()).clone();
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy, sz));
const tint = new THREE.Color();
// Colour a shape: slightly faded, blotchy, and darker underneath. `each` can change single points.
export function paint(kind, g, c, m, { fade = .2, blotch = .3, k = 0, freq = 2.3, each, shell = .012 } = {}) {
  const R = look.on && (RK[kind] || kind.startsWith('r_')); if (R) { if (RK[kind]) kind = RK[kind]; blotch = 0; }
  if (!g.index) g = mergeVertices(g); if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), K = new Float32Array(p.count).fill(k), o = new THREE.Color();
  tint.set(c); const l = tint.r * .3 + tint.g * .59 + tint.b * .11; tint.lerp(o.setRGB(l, l, l), fade);
  for (let i = 0; i < p.count; i++) { o.copy(tint).multiplyScalar(1 - blotch / 2 + noise3(p.getX(i) * freq, p.getY(i) * freq, p.getZ(i) * freq) * blotch * 1.2 - (n.getY(i) < 0 ? -n.getY(i) * .22 : 0)); if (each) each(o, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i); if (R) o.multiplyScalar(look.light(n.getX(i), n.getY(i), n.getZ(i)) * (kind === 'r_wood' || kind === 'r_bark' || kind === 'r_rock' ? 2.5 : kind === 'r_fur' ? 1.7 : 1.35)); o.toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 1));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  for (const x of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv', 'k'].includes(x)) g.deleteAttribute(x);
  g.kind = kind;
  if (kind === 'fur') { const l = [g]; for (const s of [.5, 1]) { const h = g.clone(), q = h.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) + n.getX(i) * s * shell, q.getY(i) + n.getY(i) * s * shell, q.getZ(i) + n.getZ(i) * s * shell); h.attributes.k.array.fill(s); l.push(h); } g = mergeGeometries(l); g.kind = kind; }
  return g;
}
// Change one painted color to another on a finished model, keeping its light and dark patches.
const shade = (c, o) => { c = new THREE.Color(c); const l = c.r * .3 + c.g * .59 + c.b * .11; return c.lerp(o.setRGB(l, l, l), .2); };
export function dye(G, from, to) {
  const a = shade(from, new THREE.Color()), b = shade(to, new THREE.Color());
  G.traverse(m => { if (m.name !== 'fur' && m.name !== 'r_fur') return; const g = m.geometry, c = g.attributes.color; let k = g.userData.dye;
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
  for (const k in by) { const m = new THREE.Mesh(mergeGeometries(by[k]), MAT[k.split(',')[0]]); m.geometry.computeBoundingSphere(); m.far = far; m.name = k; m.matrixAutoUpdate = false; G.add(m); } return G;
}
// A smooth bent tube through points, with a radius at each.
export function tube(pts, rad, seg = 9, steps = 4, rough = 0, vScale = .5) {
  if (look.on) { seg = Math.min(seg, rad[0] > .15 ? 8 : 6); steps = Math.min(steps, pts.length > 4 ? 1 : 2); rough = 0; vScale = .3; }
  const c = new THREE.CatmullRomCurve3(pts), n = (pts.length - 1) * steps, pos = [], uv = [], idx = [], up = new V(.31, .1, .94), t = new V(), a = new V(), b = new V(), p = new V(); let len = 0, last = pts[0];
  const around = look.on ? 1 : Math.max(1, Math.round(rad[0] * 6.3 / .9));
  for (let i = 0; i <= n; i++) { const f = i / n; c.getPoint(f, p); c.getTangent(f, t); len += p.distanceTo(last); last = p.clone(); a.crossVectors(Math.abs(t.dot(up)) > .95 ? new V(1, 0, 0) : up, t).normalize(); b.crossVectors(t, a); const x = f * (rad.length - 1), j = Math.min(rad.length - 2, x | 0), r0 = mix(rad[j], rad[j + 1], x - j);
    for (let s = 0; s <= seg; s++) { const q = s / seg * 6.28318, r = r0 * (1 + (rough ? (noise((s % seg) * 1.7, i * .8 + pts[0].x) - .5) * rough : 0)); pos.push(p.x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * r, p.y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * r, p.z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * r); uv.push(s / seg * around, len * vScale); if (i < n && s < seg) { const o = i * (seg + 1) + s; idx.push(o, o + 1, o + seg + 1, o + 1, o + seg + 2, o + seg + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const o = i * (seg + 1), e = o + seg; t.set(N.getX(o) + N.getX(e), N.getY(o) + N.getY(e), N.getZ(o) + N.getZ(e)).normalize(); N.setXYZ(o, t.x, t.y, t.z); N.setXYZ(e, t.x, t.y, t.z); } return g;
}
