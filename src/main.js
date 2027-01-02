import * as THREE from 'three';
import { Mover, ground, shore, LAND, query, hit, focus, waterAt } from './physics.js';
import { Fishing, FISH, RODS, pick, lair, moveLair, perks } from './fishing.js';
import { Modes, RINGS, MEDALS } from './modes.js';
import { buildWorld, makeFrog, makeFish, makeMonkey, makeHat, tail, FROGS, SHOP, BRANCH, FUR, CREAM, SEAT } from './world.js';
import { S, HAZE, merge, paint, at, tube, dye } from './surfaces.js';
import { ruleLines, wrap } from './rules.js';
import { blocky, boards, fit as fitText, LAMP } from './retro.js';
import { Computer, TABS, W as PW, H as PH, goodName, goodFur, goodSettings, START, nameText, furFrom, furHex, snapAngle, smoothSpeed } from './computer.js';
import { badgeMesh, badgeNight } from './badges.js';
import { badge, mayWear, earned, SECRETS, BOSSHAT, BossHost, BOSSES, BIG, NUKE, lasts } from './shared.js';
import { Net } from './net.js';
import { Friends } from './friends.js';
import { UPPER, FORE, joint, bend } from './arms.js';
import { Splash, Hat, HeldFish, SLAP } from './shove.js';
import { Arena, SPOT, RATE } from './boss.js';
import { BossShow, makeGun, Nuke } from './bossart.js';
import { NEWS } from './news.js';
import { Digger, atBack, onHook, nextBait, eat, gain, count, has, BAITS, POCKET, LENGTH, makeShovel, makeWorm, makeFly } from './bait.js';
import { POSTERS, drawPoster, THINGS, makeThing } from './clues.js';
import { menu } from './menu.js';
import { makeBeast, makeClaws, makeLantern, Gore, SLIME, LAMPS } from './beast.js';
import { Rain, rainAt, gild, makeBottle, NOTES, Chest } from './extras.js';
import { LEAD, SMALL, LAKE, PIANO, GRAVES } from './music.js';
import { sfx, wake, ambient, volume, music, loadSong, dropSong, playing as tune } from './sound.js';
await new Promise(r => setTimeout(r, 60)); // let the menu appear before the heavy work
const V = THREE.Vector3, $ = id => document.getElementById(id);

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1);
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(HAZE, 24, 145);
const camera = new THREE.PerspectiveCamera(75, 1, .07, 420), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const world = buildWorld(scene);
const fit = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 88 : 75; camera.updateProjectionMatrix(); };
addEventListener('resize', fit); fit();

// ---------- saved progress ----------
const save = { coins: 0, rod: 0, bag: [], seen: {}, bait: 0, luck: 0, hats: ['none', 'straw'], hat: 'straw', bananas: [], best: {}, quest: null, night: false, name: null, fur: null, set: null, id: null, blocks: [], agreed: false, badge: 'none', given: [], owner: false, wet: false, yanks: 0, secrets: [], boss: 0, nuke: 0, golds: 0, beat: [], notes: [], gun: 0, dive: 0, worms: 0, flies: 0, hook: 'worm', clues: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem('monkey-lake') || '{}')); } catch {}
if (!goodName(save.name)) save.name = START; if (!goodFur(save.fur)) save.fur = furFrom(FUR); save.set = goodSettings(save.set); volume(save.set.volume);
if (!/^[0-9a-f]{32}$/.test(save.id)) save.id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); // a random number, so a room knows you when you come back
if (!Array.isArray(save.blocks)) save.blocks = []; if (!Array.isArray(save.given)) save.given = []; if (!Array.isArray(save.secrets)) save.secrets = []; for (const k of ['beat', 'notes', 'clues']) if (!Array.isArray(save[k])) save[k] = []; if (![0, 1, 2].includes(save.gun)) save.gun = 0; for (const k of ['worms', 'flies']) save[k] = Math.max(0, Math.min(POCKET, save[k] | 0)); if (!['worm', 'fly', 'none'].includes(save.hook)) save.hook = 'worm'; if (!badge(save.badge)) save.badge = 'none'; save.yanks = Math.max(0, save.yanks | 0);
const store = () => { try { localStorage.setItem('monkey-lake', JSON.stringify(save)); } catch {} drawInfo(); };

// ---------- text panels ----------
function panel(w, h, size) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }));
  m.draw = f => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; f(x, w, h); t.needsUpdate = true; }; return m;
}
const dark = (x, w, h) => { x.fillStyle = '#26231d'; x.fillRect(0, 0, w, h); };

// a board with plain square letters painted on it
function plate(w, h, size, rows, tone) { const m = panel(w, h, size); m.material.map.magFilter = THREE.NearestFilter; m.material.map.generateMipmaps = true; m.write = (l, c = tone) => m.draw(x => { boards(x, w, h, rows, c); l.forEach(([t, y, s = 1, c = '#1d1813']) => blocky(x, t, w / 2, y, s, c)); }); return m; }
const toast = panel(1024, 256, .8); toast.material.depthTest = false; toast.renderOrder = 9; scene.add(toast);
let msg = '', msgT = 0, lastToast = '';
// long messages go on two lines, so they stay big enough to read
function twoLines(s) { if (s.length < 41) return [s]; let best = 0; for (let i = 0; i < s.length; i++) if (s[i] === ' ' && Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2)) best = i; return best ? [s.slice(0, best), s.slice(best + 1)] : [s]; }
function say(s, t = 3) { msg = s; msgT = t; }
const info = panel(512, 400, .2);
function drawInfo() {
  const v = save.bag.reduce((a, f) => a + f.value, 0), found = Object.keys(save.seen).length;
  info.draw((x, w, h) => { dark(x, w, h); [[`${save.coins} FISH BITS`, 24, 8], [`BAG: ${save.bag.length} FISH`, 112, 5], [`WORTH ${v}`, 166, 5], [RODS[save.rod].name, 224, 4], [`${found} OF ${FISH.length} KINDS FOUND`, 272, 4], [`${count(save, 'worm')}, ${count(save, 'fly')}`, 320, 4], ['A: PUT ROD AWAY', 364, 3]].forEach(([t, y, k], n) => blocky(x, t, w / 2, y, Math.min(k, 496 / (t.length * 6) | 0), n ? '#d8d2c0' : '#e0c060')); });
  $('stats').textContent = `${save.coins} fish bits · ${save.bag.length} fish in bag (${v}) · ${RODS[save.rod].name} · ${found}/${FISH.length} kinds${save.worms + save.flies ? ` · ${count(save, 'worm')}, ${count(save, 'fly')}` : ''}`;
  buttons?.forEach(b => b.refresh()); museum?.();
}
let buttons, museum;
const sign = plate(184, 166, 2.1, 7, [158, 146, 122]); sign.position.set(world.board.x, world.board.y + 1.5, world.board.z); sign.rotation.y = .5; scene.add(sign);
sign.write([['HOW TO PLAY', 8, 2], ['PUSH THE GROUND: MOVE', 34], ['GRIP: HOLD ON', 49], ['TRIGGER + SWING: CAST', 64], ['BITE: PULL THE ROD UP', 79], ['HOLD TRIGGER: REEL', 94], ['BIG FISH: HOLD ON TIGHT', 109], ['A ROD X FISH Y BAIT B STOP', 124], ['BEHIND YOUR BACK: SHOVEL', 139], ['LEFT PALM UP: BAG', 154]]);

const rules = plate(212, 172, 2.9, 8, [158, 146, 122]); { const r = world.rules; rules.position.set(r.x, r.y, r.z); rules.rotation.y = r.turn; scene.add(rules); }
rules.write([['CODE OF CONDUCT', 7, 2, '#6a2418'], ...ruleLines().map((t, i) => [t, 28 + i * 11])]);

// the update log: what is new
const NEWSAT = new V(-4.3, 0, 27.2); { const n = NEWS[0], h = 40 + n.lines.length * 12, b = plate(184, h, 2.1, 7, [140, 128, 108]), y = ground(NEWSAT.x, NEWSAT.z), turn = Math.atan2(4.3, -4.7), H = 2.1 * h / 184, s = new V(Math.cos(turn), 0, -Math.sin(turn)); b.position.set(NEWSAT.x, y + .45 + H / 2, NEWSAT.z); b.rotation.y = turn; b.write([['UPDATE LOG', 7, 2, '#6a2418'], [n.name, 25, 1, '#6a2418'], ...n.lines.map((t, i) => [t, 38 + i * 12])]); scene.add(b); const back = merge([-.95, .95].map(k => paint('wood', new THREE.BoxGeometry(.13, H + 1, .13), 0x97806a, at(NEWSAT.x + s.x * k - Math.sin(turn) * .09, y + H / 2, NEWSAT.z + s.z * k - Math.cos(turn) * .09, 1, 1, 1, 0, turn))).concat(paint('wood', new THREE.BoxGeometry(2.1, H, .05), 0x97806a, at(NEWSAT.x - Math.sin(turn) * .04, y + .45 + H / 2, NEWSAT.z - Math.cos(turn) * .04, 1, 1, 1, 0, turn)))); scene.add(back); }

const title = plate(150, 60, 4.2, 4, [104, 86, 66]); { const t = world.sign; title.position.set(t.x + Math.sin(t.turn) * .2, t.y, t.z + Math.cos(t.turn) * .2); title.rotation.y = t.turn; scene.add(title); }
title.write([['FLOUNDERING', 9, 2, '#d8d2c0'], ['APE', 30, 4, '#d8d2c0']]);

// ---------- your monkey ----------
const makeHand = i => {
  const k = i ? -1 : 1, l = [paint('fur', S(3), FUR, at(0, .006, .015, .052, .034, .068)), paint('skin', S(3), CREAM, at(0, -.012, -.004, .046, .027, .056))];
  for (let f = 0; f < 4; f++) { const x = (f - 1.5) * .024, L = [.082, .1, .096, .078][f], b = new V(x * 1.35, -.018, -.03 - L); l.push(paint('skin', tube([new V(x, 0, -.035), new V(x * 1.2, .004, -.035 - L * .5), b], [.0145, .0135, .011], 8, 3), CREAM), paint('skin', S(1), CREAM, at(b.x, b.y, b.z, .011)), paint('wet', S(1), 0x6d5444, at(b.x, b.y + .006, b.z - .002, .007, .004, .009))); }
  l.push(paint('skin', tube([new V(k * .035, -.005, .01), new V(k * .07, -.004, -.02), new V(k * .078, -.01, -.055)], [.018, .016, .012], 8, 3), CREAM), paint('skin', S(1), CREAM, at(k * .078, -.01, -.055, .012)));
  const m = merge(l); m.scale.setScalar(1.16); return m;
}, hands = [0, 1].map(i => { const m = makeHand(i); scene.add(m); return m; });
const bone = (len, r, ball) => merge([paint('fur', tube([0, .33, .66, 1].map(y => new V(0, y * len, 0)), r, 10, 2), FUR, null), paint('fur', S(2), FUR, at(0, 0, 0, ball))]), makeArm = () => joint(bone(UPPER, [.098, .102, .092, .082], .104), bone(FORE, [.084, .09, .08, .058], .09)), arms = [0, 1].map(() => { const m = makeArm(); scene.add(m); return m; });
const body = merge([paint('fur', S(3), FUR, at(0, -.48, .1, .17, .24, .14)), paint('fur', S(3), CREAM, at(0, -.49, .03, .12, .18, .1)), tail(new V(0, -.62, .2), -1)]); scene.add(body);

// ---------- rod, line, fish ----------
const ROD = 1.5, rod = new THREE.Group(); scene.add(rod); let rodMesh;
const makeRod = k => { const c = [0x8f7152, 0xb5a064, 0x5d4a44][k]; return merge([paint('wood', tube([new V(0, 0, .15), new V(.006, .008, -ROD * .4), new V(0, 0, -ROD)], [.016, .011, .004], 8, 6), c), paint('wood', tube([new V(0, 0, .18), new V(0, 0, -.1)], [.022, .021], 10, 2), 0x5a4436), paint('pebble', new THREE.CylinderGeometry(.04, .04, .035, 18), 0x6f7c78, at(0, -.05, -.14, 1, 1, 1, 0, 0, 1.57)), ...[-.35, -.7, -1.05].map(z => paint('pebble', new THREE.TorusGeometry(.012, .003, 5, 10), 0x8a8a84, at(0, .018, z)))]); };
function buildRod() { rodMesh?.removeFromParent(); rodMesh = makeRod(save.rod); rod.add(rodMesh); }
buildRod();
const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)), new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false; scene.add(line);
const makeBob = () => merge([paint('wet', S(2), 0xb5452f, at(0, 0, 0, .065)), paint('wet', S(2), 0xe0d6c2, at(0, -.022, 0, .056)), paint('wood', tube([new V(0, .05, 0), new V(0, .11, 0)], [.006, .005], 6, 1), 0x8a6a48)]), bob = makeBob(); scene.add(bob);
let trophy = null, trophyT = 0, trophyHand = 1;
const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x08303f, transparent: true, opacity: .55, depthWrite: false })); scene.add(shade);

let had = null; // says so when a badge is earned
function badges() { const e = earned(save); for (const k in e) if (e[k] && had && !had[k]) { say(`You earned the ${badge(k).name} badge! Put it on at the computer`, 7); sfx.win(); pc.stale = true; } had = e; }
function land(f, hand) {
  save.bag.push({ name: f.name, kg: f.kg, value: f.value, ...(f.gold ? { gold: true } : {}) }); if (f.gold) save.golds = (save.golds || 0) + 1; const fresh = !save.seen[f.name]; save.seen[f.name] = Math.max(save.seen[f.name] || 0, f.kg); if (f.sly) moveLair(); modes.caught(f.gold ? { ...f, value: f.value / 5 } : f); net.act('fish', { name: f.name, kg: f.kg, gold: !!f.gold });
  trophy?.removeFromParent(); trophy = makeFish(f); trophyT = 4; trophyHand = hand; scene.add(trophy);
  if (f.gold) { sfx.ring(); splashAt(hands[hand].position.clone(), .5); } say(`${f.gold ? 'GOLDEN FISH! ' : fresh ? 'New fish! ' : ''}${f.name}, ${f.kg.toFixed(1)} kg, worth ${f.value}`, 4.5); sfx.win(); buzz(hand, 1, 200); badges(); store();
}
const fishing = new Fishing((e, f) => {
  if (e === 'cast') sfx.cast(); if (e === 'plop') { sfx.plop(); say('Wait for a bite...', 2); } if (e === 'miss') say('Aim for the water!');
  if (e === 'bite') { sfx.bite(); buzz(1, 1, 300); say(xr() ? 'Bite! Yank the rod up!' : touch ? 'Bite! Tap the rod button!' : 'Bite! Click!', 1.8); } if (e === 'gone') { useBait(); say('It got away. Wait for another'); }
  if (e === 'hooked') { useBait(); sfx.splash(); say(f.drags ? 'HEY! MY PUDDLE! Hold on!' : f.sly ? 'THE PHANTOM FLOUNDER! Hold on tight!' : f.pull ? `Something huge! Hold on to something!` : 'Hooked! Reel it in!'); }
  if (e === 'fight') { say("It's fighting! Stop reeling!", 1.6); buzz(1, .7, 200); } if (e === 'calm') say(fishing.fish?.sly && fishing.left ? 'Reel in short tugs!' : 'Reel!', 1.5);
  if (e === 'warn') { sfx.warn(); buzz(0, 1, 500); buzz(1, 1, 500); say(xr() ? 'GRAB SOMETHING with your left hand!' : touch ? 'Press HOLD ON near a tree, rock or the dock!' : 'HOLD E next to a tree, rock or the dock!', 1.7); }
  if (e === 'surge') { sfx.splash(); say(player.holding ? "It's pulling! Keep holding on!" : 'It has got you!', 2.1); }
  if (e === 'snap') { sfx.snap(); buzz(1, 1, 200); say(f?.drags ? 'Snap! HA HA. He broke your line' : f?.sly ? 'Snap! This one needs short tugs, not one long pull' : 'Snap! The line broke. Ease off when it fights', 3); } if (e === 'yanked') { sfx.splash(); say('Yanked into the lake! Hold on next time', 4); save.yanks++; pc.stale = true; badges(); store(); }
  if (e === 'tired') say(f ? `It is getting tired! ${f} more. Short tugs!` : 'It is worn out. Reel it in!', 2.5);
  if (e === 'far') say('Too far away. The line came loose'); if (e === 'in') say('Reeled in. Cast again!', 2); if (e === 'caught') land(f, 1);
});

