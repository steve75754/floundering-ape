// The room server. Each private room is one Room. The Desk keeps bans, given badges and recent reports for the owner.
// Nothing personal is kept: a player is a random number made by their browser, and only a scrambled copy of it is stored.
import { DurableObject } from 'cloudflare:workers';
import { FULL, WHYS, HATS, FISH, RINGS, GIVEN, goodName, goodFur, goodCode, easyCode, goodHold, mayWear, onDock, BossHost } from '../src/shared.js';
import { goodPose, possible, touching, fresh, DAY } from './checks.js';

const KICKS = 3;                       // this many different players must report someone
const WAIT = 10, LONG = { race: 300, tag: 120, derby: 180, slap: 120, king: 90, beast: 180 }; const TWO = ['tag', 'slap', 'king', 'beast'], HEAD = 8e3, CHANGE = 3e3; // seconds
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const goodTag = t => typeof t === 'string' && /^[0-9a-f]{16}$/.test(t);

// capital letters, and spaces in place of dashes, are easy to type by mistake in a headset
const tidy = k => typeof k === 'string' ? k.trim().toLowerCase().replace(/[\s\u2010-\u2015_-]+/g, '-') : '';
// is this the owner's secret key? A wrong guess costs a second
const isOwner = async (key, env) => { const k = tidy(env.OWNER_KEY); key = tidy(key); const yes = k.length >= 12 && await hash('k' + key) === await hash('k' + k); if (!yes) await new Promise(r => setTimeout(r, 1000)); return yes; };

