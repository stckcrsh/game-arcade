# Wobble Arena

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A phone arena brawler. Nobody has health. Hits make you *wobble*, and the more you wobble the farther you fly. Fight over an orb, or help goblins carry sacks.
- **Controls:** Left thumb is the joystick. Right thumb has ACTION (hit, pick up, throw, grab, deliver) and DASH. Keyboard: arrows or WASD, Space or J for action, Shift or K for dash.
- **How you win, score or lose:** Orb Rush: hold the orb, 1 point a second, first to 30 or most after 2 minutes. Goblin Rush (teams): 5 sacks to the other gate, or most after 3 minutes. Ties go to sudden death. Playground teaches the moves and nobody wins.
- **What works now:** 1-4 players, robots, online rooms with a 4-letter code (Trystero), invite links, three modes, rematches. See `PLAYTEST.md` for what was really tested.
- **Files:** `settings.js` has all the numbers and `arenas.js` has the maps. `engine/` is the rules, `modes/` the games, `online/` the phone messages, `screen/` the drawing and buttons. `ARCHITECTURE.md` explains how they fit and how to add a mode or arena.
- **Tests:** open `tests/index.html`, or run `node games/wobble-arena/tests/run.js`. Run them after changing `engine/`, `modes/` or `online/`.
- **When sharing a change:** raise every `?v=` number in `index.html`, so phones don't keep old files. If numbers or messages changed, raise `gameVersion` in `settings.js` too.
- **Online rules:** The host's phone runs the match. Guests send only joystick and button counts. Names, colors and hats are picked from lists and travel as numbers.
- **Leaving a room** reloads the page on purpose: joining the same room twice from one page can get stuck.
- **Known bugs:** None known. Not yet tried on real phones.
- **Coding ideas he has learned here:** None yet.
