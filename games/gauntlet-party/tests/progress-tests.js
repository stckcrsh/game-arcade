// ===== TESTS for levels, special moves and talents =====
const levelsUp = (from = 1) => Array.from({ length: topLevel - from + 1 }, (_, i) => from + i);
const guardianSpecs = specsFor("guardian");
const buildAt = (level, spec, ranks = {}, cls = "guardian") => ({ cls, level, spec, ranks });
const heroAt = (level, more = {}) => tidyHero({ id: "talenthero", cls: "guardian", xp: xpForLevel(level), ...more });
// A quiet world with one Guardian who has this special and these talents
function specWorld(spec, ranks = {}, level = 20, list = [spec ? specs[spec].cls : "guardian"]) {
  const world = testWorld(list), [hero] = world.heroes;
  Object.assign(hero.person, { level, spec, ranks });
  world.heroes.forEach((h) => { h.person.level = level; });
  world.heroes.forEach((h) => { freshenStats(world, h); h.hp = h.stats.health; });
  return { world, hero };
}
const useSpecial = (world, hero, seconds = 0.6) => { hero.input.specials++; runFor(world, seconds); };
const sturdyFoe = (world, x, y, kind = "dummy") => { const foe = put_(world, kind, x, y); foe.hp = foe.maxHp = 1e6; return foe; };

test("every track has seven talents that make sense, and every id is one of a kind", () => {
  for (const spec of Object.keys(talentLists)) {
    const list = talentsIn(spec);
    check(specs[spec] && list.length === 7 && list.filter((id) => talents[id].only).length === 4, spec + " has the wrong talents");
    for (const id of list) { const t = talents[id]; check(t.name && t.cheer && t.about && t.gives[1] > 0 && t.ranks === (t.tier === 3 ? 1 : 3) && !talentWords(id, 2).includes("{"), "strange: " + id); }
  }
  for (const cls of classOrder) check(specsFor(cls).length === 3 && specsFor(cls).every((id) => talentLists[id]) && classes[cls].passive && defaultSpec(cls) && specs[defaultSpec(cls)].special.cooldown > 0, "no special for " + cls);
  check(new Set(talentOrder).size === talentOrder.length, "two with the same id");
});
test("level 1 has no special, level 2 has exactly one, and nobody ever has two", () => {
  const { world, hero } = specWorld("", {}, 1);
  sturdyFoe(world, hero.x + 60, hero.y);
  useSpecial(world, hero, 1);
  check(!hero.stats.special && hero.specialWait === 0 && hero.act !== "special", "a special at level 1");
  hero.input.attack = true; runFor(world, 1);
  check(world.foes[0].hp < 1e6, "can't attack at level 1");
  for (const cls of classOrder) for (const level of levelsUp(2)) check(heroStats(somebody(cls, { level }), level).special === specs[defaultSpec(cls)].special, "wrong special");
});
test("one point for each level from 3 on, and never more than 18", () => {
  check(levelsUp().map(earnedPoints).join() === "0,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18" && earnedPoints(99) === 18, "points " + levelsUp().map(earnedPoints));
});
test("the Guided plan is allowed at every level, for every special, and spends every point", () => {
  for (const spec of Object.keys(talentLists)) {
    let before = {};
    const { cls } = specs[spec];
    for (const level of levelsUp()) {
      const now = specIdOf(buildAt(level, spec, {}, cls)), ranks = guidedRanks(spec, level), problem = buildProblem(buildAt(level, now, ranks, cls));
      check(!problem && spentPoints(ranks) === earnedPoints(level), `${spec} level ${level}: ${problem || "points left"}`);
      check(Object.keys(before).every((id) => ranks[id] >= before[id]), "a talent went away at level " + level);
      before = ranks;
    }
    check(before[`${spec}-cap`] === 1 && guidedRanks(spec, 15)[`${spec}-cap`] === 1, "no final talent at level 15");
  }
});
test("builds that break a rule are refused, and say why", () => {
  const no = (words, build) => { const why = buildProblem(build); check(why.includes(words), `"${why}" should say "${words}"`); };
  no("Only with", buildAt(20, "protector", { "sentinel-s1": 1 }));
  no("Opens at level 5", buildAt(4, "protector", { "protector-s1": 2, "protector-g2": 1 }));
  no("Needs 1 more point", buildAt(12, "protector", { "protector-s1": 2, "protector-g2": 1 }));
  no("Opens at level 15", buildAt(14, "protector", { "protector-s1": 3, "protector-g1": 3, "protector-s2": 3, "protector-cap": 1 }));
  no("Unknown", buildAt(20, "protector", { constructor: 1 }));
  for (const n of [-1, 0, 4, 1.5, "2", NaN]) no("can't have", buildAt(20, "protector", { "protector-s1": n }));
  no("Too many", buildAt(5, "protector", { "protector-s1": 3, "protector-g1": 1 }));
  no("doesn't fit", buildAt(5, "marksman"));
  no("Only for Rangers", buildAt(20, "protector", { "marksman-g1": 1 }));
  no("doesn't fit", buildAt(1, "protector"));
  // Points in another track don't open a tier here, and points in the same tier don't either.
  no("Needs 3 more points", buildAt(20, "protector", { "protector-s1": 3, "protector-g1": 3, "juggernaut-g2": 1 }));
  no("Needs 3 more points", buildAt(20, "protector", { "protector-g2": 3 }));
});
test("mixing tracks works like the plan's example: 7 points here and 3 there", () => {
  const ranks = { "protector-s1": 3, "protector-g1": 3, "protector-s2": 1, "sentinel-g1": 3 }, build = buildAt(12, "protector", ranks);
  check(!buildProblem(build) && freePoints(build) === 0, buildProblem(build));
  check(talentBonus(build).haste === 9 && talentBonus(build).bastionSeconds === 3, "a talent does nothing");
  const deep = buildAt(20, "protector", { "sentinel-g1": 3, "sentinel-g2": 3, "sentinel-g3": 3 });
  check(!buildProblem(deep) && whyNoMore(deep, "sentinel-cap").includes("Only with"), "nine general points should fit, but not the final talent");
  check(!talentBonus({ ...build, spec: "sentinel" }).bastionSeconds, "a talent for another special still works");
});
test("points can be taken back, but not out from under a lower tier", () => {
  const build = buildAt(8, "protector", { "protector-s1": 3, "protector-s2": 1 });
  check(changeRank(build, "protector-s1", -1).why.includes("lower tiers"), "pulled the floor away");
  const less = changeRank(build, "protector-s2", -1).ranks;
  check(less["protector-s2"] === undefined && changeRank({ ...build, ranks: less }, "protector-s1", -1).ranks["protector-s1"] === 2, "can't take points back");
  check(changeRank(build, "protector-g1", -1).why && changeRank(build, "protector-s1", 1).why === "Full", "went below 0 or above 3");
});
test("random clicking never makes a build that isn't allowed", () => {
  const dice = makeDice(4);
  for (let game = 0; game < 60; game++) {
    const level = 1 + Math.floor(dice() * 20), build = buildAt(level, specIdOf(buildAt(level, guardianSpecs[game % 3])));
    for (let i = 0; i < 80; i++) {
      const { ranks } = changeRank(build, talentOrder[Math.floor(dice() * talentOrder.length)], dice() < 0.75 ? 1 : -1);
      if (ranks) build.ranks = ranks;
      check(!buildProblem(build) && freePoints(build) >= 0, buildProblem(build));
    }
  }
});