// fish you can see, and grab with your bare hands
const FAR = [[-67, 8, 'cove'], [-64, -6, 'cove'], [-69, 1, 'cove'], [66, 1, 'swamp'], [59, 4, 'swamp'], [4, -66, 'cave'], [3, -64, 'cave'], [3, -106, 'frost'], [-2, -108, 'frost'], [66, 77, 'ruins'], [70, 76, 'ruins'], [-94, 30, 'island']];
const swimmers = Array.from({ length: 16 }, (_, i) => {
  const pond = i >= 13, home = i < 6 ? new V(BRANCH.x + (i % 3) * .5, 0, (i % 2) * .6 - .3) : pond ? new V((i - 14) * 2.5, 8.85, -33.5) : new V(Math.cos(i * 1.9) * 10.5, 0, Math.sin(i * 1.9) * 10.5);
  const s = { home, zone: pond ? 'pond' : 'shallow', r: i < 6 ? .7 + (i % 3) * .35 : 1.6, a: i * 2, sp: (.5 + (i % 4) * .15) * (i % 2 ? 1 : -1), gone: 0, scare: 0 };
  spawnSwimmer(s); return s;
}).concat(FAR.map(([x, z, zone], i) => { const s = { home: new V(x, 0, z), zone, r: 1.2, a: i, sp: .6, gone: 0, scare: 0 }; spawnSwimmer(s); return s; }));
function spawnSwimmer(s) { let f; do f = pick(s.zone); while (f.pull); s.fish = f = gild(f, Math.random, .7); s.mesh?.removeFromParent(); s.mesh = makeFish(f); scene.add(s.mesh); }
function grabFish(p, i, reach) {
  for (const s of swimmers) if (!s.gone && s.mesh.position.distanceTo(p) < reach) { s.gone = 15; s.mesh.visible = false; sfx.splash(); save.wet = true; land(s.fish, i); return true; }
}

// the hidden flounder, and the bubbles that give it away
const phantom = makeFish(FISH.find(f => f.sly)); scene.add(phantom);
const bubbles = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); scene.add(m); return m; });

const frogs = FROGS.map((p, i) => { const m = makeFrog(); m.position.copy(p).y -= .035; m.rotation.y = Math.PI + (i ? -.25 : .25); scene.add(m); return { m, y: m.position.y, t: 0, near: false, k: i ? 1.25 : 1 }; });
function ribbit(f) { if (f.t > 0) return; f.t = .6; sfx.ribbit(f.k); say('Ribbit!', 1); }
const pay = (cost, what) => { if (save.coins < cost) { say(`You need ${cost - save.coins} more fish bits`); sfx.no(); return false; } save.coins -= cost; sfx.win(); say(what, 3.5); return true; };
function sell() { if (!save.bag.length) return say('Your bag is empty. Go catch something!'); const v = save.bag.reduce((a, f) => a + f.value, 0); save.coins += v; save.bag = []; sfx.coin(); say(`Sold! +${v} fish bits`); store(); }
function upgrade() { const n = RODS[save.rod + 1]; if (!n) return say('You already have the best rod'); if (pay(n.cost, `${n.name}! Casts further, reels harder`)) { save.rod++; buildRod(); store(); } }

// ---------- every button in the world ----------
const BAIT = [['Sharp Hook', 60], ['Silver Hook', 220], ['Golden Hook', 700]], LUCK = [['Lucky Clover', 250], ['Moon Charm', 900], ['Golden Flounder Charm', 2500]];
const HATN = { straw: ['Straw Hat', 0], party: ['Party Hat', 50], mushroom: ['Toadstool Cap', 150], pirate: ['Pirate Hat', 300], wizard: ['Wizard Hat', 600], fish: ['Fish Hat', 1000], crown: ['Golden Crown', -1], bucket: ['The Bucket', -1], gulp: ['Big Gulp Hat', -1], pincer: ['King Pinch Hat', -1], squid: ['Squisher Hat', -1], lamp: ['Lights Out Hat', -1], none: ['No hat', 0] }, GUNS = [['Old Blaster', 0, RATE], ['Brass Blaster', 1500, .18], ['Golden Blaster', 5000, .16]];
const FLY = { village: 'Village', cove: 'Cove', swamp: 'Swamp', cave: 'Cave', frost: 'Frost Peak', ember: 'Volcano', ruins: 'Ruins', island: 'Island' }, MODE = { derby: ['Fishing Derby', b => b ? `best: ${b}` : '3 minutes'], race: ['Ring Race', b => b ? `best: ${b} s` : 'gold: 60 s'], hunt: ['Tag: catch them', b => b ? `best: ${b} s` : 'you are it'], run: ['Tag: run away', b => b ? `best: ${b} s` : 'last 75 s'], lava: ['Lava Rising', b => b ? `best: ${b} s` : 'climb!'], grab: ['Banana Rush', b => b ? `best: ${b}` : '75 seconds'], frenzy: ['Fish Slap', b => b ? `best: ${b}` : '60 seconds'], slap: ['Slap Battle', () => 'with friends'], king: ['King of the Dock', () => 'with friends'], beast: ['Be the Monster', () => 'with friends'], lap: ['The Big Lap', b => b ? `best: ${b} s` : 'gold: 150 s'], stop: ['Stop game', () => 'or press B'] };
function newQuest() { const l = FISH.filter(f => !f.sly && !f.hidden && !f.pull && f.zone !== 'night' && f.name !== save.quest?.name), f = l[Math.random() * l.length | 0]; save.quest = { name: f.name, pay: Math.round(25 + (f.kg[0] + f.kg[1]) * f.price * .9) }; } if (!save.quest) newQuest();
const WHERE = { shallow: 'the lake', deep: 'the deep lake', falls: 'the waterfall', pond: 'the secret pond', cove: 'the cove', swamp: 'the swamp', cave: 'the cave', frost: 'the frozen lake', ember: 'the volcano', ruins: 'the old ruins', island: 'the sea by the island' };
const worth = () => save.bag.reduce((a, f) => a + f.value, 0), bananaN = world.places.bananas.length;
function define(id) {
  const [k, x] = id.split(':'), red = [132, 96, 78], teal = [104, 112, 96], gold = [134, 116, 80], plum = [112, 98, 92], grey = [100, 94, 84];
  if (k === 'sell') return [red, () => ['Sell fish', save.bag.length ? `+${worth()} fish bits` : 'bag is empty'], sell];
  if (k === 'rod') return [teal, () => { const n = RODS[save.rod + 1]; return n ? [n.name, `${n.cost} fish bits`] : ['Best rod', 'you own it']; }, upgrade];
  if (k === 'bait') return [gold, () => { const n = BAIT[save.bait]; return n ? [n[0], `${n[1]} fish bits`] : ['Best hook', 'you own it']; }, () => { const n = BAIT[save.bait]; if (!n) return say('You already have the best hook'); if (pay(n[1], `${n[0]}! Fish bite faster`)) { save.bait++; store(); } }];
  if (k === 'bag') return [grey, () => [`${save.coins} fish bits`, `${save.bag.length} fish in bag`], () => say(`${save.coins} fish bits. ${save.bananas.length} of ${bananaN} golden bananas`)];
  if (k === 'charm') return [plum, () => { const n = LUCK[save.luck]; return n ? [n[0], `${n[1]} fish bits`] : ['All charms', 'you own them']; }, () => { const n = LUCK[save.luck]; if (!n) return say('You have every charm'); if (pay(n[1], `${n[0]}! Rare fish will find you`)) { save.luck++; store(); } }];
  if (k === 'hat') return [save.hat === x ? teal : plum, () => [HATN[x][0], save.hat === x ? 'wearing it' : save.hats.includes(x) ? 'put it on' : x === 'crown' ? `${save.bananas.length}/${bananaN} bananas` : BOSSHAT.includes(x) ? 'beat the boss' : x === 'bucket' ? `${save.secrets.length}/${SECRETS} secrets` : `${HATN[x][1]} fish bits`], () => { if (!save.hats.includes(x)) { if (BOSSHAT.includes(x)) { sfx.no(); return say(`Beat ${BOSSES[BOSSHAT.indexOf(x)]} to get this hat`); } if (x === 'bucket') { sfx.no(); return say('Only for somebody who knows every secret'); } if (x === 'crown') { sfx.no(); return say(`Find all ${bananaN} golden bananas to earn the crown`); } if (!pay(HATN[x][1], `${HATN[x][0]}! Look in the mirror`)) return; save.hats.push(x); } save.hat = x; dress(); store(); }];
  if (k === 'mode') return [x === 'stop' ? grey : { derby: teal, race: gold, hunt: red, run: plum, lava: red, grab: gold, frenzy: teal, lap: plum, slap: red, king: gold, beast: red }[x], () => [MODE[x][0], MODE[x][1](save.best[x])], () => x === 'stop' ? stopGame() : ['slap', 'king', 'beast'].includes(x) && !net.inside ? say('You need a friend. Make a room at the computer', 4) : net.inside && ['derby', 'race', 'hunt', 'run', 'slap', 'king', 'beast'].includes(x) ? net.act('start', { m: x === 'hunt' || x === 'run' ? 'tag' : x }) : modes.start(x)];
  if (k === 'gun') return [gold, () => { const n = GUNS[save.gun + 1]; return n ? [n[0], `${n[1]} fish bits`] : ['Best blaster', 'you own it']; }, () => { const n = GUNS[save.gun + 1]; if (!n) return say('You already have the best blaster'); if (pay(n[1], `${n[0]}! It shoots bosses faster`)) { save.gun++; store(); } }];
  if (k === 'boss' && x !== 'join') return [grey, () => [x === 'big' ? 'Call the big one' : 'Call a boss', 'owner only'], () => { if (!save.owner || (net.inside && !net.owner)) { sfx.no(); return say('Only the owner can call a boss'); } if (host.at(clock())) return say('There is a boss already'); bossAct('call', undefined, x === 'big'); }];
  if (k === 'boss') return [red, () => { const t = clock(), f = host.at(t), s = Math.max(0, Math.ceil((f ? f.start - t : host.next(t)) / 1000)), mm = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; return f?.won ? [BOSSES[f.kind], 'beaten!'] : f ? [BOSSES[f.kind], armed() ? 'you are in!' : 'press to fight!'] : [host.nextBig(t) === host.next(t) ? 'BIG BOSS IN' : 'Next boss', mm]; }, bossJoin];
  if (k === 'quest') return [gold, () => [`I need: ${save.quest.name}`, `${save.quest.pay} fish bits`], () => say(`Look in ${WHERE[FISH.find(f => f.name === save.quest.name).zone]}`, 4)];
  if (k === 'give') return [red, () => ['Give fish', save.bag.some(f => f.name === save.quest.name && !f.gold) ? 'you have it!' : 'not in bag'], () => { const i = save.bag.findIndex(f => f.name === save.quest.name && !f.gold); if (i < 0) { sfx.no(); return say(save.bag.some(f => f.name === save.quest.name) ? 'That one is golden! Sell it, or keep it' : `Bring me a ${save.quest.name}`); } save.bag.splice(i, 1); save.coins += save.quest.pay; sfx.win(); say(`Thanks! +${save.quest.pay} fish bits`, 4); newQuest(); store(); }];
  if (k === 'rune') return [grey, () => [x.toUpperCase(), ''], () => rune(x)];
  return [red, () => [FLY[x], 'launch!'], () => { const c = world.places.cannons[x]; player.launch(new V(c.x, ground(c.x, c.z) + .75, c.z), 3.2); fishing.reset(); sfx.boom(); buzz(0, 1, 300); buzz(1, 1, 300); say(`Off to ${FLY[x]}!`, 2); }];
}
const stall = [.5, -.5].map((o, i) => ({ id: i ? 'rod' : 'sell', x: SHOP.x + o, y: SHOP.y + .58, z: SHOP.z - .33, yaw: Math.PI, size: .75 }));
buttons = [...stall, ...world.places.buttons].map(d => {
  const H = d.flat ? 38 : 46, b = plate(80, H, d.size, 3); b.position.set(d.x, d.y, d.z); b.rotation.y = d.yaw; b.hw = d.size / 2; b.hh = d.size * H / 160; scene.add(b); let last = ''; const act = define(d.id)[2]; b.id_ = d.id;
  b.refresh = () => { const [c, t] = define(d.id), [p, q] = t(), k = c + p + q; if (k === last) return; last = k; const a = wrap(p, 13), l = [...a, ...wrap(q, 13)], g = l.length > 4 ? 9 : l.length > 3 ? 10 : 12, y = (H - l.length * g) / 2 + 2 | 0; b.write(l.map((s, i) => [s, y + i * g, 1, i < a.length ? '#f0ead8' : '#e0c060']), c); };
  b.press = () => { act(); b.cool = 30; }; return b;
});
const nearButton = () => { const look = camera.getWorldDirection(new V()); let best = null, bs = .55; for (const b of buttons) { tmp.subVectors(b.position, player.head); const d = tmp.length(); if (d > 2.5) continue; const front = -(tmp.x * Math.sin(b.rotation.y) + tmp.z * Math.cos(b.rotation.y)); if (front < 0) continue; const s = tmp.divideScalar(d).dot(look); if (s > bs) { bs = s; best = b; } } return best; };

// signs
for (const l of world.places.labels) { const h = l.big ? .62 : .26, W = Math.max(l.text.length * 6 + 4, Math.ceil(11 * l.w / h)), m = panel(W, Math.round(W * h / l.w), l.w); m.material.map.magFilter = THREE.NearestFilter; m.draw((x, w, H) => blocky(x, l.text, w / 2, Math.round((H - 7) / 2), 1, '#e6dfc8')); m.position.set(l.x, l.y, l.z); m.rotation.y = l.yaw; m.seen = 45; scene.add(m); (world.signs ||= []).push(m); if (l.both) { const n = m.clone(); n.position.x += l.both[0]; n.position.z += l.both[1]; n.rotation.y += Math.PI; n.seen = 45; scene.add(n); world.signs.push(n); } }

// ---------- villagers ----------
const TALK = {
  barnacle: [0x8c6a4a, 'pirate', 'Hook seller', ['A sharper hook means faster bites.', 'Worms live in the dirt. You have a shovel, right?', 'I do not sell fireflies. Catch your own.', 'There is a very big fish at the cove.', 'Hold on to the pier when it pulls.']],
  hattie: [0xa07c58, 'party', 'Hat seller', ['Buy a hat and look in the mirror.', 'Find every golden banana to get the crown.']],
  fig: [0x77706a, 'wizard', 'Museum keeper', ['Every kind of fish you catch goes on the wall.', 'Some fish only bite at night. Ring the bell.', 'The flounder hides where bubbles rise.']],
  bongo: [0x8f6244, 'none', 'Coach', ['Pick a game on the wall.', 'The ring race goes around the lake.']],
  nana: [0x85604e, 'straw', 'Cook', ['Bring me the fish on my sign. I will pay you.']],
  salt: [0x8a8580, 'pirate', 'Sailor', ['You can climb the stones on the lighthouse.', 'The mast on the wreck has a banana on top.', 'Somebody is fixing the wreck. Very slowly.', 'When that boat floats, I am leaving.', 'I know a place that never gets morning.', 'Did you find a ticket? Is it mine?']],
  moss: [0x6f7a4a, 'mushroom', 'Charm seller', ['Charms bring rare fish.', 'The biggest mushroom bounces the highest.', 'There is a very big fish in this swamp.']],
  pip: [0x8a8f98, 'party', 'Ice fisher', ['The igloo stays warm. Do not ask how.', 'Something on the peak never comes down.', 'Frostjaw will pull you right in.']],
  cinder: [0x4a3f3c, 'none', 'Volcano watcher', ['Climb up. The water on top is nice and warm.', 'Not every rock out here is a real rock.']],
  pebble: [0x6f7a5a, 'wizard', 'Explorer', ['Four marks in the temple. One right order.', 'The dead know the order. Look behind them.', 'There is a room with no door.']],
  coco: [0x9a7048, 'straw', 'Castaway', ['I buried it. Then I forgot where.', 'X marks something. Hit it hard, three times.', 'No, I do not want to be rescued.']],
};
const folk = world.places.folk.map(f => { const [fur, hat, name, lines] = TALK[f.who], m = makeMonkey({ fur, hat, lite: true }); m.scale.setScalar(1.05); m.position.set(f.x, f.y - SEAT * 1.05, f.z); m.rotation.y = f.yaw; scene.add(m); return { m, name, lines, y: m.position.y, ow: 0, yaw: f.yaw, i: 0, t: 0 }; });
const bubble = panel(700, 140, 1); bubble.material.depthTest = false; bubble.renderOrder = 8; bubble.visible = false; scene.add(bubble); let talker = null;

