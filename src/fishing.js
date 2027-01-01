// Fish, and the fight between you and one on the line.
import { Vector3 as V } from 'three';
import { ground, waterAt, query, inPond } from './physics.js';

// pull > 0 means it drags you in unless you hold on to something
export const FISH = [
  { name: 'Pebble Minnow', c: 0xa9b7c0, len: .22, kg: [.1, .4], price: 12, str: .5, zone: 'shallow' },
  { name: 'Sunny Perch', c: 0xffc23d, len: .32, kg: [.3, 1.2], price: 10, str: .7, zone: 'shallow' },
  { name: 'Mud Whiskers', c: 0x8a6a4a, len: .5, kg: [1, 4], price: 7, str: .9, zone: 'shallow' },
  { name: 'Silver Dart', c: 0xd8e6ee, len: .5, kg: [1, 3], price: 12, str: .9, zone: 'deep' },
  { name: 'Striped Bruiser', c: 0x4f9d5d, len: 1.1, kg: [8, 20], price: 6, str: 1.2, pull: 13, zone: 'deep' },
  { name: 'Old Mossback', c: 0x3f6b57, len: 1.7, kg: [30, 70], price: 4, str: 1.5, pull: 18, zone: 'deep' },
  { name: 'Rainbow Leaper', c: 0xff6f91, len: .6, kg: [2, 5], price: 18, str: 1, zone: 'falls' },
  { name: 'Moonfin', c: 0x9f8bff, len: .6, kg: [2, 6], price: 35, str: 1.1, zone: 'pond' },
  { name: 'The Golden King', c: 0xffb300, len: 1.5, kg: [25, 50], price: 20, str: 1.5, pull: 18, zone: 'pond' },
  // sly: lies hidden on the lake bed, bites fast, rests little and gives a shorter warning
  { name: 'The Phantom Flounder', c: 0xa98d5c, len: 1.3, kg: [12, 18], price: 50, str: 1.9, pull: 21, sly: true, zone: 'flounder' },
];
export const LAIRS = [[-9, 8], [10, 4], [8, -9], [-3, -14]].map(([x, z]) => new V(x, 0, z));
export const lair = LAIRS[Math.random() * LAIRS.length | 0].clone();
export const moveLair = () => { const l = LAIRS.filter(p => p.distanceTo(lair) > 1); lair.copy(l[Math.random() * l.length | 0]); };
export const RODS = [
  { name: 'Twig Rod', cost: 0, power: 1, cast: 11 },
  { name: 'Bamboo Rod', cost: 120, power: 1.35, cast: 15 },
  { name: 'Ironwood Rod', cost: 500, power: 1.8, cast: 19 },
];
export const zoneOf = p => p.y < 2 && Math.hypot(p.x - lair.x, p.z - lair.z) < 1.7 ? 'flounder' : inPond(p.x, p.z) && p.y > 7 ? 'pond' : p.z < -16 && Math.abs(p.x) < 6 ? 'falls' : ground(p.x, p.z) < -2 ? 'deep' : 'shallow';
export function pick(zone, rnd = Math.random) {
  const l = FISH.filter(f => f.zone === zone), x = rnd();
  const f = l[l.length === 1 ? 0 : l.length === 2 ? (x < .7 ? 0 : 1) : x < .5 ? 0 : x < .82 ? 1 : 2];
  const k = rnd(), kg = f.kg[0] + (f.kg[1] - f.kg[0]) * k * k;
  return { ...f, kg, value: Math.max(1, Math.round(kg * f.price)) };
}

const h = new V();
export class Fishing {
  constructor(say) { this.say = say; this.bob = new V(); this.v = new V(); this.reset(); }
  reset() { this.state = 'idle'; this.fish = null; this.tension = 0; this.surge = 0; this.phase = 'calm'; }
  cast(tip, v) { this.reset(); this.state = 'flying'; this.bob.copy(tip); this.v.copy(v); this.say('cast'); }
  strike() {
    if (this.state !== 'bite') return;
    this.state = 'hooked'; this.fish = pick(zoneOf(this.bob)); this.phase = 'calm'; this.t = 1.5; this.tension = .15;
    this.say('hooked', this.fish);
  }
  // returns the pull on the player (or null). `firm` = holding on to something.
  update(dt, tip, reel, firm, rod, inWater) {
    if (this.state === 'idle') return null;
    const b = this.bob;
    if (this.state === 'flying') {
      this.v.y -= 9.8 * dt; b.addScaledVector(this.v, dt);
      const w = waterAt(b);
      if (w !== null && b.y <= w) { b.y = w; this.state = 'floating'; this.t = 2.5 + Math.random() * 5; this.say('plop'); }
      else if (query(b) < .03 || Math.hypot(b.x, b.z) > 60) { this.reset(); this.say('miss'); }
      return null;
    }
    h.subVectors(tip, b); h.y = 0; const dist = h.length(); h.normalize();
    const slide = s => { const x = b.x + h.x * s, z = b.z + h.z * s; if (s > 0 || waterAt(h.clone().set(x, b.y, z)) !== null) { b.x = x; b.z = z; } };
    this.t -= dt; this.dist = dist;
    if (this.state !== 'hooked') {
      if (reel) { slide(1.5 * dt); if (dist < 1.5) { this.reset(); this.say('in'); return null; } }
      if (dist > 34) { this.reset(); this.say('far'); return null; }
      if (this.t <= 0) {
        if (this.state === 'floating') { if (waterAt(b) === null) { this.reset(); this.say('in'); return null; } this.state = 'bite'; this.t = zoneOf(b) === 'flounder' ? .9 : 1.8; this.say('bite'); }
        else { this.state = 'floating'; this.t = 3 + Math.random() * 5; this.say('gone'); }
      }
      return null;
    }
    const f = this.fish, P = rod.power;
    if (this.t <= 0) {
      if (this.phase === 'calm') {
        if (f.pull && Math.random() < .7) { this.phase = 'warn'; this.t = f.sly ? 1.1 : 1.6; this.say('warn'); }
        else { this.phase = 'fight'; this.t = 1 + Math.random() * 1.5; this.say('fight'); }
      } else if (this.phase === 'warn') { this.phase = 'surge'; this.t = 2.2; this.say('surge'); }
      else { this.phase = 'calm'; this.t = f.sly ? 1.1 + Math.random() * .7 : 2 + Math.random() * 2; this.say('calm'); }
    }
    const wild = this.phase === 'fight' || this.phase === 'surge';
    if (wild) { slide(-(reel ? 0 : .9 * f.str) * dt); this.tension += (reel ? .6 * f.str * (f.sly ? 2.7 : 1) / P : -.35) * dt; }
    else { if (reel) slide(2.6 * P / Math.sqrt(f.str) * dt); this.tension += (f.sly && reel ? .62 / P : -.3) * dt; } // the flounder strains the line even when it rests
    this.tension = Math.max(0, this.tension);
    if (this.tension >= 1) { this.reset(); this.say('snap'); return null; }
    if (f.pull && inWater && this.phase === 'surge') { this.reset(); this.say('yanked'); return null; }
    if (dist > 36) { this.reset(); this.say('far'); return null; }
    if (dist < 2.3) { this.reset(); this.say('caught', f); return null; }
    return this.phase === 'surge' && !firm ? h.clone().multiplyScalar(-f.pull).setY(3) : null;
  }
}
