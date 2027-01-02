// The big wooden computer in the games house. This file decides what is on each screen and
// what pressing does. It knows nothing about hands or 3D, so it can be tested without a headset.
import { blocky, fit } from './retro.js';
import { Color, SRGBColorSpace as SRGB } from 'three';
import { ROWS, SHORT, CODE, NAME, WHYS, BADGES, GIVEN, YANKS, badge, mayWear, earned, near01, goodName, goodCode, easyCode, rude, goodFur, nameText } from './shared.js';
import { paintBadge } from './badges.js';
import { ruleLines, wrap } from './rules.js';
export * from './shared.js';
export const W = 1024, H = 560, TABS = ['ROOM', 'NAME', 'COLOR', 'SETTINGS', 'PLAYERS', 'BADGES'];

// Fur is three sliders from 0 to 1: color, strength, brightness. They stay inside faded, natural shades.
const hsl = f => [f[0], f[1] * .7, .1 + f[2] * .65];
export const furHex = f => new Color().setHSL(...hsl(f), SRGB).getHex();
export const furFrom = hex => { const q = new Color(hex).getHSL({}, SRGB); return [q.h, Math.min(1, q.s / .7), Math.max(0, Math.min(1, (q.l - .1) / .65))]; };
const css = f => { const [h, s, l] = hsl(f); return `hsl(${h * 360} ${s * 100}% ${l * 100}%)`; };

export const SETTINGS = { turn: 'snap', speed: .2, volume: .8, edges: 1, blink: false, music: true, blood: true };
export const goodSettings = s => { const o = { ...SETTINGS }; s ||= {}; if (['snap', 'smooth', 'off'].includes(s.turn)) o.turn = s.turn; for (const k of ['speed', 'volume']) if (near01(s[k])) o[k] = s[k]; if ([0, 1, 2].includes(s.edges)) o.edges = s.edges; o.blink = s.blink === true; o.music = s.music !== false; o.blood = s.blood !== false; return o; };
export const snapAngle = s => 15 + Math.round(s.speed * 5) * 15, smoothSpeed = s => 40 + s.speed * 200; // degrees, and degrees a second

