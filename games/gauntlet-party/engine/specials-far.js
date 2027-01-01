// ===== SPECIAL MOVES for heroes who fight from far away: Rangers and Elementalists =====
// It works like engine/specials.js. The numbers are in data/specs.js, and talents add to them.

// ----- Always on, from level 1: Keen Eye (Ranger) and Arcane Pulse (Elementalist) -----
// Only real attacks count. Specials, traps, birds and gear never start these.
function passiveLands(world, hero, foe) {
  const { passive } = classes[hero.person.cls];
  if (hero.possessed > 0) soulBurst(world, hero, foe);
  nearLands(world, hero, passive, foe);
  if (!passive.every || hero.hitCount % passive.every) return;
  if (passive.id === "keenEye") markFoe(world, hero, foe);
  if (passive.heal) littleHeal(world, hero, passive);
  if (passive.id === "handywork") handywork(world, hero, passive, foe);
  if (passive.id === "soulEcho") soulEcho(world, hero, passive, foe);
  if (passive.id !== "arcanePulse" || !rested(world, hero, "arcanePulse", passive.rest)) return;
  const radius = passive.radius * moreOf(hero, "pulseSize");
  tell(world, "pulse", foe.x, foe.y, radius, hero.slot);
  for (const other of foesNear(world, foe, radius)) specialHit(world, hero, other, passive.power * moreOf(hero, "pulseDamage"), foe);
}
// Each Ranger has one marked monster. Only that Ranger hits it harder, so five Rangers aren't five times as strong.
function markFoe(world, hero, foe) {
  if (foe.gone) return;
  hero.mark = { foe, left: classes.ranger.passive.seconds + extraOf(hero, "markSeconds"), fresh: true };
}
const isMarked = (hero, foe) => !!hero.mark && hero.mark.foe === foe && !foe.gone;
function stepMark(hero) {
  if (!hero.mark) return;
  hero.mark.left -= tickSeconds;
  if (hero.mark.left <= 0 || hero.mark.foe.gone) hero.mark = null;
}
// How much harder does this normal attack hit this monster? 1 is normal.
function attackMore(world, hero, foe) {
  let more = 0;
  if (isMarked(hero, foe)) {
    more += classes.ranger.passive.more + extraOf(hero, "markDamage") + (hero.mark.fresh ? extraOf(hero, "freshMark") : 0);
    hero.mark.fresh = false;
  }
  if (slowOf(foe) > 0) more += extraOf(hero, "crystalEdge");
  if (extraOf(hero, "vantage") && !foesNear(world, hero, 110).length) more += extraOf(hero, "vantage");
  if (hero.possessed > 0) more += hero.stats.special.might + extraOf(hero, "buffMight");
  if (hero.raging > 0) more += hero.stats.special.might + extraOf(hero, "buffMight");
  if (hero.momentum) more += hero.momentum * (classes.berserker.passive.more + extraOf(hero, "momentum"));
  if (hero.growing > 0) { hero.growing--; more += extraOf(hero, "growth"); }
  if (hero.ignited) { more += extraOf(hero, "ignition"); hero.ignited = false; }
  return 1 + more / 100;
}

// ----- Finding a good spot -----
// The monster with the most friends around it. If it's a tie, the closest one.
function crowdSpot(world, hero, reach, radius) {
  let best = null, bestScore = 0;
  for (const foe of foesNear(world, hero, reach)) {
    if (lineBlocked(world.room, hero.x, hero.y, foe.x, foe.y)) continue;
    const score = foesNear(world, foe, radius).length + 1 - farApart(hero, foe) / 2000;
    if (score > bestScore) { bestScore = score; best = foe; }
  }
  const spot = best || { x: hero.x + Math.cos(hero.aim) * 170, y: hero.y + Math.sin(hero.aim) * 170 };
  return { x: spot.x, y: spot.y };
}
const clearMine = (world, hero, kind) => world.zones.forEach((z) => { if (z.kind === kind && z.hero === hero) z.done = true; });

