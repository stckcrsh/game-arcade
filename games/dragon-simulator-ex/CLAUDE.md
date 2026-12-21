# Dragon Simulator EX

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 3D survivor game that plays like the old Jungle Strike helicopter games, but you are a dragon. Fly around, or land and do ground damage. Made for phones and tablets first. Use our own art, not Jungle Strike's.
- **Controls:** Touch: slide a thumb anywhere for a stick, plus breath, TAIL, LAND/FLY and SWAP buttons. Keyboard: arrows or WASD move, Space breath, E tail whip, Q land or fly, R swap breath, Esc (or the pause button on touch) opens a menu with PLAY and SHOP. He also wants a controller (not built yet).
- **How you win, score or lose:** Waves get harder until your dragon's health runs out. Points for enemies, finished waves and smashed scenery. Top 5 scores are saved in the browser with a made-up name.
- **What works now:** Flying, walking, 24 breaths (6 are stronger than the black hole; the last, Dragon King, has every power and is free, so you always own it) with aim help, coins, breath shop, tail whip (also clears shots), landing stomp, police, helicopters, enemy dragons (from wave 4, they breathe fire, ice, electric or poison), four worlds that change every 3 waves (Green Town, Sandy Desert, Frozen North, Volcano Island), rebirth, endless waves.
- **Files:** `config.js` has ALL the settings (he asked for a config file, so they are not at the top of `game.js`). `game.js` has the rules, `models.js` draws the dragon, enemies and world, `controls.js` has input, bars, screens and scores, and `engine3d.js` is our own small WebGL2 drawing kit. No 3D library, because the game must run by double-clicking.
- **Coins and shop:** Enemies drop coins, and coins buy breaths in the shop (title, pause and game over screens). The shop opens by itself after you die (after typing a name, if you made the high scores). Stronger breaths cost more. Coins and owned breaths are saved in the browser. Swap breaths while playing with R or the SWAP button. `shop.js` has coins and the shop; `breaths.js` has how breaths work. Set `everythingFree: true` in `config.js` to test them all.
- **Adding a breath:** a new entry in `BREATHS` (config.js) is enough if it reuses powers that exist (`push`, `blowsShots`, `slowSeconds`, `cloud`, `jumps`, `burnSeconds`, `hole`, `healing`, `allHeights`), and powers can be mixed. Keep prices and damage going up in order.
- **Adding a world:** a new entry in `WORLDS` (config.js). Tree kinds are in `treeModels` (models.js).
- **Upgrades:** when you die you earn stars (2 per wave reached). The shop sells Speed, Toughness and Damage upgrades with stars, up to level 10, and you keep them forever, even after a rebirth. Settings are in `UPGRADE_RULES` and `UPGRADES` (config.js), the code in `upgrades.js`.
- **Rebirth:** once you own the breath in `REBIRTH.needs` (Black Hole), the shop lets you start over (0 coins, only fire) for +25% coins and +10% power per rebirth, forever. Settings are in `REBIRTH` (config.js), the code at the bottom of `shop.js`.
- **Adding an enemy:** stats in `ENEMIES` (config.js), a drawing with the same name in `enemyModels` (models.js), and a line in `startWave` (game.js).
- **Known bugs:** none known. Not yet tried on a real phone or tablet.
- **Coding ideas he has learned here:**
