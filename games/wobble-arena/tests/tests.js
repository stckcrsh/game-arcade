// ===== TESTS: does the game follow its own rules? =====
const tests = [];
function test(name, run) { tests.push({ name, run }); }
function check(truth, message) { if (!truth) throw new Error(message); }

function runTests(print) {
  let failed = 0;
  for (const { name, run } of tests) {
    try { const note = run(); print("ok    " + name + (note ? "  (" + note + ")" : "")); }
    catch (error) { failed++; print("FAIL  " + name + ": " + (error.stack || error)); }
  }
  print(failed ? failed + " of " + tests.length + " FAILED" : "All " + tests.length + " tests passed");
  return failed;
}

// ----- Helpers -----
// A big empty arena and a mode with no rules, so tests only see the engine.
arenas.testRoom = {
  name: "Test", width: 3000, height: 1000, walls: [], pits: [], gates: [], rams: [], springs: [], items: [],
  spawns: [{ x: 500, y: 500 }, { x: 580, y: 500 }, { x: 500, y: 200 }, { x: 900, y: 200 }], spots: {},
};
const plainMode = {
  id: "plain", arena: "testRoom", teams: 0, players: { min: 1, max: 4 }, createState: () => ({}), onStart() {}, onTick() {}, onNews() {},
  getInteraction: () => null, doInteraction() {}, getResult: () => null, getPublicState: () => ({}), robotGoal: () => ({ x: 500, y: 500 }), markers: () => [],
};
function testWorld(count = 2) {
  const world = createWorld({ mode: plainMode, seats: Array.from({ length: count }, () => ({ team: 0 })), seed: 5 });
  world.countdown = 0;
  world.fighters[0].face = 0;
  return world;
}
function run(world, seconds, each) {
  for (let i = 0; i < Math.round(seconds * 60); i++) { if (each) each(i); stepWorld(world); }
}
const hitRules = () => ({ dirX: 1, dirY: 0, kind: "hit", ...combat.hit });

// ----- Fighting -----
test("a hit adds wobble once, and wobble fades to 0", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.input.action = 1;
  run(world, 0.3);
  check(b.wobble === 16, "wobble was " + b.wobble);
  check(world.news.filter((n) => n.type === "Impact").length === 1, "one swing should hit once");
  run(world, 0.4 + 16 / 24 + 0.3);
  check(b.wobble === 0, "wobble should fade, was " + b.wobble);
});

test("the same hit sends a wobbly fighter much farther", () => {
  const slide = (wobble) => {
    const world = testWorld(1), f = world.fighters[0];
    f.wobble = wobble;
    f.safe = 0;
    giveImpact(world, { target: f, ...hitRules() });
    run(world, 2);
    return f.x - 500;
  };
  const steady = slide(0), wobbly = slide(84);
  check(steady > 30, "a steady fighter still moves");
  check(wobbly > steady * 1.8, steady + " and " + wobbly);
  return Math.round(steady) + " steps when steady, " + Math.round(wobbly) + " when wobbly";
});

test("full wobble never removes a player; they fall over and get up", () => {
  const world = testWorld(1), f = world.fighters[0];
  f.wobble = 100;
  giveImpact(world, { target: f, ...hitRules() });
  check(f.down > 0, "should be knocked down");
  run(world, combat.knockdownSeconds + 0.05);
  check(f.down === 0 && f.safe > 0 && f.wobble <= 25, "should be up again and safe");
  check(!f.gone && f.out <= 0, "still in the game");
  check(!("health" in f) && !("hp" in f), "no health anywhere");
});

test("three attackers can't stun somebody forever", () => {
  const world = testWorld(1), f = world.fighters[0];
  let free = 0, stuck = 0, longest = 0;
  run(world, 12, (i) => {
    f.x = 1500; f.y = 500; // hold them in place, the worst case
    if (i % 9 === 0) giveImpact(world, { target: f, ...hitRules() });
    if (canAct(f)) { free++; stuck = 0; } else longest = Math.max(longest, ++stuck);
  });
  check(longest / 60 <= combat.knockdownSeconds + combat.stumbleSeconds, "stuck for " + longest / 60);
  check(free / 720 > 0.35, "free only " + free / 720);
  return "could act " + Math.round(free / 7.2) + "% of the time";
});

