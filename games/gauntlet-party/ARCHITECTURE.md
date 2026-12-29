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

Playing alone is a host with nobody to send to, so there is only one set of rules.

## Doors and powers

`engine/choices.js` runs every choice. Doors and power stones are the same thing with different pictures: a list of options, each with a circle that fills. `finishChoice` throws the choice away before it does anything, so it can only happen once.

- After a room: `roomCleared` gives what the door promised (heal, chest or power stones), and then `openDoors` shows the next doors.
- `world.step` is how far the party is. `world.roomIndex` is which map. `world.type` is the kind of room. Any map can come at almost any step, so `planWaves` adds or takes away monsters to match `steps` in `data/rooms.js`.
- Powers are ids in `world.boons`. They live only in the match and are never saved. `boonStats` works out numbers from scratch each time, so nothing adds up twice.
- Going through a door doesn't heal anybody or help them up. Fallen friends come along, still fallen.
- The numbers to tune are in `tune.choice` (`settings.js`), `roomKinds` (`data/rooms.js`) and `data/boons.js`.

## Online

| Channel | From | What |
|---|---|---|
| `lobby` | both | hello, party list (also "I'm still here"), ready, hero changes, bye |
| `input` | friend | `[run, order, x, y, switches, attack presses, special presses]`, 30 times a second |
| `frame` | host | the whole match as short lists of numbers, 15 times a second |
| `event` | host | news for sounds and sparkles |
| `reward` | both | XP, coins and items, and the answer "got it" |

- Presses are counts, so a repeated message can't press twice.
- A slow phone skips frames instead of piling them up.
- Friends see everybody 0.12 seconds in the past, but guess their own steps right away (`fixGuess` in `online/guest.js`).
- The host checks every message and never believes a friend about damage, health or treasure. It does believe a friend's level and gear, after checking that they are possible. That's fine for family, not for strangers.
- **Rewards:** each has its own id. The host sends it again every 2 seconds until the phone answers. The phone saves first, remembers the last 400 ids, and ignores one it has seen.
- **Losing the connection:** the hero waits 20 seconds (`tune.away.grace`), can't be hurt, and then leaves. The same hero can join again with the code, and starts at the next room if its place was gone.
- **The host leaving** ends the adventure. Friends wait up to 30 seconds first. There is no switching hosts.

## Add things

- **A monster:** a row in `data/monsters.js` with one of the brains (`melee`, `bomber`, `shaman`), a drawing in `drawKind` in `screen/draw-people.js`, and a place in a room's waves.
- **A room:** a row in `data/rooms.js`. It needs `doors`, `stones`, `chest` and `from` too. The tests check that they can be reached and don't touch.
- **A power:** a row in `data/boons.js`, and its code in `engine/boons.js`.
- **An item:** a row in `data/items.js`. A new `effect` also needs its words there and its code in `engine/rewards.js`.

Then raise `gameVersion`, because all phones need the same lists.

## Where this differs from the written plan

- Plain JavaScript with no build step, because of this workshop's rules.
- Names come from a list. Nobody types a name, and there is no chat.
- Coins upgrade gear, so they are useful before there are shops.
- No second ability button yet, so each class has two buttons to learn.
- Chests, doors and powers work by walking up to them, so HELP is the only extra button.
- Smaller heroes fight as if they were at most 2 levels below the biggest one in the party.
