// Plain facts that the game and the room server both need. No drawing in here.

// You type your own name. These two lists are only for players from before that: their names are still three numbers.
export const FIRST = ['Soggy', 'Sleepy', 'Salty', 'Mossy', 'Wobbly', 'Bouncy', 'Muddy', 'Sneaky', 'Jolly', 'Grumpy', 'Fuzzy', 'Zippy', 'Crunchy', 'Dizzy', 'Lucky', 'Misty', 'Rusty', 'Sandy', 'Splashy', 'Tangled', 'Toasty', 'Giggly', 'Windy', 'Golden', 'Breezy', 'Drifty', 'Speedy', 'Squeaky', 'Stormy', 'Brave'];
export const SECOND = ['Banana', 'Flounder', 'Coconut', 'Barnacle', 'Pickle', 'Noodle', 'Turnip', 'Otter', 'Puffin', 'Walrus', 'Lantern', 'Mango', 'Anchor', 'Bobber', 'Cactus', 'Dumpling', 'Froggy', 'Guppy', 'Kelp', 'Lobster', 'Mushroom', 'Pancake', 'Pebble', 'Penguin', 'Pretzel', 'Sardine', 'Seagull', 'Teapot', 'Turtle', 'Waffle'];
const SKIP = [69, 88]; // numbers with a second meaning
const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
// Cussing is fine, slurs and hate are not (rule 1), and nothing sexual (rule 3). The words are scrambled (ROT13) so nobody has to read them here.
// ANY counts anywhere in a name, ONE only as a whole word, so that GRAPE and COONHOUND are fine.
const words = s => s.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 52) % 26 + 65)).split(' ').map(w => [...w].map(c => c + '+').join(''));
const ANY = new RegExp(words('AVTTRE AVTTN SNTTBG ERGNEQ GENAAL PUVAX XVXR JRGONPX ORNARE UVGYRE ANMV CBEA CRAVF INTVAN CHFFL QVYQB JUBER FYHG WVMM ENCVFG CRQBCUVYR ZBYRFG XVYYLBHEFRYS XVYYHEFRYS').join('|')), ONE = new RegExp('^(' + words('SNT SNTF FCVP PBBA TBBX ENCR CRQB XLF XXX PHZ PBPX QVPX FRK FRKL NANY NAHF GVGF UBEAL AHQRF').join('|') + ')$');
const LOOKS = { 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 6: 'G', 7: 'T', 8: 'B', 9: 'G' };
export const rude = s => ['I', 'L'].some(one => { const l = s.toUpperCase().split(' ').map(w => w.replace(/\d/g, d => d === '1' ? one : LOOKS[d] || d)), all = l.join(''); return ANY.test(all) || [all, ...l, ...s.toUpperCase().replace(/\d/g, ' ').split(' ')].some(w => ONE.test(w)); });
export const NAME = 12, START = 'NEW APE'; // letters in a name, and what you are called until you type one
// capital letters, numbers and single spaces. Five numbers at most, so it cannot be a phone number
const typed = n => typeof n === 'string' && n.length >= 2 && n.length <= NAME && /^[A-Z0-9]+( [A-Z0-9]+)*$/.test(n) && /[A-Z]/.test(n) && n.replace(/\D/g, '').length < 6 && !rude(n);
export const goodName = n => typed(n) || oldName(n);
const oldName = n => Array.isArray(n) && n.length === 3 && whole(n[0], FIRST.length) && whole(n[1], SECOND.length) && whole(n[2], 100) && !SKIP.includes(n[2]);
export const nameText = n => typed(n) ? n : oldName(n) ? FIRST[n[0]] + SECOND[n[1]] + n[2] : 'Monkey';

export const near01 = v => typeof v === 'number' && v >= 0 && v <= 1;
export const goodFur = f => Array.isArray(f) && f.length === 3 && f.every(near01);

