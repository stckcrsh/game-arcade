// ===== TESTS for the Berserker and the Trickster =====
const popHits = (w, foe) => (1e6 - foe.hp) / w.hero.stats.punch / w.hero.stats.damage;
const oneFoe = (spec, ranks, x = 80, y = 0, kind = "dummy") => { const w = specWorld(spec, ranks), foe = sturdyFoe(w.world, w.hero.x + x, w.hero.y + y, kind); foe.about = { ...foe.about, heavy: 0 }; return { ...w, foe }; };
const land = (w, foe = w.foe) => attackTouched(w.world, w.hero, foe, { landed: false });
const newsOf = (w, seconds) => { const all = []; for (let i = 0; i < seconds / tickSeconds; i++) { stepWorld(w.world); all.push(...w.world.news.map((n) => n.type)); w.world.news = []; } return all; };

test("Momentum grows with every hit up to five, fades one by one, and its talents work", () => {
  const w = oneFoe("ravager", {}); for (let i = 0; i < 8; i++) land(w); check(w.hero.momentum === 5 && about_(attackMore(w.world, w.hero, w.foe), 1.1), "momentum " + w.hero.momentum);
  runFor(w.world, 2.8); check(w.hero.momentum === 5, "gone too soon"); runFor(w.world, 0.4); check(w.hero.momentum === 4, "doesn't fade"); runFor(w.world, 3); check(w.hero.momentum === 0, "never gone");
  const more = oneFoe("ravager", { "ravager-g2": 3 }); for (let i = 0; i < 5; i++) land(more); check(about_(attackMore(more.world, more.hero, more.foe), 1.175), "Battle Rhythm");
  const long = oneFoe("earthshaker", { "earthshaker-g3": 3 }); for (let i = 0; i < 5; i++) land(long); runFor(long.world, 4.3); check(long.hero.momentum === 5, "Second Wind");
  const miss = specWorld("ravager"); miss.hero.input.attack = true; runFor(miss.world, 2); check(!miss.hero.momentum, "swinging at nothing counts");
  fallDown(w.world, more.hero); check(!more.hero.momentum, "kept it while down");
});
test("Rampage makes you strong and fast for 8 seconds, and every Ravager talent works", () => {
  const go = (ranks) => { const w = oneFoe("ravager", ranks, 300), calm = paceOf(w.hero); w.hero.hp = w.hero.stats.health / 2; useSpecial(w.world, w.hero, 0.6); return { ...w, more: attackMore(w.world, w.hero, w.foe), pace: paceOf(w.hero) / calm, left: w.hero.raging, health: w.hero.hp / w.hero.stats.health }; }, plain = go({});
  check(about_(plain.more, 1.25) && about_(plain.pace, 1.12) && within(plain.left, 7.3, 7.7), `rampage ${plain.more} ${plain.pace} ${plain.left}`);
  check(about_(go({ "ravager-s1": 3 }).left - plain.left, 3), "Frenzy"); check(about_(go({ "ravager-s2": 3 }).pace, 1.21), "Reckless Rush"); check(about_(go({ "ravager-s3": 3 }).more, 1.4), "Raging Blows"); check(about_(go({ "ravager-g3": 3 }).health, 0.53, 0.004), "Recovery");
  const cap = go({ "ravager-cap": 1 }), near = sturdyFoe(cap.world, cap.hero.x + 60, cap.hero.y); for (let i = 0; i < 12; i++) land(cap, near); check(about_(popHits(cap, near), 1.2) && about_(cap.hero.shield / cap.hero.stats.health, 0.06, 0.005), "Unstoppable Momentum " + popHits(cap, near));
  runFor(plain.world, 9); check(!plain.hero.raging, "never calms down");
});
test("Whirlwind follows you, never stops you, and every Whirlblade talent works", () => {
  const did = hurtBy("whirlblade", {}, [[80, 0], [-70, 20]], 6); check(did.every((h) => about_(h, 2)), "whirl did " + did); check(about_(hurtBy("whirlblade", { "whirlblade-s3": 3 }, [[80, 0]], 6)[0], 2 * 1.36), "Cutting Wind"); check(hurtBy("whirlblade", { "whirlblade-s2": 3 }, [[80, 0]], 7)[0] > 2.7, "Long Spin");
  const w = specWorld("whirlblade"), calm = paceOf(w.hero); useSpecial(w.world, w.hero, 0.6); check(about_(paceOf(w.hero) / calm, 0.9), "pace"); const x = w.hero.x; w.hero.input.x = 1; runFor(w.world, 1); w.hero.input.x = 0; const [zone] = w.world.zones; check(w.hero.x > x + 100 && zone.kind === "whirl" && farApart(zone, w.hero) < 12, "it didn't come along");
  check(about_(castOn("whirlblade", { "whirlblade-s1": 3 }, [], 0.6).world.zones[0].r, 112 * 1.3, 0.1), "Wide Sweep");
  const cap = castOn("whirlblade", { "whirlblade-cap": 1 }, [[80, 0]], 4.3, "goblin"); check(about_(hurtBy("whirlblade", { "whirlblade-cap": 1 }, [[80, 0]], 6)[0], 3.4) && cap.foes[0].stun > 0, "Cyclone Finish");
  const down = specWorld("whirlblade", { "whirlblade-cap": 1 }); useSpecial(down.world, down.hero, 1); fallDown(down.world, down.hero); check(!newsOf(down, 5).includes("bigWave") && !down.world.zones.length, "a ring when you fell");
  const next = specWorld("whirlblade", { "whirlblade-cap": 1 }); useSpecial(next.world, next.hero, 1); enterRoom(next.world, 0); check(!next.hero.whirling && !newsOf(next, 5).includes("bigWave"), "a ring in the next room");
});
test("Earthbreaker jumps to the monster, goes BOOM, and every Earthshaker talent works", () => {
  const spots = [[250, 0], [250, 170]], plain = castOn("earthshaker", {}, spots, 1), start = specWorld("earthshaker").hero.x; check(plain.hero.x > start + 150 && !plain.hero.leap, "no jump"); check(about_(plain.hurt[0], 2) && about_(plain.hurt[1], 0.6), "boom " + plain.hurt);
  check(about_(hurtBy("earthshaker", { "earthshaker-s1": 3 }, spots, 1)[0], 2.72), "Heavy Landing"); check(about_(hurtBy("earthshaker", { "earthshaker-s3": 3 }, spots, 1)[1], 0.6 * 1.36), "Rolling Wave");
  check(about_(hurtBy("earthshaker", { "earthshaker-cap": 1 }, spots, 3)[0], 3), "Tremor Chain"); check(hurtBy("earthshaker", { "earthshaker-s2": 3 }, [[250, 0], [250, 125]], 1)[1] > 1.9 && hurtBy("earthshaker", {}, [[250, 0], [250, 125]], 1)[1] < 1, "Cracked Earth");
});
test("leaps never end inside a wall, outside the room, or in the next room", () => {
  let tries = 0;
  for (const spec of ["earthshaker", "assassin"]) for (const [id, place] of adventures.map((id) => [id, dungeons[id]])) for (let r = 0; r < place.rooms.length; r++) {
    const { world, hero } = specWorld(spec); world.dungeon = { ...world.dungeon, rooms: place.rooms }; world.room = { ...place.rooms[r], open: null }; const { free, across } = openSquares(world.room);
    for (let i = 0; i < free.length; i += 5) { if (!free[i]) continue;
      Object.assign(hero, { x: ((i % across) + 0.5) * gridSize, y: (Math.floor(i / across) + 0.5) * gridSize, act: "", leap: null, specialWait: 0 }); keepInRoom(world.room, hero, hero.radius); world.foes = []; world.zones = [];
      const foe = sturdyFoe(world, hero.x + (i % 7 - 3) * 70, hero.y + (i % 5 - 2) * 70); keepInRoom(world.room, foe, foe.radius); useSpecial(world, hero, 0.6); tries++;
      const was = { x: hero.x, y: hero.y }; keepInRoom(world.room, hero, hero.radius); check(!hero.leap && farApart(was, hero) < 1.5 && !lineBlocked(world.room, hero.x, hero.y, hero.x + 0.1, hero.y, true), `${spec} got stuck in ${id} ${r}`); }
  }
  const { world, hero } = specWorld("earthshaker"); sturdyFoe(world, hero.x + 250, hero.y); useSpecial(world, hero, 0.2); check(hero.leap, "not in the air"); enterRoom(world, 0); const { x } = hero; runFor(world, 0.5); check(!hero.leap && hero.x === x, "landed in the next room"); check(tries > 500, "only tried " + tries); return `tried ${tries} leaps`;
});
test("Opportunist needs a little walk, and then makes you fast", () => {
  const w = oneFoe("illusionist", {}), calm = paceOf(w.hero); land(w); check(!w.hero.sneaky, "without walking"); w.hero.input.x = -1; runFor(w.world, 0.6); w.hero.input.x = 0; land(w); check(w.hero.sneaky === 2 && about_(paceOf(w.hero) / calm, 1.1), "no burst");
  w.hero.sneaky = 0; w.hero.strolled = 500; land(w); check(!w.hero.sneaky, "no rest"); const more = oneFoe("illusionist", { "illusionist-g3": 3 }); more.hero.strolled = 100; land(more); check(about_(more.hero.sneaky, 2.9), "Escape Artist");
});
test("Shadow Clones fight and fool monsters, and every Illusionist talent works", () => {
  const did = hurtBy("illusionist", {}, [[110, 0]], 10)[0]; check(within(did, 0.7 * 6, 0.7 * 8.4), "clones did " + did); check(about_(hurtBy("illusionist", { "illusionist-s2": 3 }, [[110, 0]], 10)[0] / did, 1.36), "Sharper Shadows"); check(castOn("illusionist", { "illusionist-s1": 3 }, [[110, 0]], 10).world.allies.length === 2, "Lasting Reflection");
  const cap = castOn("illusionist", { "illusionist-cap": 1 }, [[110, 0]], 1); check(cap.world.allies.length === 3, "Mirror Troupe"); cap.hero.specialWait = 0; useSpecial(cap.world, cap.hero, 1); check(cap.world.allies.length === 3, "too many clones");
  const fooled = (ranks, kind) => castOn("illusionist", ranks, [[110, 0]], 0.2, kind).foes[0].decoyLeft; check(fooled({ "illusionist-s3": 3 }, "goblin") > fooled({}, "goblin") + 0.7 && fooled({}, "goblin") > 0 && !fooled({}, "champion"), "False Target");
});
test("Phantom Strike zips behind a monster, and every Assassin talent works", () => {
  const plain = castOn("assassin", {}, [[220, 0]], 0.5); check(about_(plain.hurt[0], 2) && plain.hero.x > plain.foes[0].x, "no strike " + plain.hurt); check(about_(hurtBy("assassin", { "assassin-s1": 3 }, [[220, 0]], 0.5)[0], 2.72), "Precision Strike");
  const shield = castOn("assassin", { "assassin-s2": 3 }, [[220, 0]], 0.4).hero; check(about_(shield.shield / shield.stats.health, 0.09, 0.005), "Shadow Exit"); check(about_(hurtBy("assassin", { "assassin-s3": 3 }, [[70, 0]], 2)[0], 2.6), "Phantom Echo");
  const cap = castOn("assassin", { "assassin-cap": 1 }, [[220, 0]], 0.5), before = cap.foes[0].hp; land(cap, cap.foes[0]); land(cap, cap.foes[0]); check(about_((before - cap.foes[0].hp) / cap.hero.stats.punch / cap.hero.stats.damage, 1), "Marked for Return");
  const late = castOn("assassin", { "assassin-cap": 1 }, [[220, 0]], 4), hp = late.foes[0].hp; land(late, late.foes[0]); check(late.foes[0].hp === hp, "the mark never ends");
  check(about_(attackMore(specWorld("assassin", { "assassin-g3": 3 }).world, Object.assign(specWorld("assassin", { "assassin-g3": 3 }).hero, { ignited: true }), plain.foes[0]), 1.75), "Ambusher");
  const nobody = specWorld("assassin"); useSpecial(nobody.world, nobody.hero, 0.5); check(!nobody.hero.specialWait, "wasted it");
  const cornered = specWorld("assassin"); cornered.world.hazards = []; const foe = sturdyFoe(cornered.world, cornered.world.room.w - 20, 300); Object.assign(cornered.hero, { x: cornered.world.room.w - 200, y: 300 }); useSpecial(cornered.world, cornered.hero, 0.5); check(foe.hp < 1e6 && cornered.hero.x < cornered.world.room.w, "a monster by the wall");
});
test("Smoke slows monsters, softens shots and makes the next hit big, and every Saboteur talent works", () => {
  const w = castOn("saboteur", {}, [[80, 0]], 0.6), [foe] = w.foes; check(about_(slowOf(foe), 0.2) && about_(smokeCover(w.world, w.hero), 0.85), "smoke"); land(w, foe); land(w, foe); check(about_(popHits(w, foe), 0.8), "the big hit " + popHits(w, foe));
  const cut = castOn("saboteur", { "saboteur-s3": 3 }, [[80, 0]], 0.6); land(cut, cut.foes[0]); check(about_(popHits(cut, cut.foes[0]), 1.4), "Surprise Cut"); check(about_(cut.world.zones[0].total, 7) && about_(castOn("saboteur", { "saboteur-s1": 3 }, [], 0.6).world.zones[0].total, 10), "Dense Smoke"); check(about_(castOn("saboteur", { "saboteur-s2": 3 }, [], 0.6).world.zones[0].r, 135 * 1.3, 0.1), "Wider Cover");
  const { hero } = specWorld("saboteur", { "saboteur-g3": 3 }); slowHero(hero, 0.2, 2); check(about_(hero.slowed, 1.7), "Uncatchable");
  const pal = hurtPal("saboteur", { "saboteur-cap": 1 }), near = sturdyFoe(pal.world, pal.hero.x + 90, pal.hero.y); useSpecial(pal.world, pal.hero, 7.4); check(about_(popHits(pal, near), 1) && about_(pal.friend.shield / pal.friend.stats.health, 0.06, 0.005), "Hidden Exit " + popHits(pal, near));
  const shot = (inside) => { const v = specWorld("saboteur"); if (inside) useSpecial(v.world, v.hero, 0.6); const full = v.hero.hp, from = sturdyFoe(v.world, v.hero.x + 300, v.hero.y); v.world.shots.push({ id: 9000, kind: "bone", foe: from, x: v.hero.x + 60, y: v.hero.y, angle: Math.PI, speed: 400, left: 2, damage: 40, wide: 9 }); runFor(v.world, 0.4); return full - v.hero.hp; }; check(shot(false) > 0 && about_(shot(true) / shot(false), 0.85, 0.04), `a shot did ${shot(true)} and ${shot(false)}`);
});
test("anchors slam, cards fly through one monster", () => {
  const swing = (cls, b, spots) => { const w = specWorld("", {}, 1, [cls]), foes = spots.map(([x, y]) => sturdyFoe(w.world, w.hero.x + x, w.hero.y + y)); w.hero.person.worn = [{ b, r: 0, l: 1, up: 0 }]; freshenStats(w.world, w.hero); attackOnce(w.world, w.hero); return foes.map((f) => 1e6 - f.hp); };
  check(swing("berserker", "jollyAnchor", [[70, 0], [80, 50]]).every((h) => h > 0), "anchor"); const cards = swing("trickster", "pocketCards", [[120, 0], [200, 0], [280, 0]]); check(cards[0] > cards[1] && cards[1] > 0 && !cards[2], "cards " + cards);
});
test("friends' phones can read everything Berserkers and Tricksters do", () => {
  const seen = new Set();
  for (const cls of ["berserker", "trickster"]) {
    const kinds = specsFor(cls), { world } = specWorld(kinds[0], {}, 20, Array(5).fill(cls));
    world.heroes.forEach((h, i) => { h.person.spec = kinds[i % 3]; h.person.ranks = guidedRanks(kinds[i % 3], 20); if (i > 2) h.person.worn = [{ b: cls === "trickster" ? "pocketCards" : "jollyAnchor", r: 1, l: 5, up: 0 }]; freshenStats(world, h); Object.assign(h, { x: 250, y: 300 + i * 30 }); });
    for (let i = 0; i < 6; i++) sturdyFoe(world, 380 + i * 30, 320 + (i % 3) * 40);
    world.heroes.forEach((h) => { h.input.specials++; h.input.attack = true; });
    for (let i = 0; i < 300; i++) { stepWorld(world); world.news = []; const frame = readFrame(JSON.parse(JSON.stringify(packFrame(world)))); check(frame, "a phone can't read this: " + cls); [...frame.zones, ...frame.allies, ...frame.shots].forEach((z) => seen.add(z.kind)); frame.heroes.forEach((h) => { seen.add("glow" + h.glowing); if (h.momentum === 5) seen.add("full"); }); }
  }
  for (const kind of ["whirl", "smoke", "echo", "shock", "clone", "card", "glow2", "full"]) check(seen.has(kind), "nobody saw the " + kind);
});
test("robots finish the dungeon with every Berserker and Trickster special", () => {
  for (const cls of ["berserker", "trickster"]) for (const spec of specsFor(cls)) { const heroes = [0, 1, 2].map((i) => heroAt(4, { id: "robothero" + i, cls, want: spec })), run = robotRun([cls, cls, cls], { seed: 5, heroes }); check(run.won, spec + " lost"); }
});
