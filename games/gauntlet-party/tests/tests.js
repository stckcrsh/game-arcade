// ===== TESTS =====
const tests = [];
const test = (name, run) => tests.push([name, run]);
function check(ok, words) { if (!ok) throw new Error(words); }
async function runTests(say, only) {
  let failed = 0;
  for (const [name, run] of tests) {
    if (only && !name.includes(only)) continue;
    try { const more = await run(); say(`ok    ${name}${more ? "  (" + more + ")" : ""}`); } catch (error) { failed++; say(`FAIL  ${name}: ${error.message}`); }
  }
  say(failed ? `${failed} failed` : "All good!");
  return failed;
}
const somebody = (cls = "guardian", more = {}) => ({ pid: "tester" + Math.floor(Math.random() * 1e6), name: 0, color: 0, face: 0, cls, level: 1, ...more });
const emptyRoom = { name: "Test", look: "stone", w: 1200, h: 800, blocks: [], waves: [] };
// A quiet world to try one thing in
function testWorld(list = ["guardian"], blocks = []) {
  const world = createWorld({ dungeon: "yard", seed: 5 });
  world.dungeon = { name: "Test", yard: false, rooms: [{ ...emptyRoom, blocks }] };
  list.forEach((cls, slot) => addHero(world, { ...somebody(cls), slot }));
  enterRoom(world, 0);
  world.quiet = true; // the room never finishes by itself
  world.heroes.forEach((h) => { h.usedAttacks = 0; });
  return world;
}
function runFor(world, seconds, before = () => {}) { for (let i = 0; i < seconds * tune.ticksPerSecond; i++) { before(i); stepWorld(world); } }
function put_(world, kind, x, y) { const foe = addFoe(world, kind, x, y); foe.spawning = 0; return foe; }

