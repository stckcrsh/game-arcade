---
name: save-game
description: Save a checkpoint of the current game so the kid can return to it later. Use when they say save, checkpoint or "keep this", or after a new feature works.
---

# Save a checkpoint

A checkpoint is a Git commit. Call it a checkpoint when talking to him. It stays on this computer; nothing goes online.

1. If `git` isn't available or this folder isn't a Git repository, say checkpoints need a parent to finish `PARENT-SETUP.md`. Say plainly that no checkpoint was made. His files are still on the computer.
2. Work out which game this is. Update its `CLAUDE.md` and `IDEAS.md` if they're out of date.
3. Run `git status --short`. Check that nothing personal or secret is being saved.
4. Ask for a few words about what's new, or suggest some. Keep personal details out; messages become public if the games are shared.
5. Stage the game's folder, plus `GAMES.md` if it changed: `git add -- "games/<folder>" GAMES.md`
6. Commit with a message like `space-blaster: added lasers`.
7. Check that it worked, then tell him what was saved. If there was nothing new, say so.

Never push from this skill.
