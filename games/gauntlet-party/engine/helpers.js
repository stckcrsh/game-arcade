// ===== SPECIAL MOVES for the Warden, the Engineer and the Spiritbinder =====
// They grow things, build things and call ghosts. Helpers that fight use the same code as pets (engine/pets.js).
// The numbers are in data/specs.js, and talents add to them.

// A straight zap from one spot to another. The screen draws the line. (v is how far right and how far down.)
const zapLine = (world, kind, from, to, slot) => tell(world, kind, from.x, from.y, (limit(Math.round(to.x - from.x), -499, 499) + 500) * 1000 + limit(Math.round(to.y - from.y), -499, 499) + 500, slot);
const canSee = (world, from, foe) => !lineBlocked(world.room, from.x, from.y, foe.x, foe.y);
function flyTo(pet, goal, speed, stop = 0) { // over walls, like the hawk
  const far = farApart(pet, goal), step = Math.min(Math.max(0, far - stop), speed * tickSeconds);
  if (step <= 0) return;
  pet.face = awayFrom(pet, goal);
  pet.x += Math.cos(pet.face) * step;
  pet.y += Math.sin(pet.face) * step;
}
const shieldFriends = (world, spot, reach, part) => { for (const friend of heroesUp(world)) if (farApart(friend, spot) < reach) giveShield(world, friend, part, 4); };

// ----- Always on: Handywork (Engineer) and Soul Echo (Spiritbinder) -----
function handywork(world, hero, passive, foe) {
  const target = foe.gone ? closestTo(hero, foesNear(world, hero, 260).filter((f) => canSee(world, hero, f))) : foe;
  if (!target || !rested(world, hero, "handywork", passive.rest)) return;
  zapLine(world, "pew", hero, target, hero.slot);
  specialHit(world, hero, target, passive.power * moreOf(hero, "handywork"), hero);
  const more = extraOf(hero, "shrapnel") / 100;
  if (more) for (const other of foesNear(world, target, 75, target)) specialHit(world, hero, other, more, target);
}
function soulEcho(world, hero, passive, foe) {
  if (foe.gone || !rested(world, hero, "soulEcho", passive.rest)) return;
  tell(world, "echoHit", foe.x, foe.y, 0, hero.slot);
  specialHit(world, hero, foe, passive.power * moreOf(hero, "soulEcho"), hero);
  if (extraOf(hero, "echoShield")) giveShield(world, hero, extraOf(hero, "echoShield") / 100, 2);
}
// Spirit Possession: every third hit bursts while you glow.
function soulBurst(world, hero, foe) {
  const { special } = hero.stats;
  if (++hero.possessHits % 3) return;
  tell(world, "soulBurst", foe.x, foe.y, special.radius, hero.slot);
  for (const other of foesNear(world, foe, special.radius)) specialHit(world, hero, other, special.power * moreOf(hero, "burstDamage"), foe);
  if (hero.possessHits !== 3 || !extraOf(hero, "transcend")) return;
  tell(world, "soulWave", hero.x, hero.y, 175, hero.slot); // Transcendent Form: once for each special
  for (const other of foesNear(world, hero, 175)) { coolFoe(other, 0.2, 2); specialHit(world, hero, other, 1, hero, { push: 120 }); }
}

