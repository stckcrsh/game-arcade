# Shadow Fights

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A 3D ninja fighting game against the computer, on a round floating platform at night under the moon. Shadow themed. Coming next: shadow powers, then a character maker so players can make their own ninja.
- **Files:** `engine3d.js` (the tiny 3D drawing kit, copied from his other 3D games), `ninja3d.js` (draws a ninja from boxes and balls, using a `look` of colors; `alpha` makes it see-through), `game.js` (settings, controls, fighting, computer brain, health and energy bars), `powers.js` (shadow powers).
- **Controls:** Arrow keys or WASD to walk in any direction, Space to jump, F (or X) to punch, Q for Shadow Clone. Ninjas always face each other. On phones: drag on the left half to move, JUMP, PUNCH and CLONE buttons on the right. Enter or tap starts.
- **How you win, score or lose:** Best of 3 rounds. Win a round by knocking the health bar to zero, or by knocking them off the platform (ring out). Hurt ninjas fly farther when punched.
- **What works now:** Title screen, 3D arena, walking, jumping, punching, knockback, health bars, computer ninja, rounds with stars, ring outs. Shadow energy bar that fills by itself. Shadow Clone: a see-through purple copy that uses the computer brain to fight the enemy for a few seconds.
- **Known bugs:** none yet
- **Coding ideas he has learned here:**
