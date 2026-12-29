# Gauntlet Party

The main rules are in the `CLAUDE.md` at the top of the workspace. A parent started this game from a written plan, to play with the family in the car on up to 5 phones.

- **The idea:** A top-down dungeon adventure for 1-5 friends. Everybody helps each other, nobody loses anything, and heroes keep growing.
- **Controls:** Left thumb walks (the joystick appears where you touch). Right thumb: hold the big button to attack (it aims by itself), tap the other for your special move, hold HELP next to a fallen friend. Keyboard: WASD or arrows, Space, Q, E.
- **How you win, score or lose:** Mudwhump's Keep is nine rooms and a boss, King Mudwhump. Goblin Ambush is one long fight. Stop every wave, then walk to the door together. The party loses only when everybody is down at the same time. Nobody ever loses XP, coins or gear.
- **What works now:** 1-5 phones with a 5-letter room code (Trystero), helping fallen friends up, coming back after a lost connection, two adventures with three difficulties, three classes, levels 1-10, a talent at level 5, 22 items in five places (9 with special effects), upgrading and selling, saved heroes, easier-play settings, and a practice coach. `PLAYTEST.md` says what was really tested.
- **Files:** `settings.js` has the numbers to play with. `data/` lists heroes, talents, monsters, rooms and items. `engine/` is the rules (no screen, no internet). `online/` is the messages and the host. `screen/` draws and listens to thumbs. `save.js` keeps heroes in this browser. `ARCHITECTURE.md` explains how they fit.
- **Look:** Bright, silly pixel art, never dark or scary. `images/` has sprite sheets made with PixelLab, plus a few drawn by hand. `screen/art.js` loads them. Hero sheets have three parts: the picture, then clothes in gray, then skin in gray, so the game can repaint them in the player's colors. Tiny things (heart, bomb, gift, arrow) are letter pictures in `screen/art.js` that he can change himself. If a picture changes, raise `artVersion` in `screen/art.js` and the `?v=` on the two pictures in `style.css`. Red warning circles must stay easy to see on every floor.
- **Tests:** `node games/gauntlet-party/tests/run.js`, or open `tests/index.html`. `tests/measure.js` plays the dungeon with robots and prints how hard and long it is, and `tests/career.js` plays many adventures in a row with levels and gear. Run the tests after changing `engine/`, `data/` or `online/`.
- **When sharing a change:** raise every `?v=` number in `index.html`, so phones don't keep old files. If numbers or messages changed, raise `gameVersion` in `settings.js` too.
- **Online rules:** The host's phone runs the match. Friends send only the joystick and buttons. Names and looks are picked from lists and travel as numbers. If the host leaves, the adventure ends, and everybody keeps what they earned.
- **Known bugs:** None known. Not yet tried on real phones.
- **Coding ideas he has learned here:** None yet.
