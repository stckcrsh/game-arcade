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
// A quick tap: press ACTION and let go right away.
function tap(f) { f.input.action++; f.input.letGo = f.input.action; }
const hitRules = () => ({ dirX: 1, dirY: 0, kind: "hit", ...combat.hit });

// ----- Fighting -----
test("a hit adds wobble once, and wobble fades to 0", () => {
  const world = testWorld(), [a, b] = world.fighters;
  tap(a);
  run(world, 0.3);
  check(b.wobble === combat.hit.wobble, "wobble was " + b.wobble);
  check(world.news.filter((n) => n.type === "Impact").length === 1, "one swing should hit once");
  run(world, combat.recoverDelay + combat.hit.wobble / combat.recoverPerSecond + 0.1);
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

test("full wobble is not a knockout: normal hits never knock anyone over", () => {
  const world = testWorld(1), f = world.fighters[0];
  run(world, 6, (i) => {
    f.x = 1500; f.y = 500; f.wobble = 100;
    if (i % 20 === 0) giveImpact(world, { target: f, ...hitRules(), push: 900 });
    check(f.down === 0, "knocked over by a normal hit");
  });
  check(!f.gone && f.out <= 0 && !("health" in f) && !("hp" in f), "still in the game, and no health anywhere");
});

test("only a topple move on a wobbly fighter knocks them over, and not twice in a row", () => {
  const world = testWorld(1), f = world.fighters[0], topple = () => giveImpact(world, { target: f, ...hitRules(), push: 800, topple: true });
  topple();
  check(f.down === 0, "a steady fighter keeps standing");
  f.wobble = 80;
  topple();
  check(f.down > 0, "a wobbly one falls");
  run(world, combat.knockdownSeconds + 0.05);
  check(f.down === 0 && f.safe > 0 && f.wobble <= combat.wobbleAfterKnockdown, "up again and safe");
  run(world, combat.safeAfterKnockdown + 0.1);
  f.wobble = 100;
  topple();
  check(f.down === 0, "knocked over again too soon");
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
  tap(a);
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
  tap(a); tap(b);
  run(world, 0.05);
  check([a, b].filter((f) => f.holding === crate.id).length === 1, "exactly one owner");
});

test("a thrown crate hits once, then can be picked up again", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.x = 800;
  const crate = addItem(world, "crate", 540, 500);
  tap(a);
  run(world, 0.1);
  check(a.holding === crate.id, "picked up");
  tap(a);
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
    tap(f);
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
  tap(b);
  run(world, 0.05);
  check(b.holding === sack.id, "player picked it up");
  tap(b); // far from the gate, so this must only pass it, never score
  run(world, 0.05);
  check(world.scores[1] === 0 && !b.holding, "no scoring from far away");
  Object.assign(sack, { state: "idle", knockX: 0, holdOff: 0, loserHoldOff: 0, liftSpeed: 0, z: 0 });
  check(grabItem(world, b, sack), "grab again");
  b.x = 90; b.y = 450;
  tap(b);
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
    const arena = arenas[id], goals = [...arena.spawns, ...arena.items, ...arena.gearSpots];
    const inTheWay = [...arena.walls, ...arena.pits, ...arena.gates.map((g) => ({ x: g.x, y: g.y, w: g.w + g.moveX, h: g.h + g.moveY }))];
    for (const spot of arena.gearSpots) check(!inTheWay.some((box) => Math.hypot(spot.x - keepBetween(spot.x, box.x, box.x + box.w), spot.y - keepBetween(spot.y, box.y, box.y + box.h)) < 18), id + " has gear stuck in something: " + JSON.stringify(spot));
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
function tapPhone(guest) { guest.myInput.action++; guest.myInput.letGo = guest.myInput.action; guest.pressed(); }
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
  tapPhone(room.guests[0]);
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
  for (const bad of [null, 5, "hi", {}, [], [host.match, 1e6, NaN, 0, 1, 1, 1, 0, 0, 0, 0], [host.match, 1e6, "1", 0, 0, 0, 0, 0, 0, 0, 0], [host.match - 1, 1e6, 1, 0, 9, 9, 9, 0, 0, 0, 0],
    [host.match, -5, 1, 1, 1, 1, 1, 0, 0, 0, 0], { score: 100 }, [host.match, 1e6, 1e9, 0, 0, 0, 0, 0, 0, 0, 0], [host.match, 1e6, 0, 0, 0, 0, 0.5, 0, 0, 0, 0],
    [host.match, 1e6, 0, 0, 1, 0, 0, 77, 0, 0, 0], [host.match, 1e6, 0, 0, 0, 0, 1, 0, 0, "hammer", 0, 0]]) send("input", bad);
  room.move(0.5);
  check(JSON.stringify(host.world.scores) === scores, "host scores changed");
  check(host.world.fighters.map((f) => f.x + f.y).join() === before, "somebody moved");
  check(victim.phase === "playing" && Math.max(...victim.getView().scores) < 1, "the other guest believed a fake");
  check(Math.hypot(readInput([1, 1, 9, 9, 0, 0, 0, 0, 0, 0, 0]).x, readInput([1, 1, 9, 9, 0, 0, 0, 0, 0, 0, 0]).y) <= 1.0001, "speed cheating");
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

// ----- Weapons and relics -----
const gearWeapons = weaponOrder.filter((id) => id !== "fists"), gearRelics = relicOrder.filter((id) => id !== "none");
function press(world, f, button, seconds = 1 / 60) { if (button === "action") tap(f); else f.input[button]++; run(world, seconds); }
const impactsOn = (world, f) => world.news.filter((n) => n.type === "Impact" && n.who === f.id);

test("everyone starts with fists, and all 5 weapons and 8 relics exist", () => {
  const world = createWorld({ mode: modes.orb, seats: [{}, {}, {}, {}], seed: 3 });
  check(gearWeapons.length === 5 && gearRelics.length === 8, gearWeapons + " / " + gearRelics);
  check(world.fighters.every((f) => f.weapon === "fists" && f.relic === "none" && gearStat(f, "speed") === 1), "not equal");
  for (const mode of [modes.orb, modes.goblin]) {
    const w = createWorld({ mode, seats: [{ team: 0 }, { team: 1 }], seed: 3 });
    for (const pad of w.pads) {
      check(pad.item, "empty spot");
      const twin = w.pads.find((p) => p !== pad && p.spot.pair && p.spot.pair === pad.spot.pair);
      if (twin) check(findItem(w, twin.item).gear === findItem(w, pad.item).gear, "both sides should start the same");
    }
  }
});

test("a move in the gear list with a mistake is refused", () => {
  const broken = (weapon) => { try { addWeapon(weapon); return false; } catch (error) { return true; } };
  const hit = weapons.fists.hit;
  check(broken({ id: "fists", hit }), "same id twice");
  check(broken({ id: "oops", hit: { ...hit, effects: [{ do: "explode" }] } }), "unknown effect");
  check(broken({ id: "oops", hit: { ...hit, cooldown: 0.01 } }), "cooldown too short");
  check(!weapons.oops, "it should not be added");
});

test("EQUIP takes gear, SWAP leaves the old one, and cooldowns stay", () => {
  const world = testWorld(1), f = world.fighters[0];
  addGear(world, "hammer", 530, 500);
  check(chooseAction(world, f).label === "EQUIP", "offer");
  press(world, f, "action");
  check(f.weapon === "hammer" && !world.items.length, "took it");
  press(world, f, "power", 1.2);
  const wait = f.powerWait;
  check(wait > 6, "power is waiting");
  addGear(world, "daggers", f.x + 20, f.y);
  press(world, f, "action");
  check(f.weapon === "daggers" && world.items.length === 1 && world.items[0].gear === "hammer", "swapped");
  check(f.powerWait > wait - 0.1, "swapping reset the cooldown");
  press(world, f, "power");
  check(f.casting !== "power", "used a power too soon");
  run(world, 0.8);
  press(world, f, "action"); // and back again
  check(f.weapon === "hammer" && f.powerWait > 4, "still waiting after swapping back");
  run(world, gearRules.looseSeconds + 1);
  check(!world.items.length, "old gear goes away");
});

test("two people equip the same weapon: only one gets it", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.team = b.team = 0;
  b.x = 560; b.face = Math.PI;
  addGear(world, "staff", 530, 500);
  tap(a); tap(b);
  run(world, 1 / 60);
  check([a, b].filter((f) => f.weapon === "staff").length === 1 && !world.items.length, "exactly one owner");
});

test("a staff user can still pick up gear with an enemy far away", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "staff"; b.x = 700;
  addGear(world, "boots", 530, 500);
  check(chooseAction(world, a).label === "EQUIP", "should offer the boots");
  b.x = 580;
  check(chooseAction(world, a).label === "HIT", "someone very close comes first");
});

test("the button does what the player saw, or nothing surprising", () => {
  const world = testWorld(1), f = world.fighters[0], place = (label) => actionLabels.indexOf(label);
  const item = addGear(world, "hammer", 530, 500);
  check(agreeOnAction(world, f, [place("HIT"), 0]).type === "hit", "saw HIT, so don't swap");
  check(agreeOnAction(world, f, [place("EQUIP"), item.id]).type === "equip", "saw EQUIP");
  check(agreeOnAction(world, f, [place("EQUIP"), 999]) === null, "that gear is gone");
  const goblins = createWorld({ mode: modes.goblin, seats: [{ team: 0 }, { team: 1 }], seed: 1 }), me = goblins.fighters[0];
  goblins.countdown = 0;
  grabItem(goblins, me, addItem(goblins, "supply", me.x, me.y));
  check(chooseAction(goblins, me).label === "PASS", "not at the gate");
  me.input = { ...noInput(), action: 1, letGo: 1, saw: [place("DELIVER"), 0] };
  run(goblins, 1 / 60);
  check(me.holding, "saw DELIVER but it's too far: don't drop the sack");
});

test("every weapon hits with its own numbers, and a press is one hit", () => {
  const notes = [];
  for (const id of gearWeapons) {
    const world = testWorld(), [a, b] = world.fighters;
    a.weapon = id;
    tap(a);
    run(world, 0.6);
    const hits = impactsOn(world, b);
    check(hits.length === 1 && hits[0].wobble > 0, id + " landed " + hits.length);
    notes.push(id + " " + hits[0].size);
  }
  return notes.join(", ");
});

test("one POWER press is one power, and it can't be used again too soon", () => {
  for (const id of gearWeapons) {
    const world = testWorld(1), f = world.fighters[0];
    f.weapon = id;
    f.input.power = 1;
    run(world, 1);
    f.input.power = 2;
    run(world, 1);
    check(world.news.filter((n) => n.type === "Power").length === 1, id + " cast twice");
  }
  const world = testWorld(1);
  press(world, world.fighters[0], "power", 0.5);
  check(!world.news.some((n) => n.type === "Power"), "fists have no power");
});

test("getting bonked stops a move, and the cooldown is still used up", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "hammer";
  press(world, a, "power", 0.1);
  check(a.casting === "power" && a.windup > 0, "winding up");
  giveImpact(world, { source: b, target: a, ...hitRules() });
  run(world, 1);
  check(!impactsOn(world, b).length && a.powerWait > 6, "the slam should have been stopped");
});

