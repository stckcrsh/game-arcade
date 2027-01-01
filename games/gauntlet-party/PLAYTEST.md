# Playtest report

**No real phones and no real people have tried this yet.** Everything below comes from robots and from browsers pretending to be phones, all on one Mac.

## Monster defenses: armor, shields and bubbles (step 13 of the plan)

- **What changed:** the Stone Brute has 110 health and 66 armor (it had 150 health). The Briar Shaman's ribbon let only 30% of each hit through, and now it is a bubble worth 40% of the friend's health. The Shieldbearer plays the same.
- **Tests (14 new ones):** the plan's example numbers, strange and giant hits, one crack each, slow hurting, all 19 weapons, the edges of the shield, splashes, popping bubbles, two Shamans, and the same armor on five pretend phones, also after joining again. Robots of all nine classes beat each defense alone.
- **Robots, one hero against one monster, 20 times** (`tests/armor.js`, seconds, the middle one). Time until the crack: new hero 3.1 (sword), 3.8 (bow), 3.0 (staff); level 5 on Adventurer 2.3 and 2.2; level 12 on Heroic 2.3 with a sword, and one hit with a hammer and Seismic Slam. Time to beat the Brute, before then now: 6.5 and 6.5, 9.1 and 8.6, 7.2 and 6.6; 4.8 and 4.8, 8.0 and 8.0; 5.5 and 5.5, 4.7 and 3.9.
- **A strong hammer cracks armor in one hit.** That is the best build we tried, but maybe it's too easy.
- **Shieldbearer, alone with a new bow: 18.7 seconds,** the same as before. Robots never walk around it, so a person should be faster.
- **Bubbles in Wilds rooms:** about two in each room with a Shaman, and a bit more than half get popped. The others end by themselves or with the Shaman.
- **Robots, one room, 80 times:** about the same as before. **Whole adventures** (before then now): Crypt, Adventurer, level 5: sword alone 21 and 22 of 24, three friends 11 and 12 of 16. Heroic, level 12, three friends: 2 and 4 of 12. Wilds, Explorer, alone: 16 and 16 of 16.
- **Browser (Chrome pretending to be a phone, one Mac):** 390x844 and 667x375, no errors. Armor, shield and bubble look different from each other.
- **Found and fixed:** when the internet repeated a message, a friend's phone played its sounds and sparkles twice.
- **Not tried:** real people, real phones, and real Trystero with this version. Can a kid see the cracks in a busy fight?

## Smarter monster attacks (step 12 of the plan)

- **Why:** rooms were too easy. With friends, about 6 in 10 monsters got popped before they finished one attack, and on Explorer even a robot that never dodges didn't lose a single room.
- **Tests:** warnings follow and then lock for good. Stepping aside too early gets you hit, stepping aside after the lock never does. Every attack on every difficulty leaves at least a quarter of a second to react, plus the time to walk out. One attack hurts each hero once. Stopped, popped and finished fights leave nothing behind. Turns are kept with 1 to 5 heroes. Nobody gets chased forever.
- **Robots, one room, 80 times each, no gear** (`tests/fights.js`). Hits on each hero, before then now. Robots that dodge: easy room 2.3 to 3.0 (sword), 0.8 to 1.1 (bow), 0.9 to 1.2 (five friends); middle room 5.1 to 5.7, 2.4 to 3.2 and 2.3 to 3.0. **They still never lose a room.** Rooms take up to 3 seconds longer.
- **Robots that never dodge:** a bow alone in a middle room lost 17 of 80, now 43. So dodging matters more now.
- **Whole adventures** (robots, 16 to 32 each, before then now): about the same. Crypt, Adventurer, level 5: sword alone 26 and 29 of 32, bow alone 0 and 2 of 32 (the King beats it), three friends 17 and 17 of 24, five friends 16 and 15 of 16. Heroic with three: 4 and 3 of 16. Wilds: won all of them, before and now.
- **Speed (this Mac, not a phone):** the slowest 1 in 100 ticks takes 0.1 milliseconds. The biggest message grew from 1223 to 1349 letters.
- **Browser (Chromium pretending to be a phone, one Mac):** 390x844 and 667x375, one room in each place, no errors. The pictures of all five monsters were drawn from the message a friend's phone gets.
- **Found:** the Rootbound Titan can trap a hero in one corner when it sweeps with five clouds on the floor. The version before did it too.
- **Not tried:** real people, real phones, and real Trystero with this version. Can a kid see the difference between dashed and solid in a busy fight?