Object.assign(specialJobs, {
  // ----- Ranger -----
  // Arrows fall on one circle, three times.
  storm(world, hero, special) {
    const radius = special.radius * moreOf(hero, "stormSize"), spot = crowdSpot(world, hero, special.range, radius), last = extraOf(hero, "lastVolley") / 100;
    const powers = Array(special.volleys).fill(special.power * moreOf(hero, "stormDamage"));
    if (last) powers.push(last);
    tell(world, "volleyUp", hero.x, hero.y, 0, hero.slot);
    world.zones.push({ ...friendlyZone(world, "storm", hero, spot, radius, powers.length * special.every + 0.2), powers, every: special.every, tickWait: special.every * 0.6, seeks: !!extraOf(hero, "seekingRain") });
  },
  // A hawk that hunts for a while. Each hero has one.
  hawk(world, hero, special) {
    world.allies = world.allies.filter((a) => a.hero !== hero);
    const id = world.nextId++;
    world.allies.push({ id, slot: "ally" + id, kind: "hawk", hero, x: hero.x, y: hero.y - 10, face: hero.aim, radius: 14, time: 0, total: special.seconds + extraOf(hero, "hawkSeconds"), act: "", actTime: 0, actLength: 0.3, wait: 0.2, target: null, dives: extraOf(hero, "relayHunt"), diving: false });
    tell(world, "hawk", hero.x, hero.y, 0, hero.slot);
  },
  // Traps next to each other, between you and the monsters. New ones take the old ones away.
  traps(world, hero, special) {
    clearMine(world, hero, "trap");
    const foe = world.foes.find((f) => f.id === hero.target && !f.gone), far = foe ? Math.min(150, farApart(hero, foe)) : 100;
    const at = (ahead, beside) => ({ x: hero.x + Math.cos(hero.aim) * ahead - Math.sin(hero.aim) * beside, y: hero.y + Math.sin(hero.aim) * ahead + Math.cos(hero.aim) * beside });
    const spots = [at(far, 0), at(far - 20, 85), at(far - 20, -85), at(far - 95, 0)].slice(0, special.count + extraOf(hero, "trapChain"));
    const set = { hits: new Map(), chained: false }; // the traps from one tap know about each other
    for (const spot of spots) {
      if (lineBlocked(world.room, hero.x, hero.y, spot.x, spot.y)) Object.assign(spot, { x: hero.x + (spot.x - hero.x) * 0.3, y: hero.y + (spot.y - hero.y) * 0.3 });
      keepInRoom(world.room, spot, 20);
      world.zones.push({ ...friendlyZone(world, "trap", hero, spot, special.radius, special.seconds + extraOf(hero, "trapSeconds")), set, fuse: 0 });
    }
    tell(world, "trapSet", hero.x, hero.y, 0, hero.slot);
  },
  // ----- Elementalist -----
  meteor(world, hero, special) {
    const { radius } = special, spot = crowdSpot(world, hero, special.range, radius), near = Math.min(45, farApart(hero, spot) / 2), way = awayFrom(spot, hero);
    // Monsters walk to you while the rock is falling, so it lands a little closer to you.
    world.zones.push(friendlyZone(world, "meteor", hero, { x: spot.x + Math.cos(way) * near, y: spot.y + Math.sin(way) * near }, radius, special.falls));
    tell(world, "meteorUp", hero.x, hero.y, 0, hero.slot);
  },
  blizzard(world, hero, special) {
    clearMine(world, hero, "blizzard");
    const spot = crowdSpot(world, hero, special.range, special.radius);
    world.zones.push({ ...friendlyZone(world, "blizzard", hero, spot, special.radius, special.seconds + extraOf(hero, "blizzardSeconds")), tickWait: 0.3, stay: new Map(), breaks: !!extraOf(hero, "icebreaker"), frozen: null });
    tell(world, "blizzard", spot.x, spot.y, special.radius, hero.slot);
  },
  // Lightning that jumps from monster to monster, and never hits the same one twice.
  chain(world, hero, special) {
    const first = world.foes.find((f) => f.id === hero.target && !f.gone) || findTarget(world, hero, special.range);
    if (!first) return;
    const hit = [first], reach = special.reach * moreOf(hero, "chainReach"), more = moreOf(hero, "chainDamage");
    while (hit.length <= special.jumps) {
      const from = hit[hit.length - 1];
      const next = foesNear(world, from, reach).filter((f) => !hit.includes(f) && !lineBlocked(world.room, from.x, from.y, f.x, f.y)).sort((a, b) => farApart(a, from) - farApart(b, from))[0];
      if (!next) break;
      hit.push(next);
    }
    const alone = hit.length === 1 ? special.alone * moreOf(hero, "aloneDamage") : 0, last = hit[hit.length - 1];
    tell(world, "thunder", first.x, first.y, 0, hero.slot);
    hit.forEach((foe, i) => {
      const from = i ? hit[i - 1] : hero;
      tell(world, "zap", from.x, from.y, (limit(Math.round(foe.x - from.x), -499, 499) + 500) * 1000 + limit(Math.round(foe.y - from.y), -499, 499) + 500, hero.slot);
      specialHit(world, hero, foe, special.power * more * (i ? special.jumpPower : 1) + alone, from, { push: 60, lucky: true });
    });
    if (extraOf(hero, "stormSeed")) world.zones.push({ ...friendlyZone(world, "seed", hero, last, 110, 1), foe: null, on: last });
  },
});