test("a hero levels up without opening a menu: the special at 2, all 18 points at 20, and nothing twice", () => {
  const hero = heroAt(1);
  check(hero.guided && hero.spec === "" && !spentPoints(hero.ranks), "level 1 should be empty");
  const pay = (id, xp) => takeReward(hero, { id, pid: hero.id, xp, coins: 0, items: [] });
  const second = pay("a", tune.levels.first);
  check(hero.level === 2 && hero.spec === "protector" && second.learned.special === "protector" && !second.learned.talents.length, "no special at level 2");
  check(pay("a", 9999) === null && hero.level === 2, "paid twice");
  const many = pay("b", xpForLevel(9) - hero.xp); // seven levels at once
  check(hero.level === 9 && spentPoints(hero.ranks) === 7 && many.learned.talents.join() === "protector-g1,protector-s1,protector-s2", "many levels at once: " + many.learned.talents);
  pay("c", 1e6);
  check(hero.level === 20 && spentPoints(hero.ranks) === 18 && !buildProblem(hero), "level 20");
  const again = tidyHero(JSON.parse(JSON.stringify(hero)));
  check(JSON.stringify(again.ranks) === JSON.stringify(hero.ranks) && again.spec === hero.spec && again.rev === hero.rev, "saving changed the build");
});
test("the first room pays enough for the special move, alone and with friends", () => {
  for (const place of biomes) for (let size = 1; size <= 5; size++) for (let seed = 1; seed <= 12; seed++) {
    const world = createWorld({ dungeon: place, seed });
    for (let slot = 0; slot < size; slot++) addHero(world, { ...somebody(), slot });
    enterRoom(world, 0);
    let xp = 0;
    for (let i = 0; i < 6000 && world.phase === "fight"; i++) { stepWorld(world); world.heroes.forEach((h) => { h.hp = h.stats.health; }); [...world.foes].forEach((f) => { if (!f.gone && f.spawning <= 0) popFoe(world, f, world.heroes[0]); }); }
    world.grants.forEach((g) => { if (g.pid === world.heroes[0].person.pid) xp += g.xp || 0; });
    check(xp >= tune.levels.first, `${place} with ${size}: only ${xp} XP`);
  }
});
test("the special you like at level 1 is the one you get, and Guided can switch later for free", () => {
  const hero = heroAt(1);
  wantSpec(hero, "sentinel"); wantSpec(hero, "marksman");
  takeReward(hero, { id: "x", pid: hero.id, xp: xpForLevel(8), coins: 0, items: [] });
  check(hero.spec === "sentinel" && hero.ranks["sentinel-s1"] === 3, "didn't get the Spirit");
  const { xp, coins, rev } = hero;
  check(useBuild(hero, { spec: "juggernaut" }) && hero.guided && hero.ranks["juggernaut-s1"] === 3 && !hero.ranks["sentinel-s1"] && spentPoints(hero.ranks) === 6, "didn't move the points");
  check(hero.xp === xp && hero.coins === coins && hero.rev === rev + 1, "switching cost something");
});
test("picking for yourself keeps your talents, saves points up, and only takes builds that are allowed", () => {
  const hero = heroAt(7), was = { ...hero.ranks };
  check(useBuild(hero, { guided: false, ranks: hero.ranks }) && !hero.guided && JSON.stringify(hero.ranks) === JSON.stringify(was), "lost talents");
  takeReward(hero, { id: "x", pid: hero.id, xp: xpForLevel(9) - hero.xp, coins: 0, items: [] });
  check(freePoints(hero) === 2 && JSON.stringify(hero.ranks) === JSON.stringify(was), "spent points by itself");
  const before = JSON.stringify(hero);
  check(!useBuild(hero, { ranks: { "protector-s1": 9 } }) && !useBuild(hero, { spec: "sentinel", ranks: hero.ranks }) && JSON.stringify(hero) === before, "took a build that isn't allowed");
  check(useBuild(hero, { spec: "sentinel", ranks: {} }) && freePoints(hero) === 7, "an empty build is fine");
  check(useBuild(hero, { guided: true }) && freePoints(hero) === 0 && hero.ranks["sentinel-s1"] === 3, "back to Guided");
});
test("old heroes keep everything, and get a special and talents that fit their level", () => {
  const old = (xp, talent, cls = "guardian") => tidySave({ version: 1, current: "oldhero1", heroes: [{ id: "oldhero1", cls, xp, coins: 77, talent, tier: 1, bag: [{ u: 1, b: "paddedCoat", r: 1, l: 4 }], worn: { armor: 1 }, got: ["a-1"] }] }).heroes[0];
  const oldLevel = (xp) => { let level = 1, total = 0; while (level < 10 && xp >= (total += 120 + 200 * (level - 1))) level++; return level; }; // how it used to work
  for (let xp = 0; xp < 20000; xp += 37) { const h = old(xp, -1); check(h.level >= oldLevel(xp) && h.xp === xp && !buildProblem(h) && freePoints(h) === 0, `${xp} XP was level ${oldLevel(xp)} and is now ${h.level}`); }
  check([0, 1, 2].map((t) => old(3000, t).spec).join() === "protector,juggernaut,sentinel", "the old talent should pick the special");
  const h = old(8280, 1), r = old(8280, 1, "ranger");
  check(h.coins === 77 && h.bag.length === 1 && h.worn.armor === 1 && h.tier === 1 && h.got.length === 1 && h.guided, "lost something");
  check(r.spec === "marksman" && freePoints(r) === 0 && old(8280, 0, "elementalist").spec === "frostweaver" && old(0, -1, "elementalist").want === "pyromancer", "old Rangers and Elementalists should get the special that is most like theirs");
  const between = heroAt(8, { cls: "elementalist", guided: false, want: "frost", spec: "frost", ranks: {}, rev: 3 }); // from the version with only Guardian talents
  check(between.spec === "frostweaver" && freePoints(between) === 6 && !buildProblem(between), "saved points should still be there");
});
test("strange builds in a save or a message are mended, and the points come back", () => {
  for (const ranks of [null, 5, [], "x", { "protector-s1": 99 }, { "protector-cap": 1 }, { __proto__: 1 }, { constructor: 3, "nope-s1": 2 }, { "protector-s1": -4 }, { "sentinel-s1": 3 }]) for (const spec of ["protector", "marksman", "constructor", 7, null]) {
    const h = heroAt(6, { guided: false, spec, ranks }), p = cleanPerson({ pid: "sneaky123", cls: "guardian", level: 6, spec, ranks, rev: -5 });
    check(!buildProblem(h) && !buildProblem(p) && h.spec === "protector" && p.rev === 0, JSON.stringify([spec, ranks, h.ranks, p.ranks]));
  }
  check(heroAt(6, { guided: false, spec: "protector", ranks: { "sentinel-s1": 3 } }).mended && !heroAt(6, { guided: false, spec: "protector", ranks: { "protector-s1": 3 } }).mended, "should say that something changed");
});