export default {
  async fetch(req, env) {
    const url = new URL(req.url), [, what, code] = url.pathname.split('/');
    // the game asks this before it lets somebody play without a headset
    if (what === 'owner' && req.method === 'POST') { const o = req.headers.get('Origin'); if (!env.ORIGINS.split(',').includes(o)) return new Response('Not from the game', { status: 403 }); const key = (await req.text()).slice(0, 200); return new Response(await isOwner(key, env) ? 'yes' : 'no', { headers: { 'Access-Control-Allow-Origin': o, 'Cache-Control': 'no-store' } }); }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Floundering Ape room server. Play at https://steve75754.github.io/floundering-ape/');
    if (!env.ORIGINS.split(',').includes(req.headers.get('Origin'))) return new Response('Not from the game', { status: 403 });
    const room = c => env.ROOM.get(env.ROOM.idFromName(c)), go = c => room(c).fetch(new Request('https://room/' + c, req)), no = (c, why) => room(c).fetch(new Request(`https://room/${c}/${why}`, req));
    if (what === 'join' && goodCode(code)) return go(code);
    // players make up their own codes. The reason for a no has to come from a room, because the game can only hear rooms
    if (what === 'make' && goodCode(code)) return easyCode(code) ? no(code, 'easy') : await room(code).open(code) ? go(code) : no(code, 'taken');
    return new Response('No such room', { status: 404 });
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.pose = new Map(); this.game = null; this.timer = null; this.boss = new BossHost();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { const s = await ctx.storage.get(['code', 'kicked', 'reports', 'night']); this.code = s.get('code') || null; this.kicked = s.get('kicked') || []; this.reports = s.get('reports') || {}; this.night = !!s.get('night'); });
  }
  // an empty room can be made again, with the same people still kicked from it
  async open(code) { this.sweep(); if (this.code && (this.all().length || Date.now() - this.opened < 2000)) return false; this.opened = Date.now(); this.empty = 0; await this.ctx.storage.put('empty', 0); this.code = code; await this.ctx.storage.put('code', code); await this.ctx.storage.setAlarm(Date.now() + 60e3); return true; }

  // ---------- who is here ----------
  all() { return this.ctx.getWebSockets().map(ws => ({ ws, ...ws.deserializeAttachment() })).filter(p => !p.gone); }
  here() { return this.all().filter(p => p.tag); }
  keep(ws, p) { const { ws: _, ...rest } = p; ws.serializeAttachment(rest); }
  send(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch {} }
  hidden(a, b) { return a.blocks.includes(b.tag) || b.blocks.includes(a.tag); }
  tell(m, from) { const s = JSON.stringify(m); for (const p of this.here()) if (!from || (p.tag !== from.tag && !this.hidden(p, from))) this.send(p.ws, s); }
  // the owner also sees who was given what
  card(p, to) { return { n: p.n, tag: p.tag, name: p.name, fur: p.fur, hat: p.hat, rod: p.rod, badge: p.badge, hold: p.hold ?? -1, ...(to.owner ? { given: p.given } : {}) }; }
  // somebody you blocked stays on your list, so you can unblock them. Somebody who blocked you looks like they left.
  show(to, p) { this.send(to.ws, p.blocks.includes(to.tag) ? { t: 'bye', n: p.n } : { t: 'add', p: this.card(p, to) }); }
  end(ws, why) { const p = ws.deserializeAttachment() || {}; this.send(ws, { t: 'no', why }); this.leave(ws); ws.serializeAttachment({ ...p, gone: true }); try { ws.close(4000, why); } catch {} }
  leave(ws) { const p = ws.deserializeAttachment(); if (!p || p.gone) return; ws.serializeAttachment({ ...p, gone: true }); this.pose.delete(p.n); if (p.tag) { this.tell({ t: 'bye', n: p.n }); this.out(p.n); if (this.boss.fight?.leave(p.n)) this.tell(this.bossCard()); } }
  bossCard() { return { t: 'boss', f: this.boss.card(Date.now()) }; }

  async fetch(req) {
    const [a, b] = Object.values(new WebSocketPair()), now = Date.now(); this.ctx.acceptWebSocket(b); b.serializeAttachment({ at: now, blocks: [] });
    this.sweep(); const no = { easy: 'TOO EASY TO GUESS. TRY ANOTHER CODE', taken: 'SOMEBODY IS USING THAT CODE' }[new URL(req.url).pathname.split('/')[2]];
    if (no) this.end(b, no); else if (!this.code) this.end(b, 'NO ROOM WITH THAT CODE'); else if (this.all().length > FULL + 4) this.end(b, 'THE ROOM IS FULL');
    return new Response(null, { status: 101, webSocket: a });
  }
  // drop connections that never said hello or went silent
  sweep() { const now = Date.now(); for (const p of this.all()) { const last = Math.max(p.at, +(this.ctx.getWebSocketAutoResponseTimestamp(p.ws) || 0), this.pose.get(p.n)?.t || 0); if (now - last > (p.tag ? 90e3 : 10e3)) this.end(p.ws, 'LOST CONNECTION'); } }
  async alarm() { this.sweep(); if (this.all().length) { this.empty = 0; await this.ctx.storage.put('empty', 0); } else { const n = ((await this.ctx.storage.get('empty')) || 0) + 1; if (n > 10) { await this.ctx.storage.deleteAll(); this.code = null; this.kicked = []; this.reports = {}; this.night = false; return; } await this.ctx.storage.put('empty', n); } await this.ctx.storage.setAlarm(Date.now() + 60e3); } // an empty room is forgotten after ten minutes
  webSocketClose(ws) { this.leave(ws); try { ws.close(); } catch {} }
  webSocketError(ws) { this.leave(ws); }

  // ---------- messages ----------
  async webSocketMessage(ws, raw) {
    const p = ws.deserializeAttachment(); if (!p || p.gone) return; if (typeof raw !== 'string' || raw.length > 1500) return this.end(ws, 'BAD MESSAGE');
    const sec = Date.now() / 1000 | 0, r = (this.rate ||= new WeakMap()).get(ws) || {}; if (r.sec !== sec) { r.sec = sec; r.n = 0; } this.rate.set(ws, r); if (++r.n > 45) return this.end(ws, 'TOO MANY MESSAGES');
    let m; try { m = JSON.parse(raw); } catch { return this.end(ws, 'BAD MESSAGE'); } if (!m || typeof m !== 'object') return;
    if (!p.tag) return m.t === 'hi' && !r.hi ? (r.hi = true, this.hello(ws, p, m)) : undefined;
    const me = { ws, ...p };
    if (m.t === 'p') return this.move(me, m.d);
    if (m.t === 'look') { if (this.looks(p, m)) { this.keep(ws, p); for (const q of this.here()) if (q.tag !== p.tag) this.show(q, { ws, ...p }); } return; }
    if (m.t === 'block' && goodTag(m.tag) && m.tag !== p.tag) { p.blocks = p.blocks.filter(b => b !== m.tag); if (m.on) p.blocks.push(m.tag); p.blocks = p.blocks.slice(-40); this.keep(ws, p); const q = this.here().find(q => q.tag === m.tag); if (q) this.show(q, { ws, ...p }); return; }
    if (m.t === 'report' && goodTag(m.tag) && WHYS.includes(m.why)) return this.report(me, m);
    if (m.t === 'night' && Date.now() - (this.rang || 0) > 2500) { this.rang = Date.now(); this.night = !!m.on; this.ctx.storage.put('night', this.night); return this.tell({ t: 'night', on: this.night }, me); }
    if (m.t === 'fish') return this.fish(me, m, r);
    if (m.t === 'boss') { if (this.boss.act(p.n, m, Date.now(), !!p.owner)) this.tell(this.bossCard()); return; }
    if (m.t === 'slapped') return this.slapped(me, m.n);
    if (m.t === 'dunked') return this.dunked(me);
    if (m.t === 'pound') { if (Date.now() - (r.pound || 0) < 2500) return; r.pound = Date.now(); return this.tell({ t: 'pound', n: p.n }, me); }
    if (m.t === 'start') return this.start(me, m.m);
    if (m.t === 'quit') return this.out(p.n, true);
    // dock guards can kick, but not each other and never the owner. The list is asked every time, so taking the badge away works at once
    if (m.t === 'kick' && !p.owner && goodTag(m.tag)) { if (m.tag !== p.tag && (await this.desk().badges(p.tag)).includes('guard') && !(await this.desk().badges(m.tag)).includes('guard')) await this.kick(m.tag); return; }
    if (!p.owner) return;              // only the owner gets past here
    if (m.t === 'give' && goodTag(m.tag) && m.tag !== p.tag && GIVEN.includes(m.badge)) { const q = this.here().find(q => q.tag === m.tag); if (m.on && !q) return; await this.desk().give(m.tag, m.badge, !!m.on, q?.name); await this.given(m.tag); return this.send(ws, { t: 'desk', ...await this.desk().list() }); }
    if (m.t === 'endfirst') { await this.desk().endFirst(); return this.send(ws, { t: 'desk', ...await this.desk().list() }); }
    if (m.t === 'kick' && goodTag(m.tag)) return this.kick(m.tag);
    if (m.t === 'ban' && goodTag(m.tag) && m.tag !== p.tag) { const q = this.here().find(q => q.tag === m.tag); const rooms = await this.desk().ban(m.tag, q?.name || null); await this.kick(m.tag); for (const c of rooms) if (c !== this.code) await this.env.ROOM.get(this.env.ROOM.idFromName(c)).kick(m.tag); return this.send(ws, { t: 'desk', ...await this.desk().list() }); }
    if (m.t === 'unban' && goodTag(m.tag)) { await this.desk().unban(m.tag); return this.send(ws, { t: 'desk', ...await this.desk().list() }); }
    if (m.t === 'desk') return this.send(ws, { t: 'desk', ...await this.desk().list() });
  }
  // somebody's badges changed: tell them, and show everybody
  async given(tag) { const l = await this.desk().badges(tag), q = this.here().find(q => q.tag === tag); if (!q) return; const { ws, ...p } = q; p.given = l; if (!mayWear(p.badge, p.owner, l)) p.badge = 'none'; this.keep(ws, p); this.send(ws, { t: 'given', given: l }); for (const o of this.here()) if (o.tag !== tag) this.show(o, { ws, ...p }); }
  desk() { return this.env.DESK.get(this.env.DESK.idFromName('desk')); }
  looks(p, m) { if (!goodName(m.name) || !goodFur(m.fur)) return false; p.name = m.name; p.fur = m.fur.map(v => +v.toFixed(3)); p.hat = HATS.includes(m.hat) ? m.hat : 'none'; p.rod = [0, 1, 2, 3, 4].includes(m.rod) ? m.rod : 0; p.hold = goodHold(m.hold); p.badge = mayWear(m.badge, !!p.owner, p.given || []) ? m.badge : 'none'; return true; }
  async hello(ws, p, m) {
    if (typeof m.id !== 'string' || !/^[0-9a-f]{32}$/.test(m.id) || !this.looks(p, m)) return this.end(ws, 'BAD MESSAGE');
    const tag = (await hash(m.id)).slice(0, 16); let owner = false;
    if (m.key) owner = await isOwner(m.key, this.env);
    if (!owner && m.vr !== true) return this.end(ws, 'YOU NEED A VR HEADSET');
    if (!owner && await this.desk().banned(tag)) return this.end(ws, 'YOU ARE BANNED');
    const given = await this.desk().arrive(tag);
    if (ws.deserializeAttachment()?.gone) return;
    if (!owner && this.kicked.includes(tag)) return this.end(ws, 'YOU WERE KICKED FROM THIS ROOM');
    for (const q of this.here()) if (q.tag === tag) this.end(q.ws, 'YOU JOINED FROM SOMEWHERE ELSE');
    const others = this.here(); if (others.length >= FULL) return this.end(ws, 'THE ROOM IS FULL');
    p.tag = tag; p.owner = owner; p.given = given; this.looks(p, m); p.at = Date.now(); p.blocks = (Array.isArray(m.blocks) ? m.blocks : []).filter(goodTag).slice(-40); p.n = 1; while (others.some(q => q.n === p.n)) p.n++; this.keep(ws, p);
    const me = { ws, ...p }; this.send(ws, { t: 'in', code: this.code, n: p.n, owner, badKey: !!m.key && !owner, given, night: this.night, now: Date.now(), boss: this.boss.at(Date.now()) && this.boss.card(Date.now()) }); for (const q of others) { this.show(me, q); this.show(q, me); }
  }

  // ---------- moving ----------
  move(me, d) {
    if (!goodPose(d)) return; const now = Date.now(), old = this.pose.get(me.n);
    if (old && !possible(old.d, d, (now - old.t) / 1000)) { // a jump nobody could make: not passed on, unless they really stay there
      old.odd ||= now; if (now - old.odd < 1500) return; this.out(me.n); }
    this.pose.set(me.n, { d, t: now }); const s = JSON.stringify({ t: 'p', n: me.n, d }); for (const q of this.here()) if (q.tag !== me.tag && !this.hidden(q, me)) this.send(q.ws, s);
    this.play(me, d, now);
  }
  fish(me, m, r) {
    const f = FISH.find(f => f.name === m.name), now = Date.now(); if (!f || typeof m.kg !== 'number' || !(m.kg >= f.kg[0] - .01 && m.kg <= f.kg[1] + .01) || now - (r.fish || 0) < 2000) return;
    r.fish = now; this.tell({ t: 'fish', n: me.n, name: f.name, kg: m.kg, gold: m.gold === true }, me); const g = this.game; if (g?.m === 'derby' && g.on && g.in[me.n] !== undefined) g.in[me.n] += Math.round(m.kg * f.price);
  }

  // ---------- reports and kicks ----------
  async report(me, m) {
    const q = this.here().find(q => q.tag === m.tag); if (!q || q.tag === me.tag) return; const l = this.reports[q.tag] ||= {}; if (l[me.tag]) return; // one report each, however often they press
    l[me.tag] = m.why; await this.ctx.storage.put('reports', this.reports); await this.desk().report({ tag: q.tag, name: q.name, why: m.why, room: this.code }); if (!q.owner && Object.keys(l).length >= KICKS) await this.kick(q.tag);
  }
  async kick(tag) { const q = this.here().find(q => q.tag === tag); if (q?.owner) return; if (!this.kicked.includes(tag) && this.code) { this.kicked.push(tag); this.kicked = this.kicked.slice(-500); await this.ctx.storage.put('kicked', this.kicked); } if (q) this.end(q.ws, 'YOU WERE KICKED FROM THIS ROOM'); }

  // ---------- games, with the server as referee ----------
  start(me, m) {
    if (this.game || !LONG[m]) return; const l = this.here(); if (TWO.includes(m) && l.length < 2) return this.send(me.ws, { t: 'say', s: `${{ tag: 'TAG', slap: 'SLAP BATTLE', king: 'KING OF THE DOCK', beast: 'BE THE MONSTER' }[m]} NEEDS TWO PLAYERS` });
    this.game = { m, on: false, t: Date.now(), in: Object.fromEntries(l.map(p => [p.n, 0])), done: {}, it: null }; this.tell({ t: 'start', m, n: me.n }); this.timer = setInterval(() => this.tick(), 500); this.tick();
  }
  out(n, quit) { const g = this.game; if (!g || g.in[n] === undefined) return; delete g.in[n]; if (quit) { const p = this.here().find(p => p.n === n); if (p) this.send(p.ws, { t: 'out' }); } const left = Object.keys(g.in).map(Number); if (left.length < (TWO.includes(g.m) ? 2 : 1)) return this.finish(); if (g.mon) { g.mon = g.mon.filter(q => q !== n); if (!g.mon.length) this.beast(left[Math.random() * left.length | 0], HEAD); if (g.mon.length >= left.length) return this.finish(true); } if (g.it === n) this.tagged(left[Math.random() * left.length | 0]); }
  // be the monster: n turns into one, and cannot rip anybody for a moment
  beast(n, wait) { const g = this.game; (g.mon ||= []).push(n); (g.from ||= {})[n] = Date.now() + wait; }
  tagged(n) { const g = this.game; g.was = g.it; g.it = n; g.safe = Date.now() + 2000; }
  tick() {
    const g = this.game; if (!g) return clearInterval(this.timer); const now = Date.now(), s = (now - g.t) / 1000;
    if (!g.on) { if (s >= WAIT) { g.on = true; g.t = now; if (g.m === 'tag' || g.m === 'beast') { const l = Object.keys(g.in).map(Number), n = l[Math.random() * l.length | 0]; g.m === 'tag' ? this.tagged(n) : this.beast(n, HEAD); } } }
    else { if (g.over && now - g.over > 3000) return this.finish(true); /* time to see the last rip */ if (g.it) g.in[g.it] += .5; if (g.m === 'king') { const l = Object.keys(g.in).filter(n => { const p = this.pose.get(+n); return p && now - p.t < 3000 && onDock(...p.d); }); g.k = l.length === 1 ? +l[0] : l.length ? -1 : 0; if (g.k > 0) g.in[g.k]++; } /* alone on the dock: a point every half second */ const n = Object.keys(g.in).length; if (s >= LONG[g.m] || (g.m === 'race' && (Object.keys(g.done).length >= n || (g.first && now - g.first > 60e3)))) return this.finish(true); }
    this.tell({ t: 'g', m: g.m, on: g.on, left: Math.max(0, Math.ceil((g.on ? LONG[g.m] : WAIT) - (Date.now() - g.t) / 1000)), it: g.it, k: g.k, mon: g.mon, r: g.in, done: g.done });
  }
  // slap battle. Whoever gets slapped says so, because only their own game knows it for sure. The server checks that it could be true.
  slapped(me, by) {
    const g = this.game, now = Date.now(); if (g?.m !== 'slap' || !g.on || by === me.n || g.in[by] === undefined || g.in[me.n] === undefined) return; const q = this.here().find(q => q.n === by), a = this.pose.get(by), b = this.pose.get(me.n), h = (g.hit ||= {})[me.n];
    if (!q || !(q.hold >= 0) || this.hidden(q, me) || !a || !b || Math.hypot(...[0, 1, 2].map(i => a.d[i] - b.d[i])) > 3 || (h && now - h.t < 1500)) return; g.hit[me.n] = { by, t: now }; g.in[by]++; this.tell({ t: 'pt', by, n: me.n, k: 1 });
  }
  // into the water after a slap: two more for whoever did it
  dunked(me) { const g = this.game, h = g?.hit?.[me.n]; if (!g?.on || !h || h.wet || Date.now() - h.t > 6000 || g.in[h.by] === undefined) return; h.wet = true; g.in[h.by] += 2; this.tell({ t: 'pt', by: h.by, n: me.n, k: 2 }); }
  play(me, d, now) {
    const g = this.game; if (!g?.on || g.in[me.n] === undefined) return;
    if (g.m === 'race' && g.in[me.n] < RINGS.length) { const [x, z] = RINGS[g.in[me.n]]; if (Math.hypot(d[0] - x, d[2] - z) < 2.3 && ++g.in[me.n] === RINGS.length) { g.done[me.n] = +((now - g.t) / 1000).toFixed(1); g.first ||= now; } }
    if (g.m === 'tag' && g.it === me.n) for (const q of this.here()) { const o = this.pose.get(q.n); if (q.n === me.n || g.in[q.n] === undefined || !o || this.hidden(q, me) || (q.n === g.was && now < g.safe) || !touching(d, o.d)) continue; this.tagged(q.n); this.tell({ t: 'tag', by: me.n, n: q.n }); break; }
    if (g.mon?.includes(me.n) && now >= g.from[me.n]) for (const q of this.here()) { const o = this.pose.get(q.n); if (g.in[q.n] === undefined || g.mon.includes(q.n) || !o || this.hidden(q, me) || !touching(d, o.d)) continue; g.in[me.n]++; this.beast(q.n, CHANGE); this.tell({ t: 'rip', by: me.n, n: q.n }); if (g.mon.length === Object.keys(g.in).length) { g.last = q.n; g.over = now; } break; }
  }
  // done: it was played to the end, instead of everybody leaving
  finish(done) { const g = this.game; clearInterval(this.timer); this.game = null; const l = Object.entries(g.in).map(([n, v]) => [+n, v]); if (!g.on) return this.tell({ t: 'end', m: g.m, rank: [] });
    l.sort((a, b) => g.m === 'race' ? (g.done[a[0]] ?? 1e6 - a[1]) - (g.done[b[0]] ?? 1e6 - b[1]) : g.m === 'tag' ? a[1] - b[1] : b[1] - a[1]); this.tell({ t: 'end', m: g.m, win: !!done, mon: g.mon, last: g.last, rank: l.map(([n, v]) => [n, g.m === 'race' ? g.done[n] ?? null : v]) }); }
}