// Room codes: whoever makes the room makes up the code, 5 to 8 letters or numbers
export const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], SHORT = 5, CODE = 8, FULL = 6; // six players in a room
export const goodCode = c => typeof c === 'string' && c.length >= SHORT && c.length <= CODE && /^[A-Z0-9]+$/.test(c);
// the first codes a stranger would try, so a new room cannot have them
const EASY = ['BANANA', 'BANANAS', 'MONKEY', 'MONKEYS', 'GORILLA', 'CHIMP', 'FISHY', 'FISHING', 'FLOUNDER', 'FRIEND', 'FRIENDS', 'HELLO', 'PASSWORD', 'QWERTY', 'SECRET', 'ROBLOX', 'MINECRAFT', 'FORTNITE', 'GAMER', 'ABC123', 'PUBLIC', 'PRIVATE', 'LOBBY', 'APEAPE', 'TIKTOK', 'YOUTUBE', 'CHICKEN', 'PIZZA', 'SKIBIDI', 'SIGMA'];
export const easyCode = c => EASY.includes(c) || new Set(c).size < 3 || ['01234567890', '09876543210', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...ROWS].some(r => r.includes(c));
export const WHYS = ['HATE', 'CREEPY', 'BULLYING', 'CHEATING'];
export const HATS = ['none', 'straw', 'party', 'mushroom', 'pirate', 'wizard', 'fish', 'crown', 'bucket', 'gulp', 'pincer', 'squid', 'lamp'], BOSSHAT = ['gulp', 'pincer', 'squid', 'lamp']; // the last four are only for who beat that boss

// pull > 0 means it drags you in unless you hold on to something
export const FISH = [
  { name: 'Pebble Minnow', c: 0xa9b7c0, len: .22, kg: [.1, .4], price: 12, str: .5, zone: 'shallow' },
  { name: 'Sunny Perch', c: 0xffc23d, len: .32, kg: [.3, 1.2], price: 10, str: .7, zone: 'shallow' },
  { name: 'Mud Whiskers', c: 0x8a6a4a, len: .5, kg: [1, 4], price: 7, str: .9, zone: 'shallow' },
  { name: 'Silver Dart', c: 0xd8e6ee, len: .5, kg: [1, 3], price: 12, str: .9, zone: 'deep' },
  { name: 'Striped Bruiser', c: 0x4f9d5d, len: 1.1, kg: [8, 20], price: 6, str: 1.2, pull: 13, zone: 'deep' },
  { name: 'Old Mossback', c: 0x3f6b57, len: 1.7, kg: [30, 70], price: 4, str: 1.5, pull: 18, zone: 'deep' },
  { name: 'Rainbow Leaper', c: 0xff6f91, len: .6, kg: [2, 5], price: 18, str: 1, zone: 'falls' },
  { name: 'Moonfin', c: 0x9f8bff, len: .6, kg: [2, 6], price: 35, str: 1.1, zone: 'pond' },
  { name: 'The Golden King', c: 0xffb300, len: 1.5, kg: [25, 50], price: 20, str: 1.5, pull: 18, zone: 'pond' },
  // sly: lies hidden on the lake bed, bites fast, rests little and gives a shorter warning
  { name: 'The Phantom Flounder', c: 0xa98d5c, len: 1.3, kg: [12, 18], price: 50, str: 1.9, pull: 21, sly: true, zone: 'flounder' },
  { name: 'Salt Snapper', c: 0xd0705a, len: .5, kg: [1, 4], price: 11, str: .9, zone: 'cove' },
  { name: 'Ribbon Mackerel', c: 0x5f8fa8, len: .6, kg: [1, 3], price: 16, str: 1, zone: 'cove' },
  { name: 'Captain Tooth', c: 0x66727c, len: 1.8, kg: [40, 90], price: 5, str: 1.5, pull: 19, zone: 'cove' },
  { name: 'Bog Gobbler', c: 0x6f7a3c, len: .55, kg: [2, 6], price: 9, str: 1, zone: 'swamp' },
  { name: 'Toadstool Guppy', c: 0xb0584a, len: .25, kg: [.1, .5], price: 60, str: .7, zone: 'swamp' },
  { name: 'Mudzilla', c: 0x5a4c38, len: 1.9, kg: [50, 100], price: 5, str: 1.6, pull: 20, zone: 'swamp' },
  { name: 'Glass Tetra', c: 0x9fd0d8, len: .3, kg: [.2, .8], price: 70, str: .8, zone: 'cave' },
  { name: 'Crystal Pike', c: 0x8f86d8, len: 1.2, kg: [8, 18], price: 14, str: 1.3, pull: 15, zone: 'cave' },
  { name: 'Ghost Koi', c: 0xe6ecf2, len: .7, kg: [2, 6], price: 30, str: 1.1, zone: 'night' },
  { name: 'Star Sturgeon', c: 0x5d6cb0, len: 1.6, kg: [25, 60], price: 9, str: 1.5, pull: 18, zone: 'night' },
  { name: 'Ice Nibbler', c: 0xb4d4e0, len: .28, kg: [.2, .9], price: 55, str: .7, zone: 'frost' },
  { name: 'Snowbelly Trout', c: 0x8c9fb4, len: .6, kg: [2, 6], price: 17, str: 1.1, zone: 'frost' },
  { name: 'Frostjaw', c: 0x5f8fb0, len: 1.7, kg: [40, 80], price: 7, str: 1.6, pull: 19, zone: 'frost' },
  { name: 'Cinder Carp', c: 0xc8562c, len: .5, kg: [2, 5], price: 20, str: 1.1, zone: 'ember' },
  { name: 'Lava Eel', c: 0xe08030, len: 1.4, kg: [12, 30], price: 15, str: 1.6, pull: 17, zone: 'ember' },
  { name: 'Vine Darter', c: 0x6f9a3c, len: .4, kg: [.5, 2], price: 24, str: .9, zone: 'ruins' },
  { name: 'Idol Fish', c: 0xc9b25a, len: .7, kg: [3, 8], price: 16, str: 1.1, zone: 'ruins' },
  { name: 'Temple Guardian', c: 0x5d7a68, len: 1.8, kg: [50, 95], price: 7, str: 1.6, pull: 20, zone: 'ruins' },
  { name: 'Coconut Puffer', c: 0x9a7048, len: .4, kg: [1, 4], price: 18, str: .9, zone: 'island' },
  { name: 'Castaway Marlin', c: 0x3f6aa8, len: 1.9, kg: [50, 110], price: 7, str: 1.6, pull: 20, zone: 'island' },
  // small, loud and far too strong. hidden: nobody tells you about it. drags: how many times it must pull you before it is tired
  { name: 'Little Brother', c: 0x38e048, len: .34, kg: [.3, .8], price: 700, str: 1.7, pull: 17, drags: 2, hidden: true, zone: 'puddle' },
];