export class Computer {
  // save: { name, fur, set, agreed }. changed(what) is called after every change. online(what, details) asks for something to happen in a room.
  constructor(save, changed = () => {}, online = null) { this.save = save; this.changed = changed; this.online = online; this.tab = 0; this.code = ''; this.typing = null; this.note = ''; this.view = null; this.room = { code: null, players: [] }; this.stale = true; }
  // the badges you can wear: earned ones from your save, the others as the server last said
  has(b) { const s = this.save; return b.kind === 'earned' ? earned(s)[b.id] : mayWear(b.id, !!s.owner, s.given || []); }
  // everything on the current screen. Keys and sliders can be touched, text cannot.
  widgets() {
    const s = this.save, l = [], text = (t, x, y, px = 34, o = {}) => l.push({ t: 'text', text: t, x, y, px, ...o }), key = (id, label, x, y, w, h = 84, on = false, o = {}) => l.push({ t: 'key', id, label, x, y, w, h, on, ...o });
    const slider = (id, v, x, y, w, o = {}) => l.push({ t: 'slider', id, v, x, y, w, h: 84, ...o });
    // a whole keyboard, with big keys so they are easy to press with a fist
    const board = () => { ROWS.forEach((r, j) => [...r].forEach((k, i) => key('k' + k, k, 32 + [0, 0, 48, 0][j] + i * 97, 178 + j * 73, 89, 67))); key('del', 'Delete', 711, 397, 281, 67); };
    const box = (t, hint) => l.push({ t: 'slot', x: 32, y: 88, w: 960, h: 80, label: t ? t + '_' : hint, px: t ? 77 : 44, dim: !t });
    if (this.view) this.extra(text, key, l);
    else if (this.tab === 0 && this.room.code) {
      text('Your room code', W / 2, 124, 44); l.push({ t: 'slot', x: 137, y: 166, w: 750, h: 120, label: this.room.code, px: 99 });
      text('Only give it to friends you know', W / 2, 330, 34, { c: '#8f9a8c' }); text(`Players here: ${this.room.players.length + 1}`, W / 2, 388, 40); key('leave', 'Leave the room', 312, 440, 400, 90);
    } else if (this.tab === 0) {
      box(this.code, this.room.busy ? 'Connecting...' : 'Type any code you want'); board();
      const full = this.code.length >= SHORT; key('make', 'Make this room', 32, 472, 472, 76, full); key('join', 'Join this room', 520, 472, 472, 76, full);
    } else if (this.tab === 1) {
      box(this.typing ?? nameText(s.name).toUpperCase(), 'Type your name'); board();
      key('k ', 'Space', 32, 472, 472, 76); key('name', this.typing === null ? 'This is you' : 'Save my name', 520, 472, 472, 76, this.typing !== null);
    } else if (this.tab === 2) {
      const f = s.fur, steps = Array.from({ length: 13 }, (_, i) => i / 12);
      [['f0', 'Color', steps.map(v => css([v, Math.max(.55, f[1]), .55]))], ['f1', 'Strength', steps.map(v => css([f[0], v, f[2]]))], ['f2', 'Brightness', steps.map(v => css([f[0], f[1], v]))]].forEach(([id, n, g], i) => { text(n, 40, 148 + i * 112, 36, { left: true }); slider(id, f[i], 262, 106 + i * 112, 600, { grad: g }); });
      l.push({ t: 'swatch', x: 884, y: 106, w: 108, h: 308, c: css(f) }); key('ape', 'Default', 32, 446, 300); key('lucky', 'Random', 346, 446, 320); text('See your hands', 836, 488, 30, { c: '#8f9a8c' });
    } else if (this.tab === 3) {
      const q = s.set, row = (i, n) => text(n, 40, 126 + i * 92, 33, { left: true }), opts = (i, id, list, v) => list.forEach(([k, n], j) => key(`${id}:${k}`, n, 372 + j * 210, 86 + i * 92, 200, 80, k === v));
      row(0, 'Turning'); opts(0, 'turn', [['snap', 'Steps'], ['smooth', 'Smooth'], ['off', 'Off']], q.turn);
      row(1, 'Turn speed'); slider('speed', q.speed, 372, 176, 420); text(q.turn === 'smooth' ? `${Math.round(smoothSpeed(q))} deg a sec` : q.turn === 'snap' ? `${snapAngle(q)} deg a step` : 'off', 902, 218, 32);
      row(2, 'Volume'); slider('volume', q.volume, 372, 268, 420); text(`${Math.round(q.volume * 100)}%`, 902, 310, 32);
      row(3, 'Dark edges'); opts(3, 'edges', [[0, 'Off'], [1, 'Soft'], [2, 'Strong']], q.edges);
      row(4, 'Cannon flights'); opts(4, 'blink', [[false, 'See it'], [true, 'Dark']], q.blink); key('music:' + !q.music, q.music ? 'Music: on' : 'Music: off', 804, 454, 188, 80, q.music);
    } else if (this.tab === 5) {
      BADGES.forEach((b, i) => { const has = this.has(b), on = has && s.badge === b.id; l.push({ t: 'badge', id: 'wear:' + b.id, badge: b.id, has, on, label: b.name, how: on ? 'WEARING IT' : has ? 'WEAR IT' : b.id === 'yanked' ? `PULLED IN ${Math.min(YANKS, s.yanks || 0)}/${YANKS}` : b.how, x: 20 + i % 6 * 165, y: 90 + (i / 6 | 0) * 234, w: 160, h: 226 }); });
    } else {
      const p = this.room.players, own = !!this.room.owner, guard = !own && !!this.room.guard, B = own ? [[356, 92], [454, 106], [566, 122], [694, 88], [788, 80], [874, 118]] : guard ? [[356, 140], [504, 156], [668, 166], [842, 150]] : [[356, 200], [566, 200], [776, 216]]; text(`${nameText(s.name)}  (${own ? 'owner' : guard ? 'dock guard' : 'you'})`, 40, 124, 34, { left: true, c: '#e0c060' }); if (own) key('desk:0', 'Reports', 776, 92, 216, 66);
      p.slice(0, 5).forEach((q, i) => { const y = 172 + i * 76, b = (k, n, on) => key(`${k}:${q.id}`, n, B[k2[k]][0], y, B[k2[k]][1], 68, on), k2 = { mute: 0, block: 1, report: 2, kick: 3, ban: 4, badge: 5 }; text(nameText(q.name), 40, y + 34, 33, { left: true, c: q.blocked ? '#6b6f66' : undefined }); b('mute', q.muted ? 'Muted' : 'Mute', !!q.muted); b('block', q.blocked ? 'Blocked' : 'Block', !!q.blocked); b('report', 'Report'); if (own || guard) b('kick', 'Kick'); if (own) { b('ban', 'Ban'); if (this.room.badges) b('badge', 'Badge', !!q.given?.length); } });
      if (!p.length) { text('Nobody else is here yet', W / 2, 290, 42); text('Friends in your room show up here', W / 2, 360, 32, { c: '#8f9a8c' }); }
    }
    return l;
  }
  // screens that open on top of a tab: the rules, reporting somebody, "are you sure", and the owner's list
  extra(text, key, l) {
    const v = this.view;
    if (v.is === 'rules') { ruleLines(54).forEach((t, i) => text(t, 26, 108 + i * 38, 33, { left: true })); key('agree', 'I will follow the rules', 32, 460, 640, 84); key('back', 'Back', 692, 460, 300, 84); }
    else if (v.is === 'report') { text(`Report ${nameText(v.name)}`, W / 2, 124, 44, { c: '#e0c060' }); text('What did they do?', W / 2, 184, 34); WHYS.forEach((y, i) => key('why:' + i, y, 112 + (i % 2) * 410, 226 + (i >> 1) * 104, 390, 92)); key('back', 'Back', 362, 456, 300, 84); }
    else if (v.is === 'sure') { text('Are you sure?', W / 2, 160, 66, { c: '#e0c060' }); text(v.text, W / 2, 250, 44); if (v.more) text(v.more, W / 2, 310, 34, { c: '#8f9a8c' }); key('yes', 'Yes', 112, 380, 390, 110); key('back', 'No', 522, 380, 390, 110); }
    else if (v.is === 'give') {
      const q = this.room.players.find(q => q.id === v.id), d = this.room.desk; text(`Badges for ${nameText(v.name)}`, W / 2, 118, 40, { c: '#e0c060' });
      GIVEN.forEach((id, i) => { const b = badge(id), has = !!q?.given?.includes(id), end = id === 'first' && d?.ended && !has; l.push({ t: 'badge', id: end ? undefined : 'give:' + id, badge: id, has: !end, on: has, label: b.name, how: !q ? 'THEY LEFT' : has ? 'TAKE IT BACK' : end ? 'ENDED FOREVER' : 'GIVE IT', x: 124 + i * 262, y: 158, w: 250, h: 236 }); });
      text(d?.ended ? 'A dock guard can kick people, but not ban' : 'Everybody gets FIRST CAST until you end it', W / 2, 424, 30, { c: '#8f9a8c' }); if (d && !d.ended) key('endfirst', 'End FIRST CAST forever', 32, 460, 640, 84); key('back', 'Back', 692, 460, 300, 84);
    } else if (v.is === 'desk') {
      const d = this.room.desk, bans = v.bans === 1, who = v.bans === 2, l = d ? (who ? d.badges || [] : bans ? d.bans : d.reports) : [], n = 4, at = Math.min(v.at, Math.max(0, Math.ceil(l.length / n) - 1)); key('desk:0', 'Reports', 32, 92, 230, 66, !bans && !who); key('desk:1', 'Bans', 272, 92, 180, 66, bans); if (this.room.badges) key('desk:2', 'Badges', 462, 92, 230, 66, who); key('back', 'Back', 776, 92, 216, 66);
      if (!l.length) text(d ? 'The list is empty' : 'Loading...', W / 2, 310, 42); l.slice(at * n, at * n + n).forEach((r, i) => { const y = 176 + i * 74; text(nameText(r.name), 40, y + 33, 33, { left: true }); if (who) { text(badge(r.badge)?.name || '', 430, y + 33, 33, { left: true }); return key(`take:${r.tag}:${r.badge}`, 'Take back', 776, y, 216, 66); } if (!bans) text(`${r.why} ${r.room}`, 400, y + 33, 33, { left: true }); key(`${bans ? 'unban' : 'rban'}:${r.tag}:${i}`, bans ? 'Unban' : 'Ban', 776, y, 216, 66); });
      if (at > 0) key('page:-1', 'Newer', 32, 478, 300, 70); if ((at + 1) * n < l.length) key('page:1', 'Older', 346, 478, 300, 70);
    }
  }
  // what is under this spot of the screen (x and y in screen pixels)
  at(x, y) { return this.widgets().find(w => w.id && x >= w.x - 4 && x <= w.x + w.w + 4 && y >= w.y - 4 && y <= w.y + w.h + 4) || null; }
  open(i) { this.tab = i; this.typing = null; this.note = ''; this.view = null; this.stale = true; }
  slide(id, x) { const w = this.widgets().find(q => q.id === id); if (w?.t !== 'slider') return; const v = Math.max(0, Math.min(1, (x - w.x - 24) / (w.w - 48))), s = this.save; if (id[0] === 'f') { if (s.fur[+id[1]] === v) return; s.fur[+id[1]] = v; this.changed('fur'); } else { if (s.set[id] === v) return; s.set[id] = v; this.changed('set'); } this.stale = true; }
  press(id) {
    const s = this.save, [k, v, v2] = id.split(':'), them = this.room.players.find(q => String(q.id) === v), ask = (w, d) => this.online?.(w, d); this.note = ''; this.stale = true;
    if (/^k.$/.test(id)) { if (this.tab === 1) { const t = this.typing ?? ''; if (t.length < NAME && (id[1] !== ' ' || (t && !t.endsWith(' ')))) this.typing = t + id[1]; } else if (this.code.length < CODE) this.code += id[1]; } // the first letter starts a new name
    else if (k === 'del') { if (this.tab === 1) this.typing = (this.typing ?? nameText(s.name).toUpperCase().slice(0, NAME)).slice(0, -1); else this.code = this.code.slice(0, -1); }
    else if (k === 'name') { if (this.typing === null) return; const n = this.typing.trim(); if (goodName(n)) { s.name = n; this.typing = null; this.note = 'Saved'; this.changed('name'); } else this.note = n.length < 2 ? 'Too short' : rude(n) ? 'No. Pick a different name' : !/[A-Z]/.test(n) ? 'Use some letters too' : 'Too many numbers'; }
    else if (k === 'join' || k === 'make') {
      if (!goodCode(this.code)) this.note = `A code has ${SHORT} to ${CODE} letters or numbers`; else if (k === 'make' && easyCode(this.code)) this.note = 'Too easy to guess. Try another'; else if (!this.online) this.note = 'Rooms are not switched on yet'; else if (this.room.busy) this.note = 'Connecting...';
      else if (!s.agreed) this.view = { is: 'rules', next: k }; else ask(k, this.code);
    } else if (k === 'agree') { const n = this.view?.next; this.view = null; s.agreed = true; this.changed('agreed'); if (n) ask(n, this.code); }
    else if (k === 'leave') ask('leave');
    else if (k === 'back') this.view = this.view?.back || null;
    else if (k === 'report' && them) this.view = { is: 'report', id: them.id, name: them.name };
    else if (k === 'why' && this.view) { const w = this.view; this.view = { is: 'sure', text: `Report ${nameText(w.name)}: ${WHYS[v]}`, more: 'They are not told. You will also block them', back: w, run: ['report', { id: w.id, why: WHYS[v] }] }; }
    else if ((k === 'kick' || k === 'ban') && them) this.view = { is: 'sure', text: `${k === 'kick' ? 'Kick' : 'Ban'} ${nameText(them.name)}`, more: k === 'kick' ? 'They cannot come back to this room' : 'They cannot join any room', run: [k, { id: them.id }] };
    else if (k === 'rban') { const q = this.room.desk?.reports.find(r => r.tag === v); if (q) this.view = { is: 'sure', text: `Ban ${nameText(q.name)}`, more: 'They cannot join any room', back: this.view, run: ['ban', { id: v }] }; }
    else if (k === 'unban') ask('unban', { id: v });
    else if (k === 'yes' && this.view?.run) { const [w, d] = this.view.run; this.view = ['desk', 'give'].includes(this.view.back?.is) ? this.view.back : null; ask(w, d); if (w === 'report') this.note = 'Reported. Thank you'; }
    else if (k === 'desk') { this.view = { is: 'desk', bans: +v, at: 0 }; ask('desk'); } else if (k === 'page' && this.view) this.view.at = Math.max(0, this.view.at + +v);
    else if (k === 'wear') { const b = badge(v); if (!b) return; if (!this.has(b)) this.note = 'You do not have this one yet'; else { s.badge = s.badge === v ? 'none' : v; this.changed('badge'); } }
    else if (k === 'badge' && them) { this.view = { is: 'give', id: them.id, name: them.name }; ask('desk'); }
    else if (k === 'give' && this.view?.is === 'give') { // guards can kick, and a badge taken back may be gone for good, so those ask first
      const w = this.view, q = this.room.players.find(q => q.id === w.id), b = badge(v); if (!q || !b) return; const on = !q.given?.includes(v), d = { id: w.id, badge: v, on }, gone = !on && v === 'first' && this.room.desk?.ended;
      if (v === 'guard' && on || !on) this.view = { is: 'sure', text: on ? `Make ${nameText(w.name)} a dock guard` : `Take back ${b.name}`, more: on ? 'They can kick people from any room they are in' : gone ? 'You can never give it again' : 'You can give it again later', back: w, run: ['give', d] }; else ask('give', d); }
    else if (k === 'take') { const q = this.room.desk?.badges?.find(r => r.tag === v && r.badge === v2); if (q) this.view = { is: 'sure', text: `Take ${badge(v2)?.name} from ${nameText(q.name)}`, more: 'You can give it again later', back: this.view, run: ['give', { id: v, badge: v2, on: false }] }; }
    else if (k === 'endfirst') this.view = { is: 'sure', text: 'End FIRST CAST forever', more: 'Do this on release day. There is no undo', back: this.view, run: ['endfirst'] };
    else if (k === 'ape') { s.fur = furFrom(0xa8633f); this.changed('fur'); }
    else if (k === 'lucky') { s.fur = [Math.random(), .35 + Math.random() * .65, .2 + Math.random() * .7]; this.changed('fur'); }
    else if (k === 'turn') { s.set.turn = v; this.changed('set'); } else if (k === 'edges') { s.set.edges = +v; this.changed('set'); } else if (k === 'music') { s.set.music = v === 'true'; this.changed('set'); } else if (k === 'blink') { s.set.blink = v === 'true'; this.changed('set'); }
    else if (k === 'mute' || k === 'block') { if (them) { const f = k === 'mute' ? 'muted' : 'blocked'; them[f] = !them[f]; ask(k, { id: them.id, on: them[f] }); this.changed('players'); } }
  }
  draw(x) { // plain square letters and flat boxes
    this.stale = false; const box = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); }, size = px => Math.max(2, Math.round(px / 11));
    const text = (t, a, y, s, c, side = 0) => blocky(x, t, a + side * t.length * 3 * s, Math.round(y - 3.5 * s), s, c); // side: 1 starts at a, -1 ends at a
    box(0, 0, W, H, '#1b211d'); box(0, 76, W, 4, '#3b443c'); text(TABS[this.tab], 40, 42, 5, '#e0c060', 1); text(this.note || (this.view ? 'Computer' : this.tab === 0 ? 'Only tell friends the code' : this.tab === 1 ? 'Not your full real name' : 'Computer'), W - 40, 42, 3, this.note ? '#d89060' : '#8f9a8c', -1);
    for (const w of this.widgets()) {
      if (w.t === 'text') text(w.text, w.x, w.y, size(w.px), w.c || '#d8d2c0', w.left ? 1 : w.right ? -1 : 0);
      else if (w.t === 'badge') { box(w.x, w.y, w.w, w.h, w.on ? '#b3a272' : w.has ? '#4a463c' : '#262b26'); paintBadge(x, w.badge, Math.round(w.x + w.w / 2 - 72), w.y + 8, 9, w.has ? null : '#0c100d'); fit(x, w.label, w.x + w.w / 2, w.y + w.h - 54, w.w - 2, 3, w.on ? '#1d1813' : w.has ? '#e6e0d0' : '#8f9a8c'); const l = wrap(w.how, 13); l.forEach((t, i) => fit(x, t, w.x + w.w / 2, w.y + w.h - (l.length > 1 ? 31 - i * 18 : 22), w.w - 2, 2, w.on ? '#1d1813' : w.has ? '#e0c060' : '#8f9a8c')); }
      else if (w.t === 'swatch') box(w.x, w.y, w.w, w.h, w.c);
      else if (w.t === 'slider') {
        const a = w.x + 24, n = w.w - 48, y = w.y + w.h / 2; box(a - 18, y - 20, n + 36, 40, '#0c100d');
        if (w.grad) w.grad.forEach((q, i, l) => box(a - 14 + (n + 28) * i / l.length, y - 16, (n + 28) / l.length + 1, 32, q)); else box(a - 14, y - 16, n * w.v + 14, 32, '#8a7a4c');
        box(a + n * w.v - 16, y - 36, 32, 72, '#1d1813'); box(a + n * w.v - 11, y - 31, 22, 62, '#d8d2c0');
      } else { box(w.x, w.y, w.w, w.h, w.t === 'slot' ? '#0c100d' : w.on ? '#b3a272' : '#4a463c'); fit(x, w.label, w.x + w.w / 2, w.y + w.h / 2, w.w - 12, w.px ? size(w.px) : w.label.length > 1 ? 4 : 6, w.dim ? '#6b6f66' : w.t === 'slot' ? '#e0c060' : w.on ? '#1d1813' : '#e6e0d0'); }
    }
  }
}
