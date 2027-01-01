// ===== TESTS FOR FIGHTING: warnings that follow and lock, taking turns, and who gets chased =====
const fighters = monsterOrder.filter((kind) => Object.keys(attacksOf(kind)).length);
const quietFoe = (world, kind, x, y) => Object.assign(put_(world, kind, x, y), { wait: 99 }); // it only does what the test says
const aimsOf = (kind) => Object.entries(attacksOf(kind)).filter(([, a]) => a.aim);

test("every monster has a group and roles, and every attack says what kind of danger it is", () => {
  for (const [kind, about] of Object.entries(monsters)) {
    check(monsterGroups.includes(about.group), kind + " has no group");
    check(Array.isArray(about.roles) && about.roles.every((r) => monsterRoles.includes(r)) && (about.roles.length || about.group === "practice"), kind + " has strange roles");
    check((about.group === "boss") === !!about.boss && (about.group === "elite") === !!about.elite, kind + " is in the wrong group");
    for (const [name, attack] of Object.entries(attacksOf(kind))) {
      check(dangerKinds.includes(dangerOf(attack)), `${kind} ${name} has a strange danger`);
      check(["cancel", "tired", "keep", undefined].includes(attack.stops), `${kind} ${name} stops in a strange way`);
      check(!attack.aim || (!attack.throws && attack.aim < 0.6), `${kind} ${name} follows for too long`);
    }
  }
  for (const kind of dangerKinds) check(tune.danger[kind].length === mostPlayers && tune.danger[kind].every((n, i, all) => n >= 1 && (!i || n >= all[i - 1])), kind + " needs five numbers that never go down");
  for (const id of biomes) check(monsters[dungeons[id].minion].group === "minion", id + " has no minion");
});

test("a warning follows you first, and after it locks it never moves again", () => {
  let tried = 0;
  for (const kind of fighters) for (const [name, attack] of aimsOf(kind)) {
    const world = testWorld(["guardian"]), [hero] = world.heroes, foe = quietFoe(world, kind, 800, 400), at = attack.leap || attack.shape === "line" ? 200 : 70;
    Object.assign(hero, { x: 800 - at, y: 400, safe: 99 });
    startFoeAttack(world, foe, attack, Math.PI, hero);
    const spots = () => JSON.stringify(foe.zones.map((z) => [z.x, z.y, z.angle, z.r])), first = spots();
    let locked = "", news = 0, when = 0;
    while (foe.act === "windup") {
      hero.input.y = 1;
      stepWorld(world);
      news += world.news.filter((n) => n.type === "locked").length; world.news = [];
      if (foe.act !== "windup") break;
      if (foe.aimFor) continue;
      if (!locked) { locked = spots(); when = foe.actTime / foe.actLength; }
      check(spots() === locked, `${kind} ${name} moved after it locked`);
    }
    check(locked && locked !== first, `${kind} ${name} never followed`);
    check(Math.abs(when - attack.aim) < 0.06, `${kind} ${name} locked at ${when}`);
    check(news === (dangerOf(attack) !== "small" || attack.shot ? 1 : 0), `${kind} ${name} said "locked" ${news} times`);
    tried++;
  }
  check(tried >= 6, "only tried " + tried);
  return tried + " attacks";
});

test("stepping aside too early isn't enough, but stepping aside after the lock always works", () => {
  for (const [kind, name, at] of [["goblin", "attack", 66], ["boar", "rush", 220], ["brute", "smash", 74], ["archer", "shoot", 220], ["spider", "lunge", 200]]) {
    const attack = monsters[kind][name];
    const hits = (moves) => {
      const world = testWorld(["guardian"]), [hero] = world.heroes, foe = quietFoe(world, kind, 800, 400);
      Object.assign(hero, { x: 800 - at, y: 400 });
      startFoeAttack(world, foe, attack, Math.PI, hero);
      let ouch = 0;
      runFor(world, 3, () => { hero.input.y = (moves === "early") === !!foe.aimFor && foe.act === "windup" ? 1 : 0; ouch += world.news.filter((n) => n.type === "ouch").length; world.news = []; });
      return ouch;
    };
    check(hits("early") === 1, `${kind} missed a hero who stopped too early`);
    check(hits("late") === 0, `${kind} hit a hero who stepped aside after the lock`);
  }
});

