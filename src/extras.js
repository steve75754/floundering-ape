// Small things that make the lake feel alive: golden fish, rain, bottles and pounding your chest.
import * as THREE from 'three';
import { S, at, paint, merge, tube } from './surfaces.js';
const V = THREE.Vector3;

// ---------- golden fish ----------
export const GOLD = 0xffc420, LUCKY = .03, TIMES = 5; // how often, and how much more it is worth
export const gild = (f, rnd = Math.random, k = 1) => f.sly || f.drags || rnd() >= LUCKY * k ? f : { ...f, gold: true, c: GOLD, value: f.value * TIMES };

// ---------- rain ----------
// Three minutes out of every twelve, by the clock, so it rains for everybody at once. 0 is dry, 1 is pouring
const EVERY = 720, FROM = 530, LONG = 180, EASE = 8;
export const rainAt = ms => { const t = ms / 1000 % EVERY - FROM; return Math.max(0, Math.min(1, t / EASE, (LONG - t) / EASE)); };
// one piece of geometry that follows you around. The graphics chip moves the drops, so it costs next to nothing
export class Rain {
  constructor(scene) {
    const n = 420, p = [], e = []; for (let i = 0; i < n; i++) { const a = [Math.random() * 16, Math.random() * 10, Math.random() * 16]; p.push(...a, ...a); e.push(0, 1); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('e', new THREE.Float32BufferAttribute(e, 1));
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { eye: { value: new V() }, t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color(0xb9c8d0) } },
      vertexShader: 'uniform vec3 eye; uniform float t; attribute float e; varying float a; void main(){ vec3 q=position; q.y-=t*13.; q=mod(q-eye,vec3(16.,10.,16.))-vec3(8.,4.,8.); a=smoothstep(.8,2.,length(q.xz)); q+=eye; q.y+=e*.75; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }', fragmentShader: 'uniform vec3 c; uniform float k; varying float a; void main(){ gl_FragColor=vec4(c,a*k*.75); }' }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh); this.k = 0;
  }
  update(dt, eye, want, night) { this.k += (want - this.k) * Math.min(1, dt * 4); this.mesh.visible = this.k > .02; if (!this.mesh.visible) return; const u = this.mesh.material.uniforms; u.eye.value.copy(eye); u.t.value = (u.t.value + dt) % 10; u.k.value = this.k; u.c.value.set(night ? 0x5f7088 : 0xd6e2e8); }
}

// ---------- messages in bottles ----------
export const NOTES = ['Day 1: I found a coconut. Day 2: I miss the coconut', 'If you read this, you owe me one fish', 'Do not trust the two frogs. They know things', 'Bubbles on the lake? Something flat is hiding there', 'I was king of the dock for nine seconds', 'Golden fish are real. Nobody believes me', 'When the music stops, something is coming', 'Fish bite faster in the rain. So I live in the rain', 'Dear Mom. I live in a lake now', 'One rock on the volcano is a liar', 'I counted every board on the dock. Twice', 'I jumped off the tower. I regret half of it'];
export const makeBottle = () => merge([paint('wet', new THREE.CylinderGeometry(.06, .06, .17, 8), 0x6f9a78, at(0, 0, 0)), paint('wet', new THREE.CylinderGeometry(.024, .058, .06, 8), 0x6f9a78, at(0, .115, 0)), paint('wet', new THREE.CylinderGeometry(.024, .024, .06, 8), 0x6f9a78, at(0, .17, 0)), paint('wood', new THREE.CylinderGeometry(.026, .022, .05, 8), 0xb08a5a, at(0, .215, 0)), paint('skin', new THREE.CylinderGeometry(.062, .062, .08, 8), 0xe6dcc0, at(0, 0, 0))]);

