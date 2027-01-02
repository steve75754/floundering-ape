// Draws the bosses, the gun and everything that gets thrown. How a fight works is in boss.js.
import * as THREE from 'three';
import { S, merge, paint, at, tube } from './surfaces.js';
import { SPOT, SHAPE } from './boss.js';
import { NUKE } from './shared.js';
const V = THREE.Vector3, v = (x, y, z) => new V(x, y, z), cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const eye = (x, y, z, r, dx = 0) => [paint('wet', S(2), 0xe6dcae, at(x, y, z, r)), paint('wet', S(1), 0x16130f, at(x + dx, y - r * .1, z + r * .62, r * .55, r * .7, r * .5))];
const belly = c => (o, x, y) => { if (y < .9) o.lerp(c, .7); }, pale = new THREE.Color(0xcfc6a4);

// every boss: root, mouth (opens) and parts that move: [mesh, kind, side]
function gulp() {
  const root = new THREE.Group(), c = 0x5f7350, jaw = merge([paint('pebble', S(3), 0x4f6144, at(0, -.35, 1, 1.75, .5, 1.5)), ...[-1.1, -.6, 0, .6, 1.1].map(x => paint('pebble', cone(.15, .5), 0xe6dfc8, at(x, .05, 2.3 - Math.abs(x) * .45)))]); jaw.position.set(0, 1.1, .2);
  root.add(merge([paint('pebble', S(3), c, at(0, 1.9, -.2, 2.1, 2, 2.3), { each: belly(pale) }), paint('pebble', S(3), c, at(0, 2.5, 1.1, 1.75, .75, 1.35)), ...[-1.2, -.7, -.25, .25, .7, 1.2].map(x => paint('pebble', cone(.14, .5), 0xe6dfc8, at(x, 1.85, 2.3 - Math.abs(x) * .4, 1, 1, 1, Math.PI))),
    ...eye(-1.15, 3.15, 1.3, .42, .08), ...eye(1.15, 3.15, 1.3, .42, -.08), ...[-1, 1].map(k => paint('pebble', box(1, .2, .3), 0x3c4a33, at(k * 1.1, 3.6, 1.45, 1, 1, 1, 0, 0, k * .4))), ...[0, 1, 2, 3].map(i => paint('pebble', cone(.3, 1.3 - i * .15, 4), 0x8a5a3c, at(0, 4.1 - i * .25, .3 - i * .65, .5, 1, 1, -.5))) ]), jaw);
  const fins = [-1, 1].map(k => { const m = merge([paint('pebble', S(2), 0x8a5a3c, at(k * .8, 0, 0, 1, .7, .12))]); m.position.set(k * 1.9, 1.5, 0); root.add(m); return [m, 'fin', k]; }); return { root, move: [[jaw, 'jaw', 0], ...fins] };
}
function pinch() {
  const root = new THREE.Group(), c = 0xa8452f, d = 0x7e3324;
  root.add(merge([paint('pebble', S(3), c, at(0, 1.7, 0, 2.5, 1.15, 1.6), { each: belly(pale) }), ...[-1.7, -.9, 0, .9, 1.7].map((x, i) => paint('pebble', cone(.2, .5), d, at(x, 2.75 - Math.abs(x) * .22, -.2))),
    ...[-.7, .7].flatMap(x => [paint('pebble', new THREE.CylinderGeometry(.11, .15, 1, 6), d, at(x, 3, 1)), ...eye(x, 3.6, 1.05, .34)]), ...[-1, 1].flatMap(k => [0, 1, 2].map(i => paint('pebble', tube([v(k * 1.9, 1.4, -.5 - i * .4), v(k * (3 + i * .1), 2, -.6 - i * .6), v(k * (3.7 - i * .2), -1.2, -.6 - i * .8)], [.24, .2, .08], 6, 2), d))),
    paint('pebble', new THREE.CylinderGeometry(.62, .55, .35, 8), 0xc9a23a, at(0, 2.95, 0)), ...[0, 1, 2, 3, 4].map(i => paint('pebble', cone(.14, .4, 4), 0xc9a23a, at(Math.sin(i * 1.257) * .5, 3.25, Math.cos(i * 1.257) * .5)))]));
  const claws = [-1, 1].map(k => { const m = merge([paint('pebble', tube([v(0, 0, 0), v(k * .9, .5, .5), v(k * .9, 1.1, 1.3)], [.3, .26, .3], 6, 2), d), paint('pebble', S(2), c, at(k * .9, 1.6, 1.5, .75, .85, .5)), paint('pebble', cone(.36, 1.4, 5), c, at(k * .9 - .38, 2.6, 1.5, 1, 1, .8, 0, 0, -.12)), paint('pebble', cone(.28, 1.2, 5), c, at(k * .9 + .42, 2.5, 1.5, 1, 1, .8, 0, 0, .2))]); m.position.set(k * 2.1, 1.5, .5); root.add(m); return [m, 'claw', k]; }); return { root, move: claws };
}
function squish() {
  const root = new THREE.Group(), c = 0x75506e, d = 0x5c3d58;
  root.add(merge([paint('pebble', S(3), c, at(0, 3.5, -.4, 1.6, 1.9, 1.6), { each: (o, x, y, z) => { if (Math.sin(x * 4) * Math.sin(y * 3.4) * Math.sin(z * 4 + 1) > .3) o.multiplyScalar(.72); } }), paint('pebble', S(3), c, at(0, 1.5, 0, 1.55, 1.3, 1.45)), ...eye(-.72, 3, .95, .4, .06), ...eye(.72, 3, .95, .4, -.06), ...[-1, 1].map(k => paint('pebble', box(.9, .18, .3), d, at(k * .75, 3.42, 1.15, 1, 1, 1, 0, 0, k * .35)))]));
  const arms = [-2.3, -1.45, -.7, .7, 1.45, 2.3].map((a, i) => { const k = Math.sign(a), h = 2.4 + (i % 2) * 1.2, m = merge([paint('pebble', tube([v(0, -1.5, 0), v(k * .25, h * .45, .1), v(k * -.1, h * .8, .25), v(k * .55, h, .3), v(k * .75, h * .8, .45)], [.42, .34, .25, .16, .07], 6, 1), i % 2 ? c : d), ...[.3, .8, 1.3].map(y => paint('pebble', S(1), 0xc9a8a0, at(k * (.1 + y * .1), y, .33, .13, .13, .06)))]); m.position.set(Math.sin(a) * 2.7, 0, Math.cos(a) * 1.6 + .1); root.add(m); return [m, 'arm', i]; }); return { root, move: arms };
}
function angler() { // enormous, black, and it brought its own lamp
  const root = new THREE.Group(), c = 0x3a4148, d = 0x272c33, tooth = (x, y, z, h, r = 0) => paint('pebble', cone(.15, h, 4), 0xd8d2b8, at(x, y, z, 1, 1, 1, r)), jaw = merge([paint('pebble', S(3), d, at(0, -.5, 1.5, 2.7, .8, 2.1)), ...[-1.9, -1.35, -.75, 0, .75, 1.35, 1.9].map((x, i) => tooth(x, .25, 3.3 - Math.abs(x) * .55, 1 + (i % 2) * .5))]); jaw.position.set(0, 1.3, .2);
  root.add(merge([paint('pebble', S(3), c, at(0, 3, -.8, 3, 2.9, 3.3), { each: (o, x, y, z) => { if (Math.sin(x * 2.3 + 1) * Math.sin(y * 2.7) * Math.sin(z * 2.1) > .28) o.multiplyScalar(.6); } }), paint('pebble', S(3), c, at(0, 3.9, 1.2, 2.5, 1, 1.9)), ...[-2, -1.4, -.8, -.25, .25, .8, 1.4, 2].map((x, i) => tooth(x, 3, 2.9 - Math.abs(x) * .45, 1 + (i % 2) * .45, Math.PI)),
    ...[-1, 1].flatMap(k => [paint('glow', S(2), 0xf0e7b0, at(k * 1.45, 4.55, 2, .42)), paint('glow', S(1), 0x0c0a08, at(k * 1.4, 4.5, 2.33, .16, .2, .14)), paint('pebble', box(1.3, .3, .5), d, at(k * 1.4, 5, 2.05, 1, 1, 1, 0, 0, k * .4))]), ...[0, 1, 2, 3, 4].map(i => paint('pebble', cone(.3, 1.9 - i * .25, 4), d, at((i % 2 - .5) * .5, 6 - i * .45, -.6 - i * .75, .5, 1, 1, -.6)))]), jaw);
  const rod = merge([paint('pebble', tube([v(0, 0, 0), v(0, 1.6, .5), v(0, 2.1, 2.2), v(0, 1.3, 3.6)], [.18, .13, .09, .06], 6, 2), d), paint('glow', S(2), 0xffe79a, at(0, 1, 3.7, .36)), paint('glow', S(1), 0xffffff, at(0, 1, 3.7, .375, .2, .375))]); rod.position.set(0, 5.4, .6); root.add(rod);
  const fins = [-1, 1].map(k => { const m = merge([paint('pebble', S(2), d, at(k * 1.2, 0, 0, 1.6, 1.1, .16))]); m.position.set(k * 2.7, 2.2, -.4); root.add(m); return [m, 'fin', k]; }); return { root, move: [[jaw, 'jaw', 0], [rod, 'rod', 0], ...fins] };
}
// the nuke, and the cloud it makes. w: seconds since the big one was beaten
export class Nuke {
  constructor(scene) {
    this.bomb = merge([paint('pebble', new THREE.CylinderGeometry(.9, .9, 3, 10), 0x5b6650), paint('pebble', S(2), 0x5b6650, at(0, -1.5, 0, .9, 1.1, .9)), paint('pebble', new THREE.CylinderGeometry(.92, .92, .35, 10), 0xc9a23a, at(0, .3, 0)), ...[0, 1, 2, 3].map(i => paint('pebble', box(.12, 1.3, 1.1), 0x39412f, at(Math.sin(i * 1.571) * .95, 1.7, Math.cos(i * 1.571) * .95, 1, 1, 1, 0, i * 1.571)))]); this.bomb.scale.setScalar(1.5);
    const puff = (x, y, z, r, c) => paint('glow', S(2), c, at(x, y, z, r, r * .8, r)); this.cloud = merge([paint('glow', new THREE.CylinderGeometry(.22, .34, 1.1, 9), 0xa8674a, at(0, .5, 0)), ...[0, 1, 2, 3, 4, 5, 6].map(i => puff(Math.sin(i * .9) * .42, 1.15, Math.cos(i * .9) * .42, .36, i % 2 ? 0xc07a4c : 0x94644e)), puff(0, 1.36, 0, .52, 0xe0a050), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => puff(Math.sin(i * .785) * .55, .08, Math.cos(i * .785) * .55, .2, 0x9a8a78))]);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), flat(0xe8ddc0, { side: THREE.DoubleSide, transparent: true, opacity: .7, depthWrite: false })); this.white = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), flat(0xfff6e0, { side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false })); this.white.renderOrder = 19; for (const m of [this.bomb, this.cloud, this.ring, this.white]) { m.visible = false; scene.add(m); }
  }
  update(w, head, sheltered) {
    const b = w - NUKE, fall = b > -4 && b < 0; this.bomb.visible = fall; if (fall) { this.bomb.position.set(SPOT.x, -b * 22, SPOT.z); this.bomb.rotation.y = w * 2; }
    const on = b >= 0 && b < 16; this.cloud.visible = on; if (on) { const k = 9 + 14 * (1 - Math.exp(-b * .9)), gone = Math.min(1, Math.max(0, (16 - b) / 4)); this.cloud.position.set(SPOT.x, -(1 - gone) * 40, SPOT.z); this.cloud.scale.set(k * (.6 + .4 * gone), k, k * (.6 + .4 * gone)); this.cloud.rotation.y = b * .12; }
    this.ring.visible = b > 0 && b < 2.5; if (this.ring.visible) { this.ring.position.set(SPOT.x, 1.6, SPOT.z); this.ring.scale.setScalar(Math.max(.1, b * 32)); this.ring.material.opacity = .7 * (1 - b / 2.5); }
    this.white.visible = b >= 0 && b < 1.8; if (this.white.visible) { this.white.position.copy(head); this.white.material.opacity = (sheltered ? .35 : .8) * (1 - b / 1.8); } // one soft flash, never a flicker
  }
}
export function makeGun(kind = 0) { const [IRON, BRASS, WOOD] = [[0x6f7671, 0xa0823c, 0x6b4a32], [0xb08a3c, 0x7f5a2a, 0x4a3a34], [0xe8b830, 0xfff0b0, 0x2f2a30]][kind]; // a fat old blunderbuss. Points along -z, like your hands do
  return merge([paint('pebble', new THREE.CylinderGeometry(.034, .034, .36, 8), IRON, at(0, .035, -.24, 1, 1, 1, Math.PI / 2)), paint('pebble', new THREE.CylinderGeometry(.036, .075, .14, 10, 1), BRASS, at(0, .035, -.47, 1, 1, 1, Math.PI / 2)), paint('glow', new THREE.CircleGeometry(.058, 10), 0x0d0b09, at(0, .035, -.5415, 1, 1, 1, 0, Math.PI)), paint('wood', box(.05, .05, .34), WOOD, at(0, -.005, -.16)), paint('wood', box(.045, .15, .06), WOOD, at(0, -.06, .03, 1, 1, 1, .35)), paint('pebble', box(.018, .05, .03), BRASS, at(0, .085, -.05, 1, 1, 1, -.4)), ...[-.12, -.34].map(z => paint('pebble', new THREE.CylinderGeometry(.042, .042, .025, 8), BRASS, at(0, .035, z, 1, 1, 1, Math.PI / 2)))]);
}
const flat = (color, more) => new THREE.MeshBasicMaterial({ color, fog: false, ...more }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = v(0, 0, 1), one = v(1, 1, 1), p = new V(), n = new V(), SPIT = [0x9aa860, 0xd8d2c0, 0x2e2436, 0xffe79a], ROCK = [0x6c6a62, 0xb87a5a, 0x6a4a66, 0xa8b0b8];
export class BossShow {
  constructor(scene) {
    this.all = [gulp(), pinch(), squish(), angler()]; const many = (g, m, c) => { const x = new THREE.InstancedMesh(g, m, c); x.frustumCulled = false; x.visible = false; scene.add(x); return x; };
    this.all.forEach((b, i) => { const [x, y, z, r] = SHAPE[i].weak; const P = i === 3 ? 'glow' : 'pebble'; b.mouth = merge([paint('pebble', S(2), 0x3a1512, at(0, 0, 0, r, r, r * .3)), paint(P, S(2), 0xe0562f, at(0, 0, r * .18, r * .72, r * .72, r * .3)), paint(P, S(1), 0xf2c04a, at(0, 0, r * .42, r * .3, r * .3, r * .14))]); b.mouth.position.set(x, y, z); b.root.add(b.mouth); b.root.visible = false; b.root.scale.setScalar(1); scene.add(b.root); });
    this.shots = many(box(.11, .11, .5), flat(0xf0c860), 60); this.balls = many(S(1), flat(0xffffff), 16); this.rocks = many(new THREE.DodecahedronGeometry(.5), flat(0xffffff), 16); this.marks = many(new THREE.RingGeometry(.9, 1.15, 12).rotateX(-Math.PI / 2), flat(0xc8402c, { side: THREE.DoubleSide }), 16);
    this.wave = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), flat(0xa9c6c8, { side: THREE.DoubleSide, transparent: true, opacity: .8 })); this.foam = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 4, 40).rotateX(Math.PI / 2), flat(0xe8ecdf)); this.wave.visible = this.foam.visible = false; scene.add(this.wave, this.foam); this.hit = 0; this.open = 0;
  }
  hide() { this.all.forEach(b => b.root.visible = false); for (const m of [this.shots, this.balls, this.rocks, this.marks, this.wave, this.foam]) m.visible = false; }
  // arena: see boss.js. lost: 0, up to 1 when it has been beaten and goes down
  update(arena, dt, now, lost = 0) {
    this.hit = Math.max(0, this.hit - dt * 5); this.open += (arena.open - this.open) * Math.min(1, dt * 12); const s = now / 1000, o = this.open;
    this.all.forEach((b, i) => {
      if (!(b.root.visible = i === arena.kind && arena.up > 0)) return; b.root.position.set(SPOT.x + Math.sin(now * .09) * this.hit * .07, -(1 - arena.up) * 6 + Math.sin(s * 1.6) * .1, SPOT.z); b.root.rotation.set(0, arena.yaw + lost * Math.sin(s * 30) * .15, lost * 1.1); b.mouth.scale.set(.35 + o * .65, .1 + o * .9, .4 + o * .6);
      for (const [m, kind, k] of b.move) { if (kind === 'jaw') m.rotation.x = o * .55; if (kind === 'rod') { m.rotation.x = Math.sin(s * 1.1) * .1 - o * .35; m.rotation.z = Math.sin(s * .8) * .15; } if (kind === 'fin') m.rotation.z = k * (Math.sin(s * 4) * .3 - .2); if (kind === 'claw') { m.rotation.x = -o * .7 + Math.sin(s * 2 + k) * .08; m.rotation.z = k * (Math.sin(s * 3) * .06 - o * .25); } if (kind === 'arm') { m.rotation.z = Math.sin(s * 1.7 + k * 1.3) * (.13 + o * .12); m.rotation.x = Math.sin(s * 1.3 + k) * .1 - o * .25; } }
    });
    const fill = (mesh, list, f) => { let c = 0; for (const q of list) { if (c >= mesh.instanceMatrix.count) break; if (f(q) !== false) mesh.setMatrixAt(c++, M); } mesh.count = c; mesh.visible = c > 0; if (c) mesh.instanceMatrix.needsUpdate = true; };
    fill(this.shots, arena.shots, q => { M.compose(q.p, Q.setFromUnitVectors(Z, n.copy(q.v).normalize()), one); });
    this.balls.material.color.set(SPIT[arena.kind]); this.rocks.material.color.set(ROCK[arena.kind]);
    fill(this.balls, arena.balls, q => { if (q.t < 0) return false; M.makeScale(.32, .32, .32).setPosition(q.p); });
    fill(this.rocks, arena.drops, q => { if (q.t < .3) return false; M.makeRotationY(q.x + s * 3).setPosition(p.set(q.x, q.y + Math.max(0, 1.5 - q.t) * 11, q.z)); });
    fill(this.marks, arena.drops, q => { if (q.t < 0 || q.t > 1.5) return false; const k = .6 + q.t * .3; M.makeScale(k, 1, k).setPosition(p.set(q.x, q.y + .07, q.z)); });
    const w = arena.wave; this.wave.visible = this.foam.visible = w > 0; if (w) { const h = 1.1 * Math.min(1, (28 - w) / 6); this.wave.scale.set(w, h, w); this.wave.position.set(SPOT.x, .3 + h / 2, SPOT.z); this.foam.scale.set(w, 6, w); this.foam.position.set(SPOT.x, .3 + h, SPOT.z); }
  }
}
