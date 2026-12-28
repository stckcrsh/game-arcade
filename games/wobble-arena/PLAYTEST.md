# Playtest report

## Fighting rework (version 3, 2026-12-27)

**No real phones and no real people have tried this yet.** Everything below is from robots, scripts and browsers on one Mac. Whether it's *fun* is still a guess.

### Standing and mashing against moving and waiting (fists only)

Scripted players, one minute, average of 12 matches. "Careful" waits just out of reach, steps in after a miss, and reacts a quarter second late. The new column was measured before the last small dash and hammer changes. The automatic tests repeat the same duels with the final numbers.

| Careful player against... | Hits before | Hits now |
|---|---|---|
| somebody standing still and mashing | about 46 to 20 | about 36 to 1 |
| somebody running in and mashing | about 66 to 16 | about 36 to 26 |

- Falls in those matches: up to 9 a minute before, 0 now.
- With the final numbers, the tests got 32 to 36 hits against 0 or 1 for the masher, from either seat. Against runners it was 426 to 344 over 12 matches.
- Running in and mashing is still pretty good. Watch for that with real people.
- One hit from touching distance leaves them this far away: fists 157, hammer 247, daggers 117, shield 182. All are out of reach.
- In a corner with a chaser on top of you, walking and dashing gets you out in about 2 seconds.

### Robot matches (40 each, robots pick up gear)

| | Length | Hits | Drops |
|---|---|---|---|
| Orb Rush, 4 players | 74s before, 65s now | 131 before, 68 now | 6.3 before, 5.6 now |
| Goblin Rush, 4 players | 119s before, 110s now | 311 before, 184 now | 3.4 before, 5.4 now |

### One robot with a weapon against one with fists (60 each)

| Weapon | Orb Rush wins | Goblin Rush wins |
|---|---|---|
| War Hammer | 42 | 36 |
| Twin Daggers | 14 | 3 |
| Guardian Shield | 25 | 40 |
| Storm Staff | 26 | 32 |
| Grappling Gauntlet | 25 | 3 |

Daggers and the gauntlet don't push people off a goblin, and robots don't use them cleverly. A careful script with daggers beat fists easily. Try them with people before changing them.

### Also checked

- 92 automatic tests: every step of every move, holding, letting go early, interrupting, walls, teammates, goo, swapping, lag, repeated messages and a frozen phone.
- Two browser pages in one real Trystero room: all 6 hold moves matched on both screens, 60 frames a second, no errors.
- Pretend touch screen: the joystick and holding ACTION work together, and leaving the page while holding fires nothing.

### Not checked

- Any real phone, real Wi-Fi delay, or thumb comfort when holding.
- Dodging a quick punch by reacting to it is probably impossible online, because it winds up in 0.18 seconds. You dodge it by staying out of reach. Hammers and hold moves are slow enough to see coming.

### What to try with two phones

1. Fists only, one minute: one person stands still and mashes, the other moves. Swap, and swap who hosts.
2. Lobby button "Hold moves" on, then off. Which is more fun?
3. One full Orb Rush and one full Goblin Rush. Afterward, tap the clock on the host's phone to see the counts.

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
