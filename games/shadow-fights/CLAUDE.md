# Shadow Fights

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 3D ninja fighting game against the computer, on a round floating platform at night under the moon. Shadow themed. Coming next: shadow powers, then a character maker so players can make their own ninja.
- **Files:** `engine3d.js` (the tiny 3D drawing kit, copied from his other 3D games), `ninja3d.js` (draws a ninja from boxes and balls, using a `look` of colors; `alpha` makes it see-through), `game.js` (settings, controls, fighting, computer brain, health and energy bars), `powers.js` (shadow powers).
- **Controls:** Arrow keys or WASD to walk in any direction, Space to jump, F (or X) to punch. Keys 1-6 are shadow powers (Q also makes a clone). Ninjas always face each other. On phones: drag on the left half to move; JUMP, PUNCH and six emoji power buttons on the right. Enter or tap starts.
- **How you win, score or lose:** Best of 3 rounds. Win a round by knocking the health bar to zero, or by knocking them off the platform (ring out). Hurt ninjas fly farther when punched.
- **What works now:** Title screen, 3D arena, walking, jumping, punching, knockback, health bars, computer ninja, rounds with stars, ring outs. Shadow energy bar that fills by itself, and six shadow powers in `powers.js` (each has a key, emoji, cost and start function in `powerList`): 1 Shadow Clone (see-through copy that uses the computer brain), 2 Invisibility (the enemy loses track of you and wanders or goes after your clone; punching makes you visible), 3 Shadow Ball, 4 Shadow Dash (stops when it hits), 5 Shadow Beam (aimed where you face when it starts, you stand still), 6 Sneak Attack (become a puddle, slide behind the enemy, pop up and hit hard). All hits go through `hurt()` in game.js.
- **Practice coach (tutorial):** `coach.js` (loaded last in index.html) shows a yellow box with one lesson at a time; each lesson has words and a `done()` check (optional `start`, `when`). The lessons are at the bottom of `coach.js`. When finished or skipped (✕), localStorage remembers it (the save name is at the end of `startCoach`), so it only shows the first time.
- **Known bugs:** none yet
- **Coding ideas he has learned here:**
