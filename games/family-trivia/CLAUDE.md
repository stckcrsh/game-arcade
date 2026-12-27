# Family Brain Battle

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A trivia game for 3-10 family members sharing one screen. Easy, medium and hard questions let little kids and grown-ups play together.
- **Controls:** Click or tap. Keys 1-4 pick an answer; Tab and Enter work on every button.
- **How you win, score or lose:** On your turn pick a topic and level (easy 1, medium 2, hard 3 points). If you miss, the first person to shout can steal for 1 point. Most points after all the rounds wins; ties share the win.
- **What works now:** 3-10 players, nicknames (never saved), 2/3/5 rounds, 6 topics, 108 questions, timers, stealing, final scores, sounds, game show look with confetti.
- **Two ways to play:** Share one screen (3-10 players, works offline, with stealing), or use our own devices with a room code (2-10 players, Trystero). Online, one player picks and everybody answers at the same time; everyone who is right gets the points. There is no stealing online.
- **Online rules:** `online.js`. The host runs the game and sends the state; others send only `pick` and `answer` moves. Questions travel as numbers, so everyone needs the same `questions.js`. Players are animals; names are never sent. People can join late, and turns skip anyone who left. If the host leaves, the game stops.
- **Files:** `questions.js` has the questions (right answer first), `game.js` has the settings and rules, `style.css` has the looks.
- **Known bugs:** None known.
- **Coding ideas he has learned here:** None yet.