// ---------- golden bananas ----------
const banGeo = merge([paint('glow', tube([new V(-.16, .1, 0), new V(-.09, -.03, 0), new V(.03, -.06, 0), new V(.15, .04, 0)], [.018, .052, .055, .014], 10, 4), 0xf0b92e, null, { fade: 0, each: (c, x, y, z, a, b) => c.multiplyScalar(.75 + b * .3) }), paint('glow', S(1), 0x6a4a20, at(-.165, .11, 0, .02))]);
const bananas = world.places.bananas.map((p, i) => { const m = banGeo.clone(); m.position.set(...p); m.scale.setScalar(1.25); m.got = save.bananas.includes(i); scene.add(m); return m; });
function takeBanana(i) { bananas[i].got = true; bananas[i].visible = false; save.bananas.push(i); save.coins += 25; sfx.banana(); const n = save.bananas.length; if (n === bananaN) { if (!save.hats.includes('crown')) save.hats.push('crown'); save.hat = 'crown'; dress(); say('You found every banana. You get the crown', 8); } else say(`Golden banana! ${n} of ${bananaN}. +25 fish bits`, 3.5); store(); }

// ---------- fish museum ----------
const wallFish = []; museum = () => FISH.forEach((f, i) => {
  const s = world.places.museum[i]; if (!s) return; const got = save.seen[f.name]; let w = wallFish[i]; const key = got ? got.toFixed(1) : '?'; if (w?.key === key) return;
  if (!w) { w = wallFish[i] = { p: plate(140, 30, 1.25, 2, [84, 74, 60]) }; w.p.position.set(s.x, s.y - .3, s.z); w.p.rotation.y = s.yaw; scene.add(w.p); }
  w.key = key; w.p.write(got ? [[f.name, 5, 1, '#e6dfc8'], [`${key} kg`, 17, 1, '#e0c060']] : [[f.pull ? '??? (huge)' : '???', 11, 1, '#b0a890']]);
  if (got && !w.m) { w.m = makeFish({ ...f, len: f.sly ? .8 : 1 }); w.m.position.set(s.x + Math.sin(s.yaw) * .1, s.y + .05, s.z + Math.cos(s.yaw) * .1); w.m.rotation.set(0, s.yaw + Math.PI / 2, 0); if (f.sly) { w.m.rotation.set(0, s.yaw, 0); w.m.rotateX(Math.PI / 2); w.m.rotateY(Math.PI / 2); } w.m.scale.setScalar(.95); scene.add(w.m); }
}); 

// ---------- the computer ----------
const PC = world.places.computer, PCW = 1.5, KEY = [PH + 50, PH + 190], PCH = PCW * PH / PW; let beastMe = false, doll, dyed = 0, saveSoon = 1, drawnAt = 0;
function recolor() { const c = beastMe ? SLIME : furHex(save.fur); for (const m of [...hands, ...arms, body, twin, doll]) if (m) dye(m, FUR, c); dyed = 0; } // the mirror's hands share these, so they change too
const pc = new Computer(save, what => { saveSoon = .6; if (what === 'fur') dyed = 1; if (what === 'badge') pinUp(); if (what === 'set') volume(save.set.volume); });

// ---------- playing together ----------
const muted = new Set(), looks = () => ({ name: save.name, fur: save.fur, hat: save.hat, rod: save.rod, badge: save.badge, hold: slapper ? slapper.kind : -1 }); let sentLooks = '', lookT = 0, poseT = 0, pushT = 0;
// X takes the last fish out of your bag, to slap friends with. It goes back in the bag afterwards.
let battle = false, swingT = 0, slapper = null, slapT = 0, keeperOw = 0;
function slapAway() { if (!slapper) return; slapper.root.removeFromParent(); slapper.root.traverse(m => m.geometry?.dispose()); slapper = null; lookT = 1; }
function slapOut() {
  if (gun) return say('Not now. You have a gun!', 1.5); if (beastMe) return say('Monsters do not need a fish', 1.5);
  if (slapper) { slapAway(); return say('Fish back in the bag', 1.5); } const loan = battle && !save.bag.length, f = loan ? FISH[1] : save.bag.at(-1), kind = f ? FISH.findIndex(k => k.name === f.name) : -1; if (kind < 0) { sfx.no(); return say('Catch a fish first. Then you can slap with it'); }
  const len = SLAP(FISH[kind]); slapper = new HeldFish(makeFish({ ...FISH[kind], len, ...(f.gold ? { c: 0xffc420 } : {}) }), len); slapper.kind = kind; slapper.name = f.name; slapper.loan = loan; scene.add(slapper.root); rodOut = false; fishing.reset(); lookT = 1; sfx.plop(); say(`${f.name} ready! Swing it at somebody`, 3);
}
const splash = new Splash(merge([paint('wet', new THREE.BoxGeometry(1, 1, 1), 0xb9d3d6, null, { fade: 0 })]).children[0]); scene.add(splash.mesh);
const spots = { water: waterAt, solid: p => { focus(p); const d = query(p); focus(player.head); return d; } }, splashAt = (p, big) => { splash.make(p, big); if (p.distanceTo(player.head) < 20) sfx.splash(); };
let myHat = null, shoved = 0, sorry = 0, shover = '', slapped = null, lastFall = 0; const SORRY = 15;
const friends = new Friends(scene, { gun: makeGun, beast: makeBeast, claws: makeClaws, lantern: makeLantern, slime: m => dye(m, FUR, SLIME), hat: makeHat, world: spots, splash: splashAt, hand: makeHand, arm: makeArm, body: hat => makeMonkey({ hat, arms: false, lite: true, shovel: true }), fish: makeFish, rod: makeRod, bobber: makeBob, panel, floor: p => { focus(p); const y = player.floor(p); focus(player.head); return y; }, dye: (m, fur) => dye(m, FUR, furHex(fur)) });
const ownerKey = () => { try { return localStorage.getItem('ape-owner') || undefined; } catch {} };
const net = new Net({ url: window.ROOMS || undefined, me: () => { sentLooks = JSON.stringify(looks()); return { id: save.id, ...looks(), blocks: save.blocks.slice(-40), key: ownerKey(), vr: xr() }; }, on: (e, m) => {
  const quiet = m?.tag && (save.blocks.includes(m.tag) || muted.has(m.tag)), COINS = { race: [150, 80, 40], derby: [200, 90, 40], slap: [120, 60, 30], king: [120, 60, 30] };
  if (e === 'in') { modes.stop(true); pc.code = ''; pc.view = null; say(m.badKey ? 'In the room. The owner key is wrong' : `You are in room ${net.code}`, 4); sfx.win(); if (net.made) net.act('night', { on: save.night }); else if (m.night !== save.night) setNight(m.night); net.made = false; save.owner = net.owner; if (net.given?.includes('first') && !save.given.includes('first')) { say('You got the FIRST CAST badge for playing early! Put it on at the computer', 7); sfx.win(); } gotBadges(); }
  if (e === 'in') { clockOff = Number.isFinite(m.now) ? m.now - Date.now() : 0; host.fight = null; host.hear(m.boss, clock()); } if (e === 'left') { clockOff = 0; host.fight = null; } if (e === 'boss') bossHear(m);
  if (e === 'given') { gotBadges(); for (const b of m.fresh) { say(`The owner gave you the ${badge(b).name} badge`, 6); sfx.win(); } }
  if (e === 'came') { friends.add(m); if (!quiet) { say(`${nameText(m.name)} is here`); sfx.tap(.5); } } if (e === 'changed') { const o = friends.all.get(m.n)?.p, l = p => p && [p.name, p.fur, p.hat, p.rod, p.badge].join(); if (l(o) === l(m)) friends.hold(m); else friends.add(m); } if (e === 'gone') { friends.remove(m); if (!quiet) say(`${nameText(m.name)} left`); }
  if (e === 'left') { friends.clear(); pc.view = null; pc.note = m || ''; say(m || 'You left the room', 4); } if (e === 'say') say(m);
  if (e === 'fish' && !save.blocks.includes(m.p.tag) && !muted.has(m.p.tag)) say(`${nameText(m.p.name)} caught a ${m.gold ? 'GOLDEN ' : ''}${m.name}, ${m.kg.toFixed(1)} kg`);
  if (e === 'pound' && !save.blocks.includes(m.tag) && !muted.has(m.tag) && m.pose && Math.hypot(m.pose[0] - player.head.x, m.pose[2] - player.head.z) < 30) { sfx.pound(); say(`${nameText(m.name)} pounds their chest!`, 2); }
  if (e === 'night' && m !== save.night) { ring = 2.5; sfx.bell(); setNight(m); store(); }
  if (e === 'start') say(`${net.who(m.n)} started ${{ race: 'a race. First ring is by the village', tag: 'tag', derby: 'a fishing derby', slap: 'a SLAP BATTLE. Meet on the dock! Slap +1, in the water +2', king: 'KING OF THE DOCK. Be the only one on the dock', beast: 'BE THE MONSTER. Run and hide!' }[m.m]}`, 7); if (e === 'go') { sfx.ring(); say('GO!', 1.5); } if (e === 'ring') sfx.ring();
  if (e === 'it') { sfx.warn(); buzz(0, 1, 300); buzz(1, 1, 300); say('You are it! Touch somebody', 3); } if (e === 'tag' && m.n !== net.n) { sfx.tag(); say(`${net.who(m.n)} is it`, 2); } if (e === 'out') say('You left the game');
  if (e === 'pt' && m.by === net.n && m.k === 2) { sfx.win(); say(`SPLASH! ${net.who(m.n)} went in. +2`, 2.5); }
  if (e === 'rip') ripped(m);
  if (e === 'end' && m.m === 'beast') beastEnd(m); else if (e === 'end') { const i = m.rank.findIndex(q => q[0] === net.n), n = m.rank.length; if (i < 0 || n < 2) { if (i >= 0) say('Game over'); } else { const won = m.m === 'tag' ? (i < n - 1 ? 60 : 0) : m.m === 'race' && m.rank[i][1] === null || ['derby', 'slap', 'king'].includes(m.m) && !m.rank[i][1] ? 0 : COINS[m.m][i] || 0; say(`You came number ${i + 1} of ${n}${won ? `. +${won} fish bits` : ''}`, 6); if (won) { save.coins += won; sfx.win(); store(); } } }
  roomSync();
} });
// the server decides which given badges are yours
function gotBadges() { if (net.given) save.given = net.given; if (badge(save.badge)?.kind !== 'earned' && save.badge !== 'none' && !mayWear(save.badge, save.owner, save.given)) { save.badge = 'none'; pinUp(); } store(); }
function roomSync() { pc.room = { guard: !!net.given?.includes('guard'), badges: !!net.given, code: net.code, busy: net.state === 'joining', owner: net.owner, desk: net.desk, players: [...net.players.values()].map(p => ({ id: p.tag, name: p.name, blocked: save.blocks.includes(p.tag), muted: muted.has(p.tag), given: p.given })) }; pc.stale = true; }
function stopGame() { if (armed()) { bossAct('leave'); return say('You left the boss fight'); } if (net.game?.mine) net.act('quit'); else modes.stop(); }
function block(tag, on) { save.blocks = save.blocks.filter(t => t !== tag); if (on) save.blocks.push(tag); net.act('block', { tag, on }); store(); }
if (net.ready) pc.online = (what, d) => {
  if (what === 'make') { net.made = true; net.make(d); } if (what === 'join') { net.made = false; net.join(d); } if (what === 'leave') net.leave(); if (what === 'mute') d.on ? muted.add(d.id) : muted.delete(d.id); if (what === 'block') block(d.id, d.on);
  if (what === 'report') { net.act('report', { tag: d.id, why: d.why }); block(d.id, true); } if (['kick', 'ban', 'unban'].includes(what)) net.act(what, { tag: d.id }); if (what === 'give') net.act('give', { tag: d.id, badge: d.badge, on: d.on }); if (what === 'desk' || what === 'endfirst') net.act(what); roomSync();
};

