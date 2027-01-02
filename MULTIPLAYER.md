# Playing together

The room server is in `server/`, and `wrangler.jsonc` tells Cloudflare how to run it. Cloudflare publishes it again after each push to `main`. The game finds it by the `SERVER` address in `src/net.js`. Make that empty to switch rooms off.

## Basics
- Private rooms only, joined with a code. No list of rooms, no strangers, no voice chat, no typed chat.
- Friends see each other move, and fish, race and play tag together.
- Names are typed, up to 12 letters and numbers. Slurs, hate, sexual words and phone numbers are refused, by the game and by the server.
- Whoever makes a room makes up its code, 5 to 8 letters or numbers. Codes that are easy to guess are refused, and two rooms cannot have the same one.
- Six players fit in a room. An empty room is forgotten after about ten minutes.
- Nothing personal is stored: no real names, emails or ages. A player is a random number made by their browser, and the server only keeps a scrambled copy.
- In a room, the game buttons in the games house start a race, tag or derby for everybody.
- Shoving works. See rule 7.

## Rules
- The rules in `src/rules.js` are on the board by the start. Show them once before someone joins their first room.

## PLAYERS screen
- Every other player has MUTE, BLOCK and REPORT.
- REPORT asks for a reason: HATE, CREEPY, BULLYING or CHEATING. Then it asks "ARE YOU SURE?", so a bumped button does not report anyone.
- Reporting someone also blocks them for you right away.
- The player who was reported is never told who did it.

## Kicked after reports
- When 3 different players in a room report the same person, that person is kicked and cannot come back to that room.
- The room server counts, not the players' headsets. Each player counts once per person, however often they press.
- Enough reports only kick someone from that one room. They never ban by themselves, so a group cannot gang up to ban somebody.
- In a room of 2 or 3 people there are not enough players for this. There, use BLOCK, leave, or the owner kicks.

## The owner
- The owner gets KICK and BAN on the PLAYERS screen, and a list of recent reports with the reason and the room.
- The owner is known by a secret key of at least 12 letters. It is the secret `OWNER_KEY` in Cloudflare, and is typed once under "Owner" on the game's menu page. It is never in this repository, which is public. A name does not prove anything, because two players can pick the same one.
- The room server checks that key on every kick and ban. The owner cannot be kicked by reports.
- A ban covers every room and can be undone. It goes by a random ID saved in the player's browser, so somebody who clears their browser can get around it. Private room codes are the real lock: make a new room and share the code only with friends.
- Reports are deleted after 30 days.

## Cheating
- The room server decides who won a race and who got tagged, and ignores moves that are impossibly fast or far.

## Voice chat
- Do not build it until the safest way to do it has been explained to the owner and they have said yes.

## Checked by `test-rooms.mjs`
- The same player reporting five times counts as one.
- Three different reports kick. Two do not.
- Someone without the owner key cannot kick or ban, even with a changed copy of the game.
- Blocked players stay hidden after leaving and coming back.

## Badges

- LAKE OWNER only works with the owner key. DOCK GUARD, BIG CATCH and FIRST CAST are handed out by the owner in PLAYERS. The server keeps that list and ignores anybody who claims one they were not given.
- A dock guard can kick, but not ban, and cannot kick the owner or another guard. The server checks the list at every kick, so taking the badge back works at once.
- Everybody who makes or joins a room before release gets FIRST CAST by itself. The owner ends that on release day, and after that nobody can get it again. For this the server keeps the scrambled number of each early player.
- WET HANDS, YANKED, PHANTOM and FULL MUSEUM are counted by the player's own game. The server cannot check those, so they are only pictures and never give any power.
- A badge belongs to one browser on one device. Clearing its data loses the badge.

## VR only

Everybody needs a headset. Only the owner can play on a phone or computer, for testing: the button shows up after the server says the owner key is right, and rooms turn away players without a headset. The game's code runs on each player's own device, so somebody who rewrites their own copy could still get around this.