test("dash dodges a hit and has a cooldown", () => {
  const world = testWorld(), [, b] = world.fighters;
  b.input.dash = 1;
  run(world, 1 / 60);
  check(b.dodge > 0, "dodging");
  check(!giveImpact(world, { target: b, ...hitRules() }), "the hit should miss");
  b.input.dash = 2;
  run(world, 0.5);
  check(world.news.filter((n) => n.type === "Dash").length === 1, "second dash was too soon");
  run(world, 1.3);
  b.input.dash = 3;
  run(world, 0.1);
  check(world.news.filter((n) => n.type === "Dash").length === 2, "dash works again later");
});

test("hits never turn you around to hit someone behind you", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.x = 430;
  a.input.action = 1;
  run(world, 0.4);
  check(b.wobble === 0 && Math.abs(a.face) < 0.01, "should have missed");
});

// ----- Moving -----
test("very fast things never go through a wall", () => {
  const world = testWorld(1), f = world.fighters[0];
  world.arena = { ...world.arena, walls: [{ x: 700, y: 0, w: 20, h: 1000 }] };
  const crate = addItem(world, "crate", 600, 700);
  Object.assign(crate, { state: "flying", knockX: 5000, z: 30, liftSpeed: 100 });
  f.knockX = 1500; f.dash = 0.17; f.dashX = 1;
  run(world, 1, () => check(f.x < 700 && crate.x < 700, "went through"));
});

test("letting go of the joystick stops you", () => {
  const world = testWorld(1), f = world.fighters[0];
  f.input.y = 1;
  run(world, 0.5);
  f.input.y = 0;
  run(world, 0.3);
  const { y } = f;
  run(world, 0.5);
  check(Math.abs(f.y - y) < 0.01, "still sliding");
});

test("goo: you drop your things, then pop back", () => {
  const world = createWorld({ mode: modes.orb, seats: [{}, {}], seed: 2 });
  world.countdown = 0;
  const f = world.fighters[0], orb = findItem(world, world.modeState.orb);
  Object.assign(f, { x: 600, y: 120, holding: orb.id, holdingKind: "orb" });
  Object.assign(orb, { state: "carried", holder: f.id });
  run(world, 0.05);
  check(f.out > 0 && !f.holding && !orb.holder, "should have fallen in and dropped it");
  run(world, 1.6);
  check(f.out <= 0 && f.x !== 600, "should be back");
  run(world, 2);
  check(!orb.away && !arenas.gooGarden.pits.some((p) => inBox(orb, p)), "the orb came back too");
});

test("the ram gives a big wobble once per bonk", () => {
  const world = createWorld({ mode: modes.orb, seats: [{}, {}], seed: 2 });
  world.countdown = 0;
  const f = world.fighters[0];
  let most = 0;
  f.x = 60; f.y = 360;
  run(world, 7, () => { most = Math.max(most, f.wobble); });
  const rams = world.news.filter((n) => n.kind === "ram" && n.who === f.id).length;
  check(rams === 1 && most >= 45, rams + " rams, wobble " + most);
});

// ----- Items -----
test("two people grab the same crate: only one gets it", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.x = 640; b.face = Math.PI; b.team = a.team = 0; // friends, so ACTION picks up instead of hitting
  const crate = addItem(world, "crate", 570, 500);
  a.input.action = b.input.action = 1;
  run(world, 0.05);
  check([a, b].filter((f) => f.holding === crate.id).length === 1, "exactly one owner");
});

test("a thrown crate hits once, then can be picked up again", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.x = 800;
  const crate = addItem(world, "crate", 540, 500);
  a.input.action = 1;
  run(world, 0.1);
  check(a.holding === crate.id, "picked up");
  a.input.action = 2;
  run(world, 3);
  const hits = world.news.filter((n) => n.type === "Impact" && n.kind === "crate");
  check(hits.length === 1 && hits[0].who === b.id && hits[0].wobble === 22, JSON.stringify(hits));
  check(crate.state === "idle" && !crate.holder, "should be resting");
});