## Weapon damage (85% for swinging, 70% for shooting)

- **Why:** heroes grew faster than monsters. At level 10 on Adventurer, heroes who shoot beat 65 of 100 normal monsters before they finished one attack.
- **Robots, Crypt, alone, with gear we guessed for each level** (wins of 48 before, then now). Explorer level 1: swinging 46, now 43; shooting 46, now 35. Adventurer level 5: 48, now 45; 44, now 36. Heroic level 10: 48, now 47; 41, now 34. Heroic level 20: 48 and 48, still 48 and 48.
- **Robots, three together:** 71 of 72 wins, 72 before.
- **Still too easy:** level 20 on Heroic. Hitting even softer didn't help.
- **Harder now:** a new hero who shoots, playing alone.
- **Not tried:** real people.

## Contracts

- **Tests:** each chest counts once, everybody is paid once, losing keeps the bonus, and nothing is left over for the next adventure. Five pretend phones on shaky internet see the same number, also after one joins again.
- **Browser (Chromium pretending to be a phone, one Mac):** 667x375 and 360x640. Picking on the map, the badge, the messages and the result screen work, with no errors. The rooms were skipped to, not played.
- **Doors:** in 4,000 pretend adventures, a party that always takes the Treasure door gets two of them 92 times out of 100. Picking any door, it's 28 or 29.

## Levels, specials and talents

- **Tests:** the Guided plan is allowed at every level for every special, and spends every point. Builds that break a rule are refused with a reason, also after thousands of random taps. Each of the 189 talents, 27 specials and nine passives does what it says. A level waits for the end of a fight, a switch waits for the town, and old or repeated messages change nothing. Five pretend phones agree about everybody's build. Old saves keep their XP, coins and gear.
- **Browser (Chromium pretending to be a phone, one Mac):** 360x640, 390x844 and 768x1024. No sideways scrolling, nothing cut off, every button on the new screens is at least 44 wide and tall, and no errors. The way from level 1 to a new special works, and the button stays in the same place.
- **Robots, Crypt, Guardians.** Alone on Explorer at level 1: 24 of 24 with every special (24 before). Alone on Adventurer at level 5: 23 or 24 of 24 (24 before). Three together on Adventurer at level 5: 9 or 10 of 12 (12 before), so **three Guardians together got a little weaker**. Mixed parties won every time.
- **Robots, Crypt, Rangers and Elementalists** (before, then the lowest and highest of the three new specials). Alone on Explorer at level 1: 23 and 22 of 24, now 23 or 24. Alone on Adventurer at level 5: 7 and 5 of 24, now 5 to 7 and 5 to 10. Three together on Adventurer at level 5: 6 and 9 of 12, now 7 to 9 and 10 or 11. Three together on Heroic at level 12: 2 and 1 of 12, now 2 to 6 and 1 to 3. **Alone on Adventurer is still hard for them**, as it was before.
- **Robots, Crypt, Wildhearts** (fox, bear, bunny). Alone on Explorer at level 1: 24 of 24. Alone on Adventurer at level 5: 11, 14 and 17 of 24. Three together on Adventurer at level 5: 11, 12 and 11 of 12. Three together on Heroic at level 12: 5, 8 and 6 of 12. So they win **more often than Rangers and Elementalists**, most of all when they play alone.
- **Robots, Crypt, Wardens, Engineers and Spiritbinders** (the three specials of each, in the order of `data/specs.js`). Alone on Explorer at level 1: 23, 23 and 24 of 24. Alone on Adventurer at level 5: Wardens 7, 12, 12; Engineers 11, 14, 9; Spiritbinders 12, 12, 10 of 24. Three together on Adventurer at level 5: Wardens 11, 11, 12; Engineers 12, 12, 9; Spiritbinders 12, 10, 8 of 12. Three together on Heroic at level 12: Wardens 8, 4, 6; Engineers 5, 1, 1; Spiritbinders 3, 4, 6 of 12. **The drone and the mines look weak on Heroic**, but 12 games is not many.
- **Robots, Crypt, Berserkers and Tricksters** (the three specials of each, in the order of `data/specs.js`). Alone on Explorer at level 1: 24 and 24 of 24. Alone on Adventurer at level 5: Berserkers 22, 24, 22; Tricksters 20, 19, 16 of 24. So, like Guardians, they are **strong alone**. Three together on Adventurer at level 5: Berserkers 11, 8, 9 of 12; Tricksters 12 of 36, 23 of 36 and 9 of 12, so **three Tricksters with Shadow Clones are the weakest team**. Three together on Heroic at level 12: Berserkers 4, 3, 5; Tricksters 5, 5, 2 of 12.
- **Leaps:** 3686 jumps and zips from all over every map never ended in a wall, in water or outside the room.
- **Heroic is still very hard** for Guardians at level 8: alone 2 or 3 of 24 (4 before).
- **How fast:** level 2 after the first room, level 4 after the first adventure, 10 after six, 15 after twelve and 20 after about 22.
- **Not tried yet:** real phones, real people, the new screens through real Trystero, and iPhone Safari. Do people notice the new button? Is about 30 seconds a long wait? Can you find your ghost or hawk in a crowd? Do people understand the pink corners around a marked monster?