// the Big Lap: all the way around the far lands
export const LAP = [[0, 62], [-3, 79], [14, 86], [21, 72], [30, 62], [50, 64], [60, 57], [57, 42], [44, 22], [41, -4], [38, -30], [36, -50], [50, -72], [62, -74], [46, -76], [27, -78], [14, -95], [-9, -99], [-26, -90], [-36, -72], [-38, -48], [-44, -26], [-44, 2], [-40, 26], [-28, 50], [-10, 65], [0, 46]];
// the fish somebody is holding to slap with: its place in the list, or -1
export const goodHold = n => Number.isInteger(n) && n >= 0 && n < FISH.length ? n : -1;
export const RINGS = [[0, 36], [-14, 26], [-27, 21], [-34, 9], [-33, -8], [-29, -24], [-20, -38], [-11, -45.5], [4, -45.5], [17, -43], [22, -28], [28, -12], [33, 3], [28, 20], [13, 28], [0, 32], [0, 46]];

// Chest badges. owner: only with the owner key. given: the owner hands them out and the server keeps the list. earned: your own game counts them.
export const BADGES = [
  { id: 'owner', name: 'LAKE OWNER', kind: 'owner', how: 'ONLY THE OWNER' }, { id: 'guard', name: 'DOCK GUARD', kind: 'given', how: 'FOR MODS' },
  { id: 'catch', name: 'BIG CATCH', kind: 'given', how: 'FOR CREATORS' }, { id: 'first', name: 'FIRST CAST', kind: 'given', how: 'PLAY BEFORE RELEASE' },
  { id: 'hands', name: 'WET HANDS', kind: 'earned', how: 'FISH WITH NO ROD' }, { id: 'yanked', name: 'YANKED', kind: 'earned', how: 'GET PULLED IN' },
  { id: 'phantom', name: 'PHANTOM', kind: 'earned', how: 'CATCH THE PHANTOM' }, { id: 'museum', name: 'FULL MUSEUM', kind: 'earned', how: 'CATCH EVERY FISH' },
  { id: 'bro', name: 'BIG BROTHER', kind: 'earned', how: '???' }, { id: 'secret', name: 'SECRET KEEPER', kind: 'earned', how: 'FIND EVERY SECRET' },
  { id: 'gold', name: 'GOLD RUSH', kind: 'earned', how: 'CATCH A GOLDEN FISH' }, { id: 'lights', name: 'LIGHTS ON', kind: 'earned', how: 'BEAT LIGHTS OUT' }];
export const SECRETS = 7;
export const YANKS = 25, GIVEN = BADGES.filter(b => b.kind === 'given').map(b => b.id), badge = id => BADGES.find(b => b.id === id);
// may somebody wear this badge? The server asks the same question, with what it knows itself
export const mayWear = (id, owner, given) => { const b = badge(id); return !!b && (b.kind === 'earned' || owner || (b.kind === 'given' && given.includes(id))); };
// what has this save file earned?
export const earned = s => ({ hands: !!s.wet, yanked: (s.yanks || 0) >= YANKS, phantom: FISH.some(f => f.sly && s.seen?.[f.name]), museum: FISH.every(f => s.seen?.[f.name]), bro: FISH.some(f => f.drags && s.seen?.[f.name]), secret: (s.secrets?.length || 0) >= SECRETS, gold: (s.golds || 0) > 0, lights: !!s.beat?.includes(3) });
// KING OF THE DOCK: is this head on the dock?
export const onDock = (x, y, z) => Math.abs(x) < 1.7 && z > 7.9 && z < 19.3 && y > .6 && y < 3.6;

