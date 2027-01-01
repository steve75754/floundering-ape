# Plan for playing together

Nothing here is built or connected yet. It waits until the owner says the online account is okay.

## Basics
- Private rooms only, joined with a code. No list of rooms, no strangers, no voice chat, no typed chat.
- Friends see each other move, and fish, race and play tag together.
- Names are only picked from the word lists.
- Nothing personal is stored: no real names, emails or ages.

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
- The owner is known by a secret key kept on the server and on the owner's headset. It is never in this repository, which is public. A name does not prove anything, because two players can pick the same one.
- The room server checks that key on every kick and ban. The owner cannot be kicked by reports.
- A ban covers every room and can be undone. It goes by a random ID saved in the player's browser, so somebody who clears their browser can get around it. Private room codes are the real lock: make a new room and share the code only with friends.
- Reports are deleted after 30 days.

## Cheating
- The room server decides who won a race and who got tagged, and ignores moves that are impossibly fast or far.

## Voice chat
- Do not build it until the safest way to do it has been explained to the owner and they have said yes.

## Check before it goes live
- The same player reporting five times counts as one.
- Three different reports kick. Two do not.
- Someone without the owner key cannot kick or ban, even with a changed copy of the game.
- Blocked players stay hidden after leaving and coming back.