## The World Map

- **Tests:** the gate opens the map once, only when everybody is there, and "Go!" starts the adventure. Every place on the map can be picked and everybody lands there. Places on the map don't overlap, and a locked place stays locked.
- **Real browsers (Chromium, one Mac):** alone at three sizes, and 2 and 5 browsers through real Trystero. Everybody walked to the gate, the map opened on every phone, the host closed it and opened it again, picked the Overgrown Wilds, and everybody arrived.
- **Not tried:** real phones and real people.

## The town: gate, Blacksmith, Boo's Shop and training grounds

**Robots and tests:**

- Every building can be reached in about 2 seconds of walking. Standing at a building never starts an adventure.
- Five pretend phones on shaky internet left only when everybody was at the gate with no menu open. Winning and losing both lead back to town, healthy and without powers.
- Phones that dropped out, came back, fell asleep or joined late didn't get anybody stuck.
- Every upgrade of every item makes it better, five times, and special effects stay the same. Buying, selling and upgrading can't happen twice, also after a refresh.
- All classes and talents hit scarecrows for 25 seconds with special gear: no XP, no loot, nobody hurt.
- **Prices:** an adventure pays about 350 to 400 coins on Explorer, 550 on Adventurer and 800 on Heroic. All five upgrades cost 200 for a Common thing with power 1, 544 for a Rare one with power 3, and 2176 for a Legendary one with power 9.

**Real browsers (Chromium, one Mac):**

- Alone at three sizes (phone sideways, phone upright, computer): upgraded a weapon, looked at both shop pages, practiced, left through the gate, lost and came back. The test moved the hero to each building.
- 2 and 5 browsers through real Trystero: everybody walked with keys to a building, bought or upgraded something at the same moment, left together, came back after losing, and one refreshed and joined again. About 60 pictures a second.
- **Not tried:** real phones, real people, and whether the town is fun or just more steps.

## Safe rooms: the shop, the shrine and the mystery chest

**Robots and tests:**

- Safe rooms were offered 1.2 times in each adventure. 9 in 100 adventures had none.
- Buying was tested with five pretend phones on shaky internet, with double taps, with a phone that drops out in the middle, and with the party leaving in the middle. Every coin and item was right.
- Family robots won 21 of 24 alone, 23 of 24 with two and 24 of 24 with three in the Crypt (Explorer, level 1), and 21 of 24 with three on Adventurer at level 5. In the Wilds at level 4 they won 24 of 24 alone and 16 of 16 with five. Winning runs took about 5 minutes. Robots don't shop.
- Robots at levels that fit beat the Mimic 20 times out of 20 with 1, 3 and 5 players, in 10 to 16 seconds. **It may be too easy.**
- The cheapest piece of gear is usually about 44 coins on Explorer and 88 on Adventurer. Robots had about 350 to 520 coins after their first adventure.