Object.assign(specialJobs, {
  // ----- Warden -----
  grove(world, hero, special) {
    clearMine(world, hero, "grove");
    world.zones.push({ ...friendlyZone(world, "grove", hero, hero, special.radius, special.seconds + extraOf(hero, "fieldSeconds")), tickWait: 0.5, healWait: 0.5 });
    tell(world, "groveUp", hero.x, hero.y, special.radius, hero.slot);
  },
  vines(world, hero, special) {
    clearMine(world, hero, "vines");
    const radius = special.radius * moreOf(hero, "fieldSize"), spot = crowdSpot(world, hero, special.range, radius);
    tell(world, "vinesUp", spot.x, spot.y, radius, hero.slot);
    pokeHazards(world, spot, radius, hero);
    foesNear(world, spot, radius).sort((a, b) => farApart(a, spot) - farApart(b, spot)).forEach((foe, i) => {
      const grabbed = i < 2 && extraOf(hero, "grasping"), tough = foe.about.boss || foe.about.elite;
      if (grabbed && !tough) stunFoe(world, foe, 0.8);
      specialHit(world, hero, foe, special.burst * moreOf(hero, "burstDamage") + (grabbed && tough ? 0.4 : 0), spot, { lucky: true });
    });
    world.zones.push({ ...friendlyZone(world, "vines", hero, spot, radius, special.seconds + extraOf(hero, "fieldSeconds")), tickWait: 1 });
  },
  treant(world, hero, special) {
    const tree = callPet(world, hero, special, { news: "treeUp", radius: 22 });
    lookAtMe(world, tree, special);
    if (extraOf(hero, "shelter")) shieldFriends(world, tree, 230, extraOf(hero, "shelter") / 100);
  },
  // ----- Engineer -----
  turret(world, hero, special) {
    const build = (kind, ahead, beside, more) => {
      const spot = { x: hero.x + Math.cos(hero.aim) * ahead - Math.sin(hero.aim) * beside, y: hero.y + Math.sin(hero.aim) * ahead + Math.cos(hero.aim) * beside };
      const free = canSee(world, hero, spot) ? spot : { x: hero.x, y: hero.y };
      return callPet(world, hero, special, { kind, stays: true, news: "built", ...free, ...more });
    };
    build("turret", 50, 0, { share: 1 });
    if (extraOf(hero, "twinTurret")) build("miniTurret", 20, 62, { share: 0.5, also: true });
  },
  drone(world, hero, special) {
    callPet(world, hero, special, { news: "built", flies: true, y: hero.y - 10, blocks: extraOf(hero, "petBig") ? 2 : 0 });
    const part = extraOf(hero, "supportDrone") / 100, friend = closestTo(hero, heroesUp(world).filter((h) => h !== hero)) || hero;
    if (part) giveShield(world, friend, part, 4);
  },
  // Mines are traps that land around you. They use the Ranger's trap code.
  mines(world, hero, special) {
    clearMine(world, hero, "mine");
    const set = { hits: new Map(), chained: true };
    [[0, 100], [2.1, 105], [-2.1, 105]].forEach(([turn, far], i) => {
      const way = hero.aim + turn, mega = !i && extraOf(hero, "megaMine"), spot = { x: hero.x + Math.cos(way) * far, y: hero.y + Math.sin(way) * far };
      if (!canSee(world, hero, spot)) Object.assign(spot, { x: hero.x + Math.cos(way) * 30, y: hero.y + Math.sin(way) * 30 });
      keepInRoom(world.room, spot, 20);
      world.zones.push({ ...friendlyZone(world, "mine", hero, spot, special.radius * moreOf(hero, "trapSize") * (mega ? 1.3 : 1), special.seconds + extraOf(hero, "trapSeconds")), set, fuse: 0, half: mega ? 1 : 0, mega: mega ? 1.8 : 1 }); // "half" tells the screen which one is the MEGA mine
    });
    tell(world, "trapSet", hero.x, hero.y, 0, hero.slot);
  },
  // ----- Spiritbinder -----
  ghosts(world, hero, special) {
    const count = special.count + extraOf(hero, "fourthGhost"), set = { burst: extraOf(hero, "gathered") / 100 }; // the ghosts from one tap know about each other
    for (let i = 0; i < count; i++) {
      const way = hero.aim + (i - (count - 1) / 2) * 0.9;
      callPet(world, hero, special, { kind: "ghost", also: i > 0, news: i ? "" : "ghostsUp", x: hero.x + Math.cos(way) * 44, y: hero.y + Math.sin(way) * 44, wait: 0.3 + i * 0.12, share: i < special.count ? 1 : 0.6, set });
    }
  },
  soulGuard(world, hero, special) {
    const ghost = callPet(world, hero, special, { news: "ghostsUp", radius: 20 });
    giveShield(world, hero, special.shield + extraOf(hero, "bearShield") / 100, 4);
    lookAtMe(world, ghost, special);
  },
  possess(world, hero, special) {
    Object.assign(hero, { possessed: special.seconds + extraOf(hero, "buffSeconds"), possessHits: 0 });
    tell(world, "possess", hero.x, hero.y, 0, hero.slot);
  },
});

