// Clues about a place nobody can go to yet: ripped posters on the walls, and lost things on the ground. Never say what they mean.
import * as THREE from 'three';
import { S, at, paint, merge, tube } from './surfaces.js';
const V = THREE.Vector3;
// each line: text, height, size, color. They start at the left, so the rip eats the end of them
export const POSTERS = [
  { sky: '#141a3c', lines: [['COME TO', 8, 1, '#e8e0c0'], ['BLUE LOBS', 20, 2, '#58b8f0']], claw: true },
  { sky: '#2a1436', lines: [['OPEN ALL NIGHT', 8, 1, '#f0d040'], ['IT IS ALWAYS', 84, 1, '#e8e0c0'], ['NIGHT HERE', 94, 1, '#e8e0c0']], moon: true },
  { sky: '#103038', lines: [['300 HATS', 8, 1, '#f08050'], ['1 STREET', 18, 1, '#f08050'], ['TAKE THE BOAT', 94, 1, '#e8e0c0']] },
];
// the paint of one poster. x is a 72 x 108 canvas
export function drawPoster(x, p, n, write) {
  const W = 72, H = 108; let q = n * 77 + 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647, box = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  x.clearRect(0, 0, W, H); box(p.sky, 0, 0, W, H); if (p.moon) { box('#e8e0c0', 44, 24, 12, 12); box(p.sky, 50, 22, 8, 10); }
  for (let a = 0; a < W;) { const w = 7 + (r() * 7 | 0), h = 14 + (r() * 26 | 0); box('#080a14', a, 78 - h, w, h); for (let i = a + 1; i < a + w - 2; i += 3) for (let j = 80 - h; j < 76; j += 4) if (r() < .55) box(['#f0d040', '#f08050', '#58b8f0', '#f070b0'][r() * 4 | 0], i, j, 2, 2); a += w; }
  box('#0c1020', 0, 78, W, 30); if (p.claw) for (const [a, b, w, h] of [[14, 84, 8, 20], [10, 82, 6, 12], [22, 82, 5, 10], [12, 100, 12, 6]]) box('#3888d0', a, b, w, h);
  p.lines.forEach(([t, y, s, c]) => write(x, t, 5, y, s, c)); for (let i = 0; i < 260; i++) { x.fillStyle = r() < .5 ? '#0002' : '#fff1'; x.fillRect(r() * W | 0, r() * H | 0, 2, 2); } // old and dirty
  let e = 50 + r() * 6; for (let y = 0; y < H; y += 2) { e = Math.max(40, Math.min(66, e + (r() - .5) * 7)); const k = e | 0; x.clearRect(k, y, W, 2); box('#cfc6ae', k - 2, y, 2, 2); } // ripped
}
export const THINGS = [
  { id: 'ticket', says: 'A boat ticket. One way. The name of the place is smudged', make: () => [paint('skin', new THREE.BoxGeometry(.34, .012, .17), 0xe8d9a0, at(0, .02, 0)), paint('skin', new THREE.BoxGeometry(.05, .014, .17), 0x3888d0, at(-.1, .021, 0)), ...[-.03, .03].map(z => paint('skin', new THREE.BoxGeometry(.16, .014, .015), 0x3a3428, at(.05, .021, z)))] },
  { id: 'shades', says: 'Sunglasses. It says: ONLY WEAR AT NIGHT', make: () => [...[-1, 1].flatMap(k => [paint('wet', new THREE.BoxGeometry(.15, .1, .025), 0x14161c, at(k * .09, .07, 0)), paint('wet', new THREE.BoxGeometry(.04, .03, .03), 0x58b8f0, at(k * .09 - .03, .09, .002)), paint('pebble', tube([new V(k * .165, .1, 0), new V(k * .165, .09, -.16), new V(k * .16, .02, -.22)], [.012, .012, .01], 5, 1), 0xd04890)]), paint('pebble', new THREE.BoxGeometry(.06, .02, .025), 0xd04890, at(0, .1, 0))] },
  { id: 'receipt', says: 'A receipt: 1 jacket, 1 chain, 4 hats. 48,000 fish bits?!', make: () => [paint('skin', new THREE.BoxGeometry(.15, .012, .4), 0xe9e6da, at(0, .02, 0)), ...[0, 1, 2, 3, 4, 5].map(i => paint('skin', new THREE.BoxGeometry(i === 5 ? .11 : .07 + i % 3 * .015, .014, .016), i === 5 ? 0xb03030 : 0x3a3a3a, at(0, .021, -.15 + i * .055)))] },
];
export const makeThing = t => merge(t.make());
