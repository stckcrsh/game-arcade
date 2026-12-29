// ===== REWARDS AND GEAR EFFECTS: treasure, XP, and the special things gear does =====
// Everybody in the party gets the same XP, and rolls their own treasure. Nobody can take yours.

function shareReward(world, foe) {
  const { about } = foe;
  if (!about.xp || world.dungeon.yard) return;
  // Bigger parties meet more monsters, so each one is worth less. Together still pays a little better.
  const kind = roomKinds[world.type], luck = kind.luck || 0;
  const share = (world.difficulty.reward / tune.party.monsters[world.size - 1]) * (1 + 0.08 * (world.size - 1)) * (kind.xp || 1);
  const chance = (tune.loot.chance / tune.party.monsters[world.size - 1]) * 1.3 * (kind.loot || 1) * (hasBoon(world, "hunters") ? boons.hunters.loot : 1);
  for (const hero of world.heroes) {
    world.grants.push({ pid: hero.person.pid, xp: about.xp * (about.boss ? world.difficulty.reward : share), coins: about.coins * (about.boss ? world.difficulty.reward : share) });
    if (!about.boss && about.xp > 2 && world.dice() < chance) dropItem(world, hero, foe.x, foe.y, { luck });
  }
}
function dropItem(world, hero, x, y, more = {}) {
  const item = rollItem(world.dice, { cls: hero.person.cls, level: world.difficulty.itemLevel, ...more }), spot = { x, y };
  keepInRoom(world.room, spot, 20);
  world.drops.push({ id: world.nextId++, kind: "item", ...spot, owner: hero.slot, pid: hero.person.pid, rarity: item.r, item, age: 0 });
}
function takeItem(world, drop) {
  drop.taken = true;
  world.grants.push({ pid: drop.pid, item: drop.item });
  tell(world, "loot", drop.x, drop.y, drop.rarity, drop.owner);
}
function givePrize(world) {
  const prize = tune.loot.prize[world.dungeonId];
  if (!prize) return;
  for (const hero of world.heroes) world.grants.push({
    pid: hero.person.pid, xp: prize.xp * world.difficulty.reward, coins: prize.coins * world.difficulty.reward,
    item: rollItem(world.dice, { cls: hero.person.cls, level: world.difficulty.itemLevel + 1, luck: prize.luck, least: prize.least }),
  });
}

// ----- What gear does in a fight. The number is 1 for Epic and 1.6 for Legendary. -----
function basicLanded(world, hero, foe) {
  const { effects } = hero.stats;
  if (effects.winter && !foe.gone) chillFoe(foe, world.dice() < 0.1 * effects.winter ? 1 : 0, 1.6);
  hero.hitCount++;
  if (effects.storm && hero.hitCount % 3 === 0) {
    const near = world.foes.filter((f) => f !== foe && !f.gone && f.spawning <= 0 && farApart(f, foe) < 210).sort((a, b) => farApart(a, foe) - farApart(b, foe)).slice(0, Math.round(1 + effects.storm));
    for (const other of near) {
      tell(world, "zap", foe.x, foe.y, (Math.round(other.x - foe.x) + 500) * 1000 + Math.round(other.y - foe.y) + 500, hero.slot);
      hurtFoe(world, other, 11 * effects.storm * hero.stats.damage, { hero, breaks: true });
    }
  }
}
function poppedOne(world, hero, foe) {
  const { effects } = hero.stats;
  if (effects.mend) healHero(world, hero, hero.stats.health * 0.025 * effects.mend);
  if (effects.boom) {
    tell(world, "boom", foe.x, foe.y, 95);
    for (const other of [...world.foes]) if (!other.gone && other !== foe && farApart(other, foe) < 95 + other.radius) hurtFoe(world, other, 12 * effects.boom * hero.stats.damage, { hero, way: Math.atan2(other.y - foe.y, other.x - foe.x), push: 200 });
  }
}
function pokeBack(world, hero, foe) {
  const { thorns } = hero.stats.effects;
  if (thorns && foe && !foe.gone) hurtFoe(world, foe, 13 * thorns * hero.stats.damage, { hero, way: Math.atan2(foe.y - hero.y, foe.x - hero.x), push: 330, breaks: true });
}
function emberSteps(world, hero) {
  const { ember } = hero.stats.effects;
  if (!ember || hero.trailWait > 0 || world.phase !== "fight") return;
  hero.trailWait = 0.32;
  world.zones.push({ id: world.nextId++, kind: "ember", shape: "circle", x: hero.x, y: hero.y, r: 32, angle: 0, half: 0, time: 0, total: 2.2, tickWait: 0, damage: 4 * ember * hero.stats.damage, hero, fromX: 0, fromY: 0 });
}
function stepEmber(world, zone) {
  zone.time += tickSeconds;
  zone.tickWait -= tickSeconds;
  if (zone.time >= zone.total) zone.done = true;
  if (zone.tickWait > 0) return;
  zone.tickWait = 0.5;
  for (const foe of [...world.foes]) if (!foe.gone && foe.spawning <= 0 && farApart(foe, zone) < zone.r + foe.radius) hurtFoe(world, foe, zone.damage, { hero: zone.hero, breaks: true });
}
function helpedUp(world, helper) {
  const { effects, talent } = helper.stats;
  if (talent === "vanguard") healHero(world, helper, helper.stats.health * 0.25);
  if (effects.stoneheart) helper.brave = 6 * effects.stoneheart;
  if (effects.lifebinder) {
    tell(world, "wave", helper.x, helper.y, 280, helper.slot);
    for (const hero of heroesUp(world)) if (farApart(hero, helper) < 280) healHero(world, hero, hero.stats.health * 0.2 * effects.lifebinder);
  }
}
