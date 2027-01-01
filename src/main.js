import * as THREE from 'three';
import { Mover, ground, query, hit, focus } from './physics.js';
import { Fishing, FISH, RODS, pick, lair, moveLair } from './fishing.js';
import { buildWorld, makeFrog, makeFish, tail, FROGS, SHOP, BRANCH, FUR, CREAM } from './world.js';
import { S, SUN, HAZE, merge, paint, at, tube } from './surfaces.js';
import { sfx, wake } from './sound.js';
const V = THREE.Vector3, $ = id => document.getElementById(id);

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1);
renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(HAZE, 18, 125);
const camera = new THREE.PerspectiveCamera(75, 1, .05, 200), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
scene.add(new THREE.HemisphereLight(0xd6bcd6, 0x8a6f58, 2.3));
const sun = new THREE.DirectionalLight(0xffb27a, 4.2); sun.position.copy(SUN).multiplyScalar(70); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, far: 140 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.001; sun.shadow.normalBias = .06; sun.shadow.radius = 3; scene.add(sun);
const world = buildWorld(scene); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
const fit = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 88 : 75; camera.updateProjectionMatrix(); };
addEventListener('resize', fit); fit();

// ---------- saved progress ----------
const save = { coins: 0, rod: 0, bag: [], seen: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem('monkey-lake') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('monkey-lake', JSON.stringify(save)); } catch {} drawInfo(); };

// ---------- text panels ----------
function panel(w, h, size) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }));
  m.draw = f => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; f(x, w, h); t.needsUpdate = true; }; return m;
}
const card = (x, a, b, w, h, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, 22); x.fill(); };
const write = (x, s, a, b, px, c = '#fff', max) => { x.font = `700 ${px}px system-ui, sans-serif`; x.fillStyle = c; x.fillText(s, a, b, max); };

const toast = panel(1024, 256, .8); toast.material.depthTest = false; toast.renderOrder = 9; scene.add(toast);
let msg = '', msgT = 0, lastToast = '';
function say(s, t = 3) { msg = s; msgT = t; }
const info = panel(512, 400, .2);
function drawInfo() {
  const v = save.bag.reduce((a, f) => a + f.value, 0), found = Object.keys(save.seen).length;
  info.draw((x, w, h) => { card(x, 0, 0, w, h, '#14505ce8'); write(x, `${save.coins} coins`, w / 2, 62, 58, '#ffd65a'); write(x, `Bag: ${save.bag.length} fish, worth ${v}`, w / 2, 145, 36, '#fff', 480); write(x, RODS[save.rod].name, w / 2, 210, 36); write(x, `${found} of ${FISH.length} kinds found`, w / 2, 275, 36); write(x, 'Press A to put the rod away', w / 2, 345, 28, '#a9e3e0', 480); });
  $('stats').textContent = `${save.coins} coins · ${save.bag.length} fish in bag (${v}) · ${RODS[save.rod].name} · ${found}/${FISH.length} kinds`;
  const n = RODS[save.rod + 1]; sellB.draw((x, w, h) => { card(x, 0, 0, w, h, '#a4513c'); write(x, 'Sell fish', w / 2, 75, 62); write(x, save.bag.length ? `+${v} coins` : 'bag is empty', w / 2, 165, 42, '#ffe3bd'); });
  upB.draw((x, w, h) => { card(x, 0, 0, w, h, '#476f6a'); write(x, n ? n.name : 'Best rod!', w / 2, 75, 52); write(x, n ? `${n.cost} coins` : 'you own it', w / 2, 165, 42, '#ffe3bd'); });
}
const sellB = panel(400, 230, .75), upB = panel(400, 230, .75);
[sellB, upB].forEach((b, i) => { b.position.set(SHOP.x + (i ? -.5 : .5), SHOP.y + .58, SHOP.z - .33); b.rotation.y = Math.PI; scene.add(b); });
const sign = panel(1024, 700, 2.1); sign.position.set(world.board.x, world.board.y + 1.5, world.board.z); sign.rotation.y = .5; scene.add(sign);
sign.draw((x, w, h) => { card(x, 0, 0, w, h, '#6b5440'); card(x, 20, 20, w - 40, h - 40, '#d9c8a0'); const k = '#5b2f1c';
  write(x, 'How to play', w / 2, 95, 80, '#8a3f2c'); ['Push off the ground with your hands to run', 'Squeeze grip to hold trees, rocks and the dock', 'Hold trigger, swing, let go: cast', 'Bite? Yank the rod up!', 'Hold trigger to reel. Ease off when it fights', 'Big fish drag you in. HOLD ON with your left hand!', 'A button: rod in or out. Left palm up: your bag'].forEach((s, i) => write(x, s, w / 2, 195 + i * 70, 39, k, 940)); });

