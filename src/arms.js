// Arms that never stretch: two bones of a fixed length and one elbow. A hand close to you bends the elbow more.
import * as THREE from 'three';
const V = THREE.Vector3, Y = new V(0, 1, 0), d = new V(), p = new V(), u = new V(), f = new V(), q = new THREE.Quaternion(), inv = new THREE.Quaternion();
export const UPPER = .37, FORE = .39, REACH = UPPER + FORE;
// upper: the top half, which carries the bottom half at the elbow
export function joint(upper, low) { low.position.set(0, UPPER, 0); upper.add(low); return upper; }
export const fore = arm => arm.children[arm.children.length - 1]; // the bottom half is always the last child, also in a clone()
// out: sideways away from the body. back: behind the body. Both are flat, with length 1
export function bend(arm, shoulder, hand, out, back) {
  d.subVectors(hand, shoulder); let L = d.length(); if (L < .001) d.set(0, -1, 0); else d.divideScalar(L);
  arm.position.copy(shoulder); if (L > REACH * .995) { arm.position.copy(hand).addScaledVector(d, -REACH * .995); L = REACH * .995; } L = Math.max(L, .1); // reaching too far: the shoulder leans after the hand
  // elbows point down when you reach forward, and out to the side when you lean on your hands
  p.copy(out).addScaledVector(back, .45).addScaledVector(Y, -.9 * Math.min(1, Math.max(0, 1 + d.y * 1.5))); p.addScaledVector(d, -p.dot(d)); if (p.lengthSq() < 1e-4) p.copy(back).addScaledVector(d, -back.dot(d)); p.normalize();
  const along = (L * L + UPPER * UPPER - FORE * FORE) / (2 * L), off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  u.copy(d).multiplyScalar(along).addScaledVector(p, off); f.copy(d).multiplyScalar(L).sub(u).normalize(); u.normalize();
  arm.quaternion.setFromUnitVectors(Y, u); fore(arm).quaternion.copy(inv.copy(arm.quaternion).invert()).multiply(q.setFromUnitVectors(Y, f));
}