test("no move goes through a wall", () => {
  for (const id of gearWeapons) for (const button of ["action", "power"]) {
    const world = testWorld(), [a, b] = world.fighters;
    world.arena = { ...world.arena, walls: [{ x: 540, y: 300, w: 14, h: 400 }] };
    a.weapon = id; b.x = 590;
    if (button === "action") tap(a); else a.input.power = 1;
    run(world, 2.5, () => { check(a.x < 540, id + " went through the wall"); b.x = 590; b.y = 500; });
    check(!impactsOn(world, b).length, id + " " + button + " hit through a wall");
  }
});

test("moves never hit teammates", () => {
  for (const id of gearWeapons) for (const button of ["action", "power"]) {
    const world = testWorld(), [a, b] = world.fighters;
    a.team = b.team = 0;
    a.weapon = id;
    press(world, a, button, 2.5);
    check(!impactsOn(world, b).length, id + " " + button);
  }
});

test("the whirlwind hits 3 times at most, then goes away", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "staff"; b.x = 650;
  a.input.power = 1;
  run(world, 2.6, () => { b.x = 680; b.y = 500; });
  check(impactsOn(world, b).length === 3 && !world.zones.length, impactsOn(world, b).length + " hits");
});

test("a dagger lunge moves, hits once, and leaves DASH alone", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "daggers"; b.x = 600;
  press(world, a, "power", 0.6);
  check(a.x > 600 && a.x < 700, "lunged to " + Math.round(a.x));
  check(impactsOn(world, b).length === 1 && a.dashWait === 0 && a.dodge === 0, "one hit, no free dodge");
});

test("the shield helps friends close by, never adds up, and ends if you fall", () => {
  const push = (shields, down) => {
    const world = testWorld(4), [a, b, , friend] = world.fighters;
    for (const f of [a, b, friend]) f.team = 0;
    friend.x = 560; friend.y = 560;
    a.weapon = friend.weapon = "shield";
    if (shields > 0) a.input.power = 1;
    if (shields > 1) friend.input.power = 1;
    run(world, 0.4);
    if (down) { a.down = 0.5; run(world, 1 / 60); }
    b.knockX = b.knockY = b.wobble = 0;
    giveImpact(world, { target: b, ...hitRules() });
    return [b.wobble, Math.hypot(b.knockX, b.knockY)];
  };
  const none = push(0), one = push(1), two = push(2), fallen = push(1, true);
  check(Math.abs(one[0] / none[0] - 0.65) < 0.01 && one[1] < none[1] * 0.6, "helped " + one);
  check(two.join() === one.join(), "two shields should not add up");
  check(fallen.join() === none.join(), "should end when its owner falls");
});

