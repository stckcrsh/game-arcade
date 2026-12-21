# Monster Bash

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **Name:** He renamed it from Wild Monster World. The folder and save name keep the old name so shared links and saved games still work.
- **The idea:** A 3D world where monsters came out of storybooks and became real. Pick a starter, explore, catch wild monsters, and teleport with a map to areas you have unlocked. Inspired by monster-collecting games, but all names, monsters, items and art are original. Keep it that way.
- **Controls:** Arrow keys or touch and drag to walk. M or the Map button opens the map. S or the Shop button opens the shop. T or the Team button opens the team menu (arrows pick, L makes leader, Enter moves between team and box). Tap a card or press its number to choose. Tap or Space for the next story scene. Y or N answers a battler.
- **How you win, score or lose:** Find all 10 kinds of wild monster. You can't lose.
- **What works now:** Story cutscene, seven-step tutorial, four starters (level 10, 100 HP), five areas (Breezy Meadow 1-10, Shell Beach 10-20, Ember Volcano 20-30, Frosty Peaks 30-40, Sky Islands 40-50), map teleport, coins, shop (Bubble, Mega Bubble, Cookie), ten wild monsters. When you meet one you can Bash it with your buddy to weaken it (it never drops below 1 HP), and a catch meter shows EASY, MEDIUM or HARD plus a percent on each bubble. One battler per area (levels 8, 18, 28, 38, 50) asks yes or no before a turn-based battle. Winning gives 3 levels and 30 coins. Team menu: you own one of each kind (catching a stronger one of a kind you have just raises its level). Up to 7 (`teamSize`) are on your team, the rest wait in the box. The first on the team is the leader: it follows you, bashes, battles, and gets the levels from winning. Smooth round 3D shapes. Saves in the browser. New areas go at the END of the list, so old saves keep the right areas unlocked.
- **Files:** `game.js` settings and main game, `monsters.js` 3D monster models, `world.js` people, places and cameras, `catching.js` coins, shop and catching, `team.js` your monsters, the team of 7 and the team menu, `battle.js` battlers and battles, `story.js` cutscene and tutorial, `engine3d.js` the small WebGL2 drawing kit copied from Dragon Simulator EX.
- **How 3D works:** The rules still use flat spots (x 0-800, y 20-540). `world.js` turns them into 3D spots. Two canvases are stacked: `world` for 3D and `game` for words and cards.
- **Known bugs:** None known.
- **He asked for real Pokemon twice.** We said no kindly (they belong to their company) and keep making our own monsters.
- **Coding ideas he has learned here:** `if` (the locked map rule), random chance (catching).
