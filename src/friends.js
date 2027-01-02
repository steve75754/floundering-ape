// Draws the other players in your room: their monkey, hands, rod and name.
import * as THREE from 'three';
import { nameText, FISH } from './shared.js';
import { fit } from './retro.js';
import { badgeMesh } from './badges.js';
import { bend } from './arms.js';
import { Hat, HeldFish, SLAP, shoves } from './shove.js';
const V = THREE.Vector3, UP = new V(0, 1, 0), a = new V(), b = new V(), c = new V(), tilt = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), .45), q = new THREE.Quaternion();

export class Friends {
  // parts: { hand(i), arm(), body(hat), rod(kind), bobber(), panel(w, h, size), dye(mesh, fur) } make the same pieces your own monkey is made of
  constructor(scene, parts) { this.scene = scene; this.parts = parts; this.all = new Map(); }
  add(p) {
    this.remove(p); const P = this.parts, B = !!p.beast, hands = [P.hand(0), P.hand(1)], arms = [P.arm(), P.arm()], body = B ? P.beast() : P.body(p.hat), bare = B || p.hat === 'none' ? null : P.body('none'), hat = bare && new Hat(P.hat(p.hat), P.world), rod = P.rod(p.rod), bob = P.bobber(), tag = P.panel(512, 64, .9), root = new THREE.Group();
    for (const m of [...hands, ...arms, body, ...(bare ? [bare] : [])]) B ? P.slime(m) : P.dye(m, p.fur); if (B) { for (const h of hands) { h.add(P.claws()); h.scale.multiplyScalar(1.5); } for (const m of arms) m.scale.set(1.5, 1, 1.5); } const lamps = (B ? [] : bare ? [body, bare] : [body]).map(b => { const l = P.lantern(); l.position.set(.22, .42, .16); l.visible = false; b.add(l); return l; }); const pin = !B && badgeMesh(p.badge); if (pin) { body.add(pin); bare?.add(badgeMesh(p.badge)); } if (bare) bare.visible = false; const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false;
    root.add(...hands, ...arms, body, rod, bob, line, tag); if (bare) root.add(bare, hat.root); root.visible = false; this.scene.add(root); this.all.set(p.n, { p, root, hands, arms, body, bare, hat, shoved: 0, rod, bob, line, tag, now: null, text: '', speed: [new V(), new V()], lamps }); this.hold(p);
  }
  // somebody took out a fish, or put it away
  hold(p) { const f = this.all.get(p.n); if (!f) return; f.p = p; if (f.held === (p.hold ?? -1)) return; f.held = p.hold ?? -1; if (f.slap) { f.slap.root.removeFromParent(); f.slap.root.traverse(m => m.geometry?.dispose()); f.slap = null; } const k = FISH[f.held]; if (k) { f.slap = new HeldFish(this.parts.fish({ ...k, len: SLAP(k) }), SLAP(k)); f.slap.root.visible = false; f.root.add(f.slap.root); } }
  remove(p) { const f = this.all.get(p.n); if (!f) return; f.root.removeFromParent(); f.root.traverse(m => { if (!m.material?.alphaTest) m.geometry?.dispose(); if (m.material?.map && m === f.tag) { m.material.map.dispose(); m.material.dispose(); } }); this.all.delete(p.n); }
  clear() { for (const f of [...this.all.values()]) this.remove(f.p); }
  // hide(p): should this player be invisible to you? it: number of the player who is it
  update(dt, eye, hide, it, armed) {
    for (const f of this.all.values()) {
      const to = f.p.pose; f.root.visible = !!to && !hide(f.p); if (!f.root.visible) { f.now = null; continue; }
      const d = f.now ||= [...to], k = Math.hypot(d[0] - to[0], d[1] - to[1], d[2] - to[2]) > 8 ? 1 : 1 - Math.exp(-dt * 14), old = [5, 8].map(i => [d[i], d[i + 1], d[i + 2]]);
      for (const i of [0, 1, 2, 5, 6, 7, 8, 9, 10, 20, 21, 22]) d[i] += (to[i] - d[i]) * k; d[3] += Math.atan2(Math.sin(to[3] - d[3]), Math.cos(to[3] - d[3])) * k;
      if ((f.look = (f.look || 0) - dt) <= 0) { f.look = .15; const y = this.parts.floor?.(a.set(d[0], d[1], d[2])); f.tall = y === null || y === undefined ? 1 : Math.max(.6, Math.min(1, (d[1] - y) / .83)); } // crouch, so the belly stays on the floor
      f.squat = f.squat === undefined ? f.tall : f.squat + (f.tall - f.squat) * Math.min(1, dt * 10); f.body.scale.y = f.squat; f.body.position.set(d[0], d[1] - .93 * f.squat, d[2]); f.body.rotation.y = d[3]; this.wet(f, d, dt); if (f.hat) { f.hat.update(dt); f.body.visible = !f.hat.off; f.bare.visible = f.hat.off; f.bare.position.copy(f.body.position); f.bare.rotation.y = d[3]; f.bare.scale.y = f.squat; } const sx = -Math.cos(d[3]), sz = Math.sin(d[3]), flags = to[19];
      f.hands.forEach((h, i) => {
        h.visible = f.arms[i].visible = !!(flags >> i & 1); h.position.set(d[5 + i * 3], d[6 + i * 3], d[7 + i * 3]); q.fromArray(to, 11 + i * 4); if (q.lengthSq() > .5) h.quaternion.slerp(q.normalize(), k);
        f.speed[i].set(h.position.x - old[i][0], h.position.y - old[i][1], h.position.z - old[i][2]).divideScalar(Math.max(dt, .004)); if (k === 1) f.speed[i].set(0, 0, 0);
        const s = i ? 1 : -1; a.set(d[0] + sx * s * .17, d[1] - .26, d[2] + sz * s * .17); bend(f.arms[i], a, h.position, b.set(sx * s, 0, sz * s), c.set(-Math.sin(d[3]), 0, -Math.cos(d[3])));
      });
      f.slap?.update(dt, f.hands[1].position, f.hands[1].quaternion, f.hands[1].visible, a.set(d[0], d[1], d[2])); if (k === 1) f.slap?.v.set(0, 0, 0);
      const gun = !!armed?.(f.p.n); if (gun && !f.gun) f.root.add(f.gun = this.parts.gun()); if (f.gun) { f.gun.visible = gun && f.hands[1].visible; f.gun.position.copy(f.hands[1].position); f.gun.quaternion.copy(f.hands[1].quaternion); }
      f.rod.visible = f.bob.visible = f.line.visible = !!(flags & 4); if (f.rod.visible) { f.rod.position.copy(f.hands[1].position); f.rod.quaternion.copy(f.hands[1].quaternion).multiply(tilt); a.set(0, 0, -1.5).applyQuaternion(f.rod.quaternion).add(f.rod.position); if (flags & 8) f.bob.position.set(d[20], d[21], d[22]); else { f.bob.position.copy(a); f.bob.position.y -= .35; } const l = f.line.geometry.attributes.position; l.setXYZ(0, a.x, a.y, a.z); l.setXYZ(1, f.bob.position.x, f.bob.position.y, f.bob.position.z); l.needsUpdate = true; }
      const text = (it === f.p.n ? 'IT: ' : '') + nameText(f.p.name); if (text !== f.text) { f.text = text; f.tag.draw((x, w, h) => { const W = Math.min(w, text.length * 24 + 20); x.fillStyle = it === f.p.n ? '#7a2c20' : '#26231d'; x.fillRect((w - W) / 2, 8, W, 48); fit(x, text, w / 2, 32, w - 20, 4, '#e6e0d0'); }); }
      f.tag.position.set(d[0], d[1] + (f.p.beast || f.p.hat === 'wizard' || f.p.hat === 'party' ? .85 : .55), d[2]); f.tag.visible = f.tag.position.distanceTo(eye) < (this.dark ? 7 : 30); for (const l of f.lamps) l.visible = !!this.dark; f.tag.lookAt(eye);
    }
  }
  // somebody going into the water makes a splash, a big one after a shove
  wet(f, d, dt) {
    f.shoved -= dt; a.set(d[0], d[1], d[2]); const w = this.parts.world.water(a), inside = w !== null && d[1] < w + .45, fall = f.y === undefined ? 0 : (f.y - d[1]) / Math.max(dt, .004); f.y = d[1]; f.drop = Math.max(fall, (f.drop || 0) - dt * 12);
    if (inside && f.inside === false && (f.shoved > 0 || f.drop > 2.5)) this.parts.splash(a.setY(w), f.shoved > 0 ? 1 : .5); f.inside = inside;
  }
  // knocks off the hat of everybody who gets shoved. mine: your own hands, [{ last, speed }]
  // Your own fish comes second. Gives back the friend you slapped, if any.
  knock(mine, fish) {
    let got = null;
    for (const f of this.all.values()) if (f.root.visible && f.now && f.shoved < 1.5) { a.set(f.now[0], f.now[1], f.now[2]); let v = null;
      for (const h of mine) if (h.last && shoves(h.last, h.speed, a)) v = h.speed;
      for (const o of this.all.values()) if (o !== f && o.root.visible) o.hands.forEach((h, i) => { if (h.visible && shoves(h.position, o.speed[i], a)) v = o.speed[i]; });
      if (fish?.hits(a)) { if (f.shoved < 1) got = f; v = fish.v; }
      for (const o of this.all.values()) if (o !== f && o.root.visible && o.slap?.hits(a)) v = o.slap.v;
      if (v) { f.shoved = 3; f.hat?.fly(a, b.set(v.x, 0, v.z).normalize()); } }
    return got;
  }
  // your hand against a friend's hand, fast enough. Gives back the friend
  five(mine) { for (const f of this.all.values()) if (f.root.visible && f.now) for (const h of mine) if (h.last) for (let i = 0; i < 2; i++) { if (!f.hands[i].visible || h.last.distanceTo(f.hands[i].position) > .2) continue; if (a.copy(h.speed).sub(f.speed[i]).length() > 1.2 && h.last.y > f.now[1] - .6) return f; } return null; }
  // is somebody pushing you? Gives the direction, or null, and `by` is who. Rule 7.
  push(head) { this.fish = null; for (const f of this.all.values()) if (f.root.visible && f.slap?.hits(head)) { this.by = f.p; this.fish = f.slap; return a.set(f.slap.v.x, 0, f.slap.v.z).normalize().clone(); }
    for (const f of this.all.values()) if (f.root.visible && !f.p.beast) /* a monster rips, it does not shove */ for (let i = 0; i < 2; i++) { const s = f.speed[i], h = f.hands[i]; if (h.visible && shoves(h.position, s, head)) { this.by = f.p; return a.set(s.x, 0, s.z).normalize().clone(); } } return null; }
}