// ---------- pounding your chest ----------
// Both fists have to hit, one after the other, and quickly. Gives back 1 for a hit and 2 when it is done
export class Chest {
  constructor() { this.in = [false, false]; this.old = [new V(), new V()]; this.n = 0; this.t = 9; this.last = -1; this.rest = 0; }
  // head and hands as the headset sees them, so running around does not count. turn: which way the head looks, flat
  update(dt, head, hands, turn, free) {
    this.t += dt; this.rest -= dt; if (this.t > 1) { this.n = 0; this.last = -1; } let got = 0; c.set(head.x - Math.sin(turn) * .1, head.y - .42, head.z - Math.cos(turn) * .1);
    hands.forEach((h, i) => { if (!h) { this.in[i] = true; return; } const d = h.distanceTo(c), fast = (this.old[i].distanceTo(c) - d) / dt; this.old[i].copy(h); if (this.in[i]) { if (d > .33) this.in[i] = false; return; } if (d > .27) return; this.in[i] = true; if (!free || fast < .7 || i === this.last || this.rest > 0) return; this.last = i; this.t = 0; got = 1; if (++this.n >= 4) { this.n = 0; this.rest = 3; got = 2; } });
    return got;
  }
}
const c = new V();

// ---------- hats that only a boss can give you ----------
export const BOSSHATS = {
  gulp: () => [paint('pebble', new THREE.SphereGeometry(.3, 12, 6, 0, 6.283, 0, 1.5), 0x6f8f4a, at(0, .1, 0, 1, .95, 1)), ...[-1, 1].flatMap(k => [paint('pebble', S(2), 0x6f8f4a, at(k * .15, .36, .1, .085)), paint('wet', S(1), 0xe0c050, at(k * .155, .38, .155, .055)), paint('wet', S(1), 0x14110c, at(k * .158, .385, .2, .022, .035, .015))]), ...[-.16, -.08, 0, .08, .16].map(x => paint('pebble', new THREE.ConeGeometry(.025, .07, 4), 0xe6dcc0, at(x, .11, .29 - x * x * 1.6, 1, 1, 1, Math.PI)))],
  pincer: () => [paint('pebble', new THREE.SphereGeometry(.28, 12, 6, 0, 6.283, 0, 1.3), 0xb8503a, at(0, .11, 0, 1, .8, 1)), ...[-1, 1].flatMap(k => [paint('pebble', tube([new V(k * .2, .25, 0), new V(k * .36, .36, 0), new V(k * .36, .5, .02)], [.05, .045, .05], 6, 2), 0xb8503a), paint('pebble', S(1), 0xc8604a, at(k * .36, .55, .02, .09, .1, .06)), paint('pebble', new THREE.ConeGeometry(.045, .2, 5), 0xd8705a, at(k * .31, .68, .02, 1, 1, 1, 0, 0, k * -.25)), paint('pebble', new THREE.ConeGeometry(.045, .2, 5), 0xd8705a, at(k * .42, .68, .02, 1, 1, 1, 0, 0, k * .25))])],
  squid: () => [paint('pebble', S(2), 0x7a5578, at(0, .32, -.03, .24, .26, .24)), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * .9 + .45, x = Math.sin(a), z = Math.cos(a); return paint('pebble', tube([new V(x * .17, .2, z * .17), new V(x * .3, .1, z * .3), new V(x * .33, -.04, z * .33), new V(x * .4, -.1, z * .4)], [.055, .045, .035, .015], 6, 2), i % 2 ? 0x7a5578 : 0x8e6688); }), ...[-1, 1].flatMap(k => [paint('wet', S(1), 0xe8dfc4, at(k * .09, .34, .18, .055)), paint('wet', S(1), 0x14110c, at(k * .09, .34, .225, .025))])],
  lamp: () => [paint('pebble', new THREE.SphereGeometry(.29, 12, 6, 0, 6.283, 0, 1.4), 0x2a2836, at(0, .1, 0)), ...[-.5, 0, .5].map(a => paint('pebble', new THREE.ConeGeometry(.04, .16, 4), 0x3c394c, at(0, .36 - Math.abs(a) * .1, -a * .35, 1, 1, 1, -a))), paint('pebble', tube([new V(0, .34, .08), new V(0, .58, .14), new V(0, .66, .32), new V(0, .54, .44)], [.035, .026, .02, .015], 6, 3), 0x2a2836), paint('bulb', S(2), 0xffe79a, at(0, .46, .46, .1), { fade: 0, each: c => c.multiplyScalar(1.5) })],
};
