# Make a Game

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A game where you make games and then play them. The menu has three kinds: Platformer, Maze, and Mix and Match. Platformer and Maze work so far.
- **Controls:** Editor: pick a tool button, then click or drag on the grid. Platformer: arrow keys or A/D to run, Up/W/Space to jump; phones get ◀ ⤒ ▶. Maze (3D, first person): left/right or A/D to turn, up/down or W/S to walk, Space to jump; phones get ◀ ▲ ▼ ⤒ ▶.
- **How you win, score or lose:** Platformer: touch a flag to win, grab coins for points, spikes or falling off send you back to the start. Maze: reach the 💎 treasure to win; invisible traps (only seen in the editor) send you back to the start unless you jump over them.
- **What works now:** Menu, platformer editor (block, spike, coin, flag, start, eraser, clear) and play mode, maze editor (wall, treasure, trap, start, eraser, clear) and 3D first-person play mode with jumping (raycasting in `maze3d.js`). Each game type saves its own level in the browser with localStorage.
- **Known bugs:**
- **Coding ideas he has learned here:**