test("a strong hit on an unsteady fighter knocks the orb loose, a light one doesn't", () => {
  for (const [wobble, drops] of [[10, false], [60, true]]) {
    const world = createWorld({ mode: modes.orb, seats: [{}, {}], seed: 2 });
    world.countdown = 0;
    const f = world.fighters[0], orb = findItem(world, world.modeState.orb);
    f.x = 540; f.y = 360;
    f.input.action = 1;
    run(world, 0.05);
    check(f.holding === orb.id, "holding the orb");
    f.wobble = wobble;
    giveImpact(world, { target: f, ...hitRules() });
    check(Boolean(f.holding) !== drops, "wobble " + wobble);
    if (drops) check(!canGrab(f, orb) && !grabItem(world, world.fighters[1], orb), "nobody can grab it straight away");
  }
});

// ----- Modes -----
function robotMatch(modeId, count, seed) {
  const seats = Array.from({ length: count }, (_, i) => ({ robot: true, team: i % 2 }));
  const world = createWorld({ mode: modes[modeId], seats, seed }), brains = createRobots(world);
  const counts = {};
  let ticks = 0;
  while (!world.result && ticks < 60 * 300) {
    runRobots(world, brains);
    stepWorld(world);
    ticks++;
    world.news.forEach((n) => { counts[n.type] = (counts[n.type] || 0) + 1; });
    world.news = [];
    for (const f of world.fighters) {
      check(Number.isFinite(f.x + f.y + f.z + f.knockX + f.wobble), "broken number");
      check(f.x >= 0 && f.y >= 0 && f.x <= world.arena.width && f.y <= world.arena.height, "left the arena");
      check(f.wobble >= 0 && f.wobble <= 100, "wobble " + f.wobble);
    }
  }
  return { world, counts, seconds: Math.round(ticks / 60) };
}
for (const [modeId, count] of [["orb", 2], ["orb", 4], ["goblin", 2], ["goblin", 4]]) {
  test("robots can finish " + modes[modeId].name + " with " + count + " players", () => {
    const notes = [];
    for (let seed = 1; seed <= 5; seed++) {
      const { world, counts, seconds } = robotMatch(modeId, count, seed);
      check(world.result, "never ended");
      check(Math.max(...world.scores) > 0, "nobody scored: " + JSON.stringify(counts));
      notes.push(world.scores.map(Math.floor).join("-") + " in " + seconds + "s");
    }
    return notes.join(", ");
  });
}

test("the same seed plays the exact same match", () => {
  const a = robotMatch("orb", 4, 9), b = robotMatch("orb", 4, 9);
  check(JSON.stringify(a.world.scores) === JSON.stringify(b.world.scores) && a.seconds === b.seconds, "different");
});

test("a tie goes to sudden death, then a draw", () => {
  const world = createWorld({ mode: modes.orb, seats: [{}, {}], seed: 1 });
  world.countdown = 0;
  world.clock.left = 0.05;
  run(world, 0.2);
  check(world.clock.phase === "sudden" && !world.result, "should be sudden death");
  run(world, orbRush.suddenSeconds);
  check(world.result && world.result.winner === -1, "should be a draw");
});

test("goblins: both teams near means no claim; one team claims; a sack scores 1", () => {
  const world = createWorld({ mode: modes.goblin, seats: [{ team: 0 }, { team: 1 }], seed: 1 });
  world.countdown = 0;
  const [a, b] = world.fighters;
  run(world, 1.1);
  const goblin = world.fighters.find((f) => f.kind === "goblin");
  const stand = (f, x) => () => { f.x = goblin.x + x; f.y = goblin.y; };
  const standA = stand(a, -70), standB = stand(b, 70);
  run(world, 2, () => { standA(); standB(); });
  check(goblin.team === neutralTeam, "contested goblins wait");
  b.x = 1600; b.y = 330;
  run(world, 1.6, standA);
  check(goblin.team === 0, "team 0 claimed it");
  a.x = 200; a.y = 330;
  run(world, 14);
  check(world.scores[0] === 1 && world.scores[1] === 0, "scores " + world.scores);
});

