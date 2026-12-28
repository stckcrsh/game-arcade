// ===== THE HOST: one phone runs the real match for everybody =====
// The host decides every hit, score and win. Guests can only ask with their buttons.
function createHost({ look, robots = 0, modeId = modeOrder[0], offline = false, seed = null }) {
  const host = {
    isHost: true, offline, id: "", transport: null,
    phase: "lobby", // lobby, starting, playing or over
    session: Math.floor(Math.random() * 1e9), // a new number for every room
    match: 0, // goes up by 1 every match, so old messages can't mix in
    modeId, robots, teamMix: 0,
    charging: chargeRules.on, // can people hold ACTION for another move?
    stats: createStats(),
    people: [], // { id, look, ready, here }
    seats: [], // who is playing: { id, look, team, robot }
    world: null, brains: null, result: null, problem: "",
    seen: {}, order: 0, leftoverTime: 0, sendWait: 0, lobbyWait: 0, startWait: 0, acks: new Set(),
    outbox: [], busy: new Set(), listeners: [],
    myInput: noInput(),
  };

  host.attach = (transport) => {
    host.transport = transport;
    host.id = transport.id;
    host.people.unshift({ id: transport.id, look: cleanLook(look), ready: true, here: true });
    host.planSeats();
  };

  // ----- Friends coming and going -----
  host.onJoin = (id) => { host.sendLobby(id); };
  host.onLeave = (id) => {
    const person = host.people.find((p) => p.id === id);
    if (!person) return;
    host.people = host.people.filter((p) => p !== person);
    if (host.phase === "starting") host.cancelStart("Someone left, so the start was stopped.");
    if (host.phase === "playing") {
      const seat = host.seats.findIndex((s) => s.id === id);
      const fighter = host.world.fighters.find((f) => f.kind === "player" && f.seat === seat);
      if (seat >= 0 && fighter) { playerLeft(host.world, fighter); host.checkEnoughPlayers(); }
    }
    if (host.phase === "lobby") host.planSeats();
    host.sendLobby();
  };

  host.checkEnoughPlayers = () => {
    const players = host.world.fighters.filter((f) => f.kind === "player" && !f.gone);
    const teams = new Set(players.map((p) => p.team));
    if (players.length >= host.world.mode.players.min && (!host.world.mode.teams || teams.size === host.world.mode.teams)) return;
    host.result = { winner: -1, reason: "Not enough players left." };
    host.phase = "over";
  };

  host.onMessage = (channel, data, from) => {
    if (channel === "input") host.hearInput(data, from);
    if (channel !== "lobby" || !data || typeof data !== "object") return;
    const person = host.people.find((p) => p.id === from);
    if (data.say === "hello") {
      if (data.version !== roomVersion) { host.transport.send("lobby", { say: "no", why: "version" }, from); return; }
      if (!person) {
        if (host.people.length >= online.mostPlayers) { host.transport.send("lobby", { say: "no", why: "full" }, from); return; }
        host.people.push({ id: from, look: host.freeLook(cleanLook(data.look), from), ready: false, here: true });
        if (host.phase === "lobby") host.planSeats();
      }
      host.sendLobby();
    }
    if (!person) return;
    if (data.say === "look" && host.phase === "lobby") { person.look = host.freeLook(cleanLook(data.look), from); host.planSeats(); host.sendLobby(); }
    if (data.say === "ready" && (host.phase === "lobby" || host.phase === "over")) { person.ready = Boolean(data.ready); host.sendLobby(); }
    if (data.say === "ack" && host.phase === "starting" && data.match === host.match) { host.acks.add(from); host.tryBegin(); }
  };

  // Two players can't share a color or a hat, so everyone is easy to spot.
  host.freeLook = (wanted, id) => {
    const others = host.people.filter((p) => p.id !== id).map((p) => p.look);
    const free = { ...wanted };
    while (others.some((o) => o.color === free.color)) free.color = (free.color + 1) % fighterColors.length;
    while (others.some((o) => o.hat === free.hat)) free.hat = (free.hat + 1) % fighterHats.length;
    while (others.some((o) => o.name === free.name)) free.name = (free.name + 1) % fighterNames.length;
    return free;
  };
  host.setMyLook = (newLook) => {
    host.people[0].look = host.freeLook(cleanLook(newLook), host.id);
    host.planSeats();
    host.sendLobby();
  };

  // ----- The lobby -----
  // People first, then robots. Team games get one extra robot if the teams aren't even.
  host.planSeats = () => {
    const mode = modes[host.modeId];
    const seats = host.people.map((p) => ({ id: p.id, look: p.look, robot: false }));
    let robotCount = Math.min(host.robots, mode.players.max - seats.length);
    if (mode.teams && (seats.length + robotCount) % 2) robotCount++;
    for (let i = 0; i < robotCount; i++) {
      const wanted = { name: 5 + i * 4, color: (seats[0].look.color + 2 + i) % fighterColors.length, hat: (i + 2) % fighterHats.length };
      const used = seats.map((s) => s.look);
      while (used.some((u) => u.color === wanted.color)) wanted.color = (wanted.color + 1) % fighterColors.length;
      while (used.some((u) => u.hat === wanted.hat)) wanted.hat = (wanted.hat + 1) % fighterHats.length;
      while (used.some((u) => u.name === wanted.name)) wanted.name = (wanted.name + 1) % fighterNames.length;
      seats.push({ id: "robot" + i, look: wanted, robot: true });
    }
    const mixes = seats.length === 4 ? [[0, 1, 0, 1], [0, 1, 1, 0], [0, 0, 1, 1]] : [[0, 1, 0, 1]];
    const mix = mixes[host.teamMix % mixes.length];
    seats.forEach((seat, i) => { seat.team = mode.teams ? mix[i] : noTeam; });
    host.seats = seats;
  };
  host.setMode = (id) => { if (modes[id] && host.phase === "lobby") { host.modeId = id; host.planSeats(); host.sendLobby(); } };
  host.setRobots = (count) => { host.robots = keepBetween(count, 0, 3); host.planSeats(); host.sendLobby(); };
  host.setCharging = (on) => { if (host.phase === "lobby") { host.charging = Boolean(on); host.sendLobby(); } };
  host.mixTeams = () => { host.teamMix++; host.planSeats(); host.sendLobby(); };
  host.whyNotStart = () => {
    if (host.phase !== "lobby" && host.phase !== "over") return "Wait a second...";
    if (host.seats.length < modes[host.modeId].players.min) return "Add a robot or wait for a friend.";
    if (host.people.some((p) => !p.ready)) return "Waiting for everyone to press Ready.";
    return "";
  };
  host.lobbyNews = () => ({
    say: "lobby", version: roomVersion, session: host.session, phase: host.phase, match: host.match, mode: host.modeId, charging: host.charging,
    people: host.people.map((p) => ({ id: p.id, look: p.look, ready: p.ready })),
    seats: host.seats, result: host.phase === "over" ? host.result : null, scores: host.world ? host.world.scores.map(round2) : [],
  });
  host.sendLobby = (to) => {
    if (!host.transport || host.offline) return;
    host.transport.send("lobby", host.lobbyNews(), to);
  };

  // ----- Starting: everyone must say "got it!" before the match begins -----
  host.start = () => {
    if (host.whyNotStart()) return false;
    host.problem = "";
    host.match++;
    host.phase = "starting";
    host.startWait = online.startAckSeconds;
    host.acks = new Set([host.id]);
    host.planSeats();
    host.stats = createStats();
    host.world = createWorld({ mode: modes[host.modeId], seats: host.seats, charging: host.charging, seed: seed === null ? Math.floor(Math.random() * 1e9) : seed });
    host.brains = createRobots(host.world);
    Object.assign(host, { result: null, seen: {}, order: 0, leftoverTime: 0, outbox: [], myInput: noInput() });
    host.sendLobby();
    host.tryBegin();
    return true;
  };
  host.tryBegin = () => {
    if (host.people.every((p) => host.acks.has(p.id))) { host.phase = "playing"; host.sendLobby(); host.sendWorld(true); }
  };
  host.cancelStart = (why) => { host.phase = "lobby"; host.world = null; host.problem = why; host.planSeats(); };
  host.backToLobby = () => {
    host.phase = "lobby";
    host.world = null;
    host.result = null;
    host.people.forEach((p) => { p.ready = p.id === host.id; });
    host.planSeats();
    host.sendLobby();
  };

  // ----- Playing -----
  host.hearInput = (data, from) => {
    if (host.phase !== "playing") return;
    const seat = host.seats.findIndex((s) => s.id === from); // from comes from Trystero, not from the message
    const input = readInput(data);
    if (seat < 0 || !input || input.match !== host.match) return;
    const seen = host.seen[seat] || (host.seen[seat] = { order: 0, age: 0, count: 0, windowStart: host.world.time });
    if (input.order <= seen.order) return; // old news, or the same message twice
    if (host.world.time - seen.windowStart > 1) { seen.windowStart = host.world.time; seen.count = 0; }
    if (++seen.count > online.mostInputsPerSecond) return;
    seen.order = input.order;
    seen.age = 0;
    const fighter = host.world.fighters.find((f) => f.kind === "player" && f.seat === seat);
    if (fighter) Object.assign(fighter.input, { x: input.x, y: input.y, action: input.action, dash: input.dash, power: input.power, letGo: input.letGo, canceled: input.canceled, saw: input.saw });
  };

  host.update = (seconds) => {
    host.lobbyWait -= seconds;
    if (host.lobbyWait <= 0) { host.lobbyWait = 1; host.sendLobby(); } // also tells guests we're still here
    if (host.phase === "starting") {
      host.startWait -= seconds;
      if (host.startWait <= 0) { host.cancelStart("A friend's phone didn't answer. Try again!"); host.sendLobby(); }
    }
    if (host.phase !== "playing") return;
    // If the phone was busy or asleep, skip the lost time. Don't rush to catch up.
    host.leftoverTime = Math.min(host.leftoverTime + seconds, 5 * tickSeconds);
    while (host.leftoverTime >= tickSeconds && host.phase === "playing") {
      host.leftoverTime -= tickSeconds;
      host.tick();
    }
    host.sendWait -= seconds;
    if (host.sendWait <= 0) {
      host.sendWait = Math.max(0, host.sendWait + 1 / online.snapshotsPerSecond);
      host.sendWorld();
    }
  };

  host.tick = () => {
    const { world } = host;
    const me = world.fighters.find((f) => f.seat === 0);
    if (me) Object.assign(me.input, host.myInput);
    for (const seat in host.seen) {
      host.seen[seat].age++;
      const fighter = world.fighters.find((f) => f.kind === "player" && f.seat === Number(seat));
      if (fighter && host.seen[seat].age > online.inputDeadline / tickSeconds) {
        fighter.input.x = fighter.input.y = 0;
        fighter.input.canceled = fighter.input.action; // we'd never hear them let go, so stop the charge
      }
    }
    runRobots(world, host.brains);
    stepWorld(world);
    countStats(host.stats, world);
    if (world.news.length) {
      host.outbox.push(...world.news);
      host.listeners.forEach((listen) => world.news.forEach(listen));
      world.news = [];
    }
    if (world.result) {
      host.result = world.result;
      host.phase = "over";
      host.sendWorld(true);
      host.people.forEach((p) => { p.ready = p.id === host.id; });
      host.sendLobby();
    }
  };

  // A slow phone gets fewer snapshots, never a growing pile of old ones.
  host.sendWorld = (must = false) => {
    if (host.offline) { host.outbox = []; return; }
    const friends = host.people.filter((p) => p.id !== host.id);
    if (friends.length) {
      const snapshot = makeSnapshot(host.world, host.match, ++host.order, host.seen);
      for (const { id } of friends) {
        if (host.busy.has(id) && !must) continue;
        host.busy.add(id);
        host.transport.send("world", snapshot, id).then(() => host.busy.delete(id));
      }
      if (host.outbox.length) host.transport.send("event", { m: host.match, list: host.outbox });
    }
    host.outbox = [];
  };

  // What the screen should draw, partway between two ticks so it looks smooth.
  host.getView = () => {
    const { world } = host;
    if (!world) return null;
    const part = host.phase === "playing" ? host.leftoverTime / tickSeconds : 1;
    const between = (thing) => ({
      ...thing,
      x: thing.oldX + (thing.x - thing.oldX) * part,
      y: thing.oldY + (thing.y - thing.oldY) * part,
      z: thing.oldZ + (thing.z - thing.oldZ) * part,
    });
    const me = world.fighters.find((f) => f.seat === 0);
    const action = me && !me.gone ? chooseAction(world, me) : { label: "HIT", target: 0 };
    return {
      arena: world.arena, mode: world.mode, charging: world.charging, time: world.time, countdown: world.countdown, clock: world.clock,
      scores: world.scores, walls: world.walls, seats: host.seats, mySeat: 0,
      fighters: world.fighters.filter((f) => !f.gone).map(between), items: world.items.map(between), ...movesView(world, between),
      modeInfo: world.mode.getPublicState(world.api), label: action.label, target: action.target,
    };
  };
  host.leave = () => (host.transport ? host.transport.leave() : Promise.resolve());
  return host;
}

// Shots and zones the way the screen wants them
function movesView(world, between = (thing) => thing) {
  return {
    shots: world.shots.map((s) => between({ id: s.id, look: s.effect.look, x: s.x, y: s.y, z: 0, oldX: s.oldX, oldY: s.oldY, oldZ: 0, face: Math.atan2(s.cast.dirY, s.cast.dirX), owner: s.cast.owner.id })),
    zones: world.zones.map((z) => ({ id: z.id, effect: z.effect, x: z.x, y: z.y, left: z.left, follows: z.effect.follows ? z.cast.owner.id : 0 })),
  };
}