test("there is always time to get out after the lock, on every difficulty", () => {
  let tightest = ["", 9];
  for (const kind of fighters) for (const [name, attack] of Object.entries(attacksOf(kind))) for (const difficulty of difficulties) {
    const world = testWorld(["guardian"]), foe = quietFoe(world, kind, 600, 400), start = attack.at || attack.startAt || 60;
    world.difficulty = difficulty;
    const far = attack.leap || attack.throws || attack.leaves ? 0 : Math.min(start, (attack.reach || attack.radius) * 0.9) + (attack.at ? foe.radius : 0);
    newBlow(world, foe, attack, null);
    foe.face = 0;
    const spot = far || attack.leaves === "cloud" ? aimSpot(foe, attack, null) : { x: foe.x, y: foe.y }, zone = paintAttack(world, foe, attack, spot.x, spot.y, 0, false), me = { x: foe.x + far, y: foe.y };
    if (!insideZone(zone, me, tune.hero.radius)) continue;
    // The shortest way out, in any direction
    let out = Infinity;
    for (let way = 0; way < 6.28; way += 0.13) for (let step = 4; step < out; step += 4) if (!insideZone(zone, { x: me.x + Math.cos(way) * step, y: me.y + Math.sin(way) * step }, tune.hero.radius)) out = step;
    const spare = zone.total * (1 - (attack.aim || 0)) - out / tune.hero.speed; // seconds left to notice it
    if (spare < tightest[1]) tightest = [`${kind} ${name} on ${difficulty.name}`, spare];
    check(spare >= 0.25, `${kind} ${name} on ${difficulty.name} leaves only ${spare.toFixed(2)} seconds to react`);
  }
  return `tightest: ${tightest[0]}, ${tightest[1].toFixed(2)}s to react`;
});

test("one attack hurts each hero once, however many arrows or roots it has", () => {
  for (const [kind, name] of [["thornArcher", "spread"], ["titan", "bigRoots"], ["boar", "rush"], ["champion", "bombs"]]) {
    const world = testWorld(["guardian", "ranger"]), [hero, friend] = world.heroes, attack = monsters[kind][name], foe = quietFoe(world, kind, 800, 400);
    let ouch = 0, stuck = 0;
    Object.assign(hero, { x: 770, y: 400 }); Object.assign(friend, { x: 100, y: 100 });
    if (attack.throws) { throwThings(world, foe, { ...attack, radius: 300 }, hero, Math.PI); } else startFoeAttack(world, foe, attack, Math.PI);
    runFor(world, 3, () => { hero.sinceHurt = 9; hero.hp = 100; hero.pushX = hero.pushY = 0; ouch += world.news.filter((n) => n.type === "ouch" && n.who === 0).length; world.news = []; stuck = world.zones.length; });
    check(ouch === 1, `${kind} ${name} hurt ${ouch} times`);
    check(!stuck, "a warning stayed");
  }
});

test("an arrow flies along its paint, even when the archer gets pushed", () => {
  const world = testWorld(["ranger"]), [hero] = world.heroes, foe = quietFoe(world, "archer", 800, 400);
  Object.assign(hero, { x: 560, y: 400 });
  startFoeAttack(world, foe, monsters.archer.shoot, Math.PI, hero);
  let ouch = 0;
  runFor(world, 2, () => { if (!foe.aimFor && foe.act === "windup") foe.y = 480; ouch += world.news.filter((n) => n.type === "ouch").length; world.news = []; for (const s of world.shots) check(Math.abs(s.y - 400) < 2, "left its paint: " + s.y); });
  check(ouch === 1, "ouch " + ouch);
});

test("stopping an attack clears its warning, and nothing happens later", () => {
  const begin = (kind, name, more = {}) => {
    const world = testWorld(["guardian"]), [hero] = world.heroes, foe = quietFoe(world, kind, 700, 400);
    Object.assign(hero, { x: 640, y: 400 });
    startFoeAttack(world, foe, { ...monsters[kind][name], ...more }, Math.PI, hero);
    runFor(world, foe.actLength * 0.7);
    check(foe.act === "windup" && world.zones.length, kind + " didn't start");
    return { world, hero, foe };
  };
  const after = ({ world }, seconds = 2.5) => { world.news = []; runFor(world, seconds); return world.news.filter((n) => n.type === "ouch").length; };
  // cancel: a goblin forgets about it, and may try again soon
  const goblin = begin("goblin", "attack"); stunFoe(goblin.world, goblin.foe, 0.5);
  check(!goblin.world.zones.length && goblin.foe.act === "", "the goblin didn't stop");
  goblin.foe.wait = 99; check(!after(goblin), "a stopped goblin still hit");
  // tired: a brute has to rest, and then hits hurt it more
  const brute = begin("brute", "smash"); stunFoe(brute.world, brute.foe, 0.5);
  check(!brute.world.zones.length && brute.foe.act === "recover" && brute.foe.actLength === monsters.brute.smash.recover, "the brute isn't tired");
  brute.foe.armor = 0; const hp = brute.foe.hp; hurtFoe(brute.world, brute.foe, 10, {}); check(Math.round(hp - brute.foe.hp) === 14, "tired should be soft");
  brute.foe.wait = 99; check(!after(brute), "a stopped brute still hit");
  // keep: too late to stop it
  const stubborn = begin("goblin", "attack", { stops: "keep" }); stunFoe(stubborn.world, stubborn.foe, 2); chillFoe(stubborn.foe, 2, 2);
  check(stubborn.foe.stun === 0 && stubborn.foe.freeze === 0 && after(stubborn, 0.5) === 1, "nothing should stop it");
  // popped, in the middle of it
  for (const [kind, name] of [["goblin", "attack"], ["boar", "rush"], ["archer", "shoot"], ["spider", "lunge"]]) {
    const gone = begin(kind, name, kind === "goblin" ? { stops: "keep" } : {}); hurtFoe(gone.world, gone.foe, 9999, {});
    check(!gone.world.zones.length && !after(gone) && !gone.world.shots.length, `a popped ${kind} still hit`);
  }
  // what is already in the air keeps flying
  const world = testWorld(["guardian"]), [hero] = world.heroes, bomber = quietFoe(world, "bomber", 800, 400);
  Object.assign(hero, { x: 600, y: 400 });
  throwThings(world, bomber, monsters.bomber.attack, hero, Math.PI); hurtFoe(world, bomber, 9999, {});
  check(world.zones.length === 1 && after({ world }) === 1 && !world.zones.length, "the bomb should still land");
});

