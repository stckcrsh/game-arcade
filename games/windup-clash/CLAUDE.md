# Wind-Up Clash

The main rules are in the `CLAUDE.md` at the top of the workspace.

- **The idea:** A strategy game with wind-up toys, inspired by old toy-battle strategy games (an original design with its own toys and drawn art). Spend springs to send toys marching across 5 lanes. Every toy slowly unwinds and falls over when its spring runs out, so pick toys that can make it.
- **Controls:** 1–5 or tap a card to pick a toy. ↑ ↓ (or W S) to pick a lane and Space or Enter to launch, or just tap a lane. Space or tap to play again.
- **How you win, score or lose:** A toy that reaches the far side scores 1 point. First to `pointsToWin` (10) wins.
- **Toys:** Zippy Mouse (cheap, fast, weak), Shell Shover (tough, pushes enemies back), Punch Bot (big damage), Pop Bomb (blows up toys nearby, even your own), Chomp Rex (strong all-round, expensive).
- **Online play:** Uses the Trystero library, loaded from the jsDelivr CDN in `index.html` (version pinned to 0.27.0). A parent approved Trystero as an exception to the "no packages" and "no online multiplayer" rules, to test peer-to-peer play. It needs the internet. Players type the same room code. The computer with the smaller peer id is the host (Blue, left). The host runs all the rules and sends a snapshot 15 times a second. The guest (Red, right) only sends "launch this toy" and slides its toys toward the snapshot positions. `identity: "none"` lets two tabs on one computer be two players. The status line under the game shows the connection, ping and updates per second. An optional room password (Trystero's `password` setting) encrypts discovery, so only players who type the same password find each other; a 🔒 in the status line means one is in use. A wrong password doesn't show an error, the players just never connect. Passwords are never saved or put in links.
- **Also:** "Play the computer" mode works without the internet.
- **What works now:** Menu, room codes (`index.html?room=ABCD` fills one in), online host/guest, computer opponent, 5 toys, scoring, play again, friend leaving goes back to waiting.
- **Known bugs:** The two-player connection hasn't been fully tested yet on two real devices.
- **Coding ideas he has learned here:**
