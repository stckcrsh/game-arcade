# Playtest report

**No real phones and no real people have tried this yet.** Everything below comes from robots and from browsers pretending to be phones, all on one Mac.

## Checked by the automatic tests

Run `node games/gauntlet-party/tests/run.js`.

- Every monster warns before it hits, a dodging hero can get away, and somebody standing still gets hit.
- One tap is one attack. Holding repeats. Attack-by-itself only swings when something is close.
- Fallen heroes get up after 3 seconds of help, as many times as needed. The party loses only when everybody is down.
- Five pretend phones with 80-140 ms of delay and 20% repeated messages agree about the fight. A sixth is told the room is full.
- A phone that drops out keeps its hero for 20 seconds and can come back. One that never comes back can't stop the party from losing.
- Broken, old and cheating messages change nothing.

## Robots playing Mudwhump's Keep (checkpoint 3, before levels and gear)

"Family" robots dodge slowly and miss 4 out of 10 warnings. "Mashers" walk up and hold attack.

| Who | Difficulty | Wins | Minutes |
|---|---|---|---|
| 1 family Guardian / Ranger / Elementalist, level 1 | Cozy | 16, 11 and 11 of 16 | 5.4 to 7.4 |
| 3 family, level 1 | Cozy | 8 of 8 | 5.9 |
| 5 family, level 1 | Cozy | 6 of 6 | 6.2 |
| 3 family, level 4 | Brave | 7 of 8 | 6.5 |
| 3 mashers, level 1 | Cozy | 0 of 8 | |

Robots never stop to look around, so real people should take longer. The plan asks for 10 to 15 minutes. **Time a real run before making it longer.**

## Checked in real browsers (Chromium, phone size, one Mac)

- 2 and 5 separate browsers joined one room through real Trystero in 2-4 seconds: 60 pictures a second, 15 updates a second, everybody in the same place on every screen.
- Refreshing a friend's page in the middle of a fight and joining again gives the same hero back.
- When the host's page closes, everybody else is told, and can start over.
- Walking and attacking with two thumbs at once. Nothing stays stuck after letting go.

## Not checked

- Any real phone. iPhone Safari and Android Chrome are both untested.
- Real Wi-Fi, a car hotspot, mobile data, or two different networks. Some networks block phone-to-phone connections, and there is no backup (TURN) server.
- A connection that drops for a moment and heals by itself, like in a tunnel.
- Whether it is fun!
