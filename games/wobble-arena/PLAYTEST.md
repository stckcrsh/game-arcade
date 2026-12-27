# Playtest report (first version, 2026-12-27)

## Checked by the automatic tests (34 tests)

- Wobble goes up from hits, fades to 0, and never removes a player. The same hit slides a steady fighter 87 steps and a very wobbly one 368.
- Someone being hit non-stop can still act 39% of the time.
- One owner when two people grab the same crate. A thrown crate hits once.
- Robots finish Orb Rush and Goblin Rush, with 2 and 4 players.
- Four pretend phones, with 60-110 ms of delay each way and 20% repeated messages, end up agreeing. Repeated, old, broken and faked messages change nothing.
- Leaving, host loss, a frozen host, a full room, different versions, and a rematch with nothing doubled.
- A new mode works with no engine changes.

## Checked in Chromium pretending to be phones, on one Mac

- 2, 3 and 4 separate browsers joined one room through real Trystero in 1-3 seconds and moved together: 60 frames a second, 20 updates a second, ping 0-2 ms. That is the same computer, so real phones will be slower.
- A second finger can press ACTION while the first holds the joystick. Canceling a touch or turning the phone lets go of the joystick.
- A guest leaving is noticed right away. A host leaving ends the match with a message.
- The game opens straight from the file and plays offline.

## Not checked yet

- Any real phone. iPhone Safari and Android Chrome are both untested.
- Real Wi-Fi, two different networks, or mobile data. Some networks block phone-to-phone connections, and we have no backup server (TURN) for that.
- A locked phone or an app switch in the middle of a match.
- Whether it is fun with people! All the numbers are first guesses.

## How to test with phones

1. Open the game on each phone. One presses **Play with friends**, then **Make a room**.
2. The others type the code and press **Join**, then **I'm ready!** The host presses **Start!**
3. During a match, tap the clock to see frames a second and ping. Write them down with the phone's name.