const title = panel(1400, 560, 4.2); { const s = world.sign; title.position.set(s.x + Math.sin(s.turn) * .2, s.y, s.z + Math.cos(s.turn) * .2); title.rotation.y = s.turn; scene.add(title); }
title.draw((x, w) => { x.font = '900 205px Georgia, serif'; x.lineJoin = 'round'; [['FLOUNDERING', 165], ['APE', 400]].forEach(([s, y]) => { x.lineWidth = 26; x.strokeStyle = '#4a2817'; x.strokeText(s, w / 2, y, 1330); x.fillStyle = '#dfc894'; x.fillText(s, w / 2, y, 1330); }); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.globalAlpha = .25 + Math.random() * .5; x.fillRect(Math.random() * 1400, Math.random() * 560, 8 + Math.random() * 60, 1 + Math.random() * 2.5); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; });

// ---------- your monkey ----------
const hands = [0, 1].map(i => {
  const k = i ? -1 : 1, l = [paint('fur', S(3), FUR, at(0, .006, .015, .052, .034, .068), { shell: .008 }), paint('skin', S(3), CREAM, at(0, -.012, -.004, .046, .027, .056))];
  for (let f = 0; f < 4; f++) { const x = (f - 1.5) * .024, L = [.082, .1, .096, .078][f], b = new V(x * 1.35, -.018, -.03 - L); l.push(paint('skin', tube([new V(x, 0, -.035), new V(x * 1.2, .004, -.035 - L * .5), b], [.0145, .0135, .011], 8, 3), CREAM), paint('skin', S(1), CREAM, at(b.x, b.y, b.z, .011)), paint('wet', S(1), 0x6d5444, at(b.x, b.y + .006, b.z - .002, .007, .004, .009))); }
  l.push(paint('skin', tube([new V(k * .035, -.005, .01), new V(k * .07, -.004, -.02), new V(k * .078, -.01, -.055)], [.018, .016, .012], 8, 3), CREAM), paint('skin', S(1), CREAM, at(k * .078, -.01, -.055, .012)));
  const m = merge(l); scene.add(m); return m;
});
const arms = [0, 1].map(() => { const m = merge([paint('fur', tube([0, .25, .5, .75, 1].map(y => new V(0, y, 0)), [.062, .06, .05, .047, .036], 14, 3), FUR, null, { shell: .011 })]); scene.add(m); return m; });
const body = merge([paint('fur', S(3), FUR, at(0, -.48, .1, .17, .24, .14)), paint('fur', S(3), CREAM, at(0, -.49, .03, .12, .18, .1)), tail(new V(0, -.62, .2), -1)]); scene.add(body);

// ---------- rod, line, fish ----------
const ROD = 1.5, rod = new THREE.Group(); scene.add(rod); let rodMesh;
function buildRod() { rodMesh?.removeFromParent(); const c = [0x8f7152, 0xb5a064, 0x5d4a44][save.rod]; rodMesh = merge([paint('wood', tube([new V(0, 0, .15), new V(.006, .008, -ROD * .4), new V(0, 0, -ROD)], [.016, .011, .004], 8, 6), c), paint('wood', tube([new V(0, 0, .18), new V(0, 0, -.1)], [.022, .021], 10, 2), 0x5a4436), paint('pebble', new THREE.CylinderGeometry(.04, .04, .035, 18), 0x6f7c78, at(0, -.05, -.14, 1, 1, 1, 0, 0, 1.57)), ...[-.35, -.7, -1.05].map(z => paint('pebble', new THREE.TorusGeometry(.012, .003, 5, 10), 0x8a8a84, at(0, .018, z)))]); rod.add(rodMesh); }
buildRod();
const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)), new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false; scene.add(line);
const bob = merge([paint('wet', S(2), 0xb5452f, at(0, 0, 0, .065)), paint('wet', S(2), 0xe0d6c2, at(0, -.022, 0, .056)), paint('wood', tube([new V(0, .05, 0), new V(0, .11, 0)], [.006, .005], 6, 1), 0x8a6a48)]); scene.add(bob);
let trophy = null, trophyT = 0, trophyHand = 1;
const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x08303f, transparent: true, opacity: .55, depthWrite: false })); scene.add(shade);

