// ===== SPECIAL MOVES: what happens when you tap the special button =====
// data/specs.js has the numbers. Talents add to them, and "bonus" says how much.
// One tap wakes up special gear once. Whatever a special leaves behind (a circle, a ghost) never does.
const moreOf = (hero, what) => 1 + (hero.stats.bonus[what] || 0) / 100; // 20 percent more is 1.2
const extraOf = (hero, what) => hero.stats.bonus[what] || 0;

// "power" 1 is one second of this class's normal attacks. See "punch" in heroStats.
function specialHit(world, hero, foe, power, from, more = {}) {
  hurtFoe(world, foe, power * hero.stats.punch * hero.stats.damage * hero.stats.magic, { hero, way: awayFrom(from, foe), push: 0, breaks: true, ...more });
}
function specialLands(world, hero, special) {
  hero.afterSpecial = tune.talents.after;
  if (hero.stats.talent === "fleet") hero.fleet = 3;
  gearDo(world, hero, "special");
  specialJobs[special.kind](world, hero, special);
}

const specialJobs = {
  // A safe circle. Each hero has one, so a new one takes the old one away.
  bastion(world, hero, special) {
    const radius = special.radius * moreOf(hero, "bastionSize");
    for (const zone of world.zones) if (zone.kind === "bastion" && zone.hero === hero) zone.done = true;
    world.zones.push({ ...friendlyZone(world, "bastion", hero, hero, radius, special.seconds + extraOf(hero, "bastionSeconds")), guard: special.guard, heal: extraOf(hero, "bastionHeal") / 100, follows: !!extraOf(hero, "bastionFollows"), tickWait: 2 });
    tell(world, "bastion", hero.x, hero.y, radius, hero.slot);
  },
  // Smash the floor next to a monster, or in front of you.
  seismic(world, hero, special) {
    const foe = world.foes.find((f) => f.id === hero.target && !f.gone), far = foe ? Math.min(special.reach, farApart(hero, foe)) : special.reach * 0.6;
    const spot = { x: hero.x + Math.cos(hero.aim) * far, y: hero.y + Math.sin(hero.aim) * far }, radius = special.radius * moreOf(hero, "slamSize");
    tell(world, "seismic", spot.x, spot.y, radius, hero.slot);
    pokeHazards(world, spot, radius, hero);
    for (const other of foesNear(world, spot, radius)) {
      if (!other.about.boss && !other.about.elite) stunFoe(world, other, special.stun);
      specialHit(world, hero, other, special.power * moreOf(hero, "slamDamage"), spot, { push: special.push, lucky: true });
    }
    const again = extraOf(hero, "aftershock") / 100;
    if (again) world.zones.push({ ...friendlyZone(world, "shock", hero, spot, radius, 1), power: again });
    if (!extraOf(hero, "faultLine")) return;
    const already = new Set(); // one crack for each monster, never both
    for (const turn of [-0.6, 0.6]) crackFloor(world, hero, spot, hero.aim + turn, already);
  },
  // A ghost knight that fights by itself for a while. Each hero has one.
  spirit(world, hero, special) {
    world.allies = world.allies.filter((a) => a.hero !== hero);
    const id = world.nextId++, side = Math.cos(hero.aim) < 0 ? -1 : 1, ally = {
      id, slot: "ally" + id, kind: "knight", hero, x: hero.x + side * 46, y: hero.y + 12, face: hero.aim, pushX: 0, pushY: 0, radius: 20,
      time: 0, total: special.seconds + extraOf(hero, "spiritSeconds"), act: "", actTime: 0, actLength: 0.35, struck: false, wait: 0.5, target: null, oath: !!extraOf(hero, "oathkeeper"),
    };
    keepInRoom(world.room, ally, ally.radius);
    world.allies.push(ally);
    tell(world, "spirit", ally.x, ally.y, 0, hero.slot);
    for (const foe of foesNear(world, ally, special.reach)) if (!foe.about.boss && !foe.about.elite) Object.assign(foe, { decoy: ally, decoyLeft: special.distract, thinkWait: 0 });
    if (extraOf(hero, "spiritShield")) giveShield(world, hero, extraOf(hero, "spiritShield") / 100, 4);
  },
  // One giant arrow
  pierce(world, hero, special) {
    tell(world, "pierce", hero.x, hero.y, hero.aim * 100, hero.slot);
    shoot(world, hero, { ...special, damage: special.damage * hero.stats.magic }, hero.aim);
  },
  frost(world, hero, special) {
    const { talent } = hero.stats, foe = world.foes.find((f) => f.id === hero.target);
    const spot = foe ? { x: foe.x, y: foe.y } : { x: hero.x + Math.cos(hero.aim) * 170, y: hero.y + Math.sin(hero.aim) * 170 }, radius = special.radius * (talent === "bigBurst" ? 1.4 : 1);
    tell(world, "frost", hero.x, hero.y, hero.aim * 100, hero.slot);
    if (talent === "kindFrost") for (const friend of heroesUp(world)) if (farApart(friend, hero) < 270) healHero(world, friend, friend.stats.health * 0.12);
    tell(world, "ice", spot.x, spot.y, radius, hero.slot);
    pokeHazards(world, spot, radius, hero);
    for (const other of [...world.foes]) {
      if (farApart(other, spot) - other.radius > radius) continue;
      chillFoe(other, special.freeze + (talent === "deepFreeze" ? 1.2 : 0), special.slow);
      hurtFoe(world, other, special.damage * hero.stats.damage * hero.stats.magic, { hero, way: awayFrom(spot, other), push: 0, lucky: true });
    }
  },
};