export class Desk extends DurableObject {
  async banned(tag) { return !!await this.ctx.storage.get('ban:' + tag); }
  async reports() { return fresh((await this.ctx.storage.get('reports')) || [], Date.now()); }
  async report(r) { const l = await this.reports(); l.unshift({ ...r, when: Date.now() }); await this.ctx.storage.put('reports', l.slice(0, 200)); if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(Date.now() + DAY); }
  async alarm() { const l = await this.reports(); await this.ctx.storage.put('reports', l); if (l.length) await this.ctx.storage.setAlarm(Date.now() + DAY); } // reports are deleted after 30 days
  async ban(tag, name) { const l = (await this.reports()).filter(r => r.tag === tag); await this.ctx.storage.put('ban:' + tag, { name: name || l[0]?.name || null, when: Date.now() }); return [...new Set(l.map(r => r.room))]; }
  async unban(tag) { await this.ctx.storage.delete('ban:' + tag); }
  // badges the owner gave out
  // FIRST CAST is kept apart (first:tag is true, or false if the owner took it back), because every early player has one
  async badges(tag) { const s = await this.ctx.storage.get(['badge:' + tag, 'first:' + tag]), l = (s.get('badge:' + tag)?.list || []).filter(b => b !== 'first'); return s.get('first:' + tag) ? [...l, 'first'] : l; }
  // everybody who plays before the owner ends it gets FIRST CAST
  async arrive(tag) { const s = await this.ctx.storage.get(['first:' + tag, 'ended']); if (!s.get('ended') && s.get('first:' + tag) === undefined) await this.ctx.storage.put('first:' + tag, true); return this.badges(tag); }
  async give(tag, id, on, name) { if (id === 'first') { if (!on || !await this.ctx.storage.get('ended')) await this.ctx.storage.put('first:' + tag, on); return; } const k = 'badge:' + tag, old = await this.ctx.storage.get(k), list = (old?.list || []).filter(b => b !== id); if (on && old?.list.includes(id)) return; if (on) list.push(id); if (list.length) await this.ctx.storage.put(k, { list, name: name || old?.name || null }); else await this.ctx.storage.delete(k); }
  async endFirst() { await this.ctx.storage.put('ended', true); } // there is no way back, on purpose
  async list() { const b = await this.ctx.storage.list({ prefix: 'ban:', limit: 200 }), g = await this.ctx.storage.list({ prefix: 'badge:', limit: 300 }); return { ended: !!await this.ctx.storage.get('ended'), badges: [...g].flatMap(([k, v]) => v.list.filter(b => b !== 'first').map(badge => ({ tag: k.slice(6), name: v.name, badge }))), reports: (await this.reports()).slice(0, 60), bans: [...b].map(([k, v]) => ({ tag: k.slice(4), name: v.name })).slice(0, 60) }; }
}