test("the gauntlet pulls people and crates, but never takes the orb or gear", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "gauntlet"; b.x = 690;
  const crate = addItem(world, "crate", 500, 640), gear = addGear(world, "boots", 400, 420);
  const orb = addItem(world, "orb", 680, 500);
  grabItem(world, b, orb);
  press(world, a, "action", 1);
  check(b.x < 660 && b.x > 550 && b.holding === orb.id, "pulled to " + Math.round(b.x));
  a.x = 500; a.y = 500; b.x = 1500; b.y = 800;
  press(world, a, "power", 1.5);
  check(crate.y < 600 && !crate.holder && gear.x === 400, "crate at " + Math.round(crate.y));
});

test("relics add nothing that stays behind, and nothing goes over its limit", () => {
  const world = testWorld(1), f = world.fighters[0];
  for (let i = 0; i < 5; i++) for (const id of gearRelics) {
    addGear(world, id, f.x + 10, f.y);
    tap(f);
    run(world, 0.05);
    check(f.relic === id, "took " + id);
    world.items = [];
  }
  f.relic = "none";
  run(world, 0.1);
  for (const stat in gearRules.limits) check(gearStat(f, stat) === 1, stat + " stayed changed");
  f.relic = "boots";
  for (let i = 0; i < 9; i++) addBoost(world, f, { name: "test" + i, stat: "speed", amount: 1.5, seconds: 99 });
  check(gearStat(f, "speed") === gearRules.limits.speed[1] && f.boosts[0].left <= gearRules.longestBoost, "over the limit");
});

test("each relic does its job", () => {
  const start = (relic) => { const world = testWorld(); world.fighters[0].relic = relic; return [world, ...world.fighters]; };
  const walk = (relic) => { const [world, a, b] = start(relic); b.y = 900; a.input.x = 1; run(world, 1); return a.x - 500; };
  check(Math.abs(walk("boots") / walk("none") - 1.12) < 0.01, "boots");
  const knock = (relic) => { const [world, a] = start(relic); giveImpact(world, { target: a, ...hitRules() }); return a.knockX; };
  check(Math.abs(knock("anchor") / knock("none") - 0.75) < 0.01, "anchor");
  const dash = (relic) => { const [world, a] = start(relic); press(world, a, "dash"); return a.dashWait; };
  check(Math.abs(dash("crystal") / dash("none") - 0.8) < 0.01, "crystal");
  const fade = (relic) => { const [world, a] = start(relic); a.wobble = 80; run(world, 1); return 80 - a.wobble; };
  check(Math.abs(fade("ring") / fade("none") - 1.3) < 0.01, "ring");
  const [world, a, b] = start("frost");
  press(world, a, "action", 0.3);
  check(b.speedBoost === 0.85 && b.boosts.length === 1, "frost");
  run(world, 0.8);
  check(b.speedBoost === 1 && !b.boosts.length, "frost wears off");
  const grab = (relic) => { const [w, f] = start(relic); w.fighters[1].y = 900; return canGrab(f, addItem(w, "crate", 582, 500)); };
  check(!grab("none") && grab("magnet"), "magnet");
  const toss = (relic) => { const [w, f] = start(relic); const c = addItem(w, "crate", 540, 500); w.fighters[1].y = 900; grabItem(w, f, c); throwItem(w, f); return c.knockX; };
  check(Math.abs(toss("belt") / toss("none") - 1.2) < 0.01, "belt");
  const rush = createWorld({ mode: modes.goblin, seats: [{ team: 0 }, { team: 1 }], seed: 1 }), [me, them] = rush.fighters;
  rush.countdown = 0;
  const goblin = addFighter(rush, "goblin", me.x + 80, me.y, 0);
  me.relic = "charm";
  run(rush, 1 / 60);
  check(goblin.speedBoost === 1.15 && me.speedBoost === 1 && them.speedBoost === 1, "charm");
});

test("no powers while holding the orb, but a sack is fine", () => {
  for (const [id, kind, allowed] of [["orb", "orb", false], ["goblin", "supply", true]]) {
    const world = createWorld({ mode: modes[id], seats: [{ team: 0 }, { team: 1 }], seed: 1 }), f = world.fighters[0];
    world.countdown = 0;
    f.weapon = "shield";
    grabItem(world, f, addItem(world, kind, f.x, f.y));
    press(world, f, "power");
    check((f.casting === "power") === allowed, id);
    check(f.weapon === "shield" && f.holding, "keeps the weapon while carrying");
  }
});

test("falling in the goo keeps your gear; leaving drops it", () => {
  const world = createWorld({ mode: modes.orb, seats: [{}, {}, {}], seed: 2 });
  world.countdown = 0;
  const f = world.fighters[0];
  Object.assign(f, { x: 600, y: 120, weapon: "shield", relic: "boots" });
  addBoost(world, f, { name: "x", stat: "speed", amount: 0.8, seconds: 2 });
  run(world, 1.7);
  check(f.weapon === "shield" && f.relic === "boots" && !f.boosts.length, "kept");
  playerLeft(world, f);
  const left = world.items.filter((i) => i.fades > 0).map((i) => i.gear).sort().join();
  check(left === "boots,shield" && f.weapon === "fists", left);
});

test("lots of attackers with weapons still can't lock somebody down", () => {
  const world = testWorld(4), [me, ...others] = world.fighters;
  const kit = ["daggers", "gauntlet", "staff"];
  let free = 0, stuck = 0, longest = 0, ticks = 0;
  run(world, 20, () => {
    me.x = 1500; me.y = 500;
    others.forEach((f, i) => {
      Object.assign(f, { x: 1500 + Math.cos(i * 2.1) * 75, y: 500 + Math.sin(i * 2.1) * 75, face: i * 2.1 + Math.PI, weapon: kit[i], relic: "frost", team: 1, z: 0 });
      tap(f); f.input.power++;
    });
    ticks++;
    if (canAct(me)) { free++; stuck = 0; } else longest = Math.max(longest, ++stuck);
  });
  check(longest / 60 <= combat.knockdownSeconds + combat.stumbleSeconds, "stuck for " + longest / 60);
  check(free / ticks > 0.3, "free only " + free / ticks);
  return "could act " + Math.round(free / ticks * 100) + "% of the time";
});