function land(f, hand) {
  save.bag.push({ name: f.name, kg: f.kg, value: f.value }); const fresh = !save.seen[f.name]; save.seen[f.name] = Math.max(save.seen[f.name] || 0, f.kg); if (f.sly) moveLair();
  trophy?.removeFromParent(); trophy = makeFish(f); trophyT = 4; trophyHand = hand; scene.add(trophy);
  say(`${fresh ? 'New fish! ' : ''}${f.name}, ${f.kg.toFixed(1)} kg, worth ${f.value}`, 4.5); sfx.win(); buzz(hand, 1, 200); store();
}
const fishing = new Fishing((e, f) => {
  if (e === 'cast') sfx.cast(); if (e === 'plop') { sfx.plop(); say('Wait for a bite...', 2); } if (e === 'miss') say('Aim for the water!');
  if (e === 'bite') { sfx.bite(); buzz(1, 1, 300); say(xr() ? 'Bite! Yank the rod up!' : touch ? 'Bite! Tap the rod button!' : 'Bite! Click!', 1.8); } if (e === 'gone') say('It got away. Wait for another');
  if (e === 'hooked') { sfx.splash(); say(f.sly ? 'THE PHANTOM FLOUNDER! Hold on tight!' : f.pull ? `Something huge! Hold on to something!` : 'Hooked! Reel it in!'); }
  if (e === 'fight') { say("It's fighting! Stop reeling!", 1.6); buzz(1, .7, 200); } if (e === 'calm') say('Reel!', 1.5);
  if (e === 'warn') { sfx.warn(); buzz(0, 1, 500); buzz(1, 1, 500); say(xr() ? 'GRAB SOMETHING with your left hand!' : touch ? 'Press HOLD ON near a tree, rock or the dock!' : 'HOLD E next to a tree, rock or the dock!', 1.7); }
  if (e === 'surge') { sfx.splash(); say(player.holding ? "It's pulling! Keep holding on!" : 'It has got you!', 2.1); }
  if (e === 'snap') { sfx.snap(); buzz(1, 1, 200); say('Snap! The line broke. Ease off when it fights'); } if (e === 'yanked') { sfx.splash(); say('Yanked into the lake! Hold on next time', 4); }
  if (e === 'far') say('Too far away. The line came loose'); if (e === 'in') say('Reeled in. Cast again!', 2); if (e === 'caught') land(f, 1);
});

// fish you can see, and grab with your bare hands
const swimmers = Array.from({ length: 16 }, (_, i) => {
  const pond = i >= 13, home = i < 6 ? new V(BRANCH.x + (i % 3) * .5, 0, (i % 2) * .6 - .3) : pond ? new V((i - 14) * 2.5, 8.85, -33.5) : new V(Math.cos(i * 1.9) * 10.5, 0, Math.sin(i * 1.9) * 10.5);
  const s = { home, zone: pond ? 'pond' : 'shallow', r: i < 6 ? .7 + (i % 3) * .35 : 1.6, a: i * 2, sp: (.5 + (i % 4) * .15) * (i % 2 ? 1 : -1), gone: 0, scare: 0 };
  spawnSwimmer(s); return s;
});
function spawnSwimmer(s) { let f; do f = pick(s.zone); while (f.pull); s.fish = f; s.mesh?.removeFromParent(); s.mesh = makeFish(f); scene.add(s.mesh); }
function grabFish(p, i, reach) {
  for (const s of swimmers) if (!s.gone && s.mesh.position.distanceTo(p) < reach) { s.gone = 15; s.mesh.visible = false; sfx.splash(); land(s.fish, i); return true; }
}

// the hidden flounder, and the bubbles that give it away
const phantom = makeFish(FISH.find(f => f.sly)); scene.add(phantom);
const bubbles = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); scene.add(m); return m; });

