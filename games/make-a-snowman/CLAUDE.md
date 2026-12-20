# Make a Snowman

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Roll snowballs down a hill to make the balls of a snowman. The bigger and better the snowman, the more points.
- **Controls:** Left/right arrow keys, or touch and drag, to steer. Space or tap to go to the next ball.
- **How you win, score or lose:** Three rolls make bottom, middle and head. Score is all the ball sizes added up, plus a 50 point bonus if each ball is smaller than the one under it.
- **What works now:** 3D! Camera rides behind the ball down a sloped hill with pine trees. Ball grows as it rolls, powder piles (light blue) make it bigger, rocks shrink it. A tiny flat snowman in the corner shows balls made so far. At the end, a 3D snowman with coal eyes, buttons and a carrot nose, with the camera swaying around it.
- **How it is built:** `engine3d.js` is the same tiny 3D kit as Monster Bash. The game still keeps track of things in flat pixel spots; `pixelsPerStep` turns them into 3D steps when drawing.
- **Known bugs:** none yet
- **Coding ideas he has learned here:** settings at the top of `game.js`