test("a sixth weapon and a ninth relic need only a list of numbers", () => {
  addWeapon({ id: "fish", name: "Big Fish", icon: "🐟", about: "Slap!", power: null,
    hit: { ...weapons.fists.hit, effects: [{ do: "bonk", wobble: 40, push: 2 }] } });
  addRelic({ id: "socks", name: "Lucky Socks", icon: "🧦", about: "Fast!", stats: { speed: 1.2, throw: 1.1 } });
  const mode = { ...plainMode, gear: { weapons: { fish: 1 }, relics: { socks: 1 }, respawn: 5 } };
  arenas.testRoom.gearSpots = [{ slot: "weapon", x: 530, y: 500 }, { slot: "relic", x: 500, y: 566 }];
  const world = createWorld({ mode, seats: [{}, {}], seed: 1 }), [a, b] = world.fighters;
  world.countdown = 0; b.x = 900; a.face = 0;
  press(world, a, "action", 0.1);
  press(world, a, "action", 0.1);
  check(a.weapon === "fish" && a.relic === "socks", a.weapon + " " + a.relic);
  b.x = a.x + 80; b.y = a.y;
  press(world, a, "action", 0.3);
  check(impactsOn(world, b)[0].wobble === 40, "slap");
  run(world, 5.5);
  check(world.items.filter((i) => i.kind === "gear").length === 2, "the spots fill up again");
  // Put everything back, so the other tests see only the real gear.
  delete arenas.testRoom.gearSpots; delete weapons.fish; delete relics.socks;
  weaponOrder.pop(); relicOrder.pop();
});

test("every phone sees the same gear, cooldowns, shots and zones", () => {
  const room = pretendRoom({ guests: 2, delay: 0.06, shake: 0.04, repeat: 1 });
  room.begin();
  room.move(3);
  const { host, guests: [guest, other] } = room, { world } = host, f = world.fighters[1];
  let powers = 0;
  host.listeners.push((n) => { if (n.type === "Power") powers++; });
  world.items = world.items.filter((i) => i.kind !== "crate");
  Object.assign(f, { x: 600, y: 480, knockX: 0, knockY: 0 });
  const staff = addGear(world, "staff", 620, 480);
  room.move(0.4);
  check(guest.getView().label === "EQUIP" && guest.getView().target === staff.id, "guest is offered it: " + guest.getView().label);
  guest.myInput.saw = [actionLabels.indexOf("EQUIP"), staff.id];
  tapPhone(guest);
  room.move(0.4);
  check(f.weapon === "staff", "equipped");
  guest.myInput.power++; guest.pressed();
  room.move(0.6);
  for (const g of [guest, other]) {
    const view = g.getView(), me = view.fighters.find((p) => p.id === f.id);
    check(me.weapon === "staff" && Math.abs(me.powerWait - f.powerWait) < 0.3, "weapon and cooldown");
    check(view.zones.length === 1 && view.zones[0].effect.look === "wind", "whirlwind");
  }
  check(powers === 1, "repeated messages cast it " + powers + " times");
  guest.myInput.saw = [0, 0];
  tapPhone(guest);
  room.move(0.6);
  check(world.shots.length === 1 && other.getView().shots.length === 1, "gust");
  room.move(2.5);
  check(!world.shots.length && !world.zones.length && !guest.getView().shots.length && !guest.getView().zones.length, "all gone");
});

test("different gear means a different room version", () => {
  check(roomVersion.startsWith(gameVersion + "-"), roomVersion);
  const world = createWorld({ mode: modes.orb, seats: [{}, {}], seed: 1 });
  const fake = () => JSON.parse(JSON.stringify(makeSnapshot(world, 1, 1, {})));
  check(readSnapshot(fake()), "a real snapshot is fine");
  const spoil = [(s) => { s.f[0][fighterParts.findIndex((p) => p[0] === "weapon")] = 99; }, (s) => { s.h = [[1, 1, 1, 0, 0, 0, 0]]; },
    (s) => { s.z = [[1, 99, 2, 0, 0, 1, 0]]; }, (s) => { delete s.h; }, (s) => { s.i.find((i) => itemNames[i[1]] === "gear")[7] = -1; }];
  spoil.forEach((change, i) => { const s = fake(); change(s); check(readSnapshot(s) === null, "believed broken snapshot " + i); });
});

// ----- The fighting rework: wind up, strike, recover -----
const allMoves = weaponOrder.flatMap((id) => ["hit", "power", "charge"].map((what) => ({ id, what, move: weapons[id][what] }))).filter((m) => m.move);
function hold(world, f, seconds) { f.input.action++; run(world, seconds); f.input.letGo = f.input.action; }
function newsOf(world, type) { return world.news.filter((n) => n.type === type); }

test("every move winds up, strikes, recovers, and only then can you act again", () => {
  for (const { id, what, move } of allMoves) {
    const world = testWorld(1), f = world.fighters[0];
    f.weapon = id;
    startMove(world, f, what);
    let struck = 0, ready = 0;
    run(world, move.windup + move.active + move.recover + 0.5, (i) => {
      if (!struck && f.swing > 0) struck = i;
      if (!ready && i && !isBusy(f)) ready = i;
      if (!ready) for (const other of ["hit", "power", "charge"]) check(!startMove(world, f, other), id + " started " + other + " in the middle of " + what);
    });
    check(Math.abs(struck / 60 - move.windup) < 0.04, id + " " + what + " struck at " + struck / 60);
    check(ready / 60 >= move.windup + move.recover, id + " " + what + " was ready at " + ready / 60);
  }
});

test("presses in the middle of a move are ignored, never saved up", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.x = 1500;
  run(world, 1, (i) => { if (i < 25 && i % 3 === 0) tap(a); });
  check(newsOf(world, "Swing").length === 1 && newsOf(world, "TooSoon").length > 4, newsOf(world, "Swing").length + " swings");
});

test("a clean hit sends the target out of reach, on open ground", () => {
  const notes = [];
  for (const id of ["fists", "hammer", "daggers", "shield"]) {
    const world = testWorld(), [a, b] = world.fighters;
    a.weapon = id; b.x = a.x + 53; // as close as you can stand
    tap(a);
    run(world, weapons[id].hit.cooldown + 0.05);
    const far = Math.hypot(b.x - a.x, b.y - a.y), reach = weapons[id].hit.aim.reach * punchReach;
    check(far > reach, id + " leaves them " + Math.round(far) + " away, but it reaches " + reach);
    notes.push(id + " " + Math.round(far));
  }
  return notes.join(", ");
});

