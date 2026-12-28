# Wobble Arena

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A phone arena brawler. Nobody has health. Hits push you away and make you *wobble*, and the more you wobble the farther you fly. Wobble never knocks you out. Moving and timing should beat mashing. Fight over an orb, or help goblins carry sacks. Everybody starts with fists; the weapon and relic you find decide how you fight.
- **Controls:** Left thumb is the joystick. Right thumb has ACTION (tap to hit, pick up, throw, grab, deliver; hold and let go for your weapon's hold move) and DASH and POWER (your weapon's special move). ACTION also says EQUIP next to gear. Keyboard: arrows or WASD, Space or J for action, Shift or K for dash, E or L for power.
- **How you win, score or lose:** Orb Rush: hold the orb, 1 point a second, first to 30 or most after 2 minutes. Goblin Rush (teams): 5 sacks to the other gate, or most after 3 minutes. Ties go to sudden death. Playground teaches the moves and nobody wins.
- **What works now:** 1-4 players, robots, online rooms with a 4-letter code (Trystero), invite links, three modes, rematches, 5 weapons with a hold move each, and 8 relics. See `PLAYTEST.md` for what was really tested.
- **Files:** `settings.js` has all the numbers and `arenas.js` has the maps. `gear/` lists every weapon, hold move and relic. `engine/` is the rules (`gear.js` picks up and swaps, `powers.js` runs every move, `charging.js` times holding ACTION, `stats.js` counts things for tuning), `modes/` the games, `online/` the phone messages, `screen/` the drawing and buttons. `ARCHITECTURE.md` explains how they fit and how to add a mode, arena, weapon or relic.
- **Tests:** open `tests/index.html`, or run `node games/wobble-arena/tests/run.js` (add `1/4`, `2/4`... to run parts at the same time). Run them after changing `gear/`, `engine/`, `modes/` or `online/`.
- **When sharing a change:** raise every `?v=` number in `index.html`, so phones don't keep old files. If numbers or messages changed, raise `gameVersion` in `settings.js` too.
- **Online rules:** The host's phone runs the match. Guests send only the joystick, button counts and which ACTION press ended. The host times every hold. Names, colors and hats are picked from lists and travel as numbers.
- **Leaving a room** reloads the page on purpose: joining the same room twice from one page can get stuck.
- **Known bugs:** None known. Not yet tried on real phones.
- **Coding ideas he has learned here:** None yet.