// ----- Things a special leaves on the floor -----
const friendlyZone = (world, kind, hero, { x, y }, r, seconds) => ({ id: world.nextId++, kind, shape: "circle", x, y, r, angle: 0, half: 0, time: 0, total: seconds, tickWait: 0, hero, fromX: 0, fromY: 0 });
const friendlyZones = { ember: stepFire, bastion: stepBastion, shock: stepShock };
function stepBastion(world, zone) {
  const { hero } = zone;
  zone.time += tickSeconds;
  if (zone.time >= zone.total || !world.heroes.includes(hero)) { zone.done = true; return; }
  if (zone.follows && hero.state === "up") Object.assign(zone, { x: hero.x, y: hero.y });
  zone.tickWait -= tickSeconds;
  if (zone.tickWait > 0) return;
  zone.tickWait = 2;
  // Two circles on top of each other don't heal twice.
  if (zone.heal) for (const friend of heroesUp(world)) if (farApart(friend, zone) < zone.r && friend.glow <= 0) { friend.glow = 1.8; healHero(world, friend, friend.stats.health * zone.heal); }
}
const bastionGuard = (world, hero) => Math.max(0, ...world.zones.filter((z) => z.kind === "bastion" && !z.done && farApart(hero, z) < z.r).map((z) => z.guard));
function stepShock(world, zone) { // the floor shakes one more time
  zone.time += tickSeconds;
  if (zone.time < zone.total) return;
  zone.done = true;
  tell(world, "shock", zone.x, zone.y, zone.r, zone.hero.slot);
  for (const foe of foesNear(world, zone, zone.r)) specialHit(world, zone.hero, foe, zone.power, zone);
}
function crackFloor(world, hero, spot, way, already) {
  const line = { ...spot, shape: "line", angle: way, half: 30, r: freeLine(world.room, spot.x, spot.y, way, 230, 8, false) };
  tell(world, "crack", spot.x, spot.y, way * 100, hero.slot);
  for (const foe of [...world.foes]) {
    if (foe.gone || foe.spawning > 0 || already.has(foe.id) || !insideZone(line, foe, foe.radius * 2.5)) continue;
    already.add(foe.id);
    specialHit(world, hero, foe, 0.6, spot);
  }
}