// ----- Helpers: what they do each moment -----
Object.assign(petSteps, {
  treant(world, pet, special) { petHunts(world, pet, closestTo(pet, foesNear(world, pet.hero, 340)), { speed: 225, every: special.every }); },
  turret(world, pet, special) { helperShoots(world, pet, special, closestTo(pet, foesNear(world, pet, special.range).filter((f) => canSee(world, pet, f)))); },
  miniTurret(world, pet, special) { petSteps.turret(world, pet, special); },
  drone(world, pet, special) {
    const { hero } = pet, turn = world.time * 1.6 + pet.id;
    flyTo(pet, { x: hero.x + Math.cos(turn) * 62, y: hero.y + Math.sin(turn) * 40 }, 360);
    if (pet.blocks) droneBlocks(world, pet);
    helperShoots(world, pet, special, foesNear(world, hero, special.range).find((f) => f.id === hero.target) || closestTo(pet, foesNear(world, hero, special.range)));
  },
  // Every ghost likes a monster that no other ghost is chasing yet.
  ghost(world, pet, special) {
    const foe = ownTarget(world, pet, 420);
    pet.target = foe;
    if (foe && farApart(pet, foe) < 46 + foe.radius) {
      if (pet.wait <= 0) Object.assign(pet, { act: "swing", actTime: 0, actLength: 0.35, struck: false, face: awayFrom(pet, foe), wait: special.every });
      return;
    }
    flyTo(pet, foe || pet.hero, 330, foe ? 0 : 60);
  },
  soulGuard(world, pet, special) { petHunts(world, pet, closestTo(pet, foesNear(world, pet.hero, 360)), { speed: 275, every: special.every }); },
});
function ownTarget(world, pet, reach) { // helpers from the same tap have the same "set"
  const foes = foesNear(world, pet.hero, reach), taken = world.allies.filter((a) => a !== pet && a.set === pet.set).map((a) => a.target);
  return (foes.includes(pet.target) && pet.target) || closestTo(pet, foes.filter((f) => !taken.includes(f))) || closestTo(pet, foes);
}
// Turrets and drones shoot a line that always hits.
function helperShoots(world, pet, special, foe) {
  if (!foe) return;
  pet.face = awayFrom(pet, foe);
  if (pet.wait > 0) return;
  const { hero } = pet;
  pet.hits++;
  Object.assign(pet, { act: "swing", actTime: 0, actLength: 0.2, struck: true, wait: special.every / moreOf(hero, "petHaste") });
  zapLine(world, "pew", pet, foe, hero.slot);
  specialHit(world, hero, foe, special.power * (pet.share || 1) * moreOf(hero, "petDamage"), pet, { push: 30 });
  const shock = extraOf(hero, "shockShells") / 100;
  if (!shock || pet.hits % 3) return;
  tell(world, "shells", foe.x, foe.y, 75, hero.slot);
  for (const other of foesNear(world, foe, 75)) specialHit(world, hero, other, shock * (pet.share || 1), foe);
}
function droneBlocks(world, pet) { // Drone Escort: stop a shot that is about to hit somebody, and zap back
  const shot = world.shots.find((s) => s.foe && s.left > 0 && farApart(s, pet.hero) < 170 && heroesUp(world).some((h) => farApart(h, s) < 85));
  if (!shot) return;
  pet.blocks--;
  shot.left = 0;
  tell(world, "shells", shot.x, shot.y, 40, pet.hero.slot);
  const foe = closestTo(pet, foesNear(world, pet.hero, 420));
  if (!foe) return;
  zapLine(world, "pew", shot, foe, pet.hero.slot);
  specialHit(world, pet.hero, foe, 0.6, pet);
}
Object.assign(petStrikes, {
  treant(world, pet) { // a wide swing that can hit a few monsters
    const { hero } = pet;
    for (const foe of foesNear(world, pet, 92)) if (angleGap(awayFrom(pet, foe), pet.face) < 1.3) specialHit(world, hero, foe, hero.stats.special.power * moreOf(hero, "petDamage"), pet, { push: 150 });
  },
  ghost(world, pet, foe) {
    const { hero } = pet, { burst } = pet.set;
    specialHit(world, hero, foe, hero.stats.special.power * pet.share * moreOf(hero, "petDamage"), pet, { push: 25 });
    if (!burst) return;
    pet.set.burst = 0; // Gathered Souls: only the very first hit
    tell(world, "soulBurst", foe.x, foe.y, 80, hero.slot);
    for (const other of foesNear(world, foe, 80)) specialHit(world, hero, other, burst, foe);
  },
  soulGuard(world, pet, foe) { specialHit(world, pet.hero, foe, pet.hero.stats.special.power * moreOf(pet.hero, "petDamage"), pet, { push: 120 }); },
});
Object.assign(petEnds, { // only when their time is really over, never when a room ends
  treant(world, pet) {
    if (!pet.big) return;
    world.zones.push({ ...friendlyZone(world, "garden", pet.hero, pet, 95, 4), healed: new Set(), thorns: 0.25, tickWait: 0.5 });
    tell(world, "garden", pet.x, pet.y, 95, pet.hero.slot);
  },
  soulGuard(world, pet) {
    if (!pet.big) return;
    tell(world, "soulWave", pet.x, pet.y, 165, pet.hero.slot);
    for (const foe of foesNear(world, pet, 165)) specialHit(world, pet.hero, foe, 1, pet, { push: 160 });
    for (const friend of heroesUp(world)) if (friend === pet.hero || farApart(friend, pet) < 230) giveShield(world, friend, 0.06, 4);
  },
});