test("Bastion protects whoever stands inside, ends by itself, and a hero only has one", () => {
  const { world, hero } = specWorld("protector", {}, 5, ["guardian", "ranger"]), friend = world.heroes[1];
  friend.x = hero.x + 60; friend.y = hero.y;
  useSpecial(world, hero);
  const hurt = () => { friend.hp = friend.stats.health; friend.sinceHurt = 9; hurtHero(world, friend, 40, 0, 0); return friend.stats.health - friend.hp; };
  const inside = hurt(); friend.x = hero.x + 400; const outside = hurt();
  check(inside === 30 && outside === 40, `inside ${inside}, outside ${outside}`);
  check(hero.specialWait > 30, "no rest");
  hero.specialWait = 0; useSpecial(world, hero);
  check(world.zones.filter((z) => z.kind === "bastion").length === 1, "two circles");
  runFor(world, 7); check(world.zones.length === 1, "ended too soon");
  runFor(world, 1.5); check(!world.zones.length, "never ended");
});
test("every Protector talent does its job", () => {
  const plain = specWorld("protector").hero.stats, circle = (ranks) => { const { world, hero } = specWorld("protector", ranks); useSpecial(world, hero); return { world, hero, zone: world.zones[0] }; };
  check(Math.abs(specWorld("protector", { "protector-g1": 3 }).hero.stats.health / plain.health - 1.09) < 0.01, "Steady Ground");
  check(circle({ "protector-s1": 3 }).zone.total === 11, "Long Watch");
  check(Math.abs(circle({ "protector-s2": 3 }).zone.r - 195) < 0.1, "Wide Sanctuary");
  const heal = circle({ "protector-s3": 3 }); heal.hero.hp = 10; runFor(heal.world, 8);
  const got = (heal.hero.hp - 10) / heal.hero.stats.health;
  check(got > 0.085 && got < 0.125, "Healing Light healed " + got);
  const moving = circle({ "protector-cap": 1 }), still = circle({});
  for (const c of [moving, still]) { c.hero.x += 200; runFor(c.world, 0.1); }
  check(farApart(moving.zone, moving.hero) < 1 && farApart(still.zone, still.hero) > 150, "Moving Fortress");
  const shield = (ranks) => { const { world, hero } = specWorld("protector", ranks); hurtHero(world, hero, 5, 0, 0); return hero.shield / hero.stats.health; };
  check(Math.abs(shield({}) - 0.08) < 0.001 && Math.abs(shield({ "protector-g3": 3 }) - 0.092) < 0.001, "Iron Reflex");
  const { world, hero } = specWorld("protector", { "protector-g2": 3 }, 20, ["guardian", "ranger"]), friend = world.heroes[1];
  friend.x = hero.x + 40; friend.y = hero.y; fallDown(world, friend); hero.input.help = true; runFor(world, 3.3);
  check(friend.state === "up" && Math.abs(friend.shield / friend.stats.health - 0.09) < 0.001 && hero.shield > 0, "Rescue Guard");
});
test("Steadfast soaks up a hit, needs a rest, and shields never grow past the limit", () => {
  const { world, hero } = specWorld("", {}, 1);
  hurtHero(world, hero, 20, 0, 0);
  const shield = Math.ceil(hero.shield), before = hero.hp;
  check(shield === 12, "shield " + shield);
  hero.sinceHurt = 9; hurtHero(world, hero, 5, 0, 0);
  check(hero.hp === before && hero.shield > 0, "the shield didn't help");
  hero.sinceHurt = 9; hurtHero(world, hero, 30, 0, 0);
  check(hero.hp === before - 30 + 7 && hero.shield === 0, `lost ${before - hero.hp}`);
  runFor(world, 11); hero.sinceHurt = 9; hurtHero(world, hero, 5, 0, 0);
  check(hero.shield > 0, "didn't come back after its rest");
  runFor(world, 3.2); check(hero.shield === 0, "never ran out");
  for (let i = 0; i < 9; i++) giveShield(world, hero, 0.2, 5);
  check(hero.shield <= hero.stats.health * tune.hero.mostShield, "too much shield");
});
test("Seismic Slam hurts and wobbles, but champions and bosses don't wobble", () => {
  const { world, hero } = specWorld("juggernaut", {}, 2);
  const near = sturdyFoe(world, hero.x + 90, hero.y), far = sturdyFoe(world, hero.x + 420, hero.y), champion = sturdyFoe(world, hero.x + 110, hero.y + 60, "champion"), king = sturdyFoe(world, hero.x + 130, hero.y - 80, "mudwhump");
  useSpecial(world, hero, 0.3);
  check(near.hp < 1e6 && near.stun > 0 && far.hp === 1e6, "the Slam missed");
  check(champion.hp < 1e6 && king.hp < 1e6 && !champion.stun && !king.stun, "stopped a champion");
  const expected = 1.8 * (15 / 0.55) * hero.stats.damage;
  check(Math.abs(1e6 - near.hp - expected) < 0.1, `did ${1e6 - near.hp}, expected ${expected}`);
});
test("every Juggernaut talent does its job", () => {
  const slam = (ranks, seconds = 0.6, x = 90, y = 0) => { const { world, hero } = specWorld("juggernaut", ranks), foe = sturdyFoe(world, hero.x + 90, hero.y), other = sturdyFoe(world, hero.x + x, hero.y + y); foe.about = other.about = { ...foe.about, heavy: 0 }; useSpecial(world, hero, seconds); return [1e6 - foe.hp, 1e6 - other.hp, hero, world]; }, [plain] = slam({});
  check(Math.abs(slam({ "juggernaut-s1": 3 })[0] / plain - 1.36) < 0.01, "Deep Impact");
  check(!slam({}, 0.6, 90 + 165)[1] && slam({ "juggernaut-s2": 3 }, 0.6, 90 + 165)[1] > 0, "Broad Shockwave");
  check(Math.abs(slam({ "juggernaut-s3": 3 }, 2)[0] / plain - (1.8 + 0.45) / 1.8) < 0.01, "Aftershock");
  const crack = slam({ "juggernaut-cap": 1 }, 0.6, 90 + 165, 113);
  check(!slam({}, 0.6, 90 + 165, 113)[1] && crack[1] > 0 && Math.abs(crack[0] / plain - 1) < 0.35, "Fault Line " + crack.slice(0, 2));
  const swing = (ranks, kind = "dummy", after = false) => { const { world, hero } = specWorld("juggernaut", ranks), foe = sturdyFoe(world, hero.x + 60, hero.y, kind); foe.stun = 9; if (after) hero.afterSpecial = 4; hero.input.attack = true; runFor(world, 0.3); return 1e6 - foe.hp; };
  check(Math.abs(swing({ "juggernaut-g1": 3 }) / swing({}) - 1.12) < 0.001, "Heavy Footing");
  check(Math.abs(swing({ "juggernaut-g2": 3 }, "shieldbearer") / swing({}, "shieldbearer") - 1.18) < 0.001 && swing({ "juggernaut-g2": 3 }) === swing({}), "Armor Breaker");
  check(Math.abs(swing({ "juggernaut-g3": 3 }, "dummy", true) / swing({}) - 1.18) < 0.001 && swing({ "juggernaut-g3": 3 }) === swing({}), "Recovery Window");
});
test("the Avenging Spirit fights by itself, monsters look at it first, and it goes away", () => {
  const { world, hero } = specWorld("sentinel", {}, 2), foe = sturdyFoe(world, hero.x + 180, hero.y, "goblin");
  useSpecial(world, hero, 0.5);
  check(world.allies.length === 1 && foe.target === world.allies[0].slot, "the goblin didn't look at the ghost");
  runFor(world, 7); hero.hp = hero.stats.health;
  const hits = (1e6 - foe.hp) / (0.5 * hero.stats.punch * hero.stats.damage);
  check(hits > 4 && hits < 9, "hit " + hits.toFixed(1) + " times");
  check(foe.target === hero.slot, "still looks at the ghost");
  check(readFrame(JSON.parse(JSON.stringify(packFrame(world)))).allies[0].owner === 0, "friends can't see it");
  runFor(world, 3); check(!world.allies.length, "never left");
  hero.specialWait = 0; useSpecial(world, hero); hero.specialWait = 0; useSpecial(world, hero);
  check(world.allies.length === 1, "two ghosts");
  enterRoom(world, 0); check(!world.allies.length && !world.zones.length, "came along to the next room");
});
test("every Sentinel talent does its job", () => {
  const call = (ranks) => { const w = specWorld("sentinel", ranks); useSpecial(w.world, w.hero, 0.4); return { ...w, ally: w.world.allies[0] }; }, plain = specWorld("sentinel").hero.stats;
  check(Math.abs(plain.hurry / specWorld("sentinel", { "sentinel-g1": 3 }).hero.stats.hurry - 1.09) < 0.001, "Quick Guard");
  check(call({ "sentinel-s1": 3 }).ally.total === 12, "Lasting Oath");
  check(Math.abs(helpSpeed(specWorld("sentinel", { "sentinel-g2": 3 }).hero) - 1.12) < 0.001, "Stand Together");
  check(Math.abs(call({ "sentinel-s2": 3 }).hero.shield / call({}).hero.stats.health - 0.09) < 0.001, "Spirit Shield");
  const fast = call({ "sentinel-g3": 3 }), slow = call({});
  runFor(fast.world, 0.2); runFor(slow.world, 0.2);
  check(Math.abs(paceOf(fast.hero) / paceOf(slow.hero) - 1.12) < 0.001, "Courageous"); runFor(fast.world, 4); check(paceOf(fast.hero) === paceOf(slow.hero), "Courageous never ends");
  const damage = (ranks) => { const w = call(ranks), foe = sturdyFoe(w.world, w.ally.x + 60, w.ally.y); runFor(w.world, 1); return 1e6 - foe.hp; };
  check(Math.abs(damage({ "sentinel-s3": 3 }) / damage({}) - 1.36) < 0.01, "Vengeful Edge");
  const shots = (ranks) => { const w = call(ranks); let ouch = 0; for (let i = 0; i < 2; i++) { w.world.shots.push({ id: 900 + i, kind: "bone", foe: true, x: w.hero.x + 200, y: w.hero.y, angle: Math.PI, speed: 400, left: 2, damage: 10, wide: 10 }); w.hero.sinceHurt = 9; w.world.news = []; runFor(w.world, 0.9); ouch += w.world.news.filter((n) => n.type === "ouch" || n.type === "soak").length; } return ouch; };
  check(shots({}) === 2 && shots({ "sentinel-cap": 1 }) === 1, "Oathkeeper should stop one shot, not both");
});
test("the special only gets ready during a fight, starts ready, and can't be wasted in a safe room", () => {
  const { world, hero } = specWorld("juggernaut", {}, 5);
  useSpecial(world, hero); const wait = hero.specialWait;
  world.phase = "clear"; runFor(world, 5); check(hero.specialWait === wait, "got ready in a safe room");
  enterRoom(world, 0); check(hero.specialWait === wait, "a new room made it ready");
  fallDown(world, hero); getUp(world, hero); check(hero.specialWait === wait, "falling down made it ready");
  runFor(world, 5); check(Math.abs(wait - hero.specialWait - 5) < 0.1, "didn't get ready in a fight");
  hero.specialWait = 0; world.phase = "clear"; useSpecial(world, hero); check(hero.specialWait === 0 && !hero.act, "wasted it");
  const fast = specWorld("juggernaut", {}, 5); fast.hero.person.worn = ["echoRing", "brassWhistle", "owlStaff", "stonebreaker", "lifebinder", "bunnySlippers"].map((b) => ({ b, r: items[b].effect ? 4 : 2, l: 10, up: 5 })); fast.world.boons.push("quick"); freshenStats(fast.world, fast.hero);
  check(Math.abs(fast.hero.stats.cooldown - 0.6) < 0.001, "too fast: " + fast.hero.stats.cooldown);
});