test("standing still and mashing can't keep hitting someone, on open ground or at a wall", () => {
  for (const id of ["fists", "hammer", "daggers", "shield"]) for (const wall of [false, true]) {
    const world = testWorld(), [a, b] = world.fighters;
    if (wall) world.arena = { ...world.arena, walls: [{ x: 590, y: 0, w: 60, h: 1000 }] };
    Object.assign(b, { x: 560, y: 500 });
    a.weapon = id;
    let locked = 0, longest = 0;
    run(world, 5, (i) => { if (i % 6 === 0) tap(a); locked = canAct(b) ? 0 : locked + 1; longest = Math.max(longest, locked); });
    const hits = impactsOn(world, b).length;
    check(hits <= 3, id + (wall ? " at a wall" : "") + " landed " + hits + " in 5 seconds without walking");
    check(longest <= combat.stumbleSeconds * 60 + 2, "stuck for " + longest);
  }
});

test("even a chaser can't trap somebody in a corner: they can walk or dash out", () => {
  const notes = [];
  for (const id of ["fists", "hammer", "daggers", "shield"]) {
    const world = testWorld(), [a, b] = world.fighters;
    world.arena = { ...world.arena, width: 1200, height: 720 };
    Object.assign(a, { x: 1080, y: 600, weapon: id }); Object.assign(b, { x: 1160, y: 680 });
    let free = 0, out = 0;
    run(world, 4, (i) => {
      const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      Object.assign(a.input, { x: (b.x - a.x) / far, y: (b.y - a.y) / far });
      if (i % 8 === 0) tap(a);
      if (i < 90) return; // stand there for a bit, then leave along the wall
      b.input.x = -1;
      if (canAct(b)) free++;
      if (i % 20 === 0) b.input.dash++;
      if (!out && far > 250) out = i;
    });
    check(out, id + " kept them in the corner");
    check(free / 150 > 0.6, "free only " + free / 150);
    notes.push(id + " " + ((out - 90) / 60).toFixed(1) + "s");
  }
  return "got away in: " + notes.join(", ");
});

test("missing leaves you open for longer than hitting does", () => {
  const recovery = (x) => { const world = testWorld(), [a, b] = world.fighters; b.x = x; tap(a); let busy = 0; run(world, 2, () => { if (isBusy(a)) busy++; }); return busy / 60; };
  const hit = recovery(580), miss = recovery(900);
  check(miss - hit > combat.missRecover - 0.05, hit + " and " + miss);
  // Is that long enough? Somebody waiting just out of reach sees it a quarter second late, walks in and hits first.
  const world = testWorld(), [a, b] = world.fighters;
  b.x = a.x + punchReach + 20; b.face = Math.PI;
  tap(a);
  run(world, 1.2, (i) => {
    if (i % 4 === 0) tap(a); // still mashing
    if (i > 11 + 15 && !newsOf(world, "Impact").length) { b.input.x = -1; if (b.x - a.x < punchReach - 5) tap(b); }
  });
  const first = newsOf(world, "Impact")[0];
  check(first && first.by === b.id, "the one who waited should land the first hit");
  return "hit " + hit.toFixed(2) + "s, miss " + miss.toFixed(2) + "s";
});

test("you can aim early in the wind-up, then you're locked in", () => {
  const world = testWorld(1), f = world.fighters[0];
  f.weapon = "hammer";
  tap(f);
  f.input.y = 1;
  run(world, 0.15);
  const early = f.face;
  check(early > 0.3 && early < 1, "turned " + early);
  run(world, 0.05);
  const locked = f.face;
  run(world, 0.15);
  check(f.face === locked && f.swing > 0, "kept turning");
});

test("a swing never follows somebody who steps aside, and never moves you toward them", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "hammer"; b.x = 590;
  tap(a);
  run(world, 0.2);
  Object.assign(b, { x: 500, y: 590 });
  run(world, 0.6);
  check(!impactsOn(world, b).length && Math.hypot(a.x - 500, a.y - 500) < 1, "followed them");
});

test("a timed dash beats a hammer, and the hammer can be punished", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "hammer"; b.weapon = "daggers"; b.x = 585; b.face = Math.PI;
  tap(a);
  run(world, 0.25);
  b.input.y = 1; b.input.dash++;
  run(world, 0.18);
  check(!impactsOn(world, b).length && isBusy(a), "should have missed");
  const back = () => { const far = Math.hypot(a.x - b.x, a.y - b.y); b.input.x = (a.x - b.x) / far; b.input.y = (a.y - b.y) / far; if (far < 80) tap(b); };
  run(world, 0.65, back);
  check(impactsOn(world, a).length === 1 && isBusy(a), "the dagger should land before the hammer is ready again");
});

test("DASH can't get you out of a move or its recovery, but works right after", () => {
  for (const [wait, works] of [[0.05, false], [0.2, false], [0.35, false], [0.8, true]]) {
    const world = testWorld(1), f = world.fighters[0];
    tap(f);
    run(world, wait);
    f.input.dash++;
    run(world, 2 / 60);
    check((f.dash > 0) === works, "dash after " + wait + "s");
  }
});

test("whoever gets hit can answer first: trading blows isn't won by the first punch", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.x = 555; b.face = Math.PI;
  const order = [];
  run(world, 20, (i) => {
    for (const [f, o, late] of [[a, b, 0], [b, a, 4]]) {
      const far = Math.hypot(o.x - f.x, o.y - f.y) || 1;
      Object.assign(f.input, { x: (o.x - f.x) / far, y: (o.y - f.y) / far });
      if ((i + late) % 7 === 0) tap(f);
    }
  });
  const byA = impactsOn(world, b).length, byB = impactsOn(world, a).length;
  check(Math.min(byA, byB) / Math.max(byA, byB) > 0.55, byA + " to " + byB);
  return byA + " to " + byB;
});