test("goblins drop sacks from the same wobble rules, and players can deliver them", () => {
  const world = createWorld({ mode: modes.goblin, seats: [{ team: 0 }, { team: 1 }], seed: 1 });
  world.countdown = 0;
  const [a, b] = world.fighters;
  run(world, 1.1);
  const goblin = world.fighters.find((f) => f.kind === "goblin");
  goblin.team = 0;
  world.modeState.goblins[0].job = goblinJobs.marching;
  goblin.wobble = 60;
  giveImpact(world, { source: b, target: goblin, ...hitRules() });
  const sack = world.items.find((i) => i.kind === "supply");
  check(!sack.holder, "dropped");
  run(world, 0.7);
  Object.assign(b, { x: sack.x + 30, y: sack.y, wobble: 0, stun: 0 });
  b.input.action = 1;
  run(world, 0.05);
  check(b.holding === sack.id, "player picked it up");
  b.input.action = 2; // far from the gate, so this must only pass it, never score
  run(world, 0.05);
  check(world.scores[1] === 0 && !b.holding, "no scoring from far away");
  Object.assign(sack, { state: "idle", knockX: 0, holdOff: 0, loserHoldOff: 0, liftSpeed: 0, z: 0 });
  check(grabItem(world, b, sack), "grab again");
  b.x = 90; b.y = 450;
  b.input.action = 3;
  run(world, 0.05);
  check(world.scores[1] === 1, "delivered");
});

test("a brand new mode works without touching the engine", () => {
  // King of the middle: 1 point a second for standing in the center.
  const mode = {
    ...plainMode, id: "middle", arena: "gooGarden", players: { min: 2, max: 4 },
    onStart(tools) { tools.clock.left = 20; },
    onTick(tools, seconds) {
      for (const p of tools.players) if (Math.hypot(p.x - 600, p.y - 360) < 120) tools.addPoints(p.seat, seconds);
      runClock(tools, seconds);
    },
    getResult(tools) { return clockResult(tools, { winScore: 5, suddenSeconds: 0 }); },
  };
  const world = createWorld({ mode, seats: [{}, {}], seed: 3 });
  world.countdown = 0;
  Object.assign(world.fighters[1], { x: 600, y: 360 });
  run(world, 6);
  check(world.result && world.result.winner === 1, "player 2 should win");
});

test("goblins and robots can walk everywhere they need to", () => {
  for (const id of ["gooGarden", "goblinLane", "playground"]) {
    const arena = arenas[id], goals = [...arena.spawns, ...arena.items];
    for (const from of arena.spawns) for (const to of goals) {
      let spot = { ...from }, steps = 0;
      while (Math.hypot(spot.x - to.x, spot.y - to.y) > 5 && steps++ < 40) spot = { ...nextStep(arena, spot, to) };
      check(steps < 40, id + " can't get from " + JSON.stringify(from) + " to " + JSON.stringify(to));
    }
  }
});

// ----- Online: a host and guests over a pretend internet -----
function pretendRoom({ guests = 3, modeId = "orb", robots = 0, ...weather } = {}) {
  let n = 42;
  const dice = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
  const net = createPretendInternet({ ...weather, dice });
  const host = createHost({ look: { name: 0, color: 0, hat: 0 }, robots, modeId, seed: 7 });
  host.attach(net.join("host", host));
  const list = [];
  for (let i = 0; i < guests; i++) {
    const guest = createGuest({ look: { name: 0, color: 0, hat: 0 } });
    guest.attach(net.join("guest" + i, guest));
    list.push(guest);
  }
  const room = {
    net, host, guests: list,
    move(seconds, each) {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        if (each) each(i);
        net.move(1 / 60);
        host.update(1 / 60);
        list.forEach((g) => g.update(1 / 60));
      }
    },
    begin() {
      room.move(1.5);
      list.forEach((g) => g.setReady(true));
      room.move(0.5);
      check(host.start(), "start: " + host.whyNotStart());
      room.move(1);
    },
  };
  return room;
}
const wifi = { delay: 0.03, shake: 0.02, repeat: 0.1 };

test("4 phones join, get different colors, and must be ready to start", () => {
  const { host, guests, move } = pretendRoom(wifi);
  move(1.5);
  check(host.people.length === 4 && guests.every((g) => g.phase === "lobby" && g.people.length === 4), "everyone is in");
  check(new Set(host.people.map((p) => p.look.color)).size === 4, "4 colors");
  check(!host.start(), "can't start yet");
  guests.forEach((g) => g.setReady(true));
  move(0.5);
  check(host.start(), "can start now");
  move(1);
  check(host.phase === "playing" && guests.every((g) => g.phase === "playing"), "everyone is playing");
});