// ---------- boss fights ----------
// Alone, your own game runs the fight. In a room the server does, so that everybody fights the same boss.
const host = new BossHost(), show = new BossShow(scene), nuke = new Nuke(scene), BK = world.places.bunker, beacon = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 40, 6, 1, true).translate(0, 20, 0), new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: .6, depthWrite: false, fog: false, side: THREE.DoubleSide })); beacon.position.set(BK.x, BK.y + BK.h + .5, BK.z); beacon.scale.set(1.6, 1, 1.6); beacon.visible = false; scene.add(beacon); let wetSky = 0, letGo = false, gloom = 0, gloomAt = 0, said = 0; const cooked = new Set(); let song = null, lakeAt = null, lakeOn = false;
// the song of a fight. s: seconds since the boss came up
function bossSong(name, s, lead, on) { on = on && playing && save.set.music && s > -lead; if (playing && save.set.music) need(name); if (on) song = [name, s + lead, lead]; }
// by the lake, when nothing else is going on. It goes on where it was if you were away for a bit
function lakeSong(now) { const G = LAND.graves; if (playing && save.set.music && Math.hypot(player.head.x - G[0], player.head.z - G[1]) < 27) { need('graves'); song = ['graves', now / 1000 % GRAVES.SONG, 0]; return; } forget('graves'); const d = Math.hypot(player.head.x, player.head.z - 20), f = host.fight, t = clock(), busy = f && t > f.start - 15e3 && (!f.won || f.kind === BIG) || net.game?.mine && net.game.m !== 'derby' || modes.name && modes.name !== 'derby'; lakeOn = d < (lakeOn ? 72 : 64) && !busy; if (lakeOn && playing && save.set.music) { lakeAt ??= now; const q = (now - lakeAt) / 1000 % (LAKE.SONG + PIANO.SONG), second = q >= LAKE.SONG, name = second ? 'piano' : 'lake', from = second ? q - LAKE.SONG : q, soon = from > (second ? PIANO : LAKE).SONG - 15; need(name); if (soon) need(second ? 'lake' : 'piano'); else forget(second ? 'lake' : 'piano'); song = [name, from, 0]; } }
// songs are loaded when they are about to be needed, and let go afterwards
function need(name) { if (!cooked.has(name)) { cooked.add(name); loadSong(name); } } function forget(name) { if (cooked.delete(name)) dropSong(name); }
let clockOff = 0, gun = null, gunT = 0, jam = 0, kick = 0, bossOn = false, bossId = null, wonT = 0, told = 0, points = 0, sendT = 0, dark1 = 0;
const clock = () => Date.now() + clockOff, meN = () => net.inside ? net.n : 0, armed = () => !!host.fight && !host.fight.won && host.fight.by[meN()] !== undefined && clock() < host.fight.start + lasts(host.fight.kind);
const bossAct = (what, p, big) => net.inside ? net.act('boss', { do: what, p, big }) : host.act(0, { do: what, p, big }, clock(), save.owner);
function bossHear(card) { // friends' shots are only for show: a few for every time their score goes up
  const was = host.fight; host.hear(card, clock()); const f = host.fight; if (!was || was.id !== f.id || arena.up < 1) return;
  for (const q of friends.all.values()) if (q.root.visible && f.by[q.p.n] > was.by[q.p.n]) { const h = q.hands[1].position; arena.fire(h, arena.spot([0, 1.7, 0], new V()).sub(h), false); }
}
function bossJoin() {
  const f = host.at(clock()); if (!f) return say('No boss yet. Look at the clock on the sign'); if (f.won) return say('That one is beaten already'); if (armed()) return say('You are in! Get on the dock');
  if (net.game?.mine || modes.name) return say('Finish your game first'); bossAct('join'); sfx.win(); say(`You are in! Get on the dock. ${xr() ? 'Trigger' : touch ? 'SHOOT' : 'Hold the mouse'} to shoot`, 5);
  if (player.head.distanceTo(SPOT) > 34) { player.launch(new V(0, ground(0, 21.5) + .75, 21.5), 3.2); sfx.boom(); }
}
const arena = new Arena((e, d) => {
  if (e === 'hurt') { if (d.mine) { points += d.pts; show.hit = 1; d.pts > 1 ? sfx.crit() : sfx.thud(); } } if (e === 'open' && armed()) sfx.warn(); if (e === 'throw') { if (armed()) { sfx.roar(); if (told < 3 && d === 'wave') { told++; say('BIG WAVE! Jump over it!', 2); } if (told < 3 && d === 'rain') { told++; say('Look down! Get out of the red circles!', 2); } } } if (e === 'land') { sfx.thud(); const w = waterAt(tmp.set(d.x, d.y, d.z)); splashAt(new V(d.x, w ?? d.y, d.z), .5); }
  if (e === 'ouch') { jam = 1.2; player.vel.addScaledVector(d, xr() ? 4 : 5.5); player.vel.y += 2.6; sfx.slap(); sfx.boom(); buzz(0, 1, 250); buzz(1, 1, 250); myHat?.fly(player.head, d); say('OOF!', 1); }
});
function bossGun() { const want = armed(); if (want === !!gun) return; if (want) { slapAway(); fishing.reset(); rodOut = false; gun = makeGun(save.gun); scene.add(gun); } else { gun.removeFromParent(); gun.traverse(m => m.geometry?.dispose()); gun = null; rodOut = true; letGo = true; was.trig = false; } }
function boss(dt, now, look, trig) {
  const t = clock(), f = host.at(t), left = f?.won ? NUKE - (t - f.wonAt) / 1000 : 0; beacon.visible = f?.kind === BIG && left > 0 && left < NUKE - 2.5; if (f?.won) { arena.balls.length = arena.drops.length = arena.wave = 0; } bossGun(); jam -= dt; gunT -= dt; kick = Math.max(0, kick - dt * 7);
  if (!f || f.kind !== BIG) { if (f) { const q = (t - f.start) / 1000; bossSong('small', q, SMALL.LEAD, !f.won && q < lasts(f.kind) / 1000 && (armed() || player.head.distanceTo(SPOT) < 45)); } gloomTo(beastDark || wetSky, dt); if (nuke.cloud.visible || nuke.white.visible) nuke.update(-99, player.head); }
  if (!f) { if (bossOn) { bossOn = false; show.hide(); } return; }
  if (f.id !== bossId) { bossId = f.id; told = 0; said = 0; wonT = 0; points = 0; arena.start(f.kind); if (playing && !armed() && f.start > t && fishing.state !== 'hooked') { sfx.bell(); say(f.kind === BIG ? 'The BIG ONE is coming! Press the boss sign by the dock' : `${BOSSES[f.kind]} is coming to the lake! Press the boss sign by the dock`, 6); } }
  if (f.kind === BIG) bigOne(f, t, dt);
  const s = (t - f.start) / 1000, near = player.head.distanceTo(SPOT) < 90; if (f.won) { if (!wonT && bossOn && near) { sfx.roar(); splashAt(SPOT.clone(), 1); } wonT += dt; }
  // beaten: everybody who hurt it gets paid, once
  if (f.won && f.by[meN()] > 0 && save.boss !== f.id) { save.boss = f.id; const prize = BOSSHAT[f.kind], got = !save.hats.includes(prize); if (!save.beat.includes(f.kind)) save.beat.push(f.kind); if (got) { save.hats.push(prize); save.hat = prize; dress(); } badges(); const l = Object.values(f.by), best = l.length > 1 && f.by[meN()] >= Math.max(...l), c = (best ? 200 : 150) * (f.kind === BIG ? 2 : 1); save.coins += c; sfx.win(); store(); say(`YOU BEAT ${BOSSES[f.kind]}! +${c} fish bits${got ? '. NEW HAT!' : best ? '. Most damage!' : ''}`, f.kind === BIG ? 2.6 : 7); }
  const up = f.won ? Math.max(0, 1 - wonT / 2.5) : Math.max(0, Math.min(1, s / 2.5, (lasts(f.kind) / 1000 - s) / 2.5)), on = near && s > 0 && (up > 0 || arena.shots.length > 0);
  if (on && !bossOn && s < 3) { splashAt(SPOT.clone(), 1); splashAt(SPOT.clone().setX(SPOT.x - 2), 1); if (playing) sfx.roar(); } if (bossOn && !on) show.hide(); bossOn = on;
  if (near && s < 0 && (dark1 -= dt) < 0) { dark1 = .5 + Math.random(); splash.make(new V(SPOT.x + Math.random() * 3 - 1.5, 0, SPOT.z + Math.random() * 3 - 1.5), .25); } // the water boils before it comes up
  if (gun) { gun.visible = hands[1].visible && !pcUse; gun.position.copy(hands[1].position); gun.quaternion.copy(hands[1].quaternion); gun.translateZ(kick * .07); gun.rotateX(kick * .25 + (jam > 0 ? -.7 : 0));
    if (trig && gunT <= 0 && jam <= 0 && playing && gun.visible) { gunT = GUNS[save.gun][2]; kick = 1; sfx.gun(); buzz(1, .6, 40); tmp.set(0, .035, -.55).applyQuaternion(hands[1].quaternion).add(hands[1].position); const aim = xr() ? new V(0, 0, -1).applyQuaternion(hands[1].quaternion) : player.head.clone().addScaledVector(look, 11).sub(tmp); arena.fire(tmp, aim); } }
  if (on) { arena.update(dt, { up, fight: armed() && playing && !player.flight && player.head.distanceTo(SPOT) < 40, low: f.hp < f.max * (f.kind === BIG ? .7 : .5), head: player.head, air: !player.grounded && !player.swimming && !player.holding && !player.hands.some(h => h.touch || h.held) && !deskTouch }); show.update(arena, dt, now, f.won ? 1 - up : 0); } else arena.shots.length = 0;
  if (points && (sendT -= dt) <= 0) { sendT = .5; const k = Math.min(12, points); points -= k; if (armed()) bossAct('hit', k); else points = 0; }
}
// the big one: everything goes black, and when it is beaten a nuke comes down. All of it follows the clock of the room, so friends see the same
const inBunker = p => Math.abs(p.x - BK.x) < BK.w / 2 - .15 && Math.abs(p.z - BK.z) < BK.d / 2 && p.y > BK.y && p.y < BK.y + BK.h;
function gloomTo(to, dt) { if (gloom === to) return; gloom += Math.sign(to - gloom) * Math.min(Math.abs(to - gloom), dt * (to ? .35 : 1.2)); if (Math.abs(gloom - gloomAt) > .015 || gloom === to) { gloomAt = gloom; scene.fog.color.copy(world.dark(Math.min(1, gloom), save.night)); scene.fog.near = 24 - 18 * gloom; scene.fog.far = 145 - 97 * gloom; badgeNight(save.night || gloom > .5); } }
function bigOne(f, t, dt) {
  const s = (t - f.start) / 1000, w = f.won ? (t - f.wonAt) / 1000 : -1, far = player.head.distanceTo(SPOT), near = far < 90;
  gloomTo(near && s > -12 && w < NUKE && (f.won || s < lasts(BIG) / 1000 - 1) ? 1 : beastDark || wetSky, dt); bossSong('big', s, LEAD, near && !f.won && s < lasts(BIG) / 1000);
  nuke.update(near && w >= 0 ? w : -99, player.head, inBunker(player.head)); if (w < 0 || !near || !playing) return;
  const at = (n, k, go) => { if (said < k && w >= n) { said = k; if (w < n + 2) go(); } };
  at(0, 1, () => sfx.defeat()); at(3, 2, () => { sfx.siren(); say('NUKE COMING! GET IN THE BUNKER! Follow the light', 5); buzz(0, 1, 400); buzz(1, 1, 400); }); at(9, 3, () => sfx.siren()); at(15, 4, () => sfx.siren()); at(NUKE - 4, 5, () => sfx.fall());
  at(NUKE, 6, () => { sfx.nuke(); buzz(0, 1, 900); buzz(1, 1, 900); splashAt(SPOT.clone(), 1); const mine = f.by[meN()] !== undefined; if (inBunker(player.head)) { if (mine && save.nuke !== f.id) { save.nuke = f.id; save.coins += 100; store(); } say(mine ? 'You made it to the bunker! +100 fish bits' : 'You made it to the bunker!', 5); sfx.win(); } else if (far < 60) { myHat?.fly(player.head, tmp.set(0, 0, 1).clone()); useComputer(false); player.launch(new V(0, ground(0, 47) + .75, 47), 4); say('YOU GOT NUKED! Next time, get in the bunker', 5); } });
}
function bigStatus() { const f = host.fight; if (f?.kind !== BIG || !f.won || !bossOn && player.head.distanceTo(SPOT) > 90) return null; const w = (clock() - f.wonAt) / 1000; return w < 3 ? ['DEFEATED', BOSSES[BIG]] : w < NUKE ? [String(Math.ceil(NUKE - w)), inBunker(player.head) ? 'YOU ARE SAFE. STAY IN' : 'GET IN THE BUNKER'] : null; }
function bossStatus() { if (!armed()) return null; const f = host.fight, s = (clock() - f.start) / 1000, l = Math.max(0, Math.ceil(lasts(f.kind) / 1000 - s)); return s < 0 ? [String(Math.ceil(-s)), BOSSES[f.kind]] : [`${BOSSES[f.kind]} ${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`, '', Math.ceil(f.hp / f.max * 50) / 50]; }
// ---------- be the monster ----------
const gore = new Gore(), claws = hands.map(h => { const c = makeClaws(); c.visible = false; h.add(c); return c; }); scene.add(gore.mesh); let beastDark = 0, heartT = 0, scares = 0;
function beast(dt) {
  gore.update(dt); const g = net.game?.mine && net.game.m === 'beast' ? net.game : null, me = !!g?.on && g.mon.includes(net.n); beastDark = g ? me ? 1.08 : 1.2 : 0; friends.dark = !!g;
  const lamp = g ? me ? LAMPS.beast : LAMPS.ape : 0; if (LAMP.value !== lamp) { const d = lamp - LAMP.value; LAMP.value += Math.sign(d) * Math.min(Math.abs(d), dt); }
  if (me !== beastMe) { beastMe = me; player.boost = me ? 1.15 : 1; recolor(); claws.forEach(c => c.visible = me); hands.forEach(h => h.scale.setScalar(me ? 1.5 : 1.16)); if (me) { slapAway(); fishing.reset(); rodOut = false; sfx.roar(); } else rodOut = true; if (me) { buzz(0, 1, 400); buzz(1, 1, 400); } }
  if (me && g && !scares) { scares = 1; if (g.mon.length === 1) say('YOU ARE THE MONSTER! Give them 8 seconds, then get them', 5); } if (!g) scares = 0;
  let near = 99; for (const f of [...friends.all.values()]) { const is = !!g?.on && g.mon.includes(f.p.n); if (!!f.p.beast !== is) { f.p.beast = is; friends.add(f.p); continue; } if (!is || !f.root.visible || !f.now) continue;
    const d = Math.hypot(f.now[0] - player.head.x, f.now[1] - player.head.y, f.now[2] - player.head.z); if (!me) near = Math.min(near, d); f.walk = (f.walk || 0) + (f.was ? Math.min(1, Math.hypot(f.now[0] - f.was[0], f.now[2] - f.was[1])) : 0); f.was = [f.now[0], f.now[2]]; if (f.walk > 1.5) { f.walk = 0; if (d < 24) sfx.stomp(1 - d / 24); } }
  if (near < 16 && (heartT -= dt) <= 0) { heartT = .45 + near * .05; const v = 1 - near / 18; sfx.heart(v); buzz(0, v * .5, 50); buzz(1, v * .5, 50); } // your heart goes faster when it is close
}
function ripped(m) {
  const me = m.n === net.n, f = friends.all.get(m.n); if (!me && !f?.root.visible) return; const p = me ? player.head.clone() : new V(f.now[0], f.now[1], f.now[2]), w = waterAt(p); focus(p); const y = player.floor(p) ?? ground(p.x, p.z); focus(player.head);
  gore.make(p, w !== null ? Math.max(w, y) : y, furHex(me ? save.fur : f.p.fur), save.set.blood); if (p.distanceTo(player.head) < 30) sfx.rip();
  if (me) { edge.material.uniforms.b.value = 1; fishing.reset(); buzz(0, 1, 500); buzz(1, 1, 500); scares = 1; say(`${net.who(m.by)} RIPPED YOU! Now you are a monster. Get the others!`, 5); } else say(m.by === net.n ? `You ripped ${net.who(m.n)}!` : `${net.who(m.by)} ripped ${net.who(m.n)}!`, 3);
}
// surviving pays most, a monster is paid for every rip, and the last one caught gets something too
function beastEnd(m) {
  const mine = m.rank.find(q => q[0] === net.n); if (!mine) return; if (!m.win) return say('Game over'); const mon = m.mon.includes(net.n), c = mon ? Math.min(4, mine[1]) * 40 + (m.last === net.n && m.rank.length > 2 ? 60 : 0) : 120;
  say(`${mon ? m.last ? m.last === net.n ? 'You were the last ape!' : 'The monsters win!' : 'Some apes got away!' : 'YOU SURVIVED!'}${c ? ` +${c} fish bits` : ''}`, 6); if (c) { save.coins += c; sfx.win(); store(); }
}
function together(dt, look) {
  // in a slap battle everybody gets a fish. If your bag is empty you borrow one
  const b = !!net.game?.mine && net.game.m === 'slap'; if (b !== battle) { battle = b; if (b) { if (armed()) bossAct('leave'); bossGun(); if (!slapper) slapOut(); } else if (slapper?.loan) slapAway(); }
  beast(dt); if (!net.inside) return; const H = player.head;
  if (playing && (poseT += dt) > .08) { poseT = 0; const B = fishing.state !== 'idle' ? bob.position : tmp.set(0, 0, 0), flags = (hands[0].visible ? 1 : 0) + (hands[1].visible ? 2 : 0) + (rod.visible ? 4 : 0) + (rod.visible && fishing.state !== 'idle' ? 8 : 0), L = hands.map((h, i) => h.visible ? h.position : arms[i].position); net.pose([H.x, H.y, H.z, Math.atan2(look.x, look.z), pitch, L[0].x, L[0].y, L[0].z, L[1].x, L[1].y, L[1].z, ...hands[0].quaternion.toArray(), ...hands[1].quaternion.toArray(), flags, B.x, B.y, B.z].map(v => Math.round(v * 1000) / 1000)); }
  if ((lookT += dt) > 1) { lookT = .5; const l = JSON.stringify(looks()); if (l !== sentLooks) { sentLooks = l; net.act('look', looks()); } }
  friends.update(dt, H, p => save.blocks.includes(p.tag), net.game?.on ? net.game.it : 0, n => bossOn && host.fight?.by[n] !== undefined && !host.fight.won);
  const got = friends.knock(player.hands, slapper); if (got) { sfx.slap(); buzz(1, 1, 150); say(`SLAP! You got ${nameText(got.p.name)}`, 2); }
  if ((pushT -= dt) <= 0 && playing && !player.flight) { const d = friends.push(H); if (d) { const F = friends.fish, K = F ? F.power * 1.2 : 1; pushT = F ? 2 : 1; shoved = 3; slapped = F ? FISH[friends.by.hold]?.name : null; if (F && battle) net.act('slapped', { n: friends.by.n }); if (F) { sfx.slap(); say(`${nameText(friends.by.name)} slapped you with ${/^The/.test(slapped) ? '' : /^[AEIOU]/.test(slapped) ? 'an ' : 'a '}${slapped}!`, 3); } shover = nameText(friends.by.name); myHat?.fly(H, d); player.vel.addScaledVector(d, (xr() ? 3.6 : 5) * K); player.vel.y += 2.2 * K; sfx.tap(1); buzz(0, .8, 120); buzz(1, .8, 120); } }
}
const pcScreen = panel(PW, PH, PCW); pcScreen.position.set(PC.x, PC.y, PC.z); pcScreen.rotation.y = PC.yaw; scene.add(pcScreen);
const pcKeys = TABS.map((t, i) => { const g = merge([paint('wood', new THREE.BoxGeometry(.235, .17, .14), 0xb39a7c)]), l = panel(216, 150, .222); l.position.z = .072; g.add(l); g.l = l; g.position.set((i - (TABS.length - 1) / 2) * 1.5 / TABS.length, -PCH / 2 - .18, .02); pcScreen.add(g); return g; });
function drawKeys() { pcKeys.forEach((g, i) => g.l.draw((x, w, h) => { const on = pc.tab === i; x.fillStyle = on ? '#b3a272' : '#4a463c'; x.fillRect(6, 6, w - 12, h - 12); fitText(x, TABS[i], w / 2, h / 2, w - 16, 5, on ? '#1d1813' : '#e6e0d0'); })); } drawKeys();
// where a point is on the computer: pixels across and down, and how far in front of the glass
function pcSpot(p) { const c = Math.cos(PC.yaw), s = Math.sin(PC.yaw), x = p.x - PC.x, z = p.z - PC.z; return [((x * c - z * s) / PCW + .5) * PW, (.5 - (p.y - PC.y) / PCH) * PH, x * s + z * c]; }
function pcTouch(x, y) { // returns the slider being held, if it is one
  if (y > PH + 20) { const i = Math.floor(x / PW * TABS.length); if (i < 0 || i >= TABS.length || y < KEY[0] || y > KEY[1]) return null; if (i !== pc.tab) { pc.open(i); drawKeys(); } sfx.tap(.4); return null; }
  const w = pc.at(x, y); if (!w) return null; if (w.t === 'slider') { pc.slide(w.id, x); return w.id; } pc.press(w.id); sfx.tap(.4); return null;
}
const pcHand = [{}, {}];
function runComputer(dt, now) {
  const on = player.head.distanceTo(pcScreen.position) < 9; pcScreen.visible = on; doll.visible = on && (pc.tab === 2 || pc.tab === 5);
  if (on && xr()) player.hands.forEach((h, i) => {
    const q = pcHand[i]; if (!h.last) { q.in = false; return; } const [x, y, d] = pcSpot(h.last), over = x > -20 && x < PW + 20 && y > -20 && y < KEY[1];
    if (!over || d > .18 || d < -.3) { q.in = false; q.slide = null; q.key = null; return; }
    if (!q.in && d < .13) { q.in = true; if (now - (q.t || 0) > 160) { q.t = now; q.slide = pcTouch(x, y); q.key = y > KEY[0] ? Math.floor(x / PW * TABS.length) : null; buzz(i, .5, 40); } } else if (q.slide) pc.slide(q.slide, x);
  }); else pcHand.forEach(q => q.in = false);
  if (on) pcKeys.forEach((g, i) => g.position.z += ((pcHand.some(q => q.in && q.key === i) ? -.03 : pc.tab === i ? 0 : .02) - g.position.z) * .3);
  if (dyed) recolor(); if (on && pc.stale && now - drawnAt > 70) { drawnAt = now; pcScreen.draw(x => pc.draw(x)); }
  if (doll.visible) doll.rotation.y = PC.dollYaw + Math.sin(now * .0008) * .5;
  if (saveSoon && (saveSoon -= dt) <= 0) { saveSoon = 0; store(); }
}
// without a headset: press whatever you are looking at
function pcLook() { if (!pcScreen.visible) return false; const look = camera.getWorldDirection(new V()), n = new V(Math.sin(PC.yaw), 0, Math.cos(PC.yaw)), d = look.dot(n); if (d > -.2) return false; const t = (pcScreen.position.clone().sub(player.head).dot(n)) / d; if (t < 0 || t > 3.2) return false; const [x, y] = pcSpot(player.head.clone().addScaledVector(look, t)); if (x < 0 || x > PW || y < 0 || y > KEY[1]) return false; pcTouch(x, y); return true; }

