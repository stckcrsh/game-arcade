# Beast Legends

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 2D top-down beast-catching game. Pick a starter, walk in tall grass, battle wild beasts and catch them. He asked for real Pokemon; we said no kindly (they belong to their company). All beasts, names and moves are made up for this game. Keep it that way. He wants them to look cool.
- **Controls:** Arrow keys or touch and drag to walk. 1, 2, 3 or tap to pick a starter. In battle: 1 Attack, 2 Throw Orb, 3 Run. Attack opens the power menu: 1-3 picks a power, 4 goes back.
- **How you win, score or lose:** Fill the Beast Book (catch all 12 kinds). If all your beasts faint you go home and heal. Not decided yet if there is a boss.
- **What works now:** Starter pick (Blazefang fire, Tidalon water, Thornclaw grass), one map with trees, water, tall grass and a healing house. 12 beasts in `beastKinds`, each with 3 powers from the `powers` list (power and hitChance, so big powers can miss). Types: normal, fire, water, grass, electric, rock, ice, dragon, dark. SUPER STRONG matchups give double damage. Animations: beasts bounce, the attacker jumps forward, a type blast (fire, water, lightning and more) flies across, the hit one shakes, and POW or MISS shows. The Beast Orb flies over and wiggles before you find out if you caught it. +1 level per win. No saving yet.
- **Files:** `game.js` has everything. `powers`, `beastKinds` and the `map` are near the top. Animations use `clock` and `battle.animation` in `beastSpot` and `drawBlast`.
- **Known bugs:** None known.
- **Coding ideas he has learned here:**