test("all 4 phones move at the same time and agree, with lag, shaking and repeats", () => {
  const room = pretendRoom({ delay: 0.06, shake: 0.05, repeat: 0.2 });
  const { host, guests } = room;
  room.begin();
  room.move(2.5);
  guests.forEach((g, i) => Object.assign(g.myInput, { x: i === 1 ? -1 : 0, y: i === 1 ? 0 : i ? -1 : 1 }));
  host.myInput.x = 1;
  let worst = 0;
  const before = host.world.fighters.map((f) => [f.x, f.y]);
  room.move(0.6, () => {
    for (const g of guests) worst = Math.max(worst, Math.hypot(g.fixX, g.fixY));
  });
  const moved = host.world.fighters.filter((f) => f.kind === "player").map((f, i) => Math.hypot(f.x - before[i][0], f.y - before[i][1]));
  check(moved.every((far) => far > 60), "moved " + moved.map(Math.round));
  guests.forEach((g) => Object.assign(g.myInput, { x: 0, y: 0 }));
  host.myInput.x = 0;
  room.move(1.5);
  for (const g of guests) {
    for (const f of g.getView().fighters) {
      const real = host.world.fighters.find((r) => r.id === f.id);
      check(Math.hypot(real.x - f.x, real.y - f.y) < 3, "phones disagree about where someone is");
    }
    check(g.getView().scores.every((s, i) => Math.abs(s - host.world.scores[i]) < 0.2), "scores agree");
  }
  return "biggest correction " + Math.round(worst) + " steps";
});

test("one press is one hit, even when every message arrives twice", () => {
  const room = pretendRoom({ guests: 1, delay: 0.02, repeat: 1 });
  room.begin();
  room.move(3);
  let swings = 0;
  room.host.listeners.push((n) => { if (n.type === "Swing") swings++; });
  room.guests[0].myInput.action++;
  room.guests[0].pressed();
  room.move(2);
  check(swings === 1, swings + " swings");
});

test("cheating and broken messages change nothing", () => {
  const room = pretendRoom({ guests: 2, ...wifi });
  room.begin();
  room.move(3);
  const { host, guests: [cheat, victim] } = room;
  const scores = JSON.stringify(host.world.scores), before = host.world.fighters.map((f) => f.x + f.y).join();
  const send = (channel, data) => cheat.transport.send(channel, data);
  const fake = makeSnapshot(host.world, host.match, 999999, {});
  fake.s = [99, 99, 99];
  send("world", fake); // pretending to be the host
  send("event", { m: host.match, list: [{ number: 9999, type: "Over" }] });
  send("lobby", { ...host.lobbyNews(), phase: "over", scores: [0, 99, 0] });
  for (const bad of [null, 5, "hi", {}, [], [host.match, 1e6, NaN, 0, 1, 1], [host.match, 1e6, "1", 0, 0, 0], [host.match - 1, 1e6, 1, 0, 9, 9],
    [host.match, -5, 1, 1, 1, 1], { score: 100 }, [host.match, 1e6, 1e9, 0, 0, 0]]) send("input", bad);
  room.move(0.5);
  check(JSON.stringify(host.world.scores) === scores, "host scores changed");
  check(host.world.fighters.map((f) => f.x + f.y).join() === before, "somebody moved");
  check(victim.phase === "playing" && Math.max(...victim.getView().scores) < 1, "the other guest believed a fake");
  check(Math.hypot(readInput([1, 1, 9, 9, 0, 0]).x, readInput([1, 1, 9, 9, 0, 0]).y) <= 1.0001, "speed cheating");
});

test("a phone that goes quiet stops walking", () => {
  const room = pretendRoom({ guests: 1 });
  room.begin();
  room.move(3);
  const [guest] = room.guests;
  guest.myInput.y = -1;
  room.move(0.2);
  guest.update = () => {}; // the phone froze
  room.move(1);
  const fighter = room.host.world.fighters[1], y = fighter.y;
  room.move(0.5);
  check(fighter.input.y === 0 && Math.abs(fighter.y - y) < 0.01, "still walking");
});

