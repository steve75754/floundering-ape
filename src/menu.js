// The start screen: what you see before you put the game on your head. The same settings are on the computer in the game.
import { NEWS, BOAT, FIXED } from './news.js';
import { RULES } from './rules.js';
export const TABS = ['how', 'settings', 'updates', 'rules', 'stats'];
const HOW = [['Move', 'Push the ground with your hands. Push harder to go faster.'], ['Climb', 'Hold grip on almost anything.'], ['Fish', 'Hold trigger, swing, and let go. When it bites, pull the rod up. Then hold trigger to reel.'], ['Big fish', 'Hold on to something, or it pulls you in.'], ['Dig', 'Your shovel is behind your shoulder. Hit the dirt three times.'], ['Buttons', 'A puts the rod away. X takes out a fish to slap with. Y changes bait. B stops a game.'], ['Your bag', 'Turn your left palm up.'], ['Friends', 'Use the computer by the lake. Make a room and give your friends the code.']];
const $ = id => document.getElementById(id), el = (t, text, to, o = {}) => { const e = Object.assign(document.createElement(t), o); if (text != null) e.textContent = text; to?.append(e); return e; };
export function menu({ save, changed, stats }) {
  let open = null; const box = $('panel'), own = $('own');
  const pick = (to, name, key, list) => { const r = el('div', null, to, { className: 'row' }); el('b', name, r); const g = el('span', null, r); for (const [v, label] of list) { const b = el('button', label, g); b.dataset.set = `${key}:${v}`; b.setAttribute('aria-pressed', save.set[key] === v); b.onclick = () => { save.set[key] = v; changed(); for (const q of g.children) q.setAttribute('aria-pressed', q === b); }; } };
  const slide = (to, name, key) => { const r = el('label', null, to, { className: 'row' }); el('b', name, r); const i = el('input', null, r, { type: 'range', min: 0, max: 100, step: 5, value: Math.round(save.set[key] * 100) }); i.dataset.set = key; i.oninput = () => { save.set[key] = i.value / 100; changed(); }; };
  const draw = { how: b => HOW.forEach(([h, t]) => { const p = el('p', null, b); el('b', h + ': ', p); p.append(t); }),
    settings: b => { slide(b, 'Volume', 'volume'); pick(b, 'Music', 'music', [[true, 'On'], [false, 'Off']]); pick(b, 'Blood', 'blood', [[true, 'On'], [false, 'Off']]); pick(b, 'Turning', 'turn', [['snap', 'Steps'], ['smooth', 'Smooth'], ['off', 'Off']]); slide(b, 'Turn speed', 'speed'); pick(b, 'Dark edges', 'edges', [[0, 'Off'], [1, 'Soft'], [2, 'Strong']]); el('p', 'Dark edges help if moving makes you feel sick.', b); },
    updates: b => { el('p', `The boat is ${Math.round(BOAT / FIXED * 100)}% fixed.`, b); for (const n of NEWS) { el('b', n.name, b, { className: 'head' }); const u = el('ul', null, b); for (const l of n.lines) el('li', l, u); } },
    rules: b => { const o = el('ol', null, b); for (const r of RULES) el('li', r, o); },
    stats: b => stats().forEach(([h, t]) => { const r = el('div', null, b, { className: 'row' }); el('b', h, r); el('span', t, r); }) };
  const show = t => { open = open === t ? null : t; for (const q of TABS) $('t-' + q).setAttribute('aria-expanded', open === q); box.hidden = !open; own.hidden = open !== 'settings'; const b = $('page'); b.textContent = ''; if (open) draw[open](b); box.scrollTop = 0; };
  for (const t of TABS) $('t-' + t).onclick = () => show(t); return { show, close: () => open && show(open) };
}
