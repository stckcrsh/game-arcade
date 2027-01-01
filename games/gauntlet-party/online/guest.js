// ===== A GUEST: a friend's phone =====
// It sends the joystick and buttons, and draws the pictures the host sends back.
const guestTune = {
  delay: 0.12, // draw everybody this many seconds in the past, so late pictures don't make them jump
  worry: 2, // seconds without the host before we say so
  giveUp: 30, // seconds before we stop waiting
};
const noReasons = {
  full: "That room already has 5 heroes.", version: "The phones have different versions of the game. Refresh the page on both and try again.",
  twin: "That's the same hero the host is using. Pick another hero.", moved: "This hero joined from another phone or tab.", closed: "The host closed the room.",
};

function createGuest({ code, person }) {
  const guest = {
    isHost: false, code, transport: null, id: "", hostId: "", problem: "", person: cleanPerson(sendable(person)),
    phase: "finding", // finding, camp, run or lost
    run: 0, last: null, dungeon: "ambush", difficulty: 0, contract: "", seats: [], mySlot: -1, wasIn: false,
    frames: [], waitingNews: [], buying: null, clockGap: null, now: 0, sinceHost: 0, findingFor: 0, helloWait: 0, leftover: 0,
    input: noInput(), me: null, before: null, history: [], fixX: 0, fixY: 0, got: 0, listeners: [],
  };
  const shout = (item) => guest.listeners.forEach((listen) => listen(item));
  const lose = (why) => { if (guest.phase === "lost") return; guest.phase = "lost"; guest.problem = why; shout({ type: "lost", why }); };
  const sayHello = (peer) => guest.transport.send("lobby", { say: "hello", version: gameVersion, person: sendPerson(guest.person) }, peer);

  guest.join = async (open = openTrystero) => {
    guest.transport = await open(code, {
      onJoin: (peer) => { guest.met = true; if (guest.transport) sayHello(peer); },
      onLeave: (peer) => { if (peer === guest.hostId) guest.sinceHost = Math.max(guest.sinceHost, guestTune.worry); },
      onMessage: guest.onMessage,
      onProblem: (why) => { guest.problem = why; shout({ type: "party" }); },
    });
    guest.id = guest.transport.id;
    sayHello();
  };

  guest.onMessage = (channel, data, peer) => {
    if (guest.phase === "lost" || !data || typeof data !== "object") return;
    if (channel === "lobby") {
      if (data.say === "no" && (!guest.hostId || peer === guest.hostId)) { lose(noReasons[data.why] || "The host said no."); return; }
      if (data.say === "again" && peer === guest.hostId) sayHello(peer);
      if (data.say === "sorry" && peer === guest.hostId && guest.buying && data.event === guest.buying.event && data.offer === guest.buying.offer) { guest.buying = null; shout({ type: "sorry", why: data.why }); }
      if (data.say === "party" && isWhole(data.you, 0, mostPlayers - 1)) guest.hearParty(data, peer);
      return;
    }
    if (peer !== guest.hostId) return;
    guest.sinceHost = 0;
    if (channel === "reward") { // answer every time, even for one we already have, so the host stops sending it
      const reward = readReward(data);
      if (!reward || reward.pid !== guest.person.pid) return;
      shout({ type: "reward", reward });
      guest.transport.send("reward", { got: reward.id }, peer);
    }
    if (channel === "frame") guest.hearFrame(data);
    if (channel === "event" && data.n === guest.run) {
      const text = JSON.stringify(data);
      if (text === guest.lastNews) return; // the internet said it twice, but we only want one crack
      guest.lastNews = text;
      for (const n of readNews(data.l)) guest.waitingNews.push({ ...n, tick: data.t });
    }
  };
  guest.hearParty = (data, peer) => {
    const party = readParty(data);
    if (!party) return;
    guest.hostId = peer;
    guest.sinceHost = 0;
    const was = guest.phase, moved = was !== party.phase || guest.run !== party.run; // town and every adventure have their own number
    if (moved && was === "run") guest.playNews(true); // the last sounds, while we still have the old pictures
    Object.assign(guest, party, { mySlot: data.you, wasIn: true });
    if (moved) {
      Object.assign(guest, { frames: [], waitingNews: [], buying: null, clockGap: null, me: null, history: [], fixX: 0, fixY: 0 });
      guest.input.order = 0;
    }
    if (moved && party.phase === "run") shout({ type: "start" });
    if (party.phase === "camp" && was === "run") shout({ type: "over", won: !!(party.last && party.last.won) });
    shout({ type: "party" });
  };
  guest.hearFrame = (data) => {
    const frame = readFrame(data), latest = guest.frames[guest.frames.length - 1];
    if (!frame || frame.run !== guest.run || !["camp", "run"].includes(guest.phase) || !placeOf(guest).rooms[frame.roomIndex] || (latest && frame.tick <= latest.tick)) return;
    guest.got++;
    guest.frames.push(frame);
    if (guest.frames.length > 24) guest.frames.shift();
    // How far apart are the host's clock and ours? Average it, so one slow message doesn't matter.
    const gap = frame.tick * tickSeconds - guest.now;
    if (guest.clockGap === null || Math.abs(gap - guest.clockGap) > 0.5) guest.clockGap = gap; else guest.clockGap += (gap - guest.clockGap) * 0.08;
    guest.fixGuess(frame, !latest || latest.step !== frame.step);
  };

  // ----- Guessing my own steps, so the joystick feels quick -----
  // Start from where the host says I am, then redo the steps it hasn't heard about yet.
  guest.fixGuess = (frame, newRoom) => {
    const real = frame.heroes.find((h) => h.id === guest.mySlot), old = guest.me;
    if (!real) { guest.me = null; return; }
    guest.me = { x: real.x, y: real.y, pushX: real.pushX, pushY: real.pushY, speed: real.speed };
    guest.history = newRoom ? [] : guest.history.filter((h) => h.order > real.order);
    const room = placeOf(guest).rooms[frame.roomIndex];
    for (const h of guest.history) walkStep(room, guest.me, h.x, h.y, guest.me.speed, tune.hero.radius);
    if (!old) { guest.before = { ...guest.me }; return; }
    // Don't jump to the new spot. Remember the difference and slide it away.
    const x = old.x + guest.fixX - guest.me.x, y = old.y + guest.fixY - guest.me.y, jumped = newRoom || Math.hypot(x, y) > 140;
    guest.before.x += guest.me.x - old.x;
    guest.before.y += guest.me.y - old.y;
    guest.fixX = jumped ? 0 : x;
    guest.fixY = jumped ? 0 : y;
    if (jumped) guest.before = { ...guest.me };
  };
  guest.tick = () => {
    const { input } = guest, latest = guest.frames[guest.frames.length - 1];
    input.order++;
    if (guest.me && latest) {
      guest.before = { ...guest.me };
      guest.history.push({ order: input.order, x: input.x, y: input.y });
      if (guest.history.length > 45) guest.history.shift();
      walkStep(placeOf(guest).rooms[latest.roomIndex], guest.me, input.x, input.y, guest.me.speed, tune.hero.radius);
    }
    guest.transport.send("input", packInput(guest.run, input), guest.hostId);
  };

  guest.update = (seconds) => {
    guest.now += seconds;
    if (guest.phase === "lost" || !guest.transport) return;
    guest.sinceHost += seconds;
    if (guest.phase === "finding") {
      guest.findingFor += seconds;
      guest.helloWait -= seconds;
      if (guest.helloWait <= 0) { guest.helloWait = 1.5; sayHello(); }
      return;
    }
    if (guest.sinceHost > guestTune.worry) { // knock again, in case the connection comes back
      guest.helloWait -= seconds;
      if (guest.helloWait <= 0) { guest.helloWait = 2; sayHello(); }
    }
    if (guest.sinceHost > guestTune.giveUp) { lose("We lost the host's phone. Your hero kept everything it earned."); return; }
    guest.leftover = Math.min(guest.leftover + seconds, 6 * tickSeconds);
    while (guest.leftover >= tickSeconds) { guest.leftover -= tickSeconds; guest.tick(); }
    const fade = Math.exp(-11 * seconds);
    guest.fixX *= fade;
    guest.fixY *= fade;
    guest.playNews();
    guest.stepBuying(seconds);
  };
  // Buying something: ask, and ask again until the host answers. Asking twice is fine, because the
  // host sells each thing only once. The price and the thing come back as one reward.
  guest.buy = (event, offer, coins) => { if (!guest.buying) guest.buying = { event, offer, coins, wait: 0 }; };
  guest.stepBuying = (seconds) => {
    const { buying } = guest, latest = guest.frames[guest.frames.length - 1];
    if (!buying || !latest) return;
    const stock = latest.event && latest.event.id === buying.event && latest.event.stocks[guest.mySlot];
    if (!stock || !stock[buying.offer] || stock[buying.offer].sold) { guest.buying = null; return; } // it worked, or we left the shop
    buying.wait -= seconds;
    if (buying.wait > 0) return;
    buying.wait = 1.5;
    guest.transport.send("lobby", { say: "buy", run: guest.run, event: buying.event, offer: buying.offer, coins: buying.coins }, guest.hostId);
  };
  guest.showingTick = () => {
    const latest = guest.frames[guest.frames.length - 1];
    return latest ? Math.min((guest.now + guest.clockGap - guestTune.delay) / tickSeconds, latest.tick) : 0;
  };
  guest.playNews = (all = false) => { // each sound waits until our picture reaches that moment
    const now = guest.showingTick(), ready = guest.waitingNews.filter((n) => all || n.tick <= now);
    guest.waitingNews = guest.waitingNews.filter((n) => !ready.includes(n));
    ready.forEach((n) => shout({ ...n, news: true }));
  };
  guest.getView = () => {
    if (!guest.frames.length) return null;
    const view = decorate(guest, blendFrames(guest.frames, guest.showingTick())), latest = guest.frames[guest.frames.length - 1];
    const real = latest.heroes.find((h) => h.id === guest.mySlot);
    if (guest.me && real && view.me && view.step === latest.step) {
      const part = guest.leftover / tickSeconds, { me, before, input } = guest, walking = Math.hypot(input.x, input.y) > 0.15 && !real.act && !real.down && real.helping < 0;
      Object.assign(view.me, real, {
        x: before.x + (me.x - before.x) * part + guest.fixX, y: before.y + (me.y - before.y) * part + guest.fixY,
        face: walking ? Math.atan2(input.y, input.x) : real.face,
      });
    }
    return view;
  };

  guest.setReady = (ready) => guest.transport.send("lobby", { say: "ready", ready }, guest.hostId);
  guest.setPerson = (next) => { guest.person = cleanPerson(sendable(next)); if (guest.hostId) guest.transport.send("lobby", { say: "person", person: sendPerson(guest.person) }, guest.hostId); };
  guest.leave = async () => {
    if (!guest.transport) return;
    if (guest.hostId) guest.transport.send("lobby", { say: "bye" }, guest.hostId);
    await new Promise((done) => setTimeout(done, 150));
    await guest.transport.leave();
  };
  return guest;
}
