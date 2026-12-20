---
name: new-game
description: Create a new web game in its own folder under games/ and get it running. Use when the kid wants to start, make or invent a new game, or describes a game that isn't in GAMES.md.
---

# Start a new game

Aim to have something moving on screen within a few minutes.

1. **Check `GAMES.md`.** If a similar game exists, ask whether he wants to keep working on that one or start fresh.
2. **Ask about the game**, one question at a time, skipping anything he already told you:
   - What do you control, and what do you do?
   - How do you win, score or lose?
   - What's it called? (Offer a few names if he's stuck. It can change later.)
3. **Create the folder.** Use a short lowercase name with hyphens, like `games/space-blaster/`. Never overwrite an existing folder. Copy everything from this skill's `template/` folder into it.
4. **Fill it in.** Replace every `GAME_NAME` in the copied files. Fill in the game's `CLAUDE.md`, and put his extra ideas in `IDEAS.md`.
5. **Add a row to `GAMES.md`** with the status `building`.
6. **Make it his.** Change the colors, the player and one simple thing to do, so it already feels like his idea. Leave the rest for later steps.
7. **Open it** with `Start-Process` and tell him the controls.
8. **Teach one thing.** Show him the settings at the top of `game.js` and invite him to change `playerSpeed`, save the file and refresh.
9. **Make a checkpoint** with the `save-game` skill, then ask what he wants to add first.