test("a new level waits for the end of the fight, and then everything starts together", () => {
  const hero = heroAt(1), host = createHost({ person: personOf(hero), dungeon: "keep" });
  host.start();
  const me = () => host.world.heroes[0];
  takeReward(hero, { id: "x", pid: hero.id, xp: xpForLevel(4), coins: 0, items: [] });
  host.setPerson(personOf(hero)); host.update(0.1);
  check(me().person.level === 1 && !me().stats.special, "changed in the middle of a fight");
  changePhase(host.world, "clear"); host.update(0.1);
  check(me().person.level === 4 && me().stats.special === specs.protector.special && me().stats.bonus.bastionSeconds === 2, "didn't start after the fight");
  check(!host.world.zones.length && me().specialWait === 0, "leveling up used the special");
});
test("in a dungeon nobody can switch the special or move points, but the change counts back in town", async () => {
  const { net, host, guests: [guest], all } = await friends(2, {}, "keep"), hero = heroAt(8, { id: "guesthero1" }), seat = host.seats[1];
  guest.setPerson({ ...personOf(hero), pid: "guesthero1" });
  // The pretend friend is a Ranger, and nobody can change class in a dungeon. In town it's fine.
  ticking(net, all, 0.5); check(seat.person.cls === "guardian" && seat.person.spec === "protector", "town");
  host.start(); ticking(net, all, 0.5);
  useBuild(hero, { spec: "sentinel" }); guest.setPerson(personOf(hero)); ticking(net, all, 0.5);
  changePhase(host.world, "clear"); ticking(net, all, 0.2);
  check(seat.person.spec === "protector" && seat.person.ranks["protector-s1"] === 3, "switched in a dungeon");
  takeReward(hero, { id: "x", pid: hero.id, xp: 5000, coins: 0, items: [] }); guest.setPerson(personOf(hero)); ticking(net, all, 0.5);
  check(seat.person.level === hero.level && seat.person.spec === "protector" && !buildProblem(seat.person), "a level up shouldn't bring the switch along");
  host.endRun(false); ticking(net, all, 0.5);
  check(seat.person.spec === "sentinel" && guest.seats[1].person.spec === "sentinel" && host.world.heroes[1].stats.special.kind === "spirit", "the switch got lost");
});
test("old messages about a build change nothing, and five phones agree about everybody's special", async () => {
  const { net, host, guests, all } = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep");
  const heroes = guests.map((g, i) => heroAt(6 + i, { id: g.person.pid, want: guardianSpecs[i % 3] })), old = personOf(heroes[0]);
  guests.forEach((g, i) => g.setPerson(personOf(heroes[i]))); ticking(net, all, 1);
  useBuild(heroes[0], { spec: "juggernaut" }); guests[0].setPerson(personOf(heroes[0])); ticking(net, all, 1);
  host.changePerson(host.seats[1], old); // arrives late
  check(host.seats[1].person.spec === "juggernaut", "an old message won");
  for (const s of all) check(JSON.stringify(s.seats.map((x) => [x.person.spec, x.person.ranks])) === JSON.stringify(host.seats.map((x) => [x.person.spec, x.person.ranks])), "a phone sees something else");
  host.start(); ticking(net, all, 1);
  guests.forEach((g) => { g.input.specials++; }); ticking(net, all, 1.2);
  const view = guests[3].getView();
  check(view.allies.length === host.world.allies.length && view.zones.filter((z) => z.kind === "bastion").length === host.world.zones.filter((z) => z.kind === "bastion").length && host.world.zones.some((z) => z.kind === "bastion"), "a phone can't see a special");
  check(host.world.heroes.slice(1).every((h) => h.specialWait > 0), "a tap got lost");
});
test("robots play with every special and finish, alone and with five of the same", () => {
  const words = [];
  for (const spec of Object.keys(talentLists)) for (const size of [1, 5]) {
    const { cls } = specs[spec];
    const heroes = Array.from({ length: size }, (_, i) => heroAt(4, { id: "robothero" + i, cls, want: spec })), run = robotRun(Array(size).fill(cls), { seed: 7, heroes });
    check(run.won, `${spec} with ${size} lost`);
    check(heroes.every((h) => h.level === heroes[0].level && h.spec === spec && !buildProblem(h) && freePoints(h) === 0), "a robot's build is wrong");
    words.push(`${specs[spec].name} x${size}: level ${heroes[0].level}`);
  }
  return words.join(", ");
});

