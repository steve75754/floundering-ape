// Worms you dig up and fireflies you catch. One is used for every bite.
import * as THREE from 'three';
import { S, at, paint, merge, tube } from './surfaces.js';
const V = THREE.Vector3;
export const POCKET = 20, BAITS = { worm: ['worms', 'worm'], fly: ['flies', 'firefly'] }; // the most you can carry of each, and [where it is saved, its name]
export const has = (s, k) => !!BAITS[k] && s[BAITS[k][0]] > 0;
export const count = (s, k) => { const n = s[BAITS[k][0]]; return `${n} ${n === 1 ? BAITS[k][1] : k === 'fly' ? 'fireflies' : 'worms'}`; };
// what really goes on the hook: what you picked, or the other one when that ran out. 'none' stays none
export const onHook = s => s.hook === 'none' ? null : has(s, s.hook) ? s.hook : ['worm', 'fly'].find(k => has(s, k)) || null;
export const nextBait = s => { const l = ['worm', 'fly'].filter(k => has(s, k)).concat('none'); return l[(l.indexOf(onHook(s) || 'none') + 1) % l.length]; };
export const eat = s => { const k = onHook(s); if (k) s[BAITS[k][0]]--; return k; };
export const gain = (s, k, n) => { const f = BAITS[k][0], was = s[f]; s[f] = Math.min(POCKET, was + n); return s[f] - was; };

// three good hits on the same spot, and then that spot is empty for a while
export class Digger {
  constructor() { this.holes = []; this.n = 0; this.at = null; }
  strike(p) { if (this.holes.some(h => h.distanceTo(p) < 1.1)) return 'empty'; if (!this.at || this.at.distanceTo(p) > .9) { this.at = p.clone(); this.n = 0; } if (++this.n < 3) return 'hit'; this.holes.push(this.at); if (this.holes.length > 6) this.holes.shift(); this.at = null; this.n = 0; return 'done'; }
}
// where the shovel hangs: behind a shoulder. Everything is as the headset sees it. turn: which way the head looks, flat
const q = new V();
export const atBack = (head, hand, turn) => { q.subVectors(hand, head); const s = Math.sin(turn), c = Math.cos(turn), x = q.x * c - q.z * s, z = q.x * s + q.z * c; return z > .03 && z < .45 && Math.abs(x) < .42 && q.y > -.34 && q.y < .28; };

export const LENGTH = .82; // from your hand to the end of the blade
export const shovelParts = m => { const b = new THREE.BoxGeometry(.2, .03, .2, 2, 1, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setX(i, p.getX(i) * .55); const l = [paint('wood', tube([new V(0, 0, .2), new V(0, 0, -.62)], [.02, .02], 6, 1), 0x9a7a55), paint('wood', tube([new V(-.07, 0, .2), new V(.07, 0, .2)], [.02, .02], 6, 1), 0x6b4a32), paint('pebble', b, 0x7d878a, at(0, 0, -.72)), paint('pebble', new THREE.CylinderGeometry(.03, .03, .1, 6), 0x5f686b, at(0, 0, -.6, 1, 1, 1, Math.PI / 2))]; return m ? l.map(g => g.applyMatrix4(m)) : l; };
export const makeShovel = () => merge(shovelParts());
export const makeWorm = () => merge([paint('skin', tube([new V(0, 0, 0), new V(.018, -.03, 0), new V(-.014, -.06, .01), new V(.01, -.09, 0)], [.01, .012, .011, .006], 5, 2), 0xd07f72)]);
export const makeFly = () => merge([paint('bulb', S(1), 0xe8f07a, at(0, -.03, 0, .022), { fade: 0 })]);
