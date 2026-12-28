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
