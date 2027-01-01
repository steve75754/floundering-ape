// Arm-swing movement and collisions. No rendering in here, so it can be tested on its own.
import { Vector3 as V } from 'three';

export const SHAPES = [];           // things you can bump into, push off and (if grab) hold
export const box = (cx, cy, cz, sx, sy, sz, o = {}) => SHAPES.push({ t: 'box', c: new V(cx, cy, cz), h: new V(sx / 2, sy / 2, sz / 2), R: Math.hypot(sx, sy, sz) / 2, grab: true, ...o });
export const capsule = (a, b, r, o = {}) => SHAPES.push({ t: 'cap', a, b, r, c: a.clone().lerp(b, .5), R: a.distanceTo(b) / 2 + r, grab: true, ...o });
export const ball = (x, y, z, r, o = {}) => SHAPES.push({ t: 'ball', c: new V(x, y, z), r, R: r, grab: true, ...o });

// ---------- the ground ----------
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function shore(x, z) {       // distance from the lake's centre to its shoreline, in this direction
  const a = Math.atan2(z, x), d = a + Math.PI / 2;
  return 17 + 2 * Math.sin(3 * a) + 1.5 * Math.sin(5 * a + 1) + 6 * Math.exp(-((d / .2) ** 2));
}
export function ground(x, z) {
  const r = Math.hypot(x, z), t = r - shore(x, z);
  let y;
  if (t < 0) y = Math.max(-4, t * .35);
  else y = Math.min(t, 4) * .14 + smooth(2, 9, t) * (.5 + .35 * Math.sin(x * .33) * Math.cos(z * .29)) + smooth(30, 46, r) * 5 * smooth(-16, 0, z);
  const i = Math.hypot(x + 4, z + 5);
  if (i < 9) y = Math.max(y, 1.1 - i * i * .09); // the island
  return y;
}
export const ARENA = 43;

// ---------- water ----------
export const POND = { x0: -5, x1: 5, z0: -38, z1: -29, y: 8.85 };
export const inPond = (x, z) => (x > POND.x0 && x < POND.x1 && z > POND.z0 && z < POND.z1) || (Math.abs(x) < 2.2 && z >= POND.z1 && z < -23); // pond, and the stream to the falls
export function waterAt(p) {        // surface height of the water at p, or null
  if (inPond(p.x, p.z) && p.y > 7) return POND.y;
  if (p.z > -23 && p.y < 2 && ground(p.x, p.z) < 0) return 0;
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
      q.subVectors(p, s.c);
      const ax = Math.abs(q.x) - s.h.x, ay = Math.abs(q.y) - s.h.y, az = Math.abs(q.z) - s.h.z;
      const sx = Math.sign(q.x) || 1, sy = Math.sign(q.y) || 1, sz = Math.sign(q.z) || 1;
      if (ax > 0 || ay > 0 || az > 0) {
        const x = Math.max(ax, 0), y = Math.max(ay, 0), z = Math.max(az, 0);
        d = Math.hypot(x, y, z); nx = x / d * sx; ny = y / d * sy; nz = z / d * sz;
      } else { d = Math.max(ax, ay, az); nx = ny = nz = 0; if (d === ay) ny = sy; else if (d === ax) nx = sx; else nz = sz; }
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
const MAXARM = 1.3, UP = new V(0, 1, 0);

export class Mover {
  constructor() {
    this.pos = new V(); this.yaw = 0; this.vel = new V(); this.head = new V();
    this.hands = [0, 1].map(() => ({ last: null, local: new V(), touch: false, held: false, speed: new V(), tap: 0 }));
    this.hist = []; this.pull = null; this.grounded = false; this.contact = false; this.swimming = false;
  }
  world(l, out) { return out.copy(l).applyAxisAngle(UP, this.yaw).add(this.pos); }
  handWorld(i, head, l, out) {
    this.world(l, out); ab.subVectors(out, head);
    if (ab.length() > MAXARM) out.copy(head).add(ab.setLength(MAXARM));
    return out;
  }
  get holding() { return this.hands.some(h => h.held) || this.deskHold; }
  turn(a) {                          // turn on the spot, around your head
    const h = this.world(this.headLocal, new V()); this.yaw += a;
    this.pos.add(h.sub(this.world(this.headLocal, new V())));
    for (const x of this.hands) { x.last = null; x.held = false; }
  }
  // headL: head position in the play space. handsL: two positions or null. grips: two booleans.
  update(dt, headL, handsL, grips) {
    this.headLocal = headL;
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
      if (!h.last) h.last = cur.clone();
      if (!grips[i]) h.held = false;
      else if (!h.held) {            // squeeze near a tree, rock or plank to hold on to it
        for (const p of [h.last, cur]) if (query(p, true) < HAND + .1 && hit.s.grab) { h.held = true; h.last.copy(p).addScaledVector(hit.n, HAND - hit.d); h.tap = 1; break; }
      }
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
      this.vel.set(0, 0, 0);
    }
    if (this.deskHold) { this.pos.copy(start); this.vel.set(0, 0, 0); }

    // keep head and body out of solids
    this.grounded = this.contact = false;
    for (let k = 0; k < 4; k++) {
      let any = false;
      for (const [off, r] of [[0, .2], [-.35, .22]]) {
        this.world(headL, head); head.y += off;
        const d = query(head) - r;
        if (d < .01) { this.contact = true; if (hit.n.y > .6) this.grounded = true; }
        if (d < 0) { any = true; this.pos.addScaledVector(hit.n, -d); const v = this.vel.dot(hit.n); if (v < 0) this.vel.addScaledVector(hit.n, -v); }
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
      this.handWorld(i, head, handsL[i], cur);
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
      if (v.length() > .4) this.vel.copy(v.multiplyScalar(1.15).clampLength(0, 7));
    }
    this.head.copy(head);
  }
}