test("a guest leaving drops the orb, and the match goes on or ends", () => {
  const room = pretendRoom({ guests: 2, ...wifi });
  room.begin();
  room.move(3);
  const { host, guests, net } = room, orb = findItem(host.world, host.world.modeState.orb);
  const f = host.world.fighters[1];
  f.x = 560; f.y = 360;
  grabItem(host.world, f, orb);
  net.unplug("guest0");
  check(!orb.holder && f.gone && host.phase === "playing", "dropped it, others play on");
  net.unplug("guest1");
  check(host.phase === "over" && host.result.reason, "one player left, so it ends");
});

test("the host leaving closes the room for everyone", () => {
  const room = pretendRoom({ guests: 2, ...wifi });
  room.begin();
  room.net.unplug("host");
  room.move(0.5);
  check(room.guests.every((g) => g.phase === "lost" && g.problem), "guests should be told");
});

test("a frozen host shows a warning, and time doesn't jump ahead after", () => {
  const room = pretendRoom({ guests: 1, ...wifi });
  room.begin();
  room.move(3);
  const [guest] = room.guests, tick = room.host.world.tick;
  for (let i = 0; i < 180; i++) { room.net.move(1 / 60); guest.update(1 / 60); }
  check(guest.isWarning(), "should warn");
  room.host.update(3); // the host's phone wakes up after 3 seconds
  check(room.host.world.tick - tick <= 5, "rushed " + (room.host.world.tick - tick) + " ticks");
  room.move(0.3);
  check(!guest.isWarning(), "warning goes away");
});

test("different versions and full rooms get a clear message", () => {
  const { net, host, move } = pretendRoom({ guests: 3 });
  move(1);
  const extra = createGuest({ look: {} });
  extra.attach(net.join("extra", extra));
  for (let i = 0; i < 30; i++) { net.move(1 / 60); extra.update(1 / 60); }
  check(extra.phase === "lost" && /full/.test(extra.problem), "full: " + extra.problem);
  let answer = null;
  host.transport.send = (channel, data) => { answer = data; return Promise.resolve(); };
  host.onMessage("lobby", { say: "hello", version: "old" }, "someone");
  check(answer.why === "version", "version");
});

test("play a whole online match, then a rematch, with nothing doubled", () => {
  const room = pretendRoom({ guests: 1, robots: 2, ...wifi });
  room.begin();
  const { host, guests: [guest] } = room;
  const things = () => [host.world.fighters.length, host.world.items.length].join();
  const first = things();
  for (let i = 0; i < 160 && host.phase === "playing"; i++) room.move(1);
  room.move(1);
  check(host.phase === "over" && guest.phase === "over", host.phase + " " + guest.phase);
  check(guest.result.winner === host.result.winner, "same winner");
  check(JSON.stringify(guest.getView().scores) === JSON.stringify(host.world.scores.map(round2)), "same final score");
  guest.setReady(true);
  room.move(0.5);
  check(host.start(), "rematch starts");
  room.move(1);
  check(things() === first && guest.phase === "playing" && guest.match === 2, "clean rematch");
  check(host.world.scores.every((s) => s === 0), "scores start at 0");
  const sizes = room.net.log.filter((m) => m.channel === "world").map((m) => m.size);
  return "snapshots are about " + Math.round(sizes.reduce((a, b) => a + b) / sizes.length) + " letters";
});

test("Goblin Rush online: guests see the same goblins and score", () => {
  const room = pretendRoom({ guests: 1, robots: 2, modeId: "goblin", ...wifi });
  room.begin();
  for (let i = 0; i < 60 && Math.max(...room.host.world.scores) < 1; i++) room.move(1);
  const { host, guests: [guest] } = room;
  check(Math.max(...host.world.scores) >= 1, "somebody should have scored in a minute");
  room.move(0.2);
  check(JSON.stringify(guest.getView().scores) === JSON.stringify(host.world.scores), "scores");
  const goblins = (list) => list.filter((f) => f.kind === "goblin").map((f) => f.id).join();
  check(goblins(guest.getView().fighters) === goblins(host.world.fighters), "goblins");
});
