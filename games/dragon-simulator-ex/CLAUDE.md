# Dragon Simulator EX

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 3D survivor game that plays like the old Jungle Strike helicopter games, but you are a dragon. Fly around, or land and do ground damage. Made for phones and tablets first. Use our own art, not Jungle Strike's.
- **Controls:** Touch: slide a thumb anywhere for a stick, plus FIRE, TAIL and LAND/FLY buttons. Keyboard: arrows or WASD move, Space fire, E tail whip, Q land or fly. He also wants a controller (not built yet).
- **How you win, score or lose:** Waves get harder until your dragon's health runs out. Points for enemies, finished waves and smashed scenery. Top 5 scores are saved in the browser with a made-up name.
- **What works now:** Flying, walking, fire breath with aim help, tail whip (also clears shots), landing stomp, police, helicopters, endless waves.
- **Files:** `config.js` has ALL the settings (he asked for a config file, so they are not at the top of `game.js`). `game.js` has the rules, `models.js` draws the dragon, enemies and world, `controls.js` has input, bars, screens and scores, and `engine3d.js` is our own small WebGL2 drawing kit. No 3D library, because the game must run by double-clicking.
- **Adding an enemy:** stats in `ENEMIES` (config.js), a drawing with the same name in `enemyModels` (models.js), and a line in `startWave` (game.js).
- **Known bugs:** none known. Not yet tried on a real phone or tablet.
- **Coding ideas he has learned here:**
