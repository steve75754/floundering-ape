// The fun part of rule 7: blocky splashes, and a hat that flies off and floats.
import * as THREE from 'three';
const V = THREE.Vector3, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new V(), rel = new V(), ZERO = new V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

// all the splashes in the game are one mesh of little cubes, so they are drawn in one go
export class Splash {
  constructor(cube, count = 130) {
    this.mesh = new THREE.InstancedMesh(cube.geometry, cube.material, count); this.mesh.frustumCulled = false; this.mesh.visible = false; this.next = 0; this.live = 0;
    this.bits = Array.from({ length: count }, (_, i) => { this.mesh.setMatrixAt(i, HIDE); return { t: 0, p: new V(), v: new V(), r: new V(), size: 0, y: 0 }; });
  }
  // at: a point on the water. big: 1 for somebody who was shoved in, less for a small one
  make(at, big = 1) {
    for (let n = Math.round(60 * big); n > 0; n--) {
      const b = this.bits[this.next++ % this.bits.length], a = Math.random() * 6.28, out = (.4 + Math.random() * 1.5) * (.5 + big / 2), d = Math.random() * .45;
      b.t = 2; b.y = at.y - .15; b.p.set(at.x + Math.cos(a) * d, at.y, at.z + Math.sin(a) * d); b.v.set(Math.cos(a) * out, (1.2 + Math.random() * 4) * (.45 + big * .55), Math.sin(a) * out); b.r.set(Math.random() * 6, Math.random() * 6, 0); b.size = (.08 + Math.random() * .17) * (.5 + big * .5);
    }
    this.live = 2; this.mesh.visible = true;
  }
  update(dt) {
    if (!this.mesh.visible) return; this.live -= dt;
    this.bits.forEach((b, i) => {
      if (b.t > 0) { b.t -= dt; b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.y && b.v.y < 0) b.t = 0; b.r.x += dt * 4; }
      this.mesh.setMatrixAt(i, b.t > 0 ? m4.compose(b.p, q.setFromEuler(e.set(b.r.x, b.r.y, 0)), s.setScalar(b.size)) : HIDE);
    });
    this.mesh.instanceMatrix.needsUpdate = true; if (this.live <= 0) this.mesh.visible = false;
  }
}

// one hat that can be knocked off. world: { water(p), solid(p) }: the water's height at p or null, and how far p is from something solid
export class Hat {
  constructor(mesh, world) { this.root = new THREE.Group(); mesh.position.y = -.2; this.root.add(mesh); this.root.visible = false; this.world = world; this.v = new V(); this.t = 0; }
  get off() { return this.t > 0; }
  fly(head, dir) { if (this.off) return; this.t = 9; this.rest = null; this.root.visible = true; this.root.position.copy(head); this.root.position.y += .18; this.root.rotation.set(0, 0, 0); this.v.copy(dir).multiplyScalar(1.5); this.v.y = 4; }
  update(dt) {
    if (!this.off) return; if ((this.t -= dt) <= 0) { this.root.visible = false; return; }
    const p = this.root.position, r = this.root.rotation;
    if (this.rest !== null) { r.x *= 1 - Math.min(1, dt * 6); r.z = this.wet ? Math.sin(this.t * 2) * .09 : r.z * (1 - Math.min(1, dt * 6)); if (this.wet) { p.y = this.rest + Math.sin(this.t * 2.6) * .025; r.y += dt * .3; p.x += this.v.x * dt; p.z += this.v.z * dt; this.v.multiplyScalar(1 - Math.min(1, dt * 1.2)); if (this.world.solid(p) < .2) this.v.set(0, 0, 0); } return; }
    this.v.y = Math.max(-3.5, this.v.y - 7 * dt); p.addScaledVector(this.v, dt); r.x += dt * 5; r.y += dt * 3;
    const w = this.world.water(p);
    if (w !== null && p.y <= w + .03) { this.wet = true; this.rest = w + .03; this.v.y = 0; this.v.multiplyScalar(.5); }
    else if (this.world.solid(p) < .06) { if (this.v.y > 0) this.v.set(0, 0, 0); else { this.wet = false; this.rest = p.y; } }
  }
}
// does a hand at h, moving at v, shove somebody whose head is there?
export const shoves = (h, v, head, top = 15) => { const l = v.length(); return l > 1.6 && l < top && Math.hypot(h.x - head.x, h.z - head.z) < .38 && Math.abs(h.y - head.y + .25) < .5 && v.x * (head.x - h.x) + v.z * (head.z - h.z) > 0; };

// a fish held by the tail, to slap friends with. It knows how fast it is being swung.
export const SLAP = f => Math.max(.4, Math.min(.95, f.len)); // how long it is in your hand
export class HeldFish {
  constructor(mesh, len) { this.root = new THREE.Group(); mesh.rotation.y = Math.PI; mesh.position.z = -len * .45; this.root.add(mesh); this.len = len; this.power = .8 + len * .45; this.pts = [new V(), new V()]; this.v = new V(); this.old = null; this.flop = this.out = 0; }
  // body: the holder's head. Only swinging counts, not running or falling with a fish in your hand
  update(dt, hand, turn, show, body = ZERO) {
    this.root.visible = show; if (!show) { this.old = null; this.out = 0; this.v.set(0, 0, 0); return; }
    this.flop += dt * 14; this.out += dt; this.root.position.copy(hand); this.root.quaternion.copy(turn).multiply(q.setFromEuler(e.set(.35, Math.sin(this.flop) * .1, 0)));
    for (const [i, k] of [[0, .35], [1, .8]]) this.pts[i].set(0, 0, -this.len * k).applyQuaternion(this.root.quaternion).add(hand);
    const p = rel.subVectors(this.pts[1], body); if (this.old) { s.subVectors(p, this.old).divideScalar(Math.max(dt, .004)); if (s.length() < 40) this.v.lerp(s, .6); else this.v.set(0, 0, 0); } (this.old ||= new V()).copy(p);
  }
  hits(head) { return this.out > .35 && this.pts.some(p => shoves(p, this.v, head, 30)); }
}
