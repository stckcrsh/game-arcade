---
name: go-back
description: Return one game to an earlier checkpoint without losing anything. Use when the kid says they broke the game, wants to undo, or wants an older version back.
---

# Go back to a checkpoint

1. If it's one small bug, offer to fix it first. Fixing is often quicker and he keeps his work.
2. Work out which game this is. If Git isn't set up, say there are no checkpoints and help fix the problem instead.
3. Show the last few checkpoints as a simple numbered list with times: `git log -8 --format="%h | %ar | %s" -- "games/<folder>"`. Let him pick.
4. **Save the current version first**, even if it's broken, so he can change his mind. Stage only `games/<folder>` and commit it as `<folder>: before going back`. Skip this if nothing changed. If the commit fails, stop.
5. Restore only that game: `git restore --source=<checkpoint> --staged --worktree -- "games/<folder>"`
6. Commit it as `<folder>: went back to "<old message>"`. Skip this if nothing changed.
7. Open the game and ask if it's the version he wanted. Tell him the other version is saved too.

Never use `git reset --hard`, `git clean`, or anything else that throws away work or history.