// on a phone: tap the computer to step up to it, then tap the keys with your finger
let pcUse = false, pcTold = false; const pcRay = new THREE.Raycaster();
function pcTap(x, y, far) { // where a tap on the glass lands on the computer, or null
  if (!pcScreen.visible) return null; pcRay.setFromCamera(tmp.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0), camera); const o = pcRay.ray.origin, d = pcRay.ray.direction, n = new V(Math.sin(PC.yaw), 0, Math.cos(PC.yaw)), k = d.dot(n); if (k > -.1) return null;
  const t = pcScreen.position.clone().sub(o).dot(n) / k; if (t < 0 || t > far) return null; const s = pcSpot(o.clone().addScaledVector(d, t)); return s[0] < -20 || s[0] > PW + 20 || s[1] < -60 || s[1] > KEY[1] + 20 ? null : s;
}
function useComputer(on) { if (pcUse === on) return; pcUse = on; mouse = false; for (const k in keys) keys[k] = false; stick.x = stick.z = 0; fishing.reset(); for (const b of ['bRod', 'bJump', 'bHold', 'bGrab', 'bFish']) $(b).hidden = on; $('tipm').hidden = on; $('bAway').hidden = !on; if (on) { msgT = 0; sfx.tap(.5); } }
function pcHold() { // stand still, straight in front, far enough away to see all of it
  if (xr() || !pcScreen.visible) return useComputer(false); const t = Math.tan(camera.fov * Math.PI / 360), d = Math.min(3, Math.max(.84 / (t * camera.aspect), .68 / t)); player.pos.x = PC.x + Math.sin(PC.yaw) * d; player.pos.z = PC.z + Math.cos(PC.yaw) * d; player.vel.x = player.vel.z = 0; player.yaw = PC.yaw; pitch = Math.atan2(PC.y - .13 - player.pos.y - 1.2, d);
}

// dark edges while moving fast, which helps people who get dizzy
const edge = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { s: { value: 0 }, b: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float s,b; varying vec3 p; void main(){ float a=acos(clamp(-normalize(p).z,-1.,1.)),i=mix(.95,.42,s); gl_FragColor=vec4(.04,.03,.03,max(b,smoothstep(i,i+.3,a)*min(1.,s*3.))); }' })); edge.renderOrder = 20; edge.visible = false; edge.frustumCulled = false; rig.add(edge);
function comfort(dt, turning) { const q = save.set, u = edge.material.uniforms, go = playing && xr(), v = player.vel.length(), want = go && q.edges ? Math.min(1, Math.max(0, (v - (q.edges > 1 ? 1.5 : 3.5)) / 5) + (turning ? .5 : 0)) * (q.edges > 1 ? 1 : .6) : 0, k = Math.min(1, dt * 7); u.s.value += (want - u.s.value) * k; u.b.value += ((go && q.blink && player.flight ? 1 : 0) - u.b.value) * k; edge.visible = u.s.value > .03 || u.b.value > .02; if (edge.visible) { edge.position.copy(headL); edge.quaternion.copy(headQ); } }

// ---------- the magic mirror: really a second monkey in a hidden room, copying you ----------
let twin, twinHands = [], twinArms = []; const MIR = world.places.mirror;
function dress() { twin?.removeFromParent(); twin = makeMonkey({ hat: save.hat, arms: false, shovel: true }); twin.visible = false; scene.add(twin); doll?.removeFromParent(); doll = makeMonkey({ hat: save.hat }); doll.position.copy(PC.doll); doll.position.y -= SEAT; doll.rotation.y = PC.dollYaw; doll.visible = false; scene.add(doll); recolor(); pinUp(); myHat?.root.removeFromParent(); myHat = save.hat === 'none' ? null : new Hat(makeHat(save.hat), spots); if (myHat) scene.add(myHat.root); }
let pins = []; function pinUp() { pins.forEach(p => p.removeFromParent()); pins = [twin, doll].map(m => { const p = badgeMesh(save.badge); if (p) m.add(p); return p; }).filter(Boolean); }

// ---------- game modes ----------
const modes = new Modes({ say: (t, s) => say(t, s), win: c => { save.coins += c; store(); }, sound: n => sfx[n]?.(), best: save.best });
const botMesh = [0xa07c58, 0x77706a, 0x7d5848, 0x94805e].map((fur, i) => { const m = makeMonkey({ fur, hat: ['party', 'none', 'mushroom', 'straw'][i], lite: true }); m.scale.setScalar(.85); m.visible = false; scene.add(m); return m; });
const slapFish = [0, 1, 2, 3, 4, 5, 6].map(i => { const m = makeFish({ ...FISH[[0, 1, 3, 6, 10, 11, 14][i]], len: .42 }); m.visible = false; scene.add(m); return m; }), rush = banGeo.clone(); rush.scale.setScalar(2.2); rush.visible = false; scene.add(rush);
const lavaMesh = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0, v = Math.sin(x * .29 + Math.sin(y * .196) * 2) + Math.sin(y * .39 + Math.sin(x * .098) * 3) + Math.random() * .7, c = v > 1.1 ? [250, 200, 70] : v > .3 ? [232, 110, 30] : v > -.7 ? [190, 58, 22] : [84, 30, 24]; d.set([...c, 255], i * 4); } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(65, 65); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })() })); lavaMesh.visible = false; scene.add(lavaMesh);

// ---------- secrets ----------
const SECRET = { snowman: 'The coldest monkey. He needed a friend', hottub: 'A hot bath inside a volcano', boulder: 'You walked right through a rock', vault: 'The room with no door', treasure: 'Buried treasure', ghost: 'You shook hands with a ghost', puddle: 'No big kids allowed in here' };
const vault = world.places.vault, slabMesh = merge([paint('rock', new THREE.BoxGeometry(1.55, 2.6, .5), 0x7f857a)]); slabMesh.position.set(vault.x, vault.y, vault.z); scene.add(slabMesh); const ORDER = ['fish', 'moon', 'hand', 'sun']; let runes = 0, digs = 0, digIn = false;
function openVault() { vault.shape.c.y = -40; slabMesh.visible = false; vault.open = true; } if (save.secrets.includes('vault')) openVault();
function rune(x) { if (vault.open) return say('It is already open'); if (x === ORDER[runes]) { sfx.ring(); if (++runes === 4) { openVault(); sfx.boom(); say('Something heavy moved, behind the temple', 5); } } else { runes = x === ORDER[0] ? 1 : 0; sfx.no(); say('The stones go quiet', 2); } }
const ghost = makeMonkey({ fur: 0xc4d0d4, hat: 'none', lite: true }); ghost.visible = false; scene.add(ghost);
function found(id) { save.secrets.push(id); const n = save.secrets.length, all = n >= SECRETS; save.coins += 100; if (all && !save.hats.includes('bucket')) { save.hats.push('bucket'); save.hat = 'bucket'; dress(); roomSync(); } sfx.win(); say(`SECRET! ${SECRET[id]}. ${n} of ${SECRETS}. +100 fish bits${all ? '. You get THE BUCKET' : ''}`, 7); badges(); store(); }
function secrets(now, touches) {
  const g = world.places.ghost; ghost.visible = save.night && !save.secrets.includes('ghost') && player.head.distanceTo(g) < 26; if (ghost.visible) { ghost.position.set(g.x + Math.sin(now * .0006) * 1.5, g.y - .7 + Math.sin(now * .002) * .15, g.z); ghost.rotation.y = Math.atan2(player.head.x - ghost.position.x, player.head.z - ghost.position.z); }
  for (const s of world.places.secrets) { if (save.secrets.includes(s.id) || player.head.distanceTo(s.p) > s.r + 3) continue;
    if (s.id === 'ghost') { if (ghost.visible && touches(tmp.copy(ghost.position).setY(ghost.position.y + .6), .5)) found(s.id); continue; }
    const byShovel = !!dugAt && dugAt.distanceTo(s.p) < s.r + .4, t = touches(s.p, s.r) || byShovel; if (s.id === 'treasure') { const low = byShovel || t && player.hands.some(h => h.last && h.last.distanceTo(s.p) < s.r) || (!xr() && t && keys.KeyF); if (low && !digIn) { digs++; sfx.tap(1); splashAt(s.p); if (digs >= 3) found(s.id); else say('You dig. There is something down there', 2); } digIn = low; continue; }
    if (s.id === 'vault' && !vault.open) continue; if (s.id === 'hottub' && player.head.y > s.p.y + 1.6) continue; if (t) found(s.id); }
}
const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.35, .07, 5, 16), new THREE.MeshBasicMaterial({ color: 0xd8b04a })), ringNext = new THREE.Mesh(ringMesh.geometry, new THREE.MeshBasicMaterial({ color: 0xd8b04a, transparent: true, opacity: .35 }));
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 40, 6, 1, true).translate(0, 20, 0), new THREE.MeshBasicMaterial({ color: 0xd8b04a, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide })); scene.add(ringMesh, ringNext, beam);
const board = panel(800, 190, .72); board.material.depthTest = false; board.renderOrder = 9; board.visible = false; scene.add(board); let lastBoard = '';

// ---------- clues ----------
world.places.posters.forEach((p, i) => { const m = panel(72, 108, .78), t = m.material.map; t.magFilter = THREE.NearestFilter; m.material.transparent = false; m.material.alphaTest = .5; m.draw(x => drawPoster(x, POSTERS[i], i, (x, s, a, y, k, c) => blocky(x, s, a + (s.length * 6 - 1) * k / 2, y, k, c))); m.position.set(p.x, p.y, p.z); m.rotation.y = p.yaw; m.rotateZ([.05, -.07, .03][i]); m.seen = 45; scene.add(m); world.signs.push(m); });
const things = [[-51.5, 29], [5.5, 30.5], [7.5, 52]].map(([x, z], i) => { const m = makeThing(THINGS[i]); m.position.set(x, ground(x, z) + .02, z); m.rotation.y = i * 2 + .6; m.visible = false; scene.add(m); return m; });
function takeClue(i) { save.clues.push(THINGS[i].id); things[i].visible = false; save.coins += 50; store(); sfx.glass(); say(THINGS[i].says, 7); const n = THINGS.filter(t => save.clues.includes(t.id)).length; setTimeout(() => say(n === THINGS.length ? 'That is all of them. For now... +50 fish bits' : `Strange thing ${n} of ${THINGS.length}. +50 fish bits`, 3.5), 7000); }