**Real browsers (Chromium, one Mac):**

- Alone at three sizes (phone sideways, phone upright, computer): bought something with real taps or the E key and it was saved, took a bargain, and opened a Mimic. The hero was moved around by the test, and the Mimic was made to happen and beaten by the test.
- 2 and 5 browsers through real Trystero: everybody bought their own thing at the same moment, nobody left until the last friend was at a door, everybody got the same bargain, saw the Mimic, and got their own treasure. 53 to 61 pictures a second.
- **Joining:** when four friends tapped Join in the same split second, one got stuck in 4 of 12 tries. The version before safe rooms did the same, 4 of 12. Joining a second apart worked 10 times out of 10. After getting stuck, a refresh and joining again worked 7 times out of 8.

**Not checked:** real phones, real people, and a whole adventure in a browser with a safe room in the middle.

## Checked by the automatic tests

Run `node games/gauntlet-party/tests/run.js`.

- Every monster warns before it hits, a dodging hero can get away, and somebody standing still gets hit.
- One tap is one attack. Holding repeats. Attack-by-itself only swings when something is close.
- Fallen heroes get up after 3 seconds of help, as many times as needed. The party loses only when everybody is down.
- Five pretend phones with 80-140 ms of delay and 20% repeated messages agree about the fight. A sixth is told the room is full.
- A phone that drops out keeps its hero for 20 seconds and can come back. One that never comes back can't stop the party from losing.
- Broken, old and cheating messages change nothing.

- The same reward is never paid twice, even when 35% of messages repeat or a phone drops out and comes back. What each hero saved is exactly what the host paid.
- Every item effect and talent does something. Broken saves and strange gear are cleaned up.

### Doors and powers

- Circles fill at the planned speeds for every party size from 1 to 5. One hero alone always gets there in the end.
- Leaving a circle stops helping it. Empty ones lose 10% a second. Fallen heroes and lost phones don't count.
- The first full circle wins, even in the same tick. Exact ties are picked by dice. The party moves once.
- 60 random paths: every offer had three different kinds of room on three different maps, and the king's door came last.
- Every kind of room gives what its door promised. Every power does its job, reaches late friends, and is gone in the next adventure.
- Five pretend phones on shaky internet saw the same winners and rooms.

### Weapons and special gear

- Every weapon hits with holding, tapping and attack-by-itself.
- One attack counts once for "every third hit". Misses don't count. Extra damage never starts itself again.
- Five heroes with the flashiest Legendary gear stay under the limits for fires, shots and message size.
- Gear can't keep a monster stopped even half of the time. It never freezes or stuns champions.
- A save from before this update keeps every item, what was worn, coins and XP.

### Places, hazards and smarter monsters

- Charges keep to the painted line. A boar that misses bumps into things and gets dizzy. Shields and ribbons block what they should.
- Hazards warn first, hurt monsters too, and are all asleep while the party picks a door. Slows never add up past the limit.
- Beating a boss opens the next place once, even when the message repeats. A party can go only where everybody has it open.

### Doors with a job, and "Hold on!" rooms

