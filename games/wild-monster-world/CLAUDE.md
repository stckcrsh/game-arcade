# Monster Bash

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **Name:** He renamed it from Wild Monster World. The folder and save name keep the old name so shared links and saved games still work.
- **The idea:** A 3D world where monsters came out of storybooks and became real. Pick a starter, explore, catch wild monsters, and teleport with a map to areas you have unlocked. Inspired by monster-collecting games, but all names, monsters, items and art are original. Keep it that way.
- **Controls:** Arrow keys or touch and drag to walk. M or the Map button opens the map. S or the Shop button opens the shop. Tap a card or press its number to choose. Tap or Space for the next story scene. Y or N answers a battler.
- **How you win, score or lose:** Find all 6 kinds of wild monster. You can't lose.
- **What works now:** Story cutscene, seven-step tutorial, four starters (level 10, 100 HP), three areas, map teleport, coins to pick up, shop (Bubble, Mega Bubble, Cookie), catching. Wild levels: meadow 1-10, beach 10-25, volcano 25-50; higher levels are harder to catch. One battler per area (levels 8, 20, 40) asks yes or no before a turn-based battle. Winning gives your buddy 3 levels and 30 coins; losing costs nothing. Saves in the browser.
- **Files:** `game.js` settings and main game, `monsters.js` 3D monster models, `world.js` people, places and cameras, `catching.js` coins, shop and catching, `battle.js` battlers and battles, `story.js` cutscene and tutorial, `engine3d.js` the small WebGL2 drawing kit copied from Dragon Simulator EX.
- **How 3D works:** The rules still use flat spots (x 0-800, y 20-540). `world.js` turns them into 3D spots. Two canvases are stacked: `world` for 3D and `game` for words and cards.
- **Known bugs:** None known.
- **Coding ideas he has learned here:** `if` (the locked map rule), random chance (catching).
