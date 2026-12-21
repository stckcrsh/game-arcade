# Can't Die

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** You are an unstoppable creature that can't die, and your goal is to die. Huge traps do nothing to you. On the last level, a guy just taps you and you crumble.
- **Controls:** Arrow keys, or touch and drag.
- **How you win, score or lose:** You win by finally dying on the last level. "Tries to die" counts every trap you touch.
- **What works now:** 3D! A purple room seen from above and behind. The creature is a purple ball with horns, bored eyes and a flat mouth. Four 3D traps: flickering campfire, volcano with popping lava, breathing bomb, and a shark fin circling a pool. Touching one shows a funny "nope" message, adds a try, and makes the creature hop.
- **How it is built:** `engine3d.js` is the same tiny 3D kit as Snowy Races. The game keeps track of things in flat pixel spots (800 by 500); `to3D` and `pixelsPerStep` turn them into 3D spots. Two canvases: `world` for 3D, `game` on top for words. Bump the `?v=` numbers in `index.html` after big changes. On a phone, the finger works like a joystick from the middle of the screen.
- **Known bugs:** none yet
- **Coding ideas he has learned here:**
