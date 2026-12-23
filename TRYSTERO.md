# Online multiplayer with Trystero

A parent approved Trystero for online multiplayer in this workshop. This file explains what it is, how our games use it, and where to find its documentation. The short rules are in the top `CLAUDE.md`, under "Online multiplayer". The working example is `games/windup-clash/`.

## What Trystero is

Trystero lets two browsers connect straight to each other (peer-to-peer, using WebRTC), so no game server is needed. To find each other, the browsers briefly swap connection info through free public relay servers. That step is called "signaling," and Trystero encrypts it. After that, game messages go directly from one browser to the other.

- Website and live demo: https://trystero.dev
- Source code and README: https://github.com/dmotz/trystero
- License: MIT (free to use)

## Documentation

The guides are on GitHub in the `docs` folder. Read the API reference before writing code, because Trystero changed a lot in version 0.27.

| Guide | Link |
|---|---|
| Full API reference | https://github.com/dmotz/trystero/blob/main/docs/api.md |
| Actions (sending messages) | https://github.com/dmotz/trystero/blob/main/docs/actions.md |
| Shared and per-player state | https://github.com/dmotz/trystero/blob/main/docs/state.md |
| Identity, passwords, room size | https://github.com/dmotz/trystero/blob/main/docs/identity.md |
| Signaling and relays | https://github.com/dmotz/trystero/blob/main/docs/signaling.md |
| Connection problems (NAT, TURN, ping) | https://github.com/dmotz/trystero/blob/main/docs/troubleshooting.md |
| What changed in 0.27 | https://github.com/dmotz/trystero/blob/main/MIGRATION.md |

To read a guide from the command line, use the raw address, for example:
`curl -s https://raw.githubusercontent.com/dmotz/trystero/main/docs/api.md`

To see the newest version number:
`curl -s "https://data.jsdelivr.com/v1/packages/npm/trystero/resolved?specifier=latest"`

## How our games load it

There is no install and no copy in this folder. Each game loads Trystero from the jsDelivr CDN at the end of its `index.html`, with the version pinned so an update can't break the game:

```html
<script src="game.js"></script>
<script type="module">
  try {
    const trystero = await import("https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm");
    window.joinRoom = trystero.joinRoom;
    window.trysteroStatus = "ready";
  } catch (error) {
    console.error(error);
    window.trysteroStatus = "failed";
  }
  window.dispatchEvent(new Event("trystero-loaded"));
</script>
```

- **Double-clicking still works.** Browsers block module scripts loaded from local files. They allow a module script that imports from an `https://` address that permits it, and jsDelivr does. This inline module is the only `type="module"` allowed. The game's own code stays in normal `<script src>` files.
- **The game code waits for it.** `game.js` listens for `trystero-loaded` and checks `window.trysteroStatus` before calling `joinRoom`.
- **Have something that works offline.** Online play needs the internet. Always include a mode that works without it, such as playing the computer, and tell players when Trystero couldn't load.
- **Changing versions.** Change the number in the import, read `MIGRATION.md`, and test again.

## How Wind-Up Clash uses it

- **The room:**
  - `joinRoom({ appId: "game-workshop/<folder>", identity: "none", maxUsers: 2, password }, "room-" + code)`.
  - Give each game its own `appId`, so rooms from different games never mix.
  - `identity: "none"` gives every tab its own player, so two tabs on one computer can test as two players. Without it, tabs in the same browser count as the same player.
  - `maxUsers: 2` makes extra joiners get a `room-full` error from `room.onError`.
- **Room codes:** 4 letters, made up by the game. Players type the same code. A link like `index.html?room=ABCD` fills the code in.
- **Password (optional):**
  - Trystero's `password` setting encrypts signaling, so only players with the same password can find the room.
  - A wrong password shows no error. The players just never connect, so the game should say "both players must type the same password."
  - Never save a password or put it in a link.
- **Who's in charge:**
  - When `room.onPeerJoin` fires, both browsers compare peer ids (`room.getSelf()` gives yours). The smaller id becomes the host. Both run the same comparison, so they always agree.
  - The host runs all the game rules and sends a small snapshot about 15 times a second.
  - The guest sends only commands, like "launch toy 2 in lane 3," and slides things toward the snapshot positions so they move smoothly.
  - This keeps both screens the same and keeps the code simple.
- **Messages:**
  - `room.makeAction("name")` returns `{ send, onMessage }`. Action names can be 1–32 bytes.
  - Send small JSON: round numbers and use short arrays.
- **Effects and sounds:** the guest doesn't need extra messages. Each browser watches the snapshots for new things (a new toy, a knockout, a point) and makes its own effects and sounds.
- **Leaving:** `room.onPeerLeave` sends the game back to "waiting for a friend." A room can't be joined twice at once, so call `await room.leave()` before joining it again.
- **Status line:** show whether a friend is connected, the ping (`await room.ping(peerId)`) and updates per second. That's the quickest way to see whether the connection is good.

## Testing

- **One computer:** open the game in two tabs, type the same room code in both, and click Play a friend.
- **For real:** use two devices on different networks, like a phone on mobile data and a computer on Wi-Fi. Most connections work. Some strict school or office networks block peer-to-peer. The fix is a TURN server, which this workshop doesn't have. See the troubleshooting guide.
- **Headless Edge can't test connections.** It can check that Trystero loads (the status line reaches "ready") and that the game code runs, but connecting two players needs real browser windows.

## Safety rules for online games

These add to the safety rules in `CLAUDE.md`.

- **Only game moves go between players.** No chat, no typed messages, no names, no photos, voice or video, and no files.
- **Play with people you know.** Room codes are short, so anyone who guesses one can join, unless there's a password.
- **IP addresses are shared.** Connecting directly means each player's browser learns the other's IP address, which is roughly where their internet connection is.
- **No accounts, shared high scores or saved data on any server.** Scores and settings stay in each player's own browser with `localStorage`.
- **The relays only help browsers find each other.** They don't store anything for us.