const frogs = FROGS.map((p, i) => { const m = makeFrog(); m.position.copy(p).y -= .035; m.rotation.y = Math.PI + (i ? -.25 : .25); scene.add(m); return { m, y: m.position.y, t: 0, near: false, k: i ? 1.25 : 1 }; });
function ribbit(f) { if (f.t > 0) return; f.t = .6; sfx.ribbit(f.k); say('Ribbit!', 1); }
function sell() { if (!save.bag.length) return say('Your bag is empty. Go catch something!'); const v = save.bag.reduce((a, f) => a + f.value, 0); save.coins += v; save.bag = []; sfx.coin(); say(`Sold! +${v} coins`); store(); }
function upgrade() { const n = RODS[save.rod + 1]; if (!n) return say('You already have the best rod'); if (save.coins < n.cost) return say(`You need ${n.cost - save.coins} more coins`); save.coins -= n.cost; save.rod++; buildRod(); sfx.win(); say(`${n.name}! Casts further, reels harder`); store(); }

// ---------- input ----------
const player = new Mover(); player.pos.set(0, .6, 22.5);
const xr = () => renderer.xr.isPresenting;
const keys = {}; let pitch = -.08, mouse = false, charge = 0, deskTouch = false;
const pads = [null, null]; const buzz = (i, v, ms) => { try { pads[i]?.hapticActuators?.[0]?.pulse(v, ms); } catch {} };
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); if (e.code === 'KeyF') interact(); if (e.code === 'KeyU' && shopNear()) upgrade(); });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse = false; });
const touch = matchMedia('(pointer: coarse)').matches, stick = { x: 0, z: 0 }; document.body.classList.toggle('touch', touch);
const cv = renderer.domElement;
if (touch) {
  // left half of the screen: a joystick where your thumb lands. Right half: drag to look.
  let mv = null, lk = null; const ring = $('ring'), knob = $('knob');
  for (const e of ['touchstart', 'touchmove']) cv.addEventListener(e, x => x.preventDefault(), { passive: false });
  cv.addEventListener('pointerdown', e => { if (!playing) return; cv.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * .45 && !mv) { mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; ring.hidden = false; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; } else if (!lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', e => {
    if (mv?.id === e.pointerId) { const x = e.clientX - mv.x, y = e.clientY - mv.y, k = Math.min(1, 50 / (Math.hypot(x, y) || 1)); stick.x = x * k / 50; stick.z = y * k / 50; knob.style.transform = `translate(${x * k}px,${y * k}px)`; }
    if (lk?.id === e.pointerId) { player.yaw -= (e.clientX - lk.x) * .006; pitch = Math.max(-1.5, Math.min(1.5, pitch - (e.clientY - lk.y) * .006)); lk.x = e.clientX; lk.y = e.clientY; } });
  const up = e => { if (mv?.id === e.pointerId) { mv = null; stick.x = stick.z = 0; knob.style.transform = ''; ring.hidden = true; } if (lk?.id === e.pointerId) lk = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const press = (id, down, lift = () => {}) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); down(); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { b.classList.remove('on'); lift(); }); b.addEventListener('contextmenu', e => e.preventDefault()); };
  press('bRod', () => mouse = true, () => mouse = false); press('bJump', () => keys.Space = true, () => keys.Space = false);
  press('bHold', () => keys.KeyE = true, () => keys.KeyE = false); press('bGrab', interact); press('bBuy', upgrade);
} let playing = false;
cv.addEventListener('mousedown', () => { if (!playing || touch) return; if (document.pointerLockElement !== cv) { try { cv.requestPointerLock()?.catch?.(() => {}); } catch {} } mouse = true; });
addEventListener('mouseup', () => mouse = false);
addEventListener('mousemove', e => { if (xr() || touch || !playing || (document.pointerLockElement !== cv && !mouse)) return; player.yaw -= e.movementX * .0025; pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * .0025)); });
const shopNear = () => player.head.distanceTo(sellB.position) < 2.6;
function interact() {
  if (!playing) return; const f = frogs.find(f => f.m.position.distanceTo(player.head) < 1.8);
  if (f) { const look = camera.getWorldDirection(new V()); frogs.slice().sort((a, b) => b.m.position.clone().sub(player.head).normalize().dot(look) - a.m.position.clone().sub(player.head).normalize().dot(look)).slice(0, 1).forEach(ribbit); }
  else if (shopNear()) sell(); else if (!grabFish(player.head, 1, 1.7)) say('Nothing to grab here', 1.5);
}
$('play').onclick = () => { playing = true; wake(); $('menu').hidden = true; $('hud').hidden = false; $('pad').hidden = !touch; if (!touch) try { cv.requestPointerLock()?.catch?.(() => {}); } catch {} };
$('vr').onclick = async () => {
  wake(); try { slow = 0; const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); await renderer.xr.setSession(s); playing = true; $('menu').hidden = true; try { s.updateTargetFrameRate?.(72)?.catch?.(() => {}); } catch {}
    s.addEventListener('end', () => { playing = false; $('menu').hidden = false; $('hud').hidden = $('pad').hidden = true; player.hands.forEach(h => { h.last = null; h.held = false; }); setTimeout(fit, 50); });
  } catch (e) { $('note').textContent = 'VR could not start: ' + e.message; }
};
(async () => { let ok = false; try { ok = await navigator.xr?.isSessionSupported('immersive-vr'); } catch {} $('vr').disabled = !ok; $('note').textContent = ok ? 'Headset ready. Press Enter VR.' : isSecureContext ? 'No VR headset found here. You can still play on this screen.' : 'VR needs a web address that starts with https.'; })();