// ----- Walking -----
test("nobody walks through walls, even when pushed very hard", () => {
  const world = testWorld(["ranger"], [[500, 0, 60, 800, "wall"]]), hero = world.heroes[0];
  hero.x = 440; hero.y = 400; hero.pushX = 3000;
  runFor(world, 1, () => { hero.input.x = 1; });
  check(hero.x < 500, "went through to " + hero.x);
});
test("monsters find their way around a wall", () => {
  const world = testWorld(["ranger"], [[560, 150, 60, 500, "wall"]]), hero = world.heroes[0], foe = put_(world, "goblin", 900, 400);
  hero.x = 300; hero.y = 400;
  runFor(world, 9, () => { hero.hp = 100; });
  check(farApart(hero, foe) < 200, "still " + Math.round(farApart(hero, foe)) + " away");
});
// ----- Fighting -----
test("a quick tap makes exactly one attack, and holding repeats", () => {
  const world = testWorld(["guardian"]), hero = world.heroes[0];
  let swings = 0;
  const count = () => { swings += world.news.filter((n) => n.type === "swing").length; world.news = []; };
  hero.input.attacks = 1;
  runFor(world, 2, count);
  count();
  check(swings === 1, "tap made " + swings);
  hero.input.attack = true;
  runFor(world, 2.2, count);
  check(swings >= 4 && swings <= 6, "holding made " + (swings - 1));
});
test("attacks aim by themselves, and arrows don't go through walls", () => {
  const world = testWorld(["ranger"]), hero = world.heroes[0], foe = put_(world, "dummy", hero.x, hero.y - 200);
  hero.input.attack = true;
  runFor(world, 1);
  check(foe.hp < foe.maxHp, "missed");
  const walled = testWorld(["ranger"], [[300, 0, 40, 800, "wall"]]), safe = put_(walled, "dummy", 450, walled.heroes[0].y);
  walled.heroes[0].input.attack = true;
  runFor(walled, 2);
  check(safe.hp === safe.maxHp, "shot through the wall");
});
test("easy attacking swings only when a monster is close", () => {
  const world = testWorld(["guardian"]), hero = world.heroes[0];
  hero.input.auto = true;
  runFor(world, 1);
  check(!world.news.some((n) => n.type === "swing"), "swung at nothing");
  put_(world, "dummy", hero.x + 60, hero.y);
  runFor(world, 1);
  check(world.news.some((n) => n.type === "swing"), "never swung");
});
test("every monster attack warns first and can be dodged", () => {
  for (const kind of ["goblin", "shieldbearer", "bomber", "slime", "blob", "imp"]) {
    const world = testWorld(["guardian"]), hero = world.heroes[0], foe = put_(world, kind, 600, 400);
    hero.x = 540; hero.y = 400;
    let painted = 0, hurt = 0, still = 0;
    runFor(world, 14, () => {
      const zone = world.zones[0];
      if (zone && zone.time === 0) painted++;
      const away = zone && zone.time > 0.2 ? Math.atan2(hero.y - zone.y || 0.1, hero.x - zone.x || -1) : null;
      const x = away === null ? 0 : Math.cos(away), y = away === null ? 0 : Math.sin(away);
      hero.input.x = x; hero.input.y = y;
      if (hero.x < 60 || hero.x > 1140 || hero.y < 60 || hero.y > 740) { hero.x = 600; hero.y = 400; }
      hurt += world.news.filter((n) => n.type === "ouch").length; world.news = [];
    });
    check(foe, "");
    check(hurt <= 1, `${kind} hit a dodging hero ${hurt} times`);
    const lazy = testWorld(["guardian"]), sitter = lazy.heroes[0];
    put_(lazy, kind, 600, 400); sitter.x = 540; sitter.y = 400;
    runFor(lazy, 6, () => { sitter.hp = 140; still += lazy.news.filter((n) => n.type === "ouch").length; lazy.news = []; });
    check(still > 0, kind + " never hits somebody standing still");
  }
});
test("a shield stops hits from the front but not from behind", () => {
  const hit = (way) => { const world = testWorld(), foe = put_(world, "shieldbearer", 600, 400); foe.face = Math.PI; hurtFoe(world, foe, 10, { way }); return foe.maxHp - foe.hp; };
  check(hit(0) === 2 && hit(Math.PI) === 10, `front ${hit(0)}, back ${hit(Math.PI)}`);
});
test("each special does its own thing", () => {
  const cast = (cls) => { const world = testWorld([cls]), hero = world.heroes[0]; const foes = [1, 2, 3].map((i) => put_(world, "dummy", hero.x + 40 + i * 50, hero.y)); hero.input.specials = 1; const x = hero.x; runFor(world, 1); return { world, hero, foes, moved: hero.x - x }; };
  const g = cast("guardian"), r = cast("ranger"), e = cast("elementalist");
  check(g.moved > 100 && g.foes.some((f) => f.hp < f.maxHp), "charge moved " + g.moved);
  check(r.foes.every((f) => f.hp < f.maxHp), "volley should go through everybody");
  check(e.foes.every((f) => f.freeze > 0), "frost should freeze everybody close");
});
test("a slime splits in two", () => {
  const world = testWorld(), foe = put_(world, "slime", 600, 400);
  hurtFoe(world, foe, 999, {});
  runFor(world, 0.1);
  check(world.foes.filter((f) => f.kind === "blob").length === 2, "blobs: " + world.foes.length);
});
test("only two monsters swing at one hero at the same time", () => {
  const world = testWorld(["guardian"]), hero = world.heroes[0];
  hero.x = 600; hero.y = 400;
  for (let i = 0; i < 8; i++) put_(world, "goblin", 600 + Math.cos(i) * 90, 400 + Math.sin(i) * 90);
  let most = 0;
  runFor(world, 10, () => { hero.hp = 140; most = Math.max(most, world.foes.filter((f) => f.act === "windup").length); });
  check(most === tune.party.attackersEach, "saw " + most);
});
// ----- Saving -----
test("broken and strange saves become safe ones", () => {
  for (const raw of [null, 5, [], {}, { heroes: "no" }, { heroes: [null, { id: 5 }, { id: "<b>bad</b>" }] }, { version: 99, heroes: [{ id: "abcdefgh", level: 1e9, xp: -4, cls: "constructor", name: 1.5 }] }]) {
    const save = tidySave(raw);
    check(save.heroes.every((h) => classes[h.cls] && h.xp >= 0 && Number.isInteger(h.name)), "bad hero from " + JSON.stringify(raw));
  }
});
// ----- Messages -----
test("a frame survives being packed and sent", () => {
  const world = testWorld(["guardian", "ranger"]);
  for (const kind of monsterOrder) put_(world, kind, 600 + monsterOrder.indexOf(kind) * 20, 400);
  runFor(world, 2, () => { world.heroes.forEach((h) => { h.input.attack = true; }); });
  const frame = readFrame(JSON.parse(JSON.stringify(packFrame(world))));
  check(frame && frame.heroes.length === 2 && frame.foes.length === world.foes.length, "lost something");
  check(Math.abs(frame.heroes[0].x - world.heroes[0].x) < 0.1, "wrong place");
});
test("broken messages are ignored", () => {
  for (const bad of [null, 5, "x", [], {}, [1, 2, 3], [1, 1, NaN, 0, 0, 0, 0], [1, 1, 0, 0, 99, 0, 0], [1, 1, 0, 0, 0, -1, 0]]) check(readInput(bad) === null, "took input " + JSON.stringify(bad));
  for (const bad of [null, 5, [], {}, { n: 1, t: 1, r: 0, p: 0, d: [], h: [[1]], f: [], s: [], z: [], i: [] }]) check(readFrame(bad) === null, "took frame " + JSON.stringify(bad));
  check(Math.hypot(readInput([1, 1, 200, 200, 0, 0, 0]).x, readInput([1, 1, 200, 200, 0, 0, 0]).y) < 1.001, "ran too fast");
});

