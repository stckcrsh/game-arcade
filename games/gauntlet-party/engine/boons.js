// ===== POWERS IN A FIGHT: what each party power does =====
// world.boons is the list of powers this party has. It's part of the match and is never saved,
// so a new adventure always starts without any.
const hasBoon = (world, id) => world.boons.includes(id);

// Powers the party could be offered right now. Never one it already has.
function boonsLeft(world, step = world.step) {
  const alone = world.heroes.filter((h) => !h.away).length < 2, fresh = boonOrder.filter((id) => !hasBoon(world, id));
  return fresh.filter((id) => !(boons[id].friends && alone) && !(boons[id].elites && step > stepsIn(world.dungeon) - 4));
}
function grantBoon(world, id, x, y) {
  if (hasBoon(world, id)) return; // never twice
  world.boons.push(id);
  world.heroes.forEach((hero) => freshenStats(world, hero));
  tell(world, "boon", x, y, boonOrder.indexOf(id));
}
// Powers that change a hero's numbers. This starts from fresh numbers every time, so nothing adds up twice.
function boonStats(world, stats) {
  if (hasBoon(world, "swift")) stats.speed *= 1 + boons.swift.speed;
  if (hasBoon(world, "iron")) stats.guard *= 1 - boons.iron.guard;
  if (hasBoon(world, "quick")) stats.cooldown *= 1 - boons.quick.cooldown;
  if (hasBoon(world, "growing")) stats.damage *= 1 + boons.growing.damage * world.growth;
  return stats;
}
function boonRoomDone(world) {
  if (!hasBoon(world, "growing")) return;
  world.growth++;
  world.heroes.forEach((hero) => freshenStats(world, hero));
}
function stepBoons(world) {
  if (!hasBoon(world, "frost") || world.phase !== "fight" || !world.foes.length) return;
  world.frostWait -= tickSeconds;
  if (world.frostWait > 0) return;
  world.frostWait = boons.frost.every;
  for (const foe of world.foes) if (foe.spawning <= 0) chillFoe(foe, 0, boons.frost.slow);
  tell(world, "frostWave", world.room.w / 2, world.room.h / 2, world.room.w * 0.6);
}
// Attack speed: smaller means faster
function boonHurry(world, hero) {
  const near = hasBoon(world, "together") && heroesUp(world).some((h) => h !== hero && farApart(h, hero) < boons.together.reach);
  return near ? 1 / (1 + boons.together.haste) : 1;
}
function boonHelpedUp(world, helper) {
  if (hasBoon(world, "wind")) for (const hero of heroesUp(world)) hero.fleet = Math.max(hero.fleet, boons.wind.seconds);
  if (!hasBoon(world, "angels")) return;
  tell(world, "shieldWave", helper.x, helper.y, boons.angels.reach);
  for (const hero of heroesUp(world)) if (farApart(hero, helper) < boons.angels.reach) hero.safe = Math.max(hero.safe, boons.angels.seconds);
}
// A monster was beaten. "blast" means a Chain Reaction did it, and those don't start another one.
function boonPopped(world, hero, foe, blast) {
  if (foe.about.elite && hasBoon(world, "vampire")) for (const friend of heroesUp(world)) healHero(world, friend, friend.stats.health * boons.vampire.heal);
  if (blast || foe.about.boss || !hasBoon(world, "chain")) return;
  const { reach, damage } = boons.chain, power = hero ? hero.stats.damage : 1;
  tell(world, "boom", foe.x, foe.y, reach);
  for (const other of [...world.foes]) {
    if (other === foe || other.gone || farApart(other, foe) > reach + other.radius) continue;
    hurtFoe(world, other, damage * power, { hero, way: Math.atan2(other.y - foe.y, other.x - foe.x), push: 160, blast: true });
  }
}
