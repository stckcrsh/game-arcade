// ===== SPECIAL GEAR: what it does in a fight =====
// data/items.js says when each effect starts and has its numbers. The code for it is here.
// "power" is 1 for Epic and 1.6 for Legendary.

// Something happened to this hero, so wake up every piece of gear that waits for it.
function gearDo(world, hero, when, foe = null, amount = 0) {
  for (const [id, power] of Object.entries(hero.stats.effects)) {
    const about = gearEffects[id];
    if (about.when !== when || (about.every && hero.hitCount % about.every)) continue;
    if (about.rest && world.time < (hero.gearRest[id] || 0)) continue;
    const did = gearJobs[id](world, hero, power, about, foe, amount);
    if (about.rest && did !== false) hero.gearRest[id] = world.time + about.rest;
  }
}
// "swing" is one attack. It may touch many monsters, but it counts only once.
function attackTouched(world, hero, foe, swing) {
  gearDo(world, hero, "hit", foe);
  if (swing.landed) return;
  swing.landed = true;
  hero.hitCount++;
  gearDo(world, hero, "landed", foe);
  passiveLands(world, hero, foe);
}

// Everything gear does is "extra". Extra hits never count as attacks, so they can't start more of themselves.
const gearHit = (world, hero, foe, damage, more = {}) => hurtFoe(world, foe, damage * hero.stats.damage * hero.stats.magic, { hero, breaks: true, ...more });
const foesNear = (world, spot, reach, not = null) => world.foes.filter((f) => f !== not && !f.gone && f.spawning <= 0 && farApart(f, spot) < reach + f.radius);
const awayFrom = (spot, thing) => Math.atan2(thing.y - spot.y, thing.x - spot.x);
// Gear can stop a monster for a moment, but then it needs a rest. Champions and kings only get slow.
function gearStop(world, foe, { freeze = 0, stun = 0 }) {
  if (foe.about.boss || foe.about.elite || foe.calm > 0) return;
  foe.calm = tune.gearCalm;
  if (freeze) chillFoe(foe, freeze, 0);
  if (stun) stunFoe(world, foe, stun);
}

