// ===== THINGS: shots in the air, painted warnings, and drops on the floor =====
function stepShots(world) {
  for (const shot of world.shots) {
    if (shot.foe) { stepFoeShot(world, shot); continue; }
    if (shot.homing) {
      const foe = world.foes.find((f) => f.id === shot.target && !f.gone);
      if (foe) {
        const want = Math.atan2(foe.y - shot.y, foe.x - shot.x), turn = Math.atan2(Math.sin(want - shot.angle), Math.cos(want - shot.angle));
        shot.angle += limit(turn, -shot.homing * tickSeconds, shot.homing * tickSeconds);
      }
    }
    // Small steps, so a fast arrow can't skip over a small monster.
    const far = shot.speed * tickSeconds, steps = Math.ceil(far / 12);
    for (let i = 0; i < steps && shot.left > 0; i++) {
      const x = shot.x + (Math.cos(shot.angle) * far) / steps, y = shot.y + (Math.sin(shot.angle) * far) / steps;
      if (x < 0 || y < 0 || x > world.room.w || y > world.room.h || lineBlocked(world.room, shot.x, shot.y, x, y)) { shotEnds(world, shot, null); break; }
      shot.x = x;
      shot.y = y;
      pokeHazards(world, shot, 4, shot.hero);
      const foe = world.foes.find((f) => !f.gone && f.spawning <= 0 && !shot.already.has(f.id) && farApart(f, shot) < f.radius + shot.wide);
      if (!foe) continue;
      shot.already.add(foe.id);
      hurtFoe(world, foe, shot.damage * (shot.swing ? attackMore(world, shot.hero, foe) : 1), { hero: shot.hero, way: shot.angle, push: shot.push, lucky: !shot.extra, crack: shot.crack });
      if (shot.swing) attackTouched(world, shot.hero, foe, shot.swing);
      if (shot.through-- > 0) { shot.damage *= shot.fade; continue; }
      shotEnds(world, shot, foe);
    }
    shot.left -= tickSeconds;
  }
  world.shots = world.shots.filter((s) => s.left > 0);
}
// A monster's arrow flies straight along the line it painted. Walls stop it, so you can hide.
function stepFoeShot(world, shot) {
  const far = shot.speed * tickSeconds, steps = Math.ceil(far / 12);
  shot.left -= tickSeconds;
  for (let i = 0; i < steps && shot.left > 0; i++) {
    const x = shot.x + (Math.cos(shot.angle) * far) / steps, y = shot.y + (Math.sin(shot.angle) * far) / steps;
    if (x < 0 || y < 0 || x > world.room.w || y > world.room.h || lineBlocked(world.room, shot.x, shot.y, x, y)) { shotEnds(world, shot, null); return; }
    shot.x = x;
    shot.y = y;
    const hero = heroesUp(world).find((h) => farApart(h, shot) < h.radius * 0.5 + shot.wide);
    if (!hero) { // a hero in the way catches it first
      if (!theCrystal(world).some((c) => farApart(c, shot) < c.radius + shot.wide)) continue;
      hurtCrystal(world, shot.damage);
      shotEnds(world, shot, null);
      return;
    }
    blowHits(world, shot.blow, hero, shot.damage * smokeCover(world, hero), shot.angle, 90);
    shotEnds(world, shot, null);
  }
}
function shotEnds(world, shot, foe) {
  shot.left = 0;
  tell(world, "clink", shot.x, shot.y, 0, shot.kind === "spark" ? 1 : 0);
  if (!shot.splash || !foe) return;
  for (const other of [...world.foes]) {
    if (other === foe || other.gone || farApart(other, shot) > shot.splash + other.radius) continue;
    hurtFoe(world, other, shot.damage * 0.5, { hero: shot.hero, way: Math.atan2(other.y - shot.y, other.x - shot.x), push: shot.push, crack: shot.crack });
  }
}

function insideZone(zone, thing, radius) {
  const far = Math.hypot(thing.x - zone.x, thing.y - zone.y);
  if (far > zone.r + radius * 0.4) return false; // be kind: only the middle of you has to escape
  if (zone.shape === "line") { // how far along the line, and how far beside it
    const x = thing.x - zone.x, y = thing.y - zone.y, along = x * Math.cos(zone.angle) + y * Math.sin(zone.angle), beside = Math.abs(y * Math.cos(zone.angle) - x * Math.sin(zone.angle));
    return along > 0 && beside < zone.half + radius * 0.4;
  }
  if (zone.shape === "circle" || far < radius) return true;
  return angleGap(Math.atan2(thing.y - zone.y, thing.x - zone.x), zone.angle) < zone.half + (radius * 0.4) / Math.max(far, 1);
}
function stepZones(world) {
  for (const zone of [...world.zones]) {
    if (friendlyZones[zone.kind]) { friendlyZones[zone.kind](world, zone); continue; }
    if (zone.foe.freeze > 0 && !zone.thrown) continue;
    zone.time += tickSeconds;
    if (zone.time < zone.total) continue;
    if (zone.kind === "path") { zone.done = zone.foe.gone || !["windup", "rush"].includes(zone.foe.act); continue; } // the monster itself does the hurting
    zone.done = true;
    if (zone.kind === "aim") continue;
    if (zone.leaves) addHazard(world, zone.leaves, zone.x, zone.y, { lasts: hazardKinds[zone.leaves].lasts });
    if (!zone.damage) { tell(world, "splat", zone.x, zone.y, zone.r); continue; }
    if (zone.shape !== "line") pokeHazards(world, zone, zone.shape === "circle" ? zone.r : zone.r * 0.6);
    if (zone.thrown || zone.thud || zone.foe.about.boss) tell(world, "boom", zone.x, zone.y, zone.r);
    if (theCrystal(world).some((c) => insideZone(zone, c, c.radius))) hurtCrystal(world, zone.damage);
    for (const hero of world.heroes) if (insideZone(zone, hero, hero.radius)) {
      const hurt = blowHits(world, zone.blow, hero, zone.damage, Math.atan2(hero.y - zone.y, hero.x - zone.x), zone.push);
      if (hurt && !zone.thrown) gearDo(world, hero, "poked", zone.foe);
    }
  }
  world.zones = world.zones.filter((z) => !z.done);
}

function stepDrops(world) {
  for (const drop of world.drops) {
    drop.age += tickSeconds;
    if (drop.age < 0.35) continue;
    if (drop.kind === "item") { // only its owner can see it or take it
      const owner = world.heroes.find((h) => h.slot === drop.owner);
      if (owner && !owner.away && (owner.input.easy || farApart(owner, drop) < 58)) takeItem(world, drop);
      continue;
    }
    // A heart helps the whole party, so nobody has to race for it.
    const hero = heroesUp(world).find((h) => farApart(h, drop) < 46);
    if (!hero) continue;
    drop.taken = true;
    tell(world, "heart", drop.x, drop.y, 0, hero.slot);
    for (const friend of heroesUp(world)) healHero(world, friend, friend.stats.health * 0.15);
  }
  world.drops = world.drops.filter((d) => !d.taken);
}
function dropHeart(world, x, y) { world.drops.push({ id: world.nextId++, kind: "heart", x, y, owner: -1, rarity: 0, age: 0 }); }
