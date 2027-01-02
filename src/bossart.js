// Draws the bosses, the gun and everything that gets thrown. How a fight works is in boss.js.
import * as THREE from 'three';
import { S, merge, paint, at, tube } from './surfaces.js';
import { SPOT, SHAPE } from './boss.js';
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
export function makeGun() { // a fat old blunderbuss. Points along -z, like your hands do
  return merge([paint('pebble', new THREE.CylinderGeometry(.034, .034, .36, 8), 0x6f7671, at(0, .035, -.24, 1, 1, 1, Math.PI / 2)), paint('pebble', new THREE.CylinderGeometry(.036, .075, .14, 10, 1), 0xa0823c, at(0, .035, -.47, 1, 1, 1, Math.PI / 2)), paint('glow', new THREE.CircleGeometry(.058, 10), 0x0d0b09, at(0, .035, -.5415, 1, 1, 1, 0, Math.PI)), paint('wood', box(.05, .05, .34), 0x6b4a32, at(0, -.005, -.16)), paint('wood', box(.045, .15, .06), 0x6b4a32, at(0, -.06, .03, 1, 1, 1, .35)), paint('pebble', box(.018, .05, .03), 0xa0823c, at(0, .085, -.05, 1, 1, 1, -.4)), ...[-.12, -.34].map(z => paint('pebble', new THREE.CylinderGeometry(.042, .042, .025, 8), 0xa0823c, at(0, .035, z, 1, 1, 1, Math.PI / 2)))]);
}
const flat = (color, more) => new THREE.MeshBasicMaterial({ color, ...more }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = v(0, 0, 1), one = v(1, 1, 1), p = new V(), n = new V(), SPIT = [0x9aa860, 0xd8d2c0, 0x2e2436], ROCK = [0x6c6a62, 0xb87a5a, 0x6a4a66];
export class BossShow {
  constructor(scene) {
    this.all = [gulp(), pinch(), squish()]; const many = (g, m, c) => { const x = new THREE.InstancedMesh(g, m, c); x.frustumCulled = false; x.visible = false; scene.add(x); return x; };
    this.all.forEach((b, i) => { const [x, y, z, r] = SHAPE[i].weak; b.mouth = merge([paint('pebble', S(2), 0x3a1512, at(0, 0, 0, r, r, r * .3)), paint('pebble', S(2), 0xe0562f, at(0, 0, r * .18, r * .72, r * .72, r * .3)), paint('pebble', S(1), 0xf2c04a, at(0, 0, r * .42, r * .3, r * .3, r * .14))]); b.mouth.position.set(x, y, z); b.root.add(b.mouth); b.root.visible = false; b.root.scale.setScalar(1); scene.add(b.root); });
    this.shots = many(box(.11, .11, .5), flat(0xf0c860), 60); this.balls = many(S(1), flat(0xffffff), 16); this.rocks = many(new THREE.DodecahedronGeometry(.5), flat(0xffffff), 16); this.marks = many(new THREE.RingGeometry(.9, 1.15, 12).rotateX(-Math.PI / 2), flat(0xc8402c, { side: THREE.DoubleSide }), 16);
    this.wave = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), flat(0xa9c6c8, { side: THREE.DoubleSide, transparent: true, opacity: .8 })); this.foam = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 4, 40).rotateX(Math.PI / 2), flat(0xe8ecdf)); this.wave.visible = this.foam.visible = false; scene.add(this.wave, this.foam); this.hit = 0; this.open = 0;
  }
  hide() { this.all.forEach(b => b.root.visible = false); for (const m of [this.shots, this.balls, this.rocks, this.marks, this.wave, this.foam]) m.visible = false; }
  // arena: see boss.js. lost: 0, up to 1 when it has been beaten and goes down
  update(arena, dt, now, lost = 0) {
    this.hit = Math.max(0, this.hit - dt * 5); this.open += (arena.open - this.open) * Math.min(1, dt * 12); const s = now / 1000, o = this.open;
    this.all.forEach((b, i) => {
      if (!(b.root.visible = i === arena.kind && arena.up > 0)) return; b.root.position.set(SPOT.x + Math.sin(now * .09) * this.hit * .07, -(1 - arena.up) * 6 + Math.sin(s * 1.6) * .1, SPOT.z); b.root.rotation.set(0, arena.yaw + lost * Math.sin(s * 30) * .15, lost * 1.1); b.mouth.scale.set(.35 + o * .65, .1 + o * .9, .4 + o * .6);
      for (const [m, kind, k] of b.move) { if (kind === 'jaw') m.rotation.x = o * .55; if (kind === 'fin') m.rotation.z = k * (Math.sin(s * 4) * .3 - .2); if (kind === 'claw') { m.rotation.x = -o * .7 + Math.sin(s * 2 + k) * .08; m.rotation.z = k * (Math.sin(s * 3) * .06 - o * .25); } if (kind === 'arm') { m.rotation.z = Math.sin(s * 1.7 + k * 1.3) * (.13 + o * .12); m.rotation.x = Math.sin(s * 1.3 + k) * .1 - o * .25; } }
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