// ----- What they leave on the floor -----
Object.assign(friendlyZones, { storm: stepStorm, trap: stepTrap, meteor: stepMeteor, flame: stepFlame, blizzard: stepBlizzard, seed: stepSeed });
// Time goes on. Says no when the thing is over.
function zoneLives(world, zone) {
  zone.time += tickSeconds;
  if (zone.time < zone.total && world.heroes.includes(zone.hero)) return true;
  zone.done = true;
  return false;
}
function stepStorm(world, zone) {
  if (!zoneLives(world, zone) || !zone.powers.length) return;
  zone.tickWait -= tickSeconds;
  if (zone.tickWait > 0) return;
  zone.tickWait += zone.every;
  const power = zone.powers.shift(), { hero } = zone, inside = foesNear(world, zone, zone.r);
  tell(world, "rain", zone.x, zone.y, zone.r, hero.slot);
  pokeHazards(world, zone, zone.r, hero);
  for (const foe of inside) specialHit(world, hero, foe, power, zone, { lucky: true });
  if (!zone.seeks || zone.powers.length) return;
  // Seeking Rain: the last arrows also find one monster outside the circle.
  const other = foesNear(world, zone, zone.r + 260).filter((f) => !inside.includes(f)).sort((a, b) => isMarked(hero, b) - isMarked(hero, a) || farApart(a, zone) - farApart(b, zone))[0];
  if (!other) return;
  tell(world, "rain", other.x, other.y, 45, hero.slot);
  specialHit(world, hero, other, 0.8, zone);
}
function stepTrap(world, zone) {
  if (!zoneLives(world, zone)) return; // too old: it just goes away
  const { special } = zone.hero.stats;
  if (zone.time < special.arm) return;
  if (zone.fuse > 0) { zone.fuse -= tickSeconds; if (zone.fuse <= 0) trapBoom(world, zone); return; }
  if (foesNear(world, zone, special.step).length) trapBoom(world, zone);
}
function trapBoom(world, zone) {
  const { hero, set } = zone, slow = extraOf(hero, "trapSlow") / 100, first = !set.chained;
  zone.done = true;
  set.chained = true;
  tell(world, "trapBoom", zone.x, zone.y, zone.r, hero.slot);
  pokeHazards(world, zone, zone.r, hero);
  for (const foe of foesNear(world, zone, zone.r)) {
    const hits = set.hits.get(foe.id) || 0;
    if (hits >= 2) continue; // two traps are enough for one monster
    set.hits.set(foe.id, hits + 1);
    if (slow) coolFoe(foe, slow, 2);
    specialHit(world, hero, foe, hero.stats.special.power * moreOf(hero, "trapDamage") * (zone.mega || 1), zone, { push: 150, lucky: true, crack: hero.stats.special.crack });
  }
  if (!first || !extraOf(hero, "trapChain")) return;
  // Chain Traps: only the first boom wakes up one more trap, so it can't go on forever.
  const next = world.zones.filter((z) => z.kind === "trap" && z.set === set && !z.done && farApart(z, zone) < 200).sort((a, b) => farApart(a, zone) - farApart(b, zone))[0];
  if (next) next.fuse = 0.25;
}
function stepMeteor(world, zone) {
  if (zoneLives(world, zone)) return;
  const { hero } = zone, { special } = hero.stats;
  if (!world.heroes.includes(hero)) return;
  tell(world, "impact", zone.x, zone.y, zone.r, hero.slot);
  pokeHazards(world, zone, zone.r, hero);
  for (const foe of foesNear(world, zone, zone.r)) specialHit(world, hero, foe, special.power * moreOf(hero, "meteorDamage"), zone, { push: 240, lucky: true, crack: special.crack });
  // The fire. All the fires from one meteor share "burned", so standing in two doesn't hurt twice.
  clearMine(world, hero, "flame");
  const burned = new Map(), more = moreOf(hero, "fireDamage"), longer = extraOf(hero, "fireSeconds");
  const light = (spot, r, seconds, power) => { keepInRoom(world.room, spot, 20); world.zones.push({ ...friendlyZone(world, "flame", hero, spot, r, seconds + longer), power: power * more, burned, tickWait: 0.5 }); };
  light({ x: zone.x, y: zone.y }, special.fireSize, special.fireSeconds, special.firePower);
  if (extraOf(hero, "fragments")) for (const side of [-1, 1]) light({ x: zone.x + side * 115, y: zone.y + side * 25 }, special.fireSize * 0.7, 3, 0.2);
}
function stepFlame(world, zone) {
  if (!zoneLives(world, zone)) return;
  zone.tickWait -= tickSeconds;
  if (zone.tickWait > 0) return;
  zone.tickWait += 1;
  for (const foe of foesNear(world, zone, zone.r)) {
    if (world.time - (zone.burned.has(foe.id) ? zone.burned.get(foe.id) : -9) < 0.9) continue;
    zone.burned.set(foe.id, world.time);
    specialHit(world, zone.hero, foe, zone.power, zone, { tick: true });
  }
}
function stepBlizzard(world, zone) {
  if (!zoneLives(world, zone)) return;
  const { hero } = zone, { special } = hero.stats, inside = foesNear(world, zone, zone.r);
  for (const foe of inside) coolFoe(foe, special.slow + extraOf(hero, "blizzardSlow") / 100, 0.3);
  if (zone.breaks) iceBreaks(world, zone, inside);
  zone.tickWait -= tickSeconds;
  if (zone.tickWait > 0) return;
  zone.tickWait += 1;
  for (const foe of inside) specialHit(world, hero, foe, special.power * moreOf(hero, "blizzardDamage"), zone, { tick: true });
}
// Icebreaker: the first monster that stays 2 seconds freezes, and then the ice bursts. Once for each Blizzard.
function iceBreaks(world, zone, inside) {
  if (zone.frozen) {
    zone.frozen.left -= tickSeconds;
    if (zone.frozen.left > 0) return;
    const { foe } = zone.frozen;
    zone.breaks = false;
    tell(world, "shatter", foe.x, foe.y, 95, zone.hero.slot);
    for (const other of foesNear(world, foe, 95)) specialHit(world, zone.hero, other, 0.9, foe);
    return;
  }
  for (const foe of inside) {
    zone.stay.set(foe.id, (zone.stay.get(foe.id) || 0) + tickSeconds);
    if (zone.stay.get(foe.id) < 2) continue;
    zone.frozen = { foe, left: 0.8 };
    if (!foe.about.boss && !foe.about.elite) chillFoe(foe, 0.8, 0); // champions and bosses don't freeze, but the ice still bursts
    return;
  }
}
function stepSeed(world, zone) { // Storm Seed: one more little burst where the lightning ended
  if (!zone.on.gone) Object.assign(zone, { x: zone.on.x, y: zone.on.y });
  if (zoneLives(world, zone)) return;
  tell(world, "seed", zone.x, zone.y, zone.r, zone.hero.slot);
  for (const foe of foesNear(world, zone, zone.r).sort((a, b) => farApart(a, zone) - farApart(b, zone)).slice(0, 3)) specialHit(world, zone.hero, foe, 0.9, zone);
}

