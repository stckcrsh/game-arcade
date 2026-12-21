# Beast Legends

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 2D top-down beast-catching game. Pick a starter, walk in tall grass, battle wild beasts and catch them. He asked for real Pokemon; we said no kindly (they belong to their company). All beasts, names and moves are made up for this game. Keep it that way. He wants them to look cool.
- **Controls:** Arrow keys or touch and drag to walk. 1, 2, 3 or tap to pick a starter. In battle: 1 Attack, 2 Throw Orb, 3 Run. Attack opens the power menu: 1-3 picks a power, 4 goes back.
- **How you win, score or lose:** Fill the Beast Book (catch all 12 kinds). If all your beasts faint you go home and heal. Not decided yet if there is a boss.
- **What works now:** Starter pick (Blazefang fire, Tidalon water, Thornclaw grass), one map with trees, water, tall grass and a healing house. 12 beasts in `beastKinds`, each with 3 powers from the `powers` list (power and hitChance, so big powers can miss). Types: normal, fire, water, grass, electric, rock, ice, dragon, dark. SUPER STRONG matchups give double damage. Animations: beasts bounce, the attacker jumps forward, a type blast (fire, water, lightning and more) flies across, the hit one shakes, and POW or MISS shows. The Beast Orb flies over and wiggles before you find out if you caught it. +1 level per win. No saving yet.
- **Files:** `game.js` settings, beasts, powers, map, rules and the words/buttons on top. `beasts3d.js` has a 3D model for every beast (`beastModels` list at the top; a new beast needs a model there). `world3d.js` draws the 3D map, the trainer, the follower and the battle arena. `engine3d.js` is the small WebGL2 drawing kit copied from Monster Bash.
- **How 3D works:** The rules still use flat pixel spots (40 pixels = 1 tile = 1 big 3D step). Two canvases are stacked: `world` for 3D and `game` (800 x 480) for words, buttons and the beasts. All 12 beasts are 3D models with moving parts (flames, wings, tails, tentacles). Emoji are still used on the starter cards and the team bar. Your first beast follows your footsteps on the map (`player.trail`). Battle hops, leaps and shakes are in `beastPlace3D`. Touch walks toward your finger.
- **Known bugs:** None known.
- **Coding ideas he has learned here:**
