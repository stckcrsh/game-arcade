# Party Dash

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A party board game for 2-4 players, inspired by party board games but with our own art. Everyone has their own game controller. Roll a dice and hop that many spaces around a huge looping map that the camera follows.
- **Controls:** A on your own controller rolls the dice (player 1 = first controller, player 2 = second...). Space, Enter or a tap also rolls for whoever's turn it is. At a fork: left/right (d-pad, stick or arrow keys) picks a way, A goes; or tap an arrow. Menu: left/right (or tap the sides) picks 2-4 players, A starts.
- **How you win, score or lose:** Blue space +blueCoins, red space -redCoins. Stop exactly on a star block with starCost coins to buy a ⭐ (his rule: only by landing, not passing). Then that star block moves. There are `starBlockCount` star blocks at once. After `rounds` rounds, most stars wins; a tie goes to most coins.
- **Balance:** With 1 star block and 3 coins per blue, a fast computer test of 20 games bought only 1 star in total. The current numbers (8 blocks, 6 coins per blue, 15 rounds) gave about 2 stars a game.
- **What works now:** Menu, a ~70-space main loop made from `mapCorners`, plus `sidePaths` that leave and rejoin it at purple 🪧 fork spaces: 👻 Spooky Shortcut (short, every 2nd space red, dark forest with ghosts and a bat) and 🏖️ Treasure Beach (longer, all blue, sand and ocean waves). Each space has a `next` list; a fork has two. Scenery: mountains, a lake with ducks, a village, trees, flowers, wooden signs. Shadows, a camera that follows, a mini-map with stars and players, spinning dice, hop animation, scoreboard with 🎮 when a controller is found, winner screen.
- **Files:** everything is in `game.js`. Settings are at the top.
- **Known bugs:** none known. Not yet tested with real controllers.
- **Coding ideas he has learned here:**
