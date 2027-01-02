// Arm-swing movement and collisions. No rendering in here, so it can be tested on its own.
import { Vector3 as V, Quaternion, Euler } from 'three';

export const SHAPES = [];           // things you can bump into, push off and (if grab) hold
export const box = (cx, cy, cz, sx, sy, sz, o = {}) => SHAPES.push({ t: 'box', c: new V(cx, cy, cz), h: new V(sx / 2, sy / 2, sz / 2), R: Math.hypot(sx, sy, sz) / 2, grab: true, ...o });
// a box turned any way: roofs, ramps, decks
export const slab = (cx, cy, cz, sx, sy, sz, rx, ry, rz, o = {}) => { const r = new Quaternion().setFromEuler(new Euler(rx, ry, rz)); box(cx, cy, cz, sx, sy, sz, { rot: r, inv: r.clone().invert(), ...o }); };
export const capsule = (a, b, r, o = {}) => SHAPES.push({ t: 'cap', a, b, r, c: a.clone().lerp(b, .5), R: a.distanceTo(b) / 2 + r, grab: true, ...o });
export const ball = (x, y, z, r, o = {}) => SHAPES.push({ t: 'ball', c: new V(x, y, z), r, R: r, grab: true, ...o });

// ---------- the ground ----------
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function shore(x, z) {       // distance from the lake's centre to its shoreline, in this direction
  const a = Math.atan2(z, x), d = a + Math.PI / 2;
  return 17 + 2 * Math.sin(3 * a) + 1.5 * Math.sin(5 * a + 1) + 6 * Math.exp(-((d / .2) ** 2));
}
const bump = (x, z, r) => Math.exp(-(x * x + z * z) / (r * r));
const HILLS = [[40, 36, 14, 6], [-38, 38, 13, 5], [42, -38, 15, 7], [-40, -44, 14, 6]];
export const seaAt = z => -56 - (z / 40) ** 2 * 14 + Math.sin(z * .17) * 1.6; // the coast, in the west
// the far lands, beyond the first map. r: how far their own ground reaches
export const LAND = { frost: [6, -112, 27], ember: [-6, 106, 20], ruins: [82, 66, 27], island: [-104, 34, 15], graves: [78, -78, 19], puddle: [-62, 84, 8] };
export const CRATER = { x: -6, z: 106, r: 4.6, y: 6.5 }; // the hot spring inside the volcano
const from = (k, x, z) => Math.hypot(x - LAND[k][0], z - LAND[k][1]);
function shape(x, z) {
  const r = Math.hypot(x, z), t = r - shore(x, z);
  let y;
  if (t < 0) y = Math.max(-4, t * .35);
  else {
    y = Math.min(t, 4) * .14 + smooth(2, 9, t) * (.5 + .35 * Math.sin(x * .33) * Math.cos(z * .29));
    { let k = smooth(2.5, 6, t) * smooth(88, 74, r); for (const [a, b, c] of [[6.5, 22.5, 7], [3.5, 18, 5], [0, 20, 5], [-3.6, 20.5, 4], [0, -28, 17], [-59, -31, 9], [-50, 2, 6]]) k *= smooth(c * .55, c, Math.hypot(x - a, z - b)); y += k * (.3 * Math.sin(x * .8 + Math.sin(z * .5) * 1.5) * Math.cos(z * .9 + x * .2) + .16 * Math.sin(x * 1.7 + z * .6) * Math.sin(z * 1.9)); } // lumps
    for (const [hx, hz, hr, h] of HILLS) y += h * bump(x - hx, z - hz, hr);
    y += (1.15 - y) * smooth(30, 22, Math.hypot(x, z - 52));                                   // village: flat
    y += (.5 - y) * smooth(24, 18, Math.max(Math.abs(x), Math.abs(z + 65)));                    // crystal cave: flat
    const c = Math.hypot((x - 4) / 8, (z + 66) / 9); if (c < 1) y = .5 - 3.2 * smooth(1, .45, c); // and its pool
    const w = smooth(25, 17, Math.hypot(x - 63, z - 4));                                        // swamp: islands and pools
    if (w) y += (.1 + .75 * Math.sin(x * .41 + Math.sin(z * .3) * 1.3) * Math.cos(z * .37 + x * .1) - .1 * Math.sin(x * 1.3) - y) * w;
    y += (.3 - y) * smooth(8, 5.5, Math.hypot(x - 73.5, z - 12.5));                             // dry ground for the hut
    { const d = from('frost', x, z), w = smooth(27, 20, d); if (w) { y += (.9 + .25 * Math.sin(x * .35) * Math.cos(z * .3) - y) * w; y += w * (11 * bump(x - 20, z + 120, 7) + 3 * bump(x + 9, z + 125, 6)); const c = Math.hypot((x - 1) / 9.5, (z + 107) / 8); if (c < 1) y = Math.min(y, .9 - 4 * smooth(1, .45, c)); } }
    { const d = from('ember', x, z), w = smooth(20, 17, d); if (w) { const cone = .9 + 7 * smooth(18, 4.9, d); y += ((d < 5.6 ? Math.min(cone, 4.1 + 3.6 * smooth(3, 5.3, d)) : cone) - y) * w; } }
    { const d = from('ruins', x, z), w = smooth(27, 21, d); if (w) { y += (.9 - y) * w; const c = Math.hypot((x - 68) / 7.5, (z - 77) / 6); if (c < 1) y = .9 - 3.6 * smooth(1, .45, c); } }
    { const d = from('graves', x, z), w = smooth(19, 14, d); if (w) y += (1 + .15 * Math.sin(x) * Math.cos(z * .8) - y) * w; }
    { const d = from('puddle', x, z), w = smooth(11, 7, d); if (w) { y += (.9 - y) * w; if (d < 3.4) y = .9 - 2.4 * smooth(3.4, 1.6, d); } }
    y += smooth(121, 132, r) * 7;
    const s = seaAt(z) - x; if (s > -14) y = Math.min(y, Math.max(-4.5, -s * .2));              // the cove
  }
  const i = Math.hypot(x + 4, z + 5);
  if (i < 9) y = Math.max(y, 1.1 - i * i * .09); // the island
  { const d = from('island', x, z); if (d < 18) y = Math.max(y, 2.1 - d * d * .0155 + .15 * Math.sin(x * .9) * Math.cos(z * .8)); }
  return y;
}
// The shape is worked out once on a half-metre grid, so looking it up is quick.
const GN = 561, GS = .5, GO = -140, grid = new Float32Array(GN * GN);
for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) grid[j * GN + i] = shape(GO + i * GS, GO + j * GS);
export function ground(x, z) {
  const u = Math.min(GN - 1.001, Math.max(0, (x - GO) / GS)), v = Math.min(GN - 1.001, Math.max(0, (z - GO) / GS)), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * GN + i;
  return (grid[o] * (1 - f) + grid[o + 1] * f) * (1 - g) + (grid[o + GN] * (1 - f) + grid[o + GN + 1] * f) * g;
}
export const ARENA = 130;

