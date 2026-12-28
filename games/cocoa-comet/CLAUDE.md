# Cocoa Comet

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Drive your own Christmas train, give the riders hot chocolate, and use the coins to build an amazing station. He was inspired by a Christmas train movie, but this is its own game: keep our own train, name, riders and music, and don't copy the movie's train, characters, story or songs.
- **Controls:** 1, 2, 3 (or the buttons) pick a topping. Tap a rider with a bubble, or left/right arrows and Space, to serve. R (or tap the engine) refills the tray, T toots. At the station: Space = All aboard, B = Build, P = Paint. Every key also has a button.
- **How you win, score or lose:** You can't lose. Quick cocoa earns bigger tips; chilly riders (🥶) pay the smallest tip. The right topping pays extra; the wrong one only pays the smallest tip. Every thing built adds 1 coin to each good tip. The goal is to build all 8 things and own the longest train.
- **What works now:** 45 second rides through Snowy Hills, Glimmer Cave and Sugarpuff Forest; 3 toppings; 6 animal riders in 3 cars, plus 2 more cars to buy (5 cars, 10 riders); a tray of 4 mugs, arriving at the station, 8 things to build, 5 paint jobs, sounds made from beeps. Coins, buildings, paint and extra cars are saved in the browser (`cocoa-comet-save`).
- **How it is built:** `engine3d.js` is the same tiny 3D kit as Make a Snowman. `train.js` draws the train and riders (and adds a "drum" shape). `station.js` has the build list, prices and a drawing for each thing. `toppings.js` has the toppings and their pictures. `places.js` has the places and their scenery; `placeAt(x)` says which place each spot belongs to, so new places slide in from the side. `game.js` has settings, rules, controls and words. The train stays still and the world slides past it (`traveled`, `stationSpot`).
- **Known bugs:** none yet
- **Coding ideas he has learned here:** settings at the top of `game.js`
