# How Gauntlet Party fits together

```text
thumbs -> input -> THE HOST'S WORLD (engine) -> frames + news -> every screen
                                             -> rewards -> each phone's own save
```

**To run it:** double-click `index.html`. There is nothing to build or install. **To test it:** `node games/gauntlet-party/tests/run.js`, or open `tests/index.html`.

| Folder | Job | Knows about |
|---|---|---|
| `settings.js`, `data/` | Numbers and lists: heroes, talents, monsters, rooms, items, powers | nothing else |
| `engine/` | The rules: walking, fighting, monsters, rooms, choices, powers, rewards | the data. No screen, no internet |
| `online/` | Host, guest, checking messages, Trystero | the engine, never the screen |
| `screen/` | Drawing, sounds, thumbs, menus | reads a "view", never changes the match |
| `images/` | Pixel art sheets, loaded by `screen/art.js` before the menu opens | nothing |
| `save.js` | Heroes and settings in this browser | the data |

## One tick

The host calls `stepWorld` 30 times a second: heroes, monsters, shots, painted warnings, drops, then the room (waves, revives, choices, winning and losing). `tell(world, type, x, y, v, who)` announces what happened, and sounds and sparkles listen for it.

Every monster attack is a painted zone on the floor with a `windup`. Heroes get hurt only when the time is up and they are still inside.

## Monster attacks

`engine/foes.js` has the brains (where to walk, which attack is next). `engine/attacks.js` has what an attack does. `engine/danger.js` says who may attack, and which hero.

1. **Walk up.** The brain finds a good spot.
2. **Windup.** The paint is on the floor. An attack with `aim` follows its hero for that part of the windup (dashed edge).
3. **Lock.** The paint turns solid and never moves again. `zone.lock` says when, so friends' phones draw it right, also after joining in the middle. A test checks that there's always time to get out after this.
4. **Attack.** `foe.blow` is one attack, with all its zones, arrows or its run. `blow.hit` remembers who it hurt, so each hero gets hurt once at most.
5. **Recover.** It rests. `soft` ones get hurt more now, and show stars.
6. **Wait** until the next one.

