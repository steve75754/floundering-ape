// The update log: newest first. The first one is on the board by the dock.
// boat: true on an update repairs the shipwreck in the cove by one step. Nobody can speed it up by playing. After FIXED steps it sails.
const LOG = [
  { name: 'BE THE MONSTER', boat: true, lines: ['A NEW GAME WITH FRIENDS', 'IT GETS DARK', 'THE SWAMP MONSTER RIPS YOU', 'THEN YOU ARE A MONSTER TOO', 'BLOOD ON OR OFF IN SETTINGS'] },
  { name: 'THE MENU UPDATE', boat: true, lines: ['A REAL START MENU', 'SETTINGS BEFORE YOU PLAY', 'READ EVERY OLD UPDATE'] },
  { name: 'SOMETHING IS OUT THERE', boat: true, lines: ['STRANGE POSTERS IN TOWN', 'STRANGE THINGS ON THE GROUND', 'WHERE DO THEY COME FROM'] },
  { name: 'THE SHOVEL UPDATE', boat: true, lines: ['A SHOVEL ON YOUR BACK', 'DIG UP WORMS FOR BAIT', 'CATCH FIREFLIES FOR BAIT', 'PRESS Y TO CHANGE BAIT'] },
  { name: 'THE BIG UPDATE', lines: ['THICKER ARMS', 'POUND CHEST, HIGH FIVE', 'GOLDEN FISH', 'MESSAGES IN BOTTLES', 'RAIN: FISH BITE FASTER', 'GAME: KING OF THE DOCK', 'HATS FROM BOSSES', 'TWO NEW BADGES', 'TWO BETTER GUNS', 'LIGHTS OUT IS HARDER', 'DIVING TOWER', 'GRAVEYARD MUSIC'] },
  { name: 'MUSIC', lines: ['A SONG FOR EVERY BOSS', 'TWO SONGS FOR THE LAKE'] },
  { name: 'BOSS FIGHTS', lines: ['LITTLE BOSSES', 'THE BIG ONE, THE NUKE', 'AND THE BUNKER'] },
  { name: 'SLAP BATTLE', lines: ['SLAP FRIENDS WITH A FISH'] },
];
export const FIXED = 20, BOAT = Math.min(FIXED, LOG.filter(n => n.boat).length);
export const NEWS = LOG.map(n => ({ ...n, lines: n.boat ? [...n.lines, 'THE BOAT GOT MORE FIXED'] : n.lines }));