test("big attacks take turns, for every size of party, and a popped monster gives its turn back", () => {
  for (let size = 1; size <= 5; size++) {
    const world = testWorld(Array(size).fill("guardian")), limits = tune.danger, most = {};
    world.heroes.forEach((h, i) => Object.assign(h, { x: 420 + i * 90, y: 400 }));
    for (const kind of ["brute", "brute", "boar", "boar", "bomber", "bomber", "spider", "spider", "sporeling", "sporeling", "sporeling", "goblin", "goblin", "goblin", "goblin", "goblin", "archer", "shieldbearer"]) put_(world, kind, 100 + world.dice() * 1000, 100 + world.dice() * 600);
    const started = {};
    let before = 0;
    runFor(world, 20, (i) => {
      for (const h of world.heroes) Object.assign(h, { hp: 100, safe: 9 });
      if (i % 200 === 199) { const busy = world.foes.find((f) => attacking(f) && dangerOf(f.attack) !== "small"); if (busy) { popFoe(world, busy, null); put_(world, busy.kind, 600, 100); } }
      const now = dangersNow(world), serious = now.filter((d) => d.kind !== "small");
      for (const kind of dangerKinds.slice(1)) { const n = now.filter((d) => d.kind === kind).length; most[kind] = Math.max(most[kind] || 0, n); check(n <= limits[kind][size - 1], `${n} ${kind} for ${size}`); }
      for (const h of world.heroes) check(now.filter((d) => d.kind === "small" && d.at === h.slot).length <= limits.small[size - 1], "too many small ones");
      check(serious.length <= limits.together[size - 1], `${serious.length} together for ${size}`);
      for (const [slot, time] of Object.entries(world.lastDanger)) { if (started[slot] !== undefined && time !== started[slot]) check(time - started[slot] >= limits.gap - 0.001, "no time between two big ones"); started[slot] = time; }
      before += serious.length;
    });
    check(before > 100 && dangerKinds.slice(1).every((kind) => most[kind]), `somebody never got a turn: ${JSON.stringify(most)}`);
  }
});

test("monsters share the heroes, nobody gets chased forever, and fallen heroes are left alone", () => {
  const world = testWorld(["ranger", "ranger", "ranger"]), chased = [0, 0, 0];
  world.heroes.forEach((h, i) => Object.assign(h, { x: 500 + i * 100, y: 400 }));
  for (let i = 0; i < 6; i++) put_(world, "goblin", 560 + i * 20, 200);
  runFor(world, 2);
  for (const foe of world.foes) chased[foe.target]++;
  check(chased.every((n) => n >= 1 && n <= 3), "not shared: " + chased);
  // One goblin, and two heroes who stay equally close
  const two = testWorld(["ranger", "ranger"]), foe = put_(two, "goblin", 600, 400), longest = [0, 0];
  let same = 0, last = -1;
  runFor(two, 40, () => { two.heroes.forEach((h, i) => Object.assign(h, { x: foe.x + (i ? 130 : -90), y: foe.y, hp: 100, safe: 9 })); same = foe.target === last ? same + tickSeconds : 0; last = foe.target; if (last >= 0) longest[last] = Math.max(longest[last], same); });
  check(longest[0] > 1 && longest[1] > 1 && Math.max(...longest) < tune.danger.boredAfter + 5, "chased for " + longest);
  // Somebody falls: the attack that was coming locks where it is, and then everybody goes for the others
  const down = testWorld(["ranger", "ranger"]), boar = quietFoe(down, "boar", 900, 400);
  Object.assign(down.heroes[0], { x: 700, y: 400 }); Object.assign(down.heroes[1], { x: 200, y: 700 });
  startFoeAttack(down, boar, monsters.boar.rush, Math.PI, down.heroes[0]);
  runFor(down, 0.1); fallDown(down, down.heroes[0]); runFor(down, 0.1);
  check(!boar.aimFor && boar.act === "windup" && boar.zones[0].lock < monsters.boar.rush.aim, "still following a fallen hero");
  boar.wait = 0; runFor(down, 6, () => { down.heroes[1].safe = 9; if (!boar.act) check(boar.target !== 0, "chased a fallen hero"); });
});

