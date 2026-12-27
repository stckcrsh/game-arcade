# Midnight Swing

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Midnight Swing is a hero in a black suit with gold stripes, a gold visor and a scarf (he chose the suit and the name). He uses a glowing yo-yo to swing from balloons around a 3D moonlit city and bonks grumpy runaway toasters. He is our own made-up hero, so keep his name, look, villains and city original. The folder is still `loop-lemur`, from the first version.
- **Controls:** Arrow keys or WASD run, hold Space to jump and hook a balloon, let go to fly, X or F bonks, push into a wall to climb, drag to turn the camera. On touch: drag on the left to run, drag on the right to look, Swing and Bonk buttons.
- **How you win, score or lose:** Bonk all 10 toasters to win, and try for a faster time. Toast or touching a toaster costs a heart. You start with 5. Falling doesn't hurt.
- **What works now:** 3D city of 6 by 6 blocks with 2 parks, swinging, climbing, bonking with aim help, swing kicks (one hit), a map that turns with you, light beams over toasters, title/win/lose screens.
- **Files:** `game.js` = settings, controls and rules. `city3d.js` = the city plan and scenery (`cityPlan` holds building heights). `people3d.js` = hero, toasters, toast. `screen.js` = camera, words, map, game loop. `engine3d.js` = shared 3D drawing kit, leave it alone.
- **Older version:** the flat 2D game is in the checkpoint "the hero is now called Midnight Swing".
- **Known bugs:** None known.
- **Coding ideas he has learned here:** (shown, not tried yet) strings; 3D spots have x, y and z
