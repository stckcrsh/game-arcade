# Playtest report

## Weapons and relics (version 2, 2026-12-27)

Automatic tests (57 now, 23 of them about gear) check every weapon and relic: one hit per press, walls, teammates, cooldowns after swapping, two people grabbing the same thing, limits, falling, leaving, repeated messages, and adding a sixth weapon with only a list of numbers. Three people attacking non-stop with weapons still leave you able to act 56% of the time.

Three browsers on one Mac, through real Trystero, in Orb Rush and Goblin Rush: one guest equipped and used all five weapons, and all three screens showed the same weapon, cooldown, zones and places. 60 frames a second. When that guest left, their gear dropped.

**Robot matches** (60 each, one robot with a weapon against one with fists):

| Weapon | Orb Rush, first numbers | Orb Rush now | Goblin Rush now |
|---|---|---|---|
| War Hammer | 20 of 60 | 33 | 43 |
| Twin Daggers | 7 | 18 | 28 |
| Guardian Shield | 0 | 11 | 38 |
| Storm Staff | 0 | 8 | 6 |
| Grappling Gauntlet | 3 | 5 | 1 |

- The first numbers came from the developer prompt. Fists beat everything, so basic hits were made stronger.
- Robots walk right up to people, press slowly and don't back away. That makes the staff, gauntlet and daggers look weaker than they should be with a person. **Watch these three first with real players.**
- Four robots finding their own gear in Orb Rush: each corner won 15 of 60, so the map looks fair.
- Relics against no relic (40 matches each): Anchor Stone won 30 in Orb Rush and 28 in Goblin Rush, so it may be the strongest. Feather Boots, Wind Crystal and Recovery Ring won 19 to 27. The other four were not measured this way.

Not checked: any real phone, whether three right-thumb buttons are comfortable, and whether powers are fun or annoying to be hit by.

# First version (2026-12-27)

## Checked by the automatic tests (34 tests)

- Wobble goes up from hits, fades to 0, and never removes a player. The same hit slides a steady fighter 87 steps and a very wobbly one 368.
- Someone being hit non-stop can still act 39% of the time.
- One owner when two people grab the same crate. A thrown crate hits once.
- Robots finish Orb Rush and Goblin Rush, with 2 and 4 players.
- Four pretend phones, with 60-110 ms of delay each way and 20% repeated messages, end up agreeing. Repeated, old, broken and faked messages change nothing.
- Leaving, host loss, a frozen host, a full room, different versions, and a rematch with nothing doubled.
- A new mode works with no engine changes.

## Checked in Chromium pretending to be phones, on one Mac

- 2, 3 and 4 separate browsers joined one room through real Trystero in 1-3 seconds and moved together: 60 frames a second, 20 updates a second, ping 0-2 ms. That is the same computer, so real phones will be slower.
- A second finger can press ACTION while the first holds the joystick. Canceling a touch or turning the phone lets go of the joystick.
- A guest leaving is noticed right away. A host leaving ends the match with a message.
- The game opens straight from the file and plays offline.

## Not checked yet

- Any real phone. iPhone Safari and Android Chrome are both untested.
- Real Wi-Fi, two different networks, or mobile data. Some networks block phone-to-phone connections, and we have no backup server (TURN) for that.
- A locked phone or an app switch in the middle of a match.
- Whether it is fun with people! All the numbers are first guesses.

## How to test with phones

1. Open the game on each phone. One presses **Play with friends**, then **Make a room**.
2. The others type the code and press **Join**, then **I'm ready!** The host presses **Start!**
3. During a match, tap the clock to see frames a second and ping. Write them down with the phone's name.
