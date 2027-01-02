// How a boss fights: when it opens up, what it throws and what your shots hit. No drawing in here, so it can be tested.
// Everybody's own game throws at its own player, so a slow connection never gets you hit by something you dodged.
import { Vector3 as V } from 'three';
export const SPOT = new V(3, 0, 0); // deep water, right in front of the dock
// body: balls that stop a shot [x, y, z, size], with z towards you. weak: the soft spot, only when it opens up
export const SHAPE = [
  { body: [[0, 1.7, 0, 2.2]], weak: [0, 1.5, 2.1, 1], does: ['spit', 'spit', 'wave'] },
  { body: [[0, 1.6, .2, 1.6], [-1.5, 1.6, 0, 1.3], [1.5, 1.6, 0, 1.3]], weak: [0, 1.5, 1.7, .9], does: ['wave', 'rain', 'wave'] },
  { body: [[0, 1.5, .2, 1.5], [0, 3.4, -.3, 1.6]], weak: [0, 1.9, 1.5, .9], does: ['rain', 'spit', 'rain'] },
  { body: [[0, 2.7, -.5, 3.1]], weak: [0, 2.3, 2.7, 1.25], does: ['spit', 'wave', 'rain', 'wave', 'spit', 'rain'] }, // the big one. It is faster than the others, and throws two things at a time once it is angry
];
const SPEED = 34, G = 9.8, dir = new V(), p = new V();
export const WAVE = 9, RATE = .2; // how fast a wave runs, and seconds between shots
export class Arena {
  constructor(on) { this.on = on; this.start(0); } // on(what, details): 'hurt' with points, 'ouch' with a direction, 'open', 'throw'
  start(kind) { this.kind = kind; this.shots = []; this.balls = []; this.drops = []; this.wave = 0; this.t = 0; this.turn = 0; this.open = 0; this.yaw = 0; this.up = 0; this.safe = 0; }
  // a spot on the boss, in the world
  spot([x, y, z], out) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return out.set(SPOT.x + x * c + z * s, y - (1 - this.up) * 6, SPOT.z - x * s + z * c); }
  fire(from, to, mine = true) { if (this.shots.length < 60) this.shots.push({ p: from.clone(), v: dir.copy(to).normalize().clone().multiplyScalar(SPEED), t: 0, mine }); }
  // up: 0 under water to 1. fight: is it throwing things at you? low: less than half its health. air: are you off the ground?
  update(dt, { up, fight, low, head, air }) {
    this.up = up; const S = SHAPE[this.kind], want = Math.atan2(head.x - SPOT.x, head.z - SPOT.z); this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * 1.5); this.safe -= dt;
    if (fight && up >= 1) { // waits, opens up, throws
      const big = this.kind === 3, rest = big ? (low ? .9 : 1.6) : low ? 1.3 : 2.3, long = big ? (low ? 1.3 : 1.6) : low ? 1.5 : 1.9; this.t += dt; const was = this.open; this.open = this.t > rest ? 1 : 0; if (this.open && !was) this.on('open', S.does[this.turn % S.does.length]);
      if (this.t > rest + long) { this.t = 0; this.open = 0; const a = S.does[this.turn++ % S.does.length]; this.on('throw', a); this.throw(a, head, low); if (low && this.kind === 3) this.throw(a === 'spit' ? 'rain' : 'spit', head, false); }
    } else this.open = this.t = 0;
    for (const s of this.shots) { // small steps, so that nothing is jumped over
      for (let i = 0; i < 3 && s.t < 2; i++) { s.p.addScaledVector(s.v, dt / 3); s.t += dt / 3; if (up < .6) continue; const hits = ([x, y, z, r]) => s.p.distanceTo(this.spot([x, y, z], p)) < r;
        if (this.open && hits(S.weak)) { s.t = 9; this.on('hurt', { pts: 3, at: s.p, mine: s.mine }); } else if (S.body.some(hits)) { s.t = 9; this.on('hurt', { pts: 1, at: s.p, mine: s.mine }); } }
    } this.shots = this.shots.filter(s => s.t < 2);
    const ouch = (x, z) => { if (!fight || this.safe > 0) return; this.safe = 2; dir.set(head.x - x, 0, head.z - z); if (dir.lengthSq() < .01) dir.set(0, 0, 1); this.on('ouch', dir.normalize().clone()); };
    for (const b of this.balls) { b.t += dt; if (b.t < 0) continue; b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); if (b.p.distanceTo(head) < .65 || b.p.distanceTo(p.copy(head).setY(head.y - .5)) < .6) { b.t = 9; ouch(SPOT.x, SPOT.z); } } this.balls = this.balls.filter(b => b.t < 2.6);
    for (const d of this.drops) { const was = d.t; d.t += dt; if (was < 1.5 && d.t >= 1.5) { this.on('land', d); if (Math.hypot(head.x - d.x, head.z - d.z) < 1.15 && Math.abs(head.y - .8 - d.y) < 1.6) ouch(d.x, d.z); } } this.drops = this.drops.filter(d => d.t < 1.7);
    if (this.wave) { const was = this.wave; this.wave += WAVE * dt; const r = Math.hypot(head.x - SPOT.x, head.z - SPOT.z); if (r >= was - .25 && r < this.wave + .25 && !air && head.y < 3) ouch(SPOT.x, SPOT.z); if (this.wave > 27) this.wave = 0; }
  }
  throw(a, head, low) {
    if (a === 'wave') this.wave = 2.5;
    if (a === 'spit') for (let i = 0; i < (low ? 4 : 3); i++) { const from = this.spot(SHAPE[this.kind].weak, new V()), T = 1.5, to = p.copy(head); to.x += i ? (Math.random() - .5) * 2.5 : 0; to.z += i ? (Math.random() - .5) * 2.5 : 0; to.y -= .3; const v = to.clone().sub(from).divideScalar(T); v.y += G * T / 2; this.balls.push({ p: from, v, t: -i * .3 }); }
    if (a === 'rain') for (let i = 0; i < (low ? 7 : 5); i++) { const r = i ? 1.2 + Math.random() * 3 : 0, b = Math.random() * 6.283; this.drops.push({ x: head.x + Math.cos(b) * r, z: head.z + Math.sin(b) * r, y: head.y - .8, t: -i * .12 }); }
  }
}
