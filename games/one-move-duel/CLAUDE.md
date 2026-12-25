# Monster Fights

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Turn-based duel. You move your guy once per round until the enemy is beaten. No blood: enemies go POOF into sparkles.
- **Controls:** Tap a glowing square, or arrow keys to aim and Space to go. Picking your own square means stay.
- **How you win, score or lose:** Stop on a 🎯 square to hit the enemy. Red squares get hit after your move. Run out of hearts and you lose. Win all 4 fights to be champion.
- **What works now:** 4 fights with 2 to 4 monsters at once (lists at the top of `game.js`), up to 2 attack each round, beating one cancels its attack; 4 attack types (always dodgeable), rocks, heart and star prizes, sounds, retry. Pretend coins (kept after losing, saved in the browser) and a shop between fights in `shop.js`: 11 weapons and 14 silly toy blasters with reach, power and special tricks (over rocks, freeze, extra coins, splash, hits everyone). Every weapon hits straight and diagonally, longer jumps, and more income (up to 4 times the coins). Rebirth (500 coins, then 1000...) resets coins and shop items and goes back to enemy 1, but forever multiplies coins and adds a heart (up to 3).
- **How it is built:** `game.js` has the settings and rules, `shop.js` coins, weapons and saving. The 3D picture: `arena3d.js` (forest, castle, crowd, board), `weapons3d.js` (every weapon and what it shoots), `fighters3d.js` (hero and monsters), `effects3d.js` (sparkles, attacks, board marks), `screen.js` (camera, words, taps, game loop; loads last). `engine3d.js` is the shared 3D kit from Full Court. A new blaster needs colors in `blasterLooks`, or it borrows the hammer.
- **Known bugs:** none known
- **Coding ideas he has learned here:** none yet
- **Name:** It used to be called One Move Duel, so the folder and the save name still say `one-move-duel`. Keep the save name, or players lose their coins.
