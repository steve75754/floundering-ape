// All sounds are made in code, so there are no files to load.
let ac;
export function wake() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }
function tone(f0, f1, len, type = 'sine', vol = .2, when = 0) {
  if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
let nb;
function noise(len, freq, vol) {
  if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
}
export const sfx = {
  tap: v => { noise(.09, 500, .15 + v * .4); tone(150, 60, .09, 'sine', .15 + v * .2); },
  cast: () => noise(.25, 2500, .12), plop: () => { noise(.3, 900, .3); tone(500, 160, .15); }, splash: () => noise(.7, 1400, .5),
  bite: () => { tone(880, 880, .1, 'square', .08); tone(1175, 1175, .14, 'square', .08, .12); }, reel: () => tone(1500, 1100, .02, 'square', .03),
  warn: () => { for (let i = 0; i < 3; i++) tone(220, 190, .2, 'sawtooth', .13, i * .28); }, snap: () => { noise(.1, 5000, .4); tone(700, 90, .3, 'sawtooth', .12); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .2, i * .1)), coin: () => { tone(988, 988, .08, 'square', .07); tone(1319, 1319, .25, 'square', .07, .08); },
  ribbit: k => { for (let i = 0; i < 7; i++) tone(210 * k, 320 * k, .028, 'sawtooth', .14, i * .03); for (let i = 0; i < 8; i++) tone(300 * k, 430 * k, .03, 'sawtooth', .17, .27 + i * .032); },
};