- The "attack words" at the top of `data/monsters.js` (`shape`, `aim`, `rush`, `shot`, `throws`, `leaves`...) say what each attack does. A new attack is a row of numbers, not new code.
- **Stopping one** (`stopFoe`): the word `stops` says if a stun cancels it (normal), makes the monster `tired`, or comes too late (`keep`, nobody uses it yet; it's for champions later). The paint always disappears. A popped monster never hits anybody, but bombs, webs and arrows that are already in the air keep flying.
- **Taking turns** (`mayAttack`): every attack has a `danger`. Small ones are counted for each hero, and the others for the whole party (`tune.danger`). `dangersNow` looks at what is happening at this moment, so there is no list of turns to clean up, and a turn can't get lost. Bosses never ask, but the others count them.
- **Who to chase** (`pickTarget`): the closest hero, but monsters don't like crowds, and get bored of chasing the same one. Decoys and the crystal come first. Bosses only look at who is closest.
- **Groups and roles:** `group` is how much attention a monster needs (minion, specialist, elite, boss, and generator for later). `roles` are its jobs. Two minions use up one place in `activeFoes`, and every wave gets a few extra (`tune.party.minions`). The room pays the same.

## Monster defenses

Every hit on a monster goes through `hurtFoe` (`engine/foes.js`), and every defense is in `engine/defenses.js`. The order is always the same:

1. Everything that makes the hit bigger (luck, dizzy, `soft`).
2. **Shield** (`pastShield`): only a part gets through from the front. Hits with `breaks` ignore it: specials, most gear sparks, traps and barrels. A splash counts from where it landed.
3. **Bubble** (`hitBubble`): soaks up the hit. Only what is left goes on. Fire and other slow hurting wear it down too.
4. **Armor** (`hitArmor`): the hit takes `amount x crack` from the armor, and half of the hit hurts the monster. The hit that cracks it is still a half one, and the next one is full. Nothing is used twice.

- **Example:** 100 damage on 60 armor and 200 health leaves 0 and 150. The next 100 leaves 50. A test checks exactly this.
- **`tick`** is for things that hurt again and again (fire, Blizzard, grove, vines, embers). They never crack armor, and armor still makes them softer.
- **The crack** (`breakArmor`) stops the monster and makes it rest. It happens once, because armor never grows back. Bosses and attacks with `stops: "keep"` don't stop.
- **Bubbles** belong to the Shaman who blew them (`link`). They end when they pop, after `lasts` seconds, or when the Shaman is popped, stunned or too far away. Then that friend can't get a new one for `rest` seconds, from any Shaman.
- Friends' phones get `armor` and `bubble` (0 to 1) for every monster in the frame, and only draw them. `armorBreak` and `bubblePop` are news, like a hit.
- **To give a monster armor or a shield:** write `armor: { part: 0.6 }` or `shield: true` in its row, and lower its health, or the fight gets long. The plate is drawn in `drawGoblin`, so a monster with another kind of picture needs its own drawing.

Playing alone is a host with nobody to send to, so there is only one set of rules.

## Places, hazards and monster teams

- **Places** are in `dungeons` (`data/rooms.js` and `data/wilds.js`). `tier` is the order they open in. Beating a boss sends `beat` in the reward, and the phone saves the hero's `tier`. `placeOpen` checks that everybody in the party has it, and the host checks again before starting.
- **Hazards** are rows in `data/hazards.js` that one engine file runs (`engine/hazards.js`). Each one goes idle, `warn`, `on`, `rest`. They hurt monsters too. `sleepHazards` turns them all off when a fight ends, so picking a door is always safe.
- **Slows never add up.** Only the strongest counts, and `tune.hero.mostSlow` is the limit.
- **Teams** (`data/recipes.js`) say which monsters belong together. `cookWaves` in `engine/rooms.js` picks one that fits the place, the step and the party size. `tune.party.activeFoes` is how many can fight at once.
- XP for a room is the same whichever team came (`world.pay`), and helpers called by a monster pay nothing.

## Doors and powers

`engine/choices.js` runs every choice. Doors and power stones are the same thing with different pictures: a list of options, each with a circle that fills. `finishChoice` throws the choice away before it does anything, so it can only happen once.

- After a room: `roomCleared` gives what the door promised (heal, chest or power stones), and then `openDoors` shows the next doors.
- `world.step` is how far the party is. `world.roomIndex` is which map. `world.type` is the kind of room. Any map can come at almost any step, so the teams of monsters are picked by step, not by map.
- Powers are ids in `world.boons`. They live only in the match and are never saved. `boonStats` works out numbers from scratch each time, so nothing adds up twice.
- Going through a door doesn't heal anybody or help them up. Fallen friends come along, still fallen.
- The numbers to tune are in `tune.choice` (`settings.js`), `roomKinds` (`data/rooms.js`) and `data/boons.js`.

## Objectives: the job in a room

- The prize (`roomKinds`) and the job (`objectives` in `data/objectives.js`) are two different things. `kinds` says which prizes a job can go with, and `pickObjective` picks one for each door.
- `engine/objectives.js` has the rules. Each job has `step` (every tick), `done` (are we finished?) and sometimes `finish` (tidy up). Then `roomCleared` does the same thing for all of them, once.
- `world.objective` is how it's going. It goes to friends' phones in every frame (`packObjective`), so a phone that comes back sees the right clock.
- **Hold on! (`survival`):** the clock always runs its full time. Waves come by the clock, or sooner if everybody is beaten. After the last wave, helpers trickle in and pay nothing. Whoever is left at the end runs away, and the room pays for them, so every way of playing gives the same XP.
- **Light the stones! (`ritual`):** stones stand on the power stone spots (`choiceSpots`), because the tests already check that those are free. `countInside` and `circleNews` in `engine/choices.js` are shared with the doors, but the speed is different: one hero alone is quicker here, so the others can fight. Power stones wake up later after it (`tune.ritual.look`), because somebody is already standing there.
- **Guard the crystal! (`crystal`):** `theCrystal(world)` is a list with the crystal in it, or empty when it's broken or there isn't one. The crystal has a place, a `radius` and a `slot`, so `pickTarget` can give it to a monster's brain just like a hero. Each monster rolls once whether it wants the crystal (`wantsCrystal`), and a hit from a hero sets `lured`. Painted zones, arrows and charges can all hurt it (`hurtCrystal`). When it breaks, all waves but one are skipped, and the room pays for them (`payFor`). The bonus coins are the only thing you can miss.
- The only way to lose is still everybody being down.

## Safe rooms (events)

- A safe room is a kind of room with `event: true` in `roomKinds`. `pickEvent` in `engine/events.js` sometimes swaps one door for one (`tune.events`): never two in a row, never the same kind twice, two at most.
- It uses the map marked `safe`, starts in the "clear" phase with no waves or hazards, and takes up one step of the adventure. `world.event` is how it's going, and it goes to phones in the frame (`packEvent`).
- **Doors:** `needsEverybody` in `engine/choices.js`. The circles only fill while every hero who is still connected stands at some door, fallen ones too. If friends stand at different doors it's a race, like always.
- **The shop:** `stockFor` rolls each hero's things once, when the room starts, so coming back shows the same things. Coins live on each phone, not on the host. So the phone asks (`buy`), the host marks the thing sold, and sends one reward with the thing and its `price` in it. `takeReward` in `save.js` pays and keeps it in one go, or does neither. Asking twice is fine. The host believes how many coins a friend says they have, but the phone checks again.
- **The shrine:** its blessings and bargains are rows in `data/boons.js` with a `shrine` word, so they end with the adventure like every power. `cost` is the bad part, and the sign always shows it.
- **The mystery chest:** the host rolls once, when the chest is picked. Phones aren't told about a Mimic until it shows its teeth. The Mimic is a normal fight, and a normal loss if everybody falls.

## Contracts (bonus goals)

- The host picks one on the World Map (`host.pickContract`), or none. It travels in the party message like the place, and `createWorld` copies it into `world.contract` (`{ id, count }`). After that it can't change, and `endRun` clears the pick.
- `contractDid(world, what)` is the only thing that counts. The rules call it when something really happened (`stepChest` says "treasure"). It stops at `need`, so the bonus is paid once, through `world.grants` like all loot.
- The number is in every frame (`packContract`), so a phone that comes back sees the right one. How it ended is in `last`, for the result screen.
- **To add one:** a row in `data/contracts.js`, and a `contractDid` call where the thing happens. Then raise `gameVersion`.

## The town

- The town is a normal world (`dungeons.town` in `data/town.js`), so walking, drawing and sending work like in a dungeon. The host opens a new one before the first adventure and after every adventure (`openTown` in `online/host.js`). That's why nobody keeps powers, wounds or arrows.
- In the code, `phase` is still `camp` in town and `run` in an adventure. `placeOf(session)` says which map to use. Every visit and every adventure gets its own `run` number, so late messages can't mix.
- **The gate** opens the World Map. It is a choice with one door (`type: "gate"`). `needsEverybody` makes it wait for everybody. `busy` (a menu is open) and `away` heroes don't count as standing there, and a sleeping phone doesn't hold up the others. A full circle sends the news `map`, and every phone opens the map (`openGate` in `engine/town.js`). `world.mapShown` keeps the gate resting until the host steps away, or the map would pop right back up. "Go!" (`host.launch`) starts at once when everybody is at the gate. Otherwise friends get a few seconds first, and then `world.depart` tells the host to start.
- **The World Map** (`data/map.js`, `screen/world-map.js`) paints itself from the list of places, so a new place needs no new picture. Only the host's tap changes anything. The choice travels in the party message, like before. When the host closes the map, friends' maps close too (`followHostMap`).
- **The Blacksmith and Boo's Shop never ask the host.** They change only this phone's own save, in one step (`upgradeItem`, `sellItem`, `buyInTown` in `save.js`). The host just hears about the new gear, like always. Buying is a reward with a price, the same as in the dungeon's shop, and `rollOffers` picks the things for both.
- **Upgrades** are a number, `up`, on the item. `itemStats` works everything out from the item each time, so nothing adds up twice. Special effects don't change. Selling gives back part of the upgrade coins.
- **Old saves:** `up` starts at 0 and `fav` at no. Things that got more power the old way keep it.
- **Scarecrows** (`target` and `runner` in `data/monsters.js`) give no XP or loot, and `hurtHero` does nothing in town.
- The town belongs to nobody: it's the same for everybody and nothing in it is saved. If it ever gets decorations, show the host's town, and never lock a shop because of it.

## Levels, specials and talents

- `data/specs.js` is the list: which specials a class has, and seven talents for each. `engine/progress.js` is the rules: points, tiers, what's allowed, and the Guided plan. The screens, the save and the host all ask the same rules.
- A hero saves `guided`, `want` (the special you like at level 1), `spec`, `ranks` (`{ "protector-s1": 3 }`) and `rev`, which goes up with every change. The host ignores a build with an older `rev`.
- A tier opens with a level and with points in the tiers above it **in the same track**. Talents marked `only` need their own special.
- **When a level counts:** the phone gets its XP right away, but the host waits until no fight is going on, and then gives the level, the special and the talents together. Switching a special or moving points in a dungeon waits for the town.
- `useBuild` in `save.js` is the only door for a new build. It takes the whole build or nothing. The talent screen works on a copy (`draft`) until you press "Use this build".
- Specials get ready only while there is a fight, and the wait goes along to the next room. All bonuses together can take off 40% at most.
- Specials with `aims` need a monster close enough. If there is none, the tap does nothing and the special stays ready.
- A Ranger's mark is `hero.mark`. Only that Ranger hits the marked monster harder. Passives count real attacks only (`attackTouched`), so a special or a bird can't start them.
- There are two kinds of slow: `slow` (half speed, from gear) and `chillLeft` with `chillBy` (weaker, from a Blizzard or trap). They don't add up; the strongest counts.
- `world.allies` are helpers like the Avenging Spirit, the hawk, a big pet, a treant, a turret, a drone, ghosts or shadow clones. A hero can have up to four. The little pet that follows a Wildheart is not in the world and is never sent: every phone draws its own. They travel as `l` in a frame, and leave with the room.
- Old saves (version 1) are copied to `gauntlet-party-save-v1` once, before anything changes.

## Weapons and special gear

- `attackFor` in `engine/heroes.js` builds a hero's attack once, in this order: class, weapon kind, special gear, talent. It's in `hero.stats.attack`. It is worked out from scratch each time, so taking gear off really takes it off.
- `gearDo(world, hero, when)` wakes up every effect that waits for that moment (`hit`, `landed`, `popped`, `hurt`...).
- One attack counts once for "every third hit", however many monsters it touches. A miss doesn't count.
- Extra damage from gear never counts as an attack, so it can't start itself again. Pops never start more pops.
- Gear can freeze or stun a monster only once in `tune.gearCalm` seconds. Champions and the king only get slowed.
- Fires have a limit for each hero (`most`), and they disappear with the room.
- Friends' phones work out which weapon to draw from the party list, so frames didn't get bigger.

## Online

| Channel | From | What |
|---|---|---|
| `lobby` | both | hello, party list (also "I'm still here"), ready, hero changes, buy, sorry (why you can't buy it), bye |
| `input` | friend | `[run, order, x, y, switches, attack presses, special presses]`, 30 times a second |
| `frame` | host | the whole match as short lists of numbers, 15 times a second |
| `event` | host | news for sounds and sparkles |
| `reward` | both | XP, coins and items, and the answer "got it" |

- Presses are counts, so a repeated message can't press twice.
- News that arrives twice is played once (`lastNews` in `online/guest.js`).
- A slow phone skips frames instead of piling them up.
- Friends see everybody 0.12 seconds in the past, but guess their own steps right away (`fixGuess` in `online/guest.js`).
- The host checks every message and never believes a friend about damage, health or treasure. It does believe a friend's level and gear, after checking that they are possible. That's fine for family, not for strangers.
- **Rewards:** each has its own id. The host sends it again every 2 seconds until the phone answers. The phone saves first, remembers the last 400 ids, and ignores one it has seen.
- **Losing the connection:** the hero waits 20 seconds (`tune.away.grace`), can't be hurt, and then leaves. The same hero can join again with the code, and starts at the next room if its place was gone.
- **The host leaving** ends the adventure. Friends wait up to 30 seconds first. There is no switching hosts.

## Add things

- **A monster:** a row in `data/monsters.js` with a `group`, `roles`, a `danger` for each attack that isn't small, and one of the brains (`mover` does most things, or `melee`, `bomber`, `shaman`, `enchanter`), a row in `foeLooks` in `screen/draw-people.js`, and a place in a team in `data/recipes.js`.
- **A hazard:** a row in `data/hazards.js`, a drawing in `screen/draw-hazards.js`, and a spot in a room's `hazards`.
- **A place:** a new entry in `dungeons` with the next `tier`, its teams in `recipes`, and its colors in `roomLooks`.
- **A room:** a row in `data/rooms.js`. It needs `doors`, `stones`, `chest` and `from` too. The tests check that they can be reached and don't touch.
- **An objective:** a row at the end of `data/objectives.js`, its rules in `engine/objectives.js`, and what the top of the screen says in `screen/hud.js`. If it needs more than fighting, teach the robots in `tests/robots.js` too, or they get stuck.
- **A safe room:** a row in `roomKinds` with `event: true`, its words for each place in `data/events.js`, its rules in `engine/events.js`, and its picture in `screen/draw-events.js`.
- **A power:** a row in `data/boons.js`, and its code in `engine/boons.js`.
- **An item:** a row at the end of `data/items.js`. A weapon also needs a `kind`, and a square in `images/weapons.png` listed in `itemCell`.
- **A special effect:** a row in `gearEffects` (`data/items.js`) that says when it starts, and its code in `gearJobs` (`engine/gear.js`).
- **A kind of weapon:** a row in `data/weapons.js`, and how it is held in `drawHeroWeapon`.

Then raise `gameVersion`, because all phones need the same lists.

## Where this differs from the written plan

- Plain JavaScript with no build step, because of this workshop's rules.
- Names come from a list. Nobody types a name, and there is no chat.
- Coins upgrade gear, and buy things in the shops. There is no second kind of money, so taking apart pays coins, the same as selling.
- No second ability button yet, so each class has two buttons to learn.
- Chests, doors and powers work by walking up to them, so HELP is the only extra button.
- Smaller heroes fight as if they were at most 2 levels below the biggest one in the party.
