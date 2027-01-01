// The Driftbox: the big wooden computer in the Game Lodge. This file decides what is on each screen and
// what pressing does. It knows nothing about hands or 3D, so it can be tested without a headset.
import { Color, SRGBColorSpace as SRGB } from 'three';
export const W = 1024, H = 560, TABS = ['ROOM', 'NAME', 'COLOR', 'SETTINGS', 'PLAYERS'];

// Names are only ever picked from these lists and kept as three numbers, so nobody can type a rude or real name.
export const FIRST = ['Soggy', 'Sleepy', 'Salty', 'Mossy', 'Wobbly', 'Bouncy', 'Muddy', 'Sneaky', 'Jolly', 'Grumpy', 'Fuzzy', 'Zippy', 'Crunchy', 'Dizzy', 'Lucky', 'Misty', 'Rusty', 'Sandy', 'Splashy', 'Tangled', 'Toasty', 'Giggly', 'Windy', 'Golden', 'Breezy', 'Drifty', 'Speedy', 'Squeaky', 'Stormy', 'Brave'];
export const SECOND = ['Banana', 'Flounder', 'Coconut', 'Barnacle', 'Pickle', 'Noodle', 'Turnip', 'Otter', 'Puffin', 'Walrus', 'Lantern', 'Mango', 'Anchor', 'Bobber', 'Cactus', 'Dumpling', 'Froggy', 'Guppy', 'Kelp', 'Lobster', 'Mushroom', 'Pancake', 'Pebble', 'Penguin', 'Pretzel', 'Sardine', 'Seagull', 'Teapot', 'Turtle', 'Waffle'];
const SKIP = [69, 88]; // numbers with a second meaning
const wrap = (v, n) => ((v % n) + n) % n, whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
export const randomName = (r = Math.random) => { let n; do n = r() * 100 | 0; while (SKIP.includes(n)); return [r() * FIRST.length | 0, r() * SECOND.length | 0, n]; };
export const goodName = n => Array.isArray(n) && n.length === 3 && whole(n[0], FIRST.length) && whole(n[1], SECOND.length) && whole(n[2], 100) && !SKIP.includes(n[2]);
export const nameText = n => goodName(n) ? FIRST[n[0]] + SECOND[n[1]] + n[2] : 'Monkey';

// Fur is three sliders from 0 to 1: color, strength, brightness. They stay inside faded, natural shades.
const near01 = v => typeof v === 'number' && v >= 0 && v <= 1, hsl = f => [f[0], f[1] * .7, .1 + f[2] * .65];
export const goodFur = f => Array.isArray(f) && f.length === 3 && f.every(near01);
export const furHex = f => new Color().setHSL(...hsl(f), SRGB).getHex();
export const furFrom = hex => { const q = new Color(hex).getHSL({}, SRGB); return [q.h, Math.min(1, q.s / .7), Math.max(0, Math.min(1, (q.l - .1) / .65))]; };
const css = f => { const [h, s, l] = hsl(f); return `hsl(${h * 360} ${s * 100}% ${l * 100}%)`; };

export const SETTINGS = { turn: 'snap', speed: .2, volume: .8, edges: 1, blink: false };
export const goodSettings = s => { const o = { ...SETTINGS }; s ||= {}; if (['snap', 'smooth', 'off'].includes(s.turn)) o.turn = s.turn; for (const k of ['speed', 'volume']) if (near01(s[k])) o[k] = s[k]; if ([0, 1, 2].includes(s.edges)) o.edges = s.edges; o.blink = s.blink === true; return o; };
export const snapAngle = s => 15 + Math.round(s.speed * 5) * 15, smoothSpeed = s => 40 + s.speed * 200; // degrees, and degrees a second

// Room codes: 16 big keys, no vowels, nothing that looks like something else
export const KEYS = '0123456789BHJMPX', CODE = 6;