// ----- What they leave on the floor -----
function pokeInside(world, zone, power) { // once a second
  zone.tickWait -= tickSeconds;
  if (zone.tickWait > 0) return;
  zone.tickWait += 1;
  for (const foe of foesNear(world, zone, zone.r)) specialHit(world, zone.hero, foe, power, zone, { tick: true });
}
const friendsInside = (world, zone) => heroesUp(world).filter((h) => farApart(h, zone) < zone.r);
Object.assign(friendlyZones, {
  mine: stepTrap,
  grove(world, zone) {
    const { hero } = zone, { special } = hero.stats;
    if (!zoneLives(world, zone)) {
      if (!extraOf(hero, "renewal") || !world.heroes.includes(hero)) return;
      tell(world, "groveUp", zone.x, zone.y, zone.r, hero.slot); // Renewal: one big heal at the end
      for (const friend of friendsInside(world, zone)) { healHero(world, friend, friend.stats.health * 0.05); giveShield(world, friend, 0.05, 4); }
      return;
    }
    pokeInside(world, zone, special.power * moreOf(hero, "fieldDamage"));
    zone.healWait -= tickSeconds;
    if (zone.healWait > 0) return;
    zone.healWait += 2;
    // Two healing circles on top of each other don't heal twice. "glow" is the rest between heals.
    for (const friend of friendsInside(world, zone)) if (friend.glow <= 0) { friend.glow = 1.8; healHero(world, friend, friend.stats.health * (special.heal + extraOf(hero, "fieldHeal") / 100)); }
  },
  vines(world, zone) {
    if (!zoneLives(world, zone)) return;
    const { special } = zone.hero.stats;
    for (const foe of foesNear(world, zone, zone.r)) coolFoe(foe, special.slow, 0.3);
    pokeInside(world, zone, special.power);
  },
});