// ----- A duel between two styles of play -----
const lag = 15; // people need about a quarter second to notice something
function goTo(f, x, y, how = 1) { const size = Math.hypot(x, y) || 1; f.input.x = x / size * how; f.input.y = y / size * how; }
const styles = {
  // stands still, always faces you, taps as fast as possible
  masher: (every) => (me, foe, i) => { goTo(me, foe.x - me.x, foe.y - me.y, 0.21); if (i % every === 0) tap(me); },
  // the same, but runs at you
  chaser: (every) => (me, foe, i) => { goTo(me, foe.x - me.x, foe.y - me.y); if (i % every === 0) tap(me); },
  // waits just out of reach, steps in when you miss, and dashes when a swing is coming
  thinker: () => {
    const seen = [];
    let since = 99;
    return (me, foe, i) => {
      since = foe.windup > 0 || foe.swing > 0 ? 0 : since + 1;
      seen.push({ open: foe.casting || since < 8, windup: foe.windup > 0 });
      const then = seen[Math.max(0, seen.length - 1 - lag)], dx = foe.x - me.x, dy = foe.y - me.y, far = Math.hypot(dx, dy);
      const reach = punchReach * weapons[me.weapon].hit.aim.reach, theirs = punchReach * weapons[foe.weapon].hit.aim.reach;
      if (!canCommit(me) || me.hitWait > 0) { goTo(me, -dx - dy * 0.5, -dy + dx * 0.5); return; }
      if (then.open && far < reach + 60) { goTo(me, dx, dy); if (far < reach - 8 && i % 5 === 0) tap(me); return; }
      if (far > theirs + 45) goTo(me, dx, dy); else if (far < theirs + 25) goTo(me, -dx, -dy); else goTo(me, -dy, dx, 0.9);
      if (then.windup && far < theirs) { goTo(me, -dy - dx * 0.4, dx - dy * 0.4); me.input.dash++; }
    };
  },
};
function duel(first, second, { seconds = 60, weaponsFor = ["fists", "fists"], seat = 0 } = {}) {
  const world = testWorld(), [a, b] = seat ? [world.fighters[1], world.fighters[0]] : world.fighters, stats = createStats();
  world.arena = { ...world.arena, width: 1200, height: 720 };
  Object.assign(a, { x: 450, y: 361, face: 0, weapon: weaponsFor[0] }); Object.assign(b, { x: 750, y: 360, face: Math.PI, weapon: weaponsFor[1] });
  for (let i = 0; i < seconds * 60; i++) { first(a, b, i); second(b, a, i + 3); stepWorld(world); countStats(stats, world); world.news = []; }
  return [statsFor(stats, a.id), statsFor(stats, b.id)];
}

test("fists only: someone who moves and waits beats someone who stands and mashes", () => {
  const notes = [];
  for (const seat of [0, 1]) for (const every of [4, 7, 10]) {
    const [smart, masher] = duel(styles.thinker(), styles.masher(every), { seat });
    check(smart.hits > masher.hits * 2, "mashing every " + every + ": " + smart.hits + " to " + masher.hits);
    check(smart.tries < masher.tries + masher.tooSoon, "and with fewer taps");
    check(smart.knockdowns + masher.knockdowns === 0, "nobody falls over");
    notes.push(smart.hits + "-" + masher.hits);
  }
  return "hits in a minute: " + notes.join(", ");
});

test("fists only: running in and mashing doesn't beat careful play either", () => {
  let smart = 0, chaser = 0;
  for (const seat of [0, 1]) for (const every of [5, 6, 7, 8, 9, 10]) { const [a, b] = duel(styles.thinker(), styles.chaser(every), { seat }); smart += a.hits; chaser += b.hits; }
  check(smart > chaser, smart + " to " + chaser);
  return "hits: " + smart + " to " + chaser;
});

// ----- Holding ACTION -----
test("a quick tap is a hit and a full hold is the other move, never both", () => {
  for (const id of weaponOrder) {
    const { charge } = weapons[id];
    const play = (seconds) => { const world = testWorld(1), f = world.fighters[0]; f.weapon = id; hold(world, f, seconds); run(world, 1.5); return [newsOf(world, "Swing").length, newsOf(world, "Charged").length].join(); };
    check(play(0.1) === "1,0", id + " tap: " + play(0.1));
    check(play(0.4) === "0,0", id + " let go early: " + play(0.4));
    check(play(charge.hold + 0.05) === "0,1", id + " full hold: " + play(charge.hold + 0.05));
    check(play(1.5) === "0,1", id + " longer hold: " + play(1.5));
    check(play(2.4) === "0,0", id + " held too long: " + play(2.4));
  }
});

test("holding longer than full doesn't make it stronger", () => {
  const shove = (seconds) => { const world = testWorld(), [a, b] = world.fighters; hold(world, a, seconds); run(world, 0.3); return impactsOn(world, b)[0].size; };
  check(shove(0.6) === shove(1.7), shove(0.6) + " and " + shove(1.7));
});

test("letting go early costs a little time, and DASH and POWER can't cancel a charge", () => {
  const world = testWorld(1), f = world.fighters[0];
  f.weapon = "hammer";
  f.input.action++;
  run(world, 0.4);
  f.input.dash++; f.input.power++;
  run(world, 0.05);
  check(isCharging(f) && !f.dash && !f.casting, "still charging");
  f.input.letGo = f.input.action;
  run(world, 1 / 60);
  check(f.recover > 0 && f.chargeWait > 0 && newsOf(world, "ChargeLost")[0].why === "early", "slow for a moment");
  tap(f);
  run(world, 1 / 60);
  check(!f.casting, "no hit during that moment");
});

test("each cooldown is separate: hit, hold, POWER and DASH", () => {
  const world = testWorld(1), f = world.fighters[0];
  f.weapon = "staff";
  hold(world, f, 0.75);
  run(world, 0.6);
  check(f.chargeWait > 4 && f.hitWait === 0 && f.powerWait === 0 && f.dashWait === 0, "only the hold move waits");
  tap(f);
  run(world, 0.7);
  check(newsOf(world, "Swing").length === 1, "tapping still works");
  hold(world, f, 1);
  run(world, 0.5);
  check(newsOf(world, "Charged").length === 1 && newsOf(world, "Swing").length === 1, "a long hold while waiting does nothing at all");
  check(newsOf(world, "ChargeLost").some((n) => n.why === "wait"), "and says why");
});

test("a strong hit stops a charge, a weak one doesn't, and letting go later does nothing", () => {
  for (const [push, stops] of [[460, true], [200, false]]) {
    const world = testWorld(), [a, b] = world.fighters;
    a.input.action++;
    run(world, 0.4);
    giveImpact(world, { source: b, target: a, ...hitRules(), dirX: -1, push });
    run(world, 0.3);
    check(isCharging(a) !== stops, "push " + push);
    a.input.letGo = a.input.action;
    run(world, 0.5);
    check(newsOf(world, "Charged").length === (stops ? 0 : 1) && !newsOf(world, "Swing").length, "after letting go");
  }
});

test("holding PICK UP or DELIVER never turns into an attack", () => {
  const world = testWorld(1), f = world.fighters[0];
  addItem(world, "crate", 540, 500);
  hold(world, f, 1);
  run(world, 0.5);
  check(f.holding && !newsOf(world, "Swing").length && !newsOf(world, "Charged").length, "just picked it up");
  hold(world, f, 1);
  run(world, 0.5);
  check(newsOf(world, "Thrown").length === 1 && !newsOf(world, "Charged").length, "just threw it");
  const rush = createWorld({ mode: modes.goblin, seats: [{ team: 0 }, { team: 1 }], seed: 1 }), me = rush.fighters[0];
  rush.countdown = 0;
  Object.assign(me, { x: 1740, y: 450 });
  grabItem(rush, me, addItem(rush, "supply", me.x, me.y));
  hold(rush, me, 1);
  run(rush, 0.5);
  check(rush.scores[0] === 1 && !newsOf(rush, "Charged").length, "just delivered");
});

