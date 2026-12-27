# How Wobble Arena fits together

```text
buttons -> input -> HOST'S WORLD (engine + mode) -> snapshot -> every screen
```

| Folder | Job | Knows about |
|---|---|---|
| `settings.js`, `arenas.js` | Numbers and maps | nothing else |
| `gear/` | Lists of numbers for every weapon and relic | the pieces in `engine/powers.js` |
| `engine/` | Moving, impacts, items, gear, powers, robots | settings and the mode's functions. No screen, no internet |
| `modes/` | What scores points | only the tools in `modes/tools.js` |
| `online/` | Host, guest, message checks, Trystero | the engine's world, never the screen |
| `screen/` | Drawing, sounds, buttons, menus | reads a "view", never changes the match |

It is plain JavaScript with normal `<script>` tags, because this workshop has no build step.

## One match

1. The host makes a world with `createWorld({ mode, seats, seed })` and calls `stepWorld` 60 times a second.
2. Each step: walls move, timers run, buttons are used, fighters move, moves land, items, shots and zones update, gear spots refill, then the mode's `onTick` runs.
3. Every bonk goes through `giveImpact` in `engine/fighting.js`. It adds wobble, works out the push, and picks a reaction: flinch, stumble or knockdown.
4. `tell(world, type, details)` announces what happened. Modes, sounds and effects listen.

## Online

- `online/transport.js` is the only file that talks to Trystero (version 0.27.0, pinned in `index.html`). The tests swap in `createPretendInternet`, which can be slow, shaky and repeat messages.
- Guests send `[match, order, x, y, actionPresses, dashPresses, powerPresses, labelSeen, targetSeen]`. Presses are counts, so a repeated message can't hit twice.
- `labelSeen` is what the ACTION button said when it was pressed. If that is no longer possible, the host does nothing surprising (like dropping a sack that was about to be delivered).
- The host checks each message, takes the sender from Trystero (not from the message), and ignores anything old or broken.
- The host sends a snapshot 20 times a second. A slow phone skips snapshots instead of piling them up.
- Guests draw friends 0.1 seconds in the past, and guess their own moves by replaying unanswered joystick input.
- Everyone must answer the start message before a match begins. If the host leaves, the match ends. There is no switching hosts.
- The host could cheat, so this is for friends and family.

| Channel | From | What |
|---|---|---|
| `lobby` | both | hello, players, ready, start, the host's "I'm still here" |
| `input` | guest | joystick and press counts |
| `world` | host | snapshots |
| `event` | host | things to play sounds and sparkles for |
| `sync` | both | not used yet; ping uses Trystero's own `room.ping` |

## Weapons and relics

A weapon has a basic `hit` (ACTION) and a `power` (POWER). Both are "moves": wind up, happen, recover. `engine/powers.js` runs every move from two small sets of pieces:

- **aim** (who it can touch): `cone` in front, `circle` around you, `path` you zoom along, or `none` for moves that make a shot or zone.
- **effects** (what happens): `bonk` (out, forward or in, always through `giveImpact`), `shoot`, `zone` (a whirlwind, or a shield with `guard`), `zoom`, `boost` (a change that runs out).

Things that always hold:

- A player has `weapon`, `relic`, `hitWait` and `powerWait`. Cooldowns belong to the player, so swapping never resets them.
- A move remembers its weapon and relic when it starts, so swapping later can't change a shot in the air.
- Relic stats are worked out fresh each time (`gearStat`), with limits in `gearRules.limits`. Nothing is ever added to the player for good.
- Gear on the ground is an item of kind `gear`. Taking it removes the item in the same step, so it can only go to one person.
- The host sends gear, cooldowns, shots and zones in every snapshot. The room version includes a number made from all the gear, so phones with different gear can't start a match together.
- News: `Equipped`, `GearDropped`, `GearBack`, `Power`, `Shot`, `Boosted`.

### Add a weapon

Add this to `gear/weapons.js`, then add `fish: 1` to a `weapons` list in `settings.js`. That's all: buttons, robots, online and drawing (as its emoji) already work.

```js
addWeapon({
  id: "fish", name: "Big Fish", icon: "🐟", about: "Slap!",
  hit: { windup: 0.2, active: 0.1, recover: 0.1, cooldown: 0.6, aim: { shape: "cone", reach: 1.1, angle: 1.4 }, useWithin: 1,
    effects: [{ do: "bonk", wobble: 18, push: 1.2 }] },
  power: { name: "Splash", windup: 0.3, active: 0.1, recover: 0.2, cooldown: 8, aim: { shape: "circle", reach: 1.5 }, useWithin: 1.2,
    effects: [{ do: "bonk", wobble: 25, push: 1.5 }] },
});
```

For a nicer picture, add `fish` to `drawWeapon` in `screen/draw-gear.js`.

### Add a relic

Add it to `gear/relics.js`, then to a `relics` list in `settings.js`:

```js
addRelic({ id: "socks", name: "Lucky Socks", icon: "🧦", about: "A bit of everything.", stats: { speed: 1.05, throw: 1.1 } });
```

### In a mode

Give a mode `gear: { weapons, relics, respawn, powerWithTreasure }` and it has gear. Leave `gear` out and it is fists only. An arena's `gearSpots` say where it appears.

### Where this differs from the developer prompt

- Plain JavaScript lists instead of TypeScript types, and one file for all weapons instead of one each.
- No instance ids: a piece of gear is either an item on the ground or a word on a player, never both.
- Basic hit numbers were raised for all five weapons, because robots with bare fists beat every one of them. `PLAYTEST.md` has the results.
- No powers while holding the orb. Powers are fine while carrying a goblin sack.
- Hits and pickups no longer go through walls or gates. Before weapons, a punch could reach through a thin gate.

## Add a mode

Make `modes/my-mode.js`, then add its `<script>` line to `index.html` (after `modes/tools.js`) and to `tests/index.html`. It shows up in the lobby by itself.

```js
addMode({
  id: "middle", name: "Middle Hog", emoji: "🎯", arena: "gooGarden", teams: 0, // or 2
  players: { min: 2, max: 4 },
  gear: orbRush.gear,                             // or leave this out for fists only
  how: "Stand in the middle to score.",
  createState(tools) { return {}; },              // your mode's own notes
  onStart(tools) { tools.clock.left = 60; },
  onTick(tools, seconds) {
    for (const p of tools.players) if (Math.hypot(p.x - 600, p.y - 360) < 120) tools.addPoints(p.seat, seconds);
    runClock(tools, seconds);
  },
  onNews(tools, news) {},                         // Impact, Dropped, Knockdown, FellOut...
  getInteraction(tools, fighter) { return null; },// or { id, label, target } for the ACTION button
  doInteraction(tools, fighter, offer) {},
  getResult(tools) { return clockResult(tools, { winScore: 20, suddenSeconds: 15 }); },
  getPublicState(tools) { return { goal: 20 }; }, // sent to every phone; goal turns on the scores
  markers(view) { return []; },                   // arrows pointing at important things
  robotGoal(tools, me) { return { x: 600, y: 360, close: 40 }; },
});
```

A new button label must also be added to `actionLabels` in `engine/action.js`. A new kind of item needs a row in `itemKinds` and a drawing in `drawItem`.

## Add an arena

Copy one in `arenas.js`, give it a new name, and put that name in a mode's `arena`. The path test checks `gooGarden`, `goblinLane` and `playground`; add yours to that list.
