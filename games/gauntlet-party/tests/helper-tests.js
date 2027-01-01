// ===== TESTS for the Warden, the Engineer and the Spiritbinder =====
const hurtBy = (spec, ranks = {}, spots = [[110, 0]], seconds = 12) => castOn(spec, ranks, spots, seconds).hurt;
const within = (n, low, high) => n >= low && n <= high;
const statUp = (spec, id, get) => get(specWorld(spec, { [id]: 3 }).hero) / get(specWorld(spec).hero);
const pressAll = (w, seconds, each) => { w.hero.input.specials++; for (let i = 0; i < seconds / tickSeconds; i++) { stepWorld(w.world); each(w.world.news); w.world.news = []; } };
// One Warden with a hurt friend next to them, and no monsters
function hurtPal(spec, ranks = {}, part = 0.3) {
  const w = specWorld(spec, ranks, 20, [specs[spec].cls, "guardian"]), friend = w.world.heroes[1];
  Object.assign(friend, { x: w.hero.x + 50, y: w.hero.y, hp: friend.stats.health * part });
  return { ...w, friend, healed: () => friend.hp / friend.stats.health - part };
}
test("Healing Grove heals friends inside every 2 seconds and pokes monsters", () => {
  const w = hurtPal("lifegiver"); useSpecial(w.world, w.hero, 10); check(about_(w.healed(), 0.08, 0.006), "healed " + w.healed());
  const more = hurtPal("lifegiver", { "lifegiver-s2": 3 }); useSpecial(more.world, more.hero, 10); check(about_(more.healed(), 0.14, 0.008), "Spring Bloom " + more.healed());
  const far = hurtPal("lifegiver"); far.friend.x += 200; useSpecial(far.world, far.hero, 10); check(far.healed() < 0.001, "healed somebody outside");
  const down = hurtPal("lifegiver", { "lifegiver-cap": 1 }); fallDown(down.world, down.friend); useSpecial(down.world, down.hero, 10); check(down.friend.state === "down", "woke somebody up");
  const did = hurtBy("lifegiver")[0]; check(within(did, 0.25 * 7, 0.25 * 8.1), "thorns " + did);
  check(about_(hurtBy("lifegiver", { "lifegiver-s3": 3 })[0] / did, 1.45), "Briar Border"); check(hurtBy("lifegiver", { "lifegiver-s1": 3 })[0] > did * 1.3, "Growing Season");
});
test("two Groves on top of each other don't heal twice, and Renewal ends with one big heal", () => {
  const { world, hero } = specWorld("lifegiver", {}, 20, ["warden", "warden", "guardian"]), friend = world.heroes[2];
  world.heroes[1].person.spec = "lifegiver"; freshenStats(world, world.heroes[1]); world.heroes.forEach((h) => Object.assign(h, { x: hero.x, y: hero.y })); friend.hp = friend.stats.health * 0.3;
  world.heroes[0].input.specials++; world.heroes[1].input.specials++; runFor(world, 10); check(friend.hp / friend.stats.health - 0.3 < 0.09, "healed " + friend.hp / friend.stats.health);
  const w = hurtPal("lifegiver", { "lifegiver-cap": 1 }); let shield = 0; w.hero.input.specials++; for (let i = 0; i < 10 / tickSeconds; i++) { stepWorld(w.world); shield = Math.max(shield, w.friend.shield / w.friend.stats.health); }
  check(about_(w.healed(), 0.13, 0.008) && about_(shield, 0.05, 0.005), `Renewal ${w.healed()} ${shield}`);
  const gone = hurtPal("lifegiver", { "lifegiver-cap": 1 }); useSpecial(gone.world, gone.hero, 1); const before = gone.friend.hp; enterRoom(gone.world, 0); runFor(gone.world, 0.2); check(gone.friend.hp <= before + 1, "Renewal when the room ended");
});
test("Living Vines burst, slow and stay, and every Thornkeeper talent works", () => {
  const spots = [[200, 0], [240, 40]], plain = castOn("thornkeeper", {}, spots, 9), one = hurtBy("thornkeeper", {}, spots, 1)[0];
  check(about_(one, 1.2) && within(plain.hurt[0], 1.2 + 0.2 * 4.5, 1.2 + 0.2 * 6.1), `vines ${one} ${plain.hurt}`);
  check(about_(hurtBy("thornkeeper", { "thornkeeper-s1": 3 }, spots, 1)[0], 1.2 * 1.36), "Powerful Roots"); check(hurtBy("thornkeeper", { "thornkeeper-s3": 3 }, spots, 12)[0] > plain.hurt[0] + 0.5, "Persistent Vines");
  const slow = castOn("thornkeeper", {}, spots, 1); check(about_(slowOf(slow.foes[0]), 0.3), "not slow");
  check(about_(castOn("thornkeeper", { "thornkeeper-s2": 3 }, spots, 1).world.zones[0].r, 125 * 1.3, 0.1), "Wide Roots size");
  const held = castOn("thornkeeper", { "thornkeeper-cap": 1 }, [[200, 0], [220, 30], [240, -40]], 0.5, "goblin"); check(held.foes.filter((f) => f.stun > 0).length === 2, "Grasping Bloom");
  const tough = castOn("thornkeeper", { "thornkeeper-cap": 1 }, [[200, 0]], 0.6, "champion").hurt[0], usual = castOn("thornkeeper", {}, [[200, 0]], 0.6, "champion").hurt[0]; check(about_(tough / usual, 1.6 / 1.2), `a champion took ${tough}, usually ${usual}`);
  check(boltAt("thornkeeper", { "thornkeeper-g3": 3 }, ({ hero }) => { hero.growing = 3; }) === 145, "Patient Growth");
  const leaf = specWorld("thornkeeper", { "thornkeeper-g2": 3 }); leaf.hero.hp = 1; littleHeal(leaf.world, leaf.hero, classes.warden.passive); check(about_((leaf.hero.hp - 1) / leaf.hero.stats.health, 0.035, 0.002), "Ironleaf");
});
test("the Treant swings at a few monsters, distracts them, and plants a garden", () => {
  const plain = castOn("grovekeeper", {}, [[110, 0]], 12); check(within(plain.hurt[0], 0.6 * 4, 0.6 * 8) && !plain.world.allies.length, "treant did " + plain.hurt);
  check(hurtBy("grovekeeper", {}, [[110, -20], [110, 25]]).every((h) => h > 1), "only hit one"); check(about_(hurtBy("grovekeeper", { "grovekeeper-s2": 3 })[0] / plain.hurt[0], 1.36), "Branch Sweep");
  check(castOn("grovekeeper", { "grovekeeper-s1": 3 }, [[110, 0]], 12).world.allies.length === 1, "Old Growth");
  const w = castOn("grovekeeper", {}, [[110, 0]], 0.3, "goblin"); check(w.foes[0].decoy === w.world.allies[0], "nobody looks at it");
  const pal = hurtPal("grovekeeper", { "grovekeeper-s3": 3, "grovekeeper-g3": 3 }); useSpecial(pal.world, pal.hero, 0.4); check(about_(pal.friend.shield / pal.friend.stats.health, 0.06, 0.005) && about_(pal.hero.shield / pal.hero.stats.health, 0.12, 0.005), "Shelter or Resilient Bark");
  const cap = hurtPal("grovekeeper", { "grovekeeper-cap": 1 }); let gardens = 0; pressAll(cap, 16, (news) => { gardens += news.filter((n) => n.type === "garden").length; }); check(gardens === 1, gardens + " gardens");
});
test("the Battle Turret stays put and shoots, and every Machinist talent works", () => {
  const plain = castOn("machinist", {}, [[230, 0]], 12), at = castOn("machinist", {}, [[230, 0]], 1); check(within(plain.hurt[0], 0.45 * 8, 0.45 * 10.1) && !plain.world.allies.length, "turret did " + plain.hurt);
  const spot = { ...at.world.allies[0] }; at.hero.x -= 150; runFor(at.world, 2); check(at.world.allies[0].x === spot.x && at.world.allies[0].y === spot.y, "it walked");
  fallDown(at.world, at.hero); runFor(at.world, 0.5); check(at.world.allies.length === 1, "a turret keeps going when you are down");
  check(hurtBy("machinist", { "machinist-s2": 3 }, [[230, 0]])[0] > plain.hurt[0] * 1.15, "Rapid Fire"); check(hurtBy("machinist", { "machinist-s1": 3 }, [[230, 0]], 15)[0] > plain.hurt[0] * 1.2, "Extended Deployment");
  const shells = hurtBy("machinist", { "machinist-s3": 3 }, [[230, 0], [260, 40]]); check(about_(shells[0] - plain.hurt[0], 0.9, 0.35) && shells[1] > 0.5, "Shock Shells " + shells);
  const twin = castOn("machinist", { "machinist-cap": 1 }, [[230, 0]], 1); check(twin.world.allies.length === 2, "Twin Turrets"); check(within(hurtBy("machinist", { "machinist-cap": 1 }, [[230, 0]])[0] / plain.hurt[0], 1.4, 1.6), "the second turret is half as strong");
  check(about_(statUp("machinist", "machinist-g3", (h) => h.stats.cooldown), 0.88), "Quick Assembly");
  const wall = specWorld("machinist", { "machinist-cap": 1 }); Object.assign(wall.hero, { x: 30, y: 30, face: Math.PI }); useSpecial(wall.world, wall.hero, 0.5); check(wall.world.allies.every((a) => a.x > 0 && a.y > 0), "built outside the room");
});
test("Handywork zaps on every fifth hit, and its talents work", () => {
  const zap = (ranks) => { const w = specWorld("machinist", ranks), foe = sturdyFoe(w.world, w.hero.x + 100, w.hero.y), beside = sturdyFoe(w.world, w.hero.x + 100, w.hero.y + 60); w.hero.hitCount = 5; passiveLands(w.world, w.hero, foe); passiveLands(w.world, w.hero, foe); const unit = w.hero.stats.punch * w.hero.stats.damage; return [(1e6 - foe.hp) / unit, (1e6 - beside.hp) / unit]; };
  check(about_(zap({})[0], 0.4) && zap({})[1] === 0, "zap " + zap({})); check(about_(zap({ "machinist-g2": 3 })[0], 0.52), "Toolbelt"); check(about_(zap({ "demolition-g2": 3 })[1], 0.3), "Shrapnel Kit");
});
test("the Combat Drone follows, zaps, shields a friend and stops two shots", () => {
  const plain = castOn("robotics", {}, [[200, 0]], 12); check(within(plain.hurt[0], 0.45 * 8, 0.45 * 10.1), "drone did " + plain.hurt); check(about_(hurtBy("robotics", { "robotics-s2": 3 }, [[200, 0]])[0] / plain.hurt[0], 1.36), "Tracking Systems");
  check(castOn("robotics", { "robotics-s1": 3 }, [[200, 0]], 12).world.allies.length === 1, "Battery Pack");
  const w = hurtPal("robotics", { "robotics-s3": 3 }); useSpecial(w.world, w.hero, 0.4); check(about_(w.friend.shield / w.friend.stats.health, 0.09, 0.005) && !w.hero.shield, "Support Drone");
  const solo = specWorld("robotics", { "robotics-s3": 3 }); useSpecial(solo.world, solo.hero, 0.4); check(about_(solo.hero.shield / solo.hero.stats.health, 0.09, 0.005), "Support Drone alone");
  const shots = (ranks) => { const v = specWorld("robotics", ranks), foe = sturdyFoe(v.world, v.hero.x + 250, v.hero.y); useSpecial(v.world, v.hero, 0.5); for (let i = 0; i < 4; i++) v.world.shots.push({ id: 900 + i, kind: "bone", foe, x: v.hero.x + 60, y: v.hero.y, angle: 0, speed: 1, left: 5, damage: 1, wide: 9 }); runFor(v.world, 0.3); return v.world.shots.filter((s) => s.foe).length; };
  check(shots({}) === 4 && shots({ "robotics-cap": 1 }) === 2, "Drone Escort " + shots({ "robotics-cap": 1 }));
});
test("mines land around you and go boom once, and every Demolition talent works", () => {
  const w = specWorld("demolition"); useSpecial(w.world, w.hero, 1); const mines = w.world.zones.filter((z) => z.kind === "mine"); check(mines.length === 3 && mines.every((m) => farApart(m, w.hero) < 125), "mines " + mines.length);
  runFor(w.world, 9); check(!w.world.zones.length, "they never leave");
  const did = hurtBy("demolition", {}, [[100, 0]], 2)[0]; check(about_(did, 1.1), "a mine did " + did); check(about_(hurtBy("demolition", { "demolition-s2": 3 }, [[100, 0]], 2)[0], 1.1 * 1.36), "Heavy Charge");
  check(about_(hurtBy("demolition", { "demolition-cap": 1 }, [[100, 0]], 2)[0], 1.1 * 1.8), "Mega Mine");
  const size = (ranks) => { const v = specWorld("demolition", ranks); useSpecial(v.world, v.hero, 0.5); return v.world.zones.map((z) => z.r); }; check(about_(size({ "demolition-s1": 3 })[1], 88 * 1.3, 0.1) && about_(size({ "demolition-cap": 1 })[0], 88 * 1.3, 0.1) && size({ "demolition-cap": 1 })[1] === 88, "sizes");
  const late = specWorld("demolition", { "demolition-s3": 3 }); useSpecial(late.world, late.hero, 11); check(late.world.zones.length === 3, "Extra Time");
  check(specWorld("demolition", { "demolition-g3": 3 }).hero.stats.bonus.goggles === 9, "Safety Goggles");
});
test("three ghosts find different monsters, and every Summoner talent works", () => {
  const plain = castOn("summoner", {}, [[150, -90], [150, 0], [150, 90]], 10); check(plain.hurt.every((h) => h > 0.8) && !plain.world.allies.length, "ghosts did " + plain.hurt);
  const one = hurtBy("summoner", {}, [[120, 0]], 10)[0]; check(within(one, 0.75 * 6, 0.75 * 8.4), "all on one did " + one); check(about_(hurtBy("summoner", { "summoner-s2": 3 }, [[120, 0]], 10)[0] / one, 1.36), "Fierce Spirits");
  check(about_(hurtBy("summoner", { "summoner-s3": 3 }, [[120, 0]], 10)[0] - one, 0.6, 0.02), "Gathered Souls"); check(castOn("summoner", { "summoner-s1": 3 }, [[120, 0]], 10).world.allies.length === 3, "Lingering Souls");
  const four = castOn("summoner", { "summoner-cap": 1 }, [[120, 0]], 1); check(four.world.allies.length === 4, "Grand Procession"); four.hero.specialWait = 0; useSpecial(four.world, four.hero, 1); check(four.world.allies.length === 4, "more than four ghosts");
});
test("Soul Echo hits again on every sixth hit, and its talents work", () => {
  const echo = (ranks) => { const w = specWorld("summoner", ranks), foe = sturdyFoe(w.world, w.hero.x + 100, w.hero.y); w.hero.hitCount = 5; passiveLands(w.world, w.hero, foe); check(foe.hp === 1e6, "too early"); w.hero.hitCount = 6; passiveLands(w.world, w.hero, foe); passiveLands(w.world, w.hero, foe); return [(1e6 - foe.hp) / w.hero.stats.punch / w.hero.stats.damage, w.hero.shield / w.hero.stats.health]; };
  check(about_(echo({})[0], 0.45) && echo({})[1] === 0, "echo " + echo({})); check(about_(echo({ "summoner-g2": 3 })[0], 0.585), "Echo Strength"); check(about_(echo({ "soulkeeper-g3": 3 })[1], 0.03, 0.002), "Protective Echo");
});
test("the Soul Guardian shields you, fights, and says goodbye with a wave", () => {
  const call = (ranks) => { const w = specWorld("soulkeeper", ranks); useSpecial(w.world, w.hero, 0.3); return w.hero.shield / w.hero.stats.health; }; check(about_(call({}), 0.08, 0.005) && about_(call({ "soulkeeper-s3": 3 }), 0.14, 0.005), "shield or Soul Barrier");
  const did = hurtBy("soulkeeper", {}, [[110, 0]], 13)[0]; check(within(did, 0.65 * 6, 0.65 * 9.5), "did " + did); check(about_(hurtBy("soulkeeper", { "soulkeeper-s2": 3 }, [[110, 0]], 13)[0] / did, 1.36), "Wraith Strength"); check(castOn("soulkeeper", { "soulkeeper-s1": 3 }, [[110, 0]], 13).world.allies.length === 1, "Unbroken Bond");
  check(about_(hurtBy("soulkeeper", { "soulkeeper-cap": 1 }, [[110, 0]], 13)[0] - did, 1, 0.02), "Guardian's Farewell");
  const w = specWorld("soulkeeper", { "soulkeeper-cap": 1 }); let waves = 0; pressAll(w, 2, () => {}); fallDown(w.world, w.hero); for (let i = 0; i < 30; i++) { stepWorld(w.world); waves += w.world.news.filter((n) => n.type === "soulWave").length; w.world.news = []; } check(!waves && !w.world.allies.length, "a wave when you fell");
});
test("Spirit Possession makes you stronger, and every third hit bursts", () => {
  const glow = ({ hero }) => { hero.possessed = 5; }; check(boltAt("vessel", {}, glow) === 125 && boltAt("vessel", { "vessel-s2": 3 }, glow) === 140, "might " + boltAt("vessel", {}, glow));
  const burst = (ranks) => { const w = specWorld("vessel", ranks), foe = sturdyFoe(w.world, w.hero.x + 120, w.hero.y), out = []; w.hero.possessed = 5; for (let i = 0; i < 6; i++) { soulBurst(w.world, w.hero, foe); out.push((1e6 - foe.hp) / w.hero.stats.punch / w.hero.stats.damage); } return { out, foe }; };
  const plain = burst({}); check(plain.out[1] === 0 && about_(plain.out[2], 0.5) && about_(plain.out[5], 1), "bursts " + plain.out); check(about_(burst({ "vessel-s3": 3 }).out[2], 0.68), "Spectral Burst");
  const cap = burst({ "vessel-cap": 1 }); check(about_(cap.out[2], 1.5) && about_(cap.out[5], 2) && about_(slowOf(cap.foe), 0.2), "Transcendent Form " + cap.out);
  const time = (ranks) => { const w = specWorld("vessel", ranks); w.hero.hp = w.hero.stats.health / 2; useSpecial(w.world, w.hero, 0.3); return [w.hero.possessed, w.hero.hp / w.hero.stats.health]; }; check(about_(time({ "vessel-s1": 3 })[0] - time({})[0], 3) && about_(time({ "vessel-g3": 3 })[1], 0.53, 0.004), "Possession Mastery or Renewing Echo");
  const w = specWorld("vessel"); useSpecial(w.world, w.hero, 1); check(w.hero.possessed > 0, "no glow"); enterRoom(w.world, 0); check(!w.hero.possessed, "it came along");
});
test("the bell hits all around you, the whip reaches far, and melee weapons feel special hits too", () => {
  const swing = (cls, b, spots, set = () => {}) => { const w = specWorld("", {}, 1, [cls]), foes = spots.map(([x, y]) => sturdyFoe(w.world, w.hero.x + x, w.hero.y + y)); w.hero.person.worn = [{ b, r: 0, l: 1, up: 0 }]; freshenStats(w.world, w.hero); set(w); attackOnce(w.world, w.hero); return foes.map((f) => 1e6 - f.hp); };
  check(swing("spiritbinder", "silverBell", [[80, 0], [-80, 0], [0, 90]]).every((h) => h > 0), "bell"); check(swing("warden", "vineWhip", [[135, 0], [-80, 0]]).map((h) => h > 0).join() === "true,false", "whip"); check(swing("engineer", "trustyWrench", [[80, 0]])[0] > 0, "wrench");
  const [plain] = swing("spiritbinder", "silverBell", [[80, 0]]), w = specWorld("vessel", {}, 20), foe = sturdyFoe(w.world, w.hero.x + 80, w.hero.y); w.hero.possessed = 5; check(plain > 0 && about_(attackMore(w.world, w.hero, foe), 1.25), "a glowing bell");
});
test("friends' phones can read every new thing, even with five of each class", () => {
  const seen = new Set(); let biggest = 0;
  for (const cls of ["warden", "engineer", "spiritbinder"]) {
    const { world } = specWorld(specsFor(cls)[0], {}, 20, Array(5).fill(cls)), kinds = specsFor(cls);
    world.heroes.forEach((h, i) => { const spec = kinds[i % 3]; h.person.spec = spec; h.person.ranks = guidedRanks(spec, 20); freshenStats(world, h); Object.assign(h, { x: 250, y: 300 + i * 30, hp: h.stats.health * 0.5 }); });
    for (let i = 0; i < 6; i++) sturdyFoe(world, 380 + i * 30, 320 + (i % 3) * 40);
    world.heroes.forEach((h) => { h.input.specials++; h.input.attack = true; });
    for (let i = 0; i < 400; i++) { stepWorld(world); world.news = []; const text = JSON.stringify(packFrame(world)), frame = readFrame(JSON.parse(text)); biggest = Math.max(biggest, text.length); check(frame, "a phone can't read this: " + cls); [...frame.zones, ...frame.allies, ...frame.shots].forEach((z) => seen.add(z.kind)); if (frame.heroes.some((h) => h.glowing)) seen.add("glow"); }
  }
  for (const kind of ["grove", "vines", "treant", "garden", "turret", "miniTurret", "drone", "mine", "ghost", "soulGuard", "glow", "leaf", "gear", "wisp"]) check(seen.has(kind), "nobody saw the " + kind);
  check(biggest < 9000, "messages got big: " + biggest); return `biggest message ${biggest} letters`;
});
test("robots finish the dungeon with every new special", () => {
  for (const cls of ["warden", "engineer", "spiritbinder"]) for (const spec of specsFor(cls)) { const heroes = [0, 1, 2].map((i) => heroAt(4, { id: "robothero" + i, cls, want: spec })), run = robotRun([cls, cls, cls], { seed: 5, heroes }); check(run.won, spec + " lost"); }
});
