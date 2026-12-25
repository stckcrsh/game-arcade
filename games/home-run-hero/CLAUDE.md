# Lil Tank Hitter

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **Name:** Lil Tank Hitter (it used to be Home Run Hero, so the folder is still `home-run-hero`).
- **The idea:** You are the batter. The pitcher throws, and you time your swing. Then you run the bases yourself.
- **Controls:** Space or Enter, or tap, to swing (and to start). Hold A, or hold the screen, to run. Let go to stop at a base.
- **How you win, score or lose:** Swing when the ball fills the yellow circle. Closest timing is a home run, then triple, double, single, foul, miss. Bigger hits give more time to run. When the ball gets back to the pitcher, a runner between bases is tagged out, and so is a batter who never reached first. 3 strikes is an out (a foul can't be the third strike), 3 outs ends the game. The best score is saved in this browser.
- **What works now:** Four pitches (fastball, curveball, slider, splitter), each with its own path, speed and trail color; they speed up as you score. Running with a "ball coming back" bar. Fielders who chase and throw. Crowd that jumps, fence signs, light towers, catcher, dust, fireworks, sounds, early/late hints, a hit count at the end. Fielders can't catch the ball in the air.
- **How it is built:** `game.js` has the settings, rules, moving things and sounds. `draw.js` (loaded first) has the team colors and all the drawing. `mode` says what is happening: title, windup, pitch, hit, result or over. `judgeSwing` picks the kind of hit. `findBend` bends a pitch, and always ends at 0 so every pitch reaches the yellow circle. All runners move together: each has a `start` base, plus the shared `runProgress`. `ballIsBack` decides safe or out. `index.html` adds `?v=4` to script names; bump it after big changes so browsers load the new copy.
- **Known bugs:** None yet. Not tried on a real iPhone yet.
- **Coding ideas he has learned here:** None confirmed yet. Offered: `if` checks in order in `judgeSwing`; a list of pitches where each has its own numbers.