// ---------- water ----------
export const POND = { x0: -5, x1: 5, z0: -38, z1: -29, y: 8.85 };
export const inPond = (x, z) => (x > POND.x0 && x < POND.x1 && z > POND.z0 && z < POND.z1) || (Math.abs(x) < 2.2 && z >= POND.z1 && z < -23); // pond, and the stream to the falls
export function waterAt(p) {        // surface height of the water at p, or null
  if (inPond(p.x, p.z) && p.y > 7) return POND.y;
  if (p.y > 3 && Math.hypot(p.x - CRATER.x, p.z - CRATER.z) < CRATER.r + .8 && ground(p.x, p.z) < CRATER.y) return CRATER.y;
  if ((p.z > -23 || p.z < -46 || Math.abs(p.x) > 11) && p.y < 2 && ground(p.x, p.z) < 0) return 0;
  return null;
}

// ---------- distance to the nearest solid ----------
const q = new V(), ab = new V();
let NEAR = SHAPES; const nc = new V(1e9, 0, 0);
export function focus(p) { if (p.distanceTo(nc) < 1.5) return; nc.copy(p); NEAR = SHAPES.filter(s => p.distanceTo(s.c) - s.R < 6); } // only check what is close to you
export const hit = { d: 0, n: new V(), s: null };
export function query(p, shapesOnly = false) {
  let best = Infinity; hit.s = null;
  if (!shapesOnly) {
    const e = .05, y = ground(p.x, p.z), gx = (ground(p.x + e, p.z) - y) / e, gz = (ground(p.x, p.z + e) - y) / e, l = Math.hypot(gx, 1, gz);
    best = (p.y - y) / l; hit.n.set(-gx / l, 1 / l, -gz / l);
  }
  for (const s of p.distanceTo(nc) < 4 ? NEAR : SHAPES) {
    if (p.distanceTo(s.c) - s.R > best) continue;
    let d, nx, ny, nz;
    if (s.t === 'box') {
      q.subVectors(p, s.c); if (s.rot) q.applyQuaternion(s.inv);
      const ax = Math.abs(q.x) - s.h.x, ay = Math.abs(q.y) - s.h.y, az = Math.abs(q.z) - s.h.z;
      const sx = Math.sign(q.x) || 1, sy = Math.sign(q.y) || 1, sz = Math.sign(q.z) || 1;
      if (ax > 0 || ay > 0 || az > 0) {
        const x = Math.max(ax, 0), y = Math.max(ay, 0), z = Math.max(az, 0);
        d = Math.hypot(x, y, z); nx = x / d * sx; ny = y / d * sy; nz = z / d * sz;
      } else { d = Math.max(ax, ay, az); nx = ny = nz = 0; if (d === ay) ny = sy; else if (d === ax) nx = sx; else nz = sz; }
      if (s.rot && d < best) { q.set(nx, ny, nz).applyQuaternion(s.rot); nx = q.x; ny = q.y; nz = q.z; }
    } else {
      if (s.t === 'cap') { ab.subVectors(s.b, s.a); q.subVectors(p, s.a); q.addScaledVector(ab, -Math.min(1, Math.max(0, q.dot(ab) / ab.lengthSq()))); }
      else q.subVectors(p, s.c);
      const l = q.length() || 1e-6; d = l - s.r; nx = q.x / l; ny = q.y / l; nz = q.z / l;
    }
    if (d < best) { best = d; hit.n.set(nx, ny, nz); hit.s = s; }
  }
  return hit.d = best;
}

