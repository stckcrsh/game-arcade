# Gauntlet Party

The main rules are in the `CLAUDE.md` at the top of the workspace. A parent started this game from a written plan, to play with the family in the car on up to 5 phones.

- **The idea:** A top-down dungeon adventure for 1-5 friends. Everybody helps each other, nobody loses anything, and heroes keep growing.
- **Controls:** Left thumb walks (the joystick appears where you touch). Right thumb: hold the big button to attack (it aims by itself), tap the other for your special move, hold HELP next to a fallen friend. Keyboard: WASD or arrows, Space, Q, E.
- **How you win, score or lose:** Mudwhump's Keep: nine rooms and a boss, King Mudwhump. Goblin Ambush: one long fight. Stop every wave to win a room, then walk to the door together. The party only loses when everybody is down at the same time, and nobody ever loses what they earned.
- **What works now:** Two adventures with three difficulties, a boss, three classes, six kinds of monsters, a practice coach, saved heroes, easier-play settings, rooms for 1-5 phones with a 5-letter code (Trystero), helping fallen friends up, and coming back after a lost connection. `PLAYTEST.md` says what was really tested.
- **Files:** `settings.js` has the numbers to play with. `data/` lists heroes, monsters and rooms. `engine/` is the rules (no screen, no internet). `online/` is the messages and the host. `screen/` draws and listens to thumbs. `save.js` keeps heroes in this browser.
- **Tests:** `node games/gauntlet-party/tests/run.js`, or open `tests/index.html`. `tests/measure.js` plays the dungeon with robots and prints how hard and long it is. Run the tests after changing `engine/`, `data/` or `online/`.
- **When sharing a change:** raise every `?v=` number in `index.html`, so phones don't keep old files. If numbers or messages changed, raise `gameVersion` in `settings.js` too.
- **Online rules:** The host's phone runs the match. Friends send only the joystick and buttons. Names and looks are picked from lists and travel as numbers. If the host leaves, the adventure ends.
- **Known bugs:** None known. Not yet tried on real phones.
- **Coding ideas he has learned here:** None yet.
