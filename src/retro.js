// The low-res look: small photo-like textures with hard square pixels, simple shapes, flat light painted straight on.
import * as THREE from 'three';
import { noise, fbm, mix, clamp, step, time } from './surfaces.js';
const V = THREE.Vector3; let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const LUM = { value: new THREE.Color(1, 1, 1) };      // turned down at night
export const LAMP = { value: 0 };                            // how bright the lantern in your hand is
export const LIT = 'mix(lum,max(lum,vec3(1.,.82,.55)),lamp*smoothstep(9.,1.5,vD))'; // vD: how far away it is

// ---------- textures ----------
function finish(px, n, a) { const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = clamp(px[i * 3 + k]) * 255; d[i * 4 + 3] = a ? a[i] : 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
const shrink = (b, N, n) => { const q = N / n, o = new Float32Array(n * n * 3); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 3; k++) o[((y / q | 0) * n + (x / q | 0)) * 3 + k] += b[(y * N + x) * 3 + k] / q / q; return o; };
// A bumpy surface lit from the top left, as if photographed: h is its height, c its color.
function lit(n, h, c, k) { const N = n * 2, H = new Float32Array(N * N), b = new Float32Array(N * N * 3); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = h(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (X, Y) => H[((Y + N) % N) * N + (X + N) % N], v = g(x, y), s = clamp(1 + (g(x + 1, y) - g(x - 1, y)) * k + (g(x, y + 1) - g(x, y - 1)) * k, 0) * (.9 + rnd() * .2), q = c(x / N, y / N, v); for (let j = 0; j < 3; j++) b[(y * N + x) * 3 + j] = q[j] * Math.max(.35, Math.min(1.6, s)); } return finish(shrink(b, N, n), n); }
// Fallen leaves, twigs and bits of stone, piled up at high detail and then shrunk like an old photo.
function litter(green, count) {
  const N = 512, b = new Float32Array(N * N * 3); for (let i = 0; i < N * N; i++) { const k = .6 + rnd() * .6; b[i * 3] = .17 * k; b[i * 3 + 1] = .14 * k; b[i * 3 + 2] = .1 * k; }
  const BR = [[.36, .28, .2], [.45, .37, .28], [.27, .21, .15], [.6, .54, .44], [.45, .4, .3], [.33, .3, .24]], GR = [[.27, .38, .14], [.34, .47, .18], [.19, .29, .11], [.41, .47, .25]];
  for (let n = 0; n < count; n++) { const X = rnd() * N, Y = rnd() * N, g = rnd() < green * step(.3, .62, fbm(X / N * 4, Y / N * 4, 4)) * 1.6, c = g ? GR[rnd() * 4 | 0] : BR[rnd() * 6 | 0], L = 6 + rnd() * 13, W = L * (g ? .25 + rnd() * .25 : .35 + rnd() * .4), t = rnd() * 6.283, C = Math.cos(t), Q = Math.sin(t), k = .7 + rnd() * .55;
    for (const sh of [1, 0]) for (let j = -L | 0; j <= L; j++) for (let i = -L | 0; i <= L; i++) { const p = i * C + j * Q, q = -i * Q + j * C; if (Math.abs(q) > W * (1 - (p / L) ** 2)) continue; const o = (((Y + j + sh * 3 + N | 0) % N) * N + ((X + i + sh * 2 + N | 0) % N)) * 3; for (let m = 0; m < 3; m++) b[o + m] = sh ? b[o + m] * .62 : c[m] * k * (1 + q / W * .25); } }
  return finish(shrink(b, N, 128), 128);
}
const crack = (u, v, p) => 1 - Math.min(1, Math.abs(fbm(u * p + 9, v * p, p, 3) - .5) * 9);
export const T2 = {
  litter: litter(.75, 2600), dirt: litter(.07, 1900),
  mud: lit(128, (u, v) => fbm(u * 10, v * 10, 10, 5), (u, v, h) => { const s = noise(u * 64, v * 64, 64) > .86 ? .18 : 0, k = .34 + h * .24 + s; return [k, k * .88, k * .7]; }, 5),
  rock: lit(128, (u, v) => fbm(u * 5, v * 5, 5, 5) - crack(u, v, 4) * .1 - crack(u + .4, v * 2, 6) * .05, (u, v, h) => { const s = fbm(u * 3 + 4, v * 3, 3), w = step(.62, .8, fbm(u * 8, v * 8 + 3, 8)) * .1, k = .4 + h * .42 + w - crack(u, v, 4) * .17; return [k * mix(1.06, .97, s), k * .96, k * mix(.88, .95, s)]; }, 7),
  bark: lit(64, (u, v) => Math.abs(noise(u * 10 + fbm(u * 3, v * 3, 3) * 2, v * 2.5 + .5, 10) - .5) * .7 + noise(u * 24, v * 9, 24) * .3, (u, v, h) => { const m = step(.6, .8, fbm(u * 3 + 5, v * 3, 3)) * .5, k = .2 + h * .42; return [k * mix(1.05, .82, m), k * mix(.88, .95, m), k * mix(.68, .58, m)]; }, 2.4),
  wood: lit(64, (u, v) => noise(u * 15 + fbm(u * 3, v * 2, 3) * 2, v * 2, 15) * .5 + noise(u * 32, v * 4, 32) * .3, (u, v, h) => { const kn = step(.07, .03, Math.hypot(u - .3, (v - .6) * .6)), k = .36 + h * .42 - kn * .2; return [k * .96, k * .9, k * .8]; }, 1.2),
  fur: lit(64, (u, v) => noise(u * 22 + fbm(u * 4, v * 4, 4) * 3, v * 7, 22), (u, v, h) => { const k = .56 + h * .5; return [k * .94, k * .98, k * .9]; }, .6),
  plain: lit(64, (u, v) => fbm(u * 8, v * 8, 8), (u, v, h) => { const k = .58 + h * .42 + (noise(u * 32, v * 32, 32) - .5) * .18; return [k, k * .98, k * .93]; }, .8),
  water: lit(64, (u, v) => fbm(u * 5 + Math.sin(v * 12.566) * .3, v * 9, 5, 3), (u, v, h) => { const k = .7 + h * .6; return [.2 * k, .29 * k, .24 * k]; }, 2.6),
  falls: lit(64, (u, v) => noise(u * 20, v * 3, 20), (u, v, h) => { const k = step(.25, .75, h * .7 + noise(u * 40, v * 6, 40) * .3); return [mix(.3, .86, k), mix(.37, .89, k), mix(.38, .88, k)]; }, .2),
  ...(() => { // two cut-outs: chunky tree leaves, and tall waterside grass
    const n = 128, p = new Float32Array(n * n * 3), a = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) p.set([.1, .2, .08], i * 3);
    for (let m = 0; m < 46; m++) { const t = rnd() * 6.283, r = Math.sqrt(rnd()) * 48, X = 64 + Math.cos(t) * r, Y = 64 + Math.sin(t) * r, L = 8 + rnd() * 8, W = L * .5, f = t + (rnd() - .5) * 2, C = Math.cos(f), Q = Math.sin(f), k = .45 + m / 46 * .5 + rnd() * .3; for (let j = -L | 0; j <= L; j++) for (let i = -L | 0; i <= L; i++) { const u = i * C + j * Q, v = -i * Q + j * C; if (Math.abs(v) > W * (1 - Math.abs(u) / L) * 1.3) continue; const x = X + i | 0, y = Y + j | 0; if (x < 0 || y < 0 || x > 127 || y > 127) continue; const o = y * n + x, s = k * (v > 0 ? 1.1 : .82) * (.9 + rnd() * .2); const ol = m % 5 ? 0 : .07; p.set([(.16 + ol) * s, (.35 + ol * .3) * s, .14 * s], o * 3); a[o] = 255; } }
    const N = 64, P = new Float32Array(N * N * 3), A = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) P.set([.22, .28, .12], i * 3); for (let m = 0; m < 17; m++) { const x0 = 6 + rnd() * 52, h = 28 + rnd() * 34, b = (rnd() - .5) * 20, k = .6 + rnd() * .6; for (let y = 0; y < h; y++) { const f = y / h, x = x0 + b * f * f, w = 1.7 * (1 - f) + .6; for (let i = Math.round(x - w); i <= x + w; i++) if (i >= 0 && i < N) { const o = y * N + i; P.set([.36 * k * (.55 + f * .5), .43 * k * (.55 + f * .5), .19 * k], o * 3); A[o] = 255; } } }
    return { leaf: finish(p, n, a), reed: finish(P, N, A) }; })(),
};
// A monkey's face in big square dots. One half is drawn here, from the nose outward; the other half is its mirror.
const FACE = (() => {
  const rows = ['', '', '....ooooooo', '..oossssssooo', '.oosssssssssoo', 'oowwwwwwwwwssoo', 'ooowsssssssssoo', 'oosskkkkkkkssoo', 'ooskbbbbbbwkssoo', 'oosktbkkbbwksso', 'ooskbbkkbbkssso', 'oosskbbbbksswso', 'osssskkkksswsso', 'osssswwwwwwssso', 'nosssssssswsso', 'nnospssssssoo', 'onnpppppppsso', 'kknpppppppsso', 'kkppfpppppsso', 'nppppppfppsso', 'pppwppppppsso', 'ppppppfppppso', 'ppfwpppppppss', 'ppppppppppllso', 'ppppppppllppso', 'llllllllpppsso', 'rrrrrrppppsso', 'ppppppppfsso', 'sppppppssoo', '.sssssssoo', '...oooo'];
  const C = { o: [96, 66, 54], s: [176, 128, 104], w: [132, 92, 76], k: [34, 22, 20], b: [150, 88, 34], t: [250, 244, 226], n: [112, 74, 62], p: [214, 176, 148], f: [184, 140, 114], l: [110, 56, 50], r: [196, 126, 112] }, n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = x < 16 ? 15 - x : x - 16, c = rows[31 - y]?.[h], o = (y * n + x) * 4, k = .9 + rnd() * .2, q = C[c] || C.o; for (let j = 0; j < 3; j++) d[o + j] = Math.min(255, q[j] * k); d[o + 3] = C[c] ? 255 : 0; }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
})();
export const SKY2 = (() => { const w = 256, h = 128, d = new Uint8Array(w * h * 4); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const e = clamp((y / h - .5) * 2), c = step(.42, .7, fbm(x / w * 10 + 3, y / h * 26, 10, 4)) * step(0, .12, e) * .8, k = Math.pow(e, .55); d[i] = mix(mix(.74, .47, k), .8, c) * 255; d[i + 1] = mix(mix(.78, .58, k), .82, c) * 255; d[i + 2] = mix(mix(.77, .68, k), .83, c) * 255; d[i + 3] = 255; } const t = new THREE.DataTexture(d, w, h); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();

// ---------- materials: no lights, no shine, just the texture times the painted color ----------
function make(key, tex, tri, { always, ...o } = {}) { // `always`: as bright at night as by day
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...(tri ? {} : { map: tex }), ...o }); m.customProgramCacheKey = () => 'r' + key;
  m.onBeforeCompile = s => { s.uniforms.tx = { value: tex }; s.uniforms.lum = always ? { value: new THREE.Color(1, 1, 1) } : LUM; s.uniforms.lamp = LAMP;
    s.vertexShader = 'varying vec3 vP,vO; varying float vD;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vD=length(mvPosition.xyz);').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position; vO=normal;');
    s.fragmentShader = 'varying vec3 vP,vO; varying float vD; uniform float lamp; uniform sampler2D tx; uniform vec3 lum;\n' + s.fragmentShader.replace('#include <map_fragment>', (tri ? `vec3 b=abs(vO), q=vP*${tri.toFixed(3)}; vec2 dx=max(b.x,max(b.y,b.z))==b.x?q.zy:b.y>b.z?q.xz:q.xy; vec3 gx=dFdx(q),gy=dFdy(q); diffuseColor.rgb*=textureGrad(tx,dx,b.x>=max(b.y,b.z)?gx.zy:b.y>b.z?gx.xz:gx.xy,b.x>=max(b.y,b.z)?gy.zy:b.y>b.z?gy.xz:gy.xy).rgb;` : '#include <map_fragment>') + `\n diffuseColor.rgb*=${LIT};`); };
  return m;
}
export const MAT2 = {
  r_bark: make('bark', T2.bark), r_wood: make('wood', T2.wood), r_rock: make('rock', T2.rock, .22), r_hill: make('hill', T2.rock, .03), r_fur: make('fur', T2.fur, 1.6), r_plain: make('plain', T2.plain, 1.6),
  r_cloth: make('cloth', T2.plain, 1.6, { side: THREE.DoubleSide }), r_lamp: make('lamp', T2.plain, 1.6, { always: true }), r_bulb: make('bulb', T2.plain, 1.6, { always: true, fog: false }), // a bulb also shines through the haze
  r_face: make('face', FACE, 0, { alphaTest: .5 }),
  r_leaf: make('leaf', T2.leaf, 0, { alphaTest: .35, side: THREE.DoubleSide }), r_reed: make('reed', T2.reed, 0, { alphaTest: .35, side: THREE.DoubleSide }),
};
const L = new V(-.35, .85, .4).normalize();
export const light = (x, y, z) => .66 + .36 * Math.max(0, x * L.x + y * L.y + z * L.z) + .06 * y;  // one plain light, the same everywhere

