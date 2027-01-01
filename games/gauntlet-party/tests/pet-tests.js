// ===== TESTS for the Wildheart and the pets =====
const petRun = (spec, ranks = {}, spots = [[90, 0]], seconds = 10.6) => castOn(spec, ranks, spots, seconds);
// Two friends, one of them hurt, and no monsters
function hurtFriend(ranks = {}, part = 0.3) {
  const w = specWorld("bloombond", ranks, 20, ["wildheart", "guardian"]), friend = w.world.heroes[1];
  Object.assign(friend, { x: w.hero.x + 120, y: w.hero.y, hp: friend.stats.health * part });
  return { ...w, friend, healed: () => friend.hp / friend.stats.health - part };
}
test("Ember bites about once a second, leaves a fire, and goes away after 10 seconds", () => {
  const plain = petRun("foxbond"), did = plain.hurt[0];
  check(did > 0.5 * 7 && did < 0.5 * 10 + 0.2 * 8 && !plain.world.allies.length, "fox did " + did);
  check(petRun("foxbond", {}, [[90, 0]], 5).world.allies.length === 1, "left too early");
  const two = petRun("foxbond", {}, [[90, 60], [90, -60]]); check(two.hurt.every((h) => h > 1), "should run between monsters " + two.hurt);
  check(petRun("foxbond", { "foxbond-s1": 3 }, [[90, 0]], 12).world.allies.length === 1, "More Playtime");
  check(petRun("foxbond", { "foxbond-s2": 3 }).hurt[0] > did * 1.2, "Warm Tail");
  check(petRun("foxbond", { "foxbond-s3": 3 }).hurt[0] > did + 0.05, "Fire Trail");
  const boom = petRun("foxbond", { "foxbond-cap": 1 }).hurt[0] - did; check(about_(boom, 1, 0.05), "Mighty Flame Fox should burst twice, did " + boom);
  check(about_(specWorld("foxbond", { "foxbond-g1": 3 }).hero.stats.speed / specWorld("foxbond").hero.stats.speed, 1.06), "Quick Paws");
  check(boltAt("foxbond", { "foxbond-g2": 3 }) === 100 && about_(specWorld("foxbond", { "foxbond-g2": 3 }).hero.stats.attack.damage, 12.5 * 1.12 * tune.weapons.far), "Brave Heart");
});
test("there is never more than one fox fire, and it isn't wasted when nobody is close", () => {
  const { world, hero } = specWorld("foxbond", { "foxbond-s1": 3 });
  hero.input.specials++; runFor(world, 1); check(!world.allies.length && hero.specialWait === 0, "wasted");
  [[90, 0], [90, 90], [130, -90]].forEach(([x, y]) => sturdyFoe(world, hero.x + x, hero.y + y));
  hero.input.specials++;
  for (let i = 0; i < 780; i++) { stepWorld(world); world.news = []; check(world.zones.filter((z) => z.kind === "flame").length <= 1 && world.allies.length <= 1, "too many"); }
});
test("Bramble shields you, monsters look at it first, and its talents work", () => {
  const call = (ranks) => { const w = specWorld("bearbond", ranks), foe = sturdyFoe(w.world, w.hero.x + 120, w.hero.y, "goblin"); useSpecial(w.world, w.hero, 0.3); return { ...w, foe }; }, plain = call({}), part = ({ hero }) => hero.shield / hero.stats.health;
  check(about_(part(plain), 0.08, 0.005) && plain.foe.decoy === plain.world.allies[0], "shield " + part(plain));
  check(about_(part(call({ "bearbond-s2": 3 })), 0.14, 0.005), "Protective Fur");
  const did = petRun("bearbond").hurt[0]; check(did > 0.6 * 4 && did < 0.6 * 7.5, "bear did " + did);
  check(about_(petRun("bearbond", { "bearbond-s3": 3 }).hurt[0] / did, 1.36), "Powerful Paw");
  check(petRun("bearbond", { "bearbond-s1": 3 }, [[90, 0]], 12).world.allies.length === 1, "More Cuddle Time");
  check(about_(helpSpeed(specWorld("bearbond", { "bearbond-g2": 3 }).hero), 1.12), "Helping Paws");
  check(about_(specWorld("bearbond", { "bearbond-g1": 3 }).hero.stats.health / specWorld("bearbond").hero.stats.health, 1.09), "Bear Hugs");
  const quick = call({ "bearbond-g3": 3 }), slow = call({}); [quick, slow].forEach(({ hero }) => { hero.act = ""; }); check(about_(paceOf(quick.hero) / paceOf(slow.hero), 1.12), "Steady Friend");
});
test("Big Brave Bear slams once and shields friends, but never a friend who is down", () => {
  const w = specWorld("bearbond", { "bearbond-cap": 1 }, 20, ["wildheart", "ranger", "ranger"]), [, friend, down] = w.world.heroes; let slams = 0, most = 0;
  [friend, down].forEach((h) => Object.assign(h, { x: w.hero.x, y: w.hero.y + 40 })); fallDown(w.world, down);
  sturdyFoe(w.world, w.hero.x + 90, w.hero.y); w.hero.input.specials++;
  for (let i = 0; i < 620; i++) { stepWorld(w.world); slams += w.world.news.filter((n) => n.type === "bearSlam").length; w.world.news = []; most = Math.max(most, friend.shield / friend.stats.health); check(down.shield === 0, "shielded somebody who is down"); }
  check(slams === 1 && about_(most, 0.06, 0.005), `${slams} slams, shield ${most}`);
});
test("Blossom heals the friend who is hurt the most, and can't wake up a fallen friend", () => {
  const plain = hurtFriend(); useSpecial(plain.world, plain.hero, 10.6);
  check(plain.healed() > 0.03 * 4 - 0.005 && plain.healed() < 0.03 * 5 + 0.005, "healed " + plain.healed());
  const more = hurtFriend({ "bloombond-s2": 3 }); useSpecial(more.world, more.hero, 10.6); check(about_(more.healed() / plain.healed(), 1.5, 0.05), "Big Blossoms");
  const both = hurtFriend(); both.hero.hp = both.hero.stats.health * 0.8; useSpecial(both.world, both.hero, 2); check(both.healed() > 0.02 && about_(both.hero.hp / both.hero.stats.health, 0.8, 0.001), "healed the wrong one");
  const down = hurtFriend(); fallDown(down.world, down.friend); useSpecial(down.world, down.hero, 10.6); check(down.friend.state === "down" && down.friend.hp === 0, "woke somebody up");
  const long = hurtFriend({ "bloombond-s1": 3 }); useSpecial(long.world, long.hero, 12); check(long.world.allies.length === 1, "Bunny Festival");
});
test("Blossom's pollen and the other Bloom Bond talents work", () => {
  const did = petRun("bloombond").hurt[0]; check(did > 0.3 * 4 - 0.01 && did < 0.3 * 5 + 0.01, "pollen did " + did);
  check(about_(petRun("bloombond", { "bloombond-s3": 3 }).hurt[0] / did, 1.45), "Magic Pollen");
  const heal = (ranks) => { const { world, hero } = specWorld("bloombond", ranks); hero.hp = 10; healHero(world, hero, 50); return hero.hp - 10; }; check(heal({}) === 50 && about_(heal({ "bloombond-g2": 3 }), 56), "Sweet Carrot");
  const speed = (ranks) => { const w = specWorld("bloombond", ranks); w.hero.afterSpecial = 4; startSwing(w.world, w.hero); return w.hero.attackWait; }; check(about_(speed({}) / speed({ "bloombond-g3": 3 }), 1.09), "Playful Friend");
  check(about_(specWorld("bloombond", { "bloombond-g1": 3 }).hero.stats.health / specWorld("bloombond").hero.stats.health, 1.09), "Soft Landing");
});
test("Fairy Garden grows once, heals everybody one time and slows monsters", () => {
  const w = hurtFriend({ "bloombond-cap": 1 }, 0.2), plain = hurtFriend({}, 0.2); let grown = 0;
  useSpecial(plain.world, plain.hero, 10.6); w.hero.input.specials++;
  for (let i = 0; i < 640; i++) { stepWorld(w.world); grown += w.world.news.filter((n) => n.type === "garden").length; w.world.news = []; }
  check(grown === 1 && about_(w.healed() - plain.healed(), 0.03, 0.005), `${grown} gardens, ${w.healed() - plain.healed()} more`);
  const foe = sturdyFoe(w.world, w.hero.x + 150, w.hero.y); w.world.zones.push({ ...friendlyZone(w.world, "garden", w.hero, foe, 95, 5), healed: new Set() }); runFor(w.world, 0.1);
  check(about_(slowOf(foe), 0.2), "not slow");
});
test("Best Friends hugs on every fifth hit, only when you're hurt, and rests for 8 seconds", () => {
  const hugs = (ranks, hp, seconds) => { const { world, hero } = specWorld("foxbond", ranks); let n = 0; const foe = sturdyFoe(world, hero.x + 150, hero.y); foe.about = { ...foe.about, heavy: 0 }; hero.input.attack = true; if (hp < 1) hero.hp = hero.stats.health * hp; for (let i = 0; i < seconds / tickSeconds; i++) { stepWorld(world); n += world.news.filter((x) => x.type === "hug").length; world.news = []; } return { n, more: hero.hp / hero.stats.health - hp }; };
  check(hugs({}, 1, 12).n === 0, "a hug for nothing");
  const one = hugs({}, 0.5, 6), two = hugs({}, 0.5, 16); check(one.n === 1 && about_(one.more, 0.02, 0.002) && two.n === 2, `${one.n} and ${two.n} hugs, ${one.more}`);
  check(about_(hugs({ "foxbond-g3": 3 }, 0.5, 6).more, 0.035, 0.002), "Heartwarming");
});
test("a pet gets little when its hero falls or the room is done, and comes back to a hero who runs away", () => {
  for (const spec of specsFor("wildheart")) {
    const w = specWorld(spec, guidedRanks(spec, 20), 20, ["wildheart", "guardian"]); sturdyFoe(w.world, w.hero.x + 90, w.hero.y); useSpecial(w.world, w.hero, 1);
    check(w.world.allies.length === 1, spec + " didn't come");
    w.hero.x += 0; w.world.allies[0].x = w.hero.x + 900; runFor(w.world, 0.1); check(farApart(w.world.allies[0], w.hero) < 200, spec + " got lost");
    fallDown(w.world, w.hero); runFor(w.world, 0.1); check(!w.world.allies.length && w.hero.specialWait > 20, spec + " stayed");
    getUp(w.world, w.hero); w.hero.specialWait = 0; useSpecial(w.world, w.hero, 1); check(w.world.allies.length === 1, spec + " only came once"); enterRoom(w.world, 0); check(!w.world.allies.length && !w.world.zones.length, spec + " came along");
  }
});
test("one tap wakes special gear once, however often the pet hits", () => {
  const w = specWorld("foxbond", guidedRanks("foxbond", 20)); w.hero.person.worn = [{ b: "fleetstepBoots", r: 4, l: 1, up: 0 }]; freshenStats(w.world, w.hero);
  sturdyFoe(w.world, w.hero.x + 90, w.hero.y); useSpecial(w.world, w.hero, 0.5); const { fleet } = w.hero, hits = w.hero.hitCount; runFor(w.world, 6);
  check(fleet > 0 && w.hero.fleet === 0 && w.hero.hitCount === hits, "the pet counts as you");
});
test("friends' phones can read pets, gardens and acorns, and five Wildhearts still fit", () => {
  const { world } = specWorld("foxbond", {}, 20, Array(5).fill("wildheart")), kinds = specsFor("wildheart"), seen = new Set(); let biggest = 0;
  world.heroes.forEach((h, i) => { const spec = kinds[i % 3]; h.person.spec = spec; h.person.ranks = guidedRanks(spec, 20); freshenStats(world, h); Object.assign(h, { x: 200, y: 300 + i * 30, hp: h.stats.health * 0.4 }); });
  for (let i = 0; i < 6; i++) sturdyFoe(world, 340 + i * 30, 320 + (i % 3) * 40);
  world.heroes.forEach((h) => { h.input.specials++; h.input.attack = true; });
  for (let i = 0; i < 300; i++) { stepWorld(world); world.news = []; const text = JSON.stringify(packFrame(world)), frame = readFrame(JSON.parse(text)); biggest = Math.max(biggest, text.length); check(frame, "a phone can't read this"); [...frame.zones, ...frame.allies, ...frame.shots].forEach((z) => seen.add(z.kind)); }
  for (const kind of ["fox", "bear", "bunny", "bearSlam", "garden", "flame", "acorn"]) check(seen.has(kind), "nobody saw the " + kind);
  check(biggest < 9000, "messages got big: " + biggest);
});
test("robots finish the dungeon with every pet", () => {
  for (const spec of specsFor("wildheart")) { const list = ["wildheart", "guardian", "wildheart"], heroes = list.map((cls, i) => heroAt(4, { id: "robothero" + i, cls, want: spec })), run = robotRun(list, { seed: 11, heroes }); check(run.won, spec + " lost"); }
});