test("winning or losing in the middle of an attack stops everything", () => {
  for (const phase of ["clear", "lost"]) {
    const world = testWorld(["guardian"]), [hero] = world.heroes;
    hero.x = 600; hero.y = 400;
    for (const [i, [kind, name]] of [["goblin", "attack"], ["boar", "rush"], ["archer", "shoot"], ["spider", "lunge"], ["brute", "smash"]].entries()) startFoeAttack(world, quietFoe(world, kind, 660, 300 + i * 50), monsters[kind][name], Math.PI, hero);
    throwThings(world, quietFoe(world, "spider", 700, 400), monsters.spider.web, hero, 0);
    runFor(world, 0.3); changePhase(world, phase);
    check(!world.zones.length && world.foes.every((f) => !attacking(f) && !f.zones.length) && !dangersNow(world).length, "still attacking after " + phase);
    const hp = hero.hp; runFor(world, 3); check(hero.hp === hp && !world.hazards.some((h) => h.lasts && h.state === "on"), "hurt after " + phase);
  }
});

test("extra minions come along, but the room still pays the same", () => {
  const pay = (minions) => {
    const old = tune.party.minions; tune.party.minions = minions;
    const out = [1, 3, 5].map((size) => {
      let world;
      for (let seed = 12; !world || world.recipe.swarm; seed++) { // crowds don't get extra ones
        world = createWorld({ dungeon: "keep", seed });
        for (let i = 0; i < size; i++) addHero(world, { ...somebody(), slot: i });
        enterRoom(world, 2, 3, "battle");
      }
      const all = world.waves.flat();
      return [Math.round(all.reduce((sum, k) => sum + (monsters[k].xp + (monsters[k].splits ? monsters[k].splits[1] * monsters[monsters[k].splits[0]].xp : 0)) * world.pay, 0)), all.length];
    });
    tune.party.minions = old;
    return out;
  };
  const without = pay([0, 0, 0, 0, 0]), now = pay(tune.party.minions);
  check(now.every(([xp, count], i) => xp === without[i][0] && count > without[i][1]), JSON.stringify([without, now]));
});

test("friends' phones see when a warning locks, also in the middle of it", () => {
  const world = testWorld(["guardian", "ranger"]), [hero] = world.heroes, boar = quietFoe(world, "boar", 800, 400), goblin = quietFoe(world, "goblin", 560, 480);
  Object.assign(hero, { x: 560, y: 400, safe: 99 });
  startFoeAttack(world, boar, monsters.boar.rush, Math.PI, hero); startFoeAttack(world, goblin, monsters.goblin.attack, -1.57, hero);
  const see = () => readFrame(JSON.parse(JSON.stringify({ ...packFrame(world) }))); // what a phone gets that only just arrived
  world.objective = world.objective || { kind: "clear" };
  runFor(world, 0.2, () => { hero.input.y = 1; });
  const early = see(), line = early.zones.find((z) => z.kind === "path"), swing = early.zones.find((z) => z.kind === "swipe");
  check(line.part < line.lock && line.lock === monsters.boar.rush.aim && !line.minor && swing.minor, "early: " + JSON.stringify(line));
  runFor(world, 0.1, () => { hero.input.y = 1; });
  const between = blendFrames([early, see()], early.tick + 1.5).zones.find((z) => z.id === line.id), next = see().zones.find((z) => z.id === line.id);
  check((between.angle - line.angle) * (next.angle - between.angle) >= 0 && between.angle !== line.angle, "the line should turn smoothly");
  runFor(world, 0.35);
  const late = see().zones.find((z) => z.id === line.id);
  check(late.part > late.lock && Math.abs(late.angle - boar.zones[0].angle) < 0.01, "late: " + JSON.stringify(late));
});
