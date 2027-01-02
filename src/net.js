// Talks to the room server. No drawing in here. Nothing happens until you make or join a room.
import { goodName, goodFur, goodCode, nameText, HATS, GIVEN, badge, goodHold } from './shared.js';

// Where the room server lives. Empty means playing together is switched off.
export const SERVER = 'https://floundering-ape.flounderfounder.workers.dev';
const TRIES = 5, goodPose = d => Array.isArray(d) && d.length === 23 && d.every(Number.isFinite);

export class Net {
  // me(): { id, name, fur, hat, rod, blocks, key }. on(what, details) is called when something happens.
  constructor({ url = SERVER, me, on = () => {}, Socket = globalThis.WebSocket }) { Object.assign(this, { url: url.replace(/\/$/, ''), me, on, Socket }); this.clear(); this.state = 'off'; this.tries = 0; }
  clear() { this.code = null; this.n = 0; this.owner = false; this.players = new Map(); this.game = null; this.desk = null; this.given = null; }
  get ready() { return !!this.url; }
  get inside() { return this.state === 'in'; }
  // true, false, or null when the server cannot be reached
  async isOwner(key) { if (!this.ready || !key) return false; try { const r = await fetch(this.url.replace(/^ws/, 'http') + '/owner', { method: 'POST', body: key }); return r.ok ? await r.text() === 'yes' : null; } catch { return null; } }
  make(code) { if (goodCode(code)) this.open('make/' + code); }
  join(code) { if (goodCode(code)) this.open('join/' + code); }
  open(path) {
    if (!this.ready) return; this.drop(); this.state = 'joining'; this.why = null; let ws; try { ws = this.ws = new this.Socket(this.url.replace(/^http/, 'ws') + '/' + path); } catch { return this.lost(); }
    ws.onopen = () => { if (ws === this.ws) this.send({ t: 'hi', ...this.me() }); }; ws.onmessage = e => { if (ws === this.ws && e.data !== 'pong') { let m; try { m = JSON.parse(e.data); } catch { return; } this.hear(m); } };
    ws.onclose = () => { if (ws === this.ws) this.lost(); }; ws.onerror = () => {}; this.slow = setTimeout(() => { if (ws === this.ws && this.state !== 'in') { this.tries = TRIES; this.lost(); } }, 12e3); this.beat = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, 20e3); this.on('state');
  }
  drop() { clearTimeout(this.slow); clearTimeout(this.again); clearInterval(this.beat); const ws = this.ws; this.ws = null; if (ws) try { ws.close(); } catch {} }
  leave() { this.drop(); this.clear(); this.state = 'off'; this.tries = 0; this.on('left'); }
  lost() { // the connection broke: try the same room again a few times, unless the server said no
    const code = this.code, why = this.why; this.drop(); this.players.forEach(p => this.on('gone', p)); this.players.clear(); this.game = null;
    if (!why && code && this.tries < TRIES) { this.tries++; this.state = 'joining'; this.on('say', 'CONNECTION LOST. TRYING AGAIN'); this.again = setTimeout(() => this.join(code), 1000 * this.tries); return; }
    this.clear(); this.state = 'off'; this.tries = 0; this.on('left', why || 'COULD NOT CONNECT');
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  pose(d) { if (this.inside) this.send({ t: 'p', d }); }
  act(t, more) { if (this.inside) this.send({ t, ...more }); }
  who(n) { return n === this.n ? 'YOU' : nameText(this.players.get(n)?.name); }
  hear(m) {
    const p = this.players.get(m.n);
    if (m.t === 'no') this.why = String(m.why).slice(0, 60);
    else if (m.t === 'in') { clearTimeout(this.slow); this.state = 'in'; this.tries = 0; this.code = goodCode(m.code) ? m.code : null; this.n = m.n; this.owner = !!m.owner; this.given = Array.isArray(m.given) ? m.given.filter(b => GIVEN.includes(b)) : null; this.on('in', m); }
    else if (m.t === 'add' && m.p && m.p.n !== this.n && goodName(m.p.name) && goodFur(m.p.fur)) { const q = m.p, o = this.players.get(q.n), fresh = !o || o.tag !== q.tag; if (o && fresh) this.on('gone', o); const r = { ...(fresh ? { pose: null } : o), n: q.n, tag: String(q.tag), name: q.name, fur: q.fur, hat: HATS.includes(q.hat) ? q.hat : 'none', rod: q.rod | 0, hold: goodHold(q.hold), badge: badge(q.badge) ? q.badge : 'none', given: Array.isArray(q.given) ? q.given : [] }; this.players.set(q.n, r); this.on(fresh ? 'came' : 'changed', r); }
    else if (m.t === 'bye' && p) { this.players.delete(m.n); this.on('gone', p); }
    else if (m.t === 'p' && p && goodPose(m.d)) p.pose = m.d;
    else if (m.t === 'fish' && p) this.on('fish', { p, name: String(m.name).slice(0, 30), kg: +m.kg || 0, gold: m.gold === true });
    else if (m.t === 'pound' && p) this.on('pound', p);
    else if (m.t === 'night') this.on('night', !!m.on);
    else if (m.t === 'start') this.on('start', m);
    else if (m.t === 'g') { const was = this.game; this.game = { m: m.m, on: m.on, left: m.left, it: m.it, k: m.k || 0, mon: Array.isArray(m.mon) ? m.mon.filter(Number.isInteger) : [], r: m.r || {}, done: m.done || {}, mine: (m.r || {})[this.n] !== undefined }; if (m.on && !was?.on && this.game.mine) this.on('go', this.game); if (was && this.game.mine && m.m === 'race' && this.game.r[this.n] > (was.r[this.n] || 0)) this.on('ring'); if (m.it && was?.it !== m.it && m.it === this.n) this.on('it'); }
    else if (m.t === 'boss') this.on('boss', m.f); else if (m.t === 'pt') this.on('pt', m); else if (m.t === 'tag') this.on('tag', m); else if (m.t === 'rip') this.on('rip', m); else if (m.t === 'out') { this.game = null; this.on('out'); }
    else if (m.t === 'end') { this.game = null; this.on('end', { m: m.m, win: !!m.win, last: m.last | 0, mon: Array.isArray(m.mon) ? m.mon : [], rank: Array.isArray(m.rank) ? m.rank : [] }); }
    else if (m.t === 'desk') { this.desk = { reports: m.reports || [], bans: m.bans || [], badges: m.badges || [], ended: !!m.ended }; this.on('desk'); }
    else if (m.t === 'given' && Array.isArray(m.given)) { const was = this.given || []; this.given = m.given.filter(b => GIVEN.includes(b)); this.on('given', { fresh: this.given.filter(b => !was.includes(b)) }); }
    else if (m.t === 'say') this.on('say', String(m.s).slice(0, 60));
  }
  // two lines for the scoreboard, or null
  status() {
    const g = this.game; if (!g?.mine) return null; const mm = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, name = { race: 'RING RACE', tag: 'TAG', derby: 'FISHING DERBY', slap: 'SLAP BATTLE', king: 'KING OF THE DOCK', beast: 'BE THE MONSTER' }[g.m]; if (!g.on) return [String(g.left), name];
    if (g.m === 'tag') return [mm(g.left), g.it === this.n ? 'YOU ARE IT' : `${this.who(g.it)} IS IT`];
    if (g.m === 'beast') { const k = g.mon.length, left = Object.keys(g.r).length - k; return g.mon.includes(this.n) ? [`${mm(g.left)}   RIP THEM`, `${left} APE${left === 1 ? '' : 'S'} LEFT`] : [`${mm(g.left)}   ${left === 1 ? 'LAST APE!' : 'RUN!'}`, `${k} MONSTER${k === 1 ? '' : 'S'}`]; }
    if (g.m === 'king') return [`${mm(g.left)}   YOU ${g.r[this.n]}`, g.k === this.n ? 'YOU ARE THE KING!' : g.k > 0 ? `${this.who(g.k)} IS KING ${g.r[g.k]}` : g.k ? 'PUSH THEM OFF!' : 'THE DOCK IS EMPTY'];
    const l = Object.entries(g.r).map(([n, v]) => [+n, v]).sort((a, b) => b[1] - a[1]), i = l.findIndex(q => q[0] === this.n);
    return g.m === 'race' ? [`RING ${Math.min(17, g.r[this.n] + 1)} OF 17`, `PLACE ${i + 1} OF ${l.length}`] : [`${mm(g.left)}   YOU ${g.r[this.n]}`, l.filter(q => q[0] !== this.n).slice(0, 2).map(([n, v]) => `${this.who(n)} ${v}`).join('   ') || ' '];
  }
}
