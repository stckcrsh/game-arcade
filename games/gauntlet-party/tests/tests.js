// ===== TESTS =====
const tests = [];
const test = (name, run) => tests.push([name, run]);
function check(ok, words) { if (!ok) throw new Error(words); }
async function runTests(say, only) {
  let failed = 0;
  const [, part, parts] = /^(\d+)\/(\d+)$/.exec(only || "") || [];
  for (const [i, [name, run]] of tests.entries()) {
    if (parts ? i % parts !== part - 1 : only && !name.includes(only)) continue;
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
  check(most === tune.danger.small[0], "saw " + most);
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
    for (const spot of [...(room.doors ? [...choiceSpots(room, "room", 3), ...choiceSpots(room, "boon", 3)] : []), ...(room.chest ? [{ x: room.chest[0], y: room.chest[1] }] : [])]) check(open.free[squareOf(copy, spot.x, spot.y)], room.name + " has something in the way");
    for (const wave of room.waves || []) for (const [kind, count] of wave) check(monsters[kind] && count > 0, room.name + " has a strange wave");
  }
});
const roomLooks_ = ["grass", "stone", "moss", "gold", "ember", "slime", "throne", "forest", "glow", "bloom", "pond", "heart"];
function robotRun(list, { dungeon = "keep", difficulty = 0, level = 1, seed = 1, style = "smart", most = 1800, heroes = null, spec = "" } = {}) {
  const world = createWorld({ dungeon, difficulty, seed });
  list.forEach((cls, slot) => addHero(world, { ...(heroes ? personOf(heroes[slot]) : somebody(cls, { level, spec, ranks: guidedRanks(specIdOf({ cls, level, spec }), level) })), slot }));
  enterRoom(world, 0);
  const times = [];
  let crowd = 0, room = 0, since = 0;
  while (world.time < most && !["won", "lost"].includes(world.phase)) {
    for (const hero of world.heroes) hero.input = robotInput(world, hero, style);
    stepWorld(world);
    if (heroes) for (const g of world.grants.splice(0)) { // level up on the way, like real players
      const slot = heroes.findIndex((h) => h.id === g.pid), hero = heroes[slot];
      hero.part = (hero.part || 0) + (g.xp || 0);
      const xp = Math.floor(hero.part);
      hero.part -= xp;
      const got = takeReward(hero, { id: "r" + Math.random(), pid: hero.id, xp, coins: Math.round(g.coins || 0), items: g.item ? [g.item] : [] });
      if (got.leveled) { Object.assign(world.heroes[slot].person, { level: hero.level, spec: hero.spec, ranks: hero.ranks }); world.heroes.forEach((h) => freshenStats(world, h)); }
    }
    world.news = [];
    crowd = Math.max(crowd, world.foes.length);
    if (world.step !== room) { times.push(Math.round(world.time - since)); since = world.time; room = world.step; }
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
  check(count(1) === 7 && count(3) === 11 && count(5) === 17, [1, 3, 5].map(count).join());
});
// ----- Picking doors and powers -----
// A finished room in the real dungeon, with its doors open
function doorWorld(size = 1, { step = 0, map = 0, type = "battle", seed = 7, boons: owned = [] } = {}) {
  const world = createWorld({ dungeon: "keep", seed });
  for (let i = 0; i < size; i++) addHero(world, { ...somebody(classOrder[i % 3], { pid: "voter" + i }), slot: i });
  world.boons.push(...owned);
  enterRoom(world, map, step, type);
  world.waves = []; world.queue = [];
  world.heroes.forEach((h) => { h.usedAttacks = 0; });
  runFor(world, 1.1);
  check(world.phase === "clear", "not clear: " + world.phase);
  return world;
}
const standAt = (hero, spot) => Object.assign(hero, { x: spot.x, y: spot.y, pushX: 0, pushY: 0 });
const awake = (world) => runFor(world, tune.choice.wake + 0.05);
function secondsToWin(world, most = 40) { const { id } = world.choice; let n = 0; while (world.choice && world.choice.id === id && world.choice.winner < 0 && n < most * 30) { stepWorld(world); n++; } return n / 30; }

test("doors and stones stand apart, with nothing in the way", () => {
  const r = tune.choice.reach;
  for (const room of [...dungeons.keep.rooms, ...dungeons.wilds.rooms].filter((r) => r.doors)) for (const kind of ["room", "boon"]) {
    const spots = choiceSpots(room, kind, 3);
    spots.forEach((a, i) => {
      for (const b of spots.slice(i + 1)) check(farApart(a, b) > r * 2 + 8, `${room.name}: ${kind} circles touch`);
      check(a.x >= r && a.x <= room.w - r + 10, `${room.name}: ${kind} ${i} is outside`);
      for (const [x, y, w, h] of room.blocks) check(Math.hypot(a.x - limit(a.x, x, x + w), a.y - limit(a.y, y, y + h)) > r - 8, `${room.name}: something is inside ${kind} circle ${i}`);
    });
    check(room.chest, room.name + " has no place for a chest");
  }
});
test("circles fill at the speeds in the plan, for every party size", () => {
  const words = [];
  for (let party = 1; party <= 5; party++) for (let there = 1; there <= party; there++) {
    const world = doorWorld(party);
    awake(world);
    world.choice.options.forEach((o) => { o.progress = 0; });
    world.heroes.forEach((h, i) => standAt(h, i < there ? world.choice.options[0] : { x: 100, y: 600 }));
    const took = secondsToWin(world), want = (5 * party) / there;
    check(Math.abs(took - want) < 0.1, `${there} of ${party} took ${took}, not ${want}`);
    if (there === 1) words.push(took.toFixed(1));
  }
  return "one hero alone at a door, parties of 1 to 5: " + words.join(", ") + " s";
});
test("leaving a circle stops helping it, and an empty one slowly empties", () => {
  const world = doorWorld(2), [a, b] = world.choice.options;
  awake(world);
  world.heroes.forEach((h) => standAt(h, a));
  runFor(world, 2);
  const full = a.progress;
  check(Math.abs(full - 0.4) < 0.04 && a.inside === 2, "filled " + full);
  standAt(world.heroes[0], b);
  runFor(world, 1);
  check(a.inside === 1 && b.inside === 1 && a.progress > full && b.progress > 0.08, "should both fill");
  world.heroes.forEach((h) => standAt(h, { x: 100, y: 600 }));
  const before = a.progress;
  runFor(world, 1);
  check(Math.abs(before - a.progress - 0.1) < 0.02, "emptied " + (before - a.progress));
  runFor(world, 60);
  check(world.choice && world.choice.winner < 0 && a.progress === 0 && world.step === 0, "nobody chose, so nothing should happen");
});
test("the circle that got there first wins, even in the same tick, and exact ties are fair", () => {
  const race = (first, second, seed) => { const world = doorWorld(3, { seed }), [a, b] = world.choice.options; awake(world); a.progress = first; b.progress = second; standAt(world.heroes[0], a); standAt(world.heroes[1], b); standAt(world.heroes[2], b); stepWorld(world); return world.choice.winner; };
  // b fills twice as fast, so it can start a little behind and still be first
  check(race(0.9995, 0.9992, 1) === 1 && race(0.9999, 0.9992, 1) === 0, "wrong winner");
  const tie = (seed) => { const world = doorWorld(2, { seed }), [a, b] = world.choice.options; awake(world); a.progress = b.progress = 0.999; standAt(world.heroes[0], a); standAt(world.heroes[1], b); stepWorld(world); return world.choice.winner; };
  const wins = Array.from({ length: 60 }, (_, i) => tie(i + 1));
  check(tie(5) === tie(5) && wins.includes(0) && wins.includes(1) && !wins.includes(-1), "ties: " + wins);
});
test("one door wins once, and the whole party goes together just as they were", () => {
  const world = doorWorld(3), [walker, hurt, fallen] = world.heroes, goal = world.choice.options[1];
  awake(world);
  hurt.hp = 40; fallDown(world, fallen);
  world.boons.push("swift");
  standAt(walker, goal); standAt(hurt, goal); standAt(fallen, world.choice.options[0]);
  runFor(world, 0.2);
  check(world.choice.need === 2 && world.choice.options[0].inside === 0, "a fallen hero voted");
  let rooms = 0;
  world.news = [];
  runFor(world, 7, () => { rooms += world.news.filter((n) => n.type === "room").length; world.news = []; });
  check(rooms === 1 && world.step === 1 && world.roomIndex === goal.room && world.type === goal.type, `${rooms} moves, step ${world.step}`);
  check(fallen.state === "down" && hurt.hp <= 40 && world.boons.includes("swift"), "a door healed or helped somebody");
  check(world.heroes.every((h) => h.x < 400), "somebody was left behind");
  fallen.x = walker.x + 30; fallen.y = walker.y; walker.safe = 99; walker.input.help = true;
  runFor(world, 3.2, () => { walker.act = ""; });
  check(fallen.state === "up", "couldn't be helped up in the new room");
});
test("lost phones don't slow a door down, and can't leave fallen friends stuck", () => {
  const world = doorWorld(3);
  awake(world);
  Object.assign(world.heroes[2], { away: true, awayFor: 3 });
  world.heroes.slice(0, 2).forEach((h) => standAt(h, world.choice.options[0]));
  standAt(world.heroes[2], world.choice.options[1]);
  check(Math.abs(secondsToWin(world) - 5) < 0.1, "a lost phone still counted");
  const stuck = doorWorld(2);
  fallDown(stuck, stuck.heroes[1]);
  Object.assign(stuck.heroes[0], { away: true, awayFor: tune.away.grace + 1 });
  runFor(stuck, 0.2);
  check(stuck.phase === "lost" && !stuck.choice, "stuck in " + stuck.phase);
});
test("every offer is different and possible, and the king's door comes at the end", () => {
  const seen = {};
  for (let seed = 1; seed <= 60; seed++) {
    const world = doorWorld(1 + (seed % 5), { seed }), path = [];
    for (let step = 1; step < 9; step++) {
      const plans = nextRooms(world), types = plans.map((p) => p.type), maps = plans.map((p) => p.room);
      if (step === 8) { check(plans.length === 1 && types[0] === "boss" && maps[0] === 8, "no king: " + types); break; }
      check(plans.length === 3 && new Set(types).size === 3 && new Set(maps).size === 3 && !maps.includes(world.roomIndex) && !types.includes("boss"), `step ${step}: ${types} ${maps}`);
      if (step === 1) check(types.includes("blessing"), "no power at the start");
      if (world.type === "treasure") check(!types.includes("treasure"), "treasure twice");
      types.forEach((t) => { seen[t] = (seen[t] || 0) + 1; });
      const pick = plans[seed % 3];
      enterRoom(world, pick.room, step, pick.type);
      check(world.event || (world.waves.length && world.waves.every((w) => w.length)), "an empty fight");
      path.push(pick.type);
    }
  }
  return JSON.stringify(seen);
});
test("every room gives what its door promised", () => {
  const items = (w) => w.grants.filter((g) => g.item).length + w.drops.filter((d) => d.kind === "item").length;
  const chest = doorWorld(3, { step: 3, map: 2, type: "treasure" });
  check(chest.chest && !chest.choice, "doors opened before the chest");
  chest.grants = [];
  standAt(chest.heroes[0], chest.chest);
  runFor(chest, 0.1);
  check(chest.choice && chest.choice.kind === "room" && items(chest) === 3, "chest gave " + items(chest));
  const heal = (type) => { const world = createWorld({ dungeon: "keep", seed: 1 }); addHero(world, { ...somebody(), slot: 0 }); enterRoom(world, 2, 3, type); world.waves = []; world.heroes[0].hp = 10; runFor(world, 1.1); return (world.heroes[0].hp - 10) / world.heroes[0].stats.health; };
  check(Math.abs(heal("battle") - 0.3) < 0.01 && Math.abs(heal("sanctuary") - 0.65) < 0.01, `healed ${heal("battle")} and ${heal("sanctuary")}`);
  const fight = (type) => { const world = createWorld({ dungeon: "keep", seed: 1 }); addHero(world, { ...somebody(), slot: 0 }); enterRoom(world, 2, 3, type); return world; };
  check(fight("sanctuary").waves.flat().length < fight("battle").waves.flat().length, "Sanctuary isn't easier");
  const elite = fight("elite"), plain = fight("battle");
  check(elite.waves.flat().includes("champion") && !plain.waves.flat().includes("champion"), "champions in the wrong place");
  for (const w of [elite, plain]) hurtFoe(w, put_(w, "goblin", 700, 300), 999, { hero: w.heroes[0] });
  check(elite.grants[0].xp > plain.grants[0].xp * 1.5, "no extra XP");
  check(doorWorld(2, { step: 1, map: 1, type: "blessing" }).choice.kind === "boon", "no powers to pick");
});
test("the champion warns before every move, and does all three", () => {
  const world = testWorld(["guardian"]), hero = world.heroes[0], foe = put_(world, "champion", 700, 400), kinds = new Set();
  standAt(hero, { x: 550, y: 400 });
  runFor(world, 20, () => { hero.hp = 100; hero.safe = 9; for (const z of world.zones) { check(z.total > 0.8, "too quick"); kinds.add(z.thrown ? "bombs" : z.shape); } });
  check(kinds.size === 3 && foe.x > 0 && foe.x < 1200, "only did " + [...kinds]);
});

