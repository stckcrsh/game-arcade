// ===== TRANSPORT: carrying messages between phones =====
// This is the only file that talks to Trystero. The rest of the game just uses
// id, send(channel, data, toWhom), ping(id) and leave().
const channels = ["lobby", "input", "frame", "event", "reward"];
const codeLetters = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so a code never spells a word
const makeCode = () => Array.from({ length: 5 }, () => codeLetters[Math.floor(Math.random() * codeLetters.length)]).join("");
const cleanCode = (text) => String(text || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);

async function openTrystero(code, handlers) {
  // identity "none" lets two tabs on one computer be two players.
  // The host keeps the party at 5. This number is bigger so a phone that dropped out can come
  // back before everybody has noticed its old connection is gone.
  const room = window.joinRoom({ appId: "game-workshop/gauntlet-party", identity: "none", maxUsers: mostPlayers + 3 }, "room-" + code);
  let open = true;
  const senders = {};
  for (const name of channels) {
    const action = room.makeAction(name);
    senders[name] = action.send;
    action.onMessage((data, from) => { if (open) handlers.onMessage(name, data, from.peerId); });
  }
  const { peerId } = await room.getSelf();
  room.onPeerJoin((who) => { if (open) handlers.onJoin(who.peerId); }, { replay: true });
  room.onPeerLeave((who) => { if (open) handlers.onLeave(who.peerId); });
  room.onError((error) => { if (open) handlers.onProblem(error.code || "unknown"); });
  return {
    id: peerId,
    send: (channel, data, target) => senders[channel](data, target ? { target } : undefined).catch(() => {}),
    ping: (id) => room.ping(id),
    async leave() { open = false; await room.leave(); },
  };
}