// ---------- boss fights ----------
// A boss comes up every ten minutes by the clock, and every other one is the BIG one: on the hour, at 20 past and at 20 to, so it is the same one for everybody everywhere. Times are in milliseconds.
export const BOSSES = ['BIG GULP', 'KING PINCH', 'THE SQUISHER', 'LIGHTS OUT'], BIG = 3, PERIOD = 600e3, WARN = 60e3, LAST = 150e3, TOUGH = 300; // TOUGH: health for each player who joins
export const lasts = kind => kind === BIG ? 240e3 : LAST, tough = kind => kind === BIG ? 650 : TOUGH, AFTER = 45e3, NUKE = 22; // after the big one is beaten: seconds until the nuke, and time for all of it
export class Fight {
  constructor(id, kind, start) { this.id = id; this.kind = kind; this.start = start; this.hp = this.max = 0; this.by = {}; this.won = false; this.sec = {}; }
  join(n) { if (this.won || this.by[n] !== undefined) return false; this.by[n] = 0; this.max += tough(this.kind); this.hp += tough(this.kind); return true; }
  // the boss gets weaker again when somebody leaves, but is hurt just as much
  leave(n) { if (this.by[n] === undefined) return false; delete this.by[n]; const f = this.max ? this.hp / this.max : 0; this.max -= tough(this.kind); this.hp = this.max * f; return true; }
  get end() { return Math.max(this.start + lasts(this.kind), this.won && this.kind === BIG ? this.wonAt + AFTER : 0); }
  // points from a few shots. Nobody can shoot faster than the gun does
  hit(n, pts, now) {
    if (this.won || this.by[n] === undefined || now < this.start || now > this.start + lasts(this.kind) || !Number.isInteger(pts) || pts < 1 || pts > 12) return false;
    const s = now / 1000 | 0, c = this.sec[n]; if (c?.s === s && c.p + pts > 26) return false; this.sec[n] = { s, p: (c?.s === s ? c.p : 0) + pts };
    this.by[n] += Math.min(pts, this.hp); this.hp = Math.max(0, this.hp - pts); if (this.hp < .5) { this.hp = 0; this.won = true; this.wonAt = now; } return true;
  }
}
// keeps track of which fight is on. The server has one for each room, and your own game has one for when you are alone
export class BossHost {
  constructor() { this.fight = null; }
  at(now) { // the fight that is on or about to start, or null
    if (this.fight && now < this.fight.end && this.fight.start - now <= WARN) return this.fight;
    const k = Math.floor((now + WARN) / PERIOD), start = k * PERIOD; const kind = k % 2 ? (k - 1) / 2 % 3 : BIG; return this.fight = now < start + lasts(kind) ? new Fight(k, kind, start) : null;
  }
  next(now) { return (Math.floor((now + WARN) / PERIOD) + 1) * PERIOD - now; }
  nextBig(now) { return (Math.floor((now + WARN) / PERIOD / 2) + 1) * PERIOD * 2 - now; } // how long until the one after this
  // true when something changed
  act(n, m, now, owner) {
    const f = this.at(now); if (m.do === 'call') { if (f || !owner) return false; this.fight = new Fight('c' + now, m.big ? BIG : Math.random() * 3 | 0, now + (m.big ? 13e3 : 8e3)); return true; }
    return !!f && (m.do === 'join' ? f.join(n) : m.do === 'leave' ? f.leave(n) : m.do === 'hit' ? f.hit(n, m.p, now) : false);
  }
  card(now) { const f = this.fight; return f && { id: f.id, kind: f.kind, in: f.start - now, hp: Math.ceil(f.hp), max: f.max, by: f.by, won: f.won, ago: f.won ? now - f.wonAt : 0 }; }
  hear(m, now) { if (!m || !BOSSES[m.kind] || !Number.isFinite(m.in) || !m.by || typeof m.by !== 'object') return; const f = new Fight(m.id, m.kind, now + m.in); Object.assign(f, { hp: +m.hp || 0, max: +m.max || 0, by: m.by, won: !!m.won, wonAt: now - (+m.ago || 0) }); this.fight = f; }
}