// ---------- blocky lettering, drawn dot by dot ----------
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000 001C224100 0041221C00 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543'.split(' ');
export function blocky(x, text, cx, y, s, color) { text = text.toUpperCase(); let X = Math.round(cx - (text.length * 6 - 1) * s / 2); x.fillStyle = color; for (const ch of text) { const g = F[ch.charCodeAt(0) - 32]; if (g) for (let i = 0; i < 5; i++) { const b = parseInt(g.substr(i * 2, 2), 16); for (let j = 0; j < 7; j++) if (b >> j & 1) x.fillRect(X + i * s, y + j * s, s, s); } X += 6 * s; } }
// Letters as big as fit in `max`, centered on (cx, cy)
export function fit(x, text, cx, cy, max, big, color) { const s = Math.max(1, Math.min(big, max / (text.length * 6) | 0)); blocky(x, text, cx, Math.round(cy - 3.5 * s), s, color); }
// Bare boards to paint letters on
export function boards(x, w, h, rows, tone = [122, 104, 82]) { let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, H = h / rows; for (let i = 0; i < rows; i++) { const k = .85 + r() * .25; for (let y = Math.round(i * H); y < Math.round((i + 1) * H); y++) { const g = .88 + r() * .2, edge = y === Math.round((i + 1) * H) - 1 ? .5 : 1; for (let a = 0; a < w; a += 3) { const f = k * g * edge * (.93 + r() * .14); x.fillStyle = `rgb(${tone.map(t => t * f | 0)})`; x.fillRect(a, y, 3, 1); } } } }
