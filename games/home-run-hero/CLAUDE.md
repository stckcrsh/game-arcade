# Home Run Hero

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** You are the batter. The pitcher throws, and you time your swing. Better timing makes a bigger hit.
- **Controls:** Space or Enter, or tap the game, to swing (and to start).
- **How you win, score or lose:** Swing when the ball fills the yellow circle. Closest timing is a home run, then triple, double, single, foul, miss. Runners move around the bases and score runs. 3 strikes is an out (a foul can't be the third strike), 3 outs ends the game. The best score is saved in this browser.
- **What works now:** Slow, normal and fast pitches that speed up as you score, runners, fielders who chase the ball, fireworks on home runs, sounds, early/late hints, a hit count at the end. Fielders can't catch you out; only strikeouts make outs.
- **How it is built:** `game.js` has the settings, rules, moving things and sounds. `draw.js` (loaded first) has the team colors and all the drawing. `mode` says what is happening: title, windup, pitch, hit, result or over. `judgeSwing` picks the kind of hit.
- **Known bugs:** None yet.
- **Coding ideas he has learned here:** None yet. First one offered: `if` checks in order in `judgeSwing`.