// ----- Powers -----
test("the party picks one power together, gets it once, and then the doors open", () => {
  const world = doorWorld(3, { step: 1, map: 1, type: "blessing", boons: ["swift"] }), { options } = world.choice, ids = options.map((o) => o.boon);
  check(ids.length === 3 && new Set(ids).size === 3 && !ids.includes("swift"), "offered " + ids);
  awake(world);
  world.heroes.forEach((h) => standAt(h, options[2]));
  let got = 0;
  runFor(world, 7, () => { got += world.news.filter((n) => n.type === "boon").length; world.news = []; });
  check(got === 1 && world.boons.length === 2 && world.boons[1] === ids[2], `got it ${got} times: ${world.boons}`);
  check(world.choice.kind === "room" && world.step === 1, "no doors");
  grantBoon(world, ids[2], 0, 0);
  check(world.boons.length === 2, "got the same power twice");
});
test("powers that need a friend never show up alone, and an empty list is no problem", () => {
  for (let seed = 1; seed < 40; seed++) check(doorWorld(1, { step: 1, map: 1, type: "blessing", seed }).choice.options.every((o) => !boons[o.boon].friends), "offered a friend power");
  check(doorWorld(2, { step: 1, map: 1, type: "blessing", boons: boonOrder.slice(2) }).choice.options.length === 2, "should offer the last two");
  const none = doorWorld(2, { step: 1, map: 1, type: "blessing", boons: boonOrder });
  check(none.choice.kind === "room" && !none.choice.options.some((o) => o.type === "blessing"), "offered a Blessing with no powers left");
});
test("every power does its job", () => {
  const start = (id, list = ["guardian", "ranger"]) => { const world = testWorld(list); if (id) grantBoon(world, id, 0, 0); world.news = []; return world; };
  const plain = start("").heroes[0].stats, stat = (id) => start(id).heroes.map((h) => h.stats)[0];
  check(stat("swift").speed > plain.speed && stat("iron").guard < plain.guard && stat("quick").cooldown < plain.cooldown, "numbers didn't change");
  // Chain Reaction: a whole row of weak monsters. Only the first one explodes, and each pays once.
  const chain = start("chain"), row = [0, 1, 2, 3].map((i) => put_(chain, "goblin", 500 + i * 80, 400));
  row.forEach((f) => { f.hp = 1; });
  hurtFoe(chain, row[0], 5, { hero: chain.heroes[0] });
  check(row[1].gone && !row[2].gone && chain.news.filter((n) => n.type === "boom").length === 1, "the explosion spread too far or not at all");
  check(chain.grants.filter((g) => g.xp).length === 4, "paid " + chain.grants.length + " times for 2 monsters and 2 heroes");
  // The two that work when you help somebody up
  for (const id of ["angels", "wind"]) {
    const world = start(id, ["guardian", "ranger", "ranger"]), [helper, friend, other] = world.heroes;
    standAt(friend, { x: helper.x + 40, y: helper.y }); fallDown(world, friend); helper.input.help = true;
    runFor(world, 3.1);
    check(friend.state === "up" && (id === "angels" ? other.safe > 1 : other.fleet > 3), id + " did nothing");
  }
  const vampire = start("vampire"), champ = put_(vampire, "champion", 600, 400);
  vampire.heroes.forEach((h) => { h.hp = 20; });
  hurtFoe(vampire, put_(vampire, "goblin", 900, 700), 999, {});
  check(vampire.heroes.every((h) => h.hp === 20), "healed for a goblin");
  hurtFoe(vampire, champ, 9999, {});
  check(vampire.heroes.every((h) => h.hp > 40), "didn't heal everybody");
  const frost = start("frost"), cold = put_(frost, "dummy", 900, 400);
  runFor(frost, 5);
  check(cold.slow > 0, "no frost");
  const swings = (id, apart) => { const world = start(id), dummy = put_(world, "dummy", 360, 400); dummy.hp = 1e6; world.heroes[0].input.attack = true; runFor(world, 8, () => { standAt(dummy, { x: 360, y: 400 }); standAt(world.heroes[0], { x: 300, y: 400 }); standAt(world.heroes[1], { x: 300 + apart, y: 400 }); }); return world.news.filter((n) => n.type === "swing").length; };
  check(swings("together", 100) > swings("", 100) && swings("together", 700) === swings("", 700), "Strength in Numbers");
  const loot = (id) => { const world = start(id); for (let i = 0; i < 900; i++) hurtFoe(world, put_(world, "goblin", 600, 300), 999, {}); return world.drops.filter((d) => d.kind === "item").length; };
  const some = loot(""), more = loot("hunters");
  check(more > some * 1.3, `${some} drops, then ${more}`);
  const grow = start("growing"), was = grow.heroes[0].stats.damage;
  boonRoomDone(grow); boonRoomDone(grow);
  check(Math.abs(grow.heroes[0].stats.damage / was - 1.12) < 0.001, "didn't grow");
  const lucky = start("lucky"), target = put_(lucky, "dummy", 600, 400);
  target.hp = 1e9;
  for (let i = 0; i < 1000; i++) hurtFoe(lucky, target, 10, { hero: lucky.heroes[0], lucky: true });
  const hits = lucky.news.filter((n) => n.type === "lucky").length;
  check(hits > 100 && hits < 210, "lucky " + hits + " of 1000");
  return `treasure ${some} -> ${more}, lucky ${hits} of 1000`;
});
test("powers last through rooms and falling down, reach late friends, and are gone next time", async () => {
  const { net, host, all } = await friends(2, {}, "keep");
  host.start();
  ticking(net, all, 1);
  const { world } = host, plain = world.heroes[1].stats.speed;
  grantBoon(world, "swift", 0, 0);
  const fast = world.heroes[1].stats.speed;
  fallDown(world, world.heroes[1]); getUp(world, world.heroes[1]);
  host.updateHero(host.seats[1]);
  const late = createGuest({ code: "BCDFG", person: somebody("guardian", { pid: "latehero" }) });
  late.join(net.open("late")); await rest();
  ticking(net, [...all, late], 1, () => { world.heroes.forEach((h) => { h.safe = 9; }); });
  enterRoom(world, 3, 1, "battle");
  ticking(net, [...all, late], 1);
  check(fast > plain * 1.1 && world.heroes.every((h) => Math.abs(h.stats.speed - heroStats(h.person, 1).speed * 1.13) < 0.01), "speed changed");
  check([...all, late].every((s) => s.getView().boons.join() === "swift"), "a phone doesn't know about the power");
  check(host.seats.every((s) => !JSON.stringify(s.person).includes("swift")), "a power got into a hero");
  world.heroes.forEach((h) => { h.safe = 0; fallDown(world, h); });
  ticking(net, [...all, late], 6);
  check(host.phase === "camp", "still " + host.phase);
  host.start();
  ticking(net, [...all, late], 1);
  check(!host.world.boons.length && Math.abs(host.world.heroes[1].stats.speed - plain) < 0.01 && all.every((s) => !s.getView().boons.length), "powers stayed");
});
test("five phones see the same doors and go through together, over shaky internet", async () => {
  const party = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep"), { net, host, guests, all } = party;
  host.start();
  const steps = guests.map(() => [0]), winners = guests.map(() => new Map()), truth = new Map();
  ticking(net, all, 1);
  for (let i = 0; i < 60 * 90; i++) {
    const { world } = host;
    if (world.phase === "fight") { world.waves = []; world.queue = []; world.foes = []; world.objective.time = world.objective.total; world.objective.stones.forEach((o) => { o.progress = 1; }); world.heroes.forEach((h) => { h.safe = 9; }); }
    if (world.step >= 3) break;
    robotsPlay(party);
    ticking(net, all, 1 / 60);
    if (world.choice && world.choice.winner >= 0) truth.set(world.choice.id, world.choice.winner);
    guests.forEach((g, n) => { const v = g.getView(); if (!v) return; if (v.step !== steps[n][steps[n].length - 1]) steps[n].push(v.step); if (v.choice && v.choice.winner >= 0) winners[n].set(v.choice.id, v.choice.winner); });
  }
  ticking(net, all, 1);
  check(host.world.step === 3 && guests.every((g) => g.getView().step === 3 && g.getView().roomIndex === host.world.roomIndex && g.getView().type === host.world.type), "phones are in different rooms");
  check(steps.every((s) => s.join() === "0,1,2" || s.join() === "0,1,2,3"), "went " + steps.join(" / "));
  check(truth.size >= 3 && winners.every((w) => [...truth].every(([id, won]) => w.get(id) === won)), "phones saw different winners");
  return `${truth.size} choices`;
});
test("broken door messages are ignored", () => {
  const world = doorWorld(2), good = JSON.parse(JSON.stringify(packFrame(world)));
  check(readFrame(good).choice.options.length === 3, "lost the doors");
  for (const k of [undefined, 5, [], [1, 0, 2, 7, good.k[4]], [1, 0, 2, -1, []], [1, 0, 2, -1, [[1, 1, 99, 0, 0, 0]]], [1, 9, 2, -1, good.k[4]]]) check(readFrame({ ...good, k }) === null, "took " + JSON.stringify(k));
  for (const g of [undefined, [99], Array(40).fill(0)]) check(readFrame({ ...good, g }) === null, "took powers " + JSON.stringify(g));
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

// ----- Levels, treasure and gear -----
const savedHero = (more = {}) => tidyHero({ id: "savedhero", cls: "guardian", ...more });
test("the same reward is never paid twice", () => {
  const hero = savedHero(), reward = { id: "room-1", pid: "savedhero", xp: 130, coins: 5, items: [{ b: "trustySword", r: 0, l: 1 }] };
  check(takeReward(hero, reward) && !takeReward(hero, reward), "took it twice");
  const again = tidyHero(JSON.parse(JSON.stringify(hero)));
  check(!takeReward(again, reward), "forgot after saving");
  check(again.xp === 130 && again.level === 2 && again.coins === 5 && again.bag.length === 1, JSON.stringify(again));
  check(!takeReward(savedHero({ id: "somebodyelse" }), reward), "took somebody else's");
});
test("levels go from 1 to 20 and stop", () => {
  check(levelOf(0) === 1 && levelOf(xpForLevel(5)) === 5 && levelOf(xpForLevel(5) - 1) === 4 && levelOf(1e9) === 20, "wrong level");
  return "XP for each level: " + Array.from({ length: 20 }, (_, i) => xpForLevel(i + 1)).join(" ");
});
test("treasure always fits the class, and gear changes the numbers", () => {
  const dice = makeDice(9), seen = new Set(), rare = [0, 0, 0, 0, 0];
  for (let i = 0; i < 12000; i++) { const cls = classOrder[i % classOrder.length], item = rollItem(dice, { cls, level: 1 }); check(goodItem(item, cls), "bad item " + JSON.stringify(item)); seen.add(item.b); rare[item.r]++; }
  check(seen.size === itemOrder.length, "never found " + itemOrder.filter((b) => !seen.has(b)));
  const plain = heroStats(somebody(), 1), dressed = heroStats(somebody("guardian", { worn: [{ b: "stormblade", r: 4, l: 5 }, { b: "tinVest", r: 2, l: 5 }] }), 1);
  check(dressed.damage > plain.damage && dressed.guard < 1 && dressed.effects.storm > 1, JSON.stringify(dressed));
  return "of 12000: " + rare.join(", ");
});
test("strange gear from a friend's phone is thrown out", () => {
  const p = cleanPerson({ pid: "sneaky123", cls: "guardian", level: 10, talent: 7, worn: [[0, 0, 1], [1, 0, 1], [3, 0, 1], [2, 0, 1], [99, 0, 1], [9, 0, 500], "x"] });
  check(p.worn.length === 1 && p.worn[0].b === "trustySword", JSON.stringify(p));
});
test("every gear effect and talent does something, and nothing breaks", () => {
  const run = (cls, worn, talent = -1, level = 1) => { const world = testWorld([cls, "ranger"]); world.heroes[0].person = { ...somebody(cls, { worn, talent, level }), slot: 0 }; freshenStats(world, world.heroes[0]); return world; };
  for (const b of itemOrder.filter((k) => items[k].effect)) {
    const cls = items[b].cls || "guardian", kinds = {}, world = run(cls, [{ b, r: 4, l: 3 }], -1, gearEffects[items[b].effect].when === "special" ? 2 : 1), [hero, friend] = world.heroes;
    runFor(world, 26, (i) => {
      if (i % 90 === 0) for (let n = 0; n < 4; n++) put_(world, "goblin", hero.x + 60 + n * 22, hero.y + n * 14);
      if (i === 300) fallDown(world, friend);
      if (i >= 300 && i < 420) Object.assign(friend, { x: hero.x + 30, y: hero.y }); // goblins push
      hero.hp = Math.max(hero.hp, 40); hero.input.attack = i < 300 || i > 420; hero.input.help = i >= 300 && i < 420; hero.input.x = i < 300 ? Math.sin(i / 20) * 0.6 : 0;
      if (i % 40 === 0 && hero.input.attack) { hero.specialWait = 0; hero.input.specials++; }
      world.news.forEach((n) => { kinds[n.type] = (kinds[n.type] || 0) + 1; }); world.news = [];
      if (world.zones.some((z) => z.kind === "ember")) kinds.embers = 1;
      if (world.foes.some((f) => f.slow > 0)) kinds.slowed = 1;
      if (hero.brave > 0) kinds.brave = 1;
      if (hero.fleet > 0) kinds.fleet = 1;
      if (world.foes.some((f) => f.stun > 0)) kinds.wobbly = 1;
      if (world.shots.some((x) => x.extra && x.kind === "dart")) kinds.dart = 1;
      check(readFrame(JSON.parse(JSON.stringify(packFrame(world)))), "broke the pictures");
    });
    const sign = { storm: "zap", winter: "slowed", boom: "boom", thorns: "hit", ember: "embers", echo: "echo", stoneheart: "brave", lifebinder: "wave", mend: "heal",
      crack: "wobbly", quake: "quake", briar: "slowed", rail: "hit", twin: "hit", cinder: "embers", sparkler: "dart", frostglass: "frostPop", fleetstep: "fleet", ironroot: "bark", rescue: "up", finder: "hit" }[items[b].effect];
    check(kinds[sign], `${b} never did ${sign}`);
  }
});
// ----- Weapon kinds and special gear -----
const holding = (b, r = items[b].effect ? 3 : 0) => [{ b, r, l: 1 }];
function weaponWorld(b, more = {}, friends = []) {
  const world = testWorld([items[b].cls || "guardian", ...friends]), [hero] = world.heroes;
  hero.person = { ...hero.person, worn: holding(b), ...more };
  freshenStats(world, hero);
  Object.assign(hero, { x: 300, y: 400, face: 0 });
  return { world, hero };
}
const still = (world, x, y, hp = 9999) => Object.assign(put_(world, "dummy", x, y), { hp, maxHp: hp });
const attackOnce = (world, hero) => { hero.attackWait = 0; hero.act = ""; hero.input.attacks++; runFor(world, 1); };
test("shooting hits softer than swinging, and special moves don't change", () => {
  const speeds = { near: [], far: [] };
  for (const [kind, about] of Object.entries(weaponKinds)) {
    const attack = weaponAttack(about.cls, kind), far = attack.kind === "shot", full = classes[about.cls].attack.damage * about.damage;
    check(Math.abs(attack.damage - full * (far ? tune.weapons.far : tune.weapons.near)) < 1e-9, kind + " hits for " + attack.damage);
    speeds[far ? "far" : "near"].push(attack.damage / attack.every);
  }
  const aSecond = (kind) => weaponAttack(weaponKinds[kind].cls, kind).damage / weaponAttack(weaponKinds[kind].cls, kind).every, shoots = (kind) => weaponAttack(weaponKinds[kind].cls, kind).kind === "shot";
  for (const cls of classOrder) for (const near of kindsFor(cls).filter((k) => !shoots(k))) for (const far of kindsFor(cls).filter(shoots)) check(aSecond(near) > aSecond(far), `${far} does more damage a second than ${near}`);
  for (const cls of classOrder) check(heroStats(somebody(cls), 1).punch === classes[cls].attack.damage / classes[cls].attack.every, "specials changed for " + cls);
  return `near ${Math.min(...speeds.near).toFixed(1)} to ${Math.max(...speeds.near).toFixed(1)} a second, far ${Math.min(...speeds.far).toFixed(1)} to ${Math.max(...speeds.far).toFixed(1)}`;
});
test("every class has different kinds of weapons, and each kind attacks its own way", () => {
  for (const cls of classOrder) check(kindsFor(cls).length >= 2 && kindsFor(cls).every((k) => itemOrder.some((b) => items[b].kind === k && !items[b].effect)), cls + " has too few kinds");
  const attack = (b) => heroStats(somebody(items[b].cls, { worn: holding(b) }), 1).attack;
  check(attack("bonkHammer").every > attack("trustySword").every * 1.3 && attack("bonkHammer").damage > attack("trustySword").damage * 1.3, "the hammer isn't slow and mighty");
  check(attack("broomSpear").range > attack("trustySword").range * 1.4 && attack("sparkWand").every < attack("owlStaff").every, "spear or wand");
  for (const cls of classOrder) { const bare = heroStats(somebody(cls), 1).attack, old = classes[cls].attack; check(bare.every === old.every && bare.damage === old.damage * (old.kind === "shot" ? tune.weapons.far : tune.weapons.near) && bare.range === old.range, "bare hands changed for " + cls); }
});
test("a spear pokes two in a line, and a hammer bonks everybody around one spot", () => {
  const spear = weaponWorld("broomSpear"), line = [0, 1, 2].map((i) => still(spear.world, 370 + i * 40, 400)), side = still(spear.world, 300, 330);
  spear.hero.target = line[0].id;
  attackOnce(spear.world, spear.hero);
  check([...line, side].map((f) => (f.hp < 9999 ? 1 : 0)).join("") === "1100", "spear hit " + [...line, side].map((f) => f.hp));
  const hammer = weaponWorld("bonkHammer"), group = [[380, 400], [400, 340], [400, 460]].map(([x, y]) => still(hammer.world, x, y)), behind = still(hammer.world, 215, 400);
  hammer.hero.target = group[0].id;
  attackOnce(hammer.world, hammer.hero);
  check(group.every((f) => f.hp < 9999) && behind.hp === 9999, "hammer hit " + [...group, behind].map((f) => f.hp));
});
test("crossbow bolts go through one monster and get weaker, and Railthorn goes through more", () => {
  const count = (b) => { const { world, hero } = weaponWorld(b), row = [0, 1, 2, 3, 4].map((i) => still(world, 380 + i * 55, 400)); attackOnce(world, hero); return row.map((f) => 9999 - f.hp).filter(Boolean); };
  const plain = count("clickyCrossbow"), rail = count("railthorn");
  check(plain.length === 2 && plain[1] < plain[0] && rail.length === 4 && rail[3] < rail[0], JSON.stringify([plain, rail]));
});
test("every weapon works with holding, tapping and attack-by-itself", () => {
  for (const b of itemOrder.filter((k) => items[k].slot === "weapon")) for (const way of ["attack", "auto", "tap"]) {
    const { world, hero } = weaponWorld(b), foe = still(world, 390, 430);
    if (way === "tap") hero.input.attacks++; else hero.input[way] = true;
    runFor(world, 1.2);
    check(foe.hp < foe.maxHp, `${b} missed with ${way}`);
  }
});
test("one attack counts once, however many it hits, and a miss doesn't count", () => {
  for (const b of ["stormblade", "thundermaul", "railthorn", "cinderstaff"]) {
    const { world, hero } = weaponWorld(b);
    attackOnce(world, hero);
    check(hero.hitCount === 0, b + " counted a miss");
    for (let i = 0; i < 4; i++) still(world, 370 + i * 12, 380 + i * 14);
    attackOnce(world, hero);
    check(hero.hitCount === 1, `${b} counted ${hero.hitCount}`);
  }
  const { world, hero } = weaponWorld("twinflightBow", { level: 5, talent: 1 }); // three arrows at once
  hero.shotCount = 3; still(world, 340, 400);
  attackOnce(world, hero);
  check(hero.hitCount === 1, "three arrows counted " + hero.hitCount);
});
test("special gear never starts itself again, and stays small with five heroes", () => {
  // A crowd of weak monsters: one pop hurts its neighbors, and their pops stop there.
  const pop = weaponWorld("popcornStaff"), row = [0, 1, 2, 3].map((i) => put_(pop.world, "goblin", 500 + i * 85, 400));
  row.forEach((f) => { f.hp = 1; });
  pop.world.news = [];
  hurtFoe(pop.world, row[0], 5, { hero: pop.hero });
  check(row[1].gone && !row[3].gone && pop.world.news.filter((n) => n.type === "boom").length === 1, "popcorn kept popping");
  for (const b of ["cinderstaff", "sparklerWand", "twinflightBow", "thundermaul", "frostglassWand"]) {
    const { cls } = items[b], world = testWorld([cls, cls, cls, cls, cls]);
    let zones = 0, shots = 0;
    world.heroes.forEach((h) => { h.person = { ...h.person, worn: [{ b, r: 4, l: 10 }, { b: "emberBoots", r: 4, l: 10 }, { b: "luckyButton", r: 2, l: 10 }] }; freshenStats(world, h); });
    for (let i = 0; i < 10; i++) still(world, 500 + (i % 5) * 60, 350 + Math.floor(i / 5) * 80);
    runFor(world, 15, (i) => { world.heroes.forEach((h, n) => { h.input.attack = true; h.input.x = Math.sin(i / 15 + n) * 0.8; }); zones = Math.max(zones, world.zones.length); shots = Math.max(shots, world.shots.length); if (i % 10 === 0) check(readFrame(packFrame(world)), b + " made a picture too big to send"); world.news = []; });
    check(zones <= 5 * (gearEffects.ember.most + gearEffects.cinder.most + 1) && shots < 90, `${b}: ${zones} fires, ${shots} shots`);
  }
  const fire = weaponWorld("cinderstaff"); lightFire(fire.world, fire.hero, { x: 500, y: 400 }, "cinder", 1, gearEffects.cinder);
  enterRoom(fire.world, 0);
  check(!fire.world.zones.length, "fire followed us to the next room");
});
test("gear can't keep a monster frozen or wobbly forever, and champions only slow down", () => {
  for (const [b, state] of [["frostglassWand", "freeze"], ["stonebreaker", "stun"], ["wintersWhisper", "freeze"]]) {
    const { world, hero } = weaponWorld(b, {}, [items[b].cls]), foe = put_(world, "goblin", 380, 400);
    world.heroes[1].person = { ...world.heroes[1].person, worn: [{ b, r: 4, l: 10 }] }; freshenStats(world, world.heroes[1]); Object.assign(world.heroes[1], { x: 300, y: 450 });
    foe.hp = foe.maxHp = 1e6;
    let stopped = 0, ticks = 0;
    runFor(world, 20, () => { world.heroes.forEach((h) => { h.input.attack = true; h.hp = 100; }); ticks++; if (foe[state] > 0) stopped++; });
    check(stopped > 0 && stopped < ticks * 0.5, `${b} stopped it ${Math.round((stopped / ticks) * 100)}% of the time`);
    const champ = put_(world, "champion", 380, 400); champ.hp = champ.maxHp = 1e6;
    let caught = false;
    runFor(world, 8, () => { foe.gone = true; if (champ[state] > 0) caught = true; });
    check(!caught, b + " stopped a champion");
  }
});
test("Stonebreaker breaks shields, Ironroot needs a rest, and Rescue Charm helps faster but not too fast", () => {
  const hit = (b) => { const { world, hero } = weaponWorld(b), foe = put_(world, "shieldbearer", 380, 400); foe.face = Math.PI; foe.hp = foe.maxHp = 9999; foe.act = ""; hero.target = foe.id; swingLands(world, hero, hero.stats.attack); return 9999 - foe.hp; };
  check(hit("stonebreaker") > hit("bonkHammer") * 4, "shield still worked");
  const iron = weaponWorld("ironrootArmor"), { hero, world } = iron;
  hurtHero(world, hero, 40, 0);
  const plain = Math.round(40 * hero.stats.guard), before = hero.hp;
  hero.sinceHurt = 9; hurtHero(world, hero, 40, 0);
  check(before - hero.hp < plain * 0.75, "no bark");
  runFor(world, 5); hero.sinceHurt = 9; hero.hp = hero.stats.health; hurtHero(world, hero, 40, 0);
  check(hero.bark === 0, "bark came back without a rest");
  const seconds = (r) => { const w = weaponWorld("rescueCharm", { worn: r ? [{ b: "rescueCharm", r, l: 1 }] : [] }, ["ranger"]), [me, friend] = w.world.heroes; Object.assign(friend, { x: 340, y: 400 }); fallDown(w.world, friend); me.input.help = true; let t = 0; while (friend.state === "down" && t < 200) { stepWorld(w.world); t++; } return t / tune.ticksPerSecond; };
  const [none, epic, legend] = [0, 3, 4].map(seconds);
  check(none >= 3 && epic < 2.5 && legend < epic && legend >= gearEffects.rescue.least, [none, epic, legend].join());
});
test("the Adventurer's Compass finds at most one thing in a room, only for its owner", () => {
  let found = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const world = createWorld({ dungeon: "keep", seed });
    addHero(world, { ...somebody("guardian", { pid: "finder1", worn: [{ b: "treasureCompass", r: 4, l: 1 }] }), slot: 0 }); addHero(world, { ...somebody("ranger", { pid: "friend1" }), slot: 1 });
    enterRoom(world, 0);
    Object.assign(world, { waves: [], queue: [] });
    runFor(world, 4);
    const mine = world.grants.filter((g) => g.item);
    check(world.phase === "clear" && mine.length <= 1 && mine.every((g) => g.pid === "finder1"), "wrong treasure");
    found += mine.length;
  }
  check(found > 35 && found < 85, "found " + found);
});
test("taking off gear stops what it does, and old saves keep all their things", () => {
  const { world, hero } = weaponWorld("thundermaul");
  hero.person.worn = []; freshenStats(world, hero);
  check(!Object.keys(hero.stats.effects).length && hero.stats.attack.kind === "arc", "still a hammer");
  // Everything somebody could own before this update, exactly as it was saved
  const old = ["trustySword", "wideCleaver", "stormblade", "willowBow", "quickBow", "wintersWhisper", "sparkWand", "owlStaff", "popcornStaff", "paddedCoat", "tinVest", "hedgehogMail", "trailBoots", "bunnySlippers", "emberBoots", "luckyButton", "brassWhistle", "echoRing", "oldCompass", "stoneheart", "lifebinder", "mendingLantern"];
  check(old.every((b, i) => itemOrder[i] === b), "the old items moved in the list");
  const raw = { version: 1, current: "oldhero1", heroes: [{ id: "oldhero1", name: 3, color: 2, face: 1, cls: "elementalist", xp: 900, coins: 77, talent: 1, bag: old.map((b, i) => ({ u: i + 1, b, r: items[b].effect ? 3 : 1, l: 4, fresh: false })), worn: { weapon: 7, boots: 15 }, got: ["a-1"] }], options: { auto: true } };
  const [back] = tidySave(JSON.parse(JSON.stringify(raw))).heroes;
  check(back.bag.length === old.length && back.worn.weapon === 7 && back.worn.boots === 15 && back.coins === 77 && back.xp === 900, "lost something");
});
test("“Wear the best” keeps the kind of weapon you like", () => {
  const hero = savedHero({ bag: [{ u: 1, b: "bonkHammer", r: 0, l: 1 }, { u: 2, b: "stormblade", r: 4, l: 9 }, { u: 3, b: "bonkHammer", r: 2, l: 3 }], worn: { weapon: 1 } });
  wearBest(hero);
  check(hero.worn.weapon === 3, "wore " + hero.worn.weapon);
});
test("everybody earns the same XP and their own treasure, over shaky internet, with nothing doubled", async () => {
  const party = await friends(3, { delay: 0.08, shake: 0.06, repeat: 0.35 }, "ambush"), { net, host, guests, all } = party, heroes = {};
  let messages = 0;
  for (const s of all) { const person = s.isHost ? s.seats[0].person : s.person; heroes[person.pid] = tidyHero({ id: person.pid, cls: person.cls }); s.listeners.push((item) => { if (item.type === "reward") { messages++; if (takeReward(heroes[person.pid], item.reward) && heroes[person.pid].level > (s.told || 1)) { s.told = heroes[person.pid].level; s.setPerson(personOf(heroes[person.pid])); } } }); }
  const paid = {}, collect = host.collect;
  host.collect = (grants) => { for (const g of grants) { const p = (paid[g.pid] = paid[g.pid] || { xp: 0, items: 0 }); p.xp += g.xp || 0; p.items += g.item ? 1 : 0; } collect(grants); };
  host.start();
  for (let i = 0; i < 200 && host.phase === "run"; i++) ticking(net, all, 2, () => { robotsPlay(party); if (host.world.phase === "fight") host.world.heroes.forEach((h) => { h.hp = Math.max(h.hp, 60); }); });
  ticking(net, all, 6);
  check(host.last && host.last.won, "robots didn't finish");
  const list = Object.values(heroes);
  check(list.every((h) => h.xp === list[0].xp && h.xp > 50), "XP " + list.map((h) => h.xp));
  for (const h of list) check(Math.floor(paid[h.id].xp + 1e-6) === h.xp && paid[h.id].items === h.bag.length && h.bag.every((i) => goodItem(i, h.cls)), `${h.id} was paid ${JSON.stringify(paid[h.id])} but has ${h.xp} XP and ${h.bag.length} items`);
  check(!host.pending.length, "still waiting for answers");
  check(guests.every((g) => host.seats.find((s) => s.slot === g.mySlot).person.level === heroes[g.person.pid].level), "the host doesn't know the new level");
  return `${list[0].xp} XP each, ${list.map((h) => h.bag.length)} items, ${messages} reward messages`;
});
test("a reward waits for a phone that dropped out", async () => {
  const { net, host, guests, all } = await friends(2);
  host.start();
  ticking(net, all, 1);
  net.unplug("guest1");
  host.collect([{ pid: "guesthero1", xp: 33, item: { b: "paddedCoat", r: 0, l: 1 } }]);
  ticking(net, [host], 3);
  const back = createGuest({ code: "BCDFG", person: guests[0].person }), hero = tidyHero({ id: "guesthero1", cls: "ranger" });
  back.listeners.push((item) => { if (item.type === "reward") takeReward(hero, item.reward); });
  back.join(net.open("guest1b")); await rest();
  ticking(net, [host, back], 4);
  check(hero.xp === 33 && hero.bag.length === 1 && !host.pending.length, `${hero.xp} XP, ${host.pending.length} waiting`);
});
test("losing keeps everything you earned", () => {
  const world = createWorld({ dungeon: "keep", seed: 3 });
  addHero(world, { ...somebody(), slot: 0 }); enterRoom(world, 0);
  const foe = put_(world, "goblin", 600, 300);
  hurtFoe(world, foe, 999, { hero: world.heroes[0] });
  dropItem(world, world.heroes[0], 900, 300);
  fallDown(world, world.heroes[0]);
  runFor(world, 0.2);
  check(world.phase === "lost" && world.grants.some((g) => g.xp > 0) && world.grants.some((g) => g.item), "lost something");
});
test("smaller heroes get a boost next to bigger ones", () => {
  const world = testWorld(["guardian", "guardian"]);
  world.heroes[1].person.level = 9;
  world.heroes.forEach((h) => freshenStats(world, h));
  check(world.heroes[0].stats.health === heroStats(world.heroes[0].person, 7).health, "no boost");
});
test("wearing, upgrading and selling", () => {
  const hero = savedHero({ coins: 500, bag: [{ u: 1, b: "trustySword", r: 0, l: 1 }, { u: 2, b: "stormblade", r: 3, l: 1 }, { u: 3, b: "willowBow", r: 2, l: 9 }], worn: { weapon: 3 } });
  check(!hero.worn.weapon, "a Guardian wore a bow");
  wearBest(hero);
  check(hero.worn.weapon === 2 && !sellItem(hero, hero.bag[1]), "should wear the Stormblade and not sell it");
  check(upgradeItem(hero, hero.bag[1]) && hero.bag[1].up === 1 && hero.bag[1].l === 1 && hero.coins < 500, "upgrade");
  check(sellItem(hero, hero.bag[0]) && hero.bag.length === 2, "sell");
});
test("a full bag sells the weakest thing, never the new Legendary or what you wear", () => {
  const hero = savedHero({ bag: Array.from({ length: bagSize }, (_, i) => ({ u: i + 1, b: "paddedCoat", r: 0, l: 1 })), worn: { armor: 1 } });
  takeReward(hero, { id: "full-1", pid: "savedhero", xp: 0, coins: 0, items: [{ b: "stormblade", r: 4, l: 5 }] });
  check(hero.bag.length === bagSize && hero.bag.some((i) => i.b === "stormblade") && hero.bag.some((i) => i.u === 1) && hero.coins > 0, "sold the wrong thing");
});
test("the practice yard goes through every lesson, and nobody can lose there", async () => {
  const host = createHost({ person: somebody("guardian", { level: 2 }), dungeon: "yard" }), seen = new Set();
  host.start();
  for (let i = 0; i < 60 * 90 && host.world.coachStep < 5; i++) {
    const { world } = host, me = world.heroes[0], step = world.coachStep, foe = world.foes[0];
    seen.add(step);
    if (i === 30) fallDown(world, me);
    if (step === 0) Object.assign(me, { x: coachSpot.x, y: coachSpot.y });
    if (foe && (step === 1 || step === 3)) Object.assign(me, { x: foe.x - 60, y: foe.y, safe: 9 });
    if (step === 2) host.input.specials++;
    if (step === 4 && world.heroes[1]) Object.assign(me, { x: world.heroes[1].x - 40, y: world.heroes[1].y });
    host.input.attack = step === 1 || step === 3; host.input.help = step === 4;
    host.update(1 / 60);
  }
  check(host.world.coachStep === 5 && seen.size === 5 && host.getView().seats.length === 2, "stopped at lesson " + host.world.coachStep);
});

// ----- Trickier monsters, hazards and places -----
const biomes = adventures.filter((id) => dungeons[id].biome);
// Walks out of any paint the short way, about as fast as a careful person.
function dodge(world, hero) {
  const zone = world.zones.find((z) => z.kind !== "ember" && z.time > 0.25 && insideZone({ ...z, r: z.r + 14, half: z.half + (z.shape === "line" ? 14 : 0.12) }, hero, hero.radius));
  let way = null;
  if (zone) {
    way = Math.atan2(hero.y - zone.y || 0.1, hero.x - zone.x || -1);
    if (zone.shape === "line") way = zone.angle + (Math.sin(way - zone.angle) >= 0 ? 1.57 : -1.57);
  }
  hero.input.x = way === null ? 0 : Math.cos(way); hero.input.y = way === null ? 0 : Math.sin(way);
}
test("every new monster warns first, can be dodged, and hits somebody who stands still", () => {
  for (const kind of ["archer", "boar", "brute", "spider", "sporeling", "treant", "thornArcher", "briar", "mossback"]) {
    const run = (careful) => {
      const world = testWorld(["guardian"]), hero = world.heroes[0], foe = put_(world, kind, 760, 400);
      let hurt = 0, attacks = 0;
      Object.assign(hero, { x: 560, y: 400 });
      runFor(world, 24, () => {
        if (careful) dodge(world, hero);
        if (hero.x < 90 || hero.x > 1110 || hero.y < 90 || hero.y > 710) Object.assign(hero, { x: 600, y: 400 });
        attacks += world.zones.filter((z) => z.time < tickSeconds * 1.5).length;
        for (const z of world.zones) check(z.total >= 0.85, kind + " is too quick: " + z.total);
        hero.hp = hero.stats.health; hurt += world.news.filter((n) => n.type === "ouch" && n.v >= 3).length; world.news = [];
        world.hazards = world.hazards.filter((h) => careful || h.kind !== "cloud");
      });
      check(attacks > 3 && !foe.gone, `${kind} attacked ${attacks} times`);
      return hurt;
    };
    const quick = run(true), lazy = run(false);
    check(quick <= 1, `${kind} hit a dodging hero ${quick} times`);
    check(lazy >= 3, `${kind} hit a lazy hero only ${lazy} times`);
  }
});
test("a boar stays on its painted line, and running into a wall makes it wobble longer", () => {
  for (const [blocks, wall] of [[[], false], [[[430, 300, 60, 200, "wall"]], true]]) {
    const world = testWorld(["ranger"], blocks), hero = world.heroes[0], foe = put_(world, "boar", 800, 400);
    Object.assign(hero, { x: 520, y: 400 });
    let line = null, rest = 0, ran = 0;
    runFor(world, 5, () => {
      const zone = world.zones.find((z) => z.kind === "path");
      if (zone && !line && !foe.aimFor) { line = { ...zone }; hero.y = 700; } // it's locked, so step aside
      if (foe.act === "rush" && !rest) { ran++; const x = foe.x - line.x, y = foe.y - line.y; check(Math.abs(y * Math.cos(line.angle) - x * Math.sin(line.angle)) < 3 && Math.hypot(x, y) <= line.r + 2, "left its line"); }
      if (ran && foe.act === "recover" && !rest) rest = foe.actLength;
    });
    check(ran > 3 && rest === (wall ? monsters.boar.rush.bonk : monsters.boar.rush.recover), `rest ${rest}, ran ${ran}`);
  }
});
test("walls stop a Bone Archer's arrows, and its paint stops there too", () => {
  const world = testWorld(["ranger"], [[600, 340, 40, 120, "wall"]]), foe = put_(world, "archer", 800, 400), [hero] = world.heroes;
  Object.assign(hero, { x: 500, y: 400 });
  startFoeAttack(world, foe, monsters.archer.shoot, Math.PI);
  check(world.zones[0].r < 170 && world.zones[0].r > 140, "painted " + world.zones[0].r);
  runFor(world, 1.6, () => { foe.wait = 9; });
  check(!world.news.some((n) => n.type === "ouch") && world.news.some((n) => n.type === "bone"), "went through the wall");
});
test("run behind a Shieldbearer, and hit giants while they rest", () => {
  const world = testWorld(["guardian"]), foe = put_(world, "shieldbearer", 600, 400), [hero] = world.heroes;
  foe.face = 0; foe.wait = 9; Object.assign(hero, { x: 400, y: 400 });
  runFor(world, 0.3);
  check(angleGap(foe.face, 0) < 1.2, "turned around in no time");
  runFor(world, 1.5);
  check(angleGap(foe.face, awayFrom(foe, hero)) < 0.3, "never turned");
  const hit = (act) => { const brute = put_(world, "brute", 900, 600); brute.armor = 0; startAct(brute, act, 2); hurtFoe(world, brute, 10, {}); return brute.maxHp - brute.hp; };
  check(hit("") === 10 && hit("recover") === 14, "resting should be soft");
});
test("a Briar Shaman's bubbles protect two friends, until it's beaten or too far away", () => {
  const world = testWorld(["guardian"]), briar = put_(world, "briar", 800, 400), friends = [1, 2, 3].map((i) => still(world, 700, 200 + i * 100, 500));
  briar.wait = 0; Object.assign(world.heroes[0], { x: 420, y: 400, safe: 99 });
  runFor(world, 1.6);
  const tied = friends.filter((f) => f.link);
  check(tied.length === 2, "tied " + tied.length);
  hurtFoe(world, tied[0], 100, {});
  check(tied[0].hp === 500 && tied[0].bubble === 100, "lost " + (500 - tied[0].hp));
  tied[0].x = 200; stepWorld(world);
  check(!tied[0].link && tied[1].link, "bubble didn't pop");
  hurtFoe(world, briar, 999, {}); stepWorld(world);
  check(!tied[1].link, "still protected");
});
test("giants take turns", () => {
  const world = testWorld(["guardian", "ranger"]);
  for (let i = 0; i < 4; i++) put_(world, "brute", 500 + i * 90, 400);
  let most = 0;
  runFor(world, 12, () => { world.heroes.forEach((h, i) => { h.hp = 100; Object.assign(h, { x: 560 + i * 90, y: 330 }); }); most = Math.max(most, world.foes.filter((f) => f.act === "windup").length); });
  check(most === tune.danger.big[1], "saw " + most);
});
test("every recipe is a small team that fits, for every step, kind of room and party", () => {
  const seen = new Set();
  for (const id of biomes) for (const r of recipes[dungeons[id].biome]) for (const wave of r.waves) {
    check(monsters[r.extra], r.name + " has a strange extra");
    for (const [who, ...counts] of wave) check(monsters[who] && counts.length === 5 && counts.every((n, i) => !i || n >= counts[i - 1]), `${r.name}: ${who} needs five numbers that never go down`);
    for (let size = 0; size < 5; size++) { const all = wave.reduce((n, [, ...c]) => n + c[size], 0); check(all >= 1 && (r.swarm || all <= tune.party.activeFoes[size]), `${r.name} has ${all} for ${size + 1}`); }
  }
  for (const id of biomes) for (let step = 0; step < 8; step++) for (const type of ["battle", "sanctuary", "elite"]) for (let size = 1; size <= 5; size++) for (const difficulty of [0, 2]) {
    const world = createWorld({ dungeon: id, seed: step * 50 + size, difficulty });
    for (let i = 0; i < size; i++) addHero(world, { ...somebody(), slot: i });
    enterRoom(world, 1, step, type);
    check(world.waves.length && world.waves.every((w) => w.length && w.every((k) => monsters[k])) && world.pay > 0 && world.pay < 12, `${id} ${step} ${type} pays ${world.pay}`);
    check((type === "elite") === world.waves.flat().includes(dungeons[id].champion), "champion in the wrong room");
    seen.add(world.recipe.name);
  }
  return `${seen.size} teams`;
});
test("rooms never get more crowded than planned", () => {
  for (const id of biomes) for (const size of [1, 5]) {
    const world = createWorld({ dungeon: id, seed: 4, difficulty: 2 });
    for (let i = 0; i < size; i++) addHero(world, { ...somebody(), slot: i });
    for (let step = 1; step < 8; step++) {
      enterRoom(world, step < 7 ? step : 6, step, "battle");
      if (world.recipe.swarm) continue;
      runFor(world, 8, () => { world.heroes.forEach((h) => { h.safe = 9; }); });
      const real = foesThatCount({ foes: world.foes.filter((f) => !f.helper && f.kind !== "blob") }); // two minions count as one
      check(real <= tune.party.activeFoes[size - 1], `${world.recipe.name}: ${real}`);
    }
  }
});
test("hazards stay away from the start, chests, doors and stones, and out of the walls", () => {
  for (const id of biomes) for (const room of dungeons[id].rooms) for (const [kind, x, y] of room.hazards || []) {
    const about = hazardKinds[kind], here = `${room.name}: ${kind} at ${x},${y}`, solid = about.body || (about.wanders ? 0 : 40);
    check(about && x - about.area[0] / 2 > 200 && x < room.w && y > 0 && y < room.h, here + " is too close to the edge");
    for (const [bx, by, w, h] of room.blocks) check(Math.hypot(x - limit(x, bx, bx + w), y - limit(y, by, by + h)) >= solid, here + " is in a wall");
    if (!about.body || !room.doors) continue;
    for (const spot of [...choiceSpots(room, "room", 3), ...choiceSpots(room, "boon", 3), { x: room.chest[0], y: room.chest[1] }]) check(farApart(spot, { x, y }) > about.body + 60, here + " is under a door, stone or chest");
  }
});
const trap = (kind, list = ["guardian"]) => { const world = testWorld(list), hazard = addHazard(world, kind, 600, 400); world.news = []; return { world, hazard, hero: world.heroes[0] }; };
test("spikes warn first, hurt heroes and monsters once each time, and go around again", () => {
  const { world, hazard, hero } = trap("spikes"), foe = still(world, 640, 430, 500), log = [];
  hazard.total = 0.5; Object.assign(hero, { x: 570, y: 380 });
  runFor(world, 5, () => { if (log[log.length - 1] !== hazard.state) log.push(hazard.state); if (hazard.state !== "on" && log.length < 3) check(hero.hp === hero.stats.health, "hurt without a warning"); });
  check(log.join().startsWith("idle,warn,on,rest,idle"), log.join());
  check(world.news.filter((n) => n.type === "ouch").length === 1 && foe.hp === 500 - hazardKinds.spikes.foeDamage, `hero ${hero.hp}, monster ${foe.hp}`);
  const kind = trap("spikes", ["guardian", "ranger"]); kind.hazard.total = 0.5;
  Object.assign(kind.world.heroes[1], { x: 600, y: 400 }); fallDown(kind.world, kind.world.heroes[1]);
  runFor(kind.world, 4);
  check(kind.hazard.state === "idle", "didn't wait for a fallen friend");
});
test("hitting a barrel makes it pop, sets off the next one, and hurts the monsters there", () => {
  for (const cls of classOrder) for (const kind of ["keg", "boomshroom"]) {
    const { world, hazard, hero } = trap(kind, [cls]), next = addHazard(world, kind, 690, 400), foe = still(world, 700, 440, 500);
    Object.assign(hero, { x: 530, y: 400, face: 0 });
    hero.input.attacks++;
    runFor(world, 0.4);
    check(hazard.state === "warn", `${cls} couldn't set off a ${kind}`);
    hero.x = 200;
    runFor(world, 3);
    check(hazard.gone && next.gone && foe.hp <= 500 - hazardKinds[kind].foeDamage && hero.hp === hero.stats.health, `monster has ${foe.hp}`);
  }
  const { world, hazard } = trap("keg"), boar = put_(world, "boar", 820, 400); // a boar can do it for you
  Object.assign(world.heroes[0], { x: 520, y: 400, safe: 99 });
  runFor(world, 4);
  check(hazard.gone && !boar.gone, "the boar missed the barrel");
});
test("puffshrooms, clouds, webs and pools do their jobs, and slows never add up", () => {
  const puff = trap("puffshroom", ["ranger"]);
  Object.assign(puff.hero, { x: 640, y: 400 });
  const plant = put_(puff.world, "sporeling", 600, 440); plant.wait = 99;
  runFor(puff.world, 1); check(puff.hero.hp === puff.hero.stats.health, "no warning");
  runFor(puff.world, 3); check(puff.hero.hp < puff.hero.stats.health && plant.hp === plant.maxHp, "no puff");
  const web = trap("web", ["ranger"]), free = paceOf(web.hero);
  addHazard(web.world, "web", 610, 400);
  Object.assign(web.hero, { x: 600, y: 400 }); stepWorld(web.world); stepWorld(web.world);
  check(Math.abs(paceOf(web.hero) / free - (1 - hazardKinds.web.slow)) < 0.01, "slowed to " + paceOf(web.hero) / free);
  slowHero(web.hero, 0.9, 1); check(paceOf(web.hero) / free >= 1 - tune.hero.mostSlow - 0.001, "stuck");
  web.hero.x = 900; runFor(web.world, 1.2); check(paceOf(web.hero) === free, "still sticky");
  const pool = trap("pool", ["ranger"]); Object.assign(pool.hero, { x: 600, y: 400, hp: 10 });
  runFor(pool.world, 12);
  check(pool.hazard.gone && Math.abs(pool.hero.hp - 10 - pool.hero.stats.health * 0.3) < 2, "drank to " + pool.hero.hp);
});
test("a finished room is completely safe", () => {
  for (const id of biomes) for (let map = 0; map < stepsIn(dungeons[id]) - 1; map++) {
    const world = createWorld({ dungeon: id, seed: map + 1 });
    addHero(world, { ...somebody(), slot: 0 }); enterRoom(world, map, 1, "battle");
    const [hero] = world.heroes, archer = put_(world, id === "keep" ? "archer" : "thornArcher", 700, 300);
    addHazard(world, "cloud", 400, 400, { lasts: 30 }); addHazard(world, "web", 400, 400, { lasts: 30 });
    startFoeAttack(world, archer, monsters[archer.kind][monsters[archer.kind].moves[0]], 0);
    world.waves = []; world.queue = []; archer.gone = true;
    runFor(world, 1.2);
    check(world.phase === "clear" && !world.zones.length && !world.shots.length && world.hazards.every((h) => h.state === "off" && !h.lasts), dungeons[id].rooms[map].name + " is still dangerous");
    const before = hero.hp;
    runFor(world, 12, () => { for (const h of world.hazards) { hero.x = h.x; hero.y = h.y; } hero.input.attacks++; });
    check(hero.hp >= before && !world.news.some((n) => n.type === "ouch"), "hurt while picking a door");
  }
});
test("the Rootbound Titan learns new tricks, rests after each one, and always leaves a safe spot", () => {
  const world = createWorld({ dungeon: "wilds", seed: 3 });
  for (let i = 0; i < 5; i++) addHero(world, { ...somebody(), slot: i });
  enterRoom(world, 8, 8, "boss");
  runFor(world, 4);
  const titan = world.foes.find((f) => f.kind === "titan"), kinds = [new Set(), new Set(), new Set()];
  let rested = 0;
  for (const [i, part] of [1, 0.6, 0.3].entries()) {
    titan.hp = titan.maxHp * part;
    runFor(world, 30, () => {
      world.heroes.forEach((h, n) => { h.hp = 100; h.safe = 9; Object.assign(h, { x: titan.x + Math.cos(n * 1.26) * 230, y: limit(titan.y + Math.sin(n * 1.26) * 230, 30, 890) }); });
      if (titan.act === "dizzy") rested++;
      for (const z of world.zones) kinds[i].add(z.kind === "spore" ? "spores" : z.shape);
      if (!world.zones.length || world.tick % 10) return;
      for (const hero of world.heroes) { // can everybody get out in one second?
        const out = Array.from({ length: 24 }, (_, a) => [60, 110, 160, 210].map((far) => ({ x: hero.x + Math.cos(a * 0.262) * far, y: hero.y + Math.sin(a * 0.262) * far }))).flat()
          .some((s) => s.x > 20 && s.y > 20 && s.x < world.room.w - 20 && s.y < world.room.h - 20 && !world.zones.some((z) => insideZone(z, s, 20)) && !world.hazards.some((h) => h.about.damage && ["warn", "on"].includes(h.state) && inHazard(h, s)));
        check(out, `nowhere to go from ${Math.round(hero.x)},${Math.round(hero.y)}`);
      }
    });
  }
  check(kinds[0].has("cone") && kinds[0].has("line") && !kinds[0].has("spores") && kinds[1].has("spores") && kinds[2].has("spores"), kinds.map((k) => [...k].join("+")).join(" / "));
  check(rested > 200, "never rested");
});
test("beating a place opens the next one forever, and only when everybody has it open", async () => {
  const hero = savedHero();
  check(hero.tier === 0 && !placeOpen("wilds", [personOf(hero)]) && placeOpen("keep", [personOf(hero)]) && placeOpen("ambush", [personOf(hero)]), "wrong start");
  const got = takeReward(hero, { id: "win-1", pid: "savedhero", xp: 0, coins: 0, items: [], beat: 1 });
  check(got.opened && tidyHero(JSON.parse(JSON.stringify(hero))).tier === 1 && placeOpen("wilds", [personOf(hero)]), "didn't open");
  check(!takeReward(hero, { id: "win-2", pid: "savedhero", xp: 0, coins: 0, items: [], beat: 1 }).opened, "opened twice");
  check(tidyHero({ id: "oldhero1", cls: "ranger", xp: 1200 }).tier === 1 && tidyHero({ id: "oldhero1", cls: "ranger", xp: 1200, tier: 0 }).tier === 0, "old saves");
  const { net, host, guests, all } = await friends(2, {}, "keep");
  host.choose("wilds", 0); check(host.dungeon === "keep", "a locked place opened");
  host.setPerson({ ...host.seats[0].person, tier: 1 });
  host.choose("wilds", 0); check(host.dungeon === "keep", "opened, but the friend doesn't have it");
  guests[0].setPerson({ ...guests[0].person, tier: 1 }); ticking(net, all, 0.5);
  host.choose("wilds", 1); ticking(net, all, 0.5);
  check(host.dungeon === "wilds" && guests[0].dungeon === "wilds", "should be open for both");
  const late = createGuest({ code: "BCDFG", person: somebody("ranger", { pid: "newfriend" }) }); late.join(net.open("late")); await rest();
  ticking(net, [...all, late], 1);
  check(host.dungeon === "keep", "a new friend can't go there yet");
});
test("winning tells every phone to open the next place, once", async () => {
  const party = await friends(3, { repeat: 0.4, delay: 0.08 }, "keep"), { net, host, all } = party, heroes = all.map((s) => tidyHero({ id: (s.isHost ? s.seats[0].person : s.person).pid, cls: "guardian" }));
  let opened = 0;
  all.forEach((s, i) => s.listeners.push((item) => { if (item.type === "reward") { const got = takeReward(heroes[i], item.reward); if (got && got.opened) opened++; } }));
  host.start(); ticking(net, all, 0.5);
  enterRoom(host.world, 8, 8, "boss"); ticking(net, all, 5);
  hurtFoe(host.world, host.world.foes.find((f) => f.about.boss), 1e6, {});
  ticking(net, all, 9);
  check(host.phase === "camp" && opened === 3 && heroes.every((h) => h.tier === 1), `opened ${opened}: ${heroes.map((h) => h.tier)}`);
});
test("five phones see the same webs, mushrooms and attacks, also after joining again", async () => {
  const party = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.2 }, "keep"), { net, host, guests, all } = party;
  host.dungeon = "wilds"; host.seats.forEach((s) => { s.person.tier = 1; });
  host.start();
  const seen = guests.map(() => ({ states: new Set(), acts: new Set() }));
  ticking(net, all, 30, () => {
    if (host.phase !== "run") return;
    host.world.heroes.forEach((h) => { h.hp = h.stats.health; });
    robotsPlay(party);
    guests.forEach((g, i) => { const f = g.frames[g.frames.length - 1]; if (!f) return; f.hazards.forEach((h) => seen[i].states.add(h.kind + h.state)); f.foes.forEach((x) => seen[i].acts.add(x.act)); });
  });
  check(seen.every((s) => s.states.size >= 3 && s.acts.has("windup") && s.acts.has("recover")), JSON.stringify(seen.map((s) => [...s.states])));
  net.unplug("guest1");
  const back = createGuest({ code: "BCDFG", person: guests[0].person }); back.join(net.open("again")); await rest();
  ticking(net, [host, back, ...guests.slice(1)], 1.5, () => { host.world.heroes.forEach((h) => { h.safe = 9; }); });
  // Did the party walk into the next room this very moment? Then the news is still on its way to the friend's phone.
  if (host.world.phaseTime < 0.5) ticking(net, [host, back, ...guests.slice(1)], 0.5, () => { host.world.heroes.forEach((h) => { h.safe = 9; }); });
  const view = back.getView(), real = host.world.hazards.filter((h) => !h.lasts);
  check(view && view.dungeon.biome === "wilds" && real.every((h) => view.hazards.some((v) => v.id === h.id && v.kind === h.kind)), "came back to a different room");
  return `${Math.round(net.bytes / 31.5 / 1024)} KB a second from the host`;
});
test("robots can finish the Wilds, alone and with five", () => {
  const alone = robotRun(["guardian"], { dungeon: "wilds", level: 5 }), five = robotRun(["guardian", "ranger", "elementalist", "ranger", "guardian"], { dungeon: "wilds", level: 4, seed: 4 });
  check([alone, five].every((r) => ["won", "lost"].includes(r.world.phase)) && five.won, `alone ${alone.world.phase}, five ${five.world.phase} in room ${five.world.step + 1}`);
  return `alone: ${alone.world.phase} after ${Math.round(alone.seconds)}s, five: ${Math.round(five.seconds)}s, crowd ${five.crowd}`;
});

