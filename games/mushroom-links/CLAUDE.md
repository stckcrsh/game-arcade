# Mushroom Links

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A one-player digital test of a real-time golf board game prototype ("Real-Time Golf, Playtest V2" rules). It is a hex grid in an original mushroom-forest theme. Roll 7 dice as often as you like. Spend MOVE faces to walk, or bank dice into club slots to build a deterministic flight path. Stand next to the ball to aim (golfer → ball = heading), then call SHOT. Use no Nintendo names or characters.
- **Controls:** ROLL / Space rolls all unbanked dice (takes `rollSeconds`). Tap a dotted hex or press Q W E / A S D (NW N NE / SW S SE) to walk. Tap a die, then a slot, to bank it; number keys auto-bank. Tap a banked die to move it, or use "Take this die off" (it must be rerolled). Tricky slots have a left/right toggle. Skill slots have a "slot N" target and − / + buttons. Z / X change club. SHOT / Enter shoots.
- **How you win, score or lose:** 3 holes. Fewest strokes wins, and less time only breaks ties. The clock starts on the first roll of each hole and pauses while the ball flies (`clockRunsDuringShot`). Best total is in `localStorage` "mushroomLinksBest". The end screen has "Copy results" (CSV-ish text for playtest notes: strokes, time, pause, rolls, steps, coins).
- **What works now:** All 12 dice variants; 7 standard clubs plus Ghost Wedge (off by default). Terrain: fairway, rough, mud, sand (walk cost 2), green/hole, pond and lava (hazards), ice slide, giant mushrooms (trees), bounce caps, pipes, item boxes with respawn, flip blocks, and wind and boost arrows. The live shot preview shows the path, colored gold for holed, red for reset and white for normal.
- **How it is built:** `config.js` holds every rule, number, die face, club and hole map (letters per hex, flat-top hexes, odd columns shifted down). `game.js` has `traceShot(plan)`, which is pure, so the preview and the real shot always match. Hex math is in axial coordinates (`neighborOf`). The board is drawn on canvas. The panel is HTML, rebuilt by `renderPanel()`, with one click handler using `data-act`.
- **Playtest 2 changes (2026-12-22):** shots went too far, so Power and Tricky faces are 1 lower than V2 (V2 originals are in comments in `config.js`). `powerTrickyInterchangeable: true` lets P and T dice fit any flight slot; the club's letters become a guide only.
- **Not in solo (needs other players):** freeze, blast and the SHOT freeze of other golfers. Not built yet: patrol enemy, rotating plant, characters.
- **Known bugs:**
- **Coding ideas he has learned here:**
