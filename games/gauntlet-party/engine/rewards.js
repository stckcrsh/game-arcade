// ===== REWARDS: treasure and XP =====
// Everybody in the party gets the same XP, and rolls their own treasure. Nobody can take yours.

function shareReward(world, foe) {
  const { about } = foe;
  if (!about.xp || world.dungeon.yard || world.dungeon.town) return;
  // Bigger parties meet more monsters, so each one is worth less. Together still pays a little better.
  const kind = roomKinds[world.type], more = boonLoot(world), luck = (kind.luck || 0) + more.luck;
  const share = (world.difficulty.reward / tune.party.monsters[world.size - 1]) * (1 + 0.08 * (world.size - 1)) * (kind.xp || 1) * more.xp;
  if (world.pay && foe.helper) return; // called by another monster, so it's not worth waiting for more
  // With a recipe, a room's pay is shared between its monsters. A champion pays its own, split if there are two.
  const pay = !world.pay ? 1 : tune.party.monsters[world.size - 1] * (about.elite ? 1 / kind.champions[world.size - 1] : world.pay), worth = world.pay && !about.elite ? (about.xp * pay) / 8 : pay;
  const chance = (tune.loot.chance / tune.party.monsters[world.size - 1]) * 1.3 * worth * (kind.loot || 1) * more.loot;
  for (const hero of world.heroes) {
    world.grants.push({ pid: hero.person.pid, xp: about.xp * (about.boss ? world.difficulty.reward : share * pay), coins: about.coins * (about.boss ? world.difficulty.reward : share * pay) });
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
    item: rollItem(world.dice, { cls: hero.person.cls, level: world.difficulty.itemLevel + 1, luck: prize.luck, least: prize.least }), beat: world.dungeon.tier || 0,
  });
}
