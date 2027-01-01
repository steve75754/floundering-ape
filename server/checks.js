// Is this something a player could really do? Plain sums, so they can be tested alone.
export const DAY = 864e5;
export const fresh = (reports, now) => reports.filter(r => now - r.when < 30 * DAY);
// a pose: head x y z, yaw, pitch, left hand x y z, right hand x y z, both hands' turns (4 + 4), flags, bobber x y z
export const POSE = 23;
const far = (a, i, b, j) => Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]);
export const goodPose = d => Array.isArray(d) && d.length === POSE && d.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 400) && Math.abs(d[0]) < 140 && Math.abs(d[2]) < 140 && d[1] > -15 && d[1] < 90 && far(d, 0, d, 5) < 3 && far(d, 0, d, 8) < 3;
// the cannons are the fastest thing in the game, at under 50 metres a second
export const possible = (a, b, secs) => far(a, 0, b, 0) < 2 + 60 * Math.min(2, Math.max(.05, secs));
// a hand or head of `a` on the head or chest of `b`, with a little extra because of the delay
export const touching = (a, b) => [0, 5, 8].some(i => far(a, i, b, 0) < (i ? .65 : .95) || Math.hypot(a[i] - b[0], a[i + 1] - b[1] + .45, a[i + 2] - b[2]) < .6);