test("a canceled press, falling in the goo and leaving all stop a charge without firing", () => {
  const world = createWorld({ mode: modes.orb, seats: [{}, {}, {}], seed: 2 }), [a, b, c] = world.fighters;
  world.countdown = 0;
  for (const f of [a, b, c]) f.input.action++;
  run(world, 0.7);
  check([a, b, c].every(isCharged), "charged");
  a.input.canceled = a.input.action;
  Object.assign(b, { x: 600, y: 100 });
  playerLeft(world, c);
  run(world, 0.1);
  check([a, b, c].every((f) => !f.press && !f.hold && !f.casting), "stopped");
  for (const f of [a, b, c]) f.input.letGo = f.input.action;
  run(world, 3);
  check(!newsOf(world, "Charged").length && !newsOf(world, "Swing").length, "fired anyway");
});

test("tapping only: with hold moves switched off, a press hits right away", () => {
  const world = testWorld(1), f = world.fighters[0];
  world.charging = false;
  f.input.action++;
  run(world, 1 / 60);
  check(f.casting === "hit", "should start at once");
  run(world, 1.5);
  check(newsOf(world, "Swing").length === 1 && !newsOf(world, "Charged").length, "one hit");
});

test("swapping weapons can't skip a hold cooldown or a recovery", () => {
  const world = testWorld(1), f = world.fighters[0];
  f.weapon = "hammer";
  hold(world, f, 0.8);
  run(world, 0.1);
  addGear(world, "daggers", f.x + 10, f.y);
  tap(f);
  run(world, 2 / 60);
  check(f.weapon === "hammer", "no swapping in the middle of a move");
  run(world, 0.7);
  tap(f);
  run(world, 2 / 60);
  check(f.weapon === "daggers" && f.chargeWait > 2, "swapped, still waiting");
});

test("Big Shove goes where you point, and Fault Line hits a lane once each but not past a wall", () => {
  const world = testWorld(), [a, b] = world.fighters;
  b.y = 520;
  hold(world, a, 0.6);
  run(world, 0.5);
  check(b.x > 680 && Math.abs(b.y - 520) < 5, "shoved straight ahead to " + Math.round(b.x));
  const lane = testWorld(4), [me, one, two, aside] = lane.fighters;
  me.weapon = "hammer";
  Object.assign(one, { x: 600, y: 500 }); Object.assign(two, { x: 700, y: 510 }); Object.assign(aside, { x: 650, y: 620 });
  hold(lane, me, 0.8);
  run(lane, 1);
  check([one, two].every((f) => impactsOn(lane, f).filter((n) => n.by === me.id).length === 1) && !impactsOn(lane, aside).length, "once each, only in the lane");
});

test("no hold move goes through a wall or hits a teammate", () => {
  for (const id of weaponOrder) {
    const wait = weapons[id].charge.hold + 0.05;
    const world = testWorld(), [a, b] = world.fighters;
    world.arena = { ...world.arena, walls: [{ x: 540, y: 300, w: 14, h: 400 }] };
    a.weapon = id; b.x = 590;
    a.input.action++;
    run(world, 3, (i) => { if (i === Math.round(wait * 60)) a.input.letGo = a.input.action; check(a.x < 540, id + " got past the wall"); b.x = 590; b.y = 500; });
    check(!impactsOn(world, b).length, id + " hit through a wall");
    const team = testWorld(), [c, d] = team.fighters;
    c.team = d.team = 0; c.weapon = id;
    hold(team, c, wait);
    run(team, 2);
    check(!impactsOn(team, d).length && !newsOf(team, "Stepped").length, id + " used on a teammate");
  }
});

test("Shadow Step lands behind you with space, never hits, and fizzles if there's no room", () => {
  const step = (change) => {
    const world = testWorld(), [a, b] = world.fighters;
    a.weapon = "daggers"; b.x = 680; b.face = Math.PI;
    if (change) change(world, a, b);
    hold(world, a, 0.6);
    run(world, 0.5);
    check(a.chargeWait > 2.5, "the cooldown is used either way");
    return { a, b, world, stepped: newsOf(world, "Stepped").length === 1, fizzled: newsOf(world, "Fizzle").length === 1 };
  };
  const { a, b, world } = step();
  check(a.x > b.x + 52 && a.x < b.x + 90 && !impactsOn(world, b).length && a.dodge === 0, "behind, no hit, no free dodge: " + Math.round(a.x - b.x));
  const nope = {
    "a wall behind them": (w) => { w.arena = { ...w.arena, walls: [{ x: 720, y: 400, w: 40, h: 200 }] }; },
    "goo behind them": (w) => { w.arena = { ...w.arena, pits: [{ x: 730, y: 400, w: 90, h: 200 }] }; },
    "too far away": (w, me, them) => { them.x = 800; },
    "the edge of the arena": (w, me, them) => { me.x = 2800; them.x = 2960; },
  };
  for (const why in nope) { const result = step(nope[why]); check(result.fizzled && !result.stepped && result.a.x < result.b.x, "should fizzle: " + why); }
  const third = testWorld(3), [me, them, blocker] = third.fighters;
  me.weapon = "daggers"; Object.assign(them, { x: 680, face: Math.PI }); Object.assign(blocker, { x: 755, y: 500 });
  hold(third, me, 0.6);
  run(third, 0.4);
  check(!newsOf(third, "Stepped").length, "somebody is standing there");
});

test("they can walk away from a Shadow Step while it winds up", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "daggers"; b.x = 740; b.face = 0;
  hold(world, a, 0.6);
  b.input.x = 1; b.input.dash++;
  run(world, 0.5);
  check(newsOf(world, "Fizzle").length === 1, "should have got away");
});

test("Brace blocks the front only, plants your feet, and always costs its cooldown", () => {
  const block = (face, id) => {
    const world = testWorld(), [a, b] = world.fighters;
    a.weapon = id; b.x = 580;
    a.input.action++;
    a.input.x = face;
    run(world, 0.5);
    a.face = face > 0 ? 0 : Math.PI;
    const walked = Math.abs(a.walkX);
    giveImpact(world, { source: b, target: a, ...hitRules(), dirX: -1, push: 400 });
    return { wobble: a.wobble, push: Math.abs(a.knockX), walked, world, a };
  };
  const front = block(1, "shield"), back = block(-1, "shield");
  check(Math.abs(front.wobble / back.wobble - 0.65) < 0.02 && front.push < back.push * 0.6, "front " + front.push + ", back " + back.push);
  check(front.walked < 1, "feet planted");
  front.a.input.letGo = front.a.input.action;
  run(front.world, 1 / 60);
  check(front.a.chargeWait > 3.9, "letting go early still costs");
  check(guardFor(front.world, front.a, { dirX: -1, dirY: 0 }).push === 1, "no more blocking");
});

