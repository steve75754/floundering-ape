# FLOUNDERING APE

A VR fishing game for the Quest browser. You are a monkey, and you move by swinging your arms.

**Play:** https://steve75754.github.io/floundering-ape/ (open it in the Quest browser and press the VR button). It is VR only. The owner can also test it on a phone or computer.

## Places
- **The lake**: dock, two frogs, waterfall and a secret pond
- **Far lands**: a frozen lake, a volcano, old ruins, an island and a graveyard. Cannons by the village fly you there. There are seven secrets
- **Village**: tackle shop, hat shop with a mirror, fish museum, games house, kitchen and bell tower
- **Cove**: pier, shipwreck and lighthouse
- **Swamp**: bouncy mushrooms and a charm shop
- **Cave**: a crystal you can climb, out through the roof

## Game modes (start them in the games house)
Fishing derby, ring race, two kinds of tag, lava rising, banana rush, fish slap and the big lap around the whole map. Press B to stop a game.

Press X on the left controller to take the last fish out of your bag, and slap your friends with it. SLAP BATTLE in the games house is two minutes of that: a slap is 1 point, and 2 more if they land in the water. Every ten minutes a BOSS comes out of the lake. Press the sign by the dock to join: you get a gun until the fight is over, and everybody in the room fights the same boss. Every 20 minutes it is the big one, LIGHTS OUT: everything goes dark, and after you beat it you have 20 seconds to get in the bunker. Its song is `songs/big.mp3`, made by `make-song.mjs` from the notes in `src/music.js`. The little bosses have `songs/small.mp3`. `songs/lake.mp3` and `songs/piano.mp3` take turns when you are just fishing. `songs/graves.mp3` plays in the graveyard. The update log on the board by the dock is `src/news.js`, newest first.

## The computer
A wooden computer in the games house. Press it with your hands to type a name, change your fur color, and set turning, volume and comfort. Names can have cuss words, but slurs, hate and sexual words are refused (`src/shared.js`). ROOM makes or joins a private room with a code you make up, and PLAYERS has mute, block and report. BADGES picks the badge on your chest.

## Rules
The code of conduct is on the big board by the start. The words are in `src/rules.js`. How playing together works, with reporting, kicking and banning, is in `MULTIPLAYER.md`.

## Working on it
- `npm ci` installs what it needs
- `npm test` checks the map, the fish, the game modes and the room server
- `npm run build` makes `index.html`

Every push to `main` is tested, built and put on the link above.