- Only Battle doors get "Hold on!". It always has three waves, and never more monsters at once than planned.
- Hiding the whole time and beating everybody pay the same XP. Extra monsters pay nothing. The room finishes once, and is safe afterwards.
- One hero left standing can finish it. If everybody is down when the time runs out, the party loses.
- Five pretend phones on shaky internet saw the same clock and waves, also after one joined again.
- Family robots held on 60 of 60 times in each of 8 tries: both places on Explorer with 1, 3 and 5 heroes, and on Adventurer with 3. They got hit about two or three times as often as in a normal fight, which takes them about 18 seconds. **A person tried it: it looks good, but it's too easy.** Change `tune.survival` in `settings.js`.
- "Light the stones!" comes only on Blessing and Sanctuary doors. One hero can do it alone, one stone after another. Fallen heroes and lost phones don't count, and can't get anybody stuck. It pays the same XP as beating everybody.
- One stone takes 6 seconds with the whole party on it, and about 13 with one hero out of five.
- Family robots lit all the stones 60 of 60 times in each of the same 8 tries, in 26 to 33 seconds, and got hit about as often as in a normal fight. One robot lights and the others guard. **So this one is probably too easy too.** Change `tune.ritual`.
- Five pretend phones on shaky internet saw the same stones.
- "Guard the crystal!" comes only on Treasure doors. Every kind of monster that can want the crystal really hurts it, and paints the floor red first. Hitting one makes it chase you for 4 seconds. A hero in the way catches an arrow.
- Saved or broken, the room pays the same XP and the chest gives the same. Only the bonus coins are different. Nobody gets stuck.
- Family robots finished 60 of 60 in each of the same 8 tries, in 16 to 22 seconds. They saved the crystal 51 to 60 times on Explorer, and 44 to 55 on Adventurer. The robots know which monsters want the crystal, so people may find it harder. **A person tried it on Explorer: a little too easy.** Nobody has tried it on Adventurer yet.
- Five pretend phones on shaky internet saw the same crystal, and saw it break.
- Looked at in Chromium at three sizes: phone sideways, phone upright, and computer. Not tried on real phones, or with real friends over the internet.

Whole adventures with these rooms in them, family robots, 24 runs each. They took 5 to 6 minutes:

| Place | Difficulty | Level | Alone | 3 heroes | 5 heroes |
|---|---|---|---|---|---|
| Forgotten Crypt | Explorer | 1 | 24 of 24 | 24 of 24 | not run |
| Overgrown Wilds | Explorer | 4 | not run | 24 of 24 | not run |
| Forgotten Crypt | Adventurer | 5 | 13 of 24 (before crystals) | 20 of 24 | not run |

## Robots in the two places (before rooms had jobs)

"Family" robots, no gear. Each line is 16 to 24 runs.

| Place | Difficulty | Level | Alone | 3 heroes | 5 heroes |
|---|---|---|---|---|---|
| Forgotten Crypt | Explorer | 1 | 23 of 24 | 24 of 24 | 16 of 16 |
| Overgrown Wilds | Explorer | 4 | 72 of 72 | 24 of 24 | 16 of 16 |
| Forgotten Crypt | Adventurer | 5 | 11 of 24 | 21 of 24 | not run |
| Overgrown Wilds | Adventurer | 6 | 21 of 24 | 22 of 24 | not run |
| Forgotten Crypt | Heroic | 9 | not run | 4 of 16 | not run |
| Overgrown Wilds | Heroic | 9 | not run | 4 of 16 | not run |

- Runs take robots 4 to 5 minutes on Explorer and 6 to 7 on Heroic. That is shorter than the plan's 10 to 15.
- Three "mashers" who never dodge won 3 of 16 in the Crypt at level 1, but 15 of 16 in the Wilds at level 4. **The Wilds may be too easy on Explorer.** Try it with people first.

## Older robot numbers, from Mudwhump's Keep before the two places

Cozy is now called Explorer, and Brave is now called Adventurer.


"Family" robots dodge slowly and miss 4 out of 10 warnings. "Mashers" walk up and hold attack.

New level 1 heroes on Cozy, before levels and gear were added: alone, Guardians won 16 of 16, Rangers and Elementalists 11 of 16. Parties of 3 and 5 won every time. Three mashers won 0 of 8, so moving matters.

Keeping levels and gear, family robots reached level 4 after one adventure, 5 or 6 after two, and 10 after five or six. They won all Cozy and Brave runs. On Heroic, parties won, and lone Rangers and Elementalists lost 3 of 4.

**With doors and powers** (level 1, Cozy): alone, Guardians won 18 of 18, Rangers 14, Elementalists 10. Before the change it was 18, 13 and 11. Parties of 2, 3 and 5 won every time. On Brave at level 4, three robots won 4 of 8 (it was 5). On Heroic at level 8 with no gear they won 0 of 8, the same as before. Runs are about half a minute longer. A run finds about two powers.