// ---------- the loop ----------
const headL = new V(0, 1.2, 0), handL = [new V(), new V()], handQ = [new THREE.Quaternion(), new THREE.Quaternion()], aimQ = new THREE.Quaternion(), headQ = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), UP = new V(0, 1, 0);
const tip = new V(), prevTip = new V(), tipV = new V(), tmp = new V(), tmp2 = new V(), tilt = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), .45);
const was = { trig: false, a: false, turn: false, grip: [false, false] }; let slow = 0, ratio = renderer.getPixelRatio(); const swing = []; let rodOut = true, wet = false, tick = 0, prevT = 0, pressing = [false, false];
function frame(now, xf) {
  const raw = now - prevT, dt = Math.min(.033, Math.max(.001, raw / 1000)); prevT = now;
  // if frames come late for a few seconds, draw less
  if (playing && raw < 250) { slow = Math.max(0, slow + (raw > (xr() ? 16 : 24) ? 1 : -.5)); if (slow > 150) { slow = 0; if (!xr() && ratio > 1) renderer.setPixelRatio(ratio = Math.max(1, ratio - .5)); else world.simpler(); } } world.animate(dt);
  let trig = false, grips = [false, false], local = [null, null], turn = 0, A = false;
  if (xf && xr()) {
    const ref = renderer.xr.getReferenceSpace(), vp = xf.getViewerPose(ref);
    if (vp) { headL.copy(vp.transform.position); headQ.copy(vp.transform.orientation); }
    for (const src of xf.session.inputSources) {
      const i = src.handedness === 'right' ? 1 : src.handedness === 'left' ? 0 : -1; if (i < 0 || !src.gamepad) continue;
      pads[i] = src.gamepad; const gp = src.gripSpace && xf.getPose(src.gripSpace, ref), ap = xf.getPose(src.targetRaySpace, ref), b = src.gamepad.buttons;
      if (gp && ap) { handL[i].copy(gp.transform.position); handQ[i].copy(ap.transform.orientation); local[i] = handL[i]; }
      grips[i] = b[1]?.value > .5;
      if (i) { trig = b[0]?.value > .5; A = !!b[4]?.pressed; turn = src.gamepad.axes[2] || 0; }
    }
    if (Math.abs(turn) > .7 && !was.turn && player.headLocal) player.turn(-Math.sign(turn) * Math.PI / 6);
    was.turn = Math.abs(turn) > .4;
    if (A && !was.a) { rodOut = !rodOut; if (!rodOut) fishing.reset(); } was.a = A;
    if (rodOut) grips[1] = false;    // that hand is busy with the rod
    player.deskHold = false; focus(player.head); player.update(dt, headL, local, grips);
  } else if (!xr()) {
    headL.set(0, 1.2, 0); trig = mouse && playing; rodOut = true;
    tmp.set((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), 0, (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)).normalize().add(tmp2.set(stick.x, 0, stick.z)).applyAxisAngle(UP, player.yaw);
    if (playing) {
      let near = false; for (const o of [.1, -.35]) { tmp2.copy(player.head); tmp2.y += o; if (query(tmp2, true) < 1 && hit.s.grab) near = true; }
      player.deskHold = !!keys.KeyE && near && !keys.Space;
      if (!fishing.pulling) { const k = 1 - Math.exp(-(player.grounded ? 12 : 4) * dt), sp = player.swimming ? 2.6 : 4.6; if (tmp.lengthSq() || player.grounded) { player.vel.x += (tmp.x * sp - player.vel.x) * k; player.vel.z += (tmp.z * sp - player.vel.z) * k; } }
      if (keys.Space && (player.grounded || deskTouch || player.swimming) && player.vel.y < 1) { player.vel.y = 5.6; sfx.tap(.5); }
      if (touch) { $('bBuy').hidden = !shopNear(); const l = { idle: 'Cast', flying: '...', bite: 'HOOK!' }[fishing.state] || 'Reel', g = shopNear() ? 'Sell' : 'Grab'; if ($('bRod').textContent !== l) $('bRod').textContent = l; if ($('bGrab').textContent !== g) $('bGrab').textContent = g; }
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
    else { const s = Math.sin(now * .012) * Math.min(1, Math.hypot(player.vel.x, player.vel.z) / 4) * .12 * k; m.position.copy(player.head).addScaledVector(look, .5 + s).addScaledVector(side, k * .3 * Math.min(1, camera.aspect * 1.3)); m.position.y -= .28; m.quaternion.copy(yawQ).multiply(headQ); if (player.deskHold && !i) m.position.addScaledVector(look, .15); }
    tmp.copy(player.head).addScaledVector(side, k * .17); tmp.y -= .26; const d = m.position.clone().sub(tmp), L = d.length(); arms[i].position.copy(tmp); arms[i].scale.set(1, L, 1); arms[i].quaternion.setFromUnitVectors(UP, d.divideScalar(L || 1));
    if (h.tap > .05) { sfx.tap(h.tap); buzz(i, .2 + h.tap * .5, 30); }
  });
  body.position.copy(player.head); body.rotation.y = Math.atan2(-flat.x, -flat.z);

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
    const reel = trig && fishing.state !== 'flying' && fishing.state !== 'bite';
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
  if (xr()) [[sellB, sell], [upB, upgrade]].forEach(([b, fn]) => { const n = player.hands.some(h => h.last && Math.abs(h.last.x - b.position.x) < .36 && Math.abs(h.last.y - b.position.y) < .22 && Math.abs(h.last.z - b.position.z) < .17); if (n && !b.near) fn(); b.near = n; });
  world.keeper.rotation.z = Math.sin(now * .002) * .04;
  if (player.swimming !== wet) { wet = player.swimming; sfx.splash(); }

  // messages
  // turn your left palm towards your face to see your bag
  tmp.set(0, -1, 0).applyQuaternion(hands[0].quaternion); tmp2.subVectors(player.head, hands[0].position).normalize(); info.visible = xr() && hands[0].visible && tmp.dot(tmp2) > (info.visible ? .1 : .25);
  if (info.visible) { info.position.copy(hands[0].position).addScaledVector(tmp, .07); info.position.y += .12; info.lookAt(player.head); }
  msgT -= dt; const ten = fl === 'hooked' ? Math.round(fishing.tension * 30) : -1, text = msgT > 0 ? msg : '', key = text + ten;
  if (key !== lastToast) { lastToast = key; toast.draw((x, w) => { if (text) { card(x, 20, 10, w - 40, 110, '#14505ce8'); write(x, text, w / 2, 66, 48, '#fff', 940); } if (ten >= 0) { card(x, 212, 145, 600, 56, '#14505ce8'); card(x, 220, 153, Math.max(30, 584 * ten / 30), 40, ten > 20 ? '#ff4b3a' : ten > 11 ? '#ffc23d' : '#62d26f'); write(x, 'line', w / 2, 174, 30); } }); }
  toast.visible = playing && (!!text || ten >= 0); tmp.copy(player.head).addScaledVector(look, 1.3); tmp.y -= .32; toast.position.lerp(tmp, toast.position.distanceTo(tmp) > 2 ? 1 : .15); toast.lookAt(player.head); toast.scale.setScalar(xr() ? 1.35 : 1);
  renderer.render(scene, camera);
}
scene.add(info); drawInfo(); renderer.setAnimationLoop(frame);
window.game = { info, lair, btnY: sellB.position.y, tipV, get dbg() { return { trig: was.trig, rodOut, playing, msg, grip: was.grip.join() }; }, player, fishing, save, swimmers, frogs, scene, camera, renderer, say, land, sell, upgrade };
