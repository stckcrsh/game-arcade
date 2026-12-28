# Midnight Swing

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Midnight Swing is a hero in a black suit with gold stripes, a gold visor and a scarf (he chose the suit and the name). He uses a glowing yo-yo to swing from balloons around four 3D cities and bonks grumpy runaway toasters. He is our own made-up hero, so keep his name, look, villains and city original. The folder is still `loop-lemur`, from the first version.
- **Controls:** Arrow keys or WASD run, hold Space to jump and hook a balloon, let go to fly, X or F bonks, push into a wall to climb, drag to turn the camera. On touch: drag on the left to run, drag on the right to look, Swing and Bonk buttons.
- **How you win, score or lose:** Bonk all 10 toasters to win, and try for a faster time. Toast or touching a toaster costs a heart. You start with 5. Falling doesn't hurt.
- **Cities (`cities.js`):** Moonlight City, Sunny Beach, Snow Town, Star Station (low gravity). All open from the start. Each is a 6 by 6 plan plus colors. Don't put a building over about 20 right next to the start block (row 3, column 3, counting from 0), or the first swing hits it.
- **Heroes (`characters.js`):** 8 heroes with one power each. Loop Lemur unlocks at 5 toasters beaten, Sir Toasty at 15, Moon Whisker, Coconut Kid, Frostbeak and Blip by saving a city each, Captain Egg by saving all four. Progress is saved in the browser under `midnight-swing`. Drawings are in `heroBodies` in `people3d.js`. All are made-up, so keep new ones original too.
- **Title screen:** left/right picks the city, up/down picks the hero, or tap the arrows. Locked heroes show as a dark shadow.
- **What works now:** four cities, unlockable heroes, swinging, climbing, bonking with aim help, swing kicks (one hit), a map that turns with you, light beams over toasters, title/win/lose screens.
- **Files:** `game.js` = settings, controls and rules. `cities.js` = city plans and colors. `characters.js` = heroes, unlocking and saving. `city3d.js` = builds a city from its plan. `people3d.js` = draws heroes, toasters, toast. `screen.js` = camera, words, map, game loop. `engine3d.js` = shared 3D drawing kit, leave it alone.
- **Older version:** the flat 2D game is in the checkpoint "the hero is now called Midnight Swing".
- **Known bugs:** None known.
- **Coding ideas he has learned here:** (shown, not tried yet) strings; 3D spots have x, y and z