// Move a ball from `from` by `delta`, stopping at the first surface.
const dir = new V();
function sweep(from, delta, r, out) {
  out.copy(from);
  let d = query(out) - r;
  if (d < 0) out.addScaledVector(hit.n, -d);
  let left = delta.length(); if (left < 1e-7) return false;
  dir.copy(delta).divideScalar(left);
  for (let i = 0; i < 300 && left > 1e-6; i++) {
    d = query(out) - r;
    if (d < .002 && dir.dot(hit.n) < -.01) return true;
    const s = Math.min(Math.max(d, .008), left);
    out.addScaledVector(dir, s); left -= s;
  }
  return false;
}

export const HAND = .07, G = 9.8;
// ziplines: whatever you hold on with slides along the cable. False once it reaches the end.
function slide(s, p, dt) { const d = s.b.clone().sub(s.a), L = d.length(); d.divideScalar(L); const at = p.clone().sub(s.a).dot(d); if (at > L - 1.2) return false; p.addScaledVector(d, Math.min(s.zip * dt, L - at)); return true; }
const MAXARM = 1.3, UP = new V(0, 1, 0);

export class Mover {
  constructor() {
    this.pos = new V(); this.yaw = 0; this.vel = new V(); this.head = new V();
    this.hands = [0, 1].map(() => ({ last: null, local: new V(), touch: false, held: false, speed: new V(), tap: 0, sink: 0, push: 0, rel: new V() }));
    this.hist = []; this.boost = 1; this.pull = null; this.grounded = false; this.contact = false; this.swimming = false;
  }
  world(l, out) { return out.copy(l).applyAxisAngle(UP, this.yaw).add(this.pos); }
  handWorld(i, head, l, out) {
    this.world(l, out); ab.subVectors(out, head);
    if (ab.length() > MAXARM) out.copy(head).add(ab.setLength(MAXARM));
    return out;
  }
  get holding() { return this.hands.some(h => h.held) || this.deskHold; }
  // fired from a cannon: a smooth arc that ends standing at `to`
  launch(to, T = 3) { this.flight = { t: 0, T, from: this.head.clone(), v: to.clone().sub(this.head).divideScalar(T).add(new V(0, G * T / 2, 0)) }; this.hands.forEach(h => { h.held = h.touch = false; h.last = null; }); }
  fly(dt, headL) {
    const f = this.flight; f.t = Math.min(f.T, f.t + dt); this.head.copy(f.from).addScaledVector(f.v, f.t); this.head.y -= G * f.t * f.t / 2;
    const off = this.world(headL, new V()).sub(this.pos); this.pos.copy(this.head).sub(off); this.vel.set(0, 0, 0); this.hist = []; this.grounded = this.swimming = false;
    if (f.t >= f.T) this.flight = null;
  }
  turn(a) {                          // turn on the spot, around your head
    const h = this.world(this.headLocal, new V()); this.yaw += a;
    this.pos.add(h.sub(this.world(this.headLocal, new V())));
    for (const x of this.hands) { x.last = null; x.held = false; }
  }
  // the floor under your body, if it is close, or null
  floor(head) { const a = head.clone(), b = new V(); a.y -= .35; return sweep(a, new V(0, -.9, 0), .15, b) && hit.n.y > .6 ? b.y - .15 : null; }
  // Arms that just hang down do not hold you up like stilts. Only a real push lifts you. `sink` is how far
  // the resting hand is under the floor. Hands on something higher than your feet still lift you, so you can climb up.
  rest(h, l, headL, head, cur, dt) {
    const rel = l.clone().sub(headL), v = rel.clone().sub(h.last ? h.rel : rel).divideScalar(dt); h.rel.copy(rel);
    const hanging = Math.hypot(rel.x, rel.z) < .36, fast = hanging ? -v.y : Math.max(-v.y, Math.hypot(v.x, v.z) * 1.3); h.push = fast > (hanging ? 2.6 : 1.6) ? .18 : h.push - dt;
    const under = h.last ? Math.max(0, h.last.y - cur.y) : 0; h.sink = Math.min(h.sink, under);
    if (h.push <= 0 && h.touch && !h.held && under > 0) { const f = this.floor(head); if (f !== null && Math.abs(h.last.y - HAND - f) < .2) h.sink = under; }
    cur.y += h.sink;
  }
  // headL: head position in the play space. handsL: two positions or null. grips: two booleans.
  update(dt, headL, handsL, grips) {
    this.headLocal = headL; this.bounced = false;
    if (this.flight) return this.fly(dt, headL);
    const start = this.pos.clone(), head = new V(), cur = new V(), res = new V(), delta = new V(), moves = [], held = [];
    this.vel.y -= G * dt;
    if (this.pull) this.vel.addScaledVector(this.pull, dt);
    this.pos.addScaledVector(this.vel, dt);
    this.world(headL, head);

    this.hands.forEach((h, i) => {
      const l = handsL[i]; h.tap = 0;
      if (!l) { h.last = null; h.touch = h.held = false; return; }
      h.speed.subVectors(l, h.last ? h.local : l).divideScalar(dt).applyAxisAngle(UP, this.yaw);
      h.local.copy(l); this.handWorld(i, head, l, cur);
      if (!h.last) { h.last = cur.clone(); h.sink = h.push = 0; h.rel.copy(l).sub(headL); }
      this.rest(h, l, headL, head, cur, dt);
      if (!grips[i]) h.held = false;
      else if (!h.held) {            // squeeze near a tree, rock or plank to hold on to it
        for (const p of [h.last, cur]) if (query(p, true) < HAND + .1 && hit.s.grab) { h.held = true; h.s = hit.s; h.last.copy(p).addScaledVector(hit.n, HAND - hit.d); h.tap = 1; break; }
      }
      if (h.held && h.s?.zip && !slide(h.s, h.last, dt)) { h.held = h.touch = false; return; }
      if (h.held) { held.push(h.last.clone().sub(cur)); h.touch = true; return; }
      delta.subVectors(cur, h.last); delta.y -= 2 * G * dt * dt;
      const was = h.touch; h.touch = false;
      if (sweep(h.last, delta, HAND, res)) {
        const slick = hit.s && hit.s.slick && hit.n.y < .5;
        if (!slick) { h.touch = true; if (!was) h.tap = Math.min(1, h.speed.length() / 4); if (!this.pull) moves.push((was ? h.last : res).clone().sub(cur)); }
      }
    });

    const use = held.length ? held : moves;
    if (use.length) {
      for (const m of use) this.pos.addScaledVector(m, 1 / use.length);
      this.vel.set(0, !held.length && this.hands.every(h => !h.touch || h.sink > 0) ? Math.max(-1.5, Math.min(0, this.vel.y)) : 0, 0); // resting hands let you sink back down
    }
    if (this.deskHold) { this.pos.copy(start); this.vel.set(0, 0, 0); if (this.deskShape?.zip) { cur.copy(this.head); if (slide(this.deskShape, cur, dt)) this.pos.add(cur.sub(this.head)); } }

    // keep head and body out of solids
    this.grounded = this.contact = false;
    for (let k = 0; k < 4; k++) {
      let any = false;
      for (const [off, r] of [[0, .2], [-.35, .22]]) {
        this.world(headL, head); head.y += off;
        const d = query(head) - r;
        if (d < .01) { this.contact = true; if (hit.n.y > .6) this.grounded = true; }
        if (d < 0) { any = true; this.pos.addScaledVector(hit.n, -d); const v = this.vel.dot(hit.n); if (hit.s?.bounce && hit.n.y > .5 && v < -1.5) { this.vel.y = hit.s.bounce; this.bounced = true; } else if (v < 0) this.vel.addScaledVector(hit.n, -v); }
      }
      if (!any) break;
    }
    this.world(headL, head);
    const R = Math.hypot(head.x, head.z);
    if (R > ARENA) { this.pos.x -= head.x * (1 - ARENA / R); this.pos.z -= head.z * (1 - ARENA / R); this.world(headL, head); }
    if (this.grounded && !use.length && !this.pull) { const f = Math.exp(-5 * dt); this.vel.x *= f; this.vel.z *= f; }

    // floating and swimming: push water back to go forward
    const w = waterAt(head); this.swimming = w !== null && head.y < w + .45;
    if (this.swimming && !held.length) {
      this.vel.y += G * dt * Math.min(1.8, Math.max(0, (w + .5 - head.y) / .25));
      this.vel.multiplyScalar(Math.exp(-1.6 * dt));
      this.hands.forEach((h, i) => { if (h.last && handsL[i] && h.last.y < w) this.vel.addScaledVector(h.speed, -2.2 * dt); });
    }

    // put the visible hands where they can really be
    this.hands.forEach((h, i) => {
      if (!handsL[i] || h.held) return;
      this.handWorld(i, head, handsL[i], cur); cur.y += h.sink;
      delta.subVectors(cur, h.last);
      if (sweep(h.last, delta, HAND, res)) { if (!(hit.s && hit.s.slick && hit.n.y < .5)) h.touch = true; else { delta.subVectors(cur, res); delta.addScaledVector(hit.n, -delta.dot(hit.n)); sweep(res.clone(), delta, HAND, res); } }
      h.last.copy(res);
      if (h.last.distanceTo(cur) > .9 && query(cur) > HAND) h.last.copy(cur); // stuck behind something
    });

    // let go while swinging and you keep the speed
    this.hist.push({ m: this.pos.clone().sub(start), dt });
    let T = 0; for (const x of this.hist) T += x.dt;
    while (T > .1 && this.hist.length > 1) T -= this.hist.shift().dt;
    if (use.length) {
      const v = new V(); for (const x of this.hist) v.add(x.m); v.divideScalar(T);
      if (v.length() > .4) this.vel.copy(v.multiplyScalar(1.15 * this.boost).clampLength(0, 7 * this.boost));
    }
    this.head.copy(head);
  }
}