// ----- Objectives -----
function holdWorld(size = 1, { step = 3, seed = 3, dungeon = "keep", map = 2, difficulty = 0, objective = "survival", type = "battle" } = {}) {
  const world = createWorld({ dungeon, seed, difficulty });
  for (let i = 0; i < size; i++) addHero(world, { ...somebody(classOrder[i % 3], { pid: "holder" + i }), slot: i });
  enterRoom(world, map, step, type, objective);
  world.heroes.forEach((h) => { h.usedAttacks = 0; });
  return world;
}
const xpOf = (world, pid = "holder0") => world.grants.filter((g) => g.pid === pid).reduce((sum, g) => sum + (g.xp || 0), 0);
test("doors only get jobs that fit them", () => {
  const seen = {};
  for (let seed = 1; seed <= 80; seed++) for (const step of [0, 1, 4, 6]) for (const plan of nextRooms(doorWorld(2, { seed, step, map: 1 }))) {
    check(objectives[plan.objective].kinds.includes(plan.type) && step + 1 >= objectives[plan.objective].from, `${plan.type} wants ${plan.objective}`);
    seen[`${plan.type} ${plan.objective}`] = (seen[`${plan.type} ${plan.objective}`] || 0) + 1;
  }
  for (const pair of ["battle survival", "battle clear", "blessing ritual", "blessing clear", "sanctuary ritual", "elite clear", "treasure clear", "treasure crystal"]) check(seen[pair], "never saw " + pair);
  check(doorWorld(1, { step: 7, map: 1 }).choice.options[0].type === "boss" && nextRooms(doorWorld(1, { step: 7, map: 1 }))[0].objective === undefined, "the boss got a job");
  return JSON.stringify(seen);
});
test("a “Hold on!” room always has three waves of a normal team", () => {
  for (const dungeon of biomes) for (let step = 1; step < 8; step++) for (let size = 1; size <= 5; size++) for (let seed = 1; seed < 8; seed++) {
    const world = holdWorld(size, { dungeon, step, seed });
    check(world.waves.length === 3 && world.waves.every((w) => w.length) && !world.recipe.swarm && world.objective.waves === 3, `${dungeon} step ${step}: ${world.waves.length} waves of ${world.recipe.name}`);
  }
});
test("hiding for the whole time finishes the room, once, with all of its XP", () => {
  for (const size of [1, 2, 5]) {
    const world = holdWorld(size), pay = world.pay;
    let clears = 0, crowd = 0;
    runFor(world, tune.survival.seconds + 1, () => {
      world.heroes.forEach((h) => { h.safe = 9; });
      clears += world.news.filter((n) => n.type === "clear").length; world.news = [];
      crowd = Math.max(crowd, foesThatCount({ foes: world.foes.filter((f) => !f.helper && f.kind !== "blob") }));
    });
    check(world.phase === "clear" && clears === 1 && world.choice, `${size}: ${world.phase}, cleared ${clears} times`);
    check(!world.foes.length && !world.queue.length && !world.zones.length && world.hazards.every((h) => h.state === "off"), "something dangerous stayed");
    check(crowd <= tune.party.activeFoes[size - 1], `${size} heroes met ${crowd} at once`);
    const beat = holdWorld(size), worth = beat.waves.flat();
    check(beat.pay === pay, "not the same room");
    worth.forEach((kind) => { const foe = put_(beat, kind, 700, 400); hurtFoe(beat, foe, 1e6, { breaks: true }); });
    beat.foes.filter((f) => !f.gone).forEach((f) => { f.spawning = 0; hurtFoe(beat, f, 1e6, { breaks: true }); });
    check(Math.abs(xpOf(world) - xpOf(beat)) < 0.01 && xpOf(world) > 0, `${size}: hiding paid ${xpOf(world)}, beating them paid ${xpOf(beat)}`);
  }
});
test("beating waves early brings the next one, but the clock keeps going and extras pay nothing", () => {
  const world = holdWorld(2), waves = [];
  let paid = 0, extras = 0;
  const bop = () => {
    world.heroes.forEach((h) => { h.safe = 9; });
    world.news.filter((n) => n.type === "nextWave").forEach((n) => waves.push(n.v)); world.news = [];
    for (const foe of [...world.foes]) if (foe.spawning <= 0) { if (foe.helper) extras++; hurtFoe(world, foe, 1e6, { breaks: true }); }
  };
  runFor(world, 25, bop);
  check(waves.join() === "2,3" && world.phase === "fight" && extras > 3, `waves ${waves}, ${world.phase}, ${extras} extras`);
  paid = xpOf(world);
  runFor(world, tune.survival.seconds - 25.2, bop);
  check(world.phase === "fight" && xpOf(world) === paid, "extras paid, or it ended too soon");
  runFor(world, 0.5, bop);
  check(world.phase === "clear" && xpOf(world) === paid, `${world.phase} at the end`);
});
test("holding on is lost only when everybody is down, and one hero left can finish it", () => {
  const all = holdWorld(2);
  runFor(all, 2);
  all.heroes.forEach((h) => fallDown(all, h));
  runFor(all, 0.1);
  check(all.phase === "lost", "still " + all.phase);
  const tie = holdWorld(1);
  runFor(tie, 1);
  tie.objective.time = tie.objective.total; fallDown(tie, tie.heroes[0]);
  runFor(tie, 0.1);
  check(tie.phase === "lost" && !tie.choice, "won while everybody was down");
  const one = holdWorld(3);
  fallDown(one, one.heroes[1]); Object.assign(one.heroes[2], { away: true, awayFor: tune.away.grace + 1 });
  runFor(one, tune.survival.seconds + 0.5, () => { one.heroes[0].safe = 9; });
  check(one.phase === "clear" && one.choice, "stuck in " + one.phase);
});
test("broken objective messages are ignored", () => {
  const good = JSON.parse(JSON.stringify(packFrame(holdWorld(1)))), door = JSON.parse(JSON.stringify(packFrame(doorWorld(2))));
  check(readFrame(good).objective.kind === "survival" && readFrame(good).objective.waves === 3, "lost the objective");
  for (const o of [undefined, 0, [], [1, 5, 45, 1, 3], [9, 0, 0, 0, 0, [], 0], [1, -5, 45, 1, 3, [], 0], [1, 5, 45, 1.5, 3, [], 0], [1, 5, "x", 1, 3, [], 0], [2, 0, 0, 0, 2, [[1, 1, 2000, 0]], 0], [2, 0, 0, 0, 2, [5], 0], [2, 0, 0, 0, 2, Array(4).fill([1, 1, 0, 0]), 0], [3, 0, 0, 0, 2, [], 5], [3, 0, 0, 0, 2, [], [1, 1, 2000]]]) check(readFrame({ ...good, o }) === null, "took " + JSON.stringify(o));
  check(readFrame(door).choice.options.every((d) => objectives[d.objective]), "a door lost its job");
  door.k[4][0][6] = 77;
  check(readFrame(door) === null, "took a door with a strange job");
});
test("five phones see the same clock and waves, also after joining again", async () => {
  const party = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep"), { net, host, guests, all } = party;
  host.start();
  ticking(net, all, 1);
  enterRoom(host.world, 2, 3, "battle", "survival");
  const safe = () => host.world.heroes.forEach((h) => { h.safe = 9; }), same = (list) => {
    const real = host.world.objective, left = real.total - real.time;
    for (const g of list) { const { objective } = g.getView(); check(objective.kind === "survival" && objective.wave === real.wave && Math.abs(objective.left - left) < 0.7, `${objective.wave} ${objective.left}, not ${real.wave} ${left}`); }
  };
  ticking(net, all, 20, safe);
  same(guests);
  net.unplug("guest1");
  const back = createGuest({ code: "BCDFG", person: guests[0].person }); back.join(net.open("again")); await rest();
  const now = [back, ...guests.slice(1)];
  ticking(net, [host, ...now], 2, safe);
  same(now);
  ticking(net, [host, ...now], 25, safe);
  check(host.world.phase === "clear" && now.every((g) => g.getView().phase === "clear" && g.getView().choice.id === host.world.choice.id), "phones didn't finish together");
});
test("robots can hold on in both places, alone and with friends", () => {
  const words = [];
  for (const dungeon of biomes) for (const size of [1, 2, 5]) {
    let won = 0, seconds = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const world = holdWorld(size, { dungeon, seed, step: 1 + seed });
      world.heroes.forEach((h) => { h.person.level = 4; freshenStats(world, h); h.hp = h.stats.health; });
      while (world.phase === "fight" && world.time < 90) { world.heroes.forEach((h) => { h.input = robotInput(world, h, "smart"); }); stepWorld(world); }
      check(world.phase !== "fight", "never finished");
      if (world.phase === "clear") won++;
      seconds += world.time / 6;
    }
    check(won >= 4, `${dungeon} with ${size}: held on ${won} of 6`);
    words.push(`${size}: ${won}/6 ${Math.round(seconds)}s`);
  }
  return words.join(", ");
});
const lightWorld = (size = 1, more = {}) => holdWorld(size, { objective: "ritual", type: "blessing", ...more });
const calm = (world) => { world.foes = []; world.waves = []; world.queue = []; world.spawnWait = 99; world.heroes.forEach((h) => { h.safe = 9; }); };
test("stones fill at the planned speeds, stay lit, and empty slowly", () => {
  const words = [];
  for (const [size, there] of [[1, 1], [2, 1], [5, 1], [5, 3], [5, 5]]) {
    const world = lightWorld(size), [stone] = world.objective.stones;
    let n = 0;
    while (stone.progress < 1 && n < 1200) { calm(world); world.heroes.forEach((h, i) => standAt(h, i < there ? stone : { x: 100, y: 100 })); stepWorld(world); n++; }
    const want = tune.ritual.seconds / Math.sqrt(there / size);
    check(Math.abs(n / 30 - want) < 0.1, `${there} of ${size} took ${n / 30}, not ${want}`);
    words.push(`${there} of ${size}: ${(n / 30).toFixed(1)}s`);
  }
  const world = lightWorld(1), [a, b] = world.objective.stones, [hero] = world.heroes;
  runFor(world, tune.ritual.seconds + 0.1, () => { calm(world); standAt(hero, a); });
  runFor(world, 2, () => { calm(world); standAt(hero, b); });
  const half = b.progress;
  runFor(world, 2, () => { calm(world); standAt(hero, { x: 100, y: 100 }); });
  check(a.progress === 1 && b.progress < half && b.progress > half - 0.1, `lit ${a.progress}, half ${half} to ${b.progress}`);
  return words.join(", ");
});
test("one hero can light every stone alone, and it finishes once with all the XP", () => {
  for (const type of ["blessing", "sanctuary"]) {
    const world = lightWorld(1, { type }), [hero] = world.heroes, { stones } = world.objective;
    check(stones.length === (type === "sanctuary" ? 2 : 3), type + " has " + stones.length);
    let clears = 0;
    runFor(world, 30, () => {
      hero.safe = 9; const next = stones.find((s) => s.progress < 1); if (next) standAt(hero, next);
      clears += world.news.filter((n) => n.type === "clear").length; world.news = [];
      if (world.phase !== "fight") standAt(hero, { x: 100, y: 100 });
    });
    check(world.phase === "clear" && clears === 1 && !world.foes.length && world.hazards.every((h) => h.state === "off"), `${type}: ${world.phase}, ${clears}`);
    check(world.choice && world.choice.kind === (type === "blessing" ? "boon" : "room"), "the door's promise got lost");
    const beat = lightWorld(1, { type });
    beat.waves.flat().forEach((kind) => hurtFoe(beat, put_(beat, kind, 700, 400), 1e6, { breaks: true }));
    beat.foes.filter((f) => !f.gone).forEach((f) => { f.spawning = 0; hurtFoe(beat, f, 1e6, { breaks: true }); });
    check(Math.abs(xpOf(world) - xpOf(beat)) < 0.01 && xpOf(world) > 0, `lighting paid ${xpOf(world)}, beating them paid ${xpOf(beat)}`);
  }
});
test("fallen heroes and lost phones can't light stones, and can't get the others stuck", () => {
  const world = lightWorld(3), [up, down, gone] = world.heroes, { stones } = world.objective;
  fallDown(world, down); Object.assign(gone, { away: true, awayFor: 1 });
  runFor(world, 1, () => { calm(world); standAt(up, { x: 100, y: 100 }); standAt(down, stones[0]); standAt(gone, stones[1]); });
  check(stones.every((s) => !s.progress), "somebody who isn't there lit a stone");
  runFor(world, 20, () => { up.safe = 9; const next = stones.find((s) => s.progress < 1); if (next) standAt(up, next); });
  check(world.phase === "clear", "stuck in " + world.phase);
});
test("after the stones are lit, there is time to look before a power gets picked", () => {
  const world = lightWorld(1), [hero] = world.heroes, { stones } = world.objective;
  while (world.phase === "fight" && world.time < 60) { calm(world); const next = stones.find((s) => s.progress < 1); if (next) standAt(hero, next); stepWorld(world); }
  runFor(world, tune.ritual.look - 0.2);
  check(world.choice.kind === "boon" && world.choice.options.every((o) => !o.progress), "a power started filling too soon");
});
test("five phones see the same stones, over shaky internet", async () => {
  const { net, host, guests, all } = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep");
  host.start();
  ticking(net, all, 1);
  enterRoom(host.world, 2, 3, "blessing", "ritual");
  const { stones } = host.world.objective;
  ticking(net, all, 8, () => { calm(host.world); standAt(host.world.heroes[0], stones[0]); host.world.heroes.slice(1, 4).forEach((h) => standAt(h, stones[1])); });
  ticking(net, all, 0.5, () => { calm(host.world); host.world.heroes.forEach((h) => standAt(h, { x: 100, y: 100 })); });
  check(stones[1].progress === 1 && stones[0].progress > 0.3 && stones[0].progress < 1, "strange stones " + stones.map((s) => s.progress));
  for (const g of guests) g.getView().objective.stones.forEach((s, i) => check(Math.abs(s.progress - stones[i].progress) < 0.03 && Math.abs(s.x - stones[i].x) < 1, `saw ${s.progress}, not ${stones[i].progress}`));
});
test("robots can light the stones in both places, alone and with friends", () => {
  const words = [];
  for (const dungeon of biomes) for (const size of [1, 2, 5]) {
    let won = 0, seconds = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const world = lightWorld(size, { dungeon, seed, step: seed, map: seed });
      world.heroes.forEach((h) => { h.person.level = 4; freshenStats(world, h); h.hp = h.stats.health; });
      while (world.phase === "fight" && world.time < 150) { world.heroes.forEach((h) => { h.input = robotInput(world, h, "smart"); }); stepWorld(world); }
      check(world.phase !== "fight", `${dungeon} with ${size}: never finished ${world.room.name}`);
      if (world.phase === "clear") won++;
      seconds += world.time / 6;
    }
    check(won >= 4, `${dungeon} with ${size}: lit them ${won} of 6`);
    words.push(`${size}: ${won}/6 ${Math.round(seconds)}s`);
  }
  return words.join(", ");
});
const crystalWorld = (size = 1, more = {}) => holdWorld(size, { objective: "crystal", type: "treasure", ...more });
const itemsIn = (world) => world.grants.filter((g) => g.item).length + world.drops.filter((d) => d.kind === "item").length;
test("the crystal stands in a free spot in every room, away from the chest", () => {
  for (const dungeon of biomes) dungeons[dungeon].rooms.forEach((room, map) => {
    if (!room.doors || room.safe) return;
    const world = crystalWorld(3, { dungeon, map }), { crystal } = world.objective;
    check(crystal && openSquares(world.room).free[squareOf(world.room, crystal.x, crystal.y)] && farApart(crystal, world.chest) > 125 && crystal.x > 300, room.name + " has a bad spot for it");
    check(world.waves.length === 3 && crystalWorld(1, { dungeon, map }).waves.length === 2, "wrong number of waves");
  });
});
test("every kind of monster that wants the crystal walks up and hurts it", () => {
  const slow = [];
  for (const kind of monsterOrder) {
    const about = monsters[kind];
    if (["still", "pacer", "shaman", "enchanter"].includes(about.brain) || about.boss || about.elite) continue;
    const world = crystalWorld(1), { crystal } = world.objective, [hero] = world.heroes;
    world.waves = [["goblin"]]; world.spawnWait = 999; world.hazards = [];
    const foe = put_(world, kind, crystal.x + 230, crystal.y);
    foe.wantsCrystal = true;
    crystal.hp = crystal.maxHp = 9999;
    let hits = 0, red = false;
    runFor(world, 14, () => { standAt(hero, { x: 60, y: 60 }); hero.hp = 100; red = red || world.zones.some((z) => z.damage && z.time < 0.2); hits += world.news.filter((n) => n.type === "crystalHit").length; world.news = []; });
    check(hits > 0 && red, `a ${kind} never hurt it`);
    slow.push(`${kind} ${hits}`);
  }
  return slow.join(", ");
});
test("hit a monster and it leaves the crystal to chase you, for a while", () => {
  const world = crystalWorld(1), [hero] = world.heroes, { crystal } = world.objective, foe = put_(world, "goblin", crystal.x + 150, crystal.y);
  world.waves = [["goblin"]]; world.spawnWait = 999; world.hazards = [];
  foe.wantsCrystal = true; foe.hp = foe.maxHp = 9999; crystal.hp = crystal.maxHp = 9999;
  standAt(hero, { x: crystal.x + 420, y: crystal.y });
  runFor(world, 0.2);
  check(foe.target === "crystal", "it went for " + foe.target);
  check(readFrame(packFrame(world)).foes.find((f) => f.id === foe.id).mood & 16, "phones can't see who wants the crystal");
  hurtFoe(world, foe, 1, { hero });
  runFor(world, 0.2);
  check(foe.target === 0, "it didn't chase the hero");
  runFor(world, tune.crystal.lure + 2, () => { hero.safe = 9; });
  check(foe.target === "crystal", "it never went back");
});
test("saving the crystal pays bonus coins, and a broken one still gives the treasure and all the XP", () => {
  const play = (broken) => {
    const world = crystalWorld(2), coins = () => world.grants.filter((g) => g.pid === "holder0").reduce((n, g) => n + (g.coins || 0), 0);
    let clears = 0, breaks = 0, after = 0;
    runFor(world, 40, (i) => {
      world.heroes.forEach((h) => { h.safe = 9; });
      if (broken && i === 45) { hurtCrystal(world, 1e6); hurtCrystal(world, 1e6); }
      clears += world.news.filter((n) => n.type === "clear").length; breaks += world.news.filter((n) => n.type === "crystalBroke").length; world.news = [];
      if (world.phase !== "fight") return;
      if (!broken) world.objective.crystal.hp = world.objective.crystal.maxHp;
      if (i > 60) for (const foe of [...world.foes]) if (foe.spawning <= 0) { hurtFoe(world, foe, 1e6, { breaks: true }); after++; }
    });
    check(world.phase === "clear" && clears === 1 && breaks === (broken ? 1 : 0), `${world.phase}, cleared ${clears}, broke ${breaks}`);
    check(world.chest && !world.chest.open, "no treasure");
    const before = itemsIn(world);
    standAt(world.heroes[0], world.chest);
    runFor(world, 0.2);
    check(itemsIn(world) === before + 2 && world.choice, "the chest gave " + (itemsIn(world) - before));
    return { xp: xpOf(world), coins: coins(), after };
  };
  const saved_ = play(false), broke = play(true);
  check(Math.abs(saved_.xp - broke.xp) < 0.01, `XP ${saved_.xp} and ${broke.xp}`);
  check(Math.abs(saved_.coins - broke.coins - tune.crystal.coins) < 0.01, `coins ${saved_.coins} and ${broke.coins}`);
  check(broke.after < saved_.after, "breaking it didn't make the fight shorter");
});
test("nobody is stuck with a broken crystal, and only a fallen party loses", () => {
  const world = crystalWorld(2);
  runFor(world, 2);
  hurtCrystal(world, 1e6);
  runFor(world, 3);
  check(world.phase === "fight" && world.foes.every((f) => f.target !== "crystal"), "somebody still wants a broken crystal");
  world.heroes.forEach((h) => fallDown(world, h));
  runFor(world, 0.1);
  check(world.phase === "lost", world.phase);
});
test("a hero in the way catches an arrow that was meant for the crystal", () => {
  const shoot_ = (inTheWay) => { const world = crystalWorld(1), { crystal } = world.objective; world.waves = [["goblin"]]; world.spawnWait = 999; standAt(world.heroes[0], inTheWay ? { x: crystal.x - 60, y: crystal.y } : { x: 60, y: 60 }); world.shots.push({ id: 1, kind: "bone", foe: true, x: crystal.x - 130, y: crystal.y, angle: 0, speed: 400, left: 1, damage: 10, wide: 8 }); runFor(world, 0.6); return [crystal.maxHp - crystal.hp, world.stats.hits]; };
  check(shoot_(false).join() === "10,0" && shoot_(true).join() === "0,1", shoot_(false) + " / " + shoot_(true));
});
test("five phones see the same crystal, over shaky internet", async () => {
  const { net, host, guests, all } = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep");
  host.start();
  ticking(net, all, 1);
  enterRoom(host.world, 2, 3, "treasure", "crystal");
  const { crystal } = host.world.objective, safe = () => host.world.heroes.forEach((h) => { h.safe = 9; });
  ticking(net, all, 2, safe);
  crystal.hp = crystal.maxHp * 0.6; host.world.foes = []; host.world.spawnWait = 99;
  ticking(net, all, 0.6, safe);
  check(guests.every((g) => Math.abs(g.getView().objective.crystal.hp - 0.6) < 0.01 && g.getView().objective.crystal.x === crystal.x), "different crystals");
  hurtCrystal(host.world, 1e6);
  ticking(net, all, 0.6, safe);
  check(guests.every((g) => g.getView().objective.crystal.hp === 0), "somebody still sees it");
});
test("robots can guard the crystal in both places, alone and with friends", () => {
  const words = [];
  for (const dungeon of biomes) for (const size of [1, 2, 5]) {
    let won = 0, saved_ = 0, seconds = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const world = crystalWorld(size, { dungeon, seed, step: seed, map: seed });
      world.heroes.forEach((h) => { h.person.level = 4; freshenStats(world, h); h.hp = h.stats.health; });
      while (world.phase === "fight" && world.time < 150) { world.heroes.forEach((h) => { h.input = robotInput(world, h, "smart"); }); stepWorld(world); }
      check(world.phase !== "fight", `${dungeon} with ${size}: never finished ${world.room.name}`);
      if (world.phase === "clear") won++;
      if (world.objective.crystal.hp > 0) saved_++;
      seconds += world.time / 6;
    }
    check(won >= 4, `${dungeon} with ${size}: finished ${won} of 6`);
    words.push(`${size}: saved ${saved_}/6 ${Math.round(seconds)}s`);
  }
  return words.join(", ");
});