// ---------- rain, bottles, your chest ----------
const rain = new Rain(scene), chest = new Chest(); let rainTold = false, rainTest = null, roof = 0, fiveT = 0;
const SPOTS = [25, 50, 74, 106, 128, 150, 172, 335].map(a => { const t = a * Math.PI / 180, x = Math.cos(t), z = Math.sin(t), r = shore(x, z) - 2.6; return new V(x * r, 0, z * r); });
const bottles = [0, 1, 2].map(i => { const m = makeBottle(); scene.add(m); return { m, at: i * 3 % SPOTS.length, gone: 0 }; });
function openBottle(b) { b.gone = 150; b.m.visible = false; sfx.glass(); const left = NOTES.map((_, i) => i).filter(i => !save.notes.includes(i)), i = left.length ? left[Math.random() * left.length | 0] : Math.random() * NOTES.length | 0, fresh = left.length > 0; if (fresh) save.notes.push(i); const all = fresh && save.notes.length === NOTES.length, c = all ? 500 : 20; save.coins += c; store(); say(`"${NOTES[i]}"`, 7); setTimeout(() => say(all ? 'You read every bottle! +500 fish bits' : `Bottle ${save.notes.length} of ${NOTES.length}. +${c} fish bits`, 3), 7000); }
// ---------- bait: worms, fireflies and the shovel ----------
const digger = new Digger(), shovel = makeShovel(), hooked = { worm: makeWorm(), fly: makeFly() }, dirt = new Splash(merge([paint('wet', new THREE.BoxGeometry(1, 1, 1), 0x6b4d33, null, { fade: 0 })]).children[0]), holes = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(.24, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1f150d })); m.visible = false; scene.add(m); return m; }); shovel.visible = false; scene.add(shovel, dirt.mesh, hooked.worm, hooked.fly);
let digHand = -1, rodWas = false, digT = 0, tipUp = true, holeN = 0, digShow = 0, shovelTold = false; const tipNow = new V(), tipWas = new V(), digSpot = new V(); let dugAt = null;
function useBait() { const k = eat(save); if (!k) return; store(); if (!has(save, k)) setTimeout(() => msgT <= 0 && say(`That was your last ${BAITS[k][1]}`, 2), 2500); }
function changeBait() { if (!has(save, 'worm') && !has(save, 'fly')) return say('No bait yet. Dig up worms, or catch fireflies', 3.5); save.hook = nextBait(save); store(); sfx.tap(.5); say(save.hook === 'none' ? 'No bait on the hook' : `On the hook: ${BAITS[save.hook][1]}. You have ${count(save, save.hook)}`, 2.5); }
function pocket(k, n) { const first = !has(save, 'worm') && !has(save, 'fly'), got = gain(save, k, n); if (!got) { say(`Your pocket is full of ${k === 'fly' ? 'fireflies' : 'worms'}`, 2); return false; } if (first) save.hook = k; sfx.banana(); say(`${got > 1 ? `${got} worms` : k === 'fly' ? 'A firefly' : 'A worm'}! You have ${count(save, k)}${first ? (k === 'fly' ? '. Rare fish love them' : '. Fish bite faster') : ''}`, 3); store(); return true; }
function catchFly(p, reach) { const a = flies.geometry.attributes.position; let best = -1, d = reach; for (let i = 0; i < flyHome.length; i++) { if (a.getY(i) < -5) continue; const q = Math.hypot(a.getX(i) - p.x, a.getY(i) - p.y, a.getZ(i) - p.z); if (q < d) { d = q; best = i; } } if (best < 0) return false; if (pocket('fly', 1)) flyGone[best] = performance.now() + 90e3; return true; }
// can you dig here? Only in real dirt: not on boards, in water, on snow or on hot rock
function dirtAt(p) { const y = ground(p.x, p.z); if (waterAt(tmp.copy(p).setY(y + .02)) !== null || world.places.floors.some(([x, z, a, b]) => Math.abs(p.x - x) < a + .2 && Math.abs(p.z - z) < b + .2) || query(tmp.copy(p).setY(y + .1), true) < .06) return false; for (const l of ['frost', 'ember']) if (Math.hypot(p.x - LAND[l][0], p.z - LAND[l][1]) < LAND[l][2]) return null; return true; }
function dig(p) {
  const d = dirtAt(p); if (d === null) { sfx.tap(1); return say('Too hard. No worms live here', 2); } if (!d) { sfx.tap(.6); return; } dugAt = digSpot.copy(p); p = p.clone().setY(ground(p.x, p.z)); sfx.thud(); dirt.make(p, .25); const r = digger.strike(p);
  if (r === 'empty') return say('Nothing left here. Dig somewhere else', 2); if (r === 'hit') return; const m = holes[holeN++ % holes.length]; m.position.copy(p); m.position.y += .03; m.visible = true;
  const swamp = Math.hypot(p.x - 63, p.z - 4) < 26; if (Math.random() < .06) { save.coins += 25; store(); sfx.coin(); return say('You dug up 25 fish bits!', 3); } pocket('worm', 1 + (perks.rain ? 1 : 0) + (swamp ? 1 : 0));
}
function bait(dt, H, look, raw, flat) {
  const B = onHook(save); perks.hook = B; for (const k of ['worm', 'fly']) { const m = hooked[k]; m.visible = B === k && bob.visible && ['idle', 'flying'].includes(fishing.state); if (m.visible) m.position.copy(bob.position).setY(bob.position.y - .055); } dirt.update(dt); digT -= dt; digShow -= dt;
  if (xr()) {
    const turn = Math.atan2(-look.x, -look.z) - player.yaw; raw.forEach((g, i) => { if (g && !was.raw[i] && digHand < 0 && !gun && playing && player.hands[i].last && !player.hands[i].held) { if (atBack(headL, handL[i], turn)) { digHand = i; if (i) { rodWas = rodOut; rodOut = false; fishing.reset(); slapAway(); } tipUp = false; sfx.cast(); buzz(i, .7, 80); if (!shovelTold) { shovelTold = true; say('Shovel! Hit the dirt with it, three times', 4); } } else if (!(i && rodOut)) catchFly(player.hands[i].last, .24); } was.raw[i] = g; });
    if (digHand >= 0 && (!raw[digHand] || gun)) { if (digHand && !gun) { rodOut = rodWas; letGo = true; } digHand = -1; sfx.tap(.3); }
    shovel.visible = digHand >= 0 && hands[digHand].visible; if (!shovel.visible) return; shovel.position.copy(hands[digHand].position); shovel.quaternion.copy(hands[digHand].quaternion); tipNow.set(0, 0, -LENGTH).applyQuaternion(shovel.quaternion).add(shovel.position); const v = (tipWas.y - tipNow.y) / dt + player.vel.y, h = tipNow.y - ground(tipNow.x, tipNow.z); tipWas.copy(tipNow);
    if (h > .12) tipUp = true; else if (h < .05 && tipUp) { tipUp = false; if (v > .5 && digT <= 0) { digT = .2; buzz(digHand, 1, 90); dig(tipNow); } }
  } else { shovel.visible = digShow > 0 && playing; if (shovel.visible) { hands[0].position.addScaledVector(look, .1); shovel.position.copy(hands[0].position); shovel.position.y += .1 - Math.sin(digShow / .35 * Math.PI) * .2; shovel.lookAt(tmp.copy(shovel.position).addScaledVector(flat, -.7).setY(shovel.position.y + .9)); } }
}
// with a button: look at the dirt in front of you
const digPoint = () => { const l = camera.getWorldDirection(new V()); if (l.y > -.45 || gun || player.swimming) return null; const p = player.head.clone().addScaledVector(l.setY(0).normalize(), .8); return player.head.y - ground(p.x, p.z) < 1.7 && dirtAt(p) !== false ? p : null; };

// is there a roof over you? Looks a few spots up
function covered(H) { for (let h = .7; h < 7; h += .45) { tmp.copy(H); tmp.y += h; if (query(tmp, true) < .2 && hit.s?.t === 'box') return true; } return world.places.floors.some(([x, z, a, b, top]) => Math.abs(H.x - x) < a && Math.abs(H.z - z) < b && H.y < top); }
function extras(dt, now, H, touches, look) { const grips0 = was.trig;
  const k = rainTest ?? rainAt(clock()); perks.rain = k > .5 ? 1 : 0; wetSky = k > .5 ? .22 : 0; if (k > 0 && beat % 15 === 0) roof = covered(H) ? 1 : 0; rain.update(dt, H, roof ? 0 : k, save.night); if (!k) rainTold = false; else if (!rainTold && playing && k > .5) { rainTold = true; if (!armed() && msgT <= 0) say('It is raining. Fish bite faster!', 4); }
  things.forEach((m, i) => { m.visible = !save.clues.includes(THINGS[i].id) && H.distanceTo(m.position) < 30; if (m.visible && playing && !gun && touches(m.position, .4)) takeClue(i); });
  for (const b of bottles) { if (b.gone > 0) { if ((b.gone -= dt) <= 0) { do b.at = Math.random() * SPOTS.length | 0; while (bottles.some(q => q !== b && q.at === b.at)); } else continue; } const p = SPOTS[b.at]; b.m.visible = H.distanceTo(p) < 50; if (!b.m.visible) continue; b.m.position.set(p.x + Math.sin(now * .0004 + b.at) * .25, .03 + Math.sin(now * .0018 + b.at) * .03, p.z + Math.cos(now * .0005) * .25); b.m.rotation.set(1.05 + Math.sin(now * .0015) * .12, now * .0002 + b.at, Math.sin(now * .0011) * .2); if (playing && !gun && touches(b.m.position, .42)) openBottle(b); }
  if (playing && xr()) { const c = chest.update(dt, headL, player.hands.map((h, i) => h.last && !h.held ? handL[i] : null), Math.atan2(-look.x, -look.z) - player.yaw, !gun && !slapper && (!rodOut || fishing.state === 'idle' && !grips0)); if (c) { sfx.drum(); buzz(0, .8, 60); buzz(1, .8, 60); } if (c === 2) { sfx.pound(); buzz(0, 1, 500); buzz(1, 1, 500); net.act('pound'); say('OOH OOH AAH AAH!', 2); } }
  if ((fiveT -= dt) <= 0 && net.inside && playing) { const f = friends.five(player.hands); if (f) { fiveT = 1.5; shoved = 0; sfx.slap(); buzz(0, 1, 120); buzz(1, 1, 120); say(`HIGH FIVE! You and ${nameText(f.p.name)}`, 2); } }
}

// ---------- day and night, fire, fireflies ----------
function setNight(on) { save.night = perks.night = on; badgeNight(on); scene.fog.color.copy(world.dark(Math.min(1, gloom), on)); stars.visible = on; }
const bellMesh = merge([paint('grass', new THREE.CylinderGeometry(.16, .36, .55, 10, 1, true).translate(0, -.1, 0), 0x9a8450), paint('wet', S(1), 0x9a8450, at(0, .17, 0, .165, .1, .165)), paint('wet', S(1), 0x5a5040, at(0, -.36, 0, .08))]); bellMesh.position.copy(world.places.bell); scene.add(bellMesh); let ring = 0, bellNear = false;
function ringBell() { if (ring > .5) return; ring = 2.5; sfx.bell(); setNight(!save.night); net.act('night', { on: save.night }); store(); say(save.night ? 'Night. Different fish are out now' : 'Day', 3.5); }
const dots = (list, size, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, color, fog: false })); scene.add(p); return p; };
const [fx, fz, fr] = [63, 4, 18], flyHome = Array.from({ length: 125 }, (_, i) => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (i < 60 ? fr : 20), x = (i < 60 ? fx : 0) + Math.cos(a) * r * (i < 90 ? 1 : .6), z = (i < 60 ? fz : i < 90 ? 52 : 27) + Math.sin(a) * r * (i < 90 ? 1 : .4); return [x, Math.max(0, ground(x, z)) + .5 + Math.random() * 1.8, z]; });
const flyGone = new Float64Array(flyHome.length);
const stars = dots(Array.from({ length: 420 }, () => { const a = Math.random() * 6.283, y = .1 + Math.random() * .88, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r * 215, y * 215, Math.sin(a) * r * 215]; }), .9, 0xc8ccd8); stars.frustumCulled = false;
const flies = dots(flyHome, .035, 0xc9cf7a); flies.frustumCulled = false;
const flames = world.places.fires.flatMap(([x, y, z]) => [0xb5582a, 0xcf8a38, 0xe0c470].map((c, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.34 - i * .09, 1 - i * .24, 5).translate(0, .5 - i * .12, 0), new THREE.MeshBasicMaterial({ color: c, depthWrite: !i })); m.position.set(x, y, z); m.renderOrder = i; scene.add(m); return m; }));
dress(); badges();
// everything small that isn't part of the scenery, updated once a frame
let beat = 0;
function life(now, dt, look, side) {
  const H = player.head, hs = xr() ? player.hands.filter(h => h.last).map(h => h.last) : [hands[0].position, hands[1].position], touches = (p, r) => H.distanceTo(p) < r + .35 || hs.some(h => h.distanceTo(p) < r);
  if (beat++ % 12 === 0) { world.lod(H); for (const b of buttons) { b.visible = H.distanceTo(b.position) < 11; if (b.visible && b.id_ === 'boss:join') b.refresh(); } for (const s of world.signs) s.visible = H.distanceTo(s.position) < s.seen; for (const f of folk) f.m.visible = H.distanceTo(f.m.position) < 24; const mu = H.distanceTo(world.places.museumAt) < 17; for (const w of wallFish) { w.p.visible = mu; if (w.m) w.m.visible = mu; } bananas.forEach(b => b.visible = !b.got && H.distanceTo(b.position) < 55); ambient(Math.max(0, 1 - H.distanceTo(tmp.set(0, 3, -22)) / 30), Math.max(0, 1 - (H.x + 60) / 45), save.night, now, rain.k); }
  // poke buttons with either hand
  for (const b of buttons) { if (b.cool > 0) b.cool--; if (!xr() || !b.visible) continue; const c = Math.cos(b.rotation.y), s = Math.sin(b.rotation.y), n = hs.some(h => { const x = h.x - b.position.x, y = h.y - b.position.y, z = h.z - b.position.z; return Math.abs(x * c - z * s) < b.hw && Math.abs(y) < b.hh && Math.abs(x * s + z * c) < .15; }); if (n && !b.near && !(b.cool > 0) && !player.flight) { b.press(); buzz(0, .5, 40); buzz(1, .5, 40); } b.near = n; b.scale.setScalar(n ? .94 : 1); }
  // villagers turn to you and chat
  let t = null; for (const f of folk) { if (!f.m.visible) continue; if (f.ow > 0) { f.ow -= dt; f.m.rotation.y += dt * 16 * f.ow; f.m.position.y = f.y + Math.max(0, Math.sin((1.2 - f.ow) * 2.6)) * .5; if (f.ow <= 0) f.m.position.y = f.y; continue; } if (slapper && slapT <= 0 && slapper.hits(tmp.copy(f.m.position).setY(f.m.position.y + .9))) { slapT = 1; f.ow = 1.2; sfx.slap(); buzz(1, 1, 150); say(['HEY!', 'OW! That is a fish!', 'Rude!', 'I am working here!'][Math.random() * 4 | 0], 2); continue; } const d = H.distanceTo(f.m.position); let y = f.yaw; if (d < 6) { y = Math.atan2(H.x - f.m.position.x, H.z - f.m.position.z); if (d < 3.6 && (!t || d < H.distanceTo(t.m.position))) t = f; } f.m.rotation.y += Math.atan2(Math.sin(y - f.m.rotation.y), Math.cos(y - f.m.rotation.y)) * Math.min(1, dt * 4); f.m.rotation.z = Math.sin(now * .002 + f.yaw) * .03; }
  if (t !== talker || (t && (t.t -= dt) < 0)) { if (t) { if (t !== talker) sfx.chat(); t.t = 6; const s = t.lines[t.i++ % t.lines.length]; bubble.draw((x, w, h) => { dark(x, w, h); blocky(x, t.name, w / 2, 14, 3, '#e0c060'); const l = wrap(s, 37); l.forEach((q, i) => blocky(x, q, w / 2, (l.length > 1 ? 60 : 76) + i * 36, 3, '#e6e0d0')); }); } talker = t; }
  // the sign floats between you and them, upright, square to your view, and never past the edge of it
  const yawL = Math.atan2(-look.x, -look.z); let off = 0; if (talker) { off = Math.atan2(H.x - talker.m.position.x, H.z - talker.m.position.z) - yawL; off = Math.atan2(Math.sin(off), Math.cos(off)); }
  const seen = !!talker && Math.abs(off) < 1.25; if (seen) { const lim = xr() ? .3 : Math.max(0, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) - .36), a = yawL + Math.max(-lim, Math.min(lim, off)), R = 1.7, y = H.y + Math.max(look.y * R - .25, Math.min(look.y * R + .42, .36)); tmp.set(H.x - Math.sin(a) * R, y, H.z - Math.cos(a) * R); bubble.position.lerp(tmp, bubble.visible && bubble.position.distanceTo(tmp) < 1.5 ? .2 : 1); bubble.rotation.set(0, yawL, 0); } bubble.visible = seen;
  bananas.forEach((b, i) => { if (!b.visible || b.got) return; b.rotation.y = now * .002; b.position.y = world.places.bananas[i][1] + Math.sin(now * .003 + i) * .06; if (playing && touches(b.position, .32)) takeBanana(i); });
  extras(dt, now, H, touches, look);
  // bell
  const bn = playing && touches(world.places.bell, .5); if (bn && !bellNear) ringBell(); bellNear = bn; ring = Math.max(0, ring - dt); bellMesh.rotation.x = Math.sin(now * .009) * ring * .2;
  // mirror
  const dn = (H.x - MIR.p.x) * MIR.n.x + (H.z - MIR.p.z) * MIR.n.z, on = dn > 0 && dn < 3.3 && Math.abs((H.x - MIR.p.x) * MIR.n.z - (H.z - MIR.p.z) * MIR.n.x) < 3; twin.visible = on; for (const m of [...twinHands, ...twinArms]) m.visible = on;
  if (on) {
    if (!twinHands.length) { twinHands = hands.map(h => { const c = h.clone(); scene.add(c); return c; }); twinArms = arms.map(h => { const c = h.clone(); scene.add(c); return c; }); }
    const flip = (from, to) => to.copy(from).addScaledVector(MIR.n, -2 * ((from.x - MIR.p.x) * MIR.n.x + (from.z - MIR.p.z) * MIR.n.z)), fl = look.clone().addScaledVector(MIR.n, -2 * look.dot(MIR.n)); flip(H, twin.position); { const y = player.floor(H), k = y === null ? 1 : Math.max(.6, Math.min(1, (H.y - y) / .83)); twin.scale.y += (k - twin.scale.y) * .15; twin.position.y -= .93 * twin.scale.y; } twin.rotation.y = Math.atan2(fl.x, fl.z);
    hands.forEach((h, i) => { flip(h.position, twinHands[i].position); const f = tmp.set(0, 0, -1).applyQuaternion(h.quaternion).clone(); f.addScaledVector(MIR.n, -2 * f.dot(MIR.n)); twinHands[i].lookAt(tmp2.copy(twinHands[i].position).sub(f)); const turn = v => v.addScaledVector(MIR.n, -2 * v.dot(MIR.n)), fw = look.clone().setY(0).normalize(); bend(twinArms[i], flip(arms[i].position, new V()), twinHands[i].position, turn(new V(-fw.z, 0, fw.x).multiplyScalar(i ? 1 : -1)), turn(fw.negate())); });
  }
  // modes
  if (playing) modes.update(dt, H, hs); botMesh.forEach((m, i) => { const b = modes.bots[i]; m.visible = !!b; if (!b) return; m.position.copy(b.pos); m.position.y -= .36 + SEAT * .85; m.rotation.y += Math.atan2(Math.sin(b.yaw - m.rotation.y), Math.cos(b.yaw - m.rotation.y)) * Math.min(1, dt * 10); m.rotation.x = b.out ? 0 : Math.min(.35, b.air * 1.2); const q = b.out ? 1 + Math.sin(now * .01 + i) * .06 : 1 + Math.min(.15, b.air * .4); m.scale.set(.85, .85 * q, .85); });
  const group = net.game?.mine && net.game.m === 'race' ? net.game : null, list = group ? RINGS : modes.rings || RINGS, race = modes.name === 'race' || modes.name === 'lap' || !!group, at17 = group ? group.r[net.n] : modes.ring, put = (m, k) => { const r = list[k]; m.visible = race && !!r; if (!m.visible) return; const a = list[k - 1] || [0, 46]; m.position.set(r[0], ground(r[0], r[1]) + 1.25, r[1]); m.rotation.y = Math.atan2(r[0] - a[0], r[1] - a[1]); }; put(ringMesh, at17); put(ringNext, at17 + 1); rush.visible = modes.name === 'grab' && !!modes.spot; beam.visible = (race && ringMesh.visible) || rush.visible; if (race) beam.position.copy(ringMesh.position); if (rush.visible) { rush.position.copy(modes.spot); rush.rotation.y = now * .003; beam.position.copy(modes.spot); }
  lavaMesh.visible = modes.name === 'lava'; if (lavaMesh.visible) { lavaMesh.position.set(Math.round(H.x / 4) * 4, modes.lava, Math.round(H.z / 4) * 4); lavaMesh.material.map.offset.set(now * .00006 % 1, now * .00004 % 1); }
  slapFish.forEach((m, i) => { const f = modes.name === 'frenzy' ? modes.fish[i] : null; m.visible = !!f; if (f) { m.position.copy(f.p); m.lookAt(tmp.copy(f.p).add(f.v)); m.rotateZ(f.hit ? now * .02 : Math.sin(now * .02) * .3); } }); if (playing) secrets(now, touches); ringMesh.scale.setScalar(1 + Math.sin(now * .006) * .04);
  const st = net.status() || modes.status() || bossStatus() || bigStatus(), k = st ? st.join('|') : ''; board.visible = playing && !!st; if (st && k !== lastBoard) { lastBoard = k; board.draw((x, w, h) => { dark(x, w, h); fitText(x, st[0], w / 2, 62, w - 40, 9, '#e0c060'); if (st.length > 2) { x.fillStyle = '#5a5144'; x.fillRect(40, 116, w - 80, 50); x.fillStyle = '#b8382a'; x.fillRect(46, 122, (w - 92) * st[2], 38); } else fitText(x, st[1], w / 2, 142, w - 40, 5, '#e6e0d0'); }); } if (st?.length > 2) { board.position.set(SPOT.x, arena.kind === BIG ? 11.5 : 7.1, SPOT.z); board.scale.setScalar(Math.max(4, H.distanceTo(SPOT) * .42)); board.lookAt(H); } else if (st) { board.scale.setScalar(1); tmp.copy(H).addScaledVector(look, 1.5); tmp.y += .55; board.position.lerp(tmp, board.position.distanceTo(tmp) > 2 ? 1 : .12); board.lookAt(H); }
  // small moving lights
  const fp = flies.geometry.attributes.position; for (let i = 0; i < flyHome.length; i++) { const h = flyHome[i], a = now * .0005 + i * 1.7; fp.setXYZ(i, h[0] + Math.sin(a * 1.3) * .9, (i >= 60 && !save.night) || flyGone[i] > now || Math.hypot(h[0] - H.x, h[2] - H.z) < .3 ? -9 : h[1] + Math.sin(a * 2.1) * .4, h[2] + Math.cos(a) * .9); } fp.needsUpdate = true;
  flames.forEach((m, i) => { m.scale.set(1 + Math.sin(now * .011 + i * 2) * .14, 1 + Math.sin(now * .017 + i) * .2, 1); m.rotation.y = now * .002 * (i + 1); });
  if (player.bounced) { sfx.boing(); buzz(0, .6, 60); buzz(1, .6, 60); }
}