const gearJobs = {
  // ----- Weapons -----
  storm(world, hero, power, about, foe) {
    const near = foesNear(world, foe, about.reach, foe).sort((a, b) => farApart(a, foe) - farApart(b, foe)).slice(0, Math.round(1 + power));
    for (const other of near) {
      tell(world, "zap", foe.x, foe.y, (Math.round(other.x - foe.x) + 500) * 1000 + Math.round(other.y - foe.y) + 500, hero.slot);
      gearHit(world, hero, other, about.damage * power);
    }
  },
  winter(world, hero, power, about, foe) {
    if (foe.gone) return;
    chillFoe(foe, 0, about.slow);
    if (world.dice() < about.chance * power) gearStop(world, foe, about);
  },
  crack(world, hero, power, about, foe) { if (!foe.gone) gearStop(world, foe, about); },
  quake(world, hero, power, about, foe) {
    tell(world, "quake", foe.x, foe.y, about.reach, hero.slot);
    for (const other of foesNear(world, foe, about.reach)) gearHit(world, hero, other, about.damage * power, { way: awayFrom(hero, other), push: about.push });
  },
  briar(world, hero, power, about, foe) { chillFoe(foe, 0, about.slow * power); },
  twin(world, hero, power, about, foe) {
    const other = foesNear(world, hero, about.reach, foe).filter((f) => !lineBlocked(world.room, hero.x, hero.y, f.x, f.y)).sort((a, b) => farApart(a, hero) - farApart(b, hero))[0];
    if (other) shoot(world, hero, { ...hero.stats.attack, damage: hero.stats.attack.damage * about.damage * power, through: 0 }, awayFrom(hero, other), { extra: true });
  },
  cinder(world, hero, power, about, foe) { lightFire(world, hero, foe, "cinder", power, about); },
  sparkler(world, hero, power, about, foe) {
    const spark = { shot: "dart", damage: about.damage * power, range: 170, speed: 460, push: 60 };
    for (let i = 0; i < about.sparks; i++) shoot(world, hero, spark, (i / about.sparks) * Math.PI * 2, { extra: true, x: foe.x, y: foe.y, already: new Set([foe.id]) });
  },
  frostglass(world, hero, power, about, foe) {
    foe.frost = (foe.frost || 0) + 1;
    if (foe.frost < about.stacks) return;
    foe.frost = 0;
    tell(world, "frostPop", foe.x, foe.y, about.reach, hero.slot);
    for (const other of foesNear(world, foe, about.reach)) {
      chillFoe(other, 0, about.slow);
      gearStop(world, other, about);
      gearHit(world, hero, other, about.damage * power);
    }
  },
  // ----- Everything else -----
  // "blast" means a pop did this. Pops never start more pops.
  boom(world, hero, power, about, foe, blast) {
    if (blast) return;
    tell(world, "boom", foe.x, foe.y, about.reach);
    for (const other of foesNear(world, foe, about.reach, foe)) gearHit(world, hero, other, about.damage * power, { breaks: false, way: awayFrom(foe, other), push: 200, blast: true });
  },
  mend(world, hero, power, about) { healHero(world, hero, hero.stats.health * about.heal * power); },
  thorns(world, hero, power, about, foe) { if (foe && !foe.gone) gearHit(world, hero, foe, about.damage * power, { way: awayFrom(hero, foe), push: 330 }); },
  ironroot(world, hero, power, about, foe, hurt) {
    if (hurt < hero.stats.health * about.big || hero.state !== "up") return false;
    hero.bark = about.seconds * power;
    tell(world, "bark", hero.x, hero.y, 0, hero.slot);
  },
  ember(world, hero, power, about) { lightFire(world, hero, hero, "ember", power, about); },
  echo(world, hero, power, about) {
    if (world.dice() >= about.chance * power) return;
    hero.specialWait = 0.6;
    tell(world, "echo", hero.x, hero.y, 0, hero.slot);
  },
  fleetstep(world, hero, power, about) { hero.fleet = Math.max(hero.fleet, about.seconds * power); },
  stoneheart(world, hero, power, about) { hero.brave = about.seconds * power; },
  lifebinder(world, hero, power, about) {
    tell(world, "wave", hero.x, hero.y, about.reach, hero.slot);
    for (const friend of heroesUp(world)) if (farApart(friend, hero) < about.reach) healHero(world, friend, friend.stats.health * about.heal * power);
  },
  finder(world, hero, power, about) {
    if (world.dice() >= about.chance * power) return;
    tell(world, "finder", hero.x, hero.y, 0, hero.slot);
    dropItem(world, hero, hero.x + 34, hero.y + 34, { luck: roomKinds[world.type].luck || 0 });
  },
};

// Some gear changes the attack itself.
function gearAttack(attack, effects) {
  if (effects.crack) attack.crush = 1 + gearEffects.crack.shield * effects.crack;
  if (effects.briar) attack.most = (attack.most || 1) + 1;
  if (effects.rail) Object.assign(attack, { through: attack.through + Math.round(1 + effects.rail), fade: gearEffects.rail.fade });
  return attack;
}
// How fast this hero helps a friend up. 1 is normal.
function helpSpeed(hero) {
  const { faster, least } = gearEffects.rescue, power = hero.stats.effects.rescue || 0;
  return Math.min(tune.revive.seconds / least, 1 + faster * power + (hero.stats.bonus.helpFaster || 0) / 100);
}

// ----- Friendly fire on the floor -----
// Each hero can only have a few, so five heroes can't cover the whole room.
function lightFire(world, hero, spot, from, power, about) {
  const mine = world.zones.filter((z) => z.kind === "ember" && z.hero === hero && z.from === from && !z.done);
  if (mine.length >= about.most) mine[0].done = true;
  world.zones.push({ id: world.nextId++, kind: "ember", from, shape: "circle", x: spot.x, y: spot.y, r: about.radius, angle: 0, half: 0, time: 0, total: about.seconds, tickWait: 0, damage: about.damage * power, hero, fromX: 0, fromY: 0 });
}
function stepFire(world, zone) {
  zone.time += tickSeconds;
  zone.tickWait -= tickSeconds;
  if (zone.time >= zone.total) zone.done = true;
  if (zone.done || zone.tickWait > 0) return;
  zone.tickWait = 0.5;
  for (const foe of foesNear(world, zone, zone.r)) gearHit(world, zone.hero, foe, zone.damage, { tick: true });
}
function helpedUp(world, helper, friend) {
  rescueGuard(world, helper, friend);
  gearDo(world, helper, "helped");
}
