# Dance Battle Studio

The main rules are in the `CLAUDE.md` at the top of the workspace.

Designed by a girl in the family. She is the designer, so say "she". Her dad typed her idea list in the first time.

- **The idea:** A dancer who fights by dancing. Kick trees for points, sell points at the shelter for money, and build a dance studio. Later: rhythm dance battles, belts, pets, powers and lots more (see `IDEAS.md`). The game's season matches the real season.
- **Controls:** Arrow keys or touch-and-hold to walk. Moves: Space = kick, S = spin, J = jump, D = disco, or tap the round buttons on the ground. Double-tap = kick, two fingers at once = spin. At the finished studio, press ↑ or tap it to go in; walk out the EXIT door on the left to leave. Combos (`combos.js`): press two different moves within 0.2 seconds for one of 6 combos (Tornado Kick, Flying Kick, Disco Kick, Spin Jump, Disco Spin, Superstar). Combos with a kick give 3x tree points. Combos are off in battles.
- **How you win, score or lose:** Kick trees = points. Stand in the shelter = sell all points for money. Stand on the studio lot = buy studio pieces. Finishing the 4-piece studio = Level 2, and the studio stays built. Dance battles (`battle.js`): walk to the rival and press ↑ or tap her. Move bubbles fall on a drum beat; hit the matching move at its button (PERFECT +3, Good +1). The rival scores too. Most points wins (+10 bonus); your battle points go in your pocket. Faster beat and better rival each level. Teaching (`teach.js`): inside the studio, a kid raises a hand; press ↑ or tap them, they ask for a move, do it, all kids copy, and each kid pays $2 ($8 a lesson).
- **What works now:** Combo moves, Teaching 4 kids in the studio for money, Rhythm dance battles against a rival with drum sounds made by the browser, Walking, special dance moves (kick, spin, jump, disco) with sparkles, kicking trees, selling, building the studio, going inside (mirror, ballet bar, light-up floor, disco ball), seasons. The dancer has hair with a ponytail and bow, a face, a star shirt, pants, shoes, and swings her arms and legs when walking. In the online arcade.
- **Known bugs:** None known. (Fixed: the game loop now waits for the page "load" event, because it could start before battle.js etc. had loaded.)
- **Coding ideas she has learned here:**
