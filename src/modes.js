// Game modes: fishing derby, ring race and two kinds of tag. No drawing in here, so it can be tested.
import { Vector3 as V } from 'three';
import { query, hit, ground, G } from './physics.js';
import { pick } from './fishing.js';
import { RINGS, LAP } from './shared.js';

export { RINGS, LAP };
export const LAPS = [[150, 'Gold', 300], [200, 'Silver', 180], [270, 'Bronze', 100]];
export const MEDALS = [[60, 'Gold', 150], [85, 'Silver', 80], [120, 'Bronze', 40]];
export const GREEN = new V(0, 0, 50), GREEN_R = 23;  // where tag is played
const RIVALS = ['Bongo', 'Tilly', 'Mango'];

export class Bot {
  constructor(name, x, z, it) { this.name = name; this.pos = new V(x, ground(x, z) + .5, z); this.vel = new V(); this.it = it; this.wait = Math.random() * .5; this.yaw = 0; this.out = false; this.air = 0; }
  // `threat` is who to run from or run after
  update(dt, threat) {
    this.vel.y -= G * dt; this.pos.addScaledVector(this.vel, dt); let floor = false;
    for (let k = 0; k < 2; k++) { const d = query(this.pos) - .35; if (d > .02) break; if (hit.n.y > .5) floor = true; this.pos.addScaledVector(hit.n, Math.max(0, -d)); const v = this.vel.dot(hit.n); if (v < 0) this.vel.addScaledVector(hit.n, -v); }
    this.air = floor ? 0 : this.air + dt;
    if (!floor) return; this.vel.x *= .7; this.vel.z *= .7; if ((this.wait -= dt) > 0 || this.out) return;
    let best = -1e9, bx = 0, bz = 0; const p = new V(), now = this.pos.distanceTo(threat);
    for (let i = 0; i < 12; i++) {       // look at twelve directions and hop the best way
      const a = i * .5236 + Math.random() * .4, x = Math.cos(a), z = Math.sin(a); p.set(this.pos.x + x * 2.6, 0, this.pos.z + z * 2.6); p.y = ground(p.x, p.z) + .5; let s = (p.distanceTo(threat) - now) * (this.it ? -1 : now < 9 ? 1 : .15) + Math.random() * .8;
      if (p.y < .7) s -= 9; if (query(p) < .3) s -= 4; p.x = this.pos.x + x * 1.2; p.z = this.pos.z + z * 1.2; if (query(p) < .25) s -= 4; const r = Math.hypot(this.pos.x + x * 2.6 - GREEN.x, this.pos.z + z * 2.6 - GREEN.z); if (r > GREEN_R) s -= (r - GREEN_R) * 3; if (s > best) { best = s; bx = x; bz = z; }
    }
    const sp = this.it ? 3.9 : now < 9 ? 3.5 : 2.2; this.vel.set(bx * sp, 3.1, bz * sp); this.yaw = Math.atan2(bx, bz); this.wait = .05 + Math.random() * .12;
  }
}

