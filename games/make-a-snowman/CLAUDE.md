# Make a Snowman

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Roll snowballs down a hill to make the balls of a snowman. The bigger and better the snowman, the more points.
- **Controls:** Left/right arrow keys, or touch and drag, to steer. Space or tap to go to the next ball. S or the Shop button, U or the Upgrades button, when a snowman is finished.
- **How you win, score or lose:** Three rolls make bottom, middle and head. Score is all the ball sizes added up, plus a 50 point bonus if each ball is smaller than the one under it, plus style points for each kind of topping on the snowman. Points turn into coins.
- **What works now:** 3D! Camera rides behind the ball down a sloped hill with pine trees. Ball grows as it rolls, powder piles (light blue) make it bigger, rocks shrink it. A tiny flat snowman in the corner shows balls made so far. At the end, a 3D snowman with coal eyes, buttons and a carrot nose, with the camera swaying around it. Shop & Decorate: buy stick arms, scarf, earmuffs, sunglasses, top hat, gold crown with coins. Pick up a topping you own, then tap anywhere on the snowman to stick it there (as many as you like). Tap a topping on the snowman to take it off. The camera holds still while decorating. Coins, owned toppings and where they are placed are saved in the browser. Upgrades shop: Speed (roll and steer faster; the hill gets longer to match so a roll takes the same time but passes more powder) and Income (+25% coins per level), 5 levels each, prices go up each level, saved in the browser.
- **How it is built:** `engine3d.js` is the same tiny 3D kit as Monster Bash. The game still keeps track of things in flat pixel spots; `pixelsPerStep` turns them into 3D steps when drawing. `shop.js` has the shop list, prices, coins and saving (localStorage). `upgrades.js` has the speed and income upgrades and their prices. `toppings.js` draws each topping in 3D, and finds where you tapped on the snowman by trying lots of spots on each ball and picking the one closest to your finger on screen.
- **Known bugs:** none yet
- **Coding ideas he has learned here:** settings at the top of `game.js`
