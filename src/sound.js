// All sounds are made in code, so there are no files to load.
let ac, master, loud = .8;
const out = () => { if (!master) { master = ac.createGain(); master.gain.value = loud / .8; master.connect(ac.destination); } return master; };
export function volume(v) { loud = v; if (master) master.gain.value = v / .8; } // .8 is how loud the game always was
export function wake() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }
function tone(f0, f1, len, type = 'sine', vol = .2, when = 0) {
  if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out()); o.start(t); o.stop(t + len);
}
let nb;
function noise(len, freq, vol) {
  if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out()); s.start(t); s.stop(t + len);
}
// songs: played in a loop, and quieter than everything else
let track = null; const songs = {}, CALM = new Set(['lake', 'piano', 'graves']);
export async function loadSong(name) { try { const r = await fetch(`songs/${name}.mp3`); if (r.ok) songs[name] = await ac.decodeAudioData(await r.arrayBuffer()); } catch {} } // no music is better than no game
export function music(name, from, on, again = 0) { // from: seconds into the song. again: where it goes on from after the end. Call it all the time; it only does something when something changed
  const buf = songs[name], want = on && ac && buf ? name : null; if (want === (track?.name ?? null)) return; if (track) { const { s, g } = track; const slow = CALM.has(track.name) && !want ? .6 : .12; g.gain.setTargetAtTime(0, ac.currentTime, slow); s.stop(ac.currentTime + slow * 6); track = null; } if (!want) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; s.loopStart = again; g.gain.value = 0; g.gain.setTargetAtTime(CALM.has(name) ? .4 : .5, ac.currentTime, CALM.has(name) ? .9 : .01); s.connect(g).connect(out()); s.start(0, from < buf.duration ? Math.max(0, from) : again + (from - again) % (buf.duration - again)); track = { name, s, g };
}
export function dropSong(name) { if (track?.name !== name) delete songs[name]; } // a song takes a lot of memory, so only the ones we need are kept
export const playing = () => track?.name ?? null;
export const sfx = {
  tap: v => { noise(.09, 500, .15 + v * .4); tone(150, 60, .09, 'sine', .15 + v * .2); },
  cast: () => noise(.25, 2500, .12), plop: () => { noise(.3, 900, .3); tone(500, 160, .15); }, splash: () => noise(.7, 1400, .5),
  bite: () => { tone(880, 880, .1, 'square', .08); tone(1175, 1175, .14, 'square', .08, .12); }, reel: () => tone(1500, 1100, .02, 'square', .03),
  warn: () => { for (let i = 0; i < 3; i++) tone(220, 190, .2, 'sawtooth', .13, i * .28); }, snap: () => { noise(.1, 5000, .4); tone(700, 90, .3, 'sawtooth', .12); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .2, i * .1)), coin: () => { tone(988, 988, .08, 'square', .07); tone(1319, 1319, .25, 'square', .07, .08); },
  ribbit: k => { for (let i = 0; i < 7; i++) tone(210 * k, 320 * k, .028, 'sawtooth', .14, i * .03); for (let i = 0; i < 8; i++) tone(300 * k, 430 * k, .03, 'sawtooth', .17, .27 + i * .032); },
};
Object.assign(sfx, {
  siren: () => { for (let i = 0; i < 2; i++) { tone(380, 760, 1, 'sawtooth', .09, i * 2); tone(760, 380, 1, 'sawtooth', .09, 1 + i * 2); } }, nuke: () => { noise(5, 220, 1); noise(1.2, 1600, .7); tone(70, 22, 4, 'sine', .8); tone(140, 30, 1.5, 'sawtooth', .25); }, fall: () => tone(1900, 300, 3.8, 'sine', .12), defeat: () => [330, 262, 196, 165].forEach((f, i) => { tone(f, f * .99, .9, 'sawtooth', .16, i * .28); tone(f / 2, f / 2, 1, 'square', .08, i * .28); }),
  gun: () => { noise(.12, 1800, .35); tone(260, 70, .12, 'triangle', .25); }, roar: () => { noise(1.3, 380, .6); tone(95, 48, 1.3, 'sawtooth', .22); tone(70, 40, 1.5, 'sawtooth', .18, .1); }, thud: () => { noise(.1, 600, .18); tone(180, 90, .08, 'sine', .18); }, crit: () => { tone(620, 900, .09, 'square', .06); noise(.08, 1400, .2); },
  drum: () => { noise(.06, 420, .4); tone(130, 62, .16, 'sine', .55); }, pound: () => { noise(.9, 700, .35); tone(150, 210, .25, 'sawtooth', .16); tone(210, 120, .7, 'sawtooth', .16, .25); }, glass: () => { tone(1900, 1850, .12, 'sine', .12); tone(2600, 2500, .18, 'sine', .08, .06); },
  rip: () => { noise(.35, 2600, .6); noise(.9, 500, .5); tone(300, 60, .5, 'sawtooth', .16); tone(90, 40, 1.2, 'sawtooth', .22, .15); }, stomp: v => { noise(.16, 260, .9 * v); tone(75, 34, .22, 'sine', .8 * v); }, heart: v => { tone(62, 44, .13, 'sine', .7 * v); tone(56, 40, .15, 'sine', .5 * v, .2); },
  slap: () => { noise(.07, 3200, .7); noise(.16, 900, .45); tone(420, 130, .12, 'sine', .3); },
  count: () => tone(520, 520, .12, 'square', .07), ring: () => { tone(880, 1320, .15, 'triangle', .2); tone(1320, 1760, .2, 'triangle', .15, .08); }, tag: () => { tone(300, 900, .12, 'square', .1); noise(.1, 1500, .3); },
  bell: () => [196, 392, 523, 784].forEach((f, i) => tone(f, f * .995, 3.2 - i * .5, 'sine', .22 / (i + 1))), boom: () => { noise(.6, 300, .8); tone(120, 30, .5, 'sine', .5); }, boing: () => { tone(160, 420, .18, 'sine', .3); tone(420, 260, .2, 'sine', .15, .16); },
  banana: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .16, 'triangle', .18, i * .06)), no: () => tone(200, 140, .2, 'square', .07), chat: () => { for (let i = 0; i < 4; i++) tone(380 + Math.random() * 250, 420 + Math.random() * 200, .07, 'triangle', .09, i * .09); },
});
// Soft background sounds: falling water, waves, and crickets or birds.
let falls, sea, drops, next = 0;
function loop(freq) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = 0; s.connect(f).connect(g).connect(out()); s.start(); return g; }
export function ambient(nearFalls, nearSea, night, now, rain = 0) {
  if (!ac) return; if (!nb) noise(.01, 100, .001); falls ||= loop(1100); sea ||= loop(480); drops ||= loop(5200); drops.gain.setTargetAtTime(rain * .07, ac.currentTime, .5); falls.gain.setTargetAtTime(nearFalls * .2, ac.currentTime, .3); sea.gain.setTargetAtTime(nearSea * .22 * (.6 + .4 * Math.sin(now * .0009)), ac.currentTime, .3);
  if (now > next) { next = now + (night ? 900 : 2600) + Math.random() * 3500; if (night) for (let i = 0; i < 5; i++) tone(4300, 4200, .03, 'sine', .018, i * .06); else { const f = 1900 + Math.random() * 1300; for (let i = 0; i < 3; i++) tone(f, f * (1.1 + Math.random() * .3), .09, 'sine', .022, i * .14); } }
}
