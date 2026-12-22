# Goofy Golf

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Touch-screen golf on tilted (isometric) floating islands, inspired by Kirby's Dream Course but with our own art. Goofy obstacles, and friends take turns by passing one phone. "Goofy Golf" is a working name; he hasn't picked one yet.
- **Controls:** Drag back anywhere and let go (slingshot). The button switches Roll and Hop. Keyboard: arrows aim and set power, space hits, H switches shot.
- **How you win, score or lose:** Fewest total shots wins. Splash costs 1 extra shot. The hole ends for you after 10 shots.
- **What works now:** 10 holes (Jelly Jam, Noodle Hill, Chicken Crossing, Noodle Party, Hopper Islands, Chicken Stairs, Zig Zag Snake, Roller Coaster, Sky Tower, Portal Panic), ramps and steps, jelly, noodle, chicken and portal obstacles (portals pair up by link letter A-D), 1-4 players, pass-the-phone screen, scorecard, player screen before the course with 20 icons and nicknames (also reachable between holes). Course builder from the menu: paint grass and water, make hills (Higher/Lower, up to tallestHill) and ramps (tap a ramp again to turn it), place the start, cup, jellies, noodles, chickens and portals (each two portals link up as a colored pair, up to 4 pairs), then test it. You must get it in the cup to get the ✅ that proves the hole is possible; any change takes the ✅ away. 💾 Save keeps builds in this browser's localStorage (box name goofyGolfBuilds); 📂 My builds (menu and builder) lists them to open again. Beating a saved build saves its ✅ by itself. Unsaved changes are lost if you leave the builder. 🏆 Leaderboard (menu and final scores): top leaderboardSize totals for the normal course, saved only in this browser (box name goofyGolfLeaderboard) with icon and nickname; scores from a course with a different number of holes are hidden. Nicknames are never sent anywhere; they are only stored in this browser for the leaderboard.
- **Files:** `holes.js` has the maps. `game.js` has the settings and everything else.
- **Known bugs:** none known. Not yet confirmed on a real phone.
- **Coding ideas he has learned here:**