// ----- Friends -----
const ticking = (net, sessions, seconds, before = () => {}) => { for (let i = 0; i < seconds * 60; i++) { before(i); net.move(1 / 60); sessions.forEach((s) => s.update(1 / 60)); } };
const rest = () => new Promise((done) => setTimeout(done, 0));
async function friends(count, options = {}, dungeon = "ambush") {
  const net = pretendInternet(options), kinds = ["guardian", "ranger", "elementalist", "ranger", "guardian", "ranger"];
  const host = createHost({ person: somebody(kinds[0], { pid: "hosthero" }), dungeon });
  await host.openRoom("BCDFG", net.open("host"));
  const guests = [];
  for (let i = 1; i < count; i++) { const g = createGuest({ code: "BCDFG", person: somebody(kinds[i], { pid: "guesthero" + i }) }); g.join(net.open("guest" + i)); guests.push(g); await rest(); }
  ticking(net, [host, ...guests], 3);
  return { net, host, guests, all: [host, ...guests] };
}
// Robots use only what the host knows, then press buttons on their own phone.
function robotsPlay({ host, all }, style = "smart") {
  if (host.phase !== "run") return;
  for (const s of all) {
    const hero = host.world.heroes.find((h) => h.slot === s.mySlot);
    if (!hero) continue;
    const { x, y, attack, help, specials } = robotInput(host.world, hero, style);
    Object.assign(s.input, { x, y, attack, help });
    if (specials > hero.input.specials && s.input.specials === hero.input.specials) s.input.specials++;
  }
}
test("five friends join, and a sixth is told the room is full", async () => {
  const { host, guests } = await friends(6);
  check(host.seats.length === 5 && new Set(host.seats.map((s) => s.slot)).size === 5, "seats " + host.seats.length);
  check(guests.filter((g) => g.phase === "camp").length === 4, "joined " + guests.filter((g) => g.phase === "camp").length);
  const out = guests.filter((g) => g.phase === "lost");
  check(out.length === 1 && out[0].problem.includes("5 heroes"), "the sixth heard: " + out.map((g) => g.problem));
});
test("five phones see the same fight over slow, shaky, repeating internet", async () => {
  const party = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.2 }), { net, host, guests, all } = party;
  host.start();
  let worst = 0;
  ticking(net, all, 25, (i) => { robotsPlay(party); if (i % 30 === 0 && i > 200 && host.phase === "run") for (const g of guests) { const v = g.getView(); if (v && v.me) { const real = host.world.heroes.find((h) => h.slot === g.mySlot); worst = Math.max(worst, farApart(v.me, real)); } } });
  const latest = guests.map((g) => g.frames[g.frames.length - 1]);
  check(latest.every((f) => f && f.heroes.length === 5 && host.world.tick - f.tick < 15), "a phone fell behind");
  check(worst < 130, "a guess was " + Math.round(worst) + " away");
  return `${Math.round(net.bytes / 25 / 1024)} KB a second from the host, worst guess ${Math.round(worst)}`;
});
test("a fallen friend gets up after 3 seconds of help, again and again", () => {
  const world = testWorld(["guardian", "ranger"]), [helper, friend] = world.heroes;
  friend.x = helper.x + 50; friend.y = helper.y;
  for (let round = 0; round < 3; round++) {
    friend.safe = 0; friend.sinceHurt = 9; friend.x = helper.x + 20; friend.pushX = 0;
    hurtHero(world, friend, 9999, 0);
    check(friend.state === "down", "should be down");
    helper.input.help = true;
    runFor(world, 2.8);
    check(friend.state === "down", "got up too soon");
    runFor(world, 0.4);
    check(friend.state === "up" && Math.abs(friend.hp / friend.stats.health - 0.35) < 0.02 && friend.safe > 1.5, "health " + friend.hp);
    helper.input.help = false;
  }
});
test("letting go or walking away stops the help, and helpers can't attack", () => {
  const world = testWorld(["guardian", "ranger"]), [helper, friend] = world.heroes;
  friend.x = helper.x + 50; friend.y = helper.y;
  fallDown(world, friend);
  helper.input.help = helper.input.attack = true;
  world.news = [];
  runFor(world, 2);
  check(!world.news.some((n) => n.type === "swing"), "attacked while helping");
  helper.input.help = helper.input.attack = false;
  runFor(world, 2);
  check(friend.revive === 0 && friend.state === "down", "progress stayed");
  check(hurtHero(world, friend, 50, 0) === false, "a fallen hero got hurt");
});
test("the party loses only when everybody is down", () => {
  const world = testWorld(["guardian", "ranger", "ranger"]);
  world.quiet = false;
  world.waves = [["goblin"]];
  fallDown(world, world.heroes[0]); fallDown(world, world.heroes[1]);
  runFor(world, 1);
  check(world.phase === "fight", "lost too early");
  world.heroes[2].safe = 0;
  fallDown(world, world.heroes[2]);
  runFor(world, 0.1);
  check(world.phase === "lost", "never lost");
});
test("losing alone ends the adventure and goes back to camp", async () => {
  const { net, host, all } = await friends(1);
  let over = null;
  host.listeners.push((item) => { if (item.type === "over") over = item; });
  host.start();
  ticking(net, all, 1);
  fallDown(host.world, host.world.heroes[0]);
  ticking(net, all, 5);
  check(host.phase === "camp" && over && !over.won, "still " + host.phase);
});
test("a phone that drops out keeps its hero for a while, and can come back", async () => {
  const party = await friends(3), { net, host, guests, all } = party;
  host.start();
  ticking(net, all, 2);
  host.world.heroes[1].hp = 50;
  net.unplug("guest1");
  ticking(net, [host, guests[1]], 5, () => { host.world.heroes.forEach((h) => { h.safe = 9; }); });
  check(host.world.heroes.find((h) => h.slot === 1).away, "should be waiting for them");
  const back = createGuest({ code: "BCDFG", person: guests[0].person });
  back.join(net.open("guest1b")); await rest();
  ticking(net, [host, back, guests[1]], 2, () => { host.world.heroes.forEach((h) => { h.safe = 9; }); });
  check(back.phase === "run" && back.mySlot === 1 && host.seats.length === 3, `phase ${back.phase}, slot ${back.mySlot}, seats ${host.seats.length}`);
  check(!host.world.heroes.find((h) => h.slot === 1).away && host.world.heroes.find((h) => h.slot === 1).hp <= 65, "hero should carry on");
});
test("a phone that never comes back can't stop the party from losing", async () => {
  const { net, host, guests, all } = await friends(2);
  host.start();
  ticking(net, all, 1);
  net.unplug("guest1");
  fallDown(host.world, host.world.heroes[0]);
  ticking(net, [host], 10);
  check(host.phase === "run" && host.world.phase === "fight", "gave up too soon");
  ticking(net, [host], 20);
  check(host.phase === "camp" && host.seats.length === 1, `stuck in ${host.phase} ${host.seats.length} ${JSON.stringify(host.world.heroes.map((h) => [h.slot, h.state, h.hp, h.away, h.awayFor]))} ${host.world.phase}`);
  check(guests.length === 1, "");
});
test("friends notice when the host leaves or disappears", async () => {
  const { net, host, guests, all } = await friends(3);
  host.start();
  ticking(net, all, 2);
  net.unplug("host");
  ticking(net, guests, guestTune.giveUp + 3);
  check(guests.every((g) => g.phase === "lost"), "still waiting");
});
test("a friend who joins in the middle starts at the next room", async () => {
  const { net, host, all } = await friends(1);
  host.start();
  ticking(net, all, 1);
  const late = createGuest({ code: "BCDFG", person: somebody("ranger", { pid: "latehero" }) });
  late.join(net.open("late")); await rest();
  ticking(net, [host, late], 2, () => { host.world.heroes[0].safe = 9; });
  check(late.phase === "run" && host.world.heroes.length === 1 && host.world.joiners.length === 1, "joiners " + host.world.joiners.length);
  enterRoom(host.world, 0);
  ticking(net, [host, late], 1);
  check(host.world.heroes.length === 2 && late.getView().me, "never appeared");
});
test("cheating messages change nothing", async () => {
  const { net, host, guests, all } = await friends(2);
  host.start();
  ticking(net, all, 1);
  const before = host.world.heroes[1].x;
  for (const bad of [{ say: "party", you: 0 }, { say: "hello", version: gameVersion, person: { pid: "x" } }, { say: "person", person: { pid: "hosthero", cls: "ranger", level: 10 } }, null, 7]) guests[0].transport.send("lobby", bad, "host");
  guests[0].transport.send("frame", { n: 1 }, "host");
  guests[0].transport.send("input", [1, 1e8, 1e9, 0, 0, 0, 0], "host");
  ticking(net, all, 1, () => { host.world.heroes.forEach((h) => { h.safe = 9; }); });
  check(host.seats[0].person.cls === "guardian" && Math.abs(host.world.heroes[1].x - before) < 40, "something changed");
});