// ---------- input ----------
const player = new Mover(); player.pos.set(0, .6, 22.5);
const xr = () => renderer.xr.isPresenting;
const keys = {}; let pitch = -.08, mouse = false, charge = 0, deskTouch = false;
const pads = [null, null]; const buzz = (i, v, ms) => { try { pads[i]?.hapticActuators?.[0]?.pulse(v, ms); } catch {} };
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); if (e.code === 'KeyF') interact(); if (e.code === 'KeyQ') stopGame(); if (e.code === 'KeyB' && playing) changeBait(); if (e.code === 'KeyX' && playing) slapOut(); });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse = false; });
const touch = matchMedia('(pointer: coarse)').matches, stick = { x: 0, z: 0 }; document.body.classList.toggle('touch', touch);
const cv = renderer.domElement;
if (touch) {
  // left half of the screen: a joystick where your thumb lands. Right half: drag to look.
  let mv = null, lk = null, sl = null, tap = null; const ring = $('ring'), knob = $('knob');
  for (const e of ['touchstart', 'touchmove']) cv.addEventListener(e, x => x.preventDefault(), { passive: false });
  cv.addEventListener('pointerdown', e => { if (!playing) return; cv.setPointerCapture(e.pointerId);
    if (pcUse) { const s = pcTap(e.clientX, e.clientY, 9), id = s && pcTouch(s[0], s[1]); if (id) sl = { id: e.pointerId, key: id }; return; }
    tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    if (e.clientX < innerWidth * .45 && !mv) { mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; ring.hidden = false; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; } else if (!lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', e => {
    if (sl?.id === e.pointerId) { const s = pcTap(e.clientX, e.clientY, 9); if (s) pc.slide(sl.key, s[0]); return; }
    if (mv?.id === e.pointerId) { const x = e.clientX - mv.x, y = e.clientY - mv.y, k = Math.min(1, 50 / (Math.hypot(x, y) || 1)); stick.x = x * k / 50; stick.z = y * k / 50; knob.style.transform = `translate(${x * k}px,${y * k}px)`; }
    if (lk?.id === e.pointerId) { player.yaw -= (e.clientX - lk.x) * .006; pitch = Math.max(-1.5, Math.min(1.5, pitch - (e.clientY - lk.y) * .006)); lk.x = e.clientX; lk.y = e.clientY; } });
  const up = e => { if (mv?.id === e.pointerId) { mv = null; stick.x = stick.z = 0; knob.style.transform = ''; ring.hidden = true; } if (lk?.id === e.pointerId) lk = null; if (sl?.id === e.pointerId) sl = null;
    if (tap?.id === e.pointerId) { if (e.type === 'pointerup' && playing && !pcUse && performance.now() - tap.t < 400 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14 && pcTap(e.clientX, e.clientY, 6)) useComputer(true); tap = null; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const press = (id, down, lift = () => {}) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); down(); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { b.classList.remove('on'); lift(); }); b.addEventListener('contextmenu', e => e.preventDefault()); };
  press('bRod', () => mouse = true, () => mouse = false); press('bJump', () => keys.Space = true, () => keys.Space = false);
  press('bHold', () => keys.KeyE = true, () => keys.KeyE = false); press('bFish', () => playing && slapOut()); press('bGrab', interact); press('bBuy', () => stopGame()); press('bAway', () => useComputer(false));
} let playing = false;
cv.addEventListener('mousedown', () => { if (!playing || touch) return; if (document.pointerLockElement !== cv) { try { cv.requestPointerLock()?.catch?.(() => {}); } catch {} } mouse = true; });
addEventListener('mouseup', () => mouse = false);
addEventListener('mousemove', e => { if (xr() || touch || !playing || (document.pointerLockElement !== cv && !mouse)) return; player.yaw -= e.movementX * .0025; pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * .0025)); });
function interact() {
  if (!playing) return; if (touch && pcTap(innerWidth / 2, innerHeight / 2, 4)) return useComputer(true); if (pcLook()) return; let b; const f = frogs.find(f => f.m.position.distanceTo(player.head) < 1.8);
  if (f) { const look = camera.getWorldDirection(new V()); frogs.slice().sort((a, b) => b.m.position.clone().sub(player.head).normalize().dot(look) - a.m.position.clone().sub(player.head).normalize().dot(look)).slice(0, 1).forEach(ribbit); }
  else if ((b = nearButton())) b.press(); else if (player.head.distanceTo(world.places.bell) < 2.2) ringBell(); else if (!grabFish(player.head, 1, 1.7) && !catchFly(player.head, 1.5)) { const p = digPoint(); if (!p) say('Nothing to grab here', 1.5); else if (digT <= 0) { digT = .3; digShow = .35; dig(p); } }
}
// this is a VR game. Only the owner can play on a flat screen, for testing, and the server decides who that is
async function flatCheck(saved) {
  const k = ownerKey(); let yes = await net.isOwner(k); const sure = yes !== null; if (k !== ownerKey()) return; // a newer key was typed meanwhile
  if (sure && save.owner !== yes) { save.owner = yes; gotBadges(); roomSync(); } // the LAKE OWNER badge, without joining a room first
  try { if (yes === null) yes = localStorage.getItem('ape-flat') === k && !!k; else if (yes) localStorage.setItem('ape-flat', k); else localStorage.removeItem('ape-flat'); } catch {}
  $('play').hidden = !yes; if (saved) $('note').textContent = !sure ? 'Could not reach the server. Check the internet and try again.' : yes ? 'Owner key works! The LAKE OWNER badge is on the computer, under BADGES.' : k ? 'That owner key did not work. Check every letter and try again.' : 'Owner key removed.'; else if (yes) $('note').textContent = 'Welcome back, owner.';
}
$('keep').onclick = () => { try { const k = $('key').value.trim(); k ? localStorage.setItem('ape-owner', k) : localStorage.removeItem('ape-owner'); $('key').value = ''; startMenu.close(); $('note').textContent = 'Checking...'; flatCheck(true); } catch {} };
const startMenu = menu({ save, changed: () => { volume(save.set.volume); pc.stale = true; saveSoon = .6; store(); }, stats: () => [['Name', nameText(save.name)], ['Fish bits', save.coins], ['Rod', RODS[save.rod].name], ['Kinds of fish', `${Object.keys(save.seen).length} of ${FISH.length}`], ['Golden fish', save.golds], ['Bait', `${count(save, 'worm')}, ${count(save, 'fly')}`], ['Bosses beaten', `${save.beat.length} of ${BOSSES.length}`], ['Best dive', save.dive ? `${save.dive.toFixed?.(1) ?? save.dive} m` : 'none yet']] });
addEventListener('keydown', e => $('menu').contains(e.target) && e.stopImmediatePropagation(), true);
$('play').onclick = () => { if ($('play').hidden) return; playing = true; wake(); $('menu').hidden = true; $('hud').hidden = false; $('pad').hidden = !touch; if (!touch) try { cv.requestPointerLock()?.catch?.(() => {}); } catch {} };
$('vr').onclick = async () => {
  wake(); try { slow = 0; const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); await renderer.xr.setSession(s); playing = true; $('menu').hidden = true; try { s.updateTargetFrameRate?.(72)?.catch?.(() => {}); } catch {}
    s.addEventListener('end', () => { playing = false; $('menu').hidden = false; $('hud').hidden = $('pad').hidden = true; player.hands.forEach(h => { h.last = null; h.held = false; }); setTimeout(fit, 50); });
  } catch (e) { $('note').textContent = 'VR could not start: ' + e.message; }
};
(async () => { let ok = false; try { ok = await navigator.xr?.isSessionSupported('immersive-vr'); } catch {} const ua = navigator.userAgent; if (/Android|iPhone/.test(ua) && !/Oculus|Quest|Pico|VR/i.test(ua)) ok = false; /* some phones call themselves headsets */
  $('vr').disabled = !ok; $('note').textContent = ok ? 'Headset ready. Press Enter VR.' : isSecureContext ? 'This is a VR game. Open this page in the browser on your headset.' : 'VR needs a web address that starts with https.'; flatCheck(); })();

