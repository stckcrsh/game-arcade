# Sandbox Game

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A giant 3D city where you are a person. Everything is physics-based: things fall, bounce, roll and push each other. His own sandbox city, not a copy of any other game.
- **Controls:** Arrows or WASD to walk and turn, Space to jump (press again in the air for a backflip), E to get in or out of a car, or to buy at a shop stand. Number keys 1-6 eat food or hold a blaster, hold F to shoot. Driving: Up = gas, Down = brake and reverse, Space = honk. Phone: drag anywhere to walk or drive, tap JUMP/HONK, CAR/OUT/BUY, SHOOT, and the inventory slots.
- **How you win, score or lose:** No goal yet. It's a sandbox. You do have health and food: food goes down over time, and getting thrown hurts. Faint at 0 health and you wake up in the start park.
- **Files:**
  - `game.js`: settings at the top, controls, physics, camera, screen words, game loop
  - `city.js`: building the city (buildings, parks, street things) and drawing it
  - `people.js`: drawing people, people walking on sidewalks, pigeons, sky birds
  - `traffic.js`: cars that drive, turn at crossings, stop at red lights and for the player
  - `driving.js`: getting in and out of cars (E key or CAR button), driving, honking, cars you left behind
  - `insides.js`: hollow ground floors you walk into: shop, café, arcade or lobby, each with a worker who says hello
  - `backpack.js`: health and food bars, coins, the inventory, buying at shop stands, toy blasters and their shots, paint splats
  - `carshop.js`: the car models (classic, truck, sports, super, diamond: speed, pickup, seat, price, colors), drawing the new cars, car shop decorations, buying a car, the free diamond car that shows up
  - `races.js`: the list of races at the top (corners, time, coins), gates, countdown, timer, arrow, best times, rival racers
  - `police.js`: wanted stars, police cars that chase you along the roads, getting busted, escaping, the siren
  - `ragdoll.js`: floppy people (walkers and you) who fly, lie down, then get back up
  - `boom.js`: explosions, TNT barrels, breaking things, burning car wrecks, hydrant water spouts
  - `engine3d.js`: the shared tiny 3D drawing kit (same as the other 3D games)
- **What works now:**
  - A 14x14-block city with taller buildings downtown. Building styles: glass skyscrapers, brick (with fire escapes), plain. Balconies, shop fronts with signs and striped awnings, rooftop machines, rooftop gardens, helipads on the tallest.
  - Street stuff: lamps, traffic lights that change, crosswalks, hydrants, trash cans, mailboxes, puddles, potholes, manholes, parked cars. Parks have bus stops, fences, bushes, benches, ponds with ducks, an ice cream kiosk.
  - Living city: 30 traffic cars with brake lights, 120 walkers who hop and say things when bumped, pigeons that fly off when you get close, birds circling in the sky.
  - Physics: 70 soccer, basket and beach balls. Light balls fly, heavy ones barely move. Moving cars shove balls. You can stand on things, even balls and cars.
  - A detailed person with knees, elbows, a face that blinks, and color settings plus `wearCap`.
  - Every building with a door has a real room on the ground floor (walls with a door gap, floors above as one solid starting at the ceiling). Shops, cafés, arcades and lobbies. You can see in through the shop windows.
  - Any car can be driven: parked, traffic, or ones you left. Crashes bounce you back, balls get shoved, people say "Whoa!", traffic stops behind cars you leave in the road.
  - Crashes: fast cars send people flying as ragdolls and smash lamps, hydrants, trash cans, benches and fences. TNT barrels in parks blow up when touched and chain to nearby barrels and cars. Ramming a car hard makes it explode into a burning wreck. TNT comes back after `tntComesBack` seconds. Settings: `blastSize`, `breakSpeed`, `ramSpeed`, `ragdollBounce`, `lieDownTime`.
  - New cars: pickup trucks and sports cars drive in traffic and park on streets. Car shops (blue sign with a little car on top) have 4 cars turning on platforms: Pickup Truck 40, Sports Car 80, Super Car 160 (glows underneath, top speed 45), Diamond Speedster 500 (his "diamond lambo": see-through shimmering diamond, twinkling sparkles, a sparkle trail when fast, top speed 65, on a glowing platform). A free Diamond Speedster also shows up parked on a random street (first after 20 s, then every `diamondEvery` seconds, one at a time) with a sparkly beam and a "Free Diamond Speedster! Nm" label. Taking it gives no wanted stars and it becomes yours (`owned`). A bought car parks outside the shop and never blows up (`owned`).
  - Races: 3 race starts (checkered square with a golden beam). Drive a car onto one: 3-2-1-GO, follow the arrow through the glowing gates before time runs out. Quick Lap 60 coins, Downtown Dash 150, Big City Tour 400. Best times are saved with localStorage. Rival racers (Zippy, Turbo, Blaze in races.js `rivalDrivers`, each with a `skill`) line up beside you and drive gate to gate, slowing for corners. They pass through traffic and solids, but your car bumps them. Your place shows on screen; prizes: 1st all the coins, 2nd half, 3rd a quarter, 4th a tenth. Settings: `rivalCount` (0 = race the clock with the time limit instead), `rivalSpeed`.
  - Police: stealing a car (traffic or parked, not your own) or blowing up a car or TNT near you gives a wanted star (up to 5, shown top right). Police cars (one per star, up to `maxPolice`) drive crossing to crossing towards you, then straight at you when close, with flashing lights and a wee-woo siren. Explosions make them spin round, dizzy; they never blow up. Stay close and slow for 1.5 s and you get BUSTED: pay `bustFine` coins per star, kicked out of the car. Out of sight (over 45 away, or inside a shop) for `escapeTime` seconds loses a star. Fainting clears stars. Settings: `policeOn`, `policeSpeed`, `maxPolice`, `escapeTime`, `bustFine`.
  - Shops: food markets (green sign: fridge, fruit crates, menu board) sell apple, sandwich, pizza, juice. Blaster shops (orange sign: targets, wall racks, dart barrels) sell cartoon toy blasters: Foam (knocks people over), Splat (paints shirts and the ground), Mega (big foam ball), Rocket (a firework that explodes). Blaster shops have a giant blaster on the sign, food shops a giant apple. Price tags float over the stands. 60 gold coins on sidewalks pop up somewhere new when grabbed. Smashing things earns coins, bigger things more (`smashCoins` in boom.js: trash 2 up to traffic light 10, TNT 5, cars 20; not your own car). "+N" numbers float up. Settings: `startCoins`, `coinsInCity`, `coinValue`, `hungerSpeed`, `healSpeed`, `starveHurt`, `backpackSlots`. `doubleJump` and `flipTime` control the backflip.
- **Speed:** each frame draws about 3,500 to 5,000 shapes. Small things only draw within `detailDistance`, the tiniest within `closeDistance` (60% of it). The frames-per-second counter shows if it gets slow. Check speed after adding lots of detail.
- **Known bugs:** Cars that turn at the same crossing can overlap for a moment. Only the ground floor can be entered (the lobby worker jokes that the elevator is broken).
- **Coding ideas he has learned here:** settings at the top; drawing detail only up close (level of detail); frames per second.
