# Sandbox Game

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A giant 3D city where you are a person. Everything is physics-based: things fall, bounce, roll and push each other. His own sandbox city, not a copy of any other game.
- **Controls:** Arrows or WASD to walk and turn, Space to jump. Phone: drag anywhere to walk and turn, tap JUMP.
- **How you win, score or lose:** No goal yet. It's a sandbox: explore and mess around.
- **Files:**
  - `game.js`: settings at the top, controls, physics, camera, screen words, game loop
  - `city.js`: building the city (buildings, parks, street things) and drawing it
  - `people.js`: drawing people, people walking on sidewalks, pigeons, sky birds
  - `traffic.js`: cars that drive, turn at crossings, stop at red lights and for the player
  - `engine3d.js`: the shared tiny 3D drawing kit (same as the other 3D games)
- **What works now:**
  - A 14x14-block city with taller buildings downtown. Building styles: glass skyscrapers, brick (with fire escapes), plain. Balconies, shop fronts with signs and striped awnings, rooftop machines, rooftop gardens, helipads on the tallest.
  - Street stuff: lamps, traffic lights that change, crosswalks, hydrants, trash cans, mailboxes, puddles, potholes, manholes, parked cars. Parks have bus stops, fences, bushes, benches, ponds with ducks, an ice cream kiosk.
  - Living city: 30 traffic cars with brake lights, 120 walkers who hop and say things when bumped, pigeons that fly off when you get close, birds circling in the sky.
  - Physics: 70 soccer, basket and beach balls. Light balls fly, heavy ones barely move. Moving cars shove balls. You can stand on things, even balls and cars.
  - A detailed person with knees, elbows, a face that blinks, and color settings plus `wearCap`.
- **Speed:** each frame draws about 2,000 to 3,500 shapes. Small things only draw within `detailDistance`, the tiniest within `closeDistance` (60% of it). The frames-per-second counter shows if it gets slow. Check speed after adding lots of detail.
- **Known bugs:** The camera can go inside a building when you walk with your back to a wall. Cars that turn at the same crossing can overlap for a moment.
- **Coding ideas he has learned here:** settings at the top; drawing detail only up close (level of detail); frames per second.