// ----- The hawk -----
// It flies over walls. It likes your marked monster best, then the one you're fighting, then the closest.
function stepHawk(world, ally) {
  const { hero } = ally, { special } = hero.stats, around = foesNear(world, hero, 480);
  if (ally.act) { ally.actTime += tickSeconds; if (ally.actTime >= ally.actLength) ally.act = ""; }
  const near = (list) => list.sort((a, b) => farApart(a, ally) - farApart(b, ally))[0] || null;
  if (ally.dives && ally.target && ally.target.gone) { // Relay Hunt: straight on to the next one, once
    const next = near(around);
    if (next) { Object.assign(ally, { dives: 0, diving: true, target: next, wait: 0 }); markFoe(world, hero, next); tell(world, "hawk", ally.x, ally.y, 0, hero.slot); }
  }
  if (!ally.diving) ally.target = (hero.mark && around.includes(hero.mark.foe) && hero.mark.foe) || around.find((f) => f.id === hero.target) || near(around);
  else if (ally.target.gone) ally.diving = false;
  const { target } = ally, circle = world.time * 2.2 + ally.id;
  const goal = target && !target.gone ? target : { x: hero.x + Math.cos(circle) * 60, y: hero.y + Math.sin(circle) * 40, radius: 0 }, far = farApart(ally, goal) - goal.radius;
  if (target && !target.gone && far < 34) {
    if (ally.wait > 0) return;
    const power = ally.diving ? 0.9 : special.power * moreOf(hero, "hawkDamage");
    specialHit(world, hero, target, power * (isMarked(hero, target) ? moreOf(hero, "tagTeam") : 1), ally, { push: 40 });
    Object.assign(ally, { act: "swing", actTime: 0, wait: special.every, diving: false });
    return;
  }
  if (far < 8) return;
  const step = Math.min(far, (ally.diving ? 800 : 400) * tickSeconds);
  ally.face = awayFrom(ally, goal);
  ally.x += Math.cos(ally.face) * step;
  ally.y += Math.sin(ally.face) * step;
}