// ---------- the loop ----------
const headL = new V(0, 1.2, 0), handL = [new V(), new V()], handQ = [new THREE.Quaternion(), new THREE.Quaternion()], aimQ = new THREE.Quaternion(), headQ = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), UP = new V(0, 1, 0);
const tip = new V(), prevTip = new V(), tipV = new V(), tmp = new V(), tmp2 = new V(), tilt = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), .45);
const TOWER = new V(world.places.tower.x, 0, world.places.tower.z), was = { raw: [false, false], y: false, trig: false, a: false, turn: false, grip: [false, false] }; let slow = 0, ratio = renderer.getPixelRatio(); const swing = []; let rodOut = true, wet = false, tick = 0, prevT = 0, pressing = [false, false];
function frame(now, xf) {
  const raw = now - prevT, dt = Math.min(.033, Math.max(.001, raw / 1000)); prevT = now;
  // if frames come late for a few seconds, draw less
  if (playing && raw < 250) { slow = Math.max(0, slow + (raw > (xr() ? 16 : 24) ? 1 : -.5)); if (slow > 150) { slow = 0; if (!xr() && ratio > 1) renderer.setPixelRatio(ratio = Math.max(1, ratio - .5)); else world.simpler(); } } world.animate(dt);
  let spin = false, trig = false, grips = [false, false], raw2 = [false, false], local = [null, null], turn = 0, A = false, B = false, X = false, Y = false;
  if (xf && xr()) {
    const ref = renderer.xr.getReferenceSpace(), vp = xf.getViewerPose(ref);
    if (vp) { headL.copy(vp.transform.position); headQ.copy(vp.transform.orientation); }
    for (const src of xf.session.inputSources) {
      const i = src.handedness === 'right' ? 1 : src.handedness === 'left' ? 0 : -1; if (i < 0 || !src.gamepad) continue;
      pads[i] = src.gamepad; const gp = src.gripSpace && xf.getPose(src.gripSpace, ref), ap = xf.getPose(src.targetRaySpace, ref), b = src.gamepad.buttons;
      if (gp && ap) { handL[i].copy(gp.transform.position); handQ[i].copy(ap.transform.orientation); local[i] = handL[i]; }
      grips[i] = b[1]?.value > .5;
      raw2[i] = grips[i]; if (!i) { X = !!b[4]?.pressed; Y = !!b[5]?.pressed; }
      if (i) { trig = b[0]?.value > .5; A = !!b[4]?.pressed; B = !!b[5]?.pressed; turn = src.gamepad.axes[2] || 0; }
    }
    const how = save.set.turn, D = Math.PI / 180; spin = how === 'smooth' && Math.abs(turn) > .2; if (player.headLocal) { if (how === 'snap' && Math.abs(turn) > .7 && !was.turn) player.turn(-Math.sign(turn) * snapAngle(save.set) * D); else if (spin) player.turn(-turn * smoothSpeed(save.set) * D * dt); }
    was.turn = Math.abs(turn) > .4;
    if (A && !was.a && !gun && !beastMe) { rodOut = !rodOut; if (!rodOut) fishing.reset(); else slapAway(); } was.a = A; if (X && !was.x) slapOut(); was.x = X; if (Y && !was.y) changeBait(); was.y = Y; if (digHand >= 0) grips[digHand] = false; if (B && !was.b) stopGame(); was.b = B;
    if (rodOut) grips[1] = false;    // that hand is busy with the rod
    player.deskHold = false; focus(player.head); player.update(dt, headL, local, grips);
  } else if (!xr()) {
    headL.set(0, 1.2, 0); trig = mouse && playing; rodOut = !slapper && !gun && !beastMe; swingT -= dt; if (slapper && trig && !was.trig && swingT < -.25) swingT = .4;
    tmp.set((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), 0, (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)).normalize().add(tmp2.set(stick.x, 0, stick.z)).applyAxisAngle(UP, player.yaw);
    if (touch && playing && !pcTold && pcScreen.visible && player.head.distanceTo(pcScreen.position) < 5) { pcTold = true; say('Tap the computer to use it', 5); }
    if (pcUse) pcHold();
    if (playing) {
      let near = false; for (const o of [.1, -.35]) { tmp2.copy(player.head); tmp2.y += o; if (query(tmp2, true) < 1 && hit.s.grab) { near = true; if (!player.deskHold) player.deskShape = hit.s; } }
      player.deskHold = !!keys.KeyE && near && !keys.Space;
      if (!fishing.pulling) { const k = 1 - Math.exp(-(player.grounded ? 12 : 4) * dt), sp = (player.swimming ? 2.6 : 4.6) * player.boost; if (tmp.lengthSq() || player.grounded) { player.vel.x += (tmp.x * sp - player.vel.x) * k; player.vel.z += (tmp.z * sp - player.vel.z) * k; } }
      if (keys.Space && (player.grounded || deskTouch || player.swimming) && player.vel.y < 1) { player.vel.y = 5.6; sfx.tap(.5); }
      if (touch) { $('bBuy').hidden = !modes.name && !net.game?.mine && !gun; const nb = nearButton(); const l = gun ? 'Shoot' : slapper ? 'Slap' : { idle: 'Cast', flying: '...', bite: 'HOOK!' }[fishing.state] || 'Reel', g = nb ? 'Press' : digPoint() ? 'Dig' : 'Grab', fi = slapper ? 'Rod' : 'Fish'; if ($('bFish').textContent !== fi) $('bFish').textContent = fi; if ($('bRod').textContent !== l) $('bRod').textContent = l; if ($('bGrab').textContent !== g) $('bGrab').textContent = g; }
      deskTouch = !!keys.KeyE && near;
    }
    focus(player.head); player.update(dt, headL, [null, null], [false, false]);
    headQ.setFromAxisAngle(tmp2.set(1, 0, 0), pitch); camera.position.copy(headL); camera.quaternion.copy(headQ);
  }
  yawQ.setFromAxisAngle(UP, player.yaw); rig.position.copy(player.pos); rig.quaternion.copy(yawQ); rig.updateMatrixWorld();
  const look = tmp2.set(0, 0, -1).applyQuaternion(headQ).applyQuaternion(yawQ).clone(), flat = look.clone().setY(0).normalize(), side = new V(-flat.z, 0, flat.x);

  // hands, arms, body
  player.hands.forEach((h, i) => {
    const m = hands[i], k = i ? 1 : -1; m.visible = arms[i].visible = !xr() || !!h.last;
    if (xr()) { if (h.last) m.position.copy(h.last); m.quaternion.copy(yawQ).multiply(handQ[i]); }
    else { const s = Math.sin(now * .012) * Math.min(1, Math.hypot(player.vel.x, player.vel.z) / 4) * .12 * k; m.position.copy(player.head).addScaledVector(look, .5 + s).addScaledVector(side, k * .3 * Math.min(1, camera.aspect * 1.3)); m.position.y -= .28; m.quaternion.copy(yawQ).multiply(headQ); if (player.deskHold && !i) m.position.addScaledVector(look, .15); if (i && swingT > 0) { const t = 1 - swingT / .4, x = t < .3 ? t / .3 * .45 : .45 - (t - .3) / .7 * 1.15; m.position.addScaledVector(side, x).addScaledVector(look, .12); m.position.y += .12; } } // a slap with the button: back a bit, then across
    tmp.copy(player.head).addScaledVector(side, k * .17); tmp.y -= .26; bend(arms[i], tmp, m.position, side.clone().multiplyScalar(k), flat.clone().negate());
    if (h.tap > .05) { sfx.tap(h.tap); buzz(i, .2 + h.tap * .5, 30); }
  });
  if (slapper) { // gone once the fish is sold or given away
    if (!slapper.loan && !save.bag.some(f => f.name === slapper.name)) slapAway(); else { slapper.update(dt, hands[1].position, hands[1].quaternion, hands[1].visible && playing, player.head); slapT -= dt; if (player.flight) slapper.v.set(0, 0, 0); } }
  body.position.copy(player.head); body.rotation.y = Math.atan2(-flat.x, -flat.z);

  song = null; boss(dt, now, look, trig); if (!host.fight && cooked.size) { forget('big'); forget('small'); } if (!song) lakeSong(now); music(song?.[0], song?.[1], !!song, song?.[2]); if (!trig) letGo = false; if (letGo) trig = was.trig = false; // still holding the trigger from the fight: that is not a cast

  // rod and line
  rod.visible = rodOut && hands[1].visible; rod.position.copy(hands[1].position); aimQ.copy(hands[1].quaternion).multiply(tilt); rod.quaternion.copy(aimQ);
  if (!xr()) { charge = trig && fishing.state === 'idle' ? Math.min(1, charge + dt) : charge; rod.rotateX(fishing.state === 'idle' ? charge * 1.2 : 0); }
  tip.set(0, 0, -ROD).applyQuaternion(rod.quaternion).add(rod.position);
  tmp.subVectors(tip, prevTip).divideScalar(dt); prevTip.copy(tip); if (tmp.length() < 60) tipV.lerp(tmp, .35); swing.push([now, tipV.clone()]); while (now - swing[0][0] > 200 && swing.length > 4) swing.shift();
  if (rodOut && playing) {
    const S = fishing.state;
    if (S === 'bite' && ((trig && !was.trig) || (xr() && tipV.y - player.vel.y > 2.2))) fishing.strike();
    else if (S === 'idle' && !trig && was.trig) {
      const max = RODS[save.rod].cast;
      if (xr()) { tmp.copy(swing.reduce((a, b) => b[1].lengthSq() > a[1].lengthSq() ? b : a)[1]).multiplyScalar(1.3).clampLength(0, max); if (tmp.length() < 2.5) say('Swing the rod, then let go of the trigger'); else fishing.cast(tip, tmp); }
      else { tmp.copy(look); tmp.y += .35; fishing.cast(tip, tmp.normalize().multiplyScalar(4 + charge * (max - 4))); } charge = 0;
    }
    perks.bait = save.bait; perks.luck = save.luck; const reel = trig && fishing.state !== 'flying' && fishing.state !== 'bite';
    if (reel && fishing.state !== 'idle' && (tick += dt) > .07) { tick = 0; sfx.reel(); buzz(1, .12 + fishing.tension * .6, 15); }
    const pull = fishing.update(dt, tip, reel, player.holding, RODS[save.rod], player.swimming); player.pull = pull; fishing.pulling = !!pull;
    if (fishing.phase === 'surge' && fishing.state === 'hooked') buzz(player.hands[0].held ? 0 : 1, .6, 20);
  } else player.pull = null;
  was.trig = trig;

  const on = fishing.state !== 'idle', end = on ? fishing.bob : tmp.copy(tip).setY(tip.y - .35);
  bob.visible = line.visible = rod.visible; bob.position.copy(end); const fl = fishing.state;
  if (fl === 'floating') bob.position.y += Math.sin(now * .003) * .02; if (fl === 'bite') bob.position.y -= .1 + Math.sin(now * .03) * .06; if (fl === 'hooked') bob.position.y -= .06;
  const la = line.geometry.attributes.position, sag = fl === 'hooked' ? .1 : Math.min(1.2, tip.distanceTo(end) * .08); for (let i = 0; i < 16; i++) { const t = i / 15; tmp2.lerpVectors(tip, bob.position, t); la.setXYZ(i, tmp2.x, tmp2.y - Math.sin(t * Math.PI) * sag, tmp2.z); } la.needsUpdate = true;
  shade.visible = fl === 'hooked'; if (shade.visible) { const k = fishing.fish.len; shade.scale.set(k * .35, 1, k * .8); shade.position.copy(fishing.bob); shade.position.y += .015; shade.rotation.y = Math.atan2(tip.x - fishing.bob.x, tip.z - fishing.bob.z) + Math.sin(now * .01) * .4; }

  // swimmers, bare hands
  const bed = ground(lair.x, lair.z), cyc = now / 1000 % 8; phantom.position.set(lair.x, bed + .06, lair.z); phantom.rotation.y = lair.x; phantom.visible = !(fl === 'hooked' && fishing.fish.sly);
  bubbles.forEach((m, i) => { const t = (cyc - i * .3) / 1.6; m.visible = phantom.visible && t > 0 && t < 1; if (m.visible) m.position.set(lair.x + Math.sin(i * 3 + t * 6) * .12, bed * (1 - t) + .03, lair.z + Math.cos(i * 2) * .12); });
  for (const s of swimmers) {
    if (s.gone > 0) { if ((s.gone -= dt) <= 0) { s.gone = 0; spawnSwimmer(s); } continue; }
    if (!(s.mesh.visible = s.home.distanceTo(player.head) < 40)) continue;
    const close = player.swimming && player.head.distanceTo(s.mesh.position) < 4 && player.vel.length() > .6; s.scare = Math.max(0, close ? 1.5 : s.scare - dt);
    s.a += s.sp * dt * (s.scare ? 5 : 1); const r = s.r + s.scare * 1.5; tmp.set(s.home.x + Math.cos(s.a) * r, s.home.y - .16 - .05 * Math.sin(s.a * 3) - s.scare * .3, s.home.z + Math.sin(s.a) * r);
    s.mesh.position.copy(tmp); s.mesh.rotation.y = -s.a + (s.sp > 0 ? 0 : Math.PI) + Math.sin(now * .012) * .15;
  }
  if (xr()) grips.forEach((g, i) => { if (g && !was.grip[i]) pressing[i] = now; if (g && now - pressing[i] < 250 && !player.hands[i].held && player.hands[i].last && grabFish(player.hands[i].last, i, .32)) pressing[i] = 0; was.grip[i] = g; });
  if (trophy) { if ((trophyT -= dt) <= 0) { trophy.removeFromParent(); trophy = null; } else { trophy.position.copy(hands[trophyHand].position).addScaledVector(look, .35); trophy.position.y += .1; trophy.rotation.set(Math.sin(now * .02) * .1, now * .0015, 0); } }

  // frogs and shop buttons
  frogs.forEach((f, i) => {
    const near = xr() && player.hands.some(h => h.last && h.last.distanceTo(tmp.copy(f.m.position).setY(f.y + .11)) < .2); if (near && !f.near) ribbit(f); f.near = near;
    f.t = Math.max(0, f.t - dt); const q = f.t ? Math.sin(f.t / .6 * Math.PI) : 0, b = Math.sin(now * .003 + i) * .02; f.m.position.y = f.y + q * .14; f.m.scale.set(1 - q * .1 + b, 1 + q * .25 + b, 1 - q * .1 + b);
  });
  bait(dt, player.head, look, raw2, flat); life(now, dt, look, side); dugAt = null; together(dt, look); runComputer(dt, now); comfort(dt, spin);
  { const k = world.keeper; k.rotation.z = Math.sin(now * .002) * .04; if (keeperOw > 0) { keeperOw -= dt; k.rotation.y = keeperOw > 0 ? k.rotation.y + dt * 16 * keeperOw : Math.PI; }
    else if (slapper && slapT <= 0 && playing && [.6, 1.15].some(y => slapper.hits(tmp.copy(k.position).setY(k.position.y + y)))) { slapT = 1; keeperOw = 1.2; sfx.slap(); buzz(1, 1, 150); say(['HEY! No refunds!', 'I BUY fish. I do not wear them!', 'That one is worth less now!'][Math.random() * 3 | 0], 2.5); } }
  shoved -= dt; sorry -= dt; splash.update(dt); myHat?.update(dt); lastFall = Math.max(-player.vel.y, lastFall - dt * 12);
  if (player.swimming !== wet) {
    wet = player.swimming; const w = wet ? waterAt(player.head) : null; if (w !== null && (shoved > 0 || lastFall > 2.5)) splashAt(player.head.clone().setY(w), shoved > 0 || lastFall > 8 ? 1 : .5); else sfx.splash();
    if (w !== null && lastFall > 8.5 && player.head.distanceTo(TOWER) < 12) { const m = Math.round(lastFall * lastFall / 19.6 * 10) / 10, best = m > (save.dive || 0) + .05; if (best) { save.dive = m; store(); } say(`${best ? 'NEW BEST DIVE! ' : 'Dive: '}${m} meters`, 3); }
    // a few coins to say sorry, at most once a minute so nobody gets rich from it
    if (wet && shoved > 0) { if (slapped && battle) net.act('dunked'); if (sorry <= 0) { sorry = 60; save.coins += SORRY; store(); say(`${shover} ${slapped ? 'slapped' : 'shoved'} you in! Have ${SORRY} fish bits`, 4); sfx.win(); } else say(`${shover} ${slapped ? 'slapped' : 'shoved'} you in!`, 3); shoved = 0; }
  }

  // messages
  // turn your left palm towards your face to see your bag
  tmp.set(0, -1, 0).applyQuaternion(hands[0].quaternion); tmp2.subVectors(player.head, hands[0].position).normalize(); info.visible = xr() && hands[0].visible && player.head.distanceTo(pcScreen.position) > 1.8 && tmp.dot(tmp2) > (info.visible ? .1 : .25);
  if (info.visible) { info.position.copy(hands[0].position).addScaledVector(tmp, .07); info.position.y += .12; info.lookAt(player.head); }
  msgT -= dt; const ten = fl === 'hooked' ? Math.round(fishing.tension * 30) : -1, text = msgT > 0 ? msg : '', key = text + ten;
  if (key !== lastToast) { lastToast = key; toast.draw((x, w) => { if (text) { const L = twoLines(text), n = Math.max(...L.map(l => l.length)), k = Math.max(2, Math.min(L.length > 1 ? 4 : 7, 980 / (n * 6) | 0)), W = n * 6 * k + 40; x.fillStyle = '#26231d'; x.fillRect(w / 2 - W / 2, 30, W, (9 * L.length - 2) * k + 36); L.forEach((l, i) => blocky(x, l, w / 2, 48 + i * 9 * k, k, '#e6e0d0')); } if (ten >= 0) { x.fillStyle = '#26231d'; x.fillRect(212, 145, 600, 56); x.fillStyle = ten > 20 ? '#b8382a' : ten > 11 ? '#c09a30' : '#5c8c3c'; x.fillRect(220, 153, Math.max(16, 584 * ten / 30), 40); blocky(x, 'LINE', w / 2, 163, 3, '#e6e0d0'); } }); }
  toast.visible = playing && (!!text || ten >= 0); tmp.copy(player.head).addScaledVector(look, 1.3); tmp.y -= .32; toast.position.lerp(tmp, toast.position.distanceTo(tmp) > 2 ? 1 : .15); toast.lookAt(player.head); toast.scale.setScalar(xr() ? 1.35 : 1);
  if (pcUse) { toast.position.copy(player.head).addScaledVector(look, 1.3); toast.position.y += camera.aspect < 1 ? .66 : .8; for (const m of [...hands, ...arms, rod, bob, line]) m.visible = false; }
  renderer.render(scene, camera);
}
scene.add(info); drawInfo(); setNight(save.night); renderer.setAnimationLoop(frame); $('play').disabled = false;
window.game = { things, takeClue, digger, dig, dirtAt, catchFly, flies, atBack, changeBait, digPoint, shovel, get digHand() { return digHand; }, get dugAt() { return dugAt; }, bottles, SPOTS, set rainy(k) { rainTest = k; }, rain, chest, covered, openBottle, lakeSkip: s => lakeAt -= s * 1000, cooked, nuke, inBunker, tune, get gloom() { return gloom; }, bigStatus, host, arena, show, clock, boss: bossAct, bossJoin, get gun() { return gun; }, bossStatus, hgt: ground, splash, splashAt, get myHat() { return myHat; }, net, friends, pc, pcScreen, pcTouch, pcTap, get pcUse() { return pcUse; }, pcLook, edge, doll: () => doll, arms, hands, setPitch: p => pitch = p, info, lair, btnY: SHOP.y + .58, buttons, modes, world, folk, bananas, setNight, ringBell, tipV, get dbg() { return { trig: was.trig, rodOut, playing, msg, grip: was.grip.join() }; }, player, fishing, save, slapOut, get slapper() { return slapper; }, swimmers, frogs, scene, camera, renderer, say, land, sell, upgrade };