// ----- Safe rooms: the shop, the shrine and the mystery chest -----
const safeMap = (id) => dungeons[id].rooms.findIndex((r) => r.safe);
function eventWorld(type, size = 1, { dungeon = "keep", seed = 3, step = 3, difficulty = 0 } = {}) {
  const world = createWorld({ dungeon, seed, difficulty });
  for (let i = 0; i < size; i++) addHero(world, { ...somebody(classOrder[i % 3], { pid: "visitor" + i }), slot: i });
  enterRoom(world, safeMap(dungeon), step, type);
  world.heroes.forEach((h) => { h.usedAttacks = 0; });
  return world;
}
// Everybody walks to this thing, and the circle fills.
function pickIt(world, which) {
  const { id } = world.choice, option = world.choice.options.find((o) => o.pick === which || o.boon === which || o.type === which);
  runFor(world, 15, () => { if (world.choice && world.choice.id === id) world.heroes.forEach((h) => standAt(h, option)); });
}
test("safe rooms show up about once or twice in an adventure, never twice in a row, and never the same one twice", () => {
  let offers = 0, none = 0;
  const runs = 400, seen = {};
  for (let seed = 1; seed <= runs; seed++) {
    const world = createWorld({ dungeon: seed % 2 ? "keep" : "wilds", seed });
    addHero(world, { ...somebody(), slot: 0 });
    enterRoom(world, 0);
    let mine = 0;
    while (world.step < 7) {
      openDoors(world);
      const doors = world.choice.options, event = doors.find((d) => roomKinds[d.type].event);
      check(doors.length === 3 && doors.filter((d) => roomKinds[d.type].event).length <= 1, "too many safe rooms at once");
      if (event) { mine++; seen[event.type] = (seen[event.type] || 0) + 1; check(!world.event && world.step + 1 >= tune.events.from && event.objective === "safe" && !world.eventsSeen.includes(event.type), "a safe room where it shouldn't be"); }
      const pick = event && seed % 3 ? event : doors.find((d) => d !== event);
      enterRoom(world, pick.room, world.step + 1, pick.type, pick.objective);
      check(!!world.event === !!roomKinds[world.type].event && (world.phase === "clear") === !!world.event, "wrong phase");
    }
    check(world.eventsSeen.length <= tune.events.most && new Set(world.eventsSeen).size === world.eventsSeen.length, "went to " + world.eventsSeen);
    openDoors(world);
    check(world.choice.options.length === 1 && world.choice.options[0].type === "boss" && world.choice.options[0].room === 8, "no boss at the end");
    offers += mine; if (!mine) none++;
  }
  check(offers / runs > 0.8 && offers / runs < 1.8 && eventOrder.every((k) => seen[k] > 30), `${offers / runs} each: ${JSON.stringify(seen)}`);
  return `${(offers / runs).toFixed(2)} offers in each adventure, none in ${Math.round((none / runs) * 100)}%`;
});
test("a safe room is safe: no monsters, no hazards, and nobody gets healed for free", () => {
  for (const dungeon of biomes) for (const type of eventOrder) {
    const world = eventWorld(type, 2, { dungeon });
    world.boons.push("wildMagic");
    world.heroes[0].hp = 20;
    runFor(world, 20);
    check(!world.foes.length && !world.zones.length && !world.hazards.length && !world.waves.length && world.phase === "clear", type + " isn't safe");
    check(world.heroes[0].hp === 20 && world.choice, type + " healed somebody or lost its doors");
    fallDown(world, world.heroes[0]);
    standAt(world.heroes[1], world.heroes[0]); world.heroes[1].input.help = true;
    runFor(world, 3.2);
    check(world.heroes[0].state === "up", "couldn't help a friend up in " + type);
  }
});
test("everybody has to stand at a door to leave a safe room, but lost phones don't count", () => {
  for (const type of ["merchant", "shrine"]) {
    const world = eventWorld(type, 3), [a, b, c] = world.heroes;
    if (type === "shrine") pickIt(world, "noThanks");
    const { options } = world.choice, away = { x: 550, y: 600 };
    awake(world);
    [a, b, c].forEach((h) => standAt(h, away));
    options.forEach((o) => { o.progress = 0; });
    standAt(a, options[0]); standAt(b, options[0]);
    runFor(world, 20);
    check(world.step === 3 && options[0].progress === 0 && world.choice.need === 3, type + " left without somebody");
    standAt(c, options[2]); // a different door is fine: then it's a race
    const took = secondsToWin(world);
    check(Math.abs(took - (tune.events.leave * 3) / 2) < 0.1 && world.choice.winner === 0, `${type}: took ${took}`);
    runFor(world, tune.events.notice + 0.2);
    check(world.step === 4 && !world.event, "didn't leave");
  }
  const world = eventWorld("merchant", 2);
  awake(world); standAt(world.heroes[0], world.choice.options[1]); Object.assign(world.heroes[1], { away: true, awayFor: 3 });
  check(Math.abs(secondsToWin(world) - tune.events.leave) < 0.1, "waited for a lost phone");
  const crawl = eventWorld("merchant", 2);
  awake(crawl); fallDown(crawl, crawl.heroes[1]); standAt(crawl.heroes[0], crawl.choice.options[1]); standAt(crawl.heroes[1], { x: 900, y: 600 });
  runFor(crawl, 6);
  check(crawl.choice.winner < 0, "left a fallen friend behind");
  standAt(crawl.heroes[1], crawl.choice.options[1]);
  check(secondsToWin(crawl) < tune.events.leave + 0.1, "a fallen friend at the door should count");
  const gone = eventWorld("merchant");
  Object.assign(gone.heroes[0], { away: true, awayFor: tune.away.grace + 1 });
  runFor(gone, 0.2);
  check(gone.phase === "lost", "nobody is left, but it goes on");
});
test("the shop has good things for each class, with fair prices and room to stand", () => {
  let cheapest = 1e9, dearest = 0;
  for (const dungeon of biomes) for (let seed = 1; seed < 60; seed++) {
    const world = eventWorld("merchant", 5, { dungeon, seed, difficulty: seed % 3 });
    for (const hero of world.heroes) {
      const stock = world.event.stocks[hero.person.pid], gear = stock.filter((o) => o.item);
      check(stock.length >= 3 && stock.length <= 5 && gear.length === tune.shop.items && stock.filter((o) => o.juice).length === 1, "odd shop");
      check(gear.every((o) => goodItem(o.item, hero.person.cls) && o.price > sellPrice(o.item)) && new Set(gear.map((o) => items[o.item.b].slot)).size === gear.length, "something this hero can't use");
      for (const { price } of gear) { cheapest = Math.min(cheapest, price); dearest = Math.max(dearest, price); }
    }
    const { room } = world, spots = wareSpots(room, 5);
    for (const spot of spots) check(spot.x > 60 && spot.x < room.w - 60 && spot.y < room.h - 60 && choiceSpots(room, "room", 3).every((d) => farApart(d, spot) > tune.choice.reach + tune.shop.reach), "the shop is in the way of a door");
    check(135 > tune.shop.reach * 2, "two things to buy are too close together");
  }
  return `gear costs ${cheapest} to ${dearest} coins`;
});
test("the shop sells each thing once, and only to somebody who can pay", () => {
  const world = eventWorld("merchant", 2), [hero, friend] = world.heroes, pid = hero.person.pid, stock = world.event.stocks[pid], ask = (offer, coins, event = 3) => sellTo(world, pid, { event, offer, coins }), last = stock.length - 1;
  check(ask(0, stock[0].price - 1).no === "coins" && !stock[0].sold, "sold it too cheap");
  check(ask(0, 5000, 2).no === "closed" && ask(9, 5000).no === "closed" && sellTo(world, "stranger1", { event: 3, offer: 0, coins: 5000 }).no === "closed", "sold something strange");
  check(ask(last, 5000).no === "full" && !stock[last].sold, "sold juice to a healthy hero");
  hero.hp = 10;
  check(ask(last, 5000).offer && hero.hp === hero.stats.health, "juice didn't work");
  check(ask(0, stock[0].price).offer && ask(0, 5000).again, "sold it twice");
  check(!world.event.stocks[friend.person.pid].some((o) => o.sold), "used up a friend's things");
  enterRoom(world, 2, 4, "battle");
  check(ask(1, 5000, 3).no === "closed" && ask(1, 5000, 4).no === "closed", "sold something after leaving");
});
test("paying and getting it happen together or not at all, once", () => {
  const thing = { b: "trailBoots", r: 1, l: 1 }, buy = (price, id = "shop-1") => ({ id, pid: "savedhero", xp: 0, coins: 0, beat: 0, price, items: [{ ...thing }] });
  const hero = savedHero({ coins: 100 });
  takeReward(hero, buy(60)); check(!takeReward(hero, buy(60)), "took it twice");
  check(hero.coins === 40 && hero.bag.length === 1, `${hero.coins} coins, ${hero.bag.length} items`);
  const no = takeReward(hero, buy(60, "shop-2"));
  check(no.refused && hero.coins === 40 && hero.bag.length === 1 && !takeReward(hero, buy(1, "shop-2")), "half a deal");
  const full = savedHero({ coins: 100, bag: Array.from({ length: bagSize }, (_, i) => ({ u: i + 1, b: "ironrootArmor", r: 4, l: 9 })) });
  takeReward(full, buy(50));
  check(full.bag.length === bagSize && full.bag.some((i) => i.b === "trailBoots"), "a full bag sold what you just bought");
  const good = { id: "abc-1", pid: "savedhero", xp: 0, coins: 0, items: [], price: 5 };
  check(readReward(good).price === 5 && readReward({ ...good, price: undefined }).price === 0 && [-5, 1.5, "5", null].every((price) => !readReward({ ...good, price })), "took a strange price");
});
// Phones with real saves, so we can count every coin
async function shoppers(count, options = {}) {
  const party = await friends(count, options, "keep"), wallets = {};
  for (const s of party.all) {
    const person = s.isHost ? s.seats[0].person : s.person, hero = (wallets[person.pid] = tidyHero({ id: person.pid, cls: person.cls, coins: 3000 }));
    s.hero = hero; s.said = [];
    s.listeners.push((item) => { if (item.type === "reward") takeReward(hero, item.reward); if (item.type === "sorry") s.said.push(item.why); });
  }
  party.host.start();
  ticking(party.net, party.all, 1);
  enterRoom(party.host.world, safeMap("keep"), 3, "merchant");
  ticking(party.net, party.all, 0.6);
  return { ...party, wallets };
}
const mineIn = (s) => s.getView().event.stocks[s.mySlot];
test("five friends shop at the same time over shaky internet: every coin and item is right", async () => {
  const { net, host, all } = await shoppers(5, { delay: 0.08, shake: 0.06, repeat: 0.4 });
  const before = JSON.stringify(host.world.event.stocks);
  check(all.every((s) => mineIn(s).length === 4 && mineIn(s).filter((o) => o.item).every((o) => goodItem(o.item, s.hero.cls))), "somebody can't see their things");
  const cost = new Map();
  for (const n of [0, 2]) {
    all.forEach((s) => { cost.set(s, (cost.get(s) || 0) + mineIn(s)[n].price); s.buy(3, n, s.hero.coins); s.buy(3, n, s.hero.coins); }); // a double tap
    ticking(net, all, 1.5);
  }
  for (const s of all) check(s.hero.coins === 3000 - cost.get(s) && s.hero.bag.length === 2 && mineIn(s).filter((o) => o.sold).length === 2 && !s.said.length, `${s.hero.coins} coins, ${s.hero.bag.length} items, said ${s.said}`);
  all.forEach((s) => s.buy(3, 1, 2)); // not enough coins
  ticking(net, all, 1.5);
  check(all.every((s) => s.said.join() === "coins" && s.hero.bag.length === 2), "sold it for 2 coins");
  check(!host.pending.length, "still waiting: " + JSON.stringify(host.pending));
  check(JSON.stringify(host.world.event.stocks).replace(/"sold":true/g, '"sold":false') === before, "the things changed");
});
test("a phone that drops out while buying gets it once, or not at all, and sees the same things again", async () => {
  for (const wait of [0, 0.03, 0.07, 0.12, 0.17, 0.3]) {
    const { net, host, guests: [guest] } = await shoppers(2), { price } = mineIn(guest)[0], seen = JSON.stringify(mineIn(guest).map((o) => o.item || 0)), { hero } = guest;
    guest.buy(3, 0, hero.coins);
    ticking(net, [host, guest], 0.02);
    ticking(net, [host, guest], wait);
    net.unplug("guest1");
    ticking(net, [host], 1);
    const back = createGuest({ code: "BCDFG", person: guest.person });
    back.listeners.push((item) => { if (item.type === "reward") takeReward(hero, item.reward); });
    back.join(net.open("guest1b")); await rest();
    ticking(net, [host, back], 4);
    const sold = host.world.event.stocks.guesthero1[0].sold;
    check(hero.bag.length === (sold ? 1 : 0) && hero.coins === 3000 - (sold ? price : 0) && !host.pending.length, `after ${wait}: sold ${sold}, ${hero.bag.length} items, ${hero.coins} coins`);
    check(JSON.stringify(mineIn(back).map((o) => o.item || 0)) === seen, "different things after coming back");
    if (!sold) { back.buy(3, 0, hero.coins); ticking(net, [host, back], 1); check(hero.bag.length === 1, "couldn't buy after coming back"); }
  }
});
test("leaving in the middle of buying still ends one way, and losing later keeps what you bought", async () => {
  for (const wait of [0, 0.05, 0.1]) {
    const { net, host, guests: [guest], all } = await shoppers(2), { hero } = guest, { price } = mineIn(guest)[0];
    guest.buy(3, 0, hero.coins);
    ticking(net, all, 0.02 + wait);
    enterRoom(host.world, 2, 4, "battle");
    ticking(net, all, 2, () => host.world.heroes.forEach((h) => { h.safe = 9; }));
    check((hero.coins === 3000 && !hero.bag.length) || (hero.coins === 3000 - price && hero.bag.length === 1), `${hero.coins} coins and ${hero.bag.length} items`);
    check(!guest.buying && !host.pending.length, "still waiting");
    const kept = hero.bag.length;
    host.world.heroes.forEach((h) => { h.safe = 0; fallDown(host.world, h); });
    ticking(net, all, 6);
    check(host.phase === "camp" && hero.bag.length >= kept, "lost something");
  }
});
test("strange shop and event messages change nothing", async () => {
  const { net, host, guests: [guest], all } = await shoppers(2), { hero } = guest;
  for (const bad of [{}, { run: 1 }, { run: 99, event: 3, offer: 0, coins: 5000 }, { run: 1, event: 3, offer: -1, coins: 5000 }, { run: 1, event: 3, offer: 0, coins: "9999" }, { run: 1, event: 3, offer: 0, coins: Infinity }, { run: 1, event: "3", offer: 0, coins: 5000 }]) guest.transport.send("lobby", { say: "buy", ...bad }, guest.hostId);
  ticking(net, all, 1);
  check(hero.coins === 3000 && !hero.bag.length && !host.world.event.stocks.guesthero1.some((o) => o.sold), "bought something strange");
  const good = JSON.parse(JSON.stringify(packFrame(host.world))), [id, state, part, picked, mimic, x, y, shop] = good.v;
  check(readFrame(good).event.stocks[1].length === 4 && readFrame(good).type === "merchant", "lost the shop");
  for (const v of [undefined, 5, [], [id, 99, part, picked, mimic, x, y, shop], [id, state, 500, picked, mimic, x, y, shop], [id, state, part, 77, mimic, x, y, shop], [id, state, part, picked, mimic, "x", y, shop], [id, state, part, picked, mimic, x, y, 3], [id, state, part, picked, mimic, x, y, [[0, [[9999, 0, 1, 5, 0]]]]], [id, state, part, picked, mimic, x, y, [[0, [[0, 0, 1, -5, 0]]]]], [id, state, part, picked, mimic, x, y, [[9, []]]]]) check(readFrame({ ...good, v }) === null, "took " + JSON.stringify(v));
});
test("the shrine offers something safe, something risky and no thanks, and the party gets one of them once", () => {
  const offered = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const world = eventWorld("shrine", 1 + (seed % 5), { seed, step: 2 + (seed % 6), dungeon: biomes[seed % 2] }), [safe, risky, no] = world.choice.options;
    check(boons[safe.boon].shrine === "safe" && boons[risky.boon].shrine === "bargain" && boons[risky.boon].cost && no.pick === "noThanks", "strange offer");
    if (risky.boon === "championPact") check(world.step <= stepsIn(world.dungeon) - 4, "a dare with no time left");
    offered.add(risky.boon); offered.add(safe.boon);
  }
  check(offered.size === 6, "never saw them all: " + [...offered]);
  for (const which of ["mighty", "noThanks"]) {
    let world, seed = 1;
    do world = eventWorld("shrine", 3, { seed: seed++ }); while (which !== "noThanks" && !world.choice.options.some((o) => o.boon === which));
    pickIt(world, which);
    check(world.boons.join() === (which === "mighty" ? "mighty" : "") && world.choice && world.choice.kind === "room" && world.step === 3, `${which}: ${world.boons}`);
  }
  for (let seed = 1; seed < 40; seed++) check(!doorWorld(2, { step: 1, map: 1, type: "blessing", seed }).choice.options.some((o) => boons[o.boon].shrine), "a Blessing room gave away a bargain");
  check(!boonsLeft(doorWorld(1, { boons: ["hunters"] }), 3, "bargain").includes("treasurePact") && !boonsLeft(doorWorld(1, { boons: ["treasurePact"] })).includes("hunters"), "the same power twice");
});
test("every blessing and bargain does what its sign says, the good and the bad", () => {
  const start = (id) => { const world = testWorld(["guardian", "ranger"]); Object.assign(world.heroes[0].person, { level: 2, spec: "juggernaut" }); freshenStats(world, world.heroes[0]); if (id) grantBoon(world, id, 0, 0); return world; }, stats = (id) => start(id).heroes[0].stats, plain = stats("");
  check(stats("sturdy").health > plain.health * 1.1 && stats("mighty").damage > plain.damage * 1.05, "blessings");
  check(stats("fleetPact").speed > plain.speed * 1.1 && stats("fleetPact").hurry < plain.hurry * 0.9, "Fleet Pact");
  const walk = (id) => { const world = start(id), foe = put_(world, "goblin", 1100, 400); runFor(world, 2); return 1100 - foe.x; };
  const faster = walk("fleetPact") / walk("");
  check(faster > 1.08 && faster < 1.16, "monsters walk " + faster);
  const zap = (id) => { const world = start(id), [hero] = world.heroes, foe = put_(world, "dummy", hero.x + 60, hero.y); foe.hp = 1e6; hero.input.specials = 1; runFor(world, 1); return 1e6 - foe.hp; };
  check(Math.abs(zap("wildMagic") / zap("") - 1.4) < 0.01, "Wild Magic");
  const wild = (type, objective, map) => { const world = createWorld({ dungeon: "wilds", seed: 3 }); addHero(world, { ...somebody(), slot: 0 }); world.boons.push("wildMagic"); enterRoom(world, map, 3, type, objective); return world.hazards.filter((h) => h.kind === "rubble").length; };
  check(wild("battle", "clear", 2) === 1 && wild("blessing", "ritual", 2) === 0 && wild("boss", "clear", 8) === 0, "falling stones");
  let extra = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const count = (list) => { const world = createWorld({ dungeon: "keep", seed }); addHero(world, { ...somebody(), slot: 0 }); world.boons.push(...list); enterRoom(world, 2, 3, "battle"); return [world.waves.flat().length, world.pay]; }, [a] = count([]), [b, pay] = count(["treasurePact"]);
    check(b - a === 0 || b - a === 1, "extra " + (b - a)); check(pay > 0, "no pay"); extra += b - a;
  }
  check(extra > 15 && extra < 45, `an extra monster in ${extra} of 60 rooms`);
  check(boonLoot(start("treasurePact")).loot === boons.treasurePact.loot, "no more treasure");
});
test("the Champion's Dare turns Battle doors into Elite ones until the party wins one", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const world = eventWorld("shrine", 1, { seed, step: 2 });
    grantBoon(world, "championPact", 0, 0);
    let plans = nextRooms(world);
    check(plans.length === 3 && plans.some((p) => p.type === "elite") && !plans.some((p) => p.type === "battle"), "" + plans.map((p) => p.type));
    check(plans.filter((p) => p.type === "elite").every((p) => p.objective === "clear"), "a strange job");
    const other = plans.find((p) => p.type !== "elite"), elite = plans.find((p) => p.type === "elite");
    enterRoom(world, other.room, 3, other.type, other.objective);
    check(world.eliteDue && nextRooms(world).some((p) => p.type === "elite"), "forgot the dare");
    enterRoom(world, elite.room === world.roomIndex ? 5 : elite.room, 4, "elite");
    check(!world.eliteDue && boonLoot(world).xp > 1, "still dared");
  }
  const battles = Array.from({ length: 40 }, (_, seed) => { const world = eventWorld("shrine", 1, { seed: seed + 1, step: 2 }); world.boons.push("championPact"); return nextRooms(world); }).flat();
  check(battles.some((p) => p.type === "battle"), "never a Battle again");
});
test("the safe chest is always safe, and the magic one is better or bites", () => {
  let mimics = 0;
  const rarity = { safeChest: 0, magicChest: 0 }, runs = 120;
  for (let seed = 1; seed <= runs; seed++) for (const pick of ["safeChest", "magicChest"]) {
    const world = eventWorld("mystery", 1 + (seed % 5), { seed, dungeon: biomes[seed % 2] }), size = world.heroes.length;
    pickIt_(world, pick);
    if (world.event.mimic) {
      check(pick === "magicChest", "the safe chest bit somebody");
      check(world.phase === "clear" && !world.foes.length && packFrame(world).v[4] === (world.event.state === "wobble" ? 0 : 1), "it told us too early");
      mimics++;
      runFor(world, tune.events.wobble + tune.events.teeth + 0.1);
      check(world.phase === "fight" && world.foes.some((f) => f.kind === "mimic") && !world.choice, "no Mimic: " + world.phase);
      runFor(world, 14, () => { world.heroes.forEach((h) => { h.safe = 9; }); world.foes.forEach((f) => { if (f.spawning <= 0) hurtFoe(world, f, 1e6, { hero: world.heroes[0] }); }); });
    } else runFor(world, tune.events.wobble + 0.1);
    const got = [...world.drops.filter((d) => d.item).map((d) => d.item), ...world.grants.filter((g) => g.item).map((g) => g.item)];
    check(got.length >= size && got.length <= size + 4 && world.event.state === "done" && world.choice && world.choice.kind === "room", `${pick}: ${got.length} items for ${size}, ${world.event.state}`);
    rarity[pick] += got.slice(0, size).reduce((sum, i) => sum + i.r, 0) / size / runs;
  }
  check(mimics > runs * 0.25 && mimics < runs * 0.55 && rarity.magicChest > rarity.safeChest + 0.5, `${mimics} mimics, ${JSON.stringify(rarity)}`);
  return `${mimics} of ${runs} were a Mimic. Rarity ${rarity.safeChest.toFixed(1)} and ${rarity.magicChest.toFixed(1)}`;
});
// Stops as soon as the chest is picked, so we can watch what happens next
function pickIt_(world, pick) { const option = world.choice.options.find((o) => o.pick === pick); while (world.event.state === "open") { world.heroes.forEach((h) => standAt(h, option)); stepWorld(world); } }
test("the Mimic warns before every move, and losing to it is a normal loss that keeps your things", () => {
  const world = testWorld(["guardian"]), hero = world.heroes[0], foe = put_(world, "mimic", 700, 400), kinds = new Set();
  standAt(hero, { x: 560, y: 400 });
  runFor(world, 25, () => { hero.hp = 100; hero.safe = 9; for (const z of world.zones) { check(z.total > 0.8, "too quick"); kinds.add(z.shape); } });
  check(kinds.size === 3, "only did " + [...kinds]);
  let bite, seed = 1;
  do { bite = eventWorld("mystery", 2, { seed: seed++ }); pickIt_(bite, "magicChest"); } while (!bite.event.mimic);
  bite.grants.push({ pid: "visitor0", xp: 5 });
  runFor(bite, tune.events.wobble + tune.events.teeth + 0.1);
  bite.heroes.forEach((h) => fallDown(bite, h));
  runFor(bite, 0.2);
  check(bite.phase === "lost" && bite.grants.some((g) => g.xp === 5), "not lost: " + bite.phase);
});
test("robots can beat the Mimic in both places, alone and with friends", () => {
  const words = [];
  for (const dungeon of biomes) for (const size of [1, 2, 5]) {
    let won = 0, seconds = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const world = eventWorld("mystery", size, { dungeon, seed });
      world.heroes.forEach((h) => { h.person.level = dungeon === "wilds" ? 4 : 2; freshenStats(world, h); h.hp = h.stats.health; });
      pickIt_(world, "magicChest"); world.event.mimic = true;
      const from = world.time;
      runFor(world, 3.6);
      while (world.phase === "fight" && world.time < 200) { world.heroes.forEach((h) => { h.input = robotInput(world, h, "family"); }); stepWorld(world); }
      check(world.phase !== "fight", "never finished");
      if (world.phase === "clear") won++;
      seconds += (world.time - from) / 8;
    }
    check(won >= 5, `${dungeon} with ${size}: won ${won} of 8`);
    words.push(`${size}: ${won}/8 ${Math.round(seconds)}s`);
  }
  return words.join(", ");
});
test("five phones see the same shrine and chest, over shaky internet, and a new adventure starts fresh", async () => {
  const party = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep"), { net, host, guests, all } = party;
  host.start(); ticking(net, all, 1);
  enterRoom(host.world, safeMap("keep"), 3, "shrine"); ticking(net, all, 0.6);
  const words = (s) => s.getView().choice.options.map((o) => o.boon || o.pick).join();
  check(guests.every((g) => words(g) === words(host) && g.getView().event.kind === host.getView().event.kind), "different shrines");
  grantBoon(host.world, "fleetPact", 0, 0);
  enterRoom(host.world, safeMap("keep"), 4, "mystery"); ticking(net, all, 0.6);
  host.world.heroes.forEach((h) => standAt(h, host.world.choice.options[1]));
  ticking(net, all, tune.events.look + 5 + 0.9);
  check(guests.every((g) => g.getView().event.picked === "magicChest"), "different chests");
  host.world.event.mimic = true;
  ticking(net, all, 3.5, () => host.world.heroes.forEach((h) => { h.safe = 9; }));
  check(guests.every((g) => g.getView().phase === "fight" && g.getView().foes.some((f) => f.kind === "mimic") && g.getView().boons.join() === "fleetPact"), "somebody can't see the Mimic");
  host.world.heroes.forEach((h) => { h.safe = 0; fallDown(host.world, h); }); ticking(net, all, 6);
  host.start(); ticking(net, all, 1);
  check(!host.world.boons.length && !host.world.eventsSeen.length && guests.every((g) => !g.getView().boons.length && !g.getView().event), "a bargain followed us home");
});

