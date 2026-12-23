# Jingle Bakery

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 3D Christmas cookie bakery tycoon. You're an elf baker: bake cookies, sell them for coins, and grow your bakery bigger forever.
- **Controls:** Arrow keys, or touch and drag like a joystick, to walk the elf. Click or tap the shop buttons at the bottom to buy. The ↺ button (top right) starts a new bakery after asking.
- **How you win, score or lose:** No ending. Earn coins and keep growing the bakery.
- **What works now:** A cozy 3D bakery room with a wooden floor, twinkly lights, a Christmas tree with presents, a red counter and a snowman customer. Ovens bake a cookie every few seconds (green bar above each). Walk to ovens to pick up cookies (carry up to 3), walk to the counter to sell them, and "+5" floats up. Shop: buy up to 5 ovens (price doubles each time), hire up to 5 helper elves (blue coats, colored hats) that carry cookies from ovens to the counter by themselves, and learn new cookie recipes (Chocolate Chip, Gingerbread, Candy Cane, Snowflake Sugar, Golden Star). Ovens always bake the best recipe you know. Everything is saved in the browser (localStorage).
- **How it is built:** `engine3d.js` is the same tiny 3D kit as the other 3D games (do not change it). `cookies.js` has the list of cookie kinds and draws cookies. `game.js` has the room, ovens, counter, your elf and drawing. `helpers.js` has the helper elves: each one picks an oven nobody else claimed, waits for its cookie, and walks it to the counter. `shop.js` has prices, buying, saving and loading, and starts the game loop (it loads last, so every file is ready). Spots are x (left/right) and z (back/front) in steps.
- **Known bugs:** None yet.
- **Coding ideas he has learned here:** settings at the top of `game.js`; x, y, z in 3D.
