# Make a Game

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A game where you make games and then play them. The menu has three kinds: Platformer, Maze, and Mix and Match. All three work. Mix and Match lives in `mixmatch.js` (loaded after `game.js`).
- **Controls:** Editor: pick a tool button, then click or drag on the grid. Platformer: arrow keys or A/D to run, Up/W/Space to jump; phones get ◀ ⤒ ▶. Maze (3D, first person): left/right or A/D to turn, up/down or W/S to walk, Space to jump; phones get ◀ ▲ ▼ ⤒ ▶. Mix and Match: pick buttons in each row, then arrow keys or WASD to move; phones get ◀ ▲ ▼ ▶.
- **How you win, score or lose:** Platformer: touch a flag to win, grab coins for points, spikes or falling off send you back to the start. Maze: reach the 💎 treasure to win. Both games have 5 invisible traps (only seen in the editor, code in `traps.js`): 🕳️ hole (back to start), 🌀 spin (maze: twirls you; platformer: swaps left and right), 🟫 mud (slow), ✨ zap (teleport to a random empty square), 🌑 dark (lights out except a glow). In the maze you can jump over traps. Mix and Match: 3 hearts; goal is catch 10 stars, survive 30 seconds, or reach the flag.
- **What works now:** Menu, platformer editor (block, spike, coin, flag, start, eraser, clear) and play mode, maze editor (wall, treasure, start, eraser, clear), 5 trap tools in both editors, and 3D first-person play mode with jumping and a mini-map (`showMap` setting turns it off; it hides during dark traps and never shows traps) (raycasting in `maze3d.js`). Mix and Match picker (hero, goal, enemy: ghosts chase through walls / bees bounce / meteors fall / all at once / none, walls: none / random walls / walls + a locked room on the right (flag inside, or a bonus heart) with a key on the left half, world: space/forest/lava/beach) with a preview, then play. Each game type saves its own level in the browser with localStorage.
- **Known bugs:**
- **Coding ideas he has learned here:**
