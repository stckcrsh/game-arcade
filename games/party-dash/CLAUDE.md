# Party Dash

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A party board game for 2-4 players, inspired by party board games but with our own art. Everyone has their own game controller. Roll a dice and hop that many spaces around a huge looping map that the camera follows.
- **Controls:** A on your own controller rolls the dice (player 1 = first controller, player 2 = second...). Space, Enter or a tap also rolls for whoever's turn it is. Menu: left/right (d-pad, stick, arrow keys, or tap the sides) picks 2-4 players, A starts.
- **How you win, score or lose:** Blue space +blueCoins, red space -redCoins. Stop exactly on the star block with starCost coins to buy a ⭐ (you only get it by landing, not passing). Then the star block moves. After `rounds` rounds, most stars wins; a tie goes to most coins.
- **What works now:** Menu, ~70-space loop made from `mapCorners`, trees, camera that follows, spinning dice, hop animation, coins, star block, scoreboard with 🎮 when a controller is found, winner screen.
- **Files:** everything is in `game.js`. Settings are at the top.
- **Known bugs:** none known. Not yet tested with real controllers.
- **Coding ideas he has learned here:**
