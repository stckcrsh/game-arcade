# How Wobble Arena fits together

```text
buttons -> input -> HOST'S WORLD (engine + mode) -> snapshot -> every screen
```

| Folder | Job | Knows about |
|---|---|---|
| `settings.js`, `arenas.js` | Numbers and maps | nothing else |
| `engine/` | Moving, impacts, items, robots | settings and the mode's functions. No screen, no internet |
| `modes/` | What scores points | only the tools in `modes/tools.js` |
| `online/` | Host, guest, message checks, Trystero | the engine's world, never the screen |
| `screen/` | Drawing, sounds, buttons, menus | reads a "view", never changes the match |

It is plain JavaScript with normal `<script>` tags, because this workshop has no build step.

## One match

1. The host makes a world with `createWorld({ mode, seats, seed })` and calls `stepWorld` 60 times a second.
2. Each step: walls move, timers run, buttons are used, fighters move, hits land, items fly, then the mode's `onTick` runs.
3. Every bonk goes through `giveImpact` in `engine/fighting.js`. It adds wobble, works out the push, and picks a reaction: flinch, stumble or knockdown.
4. `tell(world, type, details)` announces what happened. Modes, sounds and effects listen.

## Online

- `online/transport.js` is the only file that talks to Trystero (version 0.27.0, pinned in `index.html`). The tests swap in `createPretendInternet`, which can be slow, shaky and repeat messages.
- Guests send `[match, order, x, y, actionPresses, dashPresses]`. Presses are counts, so a repeated message can't hit twice.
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

## Add a mode

Make `modes/my-mode.js`, then add its `<script>` line to `index.html` (after `modes/tools.js`) and to `tests/index.html`. It shows up in the lobby by itself.

```js
addMode({
  id: "middle", name: "Middle Hog", emoji: "🎯", arena: "gooGarden", teams: 0, // or 2
  players: { min: 2, max: 4 },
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
