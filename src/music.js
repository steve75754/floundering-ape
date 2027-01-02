// The song of the big boss fight, written as notes. `node make-song.cjs` turns it into songs/big.mp3, which is what the game plays:
// making it takes too long for a headset to do by itself.
export const BEAT = .4, BARS = 32, SONG = BARS * 4 * BEAT, LEAD = 8 * 4 * BEAT; // 150 beats a minute. LEAD: the quiet part before the drop
const hz = n => 440 * 2 ** ((n - 69) / 12);
// E, with the half step above it, which is what makes it sound like trouble
const BASS = [[28, 28, 28, 29], [28, 28, 31, 29], [28, 28, 28, 29], [33, 31, 29, 27]], LEADS = [[0, 64], [1.5, 65], [2, 64], [3, 59], [4, 62], [5.5, 64], [6, 60], [7, 59], [8, 64], [9.5, 65], [10, 67], [11, 65], [12, 64], [13, 62], [14, 60], [15, 59]];
export function notes() { // [what, beat, length, pitch, loudness]. Kept apart from the sound so that it can be checked
  const l = [], add = (...n) => l.push(n);
  for (let b = 0; b < BARS; b++) { const t = b * 4, part = b < 8 ? 'creep' : b < 24 ? 'drop' : 'heavy';
    if (part === 'creep') {
      if (b % 4 === 0) { add('drone', t, 16, 28, .2); add('drone', t, 16, 35, .1); } add('kick', t, 1, 0, .5); add('kick', t + .75, 1, 0, .3); if (b !== 7) [[0, 76], [1, 77], [2.5, 71], [3.5, 70]].forEach(([o, n], i) => (b + i) % 3 && add('bell', t + o, 2, n - (b > 3 ? 12 : 0), .22));
      if (b === 6) for (let i = 0; i < 8; i++) add('snare', t + i / 2, .3, 0, .12 + i * .02); if (b === 7) { for (let i = 0; i < 12; i++) add('snare', t + i / 4, .2, 0, .25 + i * .02); add('rise', t - 4, 7, 0, .5); } // then one beat of nothing
    } else {
      const heavy = part === 'heavy', root = BASS[b % 4];
      for (let i = 0; i < 4; i++) { const n = root[i]; if (heavy) { add('bass', t + i, .9, n, .55); if (i === 0 || i === 1) add('kick', t + i * 1.5, 1, 0, 1); if (i === 2) add('snare', t + 2, .8, 0, .8); } else { add('kick', t + i, 1, 0, 1); for (const o of [.25, .5, .75]) add('bass', t + i + o, .22, o === .75 ? n + 12 : n, .5); if (i % 2) add('snare', t + i, .6, 0, .6); add('hat', t + i + .5, .2, 0, .25); add('hat', t + i + .25, .1, 0, .1); } }
      if (heavy) { for (const k of [0, 7, 12]) add('brass', t, 1.7, root[0] + 24 + k, .3); for (const k of [0, 7, 13]) add('brass', t + 2.5, 1.2, root[3] + 24 + k, .3); } if (b % 8 === 0) add('crash', t, 5, 0, .5);
      if (!heavy && b % 4 === 0) for (const [o, n] of LEADS) { add('lead', t + o, .8, n, .34); if (b >= 16) add('lead', t + o, .8, n + 12, .18); } if (b === 31) for (let i = 0; i < 8; i++) add('snare', t + 2 + i / 4, .2, 0, .3 + i * .05);
    } }
  return l;
}
export async function render(rate = 32000) {
  const c = new OfflineAudioContext(1, Math.round(SONG * rate), rate), squash = c.createDynamicsCompressor(), end = c.createGain(), dirt = c.createWaveShaper(), dirty = c.createGain(); end.gain.value = .6; squash.threshold.value = -14; squash.ratio.value = 8; squash.connect(end).connect(c.destination);
  dirt.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * 3.2) * .8); dirty.connect(dirt).connect(squash); const nb = c.createBuffer(1, rate * 2, rate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const env = (t, len, v, to, soft = .004) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(to); return g; };
  const osc = (type, f, t, len, to, f1) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(len, .12)); o.connect(to); o.start(t); o.stop(t + len); }, filt = (type, f, to, q = 1) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; }, hiss = (t, len, to) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(t, Math.random()); s.stop(t + len); };
  for (const [what, b, n, p, v] of notes()) { const t = b * BEAT, len = Math.min(n * BEAT, SONG - t), f = hz(p); if (len <= .01) continue;
    if (what === 'kick') osc('sine', 170, t, .32, env(t, .32, v, dirty), 46); if (what === 'snare') { const g = env(t, .2, v * .7, squash); hiss(t, .2, filt('bandpass', 1900, g, .6)); osc('triangle', 220, t, .1, env(t, .1, v * .5, squash), 140); } if (what === 'hat') hiss(t, .06, filt('highpass', 7000, env(t, .06, v, squash))); if (what === 'crash') hiss(t, len, filt('highpass', 3500, env(t, len, v * .6, squash)));
    if (what === 'bass') { const x = filt('lowpass', 900, env(t, len, v, dirty, .008), 5); x.frequency.setValueAtTime(1400, t); x.frequency.exponentialRampToValueAtTime(220, t + len); osc('sawtooth', f * 2, t, len, x); osc('sawtooth', f * 2.015, t, len, x); osc('sine', f, t, len, x); }
    if (what === 'lead') { const x = filt('lowpass', 3200, env(t, len, v, squash, .01)); osc('square', f, t, len, x); osc('sawtooth', f * 1.008, t, len, x); } if (what === 'brass') { const x = filt('lowpass', 1500, env(t, len, v, dirty, .03)); osc('sawtooth', f, t, len, x); osc('sawtooth', f * .992, t, len, x); }
    if (what === 'bell') { osc('sine', f, t, len, env(t, len, v, squash)); osc('sine', f * 2.76, t, len, env(t, len * .4, v * .4, squash)); } if (what === 'drone') { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len); const x = filt('lowpass', 260, g, 3); g.connect(squash); osc('sawtooth', f, t, len, x); osc('sawtooth', f * 1.01, t, len, x); }
    if (what === 'rise') { const g = c.createGain(); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(v, t + len); g.connect(squash); const x = filt('bandpass', 300, g, 2); x.frequency.setValueAtTime(300, t); x.frequency.exponentialRampToValueAtTime(6000, t + len); hiss(t, len, x); }
  }
  return c.startRendering();
}
