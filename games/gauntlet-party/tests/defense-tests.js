// ===== TESTS FOR DEFENSES: armor, shields and bubbles =====
const armored = monsterOrder.filter((kind) => monsters[kind].armor), shielded = monsterOrder.filter((kind) => monsters[kind].shield), bubblers = monsterOrder.filter((kind) => monsters[kind].cast && monsters[kind].cast.bubble);
const heardOf = (world, type) => world.news.filter((n) => n.type === type).length;
// A monster with exactly this much armor and health
function tinFoe(world, armor, hp, more = {}) {
  const foe = quietFoe(world, "brute", 800, 400);
  foe.about = { ...foe.about, heavy: 0, ...more };
  return Object.assign(foe, { armor, maxArmor: armor, hp, maxHp: hp });
}
// A friend in a bubble, and the Shaman who blew it
function bubbled(hp = 100, kind = "dummy") {
  const world = testWorld(["guardian"]), briar = quietFoe(world, "briar", 900, 400), friend = Object.assign(quietFoe(world, kind, 760, 400), { hp, maxHp: hp });
  Object.assign(world.heroes[0], { x: 200, y: 700, safe: 99 });
  blowBubbles(world, briar);
  return { world, briar, friend };
}

test("defense numbers make sense, and nobody has two defenses at once", () => {
  check(armored.length && shielded.length && bubblers.length, "a kind is missing");
  for (const kind of monsterOrder) check([monsters[kind].armor, monsters[kind].shield, monsters[kind].cast && monsters[kind].cast.bubble].filter(Boolean).length <= 1, kind + " has two defenses");
  for (const kind of armored) { const { part, resist, rest } = defenseOf({ about: monsters[kind] }, "armor"); check(part > 0 && part <= 0.65 && resist > 0 && resist <= 0.5 && rest >= 0.6 && rest <= 1, kind + " has strange armor"); }
  for (const kind of shielded) { const { arc, lets } = defenseOf({ about: monsters[kind] }, "shield"); check(arc < 1.3 && lets >= 0.1 && monsters[kind].turn, kind + " can't be beaten from the front or from behind"); }
  for (const list of [Object.values(weaponKinds).map((k) => k.attack), Object.values(specs).map((s) => s.special), Object.values(hazardKinds)]) for (const { crack } of list) check(crack === undefined || (crack > 1 && crack <= tune.defenses.mostCrack), "strange crack " + crack);
});
test("a hit cracks armor and hurts half, and the next one hurts fully (the numbers from the plan)", () => {
  const world = testWorld(), foe = tinFoe(world, 60, 200);
  hurtFoe(world, foe, 100, {});
  check(foe.armor === 0 && foe.hp === 150, `after one: ${foe.armor} and ${foe.hp}`);
  foe.act = ""; hurtFoe(world, foe, 100, {});
  check(foe.hp === 50, "after two: " + foe.hp);
  const heavy = tinFoe(world, 300, 200); hurtFoe(world, heavy, 100, { crack: 2 });
  check(heavy.armor === 100 && heavy.hp === 150, `a heavy hit: ${heavy.armor} and ${heavy.hp}`);
  const silly = tinFoe(world, 300, 200); hurtFoe(world, silly, 10, { crack: 99 });
  check(silly.armor === 300 - 10 * tune.defenses.mostCrack, "no limit for heavy hits");
  const weak = tinFoe(world, 300, 200); hurtFoe(world, weak, 10, { crack: 0 });
  check(weak.armor === 290, "a hit that can't crack armor");
});
test("nothing, minus, too much and strange hits never break the bars", () => {
  const world = testWorld();
  for (const amount of [0, -50, NaN, undefined]) { const foe = tinFoe(world, 60, 200); hurtFoe(world, foe, amount, {}); check(foe.armor === 60 && foe.hp === 200, amount + " changed something"); }
  const foe = tinFoe(world, 60, 200); world.news = [];
  hurtFoe(world, foe, 9999, {});
  check(foe.armor === 0 && foe.gone && heardOf(world, "armorBreak") === 1 && heardOf(world, "pop") === 1, "a giant hit");
  hurtFoe(world, foe, 9999, {});
  check(heardOf(world, "armorBreak") === 1 && heardOf(world, "pop") === 1, "popped twice");
  const other = tinFoe(world, 60, 200); world.news = [];
  for (let i = 0; i < 5; i++) hurtFoe(world, other, 30, {}); // all in the same moment
  check(heardOf(world, "armorBreak") === 1 && other.armor === 0, "cracked " + heardOf(world, "armorBreak") + " times");
});
test("when armor cracks, the monster stops and rests, but only once, and bosses don't", () => {
  const world = testWorld(["guardian"]), [hero] = world.heroes, foe = tinFoe(world, 60, 5000), { rest } = defenseOf(foe, "armor");
  Object.assign(hero, { x: 740, y: 400, safe: 99 });
  startFoeAttack(world, foe, foe.about.sweep, Math.PI, hero);
  foe.about = { ...foe.about, sweep: { ...foe.about.sweep, stops: "cancel" } }; foe.attack = foe.about.sweep;
  hurtFoe(world, foe, 60, {});
  check(foe.act === "recover" && Math.abs(foe.actLength - rest) < 0.01 && !world.zones.length, "didn't stop");
  let resting = 0;
  runFor(world, 3, () => { foe.wait = Math.max(foe.wait, 0.1); hurtFoe(world, foe, 5, {}); if (foe.act === "recover") resting += tickSeconds; });
  check(resting < rest + 0.1, "rested " + resting);
  for (const more of [{ boss: true }]) { const big = tinFoe(world, 10, 5000, more); startFoeAttack(world, big, big.about.smash, 0, hero); big.about.dizzy = 1; hurtFoe(world, big, 60, {}); check(big.armor === 0 && big.act === "windup", "a boss was stopped"); }
  const sure = tinFoe(world, 10, 5000); startFoeAttack(world, sure, { ...sure.about.smash, aim: 0, stops: "keep" }, 0, hero); hurtFoe(world, sure, 60, {});
  check(sure.armor === 0 && sure.act === "windup", "a locked attack that can't be stopped was stopped");
});
test("fire and other slow hurting never crack armor, and don't sneak past it", () => {
  const world = testWorld(["guardian"]), foe = tinFoe(world, 60, 200);
  hurtFoe(world, foe, 40, { tick: true });
  check(foe.armor === 60 && foe.hp === 180, `a tick: ${foe.armor} and ${foe.hp}`);
  world.news = []; for (let i = 0; i < 4; i++) hurtFoe(world, foe, 20, { tick: true });
  check(foe.armor === 60 && !heardOf(world, "armorBreak"), "ticks cracked it");
  foe.armor = 0; const before = foe.hp; hurtFoe(world, foe, 10, { tick: true });
  check(before - foe.hp === 10, "still softer after the crack");
  // The real ones: a Blizzard, and the Healing Grove's thorns
  for (const [spec, word] of [["frostweaver", "blizzard"], ["lifegiver", "grove"]]) {
    const { world: w, hero } = specWorld(spec), tin = Object.assign(tinFoe(w, 1e5, 1e6), { x: hero.x + 90, y: hero.y });
    check(hero.stats.special.kind === word, spec + " has a different special now");
    useSpecial(w, hero, 5); check(tin.hp < 1e6 && tin.armor === 1e5, word + " cracked armor");
  }
});
test("every class and every weapon can crack armor, and heavy ones are quicker", () => {
  const cracks = {};
  for (const [kind, { cls }] of Object.entries(weaponKinds)) {
    const b = Object.keys(items).find((id) => items[id].kind === kind && !items[id].effect) || Object.keys(items).find((id) => items[id].kind === kind);
    const { world, hero } = weaponWorld(b), foe = tinFoe(world, 1e5, 1e6);
    Object.assign(foe, { x: hero.x + 62, y: hero.y }); hero.target = foe.id; hero.aim = 0;
    swingLands(world, hero, hero.stats.attack); runFor(world, 0.5);
    check(foe.armor < 1e5 && foe.hp < 1e6, `${cls} ${kind} did nothing`);
    cracks[kind] = (1e5 - foe.armor) / ((1e6 - foe.hp) * 2);
  }
  for (const [kind, { attack }] of Object.entries(weaponKinds)) check(Math.abs(cracks[kind] - (attack.crack || 1)) < 0.01 || items[Object.keys(items).find((id) => items[id].kind === kind)].effect, `${kind} cracks ${cracks[kind]}`);
  const swing = (ranks) => { const { world, hero } = specWorld("juggernaut", ranks), foe = tinFoe(world, 1e5, 1e6); Object.assign(foe, { x: hero.x + 60, y: hero.y, stun: 9 }); hero.input.attack = true; runFor(world, 0.3); return [1e5 - foe.armor, 1e6 - foe.hp]; };
  const [more, hurt] = swing({ "juggernaut-g2": 3 }), [plain, same] = swing({});
  check(Math.abs(more / plain - 1.18) < 0.001 && hurt === same, "Armor Breaker doesn't crack armor faster");
  const slam = specWorld("juggernaut"), tin = tinFoe(slam.world, 1e5, 1e6); Object.assign(tin, { x: slam.hero.x + 90, y: slam.hero.y });
  useSpecial(slam.world, slam.hero); check(Math.abs((1e5 - tin.armor) / ((1e6 - tin.hp) * 2) - 2) < 0.01, "Seismic Slam isn't heavy");
  return Object.keys(weaponKinds).length + " weapons";
});
test("a shield looks one way: from the side and behind everything gets through, and splashes don't cheat", () => {
  const hit = (way, more = {}, set = {}) => { const world = testWorld(), foe = Object.assign(quietFoe(world, "shieldbearer", 600, 400), { face: Math.PI, hp: 1000 }, set); hurtFoe(world, foe, 10, { way, ...more }); return Math.round(1000 - foe.hp); };
  const { arc } = defenseOf({ about: monsters.shieldbearer }, "shield");
  check(hit(0) === 2 && hit(arc - 0.05) === 2 && hit(-arc + 0.05) === 2, "the front isn't covered");
  check(hit(arc + 0.05) === 10 && hit(-arc - 0.05) === 10 && hit(Math.PI) === 10, "the side is covered");
  check(hit(0, {}, { stun: 1 }) === 10 && hit(0, {}, { freeze: 1 }) === 10 && hit(0, {}, { act: "recover" }) === 10, "the shield is never down");
  check(hit(0, { breaks: true }) === 10 && hit(0, { blast: true }) === 2, "only hits that say so go through");
  // A spark's splash comes from where it landed
  const world = testWorld(["elementalist"]), [hero] = world.heroes, front = quietFoe(world, "shieldbearer", 600, 400); front.face = Math.PI;
  const splash = (x) => { front.hp = 1000; front.maxHp = 1000; const spot = still(world, x, 400); shotEnds(world, { x, y: 400, kind: "spark", splash: 90, damage: 20, hero, push: 0 }, spot); return Math.round(1000 - front.hp); };
  check(splash(540) === 2 && splash(660) === 10, "splashes don't care about the shield");
});
test("a bubble soaks up hits, pops once, and what is left of the hit gets through", () => {
  const { world, friend } = bubbled(100), size = friend.bubble;
  check(size === Math.round(100 * tune.defenses.bubble.part) && friend.link, "no bubble");
  hurtFoe(world, friend, size - 10, { tick: true });
  check(friend.hp === 100 && friend.bubble === 10 && heardOf(world, "guard") === 1 && !heardOf(world, "hit"), "it didn't soak");
  hurtFoe(world, friend, 30, {}); hurtFoe(world, friend, 5, {});
  check(friend.hp === 75 && !friend.link && !friend.bubble && heardOf(world, "bubblePop") === 1, `left ${friend.hp}`);
  const exact = bubbled(100); exact.world.news = []; hurtFoe(exact.world, exact.friend, size, {});
  check(exact.friend.hp === 100 && !exact.friend.bubble && heardOf(exact.world, "bubblePop") === 1, "an exact hit");
  const safe = bubbled(); for (const amount of [0, -9, NaN]) hurtFoe(safe.world, safe.friend, amount, {});
  check(safe.friend.bubble === size && safe.friend.hp === 100, "strange hits changed a bubble");
});
test("bubbles end by themselves, and when the Shaman is popped, stunned or far away", () => {
  const ends = { time: ({ world }) => runFor(world, tune.defenses.bubble.lasts + 0.1), popped: ({ world, briar }) => hurtFoe(world, briar, 9999, {}), stunned: ({ world, briar }) => stunFoe(world, briar, 1), far: ({ friend }) => { friend.x = 300; } };
  for (const [name, run] of Object.entries(ends)) {
    const all = bubbled(); check(all.friend.bubble > 0, "no bubble");
    run(all);
    const { world, friend } = all, hp = friend.hp;
    if (name === "popped") { hurtFoe(world, friend, 10, {}); check(hp - friend.hp === 10, "a popped Shaman still helps"); }
    stepWorld(world);
    check(!friend.bubble && !friend.link, name + " didn't end it");
  }
});
test("two Shamans can't keep filling the same bubble, and never cover armor, shields, bosses or each other", () => {
  const { world, briar, friend } = bubbled(), second = quietFoe(world, "briar", 820, 300);
  hurtFoe(world, friend, 15, {}); const now = friend.bubble;
  blowBubbles(world, second); check(friend.bubble === now && friend.link === briar.id, "filled it up again");
  hurtFoe(world, friend, 999 - 999 + now, {}); blowBubbles(world, second); blowBubbles(world, briar);
  check(!friend.bubble, "a new one right away");
  friend.hp = friend.maxHp; runFor(world, tune.defenses.bubble.rest + 0.1); blowBubbles(world, second);
  check(friend.bubble > 0, "never again");
  for (const kind of ["brute", "shieldbearer", "titan", "briar"]) { const other = quietFoe(world, kind, 860, 420); blowBubbles(world, Object.assign(quietFoe(world, "briar", 880, 380))); check(!other.bubble, kind + " got a bubble"); other.gone = true; }
  const many = testWorld(), boss = quietFoe(many, "briar", 600, 400); for (let i = 0; i < 6; i++) still(many, 500 + i * 30, 300);
  blowBubbles(many, boss); check(many.foes.filter((f) => f.bubble > 0).length === boss.about.cast.links, "too many bubbles");
});
test("one hero alone can beat every defense with normal attacks, in every class", () => {
  const times = [];
  for (const cls of Object.keys(classes)) for (const kind of ["brute", "shieldbearer", "bubble"]) {
    const world = testWorld([cls]), [hero] = world.heroes, all = kind === "bubble" ? ["briar", "sporeling"] : [kind];
    Object.assign(hero, { x: 400, y: 400 }); all.forEach((who, i) => put_(world, who, 620 + i * 60, 400 + i * 50));
    while (world.foes.length && world.time < 90) { hero.hp = hero.stats.health; hero.state = "up"; hero.input = robotInput(world, hero, "family"); stepWorld(world); world.news = []; }
    check(!world.foes.length, `${cls} can't beat ${kind}`);
    times.push(world.time);
  }
  return "slowest " + Math.max(...times).toFixed(1) + " seconds";
});
test("armor grows with the party, pays the same, and nothing is left for the next room", () => {
  for (let size = 1; size <= 5; size++) { const world = testWorld(Array(size).fill("guardian")), foe = put_(world, "brute", 800, 400); check(foe.armor === Math.round(foe.maxHp * 0.6) && foe.armor === foe.maxArmor, "strange armor for " + size); }
  const world = testWorld(["guardian"]); tinFoe(world, 60, 100); enterRoom(world, 0);
  check(!world.foes.length && put_(world, "brute", 800, 400).armor > 0, "old armor came along");
  const paid = (armor) => { const w = testWorld(["guardian"]), foe = tinFoe(w, armor, 100); for (let i = 0; i < 20 && !foe.gone; i++) hurtFoe(w, foe, 30, { hero: w.heroes[0] }); return w.grants.reduce((n, g) => n + (g.xp || 0), 0); };
  check(paid(60) === paid(0), "cracking pays extra");
});
test("armor and bubbles travel in a frame, and strange ones are refused or harmless", () => {
  const { world, friend } = bubbled(), tin = tinFoe(world, 60, 200), plain = quietFoe(world, "goblin", 300, 300); hurtFoe(world, tin, 15, {}); hurtFoe(world, friend, 10, {});
  const packed = JSON.parse(JSON.stringify(packFrame(world))), seen = readFrame(packed), find = (foe) => seen.foes.find((f) => f.id === foe.id);
  check(find(tin).armor === 0.75 && find(friend).bubble === 0.75 && !find(plain).armor && !find(plain).bubble, "different numbers");
  tin.armor = 0.01; check(readFrame(packFrame(world)).foes.find((f) => f.id === tin.id).armor > 0, "looks cracked too early");
  tin.armor = 0; check(readFrame(packFrame(world)).foes.find((f) => f.id === tin.id).armor === 0, "never looks cracked");
});
test("five phones hear one crack and see the same armor, also after joining again", async () => {
  const { net, host, guests, all } = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep"), heard = all.map(() => 0);
  all.forEach((s, i) => s.listeners.push((item) => { if (item.news && item.type === "armorBreak") heard[i]++; }));
  host.start(); ticking(net, all, 1);
  host.world.quiet = true; host.world.waves = []; host.world.queue = []; host.world.foes = [];
  const foe = tinFoe(host.world, 60, 5000); host.world.heroes.forEach((h) => { h.safe = 99; h.x = 120; });
  hurtFoe(host.world, foe, 30, {}); ticking(net, all, 1);
  const armorOn = (s) => s.getView().foes.find((f) => f.id === foe.id).armor;
  check(all.every((s) => armorOn(s) === 0.5), "half: " + all.map(armorOn));
  net.unplug("guest1");
  const back = createGuest({ code: "BCDFG", person: guests[0].person }); back.listeners.push((item) => { if (item.news && item.type === "armorBreak") heard[1]++; });
  back.join(net.open("again")); await rest(); all[1] = back; ticking(net, all, 2);
  check(armorOn(back) === 0.5, "came back to different armor");
  hurtFoe(host.world, foe, 60, {}); hurtFoe(host.world, foe, 60, {}); ticking(net, all, 1);
  check(all.every((s) => armorOn(s) === 0) && heard.every((n) => n === 1), "cracks heard: " + heard);
});
