// ===== TRANSPORT: carrying messages between phones =====
// This is the only file that talks to Trystero. The rest of the game just uses:
//   id, send(channel, data, toWhom), onMessage, onJoin, onLeave, onProblem, ping(id), leave()
const channels = ["lobby", "input", "world", "event", "sync"];

async function openTrystero(code, password, handlers) {
  // identity "none" lets two tabs on one computer be two different players.
  const settings = { appId: "game-workshop/wobble-arena", identity: "none", maxUsers: online.mostPlayers };
  if (password) settings.password = password;
  const room = window.joinRoom(settings, "room-" + code);
  let open = true;
  const senders = {};
  for (const name of channels) {
    const action = room.makeAction(name);
    senders[name] = action.send;
    action.onMessage((data, from) => { if (open) handlers.onMessage(name, data, from.peerId); });
  }
  const { peerId } = await room.getSelf();
  // replay tells us about friends who connected while we were still getting ready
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

// Playing with robots needs no internet, so nothing gets sent anywhere.
function openNothing() {
  return { id: "me", send: () => Promise.resolve(), ping: () => Promise.resolve(0), leave: () => Promise.resolve() };
}

// A pretend internet for the tests. Messages can be slow, shaky or arrive twice.
function createPretendInternet({ delay = 0, shake = 0, repeat = 0, dice = Math.random } = {}) {
  const people = new Map();
  let now = 0, waiting = [], count = 0;
  const net = {
    log: [],
    join(id, handlers) {
      for (const [other, theirs] of people) { theirs.onJoin(id); setTimeoutNext(() => handlers.onJoin(other)); }
      people.set(id, handlers);
      const lastArrival = {}; // like the real thing, messages to one friend arrive in order
      return {
        id,
        send(channel, data, target) {
          const text = JSON.stringify(data);
          net.log.push({ from: id, channel, size: text.length });
          for (const other of target ? [target].flat() : [...people.keys()]) {
            if (other === id || !people.has(other)) continue;
            const copies = dice() < repeat ? 2 : 1;
            for (let i = 0; i < copies; i++) {
              const at = Math.max(lastArrival[other] || 0, now + delay + dice() * shake);
              lastArrival[other] = at;
              waiting.push({ at, number: count++, run: () => people.has(other) && people.get(other).onMessage(channel, JSON.parse(text), id) });
            }
          }
          return { then: (run) => run() }; // "sent!" straight away, so tests don't have to wait
        },
        ping: () => Promise.resolve(delay * 2000),
        leave() { net.unplug(id); return Promise.resolve(); },
      };
    },
    unplug(id) {
      if (!people.delete(id)) return;
      for (const theirs of people.values()) theirs.onLeave(id);
    },
    move(seconds) {
      now += seconds;
      const ready = waiting.filter((m) => m.at <= now).sort((a, b) => a.at - b.at || a.number - b.number);
      waiting = waiting.filter((m) => m.at > now);
      ready.forEach((m) => m.run());
    },
  };
  function setTimeoutNext(run) { waiting.push({ at: now, number: count++, run }); }
  return net;
}