// ----- The town -----
const inTheTown = (host) => host.phase === "camp" && host.world.dungeon === dungeons.town;
const townHero = (host, slot = 0) => host.world.heroes.find((h) => h.slot === slot);
const atGate = (hero, off = 0) => { const [x, y] = dungeons.town.rooms[0].gate; Object.assign(hero, { x: x + off, y }); };

test("the town is well made: every building, the gate and the targets can be reached", () => {
  const [plan] = dungeons.town.rooms, room = { ...plan, open: null }, far = flowFrom(room, { x: plan.arrive[0], y: plan.arrive[1] }), { free } = openSquares(room);
  const [gx, gy] = plan.gate, spots = Object.values(townSpots);
  for (const { x, y } of [...spots, { x: gx, y: gy }, ...plan.targets.map(([x, y]) => ({ x, y })), { x: plan.runner[0], y: plan.runner[2] }, { x: plan.runner[1], y: plan.runner[2] }]) check(free[squareOf(room, x, y)] && far[squareOf(room, x, y)] < Infinity, `can't get to ${x}, ${y}`);
  spots.forEach((a, i) => { check(farApart(a, { x: gx, y: gy }) > a.reach + tune.choice.reach, a.name + " touches the gate"); spots.slice(i + 1).forEach((b) => check(farApart(a, b) > a.reach + b.reach, "two buildings touch")); });
  const steps = spots.map((s) => far[squareOf(room, s.x, s.y)] * gridSize / tune.hero.speed);
  check(Math.max(...steps) < 4, "too far to walk");
  return "seconds to walk: " + steps.map((s) => s.toFixed(1));
});
test("the town is safe, and scarecrows pay nothing, come back, and get mended", () => {
  for (const cls of classOrder) for (const talent of [0, 1, 2]) {
    const host = createHost({ person: somebody(cls, { level: 10, talent, worn: [] }) }), { world } = host, hero = townHero(host);
    hero.person = { ...hero.person, worn: [{ b: itemOrder.find((b) => items[b].cls === cls && items[b].effect), r: 4, l: 10, up: 5 }, { b: "emberBoots", r: 4, l: 10 }] }; freshenStats(world, hero);
    const { health } = hero.stats;
    let pops = 0;
    Object.assign(hero, { x: 1040, y: 640 });
    runFor(world, 25, (i) => { hero.input.order++; hero.input.attack = true; hero.input.x = Math.sin(i / 20) * 0.5; if (i % 60 === 0) hero.input.specials++; pops += world.news.filter((n) => n.type === "pop").length; world.news = []; check(!hurtHero(world, hero, 50, 0), "got hurt"); });
    check(pops > 1 && hero.hp === health && !world.grants.length && !world.drops.length, `${cls}: ${pops} pops, ${world.grants.length} rewards, ${world.drops.length} drops`);
    hero.input.attack = false; hero.input.x = 0; Object.assign(hero, { x: 620, y: 285 });
    runFor(world, tune.town.mend + tune.town.back + 6);
    check(world.foes.length === 4 && world.foes.every((f) => f.hp === f.maxHp), "scarecrows aren't like new");
  }
});
test("the gate opens the map, and only “Go!” starts an adventure", () => {
  const host = createHost({ person: somebody(), dungeon: "keep" }), hero = townHero(host), go = (seconds) => { for (let i = 0; i < seconds * 60; i++) host.update(1 / 60); };
  for (const spot of Object.values(townSpots)) { Object.assign(hero, { x: spot.x, y: spot.y }); go(8); check(inTheTown(host), "left from the " + spot.name); }
  atGate(hero); host.input.busy = true; go(8);
  check(inTheTown(host) && !host.world.choice.options[0].progress, "opened with a menu open");
  let maps = 0; host.listeners.push((item) => { if (item.type === "map") maps++; });
  host.input.busy = false; go(tune.town.gate + 1);
  check(maps === 1 && inTheTown(host), "the map didn't open");
  go(8); check(maps === 1, "the map came back while standing still");
  atGate(hero, 200); go(0.5); atGate(hero); go(tune.town.gate + 1); check(maps === 2, "walking away and back should open it again");
  host.launch();
  check(host.phase === "run" && host.world.dungeon === dungeons.keep && !host.world.shots.length && host.world.heroes.length === 1, "didn't go");
});
test("five friends meet in town, see each other, and the map opens only when everybody is at the gate", async () => {
  const { net, host, guests, all } = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.2 }, "keep");
  check(inTheTown(host) && host.world.heroes.length === 5 && guests.every((g) => g.getView().me && g.getView().heroes.length === 5 && g.getView().dungeon.town), "somebody is missing");
  guests[0].input.x = 1; ticking(net, all, 0.7); guests[0].input.x = 0; ticking(net, all, 0.6);
  const real = townHero(host, 1);
  check(real.x > 620 && all.every((s) => farApart(s.getView().heroes.find((h) => h.id === 1), real) < 3), "somebody saw it differently");
  [0, 1, 2, 3].forEach((slot) => atGate(townHero(host, slot), slot * 15)); ticking(net, all, 7);
  check(inTheTown(host) && guests[3].getView().choice.options[0].inside === 4, "left a friend behind");
  atGate(townHero(host, 4), -30); guests[3].input.busy = true; ticking(net, all, 7);
  check(inTheTown(host) && guests[0].getView().heroes.find((h) => h.id === 4).busy, "didn't wait for a friend with a menu open");
  const saw = new Set(); all.forEach((s, i) => s.listeners.push((item) => { if (item.type === "map") { check(!saw.has(i), "twice"); saw.add(i); } }));
  guests[3].input.busy = false; ticking(net, all, 4);
  check(inTheTown(host) && saw.size === 5 && host.seats.every((s) => s.ready), "somebody didn't see the map: " + [...saw]);
  host.launch(); check(host.phase === "run", "everybody is here, so it should go right away"); ticking(net, all, 1);
  check(host.phase === "run" && guests.every((g) => g.phase === "run" && g.run === host.run && g.getView().dungeon === dungeons.keep), "somebody didn't come along");
});
test("winning and losing both lead back to town, healthy and without powers, again and again", async () => {
  const { net, host, guests, all } = await friends(3, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep"), over = [], numbers = new Set();
  guests[0].listeners.push((item) => { if (item.type === "over") over.push(item.won); });
  for (const phase of ["lost", "won", "lost"]) {
    host.start(); ticking(net, all, 1); numbers.add(host.run);
    grantBoon(host.world, "sturdy", 0, 0); host.world.heroes.forEach((h) => { h.hp = 5; });
    changePhase(host.world, phase); ticking(net, all, 6); numbers.add(host.run);
    check(inTheTown(host) && !host.world.boons.length && host.world.heroes.every((h) => h.hp === h.stats.health && h.state === "up"), "not fresh after " + phase);
    check(guests.every((g) => g.phase === "camp" && g.getView().dungeon.town && g.getView().me && g.getView().heroes.length === 3), "a friend isn't in town");
  }
  check(over.join() === "false,true,false" && numbers.size === 6, "over: " + over);
});
test("“Go!” on the map gives friends a moment, and alone it goes right away", async () => {
  const alone = createHost({ person: somebody() }); alone.launch(); check(alone.phase === "run", "waited for nobody");
  const { net, host, guests, all } = await friends(2), heard = [];
  guests[0].listeners.push((item) => { if (item.type === "leaving") heard.push(item.v); });
  host.launch(); host.launch(); ticking(net, all, tune.town.notice - 0.5);
  check(inTheTown(host) && heard.join() === String(tune.town.notice), "heard " + heard);
  ticking(net, all, 1); check(host.phase === "run" && guests[0].phase === "run" && host.run === 1, "didn't go once");
});
test("phones can drop out of town, come back, fall asleep or arrive late, and nobody gets stuck", async () => {
  const { net, host, guests, all } = await friends(3, {}, "keep");
  net.unplug("guest1"); ticking(net, [host, guests[1]], 1);
  check(townHero(host, 1).away && !host.seats[1].here, "should look lost");
  [0, 2].forEach((slot) => atGate(townHero(host, slot), slot * 15)); ticking(net, [host, guests[1]], 4);
  check(host.world.mapShown, "a lost phone blocked the gate"); host.launch();
  check(host.phase === "run" && host.world.heroes.length === 2, "a lost phone blocked the way out");
  const back = createGuest({ code: "BCDFG", person: guests[0].person }); back.join(net.open("guest1b")); await rest();
  ticking(net, [host, guests[1], back], 2, () => host.world.heroes.forEach((h) => { h.safe = 9; }));
  check(host.world.joiners.length === 1, "won't get in at the next room");
  enterRoom(host.world, 1); ticking(net, [host, guests[1], back], 1);
  check(host.world.heroes.length === 3 && back.getView().me, "never appeared");
  changePhase(host.world, "lost"); ticking(net, [host, guests[1], back], 6);
  const late = createGuest({ code: "BCDFG", person: somebody("ranger", { pid: "latehero" }) }); late.join(net.open("late")); await rest();
  ticking(net, [host, guests[1], back, late], 1);
  check(inTheTown(host) && host.world.heroes.length === 4 && late.getView().me && late.getView().dungeon.town, "a late friend isn't in town");
  ticking(net, [host, guests[1], back], 25); // the late phone is asleep now
  check(host.seats.length === 4 && townHero(host, late.mySlot).away, "a sleeping phone should stay, and not count");
  check(all.length === 3, "");
});
test("new gear and upgrades show up in town right away, and strange ones are thrown out", async () => {
  const { net, host, guests: [guest], all } = await friends(2), before = townHero(host, 1).stats.damage;
  guest.setPerson({ ...guest.person, worn: [{ b: "willowBow", r: 2, l: 3, up: 4 }] }); ticking(net, all, 0.5);
  const { stats, person } = townHero(host, 1);
  check(person.worn[0].up === 4 && stats.damage > before && host.seats[1].person.worn[0].up === 4, "the upgrade got lost");
  for (const up of [-1, 6, 1.5, "3"]) check(!cleanPerson({ pid: "sneaky123", cls: "guardian", level: 1, worn: [[0, 0, 1, up]] }).worn.length, "took +" + up);
  check(cleanPerson({ pid: "sneaky123", cls: "guardian", level: 1, worn: [[0, 0, 1]] }).worn[0].up === 0, "an item without upgrades");
});

// ----- The Blacksmith and Boo's Shop -----
test("every upgrade makes every item better, a little, and never changes what it is", () => {
  for (const b of itemOrder) for (let r = 0; r < 5; r++) for (const l of [1, 4, 10]) {
    if (!goodItem({ b, r, l })) continue;
    const hero = savedHero({ cls: items[b].cls || "guardian", coins: 1e6, bag: [{ u: 7, b, r, l }], worn: { [items[b].slot]: 7 } }), [item] = hero.bag, plain = itemStats(item), effects = JSON.stringify(gearStats([item]).effects), [first] = Object.keys(items[b].main);
    for (let up = 1; up <= tune.smith.most; up++) {
      const old = itemStats(item), price = upgradePrice(item), { coins } = hero;
      check(upgradeItem(hero, item) && item.up === up && hero.coins === coins - price, "didn't pay right");
      const now = itemStats(item);
      check(now[first] > old[first] && Object.keys(now).every((s) => now[s] >= old[s]), `${b} +${up} isn't better`);
    }
    const best = itemStats(item);
    check(!upgradeItem(hero, item) && item.up === tune.smith.most, "went past the limit");
    check(item.u === 7 && item.b === b && item.r === r && item.l === l && JSON.stringify(gearStats([item]).effects) === effects, "changed something else");
    check(Object.keys(best).every((s) => best[s] <= Math.max(plain[s] * 1.55 + 1, plain[s] + tune.smith.most)), `${b} got too strong: ${JSON.stringify(plain)} -> ${JSON.stringify(best)}`);
    check(JSON.stringify(itemStats(tidyHero(JSON.parse(JSON.stringify(hero))).bag[0])) === JSON.stringify(best), "saving changed it");
  }
  const cost = (b, r, l) => { let sum = 0; for (let up = 0; up < tune.smith.most; up++) sum += upgradePrice({ b, r, l, up }); return `${rarities[r].name} power ${l}: ${upgradePrice({ b, r, l })} first, ${sum} for all`; };
  return [cost("trustySword", 0, 1), cost("trustySword", 2, 3), cost("stormblade", 3, 5), cost("stormblade", 4, 9)].join(". ");
});
test("no coins, no upgrade, and things you wear or keep safe can't be sold", () => {
  const hero = savedHero({ coins: 5, bag: [{ u: 1, b: "trustySword", r: 0, l: 1 }, { u: 2, b: "tinVest", r: 2, l: 3, fav: true }, { u: 3, b: "trailBoots", r: 0, l: 2, up: 2 }], worn: { weapon: 1 } }), [sword, vest, boots] = hero.bag;
  check(!upgradeItem(hero, sword) && hero.coins === 5 && !sword.up, "a free upgrade");
  check(!sellItem(hero, sword) && !sellItem(hero, vest) && hero.bag.length === 3, "sold something protected");
  const pay = sellPrice(boots), plain = sellPrice({ ...boots, up: 0 });
  check(pay === plain + Math.floor((upgradePrice(boots, 0) + upgradePrice(boots, 1)) * tune.smith.refund), "wrong refund");
  check(sellItem(hero, boots) && !sellItem(hero, boots) && hero.coins === 5 + pay && hero.bag.length === 2, "sold it twice");
  for (let l = 1; l <= 10; l++) for (let up = 0; up < tune.smith.most; up++) check(sellPrice({ b: "trustySword", r: 1, l, up: up + 1 }) - sellPrice({ b: "trustySword", r: 1, l, up }) < upgradePrice({ b: "trustySword", r: 1, l, up }), "coins out of nothing");
});
test("old saves start without upgrades, and strange ones get fixed without losing the item", () => {
  const back = tidyHero({ id: "oldhero1", cls: "guardian", coins: 9, bag: [{ u: 1, b: "trustySword", r: 0, l: 7, fresh: false }, { u: 2, b: "tinVest", r: 0, l: 1, up: 99, fav: "x" }, { u: 3, b: "tinVest", r: 0, l: 1, up: 3, fav: true }, null] });
  check(back.bag.length === 3 && back.bag.map((i) => i.up).join() === "0,0,3" && !back.bag[0].fav && back.bag[2].fav && back.bag[0].l === 7, JSON.stringify(back.bag));
  for (const stock of [undefined, 5, {}, { n: "x", offers: 3 }, { n: 2, offers: [{ item: { b: "nope", r: 0, l: 1 } }] }]) { const h = savedHero({ stock }); check(stockInTown(h).offers.length === tune.town.offers, "no shop after " + JSON.stringify(stock)); }
});
test("Boo's Shop keeps its things until the next adventure, and sells each one once", () => {
  for (const cls of classOrder) {
    let hero = savedHero({ cls, coins: 5000 });
    const { offers } = stockInTown(hero), list = JSON.stringify(offers);
    check(offers.length === tune.town.offers && offers.every((o) => goodItem(o.item, cls)) && new Set(offers.map((o) => items[o.item.b].slot)).size === offers.length, "strange things");
    hero = tidyHero(JSON.parse(JSON.stringify(hero))); check(JSON.stringify(stockInTown(hero).offers) === list, "a refresh changed the shop");
    const price = shopPrice(offers[1].item), got = buyInTown(hero, 1);
    check(got && !got.refused && hero.coins === 5000 - price && hero.bag.length === 1 && hero.bag[0].b === offers[1].item.b, "bought it wrong");
    check(!buyInTown(hero, 1) && !buyInTown(hero, 9) && hero.coins === 5000 - price && hero.bag.length === 1, "paid twice");
    hero = tidyHero(JSON.parse(JSON.stringify(hero))); check(stockInTown(hero).offers[1].sold && !buyInTown(hero, 1), "a refresh brought it back");
    hero.coins = 0; check(buyInTown(hero, 0).refused === "coins" && hero.bag.length === 1, "bought it for nothing");
    hero.coins = 5000; check(!buyInTown(hero, 0).refused && hero.bag.length === 2, "couldn't try again");
    const { n } = hero.stock; takeReward(hero, { id: "xp-" + cls, pid: hero.id, xp: 5, coins: 0, items: [] });
    check(stockInTown(hero).n === n + 1 && hero.stock.offers.every((o) => !o.sold) && !buyInTown(hero, 1).refused, "nothing new after an adventure");
  }
});
test("a full bag never sells what you keep safe, even if that means no deal", () => {
  const bag = (fav) => Array.from({ length: bagSize }, (_, i) => ({ u: i + 1, b: "paddedCoat", r: 0, l: 1, fav: fav(i) })), full = savedHero({ coins: 900, bag: bag(() => true) });
  stockInTown(full);
  check(buyInTown(full, 0).refused === "bag" && full.coins === 900 && full.bag.length === bagSize && full.bag.every((i) => i.fav), "sold something safe");
  const found = takeReward(full, { id: "found-1", pid: full.id, xp: 0, coins: 0, items: [{ b: "tinVest", r: 0, l: 1 }] });
  check(found.sold.length === 1 && full.bag.length === bagSize && full.bag.every((i) => i.fav) && full.coins > 900, "the new thing should turn into coins");
  const one = savedHero({ coins: 900, bag: bag((i) => i !== 30) }); stockInTown(one);
  check(!buyInTown(one, 0).refused && one.bag.length === bagSize && !one.bag.some((i) => i.u === 31), "should sell the only one that isn't safe");
});

// ----- The World Map -----
test("every place is on the map, nothing overlaps, and the path visits them from easy to hard", () => {
  const { town, places, clouds } = worldMap, spots = [["town", town], ...Object.entries(places), ...clouds.map((c, i) => ["cloud " + i, c])];
  check(Object.keys(places).sort().join() === [...adventures].sort().join(), "the map and the list of places are different");
  for (const [name, { x, y }] of spots) check(x >= 9 && x <= 91 && y >= 13 && y <= 80, name + " is too close to the edge");
  // On a small upright phone the map is about 330 wide and 206 tall. Circles are 38, with a name under them.
  spots.forEach(([a, p], i) => spots.slice(i + 1).forEach(([b, q]) => check(Math.abs(p.x - q.x) * 3.3 > 74 || Math.abs(p.y - q.y) * 2.06 > 42, `${a} and ${b} are too close`)));
  const tiers = adventures.map((id) => dungeons[id].tier).filter(Boolean).sort();
  check(tiers.every((t, i) => t === i + 1) && tiers.length === lastTier, "every place needs the next tier, and lastTier has to match");
  check(mapRoad()[1] === places.keep && mapRoad()[2] === places.wilds && mapRoad().length === 1 + tiers.length + clouds.length, "strange path");
});
test("the host picks any open place on the map, friends see it, and everybody lands there", async () => {
  for (const id of adventures) {
    const { net, host, guests, all } = await friends(3, { delay: 0.08, shake: 0.06, repeat: 0.2 }, "keep"), tier = dungeons[id].tier || 0;
    host.seats.forEach((s) => { s.person.tier = Math.max(0, tier - 1); });
    host.choose(id, 1); ticking(net, all, 0.5);
    check(guests.every((g) => g.dungeon === id && g.difficulty === 1), "friends don't see " + id);
    host.launch(); ticking(net, all, tune.town.notice + 1);
    check(host.world.dungeon === dungeons[id] && guests.every((g) => g.phase === "run" && g.getView().dungeon === dungeons[id]), "didn't land in " + id);
    if (tier < 2) continue;
    const shut = await friends(2, {}, "keep"); shut.host.seats[0].person.tier = 9; shut.host.seats[1].person.tier = 0; shut.host.choose(id, 0);
    check(shut.host.dungeon === "keep", "a friend hasn't opened " + id);
  }
});
