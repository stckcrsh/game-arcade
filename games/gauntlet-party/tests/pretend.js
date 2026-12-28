// ===== A PRETEND INTERNET for the tests =====
// Messages can be slow, shaky or arrive twice, and phones can drop out.
function pretendInternet({ delay = 0.05, shake = 0.04, repeat = 0, seed = 3 } = {}) {
  const people = new Map(), dice = makeDice(seed);
  let now = 0, waiting = [], number = 0, names = 0;
  const later = (seconds, run) => waiting.push({ at: now + seconds, number: number++, run });
  const net = {
    bytes: 0,
    // Works like openTrystero, but answers right away instead of making a promise.
    open: (id) => (code, handlers) => {
      const lastArrival = {};
      for (const [other, theirs] of people) { later(delay, () => people.has(id) && theirs.onJoin(id)); later(delay, () => people.has(other) && handlers.onJoin(other)); }
      people.set(id, handlers);
      const transport = {
        id, ping: () => Promise.resolve(delay * 2000), leave: () => { net.unplug(id); return Promise.resolve(); },
        send(channel, data, target) {
          const text = JSON.stringify(data);
          for (const other of target ? [target] : [...people.keys()]) {
            if (other === id || !people.has(other) || !people.has(id)) continue;
            if (channel === "frame") net.bytes += text.length;
            for (let i = 0; i < (dice() < repeat ? 2 : 1); i++) {
              const at = Math.max(lastArrival[other] || 0, now + delay + dice() * shake); // in order, like the real thing
              lastArrival[other] = at;
              waiting.push({ at, number: number++, run: () => people.has(other) && people.get(other).onMessage(channel, JSON.parse(text), id) });
            }
          }
          return { then: (run) => run() };
        },
      };
      return { then: (run) => run(transport), [Symbol.toStringTag]: "now" };
    },
    unplug(id) { if (people.delete(id)) for (const theirs of people.values()) theirs.onLeave(id); },
    move(seconds) {
      now += seconds;
      const ready = waiting.filter((m) => m.at <= now).sort((a, b) => a.at - b.at || a.number - b.number);
      waiting = waiting.filter((m) => m.at > now);
      ready.forEach((m) => m.run());
    },
    name: () => "phone" + names++,
  };
  return net;
}
