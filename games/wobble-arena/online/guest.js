// ===== THE GUEST: everyone who isn't the host =====
// A guest sends its joystick and buttons, and draws what the host says is true.
// To feel quick, it also guesses where its own fighter is, then fixes the guess.
function createGuest({ look }) {
  const guest = {
    isHost: false, offline: false, id: "", transport: null, hostId: "",
    phase: "finding", // finding, lobby, starting, playing, over or lost
    session: 0, match: 0, modeId: modeOrder[0], charging: chargeRules.on, people: [], seats: [], mySeat: -1,
    look: cleanLook(look), result: null, scores: [], problem: "",
    connected: false, helloWait: 0, findingFor: 0, sinceHost: 0,
    now: 0, clockGap: null, snapshots: [], lastOrder: 0,
    guess: null, history: [], inputOrder: 0, sendWait: 0, leftoverTime: 0, fixX: 0, fixY: 0,
    waitingNews: [], lastNews: 0, listeners: [], snapshotCount: 0,
    myInput: noInput(),
  };

  guest.attach = (transport) => { guest.transport = transport; guest.id = transport.id; };
  guest.onJoin = (id) => { guest.connected = true; guest.sayHello(id); };
  guest.sayHello = (id) => guest.transport && guest.transport.send("lobby", { say: "hello", version: roomVersion, look: guest.look }, id);
  guest.onLeave = (id) => {
    if (id === guest.hostId) guest.lose("The host left, so this room is closed.");
  };
  guest.lose = (why) => { guest.phase = "lost"; guest.problem = why; };

  guest.onMessage = (channel, data, from) => {
    if (guest.phase === "lost" || !data || typeof data !== "object") return;
    if (channel === "lobby") guest.hearLobby(data, from);
    if (from !== guest.hostId) return; // only the host may tell us what is happening
    guest.sinceHost = 0;
    if (channel === "world") guest.hearSnapshot(data);
    if (channel === "event") guest.hearNews(data);
  };

  guest.hearLobby = (data, from) => {
    if (data.say === "no") {
      if (guest.hostId) return;
      guest.lose(data.why === "version" ? "Your game and the host's game are different versions. Both of you: refresh the page!"
        : "That room is full.");
      return;
    }
    if (data.say !== "lobby" || !modes[data.mode] || !Array.isArray(data.people) || !Array.isArray(data.seats)) return;
    if (data.version !== roomVersion) { guest.lose("Your game and the host's game are different versions. Both of you: refresh the page!"); return; }
    if (!guest.hostId) { guest.hostId = from; guest.session = data.session; }
    if (from !== guest.hostId || data.session !== guest.session) return;
    if (!isWhole(data.match, guest.match, 1e9)) return; // from an older match
    guest.people = data.people;
    guest.modeId = data.mode;
    guest.charging = Boolean(data.charging);
    if (guest.guess) guest.guess.charging = guest.charging;
    guest.seats = data.seats;
    guest.scores = Array.isArray(data.scores) ? data.scores : [];
    guest.mySeat = data.seats.findIndex((s) => s.id === guest.id);
    const me = data.people.find((p) => p.id === guest.id);
    if (!me) { guest.phase = "finding"; return; } // the host hasn't added us yet
    guest.look = me.look;
    if (data.match !== guest.match || !guest.guess) guest.newMatch(data.match);
    if (data.phase === "starting" && guest.mySeat >= 0) guest.transport.send("lobby", { say: "ack", match: guest.match }, guest.hostId);
    guest.phase = data.phase;
    guest.result = data.result;
  };

  guest.newMatch = (match) => {
    Object.assign(guest, {
      match, snapshots: [], lastOrder: 0, clockGap: null, history: [], inputOrder: 0, fixX: 0, fixY: 0,
      waitingNews: [], lastNews: 0, myInput: noInput(),
      // A tiny world with no fighters, just for guessing our own moves
      guess: { arena: arenas[modes[guest.modeId].arena], quiet: true, charging: guest.charging, time: 0, tick: 0, walls: [], fighters: [], me: null },
    });
  };

  guest.setReady = (ready) => guest.transport.send("lobby", { say: "ready", ready }, guest.hostId);
  guest.setMyLook = (newLook) => {
    guest.look = cleanLook(newLook);
    if (guest.hostId) guest.transport.send("lobby", { say: "look", look: guest.look }, guest.hostId);
  };
  guest.amReady = () => { const me = guest.people.find((p) => p.id === guest.id); return Boolean(me && me.ready); };

  // ----- News from the host -----
  guest.hearSnapshot = (data) => {
    const snapshot = readSnapshot(data);
    if (!snapshot || snapshot.match !== guest.match || snapshot.order <= guest.lastOrder) return;
    guest.lastOrder = snapshot.order;
    guest.snapshotCount++;
    guest.snapshots.push(snapshot);
    if (guest.snapshots.length > 30) guest.snapshots.shift();
    // How far apart are the host's clock and ours? Average it, so one slow message doesn't matter.
    const gap = snapshot.tick * tickSeconds - guest.now;
    if (guest.clockGap === null || Math.abs(gap - guest.clockGap) > 0.5) guest.clockGap = gap;
    else guest.clockGap += (gap - guest.clockGap) * 0.08;
    guest.fixGuess(snapshot);
  };
  guest.hearNews = (data) => {
    if (data.m !== guest.match || !Array.isArray(data.list)) return;
    for (const item of data.list.slice(0, 100)) {
      if (!item || !isWhole(item.number, guest.lastNews + 1, 1e9) || typeof item.type !== "string") continue;
      guest.lastNews = item.number;
      guest.waitingNews.push(item);
    }
  };

  // ----- Guessing my own moves -----
  // Start from what the host says, then replay the joystick moves it hasn't seen yet.
  guest.fixGuess = (snapshot) => {
    const real = snapshot.fighters.find((f) => f.seat === guest.mySeat && guest.mySeat >= 0);
    if (!real) { guest.guess.me = null; return; }
    const before = guest.guess.me;
    const me = { ...real, input: noInput(), bumpWait: 9, ramWait: Infinity, alreadyHit: [], boosts: [], gone: false };
    const held = snapshot.items.find((i) => i.id === real.holding);
    me.holdingKind = held ? held.kind : undefined;
    guest.guess.me = me;
    guest.guess.time = snapshot.tick * tickSeconds;
    guest.history = guest.history.filter((h) => h.order > real.inputOrder + real.inputAge);
    if (snapshot.countdown > 0) guest.history = [];
    for (const old of guest.history) guest.guessTick(me, old);
    if (before) {
      // Don't jump to the new spot. Remember the difference and slide it away.
      const x = before.x + guest.fixX - me.x, y = before.y + guest.fixY - me.y;
      const jumped = Math.hypot(x, y) > 160 || before.warps !== me.warps;
      guest.fixX = jumped ? 0 : x;
      guest.fixY = jumped ? 0 : y;
    }
  };
  guest.guessTick = (me, input) => {
    guest.guess.time += tickSeconds;
    updateWalls(guest.guess);
    for (const name of ["stun", "down", "safe", "hitWait", "powerWait", "chargeWait", "dashWait", "dodge"]) me[name] = Math.max(0, me[name] - tickSeconds);
    if (me.out > 0) return;
    me.input.x = input.x;
    me.input.y = input.y;
    if (input.dashed) startDash(guest.guess, me);
    guest.guessPress(me, input);
    moveFighter(guest.guess, me, tickSeconds);
    if (stepMove(me, tickSeconds) === "end") {
      const { recover, pace } = moveOf(me);
      stopMove(me);
      tire(me, recover, pace);
    }
  };
  // The same steps as charging.js, but only for how we look and walk. The host decides what
  // really happens, and its next snapshot replaces this guess. We never guess a hit.
  guest.guessPress = (me, input) => {
    const move = chargeOf(me), { tapSeconds, letGoGrace, longestHold } = chargeRules;
    if (input.pressed && canCommit(me) && me.hitWait <= 0) {
      if (!guest.guess.charging || !move) { commitMove(me, "hit"); return; }
      me.hold = tickSeconds / 2; // just started
      if (input.held) return;
    }
    if (me.hold <= 0) return;
    if (input.held) {
      me.hold += tickSeconds;
      if (me.hold >= longestHold || (me.chargeWait > 0 && me.hold > tapSeconds + letGoGrace)) me.hold = 0;
      return;
    }
    const what = me.hold <= tapSeconds + letGoGrace ? "hit" : me.hold >= move.hold - letGoGrace && me.chargeWait <= 0 ? "charge" : "";
    me.hold = 0;
    if (!what) { if (me.chargeWait <= 0) tire(me, chargeRules.cancelRecover, move.pace); return; }
    if (canCommit(me)) commitMove(me, what);
  };

  // ----- Every frame -----
  guest.update = (seconds) => {
    guest.now += seconds;
    guest.sinceHost += seconds;
    if (guest.phase === "lost") return;
    if (guest.phase === "finding") {
      guest.findingFor += seconds;
      guest.helloWait -= seconds;
      if (guest.connected && guest.helloWait <= 0) { guest.helloWait = 1; guest.sayHello(); }
      return;
    }
    if (guest.sinceHost > online.giveUpAfter) { guest.lose("We lost the host. Make a new room or join again."); return; }
    if (guest.phase === "over") guest.playNews();
    if (guest.phase !== "playing") return;
    guest.leftoverTime = Math.min(guest.leftoverTime + seconds, 5 * tickSeconds);
    while (guest.leftoverTime >= tickSeconds) {
      guest.leftoverTime -= tickSeconds;
      guest.tick();
    }
    const fade = Math.exp(-12 * seconds);
    guest.fixX *= fade;
    guest.fixY *= fade;
    guest.playNews();
  };

  let sentDash = 0, sentAction = 0;
  guest.tick = () => {
    const { myInput } = guest;
    const order = ++guest.inputOrder;
    if (myInput.dash < sentDash) sentDash = 0; // a new match started counting again
    if (myInput.action < sentAction) sentAction = 0;
    const forFighting = !myInput.saw || actionLabels[myInput.saw[0]] === "HIT";
    const move = {
      order, x: myInput.x, y: myInput.y, dashed: myInput.dash > sentDash,
      pressed: forFighting && myInput.action > sentAction, held: myInput.action > Math.max(myInput.letGo, myInput.canceled),
    };
    sentDash = myInput.dash;
    sentAction = myInput.action;
    const latest = guest.snapshots[guest.snapshots.length - 1];
    const frozen = guest.isWarning() || !latest || latest.countdown > 0;
    if (guest.guess.me && !frozen) {
      guest.history.push(move);
      if (guest.history.length > 120) guest.history.shift();
      guest.guessTick(guest.guess.me, move);
    }
    guest.sendWait -= tickSeconds;
    if (guest.sendWait <= 0) guest.sendInput();
  };
  // Every message repeats how many times each button was pressed, so a press can't get lost.
  guest.sendInput = () => {
    if (guest.phase !== "playing" || guest.mySeat < 0) return;
    guest.sendWait = 1 / online.inputsPerSecond;
    const { x, y, action, dash, power, saw, letGo, canceled } = guest.myInput;
    guest.transport.send("input", [guest.match, guest.inputOrder, round2(x), round2(y), action, dash, power, ...(saw || [0, 0]), letGo, canceled], guest.hostId);
  };
  guest.pressed = () => { guest.sendWait = 0; }; // pressing or letting go goes out on the very next tick

  guest.isWarning = () => guest.phase === "playing" && guest.sinceHost > online.warnAfter;

  // Play each sound and sparkle when our picture reaches that moment.
  guest.playNews = () => {
    const showing = guest.showingTime() / tickSeconds;
    const ready = guest.waitingNews.filter((n) => n.tick <= showing);
    if (!ready.length) return;
    guest.waitingNews = guest.waitingNews.filter((n) => n.tick > showing);
    ready.forEach((item) => guest.listeners.forEach((listen) => listen(item)));
  };
  guest.showingTime = () => {
    const latest = guest.snapshots[guest.snapshots.length - 1];
    if (!latest) return 0;
    if (guest.phase !== "playing") return latest.tick * tickSeconds;
    return Math.min(guest.now + guest.clockGap - online.smoothing, latest.tick * tickSeconds);
  };

  guest.getView = () => {
    const list = guest.snapshots;
    if (!list.length) return null;
    const time = guest.showingTime(), latest = list[list.length - 1];
    let next = list.findIndex((s) => s.tick * tickSeconds >= time);
    if (next < 0) next = list.length - 1;
    const b = list[next], a = list[Math.max(0, next - 1)];
    const size = (b.tick - a.tick) * tickSeconds;
    const part = size > 0 ? keepBetween((time - a.tick * tickSeconds) / size, 0, 1) : 1;
    const between = (thing, olds) => {
      const old = olds.find((o) => o.id === thing.id);
      if (!old || old.warps !== thing.warps || Math.hypot(old.x - thing.x, old.y - thing.y) > 220) return { ...thing }; // it popped to a new place
      return { ...thing, x: old.x + (thing.x - old.x) * part, y: old.y + (thing.y - old.y) * part, z: old.z + (thing.z - old.z) * part };
    };
    const fighters = b.fighters.map((f) => between(f, a.fighters));
    const items = b.items.map((i) => between(i, a.items));
    const guessed = guest.guess.me, real = latest.fighters.find((f) => f.seat === guest.mySeat && guest.mySeat >= 0);
    if (guessed && real && guest.phase === "playing") {
      const mine = { ...guessed, x: guessed.x + guest.fixX, y: guessed.y + guest.fixY };
      const index = fighters.findIndex((f) => f.seat === guest.mySeat);
      if (index >= 0) fighters[index] = mine; else fighters.push(mine);
      const held = items.find((i) => i.holder === mine.id);
      if (held) { held.x = mine.x; held.y = mine.y; held.z = mine.z + 44; }
    }
    const wallWorld = { arena: guest.guess.arena, time, walls: [] };
    updateWalls(wallWorld);
    return {
      arena: guest.guess.arena, mode: modes[guest.modeId], charging: guest.charging, time, countdown: latest.countdown, clock: latest.clock,
      scores: latest.scores, walls: wallWorld.walls, seats: guest.seats, mySeat: guest.mySeat, fighters, items,
      shots: b.shots.map((s) => between(s, a.shots)), zones: b.zones,
      modeInfo: latest.modeInfo, label: real ? actionLabels[real.label] || "HIT" : "", target: real ? real.target : 0,
    };
  };
  guest.leave = () => (guest.transport ? guest.transport.leave() : Promise.resolve());
  return guest;
}