// ----- Helpers that fight next to you -----
function stepAllies(world) {
  for (const ally of world.allies) stepAlly(world, ally);
  world.allies = world.allies.filter((a) => a.time < a.total && world.heroes.includes(a.hero));
}
function stepAlly(world, ally) {
  const { hero } = ally, { special } = hero.stats;
  ally.time += tickSeconds;
  ally.wait -= tickSeconds;
  if (ally.oath) stopShot(world, ally);
  if (ally.act) {
    ally.actTime += tickSeconds;
    if (!ally.struck && ally.actTime > 0.14) {
      ally.struck = true;
      if (ally.target && !ally.target.gone && farApart(ally, ally.target) < 100 + ally.target.radius) specialHit(world, hero, ally.target, special.power * moreOf(hero, "spiritDamage"), ally, { push: 60 });
    }
    if (ally.actTime >= ally.actLength) ally.act = "";
    return;
  }
  // It fights whoever is closest to it, but never far away from its hero.
  const foe = foesNear(world, hero, 380).sort((a, b) => farApart(a, ally) - farApart(b, ally))[0] || null, goal = foe || { x: hero.x - Math.cos(hero.face) * 50, y: hero.y + 14 };
  const far = farApart(ally, goal) - (foe ? foe.radius : 0), way = foe ? wayTo(world, ally, { x: foe.x, y: foe.y, slot: "foe" + foe.id }) : awayFrom(ally, goal);
  ally.target = foe;
  if (foe && far < 52 && ally.wait <= 0) { Object.assign(ally, { act: "swing", actTime: 0, struck: false, face: awayFrom(ally, foe), wait: special.every }); return; }
  if (far < (foe ? 40 : 20)) return;
  ally.face = way;
  walkStep(world.room, ally, Math.cos(way), Math.sin(way), 270, ally.radius);
}
// Oathkeeper: jump in front of one arrow that is about to hit somebody.
function stopShot(world, ally) {
  const shot = world.shots.find((s) => s.foe && s.left > 0 && heroesUp(world).some((h) => farApart(h, s) < 105));
  if (!shot) return;
  ally.oath = false;
  shot.left = 0;
  Object.assign(ally, { x: shot.x, y: shot.y });
  keepInRoom(world.room, ally, ally.radius);
  tell(world, "oath", ally.x, ally.y, 115, ally.hero.slot);
  for (const foe of foesNear(world, ally, 115)) specialHit(world, ally.hero, foe, 0.8, ally, { push: 160 });
}

// ----- Shields: they soak up hits, and then they're gone -----
// Shields add up, but never past "mostShield" in settings.js.
function giveShield(world, hero, part, seconds) {
  if (!isUp(hero)) return;
  hero.shield = Math.min(hero.stats.health * tune.hero.mostShield, hero.shield + hero.stats.health * part);
  hero.shieldLeft = Math.max(hero.shieldLeft, seconds);
  tell(world, "shieldUp", hero.x, hero.y, hero.shield, hero.slot);
}
// "rest" for things that need a break, the same clock that special gear uses
function rested(world, hero, what, seconds) {
  if (world.time < (hero.gearRest[what] || 0)) return false;
  hero.gearRest[what] = world.time + seconds;
  return true;
}
function steadfast(world, hero) { // the Guardian's passive
  const { passive } = classes[hero.person.cls];
  if (!passive || passive.id !== "steadfast" || !isUp(hero) || !rested(world, hero, "steadfast", passive.rest)) return;
  giveShield(world, hero, passive.shield * moreOf(hero, "steadfast"), passive.seconds);
}
function rescueGuard(world, helper, friend) {
  const part = extraOf(helper, "rescueShield") / 100;
  if (part && rested(world, helper, "rescueGuard", 10)) for (const hero of [helper, friend]) giveShield(world, hero, part, 4);
}
