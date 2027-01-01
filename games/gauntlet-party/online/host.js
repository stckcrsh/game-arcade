// ===== THE HOST: one phone runs the real match for everybody =====
// Friends only send their joystick and buttons. The host decides every hit, reward and win.
// Playing alone uses the same code, with nobody to send to.
function createHost({ person, dungeon = "ambush" }) {
  const host = {
    isHost: true, code: "", transport: null, id: "me", problem: "",
    phase: "camp", // camp (we're in town) or run (we're on an adventure)
    run: 0, last: null, dungeon, difficulty: 0, contract: "", world: null, frames: [], leftover: 0, now: 0, input: noInput(), mySlot: 0,
    // One seat for each player. A seat remembers its hero, so a phone that drops out can come back to it.
    seats: [{ slot: 0, person: cleanPerson(sendable(person)), peer: "me", here: true, ready: true, heard: 0, gone: 0 }],
    sendWait: 0, partyWait: 0,
    // Rewards wait here until the phone says "got it". The room's own letters make every reward's id one of a kind.
    purses: {}, pending: [], rewardCount: 0, roomId: Math.random().toString(36).slice(2, 10), purseWait: 0, outNews: [], busy: new Set(), sent: 0,
    listeners: [], // main.js listens for { type, ... }
  };
  const shout = (item) => host.listeners.forEach((listen) => listen(item));
  const guests = () => host.seats.filter((s) => s.peer !== "me" && s.peer !== "pal");
  const send = (channel, data, peer) => (host.transport ? host.transport.send(channel, data, peer) : Promise.resolve());

  // ----- The room -----
  host.openRoom = async (code, open = openTrystero) => {
    host.code = code;
    host.transport = await open(code, { onJoin: () => {}, onLeave: host.onLeave, onMessage: host.onMessage, onProblem: (code) => { host.problem = code; shout({ type: "party" }); } });
    host.id = host.transport.id;
    shout({ type: "party" });
  };
  host.sendParty = () => {
    if (host.phase === "camp" && !host.isOpen(host.dungeon)) host.dungeon = "keep"; // a new friend came, and this place isn't open for them yet
    host.partyWait = 2;
    const party = packParty(host);
    for (const seat of guests()) if (seat.here) send("lobby", { ...party, you: seat.slot }, seat.peer);
    shout({ type: "party" });
  };
  host.onLeave = (peer) => {
    const seat = host.seats.find((s) => s.peer === peer);
    if (!seat) return;
    seat.here = false;
    seat.leftAt = host.now;
    seat.ready = false;
    host.sendParty();
  };
  host.onMessage = (channel, data, peer) => {
    const seat = host.seats.find((s) => s.peer === peer);
    // The last steps of a phone that just left can arrive late. That doesn't mean it's back.
    if (seat && !seat.here && channel === "input" && host.now - seat.leftAt < 1) return;
    if (seat) { seat.heard = host.now; if (!seat.here) { seat.here = true; host.bring(seat); host.sendParty(); } }
    if (channel === "input") {
      const input = readInput(data);
      if (!input) return;
      if (!seat) { send("lobby", { say: "again" }, peer); return; } // we forgot them, so ask who they are
      const hero = host.world && input.run === host.run && host.world.heroes.find((h) => h.slot === seat.slot);
      if (hero && input.order > hero.input.order) hero.input = input;
      return;
    }
    if (channel === "reward") { if (seat && data && typeof data.got === "string") host.pending = host.pending.filter((r) => r.id !== data.got || r.pid !== seat.person.pid); return; }
    if (channel !== "lobby" || !data || typeof data !== "object") return;
    if (data.say === "hello") host.onHello(data, peer);
    if (!seat) return;
    if (data.say === "ready") { seat.ready = !!data.ready; host.sendParty(); }
    if (data.say === "person") host.changePerson(seat, data.person);
    if (data.say === "buy") { const no = host.sell(seat, data); if (no) send("lobby", { say: "sorry", why: no, event: data.event, offer: data.offer }, peer); }
    if (data.say === "bye") host.removeSeat(seat);
  };
  host.onHello = (data, peer) => {
    const person = cleanPerson(data.person);
    if (!person) return;
    if (data.version !== gameVersion) { send("lobby", { say: "no", why: "version" }, peer); return; }
    let seat = host.seats.find((s) => s.peer === peer) || host.seats.find((s) => s.person.pid === person.pid && s.peer !== "pal");
    if (seat && seat.peer === "me") { send("lobby", { say: "no", why: "twin" }, peer); return; }
    if (seat) { // welcome back! The newest phone wins, because the old one is probably a lost connection.
      if (seat.peer !== peer) send("lobby", { say: "no", why: "moved" }, seat.peer);
      Object.assign(seat, { peer, here: true, heard: host.now, gone: 0 });
      host.changePerson(seat, person, true);
      const hero = host.world && host.world.heroes.find((h) => h.slot === seat.slot);
      if (hero) { hero.input = noInput(); hero.usedAttacks = null; } else host.bring(seat);
    } else {
      const slot = [0, 1, 2, 3, 4].find((n) => !host.seats.some((s) => s.slot === n));
      if (slot === undefined) { send("lobby", { say: "no", why: "full" }, peer); return; }
      seat = { slot, person, peer, here: true, ready: false, heard: host.now, gone: 0 };
      host.seats.push(seat);
      host.seats.sort((a, b) => a.slot - b.slot);
      host.bring(seat);
      shout({ type: "joined", slot });
    }
    host.sendParty();
  };
  // Put a hero in the world if it isn't there yet: right away in town, and at the next room in a dungeon.
  host.bring = ({ slot, person }) => {
    const { heroes, joiners } = host.world;
    if ([...heroes, ...joiners].some((h) => h.slot === slot)) return;
    if (host.phase === "run") joiners.push({ ...person, slot }); else arriveInTown(host.world, addHero(host.world, { ...person, slot }));
  };
  // "rev" goes up every time somebody changes their build, so an old message that arrives late changes nothing.
  // "back" means the phone just (re)joined, and then we believe what it has now.
  host.changePerson = (seat, next, back = false) => {
    const person = cleanPerson(next);
    if (!person || person.pid !== seat.person.pid || (!back && person.rev < seat.person.rev)) return;
    seat.wants = person; // what they'll be like when we're back in town
    if (host.phase === "run") { host.growUp(seat); return; }
    seat.person = person;
    host.updateHero(seat);
    host.sendParty();
  };
  // In a dungeon you can level up, but you can't switch class, gear or talents. New levels, the special move
  // and new talents all start together, and never in the middle of a fight.
  host.growUp = (seat) => {
    const { wants, person } = seat;
    if (!wants || wants.level <= person.level || host.world.phase === "fight") return;
    const spec = person.spec || wants.spec, more = Object.keys(person.ranks).every((id) => (wants.ranks[id] || 0) >= person.ranks[id]);
    seat.person = { ...person, level: wants.level, spec, ranks: spec === wants.spec && more ? wants.ranks : person.ranks, rev: wants.rev, tier: wants.tier };
    host.updateHero(seat);
    const hero = host.world.heroes.find((h) => h.slot === seat.slot);
    if (hero) { healHero(host.world, hero, hero.stats.health * 0.3); tell(host.world, "levelUp", hero.x, hero.y, wants.level, hero.slot); }
    host.sendParty();
  };
  host.setPerson = (person) => host.changePerson(host.seats[0], sendable(person));
  host.updateHero = (seat) => {
    const hero = host.world && host.world.heroes.find((h) => h.slot === seat.slot);
    if (!hero) return;
    hero.person = { ...seat.person, slot: seat.slot };
    host.world.heroes.forEach((h) => freshenStats(host.world, h));
  };
  host.removeSeat = (seat) => {
    host.seats = host.seats.filter((s) => s !== seat);
    if (host.world) {
      host.world.heroes = host.world.heroes.filter((h) => h.slot !== seat.slot);
      host.world.joiners = host.world.joiners.filter((p) => p.slot !== seat.slot);
    }
    shout({ type: "left", name: heroNames[seat.person.name] });
    host.sendParty();
  };
  host.kick = (slot) => { const seat = guests().find((s) => s.slot === slot); if (seat) { send("lobby", { say: "no", why: "closed" }, seat.peer); host.removeSeat(seat); } };
  // Every place needs to be open for the whole party. The yard is always open.
  host.isOpen = (id) => placeOpen(id, host.seats.map((s) => s.person));
  host.choose = (dungeon, difficulty) => { if (host.phase !== "camp" || !host.isOpen(dungeon)) return; host.dungeon = dungeon; host.difficulty = difficulty; host.sendParty(); };
  // One bonus goal for everybody, or "" for none. It's locked once the adventure starts.
  host.pickContract = (id) => { if (host.phase !== "camp" || (id && !contractFits(id, host.dungeon))) return; host.contract = id; host.sendParty(); };

  // ----- Rewards -----
  // Little bits of XP add up in a purse, and go out together every second or so.
  host.collect = (grants) => {
    for (const g of grants) {
      const purse = (host.purses[g.pid] = host.purses[g.pid] || { xp: 0, coins: 0, items: [], beat: 0 });
      purse.beat = Math.max(purse.beat, g.beat || 0);
      purse.xp += g.xp || 0;
      purse.coins += g.coins || 0;
      if (g.item) { purse.items.push(g.item); host.purseWait = 0; }
    }
  };
  // The shop. "coins" is what the phone says it has, because every phone keeps its own coins.
  // The thing and its price travel together in one reward, so nobody can get one without the other.
  // Rewards get sent until the phone answers, and phones never take the same one twice. So a lost or
  // repeated message can't lose a coin. The id says which thing it was: this run, this shop, this offer.
  host.sell = (seat, { run, event, offer: number, coins }) => {
    if (host.phase !== "run" || run !== host.run || !isWhole(event, 0, 50) || !isWhole(number, 0, 9) || !isWhole(coins, 0, 1e9)) return "closed";
    const { pid } = seat.person, owes = host.pending.reduce((sum, r) => sum + (r.pid === pid ? r.price || 0 : 0), 0);
    const { offer, no } = sellTo(host.world, pid, { event, offer: number, coins: coins - owes });
    if (!offer) return no || "";
    const { item, price } = offer;
    host.pending.push({ id: `${host.roomId}-r${run}-e${event}-o${number}`, pid, xp: 0, coins: 0, beat: 0, price, items: item ? [[itemOrder.indexOf(item.b), item.r, item.l]] : [], wait: 0 });
    host.pushPending(0);
    return "";
  };
  host.buy = (event, offer, coins) => { const why = host.sell(host.seats[0], { run: host.run, event, offer, coins }); if (why) shout({ type: "sorry", why }); };
  host.sendRewards = () => {
    host.purseWait = 1.2; // the tiny bit extra is because computers add 0.1 ten times and get 0.9999999
    for (const [pid, purse] of Object.entries(host.purses)) {
      const xp = Math.floor(purse.xp + 1e-6), coins = Math.floor(purse.coins + 1e-6), list = purse.items.splice(0, 12);
      if (!xp && !coins && !list.length && !purse.beat) continue;
      purse.xp -= xp;
      purse.coins -= coins;
      host.pending.push({ id: `${host.roomId}-${++host.rewardCount}`, pid, xp, coins, items: list.map((i) => [itemOrder.indexOf(i.b), i.r, i.l]), beat: purse.beat, wait: 0 });
      purse.beat = 0;
    }
    host.pushPending(0);
  };
  // Send again every 2 seconds until the phone answers. Phones ignore a reward they already have.
  host.pushPending = (seconds) => {
    for (const reward of [...host.pending]) {
      const seat = host.seats.find((s) => s.person.pid === reward.pid);
      reward.wait -= seconds;
      if (!seat || !seat.here || reward.wait > 0) continue;
      reward.wait = 2;
      const { id, pid, xp, coins, beat, price = 0, items: list } = reward;
      if (seat.peer === "me") { host.pending = host.pending.filter((r) => r !== reward); shout({ type: "reward", reward: readReward({ id, pid, xp, coins, beat, price, items: list }) }); }
      else send("reward", { id, pid, xp, coins, beat, price, items: list }, seat.peer);
    }
  };

  // ----- Starting and ending an adventure -----
  // The town is a world too. Every visit gets its own number, so late messages from a dungeon can't mix with it.
  host.openTown = () => {
    host.phase = "camp";
    for (const seat of host.seats) if (seat.wants) seat.person = seat.wants;
    host.world = createWorld({ dungeon: "town", seed: Math.floor(Math.random() * 1e9), run: host.run });
    for (const seat of host.seats) if (seat.peer !== "pal") addHero(host.world, { ...seat.person, slot: seat.slot });
    enterRoom(host.world, 0);
    host.frames = [readFrame(packFrame(host.world))];
    Object.assign(host, { leftover: 0, outNews: [], sendWait: 0 });
    host.input.order = 0;
  };
  // "Go!" on the map. If somebody isn't at the gate, they get a moment to finish what they're doing.
  host.launch = () => {
    if (host.phase !== "camp" || host.world.leaving > 0) return;
    if (!guests().some((s) => s.here) || allAtGate(host.world)) { host.start(); return; }
    host.world.leaving = tune.town.notice;
    tell(host.world, "leaving", 0, 0, tune.town.notice);
  };
  host.start = () => {
    if (host.phase === "run") return;
    if (!host.isOpen(host.dungeon)) host.dungeon = "keep";
    host.run++;
    host.phase = "run";
    if (dungeons[host.dungeon].yard) host.seats.push({ slot: 4, person: coachPal, peer: "pal", here: true, ready: true, heard: 0, gone: 0 });
    host.world = createWorld({ dungeon: host.dungeon, difficulty: host.difficulty, contract: host.contract, seed: Math.floor(Math.random() * 1e9), run: host.run });
    for (const seat of host.seats) if (seat.here && seat.peer !== "pal") { seat.heard = host.now; addHero(host.world, { ...seat.person, slot: seat.slot }); }
    enterRoom(host.world, 0);
    host.frames = [readFrame(packFrame(host.world))];
    Object.assign(host, { leftover: 0, outNews: [], sendWait: 0 });
    host.input.order = 0;
    host.sendParty();
    shout({ type: "start" });
  };
  host.endRun = (won) => {
    host.sendRewards();
    const { contract } = host.world;
    host.last = { run: host.run, won, contract: contract ? contract.id : "", count: contract ? contract.count : 0 };
    host.contract = ""; // pick a new one next time
    for (const seat of guests()) seat.ready = false;
    host.run++;
    host.openTown();
    host.sendParty();
    shout({ type: "over", won });
  };

  // ----- Time -----
  host.update = (seconds) => {
    host.now += seconds;
    host.partyWait -= seconds;
    if (host.partyWait <= 0 && host.transport) host.sendParty(); // also tells friends we're still here
    for (const seat of guests()) { // a phone that went quiet gets a while to come back
      // In town, a sleeping phone may stay. It just doesn't count at the gate.
      const quiet = host.now - seat.heard > 2.5;
      seat.gone = !seat.here || (quiet && host.phase === "run") ? seat.gone + seconds : 0;
      const hero = host.world && host.world.heroes.find((h) => h.slot === seat.slot);
      if (hero) { hero.away = seat.gone > 0 || quiet; hero.awayFor = seat.gone; }
      if (seat.gone > tune.away.grace) host.removeSeat(seat);
    }
    host.purseWait -= seconds;
    if (host.purseWait <= 0) host.sendRewards();
    host.pushPending(seconds);
    host.leftover = Math.min(host.leftover + seconds, 6 * tickSeconds); // after a pause, don't rush to catch up
    while (host.leftover >= tickSeconds) {
      host.leftover -= tickSeconds;
      host.tick();
    }
  };
  host.tick = () => {
    const { world } = host, me = world.heroes.find((h) => h.slot === 0);
    host.input.order++;
    if (me) me.input = { ...host.input };
    stepWorld(world);
    if (world.grants.length) host.collect(world.grants.splice(0));
    const packed = packFrame(world);
    host.frames.push(readFrame(packed));
    if (host.frames.length > 4) host.frames.shift();
    const news = world.news;
    world.news = [];
    if (news.some((n) => n.type === "map")) { host.seats.forEach((s) => { if (s.here) s.ready = true; }); host.sendParty(); } // standing at the gate means "I'm ready"
    news.forEach((n) => shout({ ...n, news: true }));
    host.outNews.push(...news);
    if (news.some((n) => n.type === "clear" || n.type === "won")) host.purseWait = 0; // pay right away, so a new level starts before the next room
    if (host.phase === "run" && world.phase !== "fight") host.seats.forEach(host.growUp);
    host.sendWait -= tickSeconds;
    if (host.sendWait <= 0.001) { host.sendWait += 1 / tune.framesPerSecond; host.sendFrame(packed); }
    const ended = world.phase === "won" ? 5 : world.phase === "lost" ? 3.5 : 0;
    if (ended && world.phaseTime > ended) { host.sendFrame(packed); host.endRun(world.phase === "won"); }
    if (world.depart) host.start();
  };
  host.sendFrame = (packed) => {
    const news = host.outNews.length ? { n: host.run, t: host.world.tick, l: packNews(host.outNews) } : null;
    host.outNews = [];
    for (const seat of guests()) {
      if (!seat.here) continue;
      if (news) send("event", news, seat.peer);
      if (host.busy.has(seat.peer)) continue; // a slow phone skips pictures instead of piling them up
      host.busy.add(seat.peer);
      host.sent++;
      send("frame", packed, seat.peer).then(() => host.busy.delete(seat.peer));
    }
  };
  // Show the moment between the last two ticks, so 30 ticks look like 60 pictures.
  host.getView = () => {
    if (!host.frames.length) return null;
    const latest = host.frames[host.frames.length - 1];
    return decorate(host, blendFrames(host.frames, latest.tick - 1 + host.leftover / tickSeconds));
  };
  host.leave = async () => {
    host.sendRewards(); // don't lose the last few bits of XP
    for (const seat of guests()) send("lobby", { say: "no", why: "closed" }, seat.peer);
    if (host.transport) { await new Promise((done) => setTimeout(done, 150)); await host.transport.leave(); }
  };
  host.openTown();
  return host;
}

// People arrive either already checked (items as objects) or ready to send (items as lists).
const sendable = (p) => (p && Array.isArray(p.worn) && p.worn.some((i) => i && i.b) ? sendPerson(p) : p);

// Where are we right now? Between adventures, it's the town.
const placeOf = (session) => dungeons[session.phase === "camp" ? "town" : session.dungeon];
// Add the things that never change during a room, so they don't have to be sent.
function decorate(session, frame) {
  const dungeon = placeOf(session);
  return { ...frame, dungeon, room: dungeon.rooms[frame.roomIndex], mySlot: session.mySlot, seats: session.seats, me: frame.heroes.find((h) => h.id === session.mySlot) || null };
}