export class Modes {
  // say(text, seconds), win(coins), sound(name), best: saved records
  constructor({ say, win, sound, best }) { Object.assign(this, { say, win, sound, best }); this.name = null; this.bots = []; }
  start(name) {
    this.stop(true); this.name = name; this.t = 0; this.count = 3; this.score = 0; this.ring = 0; this.bots = []; this.fish = []; this.spot = null; this.rings = name === 'lap' ? LAP : RINGS;
    if (name === 'derby') { this.rivals = RIVALS.map(n => ({ n, s: 0, t: 8 + Math.random() * 10 })); this.say('Derby! Catch the most valuable fish in 3 minutes', 4); this.count = 0; }
    if (name === 'race') this.say('Ring race! Go through every ring', 3);
    if (name === 'lap') this.say('The Big Lap! All the way around the map', 3);
    if (name === 'lava') { this.lava = .2; this.say('The lava is rising! Climb!', 4); }
    if (name === 'grab') { this.say('Grab every banana you can! 75 seconds', 4); this.move(); }
    if (name === 'frenzy') this.say('Fish are jumping at you! Slap them!', 4);
    if (name === 'hunt') { this.say("You're it! Tag all four monkeys", 3); this.bots = [0, 1, 2, 3].map(i => new Bot(['Tilly', 'Mango', 'Pip', 'Coco'][i], -4.5 + i * 3, 58 + (i % 2) * 3, false)); }
    if (name === 'run') { this.say("Run! Don't let them tag you", 3); this.bots = [0, 1, 2].map(i => new Bot(['Tilly', 'Mango', 'Pip'][i], -3 + i * 3, 64, true)); }
  }
  // a new place for the banana: open ground or a roof in the village, never too close to the last one
  move() { const p = new V(); for (let k = 0; k < 300; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 22, x = Math.cos(a) * r, z = 50 + Math.sin(a) * r; p.set(x, 14, z); let y = ground(x, z); if (y < .6) continue; while (p.y > y && query(p) > .12) p.y -= .1; if (p.y > 8.5) continue; p.y += .9 + Math.random() * .7; if (query(p) < .45 || (this.spot && p.distanceTo(this.spot) < 7)) continue; this.spot = p; return; } }
  stop(quiet) { if (this.name && !quiet) this.say('Game stopped'); this.name = null; this.bots = []; this.fish = []; }
  end(text, coins) { this.name = null; this.bots = []; this.fish = []; this.say(text + (coins ? ` +${coins} fish bits` : ''), 6); if (coins) this.win(coins); this.sound(coins ? 'win' : 'snap'); }
  record(k, v, low) { const b = this.best[k]; if (b === undefined || (low ? v < b : v > b)) { this.best[k] = v; return b !== undefined; } return false; }
  caught(f) { if (this.name === 'derby') this.score += f.value; }
  update(dt, head, hands) {
    if (!this.name) return;
    if (this.count > 0) { const c = Math.ceil(this.count); this.count -= dt; if (Math.ceil(this.count) !== c) { this.sound('count'); if (this.count <= 0) this.say('GO!', 1); } if (this.name === 'run') this.bots.forEach(b => b.wait = .3); return; }
    this.t += dt;
    if (this.name === 'derby') {
      for (const r of this.rivals) if ((r.t -= dt) < 0) { r.t = 9 + Math.random() * 14; const f = pick(Math.random() < .5 ? 'shallow' : 'deep'); r.s += Math.min(70, f.value); }
      if (this.t > 180) { const place = 1 + this.rivals.filter(r => r.s > this.score).length, pay = [0, 200, 90, 40, 0][place]; this.record('derby', this.score); this.end(`Derby over! You came ${['', 'first', 'second', 'third', 'fourth'][place]} with ${this.score}.`, this.score ? pay : 0); }
    } else if (this.name === 'lava') {
      this.lava += dt * Math.min(.2, .08 + this.t * .002); if (head.y < this.lava + .35) { const rec = this.record('lava', Math.round(this.t)); this.end(`The lava got you after ${this.t.toFixed(0)} seconds.${rec ? ' New record!' : ''}`, Math.round(this.t * .8)); }
      else if (this.t > 75) { this.record('lava', 75); this.end('You beat the lava!', 150); }
    } else if (this.name === 'grab') {
      if (this.spot && [head, ...hands].some((p, k) => p.distanceTo(this.spot) < (k ? .4 : .75))) { this.score++; this.sound('banana'); this.move(); }
      if (this.t > 75) { const rec = this.record('grab', this.score); this.end(`Time! ${this.score} bananas.${rec ? ' New record!' : ''}`, this.score * 8); }
    } else if (this.name === 'frenzy') {
      // each fish starts low, a few steps away, and flies at your chest
      if (this.t < 58 && (this.wait = (this.wait || 0) - dt) < 0) { this.wait = Math.max(.45, 1.3 - this.t * .015); const a = Math.random() * 6.283, p = new V(head.x + Math.cos(a) * 4, head.y - .8, head.z + Math.sin(a) * 4), T = 1.15, v = new V(head.x - p.x + (Math.random() - .5) * .5, head.y - .15 - p.y, head.z - p.z + (Math.random() - .5) * .5).divideScalar(T); v.y += G * T / 2; this.fish.push({ p, v, t: 0, hit: false, k: Math.random() * 5 | 0 }); }
      const fast = hands.filter((h, i) => this.was?.[i] && this.was[i].distanceTo(h) / dt > 1.2); this.was = hands.map(h => h.clone()); // only a real slap counts
      for (const f of this.fish) { f.t += dt; f.v.y -= G * dt; f.p.addScaledVector(f.v, dt); const h = !f.hit && fast.find(h => h.distanceTo(f.p) < .3); if (h) { f.hit = true; this.score++; this.sound('tag'); f.v.subVectors(f.p, head).setY(0).normalize().multiplyScalar(6).setY(4); } } this.fish = this.fish.filter(f => f.t < 2.2);
      if (this.t > 60) { const rec = this.record('frenzy', this.score); this.end(`Time! You slapped ${this.score} fish.${rec ? ' New record!' : ''}`, Math.min(200, this.score * 4)); }
    } else if (this.name === 'race' || this.name === 'lap') {
      const [x, z] = this.rings[this.ring], lap = this.name === 'lap'; if (Math.hypot(head.x - x, head.z - z) < 1.9 && Math.abs(head.y - ground(x, z) - 1.2) < 2.6) { this.sound('ring'); if (++this.ring === this.rings.length) { const t = this.t, m = (lap ? LAPS : MEDALS).find(m => t <= m[0]), rec = this.record(this.name, +t.toFixed(1), true); this.end(`${t.toFixed(1)} seconds! ${m ? m[1] + ' medal.' : ''}${rec ? ' New record!' : ''}`, m ? m[2] : lap ? 50 : 15); } }
      else if (this.t > (lap ? 900 : 300)) this.end('Out of time', 0);
    } else {
      const pts = [head, ...hands];
      this.bots.forEach((b, i) => {
        if (b.out) { b.update(dt, head); return; } if (this.name === 'run' && this.t < i * 15) { b.wait = .1; } b.update(dt, head); const d = b.pos.distanceTo(head);
        if (this.name === 'hunt' && (d < .85 || pts.some((p, k) => k && b.pos.distanceTo(p) < .55))) { b.out = true; b.vel.set(0, 3, 0); this.sound('tag'); const left = this.bots.filter(b => !b.out).length; if (left) this.say(`Tagged ${b.name}! ${left} to go`, 2); }
        else if (this.name === 'run' && d < .75 && this.t > 1) this.caughtBy = b.name;
      });
      if (this.name === 'hunt') { if (this.bots.every(b => b.out)) { const rec = this.record('hunt', +this.t.toFixed(1), true); this.end(`You got everyone in ${this.t.toFixed(0)} seconds!${rec ? ' New record!' : ''}`, this.t < 45 ? 120 : 70); } else if (this.t > 120) this.end('Time is up! They got away', 0); }
      else if (this.caughtBy) { const n = this.caughtBy; this.caughtBy = null; this.record('run', Math.round(this.t)); this.end(`${n} tagged you after ${this.t.toFixed(0)} seconds`, Math.round(this.t / 4)); }
      else if (this.t > 75) { this.record('run', 75); this.end('You got away from everyone!', 120); }
    }
  }
  status() {                              // the little scoreboard
    if (!this.name) return null; if (this.count > 0) return [String(Math.ceil(this.count)), 'Get ready']; const mm = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
    if (this.name === 'derby') return [`${mm(180 - this.t)}   You ${this.score}`, this.rivals.map(r => `${r.n} ${r.s}`).join('   ')];
    if (this.name === 'race' || this.name === 'lap') return [`${Math.floor(this.t)} s`, `Ring ${this.ring + 1} of ${this.rings.length}`];
    if (this.name === 'lava') return [mm(75 - this.t), 'Get higher!']; if (this.name === 'grab') return [mm(75 - this.t), `${this.score} bananas`]; if (this.name === 'frenzy') return [mm(60 - this.t), `${this.score} fish slapped`];
    if (this.name === 'hunt') return [mm(120 - this.t), `${this.bots.filter(b => b.out).length} of 4 tagged`]; return [mm(75 - this.t), 'Stay away from them!'];
  }
}
