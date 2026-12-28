# Crazy Trivia

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A trivia game for 3-10 family members sharing one screen. Easy, medium and hard questions let little kids and grown-ups play together.
- **Controls:** Click or tap. Keys 1-4 pick an answer; Tab and Enter work on every button.
- **How you win, score or lose:** On your turn pick a level and get a surprise topic (easy 1, medium 2, hard 3 points). If you miss, the first person to shout can steal for 1 point. Most points after the boss question wins; ties share the win.
- **What works now:** 3-10 players, nicknames (never saved), 2/3/5 rounds, 9 modes, 309 questions, timers, stealing, final scores, sounds, game show look with confetti.
- **Two ways to play:** Share one screen (3-10 players, works offline, with stealing), or use our own devices with a room code (2-10 players, Trystero). Online, one player picks and everybody answers at the same time; everyone who is right gets the points. There is no stealing online.
- **Online rules:** `online.js`. The host runs the game and sends the state; others send only moves (`look`, `group`, `pick`, `card`, `answer`). Questions travel as numbers, so everyone needs the same `questions.js`. Typed names are never sent: online players pick a character and a silly word (like Turbo Dragon), which travel as numbers. People can join late, and turns skip anyone who left. If the host leaves, the game stops.
- **Modes:** `modes.js` has the list of modes, their questions and special rules: Classic, True or False, Who Would Win?, Emoji Puzzles, Hot Streak (`streak`), Double Finish (`doubleLast`), Speed Race (`speed`), Spin the Wheel (`wheel`) and Power Cards (`cards`). All work on one screen and online. Modes with two answers have no stealing, because a miss gives away the answer.
- **New mode rules:** `extras.js`. Speed Race: a right answer within `speedSeconds` earns `speedBonus` more. Spin the Wheel: `wheelSpaces` picks the level and how many times the points. Power Cards: each player has Snip, Double and Second Try once per game; `cardsUsed` remembers which question each was used on. Stealers and boss fighters don't get cards, bonuses or the wheel.
- **Leaving a room** reloads the page on purpose: joining the same room twice from one page sometimes got stuck.
- **Characters:** `characters.js` has 30 emoji characters and the silly words. Two players can't have the same one. On one screen, tap a face to change it and type any nickname. Online, the choice is saved in that browser with `localStorage`.
- **Kids and grown-ups:** asked right before each game. Grown-ups get the next level up (`grownUpLevels` in `game.js`); their Hard is the `expert` list. Online, each player says it on their own device and gets their own question on the same topic. It is never saved.
- **Boss question:** `boss.js`. After the last round the leader (or everyone tied for first) gets one Hard question (Expert for grown-ups): +5 if right, -3 if wrong (`bossPrize`, `bossPenalty`). Online, everyone else watches. No boss if nobody has points.
- **Files:** `questions.js` has the questions (right answer first), `game.js` has the settings and rules, `style.css` has the looks.
- **Known bugs:** Now and then a player gets stuck on "Looking for room". Leave, then Join again fixes it (the code is remembered).
- **Coding ideas he has learned here:** None yet.
