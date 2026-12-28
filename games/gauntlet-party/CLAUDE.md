# Gauntlet Party

The main rules are in the `CLAUDE.md` at the top of the workspace. A parent started this game from a written plan, to play with the family in the car on up to 5 phones.

- **The idea:** A top-down dungeon adventure for 1-5 friends. Everybody helps each other, nobody loses anything, and heroes keep growing.
- **Controls:** Left thumb walks (the joystick appears where you touch). Right thumb: hold the big button to attack (it aims by itself), tap the other for your special move, hold HELP next to a fallen friend. Keyboard: WASD or arrows, Space, Q, E.
- **How you win, score or lose:** Practice yard only, so far.
- **What works now:** Checkpoint 1: three classes, six kinds of monsters, a practice coach, saved heroes, and settings for easier play.
- **Files:** `settings.js` has the numbers to play with. `data/` lists heroes, monsters and rooms. `engine/` is the rules (no screen, no internet). `online/` is the messages and the host. `screen/` draws and listens to thumbs. `save.js` keeps heroes in this browser.
- **Tests:** `node games/gauntlet-party/tests/run.js`, or open `tests/index.html`. Run them after changing `engine/`, `data/` or `online/`.
- **When sharing a change:** raise every `?v=` number in `index.html`, so phones don't keep old files. If numbers or messages changed, raise `gameVersion` in `settings.js` too.
- **Known bugs:** None known. Not yet tried on real phones.
- **Coding ideas he has learned here:** None yet.