export class Computer {
  // save: { name, fur, set }. changed(what) is called after every change.
  constructor(save, changed = () => {}) { this.save = save; this.changed = changed; this.tab = 0; this.code = ''; this.note = ''; this.room = { code: null, players: [] }; this.stale = true; }
  // everything on the current screen. Keys and sliders can be touched, text cannot.
  widgets() {
    const s = this.save, l = [], text = (t, x, y, px = 34, o = {}) => l.push({ t: 'text', text: t, x, y, px, ...o }), key = (id, label, x, y, w, h = 84, on = false, o = {}) => l.push({ t: 'key', id, label, x, y, w, h, on, ...o });
    const slider = (id, v, x, y, w, o = {}) => l.push({ t: 'slider', id, v, x, y, w, h: 84, ...o });
    if (this.tab === 0) {
      text(this.room.code ? `Room ${this.room.code}` : 'You are playing alone', 40, 118, 34, { left: true }); text(`Players here: ${this.room.players.length + 1}`, W - 40, 118, 34, { right: true });
      for (let i = 0; i < CODE; i++) l.push({ t: 'slot', x: 212 + i * 102, y: 146, w: 90, h: 92, label: this.code[i] || '' });
      [...KEYS].forEach((k, i) => key('k' + k, k, 32 + (i % 8) * 121, 254 + (i >> 3) * 98, 113, 90));
      key('del', 'Delete', 32, 456, 230, 84); key('join', 'Join', 276, 456, 300, 84, this.code.length === CODE); key('make', 'Make a new room', 590, 456, 402, 84);
    } else if (this.tab === 1) {
      text(nameText(s.name), W / 2, 124, 66, { c: '#ffd98a' });
      [[FIRST[s.name[0]], 300], [SECOND[s.name[1]], 340], [String(s.name[2]), 250]].reduce((x, [w, wide], i) => { l.push({ t: 'slot', x, y: 262, w: wide, h: 76, label: w, px: 42 }); key(`n${i}+`, '▲', x, 172, wide, 80); key(`n${i}-`, '▼', x, 348, wide, 80); return x + wide + 22; }, 32);
      text('Pick each part, or:', 210, 496, 32, { c: '#a8cbb8' }); key('dice', 'Surprise me!', 440, 452, 552, 86);
    } else if (this.tab === 2) {
      const f = s.fur, steps = Array.from({ length: 13 }, (_, i) => i / 12);
      [['f0', 'Color', steps.map(v => css([v, Math.max(.55, f[1]), .55]))], ['f1', 'Strength', steps.map(v => css([f[0], v, f[2]]))], ['f2', 'Brightness', steps.map(v => css([f[0], f[1], v]))]].forEach(([id, n, g], i) => { text(n, 40, 148 + i * 112, 36, { left: true }); slider(id, f[i], 262, 106 + i * 112, 600, { grad: g }); });
      l.push({ t: 'swatch', x: 884, y: 106, w: 108, h: 308, c: css(f) }); key('ape', 'Classic ape', 32, 446, 300); key('lucky', 'Surprise me!', 346, 446, 320); text('Look at your hands!', 836, 488, 30, { c: '#a8cbb8' });
    } else if (this.tab === 3) {
      const q = s.set, row = (i, n) => text(n, 40, 126 + i * 92, 33, { left: true }), opts = (i, id, list, v) => list.forEach(([k, n], j) => key(`${id}:${k}`, n, 372 + j * 210, 86 + i * 92, 200, 80, k === v));
      row(0, 'Turning'); opts(0, 'turn', [['snap', 'Steps'], ['smooth', 'Smooth'], ['off', 'Off']], q.turn);
      row(1, 'Turn speed'); slider('speed', q.speed, 372, 176, 420); text(q.turn === 'smooth' ? `${Math.round(smoothSpeed(q))}° a sec` : q.turn === 'snap' ? `${snapAngle(q)}° a step` : 'off', 902, 218, 32);
      row(2, 'Volume'); slider('volume', q.volume, 372, 268, 420); text(`${Math.round(q.volume * 100)}%`, 902, 310, 32);
      row(3, 'Dark edges'); opts(3, 'edges', [[0, 'Off'], [1, 'Soft'], [2, 'Strong']], q.edges);
      row(4, 'Cannon flights'); opts(4, 'blink', [[false, 'See it'], [true, 'Go dark']], q.blink);
    } else {
      const p = this.room.players; text(`${nameText(s.name)}  (you)`, 40, 124, 38, { left: true, c: '#ffd98a' });
      p.slice(0, 4).forEach((q, i) => { text(nameText(q.name), 40, 212 + i * 92, 38, { left: true, c: q.blocked ? '#7d958a' : undefined }); key(`mute:${q.id}`, q.muted ? 'Muted' : 'Mute', 560, 170 + i * 92, 206, 82, !!q.muted); key(`block:${q.id}`, q.blocked ? 'Blocked' : 'Block', 782, 170 + i * 92, 210, 82, !!q.blocked); });
      if (!p.length) { text('Nobody else is here yet.', W / 2, 270, 42); text('Friends in your room will show up here,', W / 2, 340, 32, { c: '#a8cbb8' }); text('with a Mute and a Block button each.', W / 2, 384, 32, { c: '#a8cbb8' }); }
    }
    return l;
  }
  // what is under this spot of the screen (x and y in screen pixels)
  at(x, y) { return this.widgets().find(w => w.id && x >= w.x - 4 && x <= w.x + w.w + 4 && y >= w.y - 4 && y <= w.y + w.h + 4) || null; }
  open(i) { this.tab = i; this.note = ''; this.stale = true; }
  slide(id, x) { const w = this.widgets().find(q => q.id === id); if (w?.t !== 'slider') return; const v = Math.max(0, Math.min(1, (x - w.x - 24) / (w.w - 48))), s = this.save; if (id[0] === 'f') { if (s.fur[+id[1]] === v) return; s.fur[+id[1]] = v; this.changed('fur'); } else { if (s.set[id] === v) return; s.set[id] = v; this.changed('set'); } this.stale = true; }
  press(id) {
    const s = this.save, [k, v] = id.split(':'); this.note = ''; this.stale = true;
    if (/^k.$/.test(id)) { if (this.code.length < CODE) this.code += id[1]; }
    else if (k === 'del') this.code = this.code.slice(0, -1);
    else if (k === 'join' || k === 'make') this.note = k === 'join' && this.code.length < CODE ? `A code has ${CODE} letters or numbers` : 'Rooms are not switched on yet. Coming soon!';
    else if (/^n\d[+-]$/.test(id)) { const i = +id[1], d = id[2] === '+' ? 1 : -1, n = [FIRST.length, SECOND.length, 100][i]; do s.name[i] = wrap(s.name[i] + d, n); while (!goodName(s.name)); this.changed('name'); }
    else if (k === 'dice') { s.name = randomName(); this.changed('name'); }
    else if (k === 'ape') { s.fur = furFrom(0xa8633f); this.changed('fur'); }
    else if (k === 'lucky') { s.fur = [Math.random(), .35 + Math.random() * .65, .2 + Math.random() * .7]; this.changed('fur'); }
    else if (k === 'turn') { s.set.turn = v; this.changed('set'); } else if (k === 'edges') { s.set.edges = +v; this.changed('set'); } else if (k === 'blink') { s.set.blink = v === 'true'; this.changed('set'); }
    else if (k === 'mute' || k === 'block') { const p = this.room.players.find(q => String(q.id) === v); if (p) { const f = k === 'mute' ? 'muted' : 'blocked'; p[f] = !p[f]; this.changed('players'); } }
  }
  draw(x) {
    this.stale = false; const font = (px, b = 700) => x.font = `${b} ${px}px "Trebuchet MS", system-ui, sans-serif`, round = (a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
    const g = x.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 640); g.addColorStop(0, '#24514a'); g.addColorStop(1, '#0f2724'); round(0, 0, W, H, 46, g);
    x.strokeStyle = '#ffffff0b'; x.lineWidth = 3; for (let y = 12; y < H; y += 20) { x.beginPath(); for (let a = 0; a <= W; a += 32) x.lineTo(a, y + Math.sin(a * .02 + y * .05) * 4); x.stroke(); } // ripples, like looking into water
    x.textBaseline = 'middle'; x.textAlign = 'left'; font(44, 900); x.fillStyle = '#ffd98a'; x.fillText(TABS[this.tab], 40, 46); x.textAlign = 'right'; font(30); x.fillStyle = this.note ? '#ffb784' : '#a8cbb8'; x.fillText(this.note || 'The Driftbox', W - 40, 46, 700);
    for (const w of this.widgets()) {
      if (w.t === 'text') { font(w.px); x.textAlign = w.left ? 'left' : w.right ? 'right' : 'center'; x.fillStyle = w.c || '#f3e6c4'; x.fillText(w.text, w.x, w.y); continue; }
      if (w.t === 'swatch') { round(w.x, w.y, w.w, w.h, 26, w.c); continue; }
      if (w.t === 'slider') {
        const a = w.x + 24, n = w.w - 48, y = w.y + w.h / 2; let c = '#0b1d1a'; if (w.grad) { c = x.createLinearGradient(a, 0, a + n, 0); w.grad.forEach((q, i) => c.addColorStop(i / (w.grad.length - 1), q)); } round(a - 14, y - 17, n + 28, 34, 17, c); if (!w.grad) round(a - 14, y - 17, n * w.v + 28, 34, 17, '#c98a3c');
        x.beginPath(); x.arc(a + n * w.v, y, 33, 0, 7); x.fillStyle = '#f0dcae'; x.fill(); x.lineWidth = 7; x.strokeStyle = '#5b3d26'; x.stroke(); continue;
      }
      round(w.x, w.y, w.w, w.h, 20, w.t === 'slot' ? '#0b1d1a' : w.on ? '#c9772f' : '#7a583a'); if (w.t === 'key') round(w.x + 5, w.y + 5, w.w - 10, w.h - 16, 16, w.on ? '#e29a4a' : '#9a7450');
      font(w.px || (w.label.length > 1 ? 36 : 50)); x.textAlign = 'center'; x.fillStyle = w.t === 'slot' ? '#ffd98a' : w.on ? '#3a2110' : '#fff3d6'; x.fillText(w.label, w.x + w.w / 2, w.y + w.h / 2 - (w.t === 'key' ? 2 : 0), w.w - 20);
    }
  }
}
