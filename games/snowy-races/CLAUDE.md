# Snowy Races

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** Snowboard down a 3D mountain and race computer riders. Win points for speed, stability and boosts.
- **Controls:** Left and right arrow keys steer. On a phone, touch and drag to slide toward your finger.
- **How you win, score or lose:** For now: ride as far as you can. Hitting a tree is a wipeout: you stop for a second and your speed resets.
- **What works now:** 3D! Camera rides behind the snowboarder down a sloped mountain with far-away mountains. Fewer trees (18), snow bumps with blue flags that throw you in the air (faster = higher, sqrt of speed), gravity, a shadow under you, arms up in the air, fly over trees when high enough. AIR TIME and best air shown. Snow lumps and red edge poles for detail. Detailed rider: board with tips and stripes, bindings, boots, knee patches, belt, jacket with race bib number 1, flapping scarf, arms that swing at the shoulder (up when flying), striped sleeves, mittens, hair, ears, goggles with strap, striped hat with pom-pom. Rider colors are settings at the top. Wipeouts, distance and speed on screen.
- **How it is built:** `engine3d.js` is the same tiny 3D kit as Make a Snowman and Monster Bash. The game keeps track of things in flat pixel spots; `pixelsPerStep` turns them into 3D steps when drawing. Two canvases: `world` for 3D, `game` on top for words.
- **Known bugs:** None yet. The browser once kept showing an old copy, so `index.html` adds `?v=4` to the script names; bump the number after big changes.
- **Coding ideas he has learned here:** The rider stays still and the trees move up, which makes it look like you go down.