test("a Wind Rune goes off once, replaces the old one, and doesn't last forever", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "staff"; b.x = 1500;
  const place = () => { a.chargeWait = 0; hold(world, a, 0.75); run(world, 0.6); };
  place();
  check(world.zones.length === 1, "placed");
  a.y = 700; place();
  check(world.zones.length === 1 && world.zones[0].y > 600, "only the newest one");
  const rune = world.zones[0];
  Object.assign(b, { x: rune.x, y: rune.y });
  run(world, 1);
  check(impactsOn(world, b).length === 1 && !world.zones.length && b.x > rune.x + 80, "blown away once");
  b.x = 2500; place();
  run(world, 6.1);
  check(!world.zones.length, "fades away");
});

test("Zip Line pulls you to a person or a barrel and stops short, without hitting or grabbing", () => {
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "gauntlet"; b.x = 740;
  hold(world, a, 0.7);
  run(world, 0.7);
  check(a.x > 660 && b.x - a.x >= 52 && Math.abs(b.x - 740) < 1 && !impactsOn(world, b).length && a.dashWait === 0, "zipped to " + Math.round(a.x));
  const other = testWorld(1), me = other.fighters[0], barrel = addItem(other, "barrel", 740, 500);
  me.weapon = "gauntlet";
  hold(other, me, 0.7);
  run(other, 0.7);
  check(me.x > 660 && !me.holding && barrel.x === 740, "barrel");
});

test("a weapon can pick a different hold move with only a list of numbers", () => {
  addCharged({ id: "ambush", name: "Ambush", icon: "🕸️", about: "A slow trap.", hold: 0.5, walk: 0.7, windup: 0.1, active: 0.05, recover: 0.2, cooldown: 4, pace: 0.6,
    aim: { shape: "none" }, useWithin: 1.5,
    effects: [{ do: "zone", look: "rune", ahead: 1, reach: 0.6, seconds: 5, trap: true, arm: 0.2, effects: [{ do: "boost", name: "sticky", stat: "speed", amount: 0.6, seconds: 1.5 }] }] });
  addWeapon({ ...weapons.daggers, id: "sneaky", name: "Sneaky Daggers", charged: "ambush", changes: { hold: 0.4 } });
  const world = testWorld(), [a, b] = world.fighters;
  a.weapon = "sneaky"; b.x = 900;
  hold(world, a, 0.45);
  run(world, 0.5);
  check(world.zones.length === 1 && weapons.daggers.charge.id === "shadowStep", "the trap is down");
  Object.assign(b, { x: world.zones[0].x });
  run(world, 0.1);
  check(b.speedBoost === 0.6 && !world.zones.length, "slowed once");
  delete weapons.sneaky; delete chargedMoves.ambush; weaponOrder.pop();
});

test("online: tapping, holding, canceling and a frozen phone all work, even with lag and repeats", () => {
  for (const weather of [{ delay: 0.02, shake: 0.01, repeat: 1 }, { delay: 0.09, shake: 0.05, repeat: 0.3 }]) {
    const room = pretendRoom({ guests: 2, ...weather });
    room.begin();
    room.move(3);
    const { host, guests: [guest, other] } = room, f = host.world.fighters[1], counts = {};
    host.world.items = host.world.items.filter((i) => i.kind === "orb");
    Object.assign(f, { x: 1000, y: 600 });
    room.move(0.4);
    host.listeners.push((n) => { if (n.who === f.id) counts[n.type] = (counts[n.type] || 0) + 1; });
    const down = () => { guest.myInput.saw = [0, 0]; guest.myInput.action++; guest.pressed(); };
    const up = () => { guest.myInput.letGo = guest.myInput.action; guest.pressed(); };
    for (let i = 0; i < 4; i++) { down(); room.move(0.1); up(); room.move(1); }
    check(counts.Swing === 4 && !counts.Charged && !counts.ChargeLost, "4 taps: " + JSON.stringify(counts));
    down(); room.move(0.55);
    check(guest.getView().fighters.find((p) => p.id === f.id).hold > 0.3 && isCharging(other.getView().fighters.find((p) => p.id === f.id)), "everyone sees the charge");
    room.move(0.1); up(); room.move(1);
    check(counts.Charged === 1 && counts.Swing === 4, "one hold move: " + JSON.stringify(counts));
    const wait = guest.getView().fighters.find((p) => p.id === f.id).chargeWait;
    check(Math.abs(wait - f.chargeWait) < 0.3 && wait > 1, "same cooldown on both phones");
    room.move(3);
    down(); room.move(0.6); guest.myInput.canceled = guest.myInput.action; guest.pressed(); room.move(1);
    check(counts.Charged === 1 && counts.Swing === 4 && !f.hold, "canceled: " + JSON.stringify(counts));
    room.move(1);
    down(); room.move(0.3);
    guest.update = () => {}; // the phone froze while holding
    room.move(1.2);
    check(!f.press && !f.hold && counts.Charged === 1, "a frozen phone can't keep a charge");
  }
});

test("online: a Shadow Step doesn't slide across anybody's screen", () => {
  const room = pretendRoom({ guests: 2, delay: 0.05, shake: 0.02 });
  room.begin();
  room.move(3);
  const { host, guests: [guest, other] } = room, [target, f] = host.world.fighters;
  host.world.items = host.world.items.filter((i) => i.kind === "orb");
  Object.assign(f, { x: 1000, y: 600, weapon: "daggers", face: Math.PI }); Object.assign(target, { x: 880, y: 600, face: 0 });
  room.move(0.4);
  guest.myInput.saw = [0, 0]; guest.myInput.action++; guest.pressed();
  room.move(0.65);
  guest.myInput.letGo = guest.myInput.action; guest.pressed();
  let between = 0;
  room.move(0.9, () => { for (const g of [guest, other]) { const { x } = g.getView().fighters.find((p) => p.id === f.id); if (x > 830 && x < 940) between++; } });
  check(f.x < 830, "stepped to " + Math.round(f.x));
  check(between === 0, "seen sliding through them " + between + " times");
});

test("online: the host can turn hold moves off, and guests know", () => {
  const room = pretendRoom({ guests: 1, ...wifi });
  room.move(1);
  room.host.setCharging(false);
  room.begin();
  check(room.guests[0].charging === false && room.host.world.charging === false, "both off");
});

test("a letting-go message can't lie about a press", () => {
  const input = (action, letGo, canceled) => readInput([1, 1, 0, 0, action, 0, 0, 0, 0, letGo, canceled]);
  check(input(3, 3, 0) && input(3, 2, 2), "normal ones are fine");
  check(!input(3, 4, 0) && !input(3, 0, 9) && !input(3, -1, 0) && !input(3, 1.5, 0), "a press that hasn't happened yet");
});