// ----- Rangers and Elementalists -----
// Use a special on some scarecrows, wait, and say how much each one got hurt, in P (one second of normal attacks).
function castOn(spec, ranks, spots, seconds, kind = "dummy") {
  const w = specWorld(spec, ranks), foes = spots.map(([x, y]) => sturdyFoe(w.world, w.hero.x + x, w.hero.y + y, kind));
  foes.forEach((f) => { f.about = { ...f.about, heavy: 0 }; });
  useSpecial(w.world, w.hero, seconds);
  const unit = w.hero.stats.punch * w.hero.stats.damage;
  return { ...w, foes, hurt: foes.map((f) => (1e6 - f.hp) / unit) };
}
const about_ = (a, b, near = 0.02) => Math.abs(a - b) < near;
const boltAt = (spec, ranks, set = () => {}, x = 200) => { // one normal attack, in percent of a plain one
  const w = specWorld(spec, ranks), foe = sturdyFoe(w.world, w.hero.x + x, w.hero.y);
  set(w, foe); w.hero.input.attack = true; runFor(w.world, 0.15); w.hero.input.attack = false; runFor(w.world, 0.6);
  return Math.round((1e6 - foe.hp) / (w.hero.stats.attack.damage * w.hero.stats.damage) * 100);
};
test("a special that needs a monster isn't wasted when nobody is close", () => {
  for (const spec of ["marksman", "tracker", "pyromancer", "frostweaver", "stormcaller"]) {
    const { world, hero } = specWorld(spec); let said = false;
    hero.input.specials++; for (let i = 0; i < 20; i++) { stepWorld(world); said = said || world.news.some((n) => n.type === "nobody"); world.news = []; }
    check(said && hero.specialWait === 0 && !world.zones.length && !world.allies.length, spec + " got wasted");
    sturdyFoe(world, hero.x + 150, hero.y); useSpecial(world, hero, 0.5); check(hero.specialWait > 20, spec + " didn't start");
  }
});
test("Keen Eye marks every fourth monster you hit, for one Ranger only", () => {
  const { world, hero } = specWorld("", {}, 1, ["ranger", "ranger"]), foe = sturdyFoe(world, hero.x + 200, hero.y);
  hero.input.attack = true; let hits = 0;
  while (!hero.mark && hits < 200) { runFor(world, 0.05); hits++; }
  check(hero.hitCount === 4 && isMarked(hero, foe) && !isMarked(world.heroes[1], foe), "marked after " + hero.hitCount);
  check(attackMore(world, hero, foe) === 1.1 && attackMore(world, world.heroes[1], foe) === 1, "the mark does nothing, or helps everybody");
  check(readFrame(JSON.parse(JSON.stringify(packFrame(world)))).foes[0].mood & 32, "you can't see the mark");
  hero.input.attack = false; runFor(world, 3.5); check(!hero.mark, "the mark never leaves");
});
test("Arcane Pulse bursts on every fourth hit, and its burst doesn't count as a hit", () => {
  const { world, hero } = specWorld("", {}, 1, ["elementalist"]), foe = sturdyFoe(world, hero.x + 200, hero.y), beside = sturdyFoe(world, hero.x + 200, hero.y + 88);
  foe.about = beside.about = { ...foe.about, heavy: 0 };
  hero.input.attack = true; while (hero.hitCount < 3) runFor(world, 0.05);
  check(beside.hp === 1e6, "too early"); while (hero.hitCount < 4) runFor(world, 0.05);
  check(about_(1e6 - beside.hp, 0.35 * hero.stats.punch, 0.1) && hero.hitCount === 4, "did " + (1e6 - beside.hp));
});
test("Arrow Storm finds the crowd, and every Marksman talent does its job", () => {
  const crowd = [[330, 0], [350, 60], [300, 50], [90, -90]], plain = castOn("marksman", {}, crowd, 4);
  check(plain.hurt.slice(0, 3).every((h) => about_(h, 1.95)) && plain.hurt[3] === 0, "storm " + plain.hurt);
  check(about_(castOn("marksman", { "marksman-s1": 3 }, crowd, 4).hurt[0], 1.95 * 1.36), "Heavy Volley");
  check(about_(castOn("marksman", { "marksman-s3": 3 }, crowd, 5).hurt[0], 1.95 + 0.6), "Lingering Rain");
  const wide = [[200, 0], [200, 178]]; check(!castOn("marksman", {}, wide, 4).hurt[1] && castOn("marksman", { "marksman-s2": 3 }, wide, 4).hurt[1] > 0, "Wide Pattern");
  const seek = castOn("marksman", { "marksman-cap": 1 }, [...crowd, [330, 230]], 4); check(about_(seek.hurt[4], 0.8) || about_(seek.hurt[3], 0.8), "Seeking Rain " + seek.hurt); check(about_(seek.hurt[0], 1.95), "hit twice");
  check(about_(specWorld("marksman").hero.stats.hurry / specWorld("marksman", { "marksman-g1": 3 }).hero.stats.hurry, 1.09), "Quick Nock");
  check(about_(specWorld("marksman", { "marksman-g2": 3 }).hero.stats.attack.range, 390 * 1.12), "Longshot");
  const marked = ({ hero }, foe) => { markFoe(null, hero, foe); hero.mark.fresh = false; };
  check(boltAt("marksman", {}, marked) === 110 && boltAt("marksman", { "marksman-g3": 3 }, marked) === 122, "Focused Aim");
});
test("the Hunting Hawk hunts by itself, and every Tracker talent does its job", () => {
  const spot = [[230, 0]], plain = castOn("tracker", {}, spot, 10.5);
  check(plain.hurt[0] > 0.45 * 7 && plain.hurt[0] < 0.45 * 10.5 && !plain.world.allies.length, "hawk did " + plain.hurt);
  check(about_(castOn("tracker", { "tracker-s2": 3 }, spot, 10.5).hurt[0] / plain.hurt[0], 1.3), "Raking Talons");
  check(castOn("tracker", { "tracker-s1": 3 }, spot, 12).world.allies.length === 1 && !castOn("tracker", {}, spot, 12).world.allies.length, "Extended Hunt");
  check(about_(specWorld("tracker", { "tracker-g1": 3 }).hero.stats.speed / specWorld("tracker").hero.stats.speed, 1.06), "Light Step");
  const mark = specWorld("tracker", { "tracker-g2": 3 }), foe = sturdyFoe(mark.world, mark.hero.x + 200, mark.hero.y); markFoe(mark.world, mark.hero, foe); check(mark.hero.mark.left === 4.5, "Trail Marks");
  const fresh = (w, f) => markFoe(w.world, w.hero, f);
  check(boltAt("tracker", { "tracker-g3": 3 }, fresh) === 170 && boltAt("tracker", {}, fresh) === 110, "Hunter's Instinct");
  const team = (ranks) => { const w = specWorld("tracker", ranks), f = sturdyFoe(w.world, w.hero.x + 150, w.hero.y); useSpecial(w.world, w.hero, 0.2); w.hero.mark = { foe: f, left: 99 }; runFor(w.world, 5); return 1e6 - f.hp; };
  check(about_(team({ "tracker-s3": 3 }) / team({}), 1.24), "Tag Team");
  const relay = (ranks) => { const w = specWorld("tracker", ranks), [a, b, c] = [[150, 0], [180, 200], [150, -260]].map(([x, y]) => sturdyFoe(w.world, w.hero.x + x, w.hero.y + y)); useSpecial(w.world, w.hero, 1); popFoe(w.world, a, w.hero); runFor(w.world, 0.6); const first = (1e6 - b.hp) / w.hero.stats.punch / w.hero.stats.damage, marked = isMarked(w.hero, b); popFoe(w.world, b, w.hero); runFor(w.world, 0.3); return { first, marked, again: !!w.world.allies[0].diving, dives: w.world.allies[0].dives }; };
  const dive = relay({ "tracker-cap": 1 }), none = relay({});
  check(about_(dive.first, 0.9) && dive.marked && !dive.again && !dive.dives && !none.marked, "Relay Hunt " + JSON.stringify([dive, none]));
});
test("Explosive Traps wait, go boom once, and every Trapper talent does its job", () => {
  const w = specWorld("trapper"); useSpecial(w.world, w.hero);
  check(w.world.zones.length === 3, "not three traps"); w.hero.specialWait = 0; useSpecial(w.world, w.hero); check(w.world.zones.length === 3, "more than three traps");
  const walker = sturdyFoe(w.world, w.world.zones[0].x, w.world.zones[0].y); runFor(w.world, 0.3);
  const unit = w.hero.stats.punch * w.hero.stats.damage; check((1e6 - walker.hp) / unit > 1 && w.world.zones.length < 3, "no boom");
  runFor(w.world, 9); check(!w.world.zones.length, "old traps should go away");
  const one = castOn("trapper", {}, [[100, 0]], 2), hot = castOn("trapper", { "trapper-s1": 3 }, [[100, 0]], 2); check(about_(hot.hurt[0] / one.hurt[0], 1.36), "Hot Charge " + one.hurt + " " + hot.hurt);
  for (const ranks of [{}, { "trapper-cap": 1 }]) { const big = castOn("trapper", ranks, [[60, 0]], 3, "mudwhump"); check(big.hurt[0] > 1 && big.hurt[0] < 2.3, "too many booms for one: " + big.hurt); }
  const four = specWorld("trapper", { "trapper-cap": 1 }); useSpecial(four.world, four.hero); check(four.world.zones.length === 4, "not four");
  const at = four.world.zones[1]; sturdyFoe(four.world, at.x, at.y + 20).about = { ...monsters.dummy, heavy: 0 }; runFor(four.world, 0.6); check(four.world.zones.length <= 2, "Chain Traps: still " + four.world.zones.length);
  const slowed = castOn("trapper", { "trapper-s2": 3 }, [[100, 0]], 0.9); check(about_(slowOf(slowed.foes[0]), 0.3) && !slowOf(castOn("trapper", {}, [[100, 0]], 0.9).foes[0]), "Tripwire");
  const late = (ranks) => { const x = specWorld("trapper", ranks); useSpecial(x.world, x.hero, 10); return x.world.zones.length; }; check(late({ "trapper-s3": 3 }) === 3 && !late({}), "Extended Fuse");
  check(boltAt("trapper", { "trapper-g1": 3 }) === 100 && about_(specWorld("trapper", { "trapper-g1": 3 }).hero.stats.attack.damage, 11.5 * 1.12 * tune.weapons.far), "Piercing Shot");
  check(boltAt("trapper", { "trapper-g2": 3 }) === 109 && boltAt("trapper", { "trapper-g2": 3 }, () => {}, 80) === 100, "Vantage Point");
  check(about_(paceOf(castOn("trapper", { "trapper-g3": 3 }, [[250, 0]], 1).hero) / paceOf(castOn("trapper", {}, [[250, 0]], 1).hero), 1.12), "Retreat Plan");
});
test("Meteor Strike falls, burns, and every Pyromancer talent does its job", () => {
  const spot = [[250, 0]], soon = castOn("pyromancer", {}, spot, 0.8), plain = castOn("pyromancer", {}, spot, 6);
  check(!soon.hurt[0] && soon.world.zones[0].kind === "meteor" && about_(plain.hurt[0], 2 + 4 * 0.25) && !plain.world.zones.length, "meteor " + plain.hurt);
  check(about_(castOn("pyromancer", { "pyromancer-s1": 3 }, spot, 6).hurt[0], 2 * 1.36 + 1), "Hot Core");
  check(about_(castOn("pyromancer", { "pyromancer-s2": 3 }, spot, 9).hurt[0], 2 + 7 * 0.25), "Ember Field");
  check(about_(castOn("pyromancer", { "pyromancer-s3": 3 }, spot, 6).hurt[0], 2 + 1.36), "Scorched Ground");
  const pieces = castOn("pyromancer", { "pyromancer-cap": 1 }, spot, 1.6); check(pieces.world.zones.length === 3, "no fragments");
  check(about_(castOn("pyromancer", { "pyromancer-cap": 1 }, spot, 6).hurt[0], 3), "two fires burned the same monster at once");
  check(about_(specWorld("pyromancer", { "pyromancer-g1": 3 }).hero.stats.attack.damage, 14 * 1.12 * tune.weapons.far), "Spellforce");
  const lit = (w) => { w.hero.ignited = true; }; check(boltAt("pyromancer", { "pyromancer-g3": 3 }, lit) === 250 && boltAt("pyromancer", {}, lit) === 100, "Ignition");
  const pulse = (ranks) => { const w = specWorld("pyromancer", ranks), f = sturdyFoe(w.world, w.hero.x + 100, w.hero.y); w.hero.hitCount = 4; passiveLands(w.world, w.hero, f); return 1e6 - f.hp; };
  check(about_(pulse({ "pyromancer-g2": 3 }) / pulse({}), 1.3), "Lingering Sparks");
});
test("Blizzard slows monsters but not friends, and every Frostweaver talent does its job", () => {
  const spot = [[250, 0]], plain = castOn("frostweaver", {}, spot, 8), during = castOn("frostweaver", {}, spot, 2);
  check(about_(plain.hurt[0], 7 * 0.35) && !plain.world.zones.length && about_(slowOf(during.foes[0]), 0.25), "blizzard " + plain.hurt);
  check(about_(slowOf(castOn("frostweaver", {}, spot, 2, "mudwhump").foes[0]), 0.125), "bosses should feel half");
  const { hero } = during, pace = paceOf(hero); Object.assign(hero, { x: during.world.zones[0].x, y: during.world.zones[0].y }); runFor(during.world, 0.5); check(paceOf(hero) === pace, "slowed a friend");
  check(about_(castOn("frostweaver", { "frostweaver-s1": 3 }, spot, 8).hurt[0], 7 * 0.35 * 1.3), "Deep Winter");
  check(about_(castOn("frostweaver", { "frostweaver-s2": 3 }, spot, 11).hurt[0], 10 * 0.35), "Long Winter");
  check(about_(slowOf(castOn("frostweaver", { "frostweaver-s3": 3 }, spot, 2).foes[0]), 0.4), "Biting Cold");
  const ice = castOn("frostweaver", { "frostweaver-cap": 1 }, spot, 2.6); check(ice.foes[0].freeze > 0, "didn't freeze"); check(about_(castOn("frostweaver", { "frostweaver-cap": 1 }, spot, 8).hurt[0], 7 * 0.35 + 0.9), "Icebreaker should burst once");
  const king = castOn("frostweaver", { "frostweaver-cap": 1 }, spot, 2.6, "mudwhump"); check(!king.foes[0].freeze, "froze a king");
  check(about_(specWorld("frostweaver", { "frostweaver-g1": 3 }).hero.stats.health / specWorld("frostweaver").hero.stats.health, 1.09), "Cool Head");
  check(about_(paceOf(castOn("frostweaver", { "frostweaver-g2": 3 }, spot, 1).hero) / paceOf(castOn("frostweaver", {}, spot, 1).hero), 1.12), "Frost Step");
  const cold = (w, f) => coolFoe(f, 0.25, 5); check(boltAt("frostweaver", { "frostweaver-g3": 3 }, cold) === 115 && boltAt("frostweaver", { "frostweaver-g3": 3 }) === 100, "Crystal Edge");
});
test("Chain Lightning never hits the same monster twice, and every Stormcaller talent does its job", () => {
  const row = [[150, 0], [270, 0], [390, 0], [510, 0], [630, 0], [750, 0]], plain = castOn("stormcaller", {}, row, 1.8);
  check(about_(plain.hurt[0], 1.6) && plain.hurt.slice(1, 5).every((h) => about_(h, 1.12)) && !plain.hurt[5], "chain " + plain.hurt);
  check(about_(castOn("stormcaller", {}, [[200, 0]], 1.8).hurt[0], 2.1), "alone");
  check(about_(castOn("stormcaller", { "stormcaller-s1": 3 }, row, 1.8).hurt[1], 1.12 * 1.36), "High Voltage");
  const far = [[150, 0], [150, 260]]; check(!castOn("stormcaller", {}, far, 1.8).hurt[1] && castOn("stormcaller", { "stormcaller-s2": 3 }, far, 1.8).hurt[1] > 1, "Long Arc");
  check(about_(castOn("stormcaller", { "stormcaller-s3": 3 }, [[200, 0]], 1.8).hurt[0], 2.55), "Focused Current");
  check(about_(castOn("stormcaller", { "stormcaller-cap": 1 }, [[200, 0]], 1.8).hurt[0], 3), "Storm Seed");
  const pulse = (ranks) => { const w = specWorld("stormcaller", ranks), f = sturdyFoe(w.world, w.hero.x + 100, w.hero.y), g = sturdyFoe(w.world, w.hero.x + 100, w.hero.y + 78 + monsters.dummy.radius); w.hero.hitCount = 4; passiveLands(w.world, w.hero, f); return 1e6 - g.hp; };
  check(!pulse({}) && pulse({ "stormcaller-g2": 3 }) > 0, "Static Charge");
  check(about_(specWorld("stormcaller").hero.stats.hurry / specWorld("stormcaller", { "stormcaller-g1": 3 }).hero.stats.hurry, 1.09), "Quick Casting");
  const surge = (ranks) => { const w = specWorld("stormcaller", ranks); w.hero.afterSpecial = 4; startSwing(w.world, w.hero); return w.hero.attackWait; }; check(about_(surge({}) / surge({ "stormcaller-g3": 3 }), 1.12), "Surge");
});
test("five phones see every new special, and nothing is left in the next room", () => {
  const { world } = specWorld("marksman", {}, 10, ["ranger", "ranger", "ranger", "elementalist", "elementalist"]);
  ["marksman", "tracker", "trapper", "pyromancer", "frostweaver"].forEach((spec, i) => { world.heroes[i].person.spec = spec; world.heroes[i].person.ranks = guidedRanks(spec, 10); freshenStats(world, world.heroes[i]); });
  world.heroes.forEach((h, i) => Object.assign(h, { x: 200, y: 300 + i * 30 }));
  for (let i = 0; i < 6; i++) sturdyFoe(world, 400 + i * 30, 320 + (i % 3) * 40);
  world.heroes.forEach((h) => { h.input.specials++; }); const seen = new Set();
  for (let i = 0; i < 90; i++) { stepWorld(world); world.news = []; const frame = readFrame(JSON.parse(JSON.stringify(packFrame(world)))); check(frame, "a phone can't read this"); frame.zones.forEach((z) => seen.add(z.kind)); frame.allies.forEach((a) => seen.add(a.kind)); }
  for (const kind of ["storm", "trap", "meteor", "flame", "blizzard", "hawk"]) check(seen.has(kind), "nobody saw the " + kind);
  world.heroes[0].mark = { foe: world.foes[0], left: 3 }; enterRoom(world, 0);
  check(!world.zones.length && !world.allies.length && !world.heroes[0].mark, "something came along");
});
