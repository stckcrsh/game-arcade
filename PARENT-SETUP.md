# Parent setup

Making and playing games works right away. Checkpoints need part 1. Sharing online needs parts 1 and 2.

Claude can walk you through this: say "I'm the parent, help me finish PARENT-SETUP.md".

## 1. Checkpoints (Git)

1. Install Git: `winget install --id Git.Git -e`, then restart VS Code.
2. In this folder, run the commands below. The name and email are attached to every checkpoint and become public if you share, so use a made-up name. If you plan to do part 2, create the GitHub account first and use its private `noreply` address, found under GitHub Settings > Emails.

```powershell
git init -b main
git config user.name "Game Maker"
git config user.email "YOUR-NOREPLY-ADDRESS"
git add .
git commit -m "Set up the game workshop"
```

## 2. Sharing (GitHub Pages, free)

1. Create a GitHub account in **your** name. GitHub requires users to be at least 13. The username appears in every game link, so leave out your family name.
2. Create an empty **public** repository. Its name is in the link too, so something like `game-arcade` is better than a child's name.
3. Connect this folder and upload it. A browser window will ask you to sign in.

```powershell
git remote add origin https://github.com/NAME/REPO.git
git push -u origin main
```

4. On GitHub, open the repository's Settings > Pages. Choose "Deploy from a branch", then `main` and `/ (root)`.
5. After a few minutes the arcade is at `https://NAME.github.io/REPO/`.

## Good to know

- **Everything in this folder becomes public**, including unfinished games, notes and old versions.
- Claude is told to get your OK before each upload, and the project settings ask for approval on `git push`. These are reminders, not a lock: after you sign in, anyone using this computer account could upload.
- Friends each play on their own device. Playing together live over the internet needs a server, which this setup doesn't have.
