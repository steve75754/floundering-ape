// BE THE MONSTER: how the swamp monster looks, the lantern everybody else has, and what is left of you when it gets you.
import * as THREE from 'three';
import { S, paint, at, tube, merge } from './surfaces.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), BONE = 0xcfc39a, DARK = 0x2b3320, WEED = [0x4d6a2c, 0x5f7a34, 0x3a5526];
export const SLIME = 0x465a30, LAMPS = { ape: 1, beast: .45 };
// stands on y = 0 and looks along +z, like makeMonkey()
export function makeBeast() {
  const l = [], s = (k, c, x, y, z, a, b = a, d = a) => l.push(paint(k, S(a > .1 ? 2 : 1), c, at(x, y, z, a, b, d)));
  s('fur', SLIME, 0, .62, -.06, .36, .44, .31); s('fur', DARK, 0, .55, .1, .25, .32, .2); s('fur', SLIME, 0, 1, -.2, .45, .27, .29);
  s('fur', SLIME, 0, 1.16, .16, .27, .22, .24); s('fur', DARK, 0, 1, .25, .2, .09, .18); l.push(paint('wet', new THREE.BoxGeometry(.27, .07, .1), 0x3a0e0c, at(0, 1.045, .36)));
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .046; l.push(paint('wet', new THREE.ConeGeometry(.018, .07, 4), BONE, at(x, 1.065, .415, 1, 1, 1, Math.PI)), paint('wet', new THREE.ConeGeometry(.018, .06, 4), BONE, at(x + .02, 1.015, .405))); }
  for (const k of [-1, 1]) { l.push(paint('bulb', new THREE.BoxGeometry(.075, .04, .02), 0xffd040, at(k * .1, 1.2, .385, 1, 1, 1, 0, 0, k * .35)), paint('fur', tube([v3(k * .17, .4, 0), v3(k * .22, .2, .05), v3(k * .2, .04, .05)], [.14, .12, .13], 7), SLIME)); s('fur', DARK, k * .2, .05, .12, .13, .06, .18); }
  // weeds hanging off the back, the head and the belly, and reeds growing out of it
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = i < 14 ? .42 : .25, y = i < 14 ? 1.05 - (i % 3) * .06 : 1.3, x = Math.sin(a) * r, z = (i < 14 ? -.18 : .14) + Math.cos(a) * r * .7, n = .3 + (i * 7 % 5) * .08; if (i >= 14 && z > .2) continue; l.push(paint('grass', new THREE.BoxGeometry(.055, n, .018), WEED[i % 3], at(x, y - n / 2, z, 1, 1, 1, 0, a, Math.sin(i * 5) * .15))); }
  for (const [x, z, h] of [[-.2, -.28, .34], [.1, -.34, .44], [.26, -.2, .27]]) l.push(paint('grass', new THREE.BoxGeometry(.03, h, .03), WEED[1], at(x, 1.2 + h / 2, z, 1, 1, 1, -.2, 0, -x * .6)));
  return merge(l);
}
// put on a hand: long claws
export const makeClaws = () => merge([-1.5, -.5, .5, 1.5].map(f => paint('wet', new THREE.ConeGeometry(.013, .1, 4), BONE, at(f * .032, -.02, -.165, 1, 1, 1, -Math.PI / 2 - .3))));
export const makeLantern = () => merge([paint('wood', new THREE.BoxGeometry(.11, .02, .11), 0x4a3a2a, at(0, .08, 0)), paint('wood', new THREE.BoxGeometry(.11, .02, .11), 0x4a3a2a, at(0, -.08, 0)), paint('glow', new THREE.BoxGeometry(.075, .14, .075), 0xffc860)]);

// What flies around after a rip: little blocks, all drawn in one go. Without blood it is only mud and weeds.
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color();
const LAST = 7, PARTS = [[.3, .26, .28], [.3, .34, .24], [.12, .12, .36], [.12, .12, .36], [.13, .13, .28], [.13, .13, .28]];
export class Gore {
  constructor(count = 120) {
    const cube = merge([paint('wet', new THREE.BoxGeometry(1, 1, 1), 0xffffff, null, { fade: 0 })]).children[0]; this.mesh = new THREE.InstancedMesh(cube.geometry, cube.material, count); this.mesh.frustumCulled = false; this.mesh.visible = false; this.next = this.live = 0;
    this.bits = Array.from({ length: count }, (_, i) => { this.mesh.setMatrixAt(i, HIDE); this.mesh.setColorAt(i, col.set(0xffffff)); return { t: 0, p: new V(), v: new V(), r: new V(), s: new V() }; });
  }
  // at: the head of whoever got ripped. floor: how high the ground is there
  make(head, floor, fur, blood) {
    for (let n = 0; n < 34; n++) {
      const i = this.next++ % this.bits.length, b = this.bits[i], a = Math.random() * 6.28, part = PARTS[n], out = part ? .8 + Math.random() * 1.3 : .4 + Math.random() * 2, z = .035 + Math.random() * .05;
      b.t = LAST; b.y = floor; b.down = false; b.red = !part && blood; b.p.set(head.x, head.y - (part ? [.0, .4, .35, .35, .7, .7][n] : Math.random() * .6), head.z); b.v.set(Math.cos(a) * out, 1.2 + Math.random() * 2.6, Math.sin(a) * out); b.r.set(Math.random() * 6, Math.random() * 6, 0); part ? b.s.set(...part) : b.s.setScalar(z);
      this.mesh.setColorAt(i, part ? col.set(fur) : col.set(blood ? n % 3 ? 0x8a1410 : 0x5c0c0a : WEED[n % 3]));
    }
    this.mesh.instanceColor.needsUpdate = true; this.live = LAST; this.mesh.visible = true;
  }
  update(dt) {
    if (!this.mesh.visible) return; this.live -= dt;
    this.bits.forEach((b, i) => {
      if (b.t > 0) { b.t -= dt; if (!b.down) { b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); b.r.x += dt * 7; const h = b.y + b.s.y / 2; if (b.p.y < h && b.v.y < 0) { b.down = true; b.r.x = 0; if (b.red) b.s.set(b.s.x * 2.6, .012, b.s.z * 2.6); b.p.y = b.y + b.s.y / 2 + .004 + i % 7 * .001; } } }
      this.mesh.setMatrixAt(i, b.t > 0 ? m4.compose(b.p, q.setFromEuler(e.set(b.r.x, b.r.y, 0, 'YXZ')), s.copy(b.s).multiplyScalar(Math.min(1, b.t))) : HIDE);
    });
    this.mesh.instanceMatrix.needsUpdate = true; if (this.live <= 0) this.mesh.visible = false;
  }
}