**With weapon kinds** (40 lone runs for each weapon, one common or better weapon and nothing else): on Cozy at level 1 all kinds were close. Guardians won 40 of 40 with everything, Rangers 34 to 40, Elementalists 26 to 36. Spears and Stonebreaker got hit least, because they reach far or stop swings. On Brave at level 5, Guardians won 38 to 40, Rangers 7 to 17 and Elementalists 2 to 12, so Guardians still have the easiest time alone. Heroes with no gear did the same as before the update, and adventures still give about 8 to 15 items.

Runs took 4 to 9 minutes. Robots never stop to look around, so real people should take longer. The plan asks for 10 to 15 minutes. **Time a real run before making it longer.**

## Checked in real browsers (Chromium, phone size, one Mac)

For the two places. A small program pressed the controls, looking only at what was on that phone's own screen.

- **Alone:** two whole Crypt runs and one whole Wilds run, at 4 times normal speed, all won. An earlier run at normal speed was cut off at the boss when the Mac went to sleep. Six more boss fights afterwards had no trouble.
- **Two browsers, real Trystero:** one whole Crypt run at normal speed, 4.8 minutes, won. The Wilds was locked because the friend hadn't opened it, and open for both after the win.
- **Five browsers, real Trystero:** a shortened Wilds run, won. It had four of the nine rooms, and the Titan lost most of its health early on purpose. Everybody got the same XP and their own treasure, at about 60 pictures a second. **A whole run with five has not been done.**
- Pictures of every new hazard, both bosses and nearly all the new monsters, and the camp held sideways and upright.
- The Wilds was still open after refreshing the page.

From before the two places:


- 2 and 5 separate browsers joined one room through real Trystero in 2-4 seconds: 60 pictures a second, 15 updates a second, everybody in the same place on every screen.
- Refreshing a friend's page in the middle of a fight and joining again gives the same hero back.
- When the host's page closes, everybody else is told, and can start over.
- 3 browsers beat the king together. Each one saved the same XP and coins and its own treasure, and still had them after a refresh.
- 5 separate browsers joined through real Trystero, walked to doors with the keys, and agreed about four choices and three new rooms. Two had the easier-play settings on. The fights were skipped in this test.
- 5 separate browsers joined through real Trystero with five different special weapons: everybody saw the same weapons, about 60 pictures a second. Each got one treasure, and one still had it after refreshing and joining again.
- Pictures of 12 weapons in the middle of an attack, and the gear screen held sideways and upright.
- Signs, circles and power stones were looked at in pictures of a phone held sideways and upright.
- Walking and attacking with two thumbs at once. Nothing stays stuck after letting go.

## Not checked

- Any real phone. iPhone Safari and Android Chrome are both untested.
- Real Wi-Fi, a car hotspot, mobile data, or two different networks. Some networks block phone-to-phone connections, and there is no backup (TURN) server.
- A connection that drops for a moment and heals by itself, like in a tunnel.
- Whether it is fun!

## What to try with real phones

1. Before the car: open the game on every phone at home, on the same Wi-Fi. One person taps Adventure, then Invite friends. The others tap Join a friend.
2. In the car: put every phone on one phone's hotspot, and let that same phone be the host if you can. It needs a little internet to find each other.
3. Watch for: thumbs covering monsters, red floor that is hard to see in sunlight, and whether the youngest player likes "Attack by itself".
4. Lock a friend's phone for 10 seconds in a fight, then come back.
5. Doors: can the youngest player tell what each door gives? Is 5 seconds together too long or too short? Do people argue in a fun way? Change `tune.choice` in `settings.js`.
6. Weapons: does anybody want to try a new kind even when it isn't stronger? Does the hammer feel mighty, or just slow? Can you still see what's going on with five special weapons?
7. Do powers change how you play? Does anybody ever pick a plain Battle?
8. The two places: can everybody tell what a red stripe, a white web and a purple cloud mean without being told? Does anybody lure a monster into a mushroom on purpose?
9. Write down how long an Explorer run takes, and where people fall down.