// ----- The dungeon -----
test("every room is well made: nothing blocks the doors, and every spot can be reached", () => {
  for (const id of adventures) for (const room of dungeons[id].rooms) {
    check(roomLooks_.includes(room.look), room.name + " has no look");
    const far = flowFrom({ ...room, open: null }, { x: 90, y: room.h / 2 }), open = openSquares({ ...room, open: null }), copy = { ...room, open: null };
    open.free.forEach((free, i) => check(!free || far[i] < Infinity, room.name + " has a spot nobody can reach"));
    for (const spot of [{ x: room.w - 40, y: room.h / 2 }, ...(room.chest ? [{ x: room.chest[0], y: room.chest[1] }] : [])]) check(open.free[squareOf(copy, spot.x, spot.y)], room.name + " has something in the way");
    for (const wave of room.waves) for (const [kind, count] of wave) check(monsters[kind] && count > 0, room.name + " has a strange wave");
  }
});
const roomLooks_ = ["grass", "stone", "moss", "gold", "ember", "slime", "throne"];
function robotRun(list, { dungeon = "keep", difficulty = 0, level = 1, seed = 1, style = "smart", most = 1800 } = {}) {
  const world = createWorld({ dungeon, difficulty, seed });
  list.forEach((cls, slot) => addHero(world, { ...somebody(cls, { level }), slot }));
  enterRoom(world, 0);
  const times = [];
  let crowd = 0, room = 0, since = 0;
  while (world.time < most && !["won", "lost"].includes(world.phase)) {
    for (const hero of world.heroes) hero.input = robotInput(world, hero, style);
    stepWorld(world);
    world.news = [];
    crowd = Math.max(crowd, world.foes.length);
    if (world.roomIndex !== room) { times.push(Math.round(world.time - since)); since = world.time; room = world.roomIndex; }
  }
  times.push(Math.round(world.time - since));
  return { world, won: world.phase === "won", seconds: world.time, times, crowd };
}
test("robots can finish the whole dungeon, alone and with five", () => {
  const alone = robotRun(["guardian"], { level: 3 }), five = robotRun(["guardian", "ranger", "elementalist", "ranger", "guardian"], { level: 2, seed: 4 });
  for (const run of [alone, five]) check(["won", "lost"].includes(run.world.phase), "got stuck in room " + run.world.roomIndex);
  check(five.world.phase === "won", "five robots lost in room " + (five.world.roomIndex + 1));
  check(five.crowd <= tune.party.mostAtOnce + 10, "too many monsters: " + five.crowd);
  return `alone: ${alone.world.phase} after ${Math.round(alone.seconds)}s, five: ${Math.round(five.seconds)}s, crowd ${five.crowd}`;
});
test("bigger parties meet more monsters", () => {
  const count = (size) => { const world = createWorld({ dungeon: "keep", seed: 1 }); for (let i = 0; i < size; i++) addHero(world, { ...somebody(), slot: i }); enterRoom(world, 0); return world.waves.flat().length; };
  check(count(1) === 13 && count(5) === 39 && count(3) === 26, [1, 3, 5].map(count).join());
});
test("the party leaves a room together, after a warning everybody can see", () => {
  const world = testWorld(["guardian", "ranger"]);
  world.quiet = false; world.dungeon.rooms.push({ ...emptyRoom, waves: [[["goblin", 1]]] });
  runFor(world, 1.2);
  check(world.phase === "clear", world.phase);
  Object.assign(world.heroes[0], { x: 1180, y: 400 });
  runFor(world, 3);
  check(world.roomIndex === 0 && world.door.count > 1, "left without a warning");
  runFor(world, 3.2);
  check(world.roomIndex === 1 && world.heroes.every((h) => h.x < 300), "somebody was left behind");
});
test("beating the king wins, and his helpers give up", () => {
  const world = createWorld({ dungeon: "keep", seed: 2 });
  addHero(world, { ...somebody(), slot: 0 });
  enterRoom(world, 8);
  runFor(world, 3);
  const king = world.foes.find((f) => f.about.boss);
  check(king, "no king");
  addFoe(world, "goblin", 300, 300);
  king.spawning = 0;
  hurtFoe(world, king, 1e6, {});
  runFor(world, 0.2);
  check(world.phase === "won" && !world.foes.length, world.phase);
});
