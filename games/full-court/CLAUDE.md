# Full Court

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** 3D full court basketball, 5 against 5, with friends online or against the computer. (He said "5 people on the court"; we made it 5 on each team, like real basketball. `playersPerTeam` changes it.) A separate game from Hoop Shot.
- **Controls:** Arrows steer, hold A to run (A alone runs to your hoop or to the ball). Hold S to shoot and let go in the green. D passes, steals, or calls for the ball from a computer teammate. On a screen: joystick, SHOOT and PASS buttons.
- **How you win, score or lose:** His rule: green always goes in, red always misses. Baskets are 2, or 3 from behind the line. The green part shrinks when you are far away or guarded (`greenZone`). 3 minute game; a tie goes to overtime, where the next basket wins.
- **What works now:** Computer players that attack, pass, guard, steal and rebound; shot meter, scoreboard, crowd, sounds, touch controls, online rooms for up to 10.
- **How it is built:** `game.js` has the settings and rules. `computer.js` is how computer players think. `controls.js` is keys, joystick, buttons and the meter. `court3d.js` draws the 3D world, `screens.js` the words and buttons, `sounds.js` the sounds, `online.js` the rooms, `main.js` the game loop (loads last). `engine3d.js` is the shared 3D kit. Bump the `?v=` numbers in `index.html` after changes.
- **Online:** Trystero, appId `game-workshop/full-court`. The host runs the rules and sends a snapshot 20 times a second; guests send only their buttons. The meter runs on your own device, so internet delay can't spoil a shot. `slots` says who is each player. Friends alternate teams, computers fill empty spots, and friends can join mid-game. If the host leaves, the room closes. The host's tab must stay visible or the game pauses.
- **Known bugs:** None known. Rooms were tested only with a pretend network, not real devices. Touch was tested only with pretend fingers.
- **Coding ideas he has learned here:** None yet.
