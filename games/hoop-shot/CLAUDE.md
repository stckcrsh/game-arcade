# Hoop Shot

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Side-view basketball shooting on a city court at sunset. Make as many baskets as you can in 60 seconds. (He asked for "a basketball shooting game"; the name and details are first guesses he can change.)
- **Controls:** Touch or mouse: drag back and down like a slingshot, let go to shoot. Keyboard: up and down arrows aim, hold Space for power, let go to shoot.
- **How you win, score or lose:** 2 points, or 3 from behind the line. A swish (no rim or backboard) adds 1. After 3 baskets in a row you are on fire and later baskets are worth double until you miss. A ball in the air at zero still counts. The best score is saved in this browser.
- **What works now:** Aiming, bouncing off the rim and backboard, a new spot after each basket (a miss keeps you in the same spot), streaks, timer, sounds, title and game over screens.
- **How it is built:** All in `game.js`. `mode` is title, play or over. `bounceOff` handles the rim and backboard; `makeBasket` gives points.
- **Known bugs:** None known. Not tried on a real phone yet.
- **Coding ideas he has learned here:** None yet.
