// Fish, and the fight between you and one on the line.
import { Vector3 as V } from 'three';
import { FISH } from './shared.js';
import { gild } from './extras.js';
import { ground, waterAt, query, inPond, LAND, CRATER } from './physics.js';

export { FISH };
export const LAIRS = [[-9, 8], [10, 4], [8, -9], [-3, -14]].map(([x, z]) => new V(x, 0, z));
export const lair = LAIRS[Math.random() * LAIRS.length | 0].clone();
export const moveLair = () => { const l = LAIRS.filter(p => p.distanceTo(lair) > 1); lair.copy(l[Math.random() * l.length | 0]); };
export const RODS = [
  { name: 'Twig Rod', cost: 0, power: 1, cast: 11 },
  { name: 'Bamboo Rod', cost: 120, power: 1.35, cast: 15 },
  { name: 'Ironwood Rod', cost: 500, power: 1.8, cast: 19 },
  { name: 'Coral Rod', cost: 1800, power: 2.1, cast: 22 },
  { name: 'Starfall Rod', cost: 6000, power: 2.5, cast: 26 },
];
const by = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
export const zoneOf = p => by(p, ...LAND.puddle.slice(0, 2), 6) ? 'puddle' : by(p, CRATER.x, CRATER.z, 7) ? 'ember' : by(p, 1, -107, 11) ? 'frost' : by(p, 68, 77, 9) ? 'ruins' : by(p, ...LAND.island.slice(0, 2), 24) ? 'island' : p.y < 2 && Math.hypot(p.x - lair.x, p.z - lair.z) < 1.7 ? 'flounder' : inPond(p.x, p.z) && p.y > 7 ? 'pond' : p.x < -50 ? 'cove' : p.x > 42 ? 'swamp' : p.z < -46 ? 'cave' : p.z < -16 && Math.abs(p.x) < 6 ? 'falls' : ground(p.x, p.z) < -2 ? 'deep' : 'shallow';
export const perks = { bait: 0, luck: 0, night: false, rain: 0, hook: null }; // what you've bought, and whether it's dark
export function pick(zone, rnd = Math.random) {
  if (perks.night && /shallow|deep|cove/.test(zone) && rnd() < .3) zone = 'night';
  const l = FISH.filter(f => f.zone === zone), x = rnd() ** (1 / (1 + (perks.luck + (perks.hook === 'fly' ? 3 : 0)) * .3));
  const f = l[l.length === 1 ? 0 : l.length === 2 ? (x < .7 ? 0 : 1) : x < .5 ? 0 : x < .82 ? 1 : 2];
  const k = rnd(), kg = f.kg[0] + (f.kg[1] - f.kg[0]) * k * k;
  return { ...f, kg, value: Math.max(1, Math.round(kg * f.price)) };
}

const h = new V();
export class Fishing {
  constructor(say) { this.say = say; this.bob = new V(); this.v = new V(); this.reset(); }
  reset() { this.state = 'idle'; this.fish = null; this.tension = 0; this.surge = 0; this.phase = 'calm'; this.left = null; }
  cast(tip, v) { this.reset(); this.state = 'flying'; this.bob.copy(tip); this.v.copy(v); this.say('cast'); }
  strike() {
    if (this.state !== 'bite') return;
    this.state = 'hooked'; this.fish = gild(pick(zoneOf(this.bob)), Math.random, (perks.rain ? 2 : 1) * (perks.hook === 'fly' ? 2 : 1)); this.phase = 'calm'; this.t = 1.5; this.tension = .15;
    this.say('hooked', this.fish);
  }
  // returns the pull on the player (or null). `firm` = holding on to something.
  update(dt, tip, reel, firm, rod, inWater) {
    if (this.state === 'idle') return null;
    const b = this.bob;
    if (this.state === 'flying') {
      this.v.y -= 9.8 * dt; b.addScaledVector(this.v, dt);
      const w = waterAt(b);
      if (w !== null && b.y <= w) { b.y = w; this.state = 'floating'; this.t = (2.5 + Math.random() * 5) * .78 ** perks.bait * (perks.rain ? .6 : 1) * (perks.hook === 'worm' ? .5 : 1); this.say('plop'); }
      else if (query(b) < .03 || Math.hypot(b.x, b.z) > 150) { this.reset(); this.say('miss'); }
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
    const f = this.fish, P = rod.power; this.left ??= f.sly ? 3 : f.drags || 0; // how many more times it must drag you before it is tired
    const sly = f.sly && this.left > 0, worn = f.sly && !this.left, str = f.str * (worn ? .5 : 1);
    if (this.t <= 0) {
      if (this.phase === 'calm') {
        if (f.pull && !worn && Math.random() < .7) { this.phase = 'warn'; this.t = f.sly ? 1.1 : 1.6; this.say('warn'); }
        else { this.phase = 'fight'; this.t = 1 + Math.random() * 1.5; this.say('fight'); }
      } else if (this.phase === 'warn') { this.phase = 'surge'; this.t = 2.2; this.say('surge'); }
      else { if (this.phase === 'surge' && this.left) { this.left--; this.say('tired', this.left); } else this.say('calm'); this.phase = 'calm'; this.t = sly ? 1.1 + Math.random() * .7 : 2 + Math.random() * 2; }
    }
    const wild = this.phase === 'fight' || this.phase === 'surge';
    if (wild) { slide(-(reel ? 0 : .9 * str) * dt); this.tension += (reel ? .6 * f.str * (f.sly ? 2.7 : 1) / P : -.35) * dt; }
    else { if (reel) slide(2.6 * P / Math.sqrt(str) * dt); this.tension += (sly && reel ? .62 / P : -.3) * dt; } // the flounder strains the line even when it rests
    if (this.left && dist < 4.5) slide(-4 * dt); // not tired yet: it bolts when it sees you, so a short cast is no trick
    this.tension = Math.max(0, this.tension);
    if (this.tension >= 1) { this.reset(); this.say('snap', f); return null; }
    if (f.pull && inWater && this.phase === 'surge') { this.reset(); this.say('yanked'); return null; }
    if (dist > 36) { this.reset(); this.say('far'); return null; }
    if (dist < 2.3 && !this.left) { this.reset(); this.say('caught', f); return null; }
    return this.phase === 'surge' && !firm ? h.clone().multiplyScalar(-f.pull).setY(3) : null;
  }
}
