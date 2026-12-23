# Jingle Bakery

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 3D Christmas cookie bakery tycoon. You're an elf baker: bake cookies, sell them for coins, and grow your bakery bigger forever.
- **Controls:** Arrow keys, or touch and drag like a joystick, to walk the elf. Click or tap the shop buttons at the bottom to buy. The ↺ button (top right) starts a new bakery after asking.
- **How you win, score or lose:** No ending. Earn coins and keep growing the bakery.
- **What works now:** A cozy 3D bakery with a wooden floor, twinkly lights and a Christmas tree, and snow outside the front. The bakery is made of sections side by side, one per cookie you know (Chocolate Chip, Gingerbread, Candy Cane, Snowflake Sugar, Golden Star). Each section has a big cookie sign on the wall, up to 3 ovens that bake that cookie, and its own counter; candy cane poles split the sections. Every cookie keeps being made. Customers (snowmen, waddling penguins, kids in coats) walk in from the snow, line up at each counter (up to 4), buy one cookie each and walk away holding it. You carry up to 3 cookies. Shop: Oven (for the section you stand in), Helper (up to 8 helper elves that carry cookies and serve customers), and the next cookie shop (adds a new section with one oven; the camera follows you there). Prices grow 1.7x each time. Everything is saved in the browser (localStorage).
- **How it is built:** `engine3d.js` is the same tiny 3D kit as the other 3D games (do not change it). `cookies.js` has the list of cookie kinds and draws cookies. `game.js` has sections, ovens, counters, your elf, the camera and drawing the room. `customers.js` has customers: lines, walking in and out, `serveCustomer`, and how each kind is drawn. `helpers.js` has the helper elves: each picks an oven nobody else claimed, waits for its cookie, and serves it at the closest counter. `shop.js` has prices, buying, saving and loading, and starts the game loop (it loads last, so every file is ready). Section n is centered at x = n * 14.
- **Known bugs:** None yet.
- **Coding ideas he has learned here:** settings at the top of `game.js`; x, y, z in 3D.
