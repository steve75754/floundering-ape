// The rules of the game, in the owner's words. They are painted on the big board by the start.
export const RULES = [
  'CUSSING IS FINE. SLURS AND HATE ARE NOT.',
  'NO BULLYING OR THREATS.',
  'NOTHING SEXUAL OR CREEPY.',
  "DON'T ASK PEOPLE FOR THEIR REAL INFO OR SOCIALS.",
  'NO CHEATS THAT RUIN IT FOR EVERYBODY.',
  'SOMEBODY BEING WEIRD? REPORT THEM, BLOCK THEM, TELL SOMEBODY YOU TRUST.',
  "DON'T SHOVE PEOPLE OFF THE DOCK. (OK YOU CAN DO 7.)",
];
// split a sentence into lines of at most n letters
export const wrap = (s, n) => s.split(' ').reduce((l, w) => { const e = l[l.length - 1]; if (e !== undefined && (e + ' ' + w).length <= n) l[l.length - 1] = e + ' ' + w; else l.push(w); return l; }, []);
// numbered lines, all equally long, so they line up on the left when drawn centered
export const ruleLines = (n = 33) => RULES.flatMap((r, i) => wrap(r, n - 3).map((l, j) => ((j ? '   ' : `${i + 1}. `) + l).padEnd(n)));
