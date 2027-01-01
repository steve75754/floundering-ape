// Draws the other players in your room: their monkey, hands, rod and name.
import * as THREE from 'three';
import { nameText } from './shared.js';
import { fit } from './retro.js';
import { badgeMesh } from './badges.js';
const V = THREE.Vector3, UP = new V(0, 1, 0), a = new V(), b = new V(), tilt = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), .45), q = new THREE.Quaternion();

export class Friends {
  // parts: { hand(i), arm(), body(hat), rod(kind), bobber(), panel(w, h, size), dye(mesh, fur) } make the same pieces your own monkey is made of
  constructor(scene, parts) { this.scene = scene; this.parts = parts; this.all = new Map(); }
  add(p) {
    this.remove(p); const P = this.parts, hands = [P.hand(0), P.hand(1)], arms = [P.arm(), P.arm()], body = P.body(p.hat), rod = P.rod(p.rod), bob = P.bobber(), tag = P.panel(512, 64, .9), root = new THREE.Group();
    for (const m of [...hands, ...arms, body]) P.dye(m, p.fur); const pin = badgeMesh(p.badge); if (pin) body.add(pin); const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false;
    root.add(...hands, ...arms, body, rod, bob, line, tag); root.visible = false; this.scene.add(root); this.all.set(p.n, { p, root, hands, arms, body, rod, bob, line, tag, now: null, text: '', speed: [new V(), new V()] });
  }
  remove(p) { const f = this.all.get(p.n); if (!f) return; f.root.removeFromParent(); f.root.traverse(m => { if (!m.material?.alphaTest) m.geometry?.dispose(); if (m.material?.map && m === f.tag) { m.material.map.dispose(); m.material.dispose(); } }); this.all.delete(p.n); }
  clear() { for (const f of [...this.all.values()]) this.remove(f.p); }
  // hide(p): should this player be invisible to you? it: number of the player who is it
  update(dt, eye, hide, it) {
    for (const f of this.all.values()) {
      const to = f.p.pose; f.root.visible = !!to && !hide(f.p); if (!f.root.visible) { f.now = null; continue; }
      const d = f.now ||= [...to], k = Math.hypot(d[0] - to[0], d[1] - to[1], d[2] - to[2]) > 8 ? 1 : 1 - Math.exp(-dt * 14), old = [5, 8].map(i => [d[i], d[i + 1], d[i + 2]]);
      for (const i of [0, 1, 2, 5, 6, 7, 8, 9, 10, 20, 21, 22]) d[i] += (to[i] - d[i]) * k; d[3] += Math.atan2(Math.sin(to[3] - d[3]), Math.cos(to[3] - d[3])) * k;
      if ((f.look = (f.look || 0) - dt) <= 0) { f.look = .15; const y = this.parts.floor?.(a.set(d[0], d[1], d[2])); f.tall = y === null || y === undefined ? 1 : Math.max(.6, Math.min(1, (d[1] - y) / .93)); } // crouch, so feet stay on the floor
      f.squat = f.squat === undefined ? f.tall : f.squat + (f.tall - f.squat) * Math.min(1, dt * 10); f.body.scale.y = f.squat; f.body.position.set(d[0], d[1] - .93 * f.squat, d[2]); f.body.rotation.y = d[3]; const sx = -Math.cos(d[3]), sz = Math.sin(d[3]), flags = to[19];
      f.hands.forEach((h, i) => {
        h.visible = f.arms[i].visible = !!(flags >> i & 1); h.position.set(d[5 + i * 3], d[6 + i * 3], d[7 + i * 3]); q.fromArray(to, 11 + i * 4); if (q.lengthSq() > .5) h.quaternion.slerp(q.normalize(), k);
        f.speed[i].set(h.position.x - old[i][0], h.position.y - old[i][1], h.position.z - old[i][2]).divideScalar(Math.max(dt, .004)); if (k === 1) f.speed[i].set(0, 0, 0);
        const s = i ? 1 : -1; a.set(d[0] + sx * s * .17, d[1] - .26, d[2] + sz * s * .17); b.copy(h.position).sub(a); const L = b.length(); f.arms[i].position.copy(a); f.arms[i].scale.set(1, L, 1); f.arms[i].quaternion.setFromUnitVectors(UP, b.divideScalar(L || 1));
      });
      f.rod.visible = f.bob.visible = f.line.visible = !!(flags & 4); if (f.rod.visible) { f.rod.position.copy(f.hands[1].position); f.rod.quaternion.copy(f.hands[1].quaternion).multiply(tilt); a.set(0, 0, -1.5).applyQuaternion(f.rod.quaternion).add(f.rod.position); if (flags & 8) f.bob.position.set(d[20], d[21], d[22]); else { f.bob.position.copy(a); f.bob.position.y -= .35; } const l = f.line.geometry.attributes.position; l.setXYZ(0, a.x, a.y, a.z); l.setXYZ(1, f.bob.position.x, f.bob.position.y, f.bob.position.z); l.needsUpdate = true; }
      const text = (it === f.p.n ? 'IT: ' : '') + nameText(f.p.name); if (text !== f.text) { f.text = text; f.tag.draw((x, w, h) => { const W = Math.min(w, text.length * 24 + 20); x.fillStyle = it === f.p.n ? '#7a2c20' : '#26231d'; x.fillRect((w - W) / 2, 8, W, 48); fit(x, text, w / 2, 32, w - 20, 4, '#e6e0d0'); }); }
      f.tag.position.set(d[0], d[1] + (f.p.hat === 'wizard' || f.p.hat === 'party' ? .85 : .55), d[2]); f.tag.visible = f.tag.position.distanceTo(eye) < 30; f.tag.lookAt(eye);
    }
  }
  // is somebody pushing you? Gives the direction, or null. Rule 7.
  push(head) { for (const f of this.all.values()) if (f.root.visible) for (let i = 0; i < 2; i++) { const s = f.speed[i], h = f.hands[i]; if (h.visible && s.length() > 1.6 && s.length() < 15 && Math.hypot(h.position.x - head.x, h.position.z - head.z) < .38 && Math.abs(h.position.y - head.y + .25) < .5 && s.x * (head.x - h.position.x) + s.z * (head.z - h.position.z) > 0) return a.set(s.x, 0, s.z).normalize().clone(); } return null; }
}
