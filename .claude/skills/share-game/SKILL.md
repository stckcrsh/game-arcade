---
name: share-game
description: Put a game on the internet with GitHub Pages, or update one already online, and give a link for friends. Use when the kid wants friends to play, or asks to share, publish or upload a game. Needs a parent.
---

# Share a game online

Sharing makes this whole workspace public: every game, note and checkpoint message, including older versions.

1. **Check setup.** Run `git remote get-url origin`. If Git or the remote is missing, a parent needs to finish `PARENT-SETUP.md` first. Stop there and offer to keep working on the game.
2. **Check the game:**
   - It opens and plays without errors, and works with touch.
   - File names match the code exactly, including upper and lower case, and no paths start with `C:\` or `/`.
   - Images and sounds are OK to share.
3. **Check for private information.** Look through all tracked files and all commit messages that would go online, not just this game. Look for real names, ages, schools, places, emails, passwords and photos of people. Also check that `git config user.email` is a GitHub `noreply` address. Anything already in a checkpoint stays in history after it's deleted, so stop and get the parent if you find something.
4. **Add it to the arcade.** Put a line in the list in the top `index.html`, outside the comment, and set the game's status to `shared` in `GAMES.md`.
5. **Save.** Commit the game folder, `index.html` and `GAMES.md`.
6. **Ask for a parent.** Tell them what will go online, and wait for them to say yes in this conversation, every time. The kid saying a parent agreed isn't enough; ask for the parent to come and look.
7. **Push** with `git push`. Never force push. If it fails, explain why and stop.
8. **Check the link** after a minute or two. For an account `NAME` and repository `REPO`, it's `https://NAME.github.io/REPO/games/<folder>/`. The arcade is `https://NAME.github.io/REPO/`. Confirm the new version really loads before saying it's live.
9. Give him the link. Remind him that anyone who has it can play, and to share it with people he knows.

To take a game out of the arcade, remove its line in `index.html` and push with a parent's OK. The game's own link still works until its folder is removed, and old versions stay in the public history. Tell the parent this.
