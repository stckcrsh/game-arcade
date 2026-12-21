# Periscope Putt

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** 3D mini golf on a phone, but you don't know where your ball is. Lay the phone flat for a top-down map: place a pink "guess" ball where you think you are and pull back from it to shoot. Stand the phone up to look out of a periscope on top of the real ball and spin around to work out where you are.
- **Controls:** Map view: tap to place your guess (drag to move it), then touch your guess and pull back like a slingshot to shoot. Periscope view: turn your body with the phone, or drag left/right, or ← → keys. Switch views by tilting the phone, or the button at the bottom, or Space.
- **How you win, score or lose:** Get the real ball in the cup in as few shots as you can. Each shot is done to BOTH balls, so if your guess was right they roll the same way.
- **What works now:** One hole with four colored walls (red top, blue right, yellow bottom, purple left), two brown blocks, cup and flag. Landmarks outside: red barn top left, blue tower right, purple dome lower right, two trees, giant orange cone at the bottom. Real ball starts in a random spot in the bottom half. Shown at the end. `showRealBall` setting is a cheat mode.
- **How it is built:** `engine3d.js` is the same tiny 3D kit as Snowy Races. The game keeps balls in flat x/z spots on the grass (smaller z = nearer the top of the map). Two canvases: `world` for 3D, `game` on top for words, aim line and the periscope ring. Phone tilt comes from the `deviceorientation` event: `beta` over 55 means standing up, under 30 means flat. The periscope turn is compass now minus compass when last flat, so looking straight ahead points to the top of the map. iPhones need a tap before they share tilt (`askForTilt`). Tilt needs a real web address (https), so test it after sharing.
- **Known bugs:** None known yet. Turning the phone sideways (landscape) while in periscope may confuse the compass.
- **Coding ideas he has learned here:**
