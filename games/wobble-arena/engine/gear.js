// ===== GEAR: weapons and relics you find on the ground =====
// Everybody starts the same. What you pick up decides how you fight.
// The gear itself is described in gear/weapons.js and gear/relics.js. This file
// only knows how to find it, take it, swap it and add up what it does.
const weapons = {}, relics = {};
const chargedMoves = {}; // what holding ACTION can do. A weapon picks one of these by its id.
const weaponOrder = [], relicOrder = []; // phones send gear as a place in these lists

// A spelling mistake in a gear file should shout right away, not in the middle of a match.
function addCharged(move) {
  if (chargedMoves[move.id]) throw new Error("Two hold moves are called " + move.id);
  checkMove(move.id, move);
  if (!(move.hold > chargeRules.tapSeconds + chargeRules.letGoGrace && move.hold < chargeRules.longestHold)) throw new Error(move.id + " has a hold time that can't work");
  chargedMoves[move.id] = move;
}
function addWeapon(weapon) {
  if (gearInfo(weapon.id)) throw new Error("Two pieces of gear are called " + weapon.id);
  if (weapon.charged && !chargedMoves[weapon.charged]) throw new Error(weapon.id + " has an unknown hold move: " + weapon.charged);
  // changes lets a weapon use a hold move with a few of its own numbers.
  weapon.charge = weapon.charged ? { ...chargedMoves[weapon.charged], ...weapon.changes } : null;
  if (weapon.charge) checkMove(weapon.id, weapon.charge);
  checkMove(weapon.id, weapon.hit);
  if (weapon.power) checkMove(weapon.id, weapon.power);
  weapons[weapon.id] = weapon;
  weaponOrder.push(weapon.id);
}
function addRelic(relic) {
  if (gearInfo(relic.id)) throw new Error("Two pieces of gear are called " + relic.id);
  for (const stat of [...Object.keys(relic.stats || {}), ...(relic.aura ? [relic.aura.stat] : [])]) {
    if (!gearRules.limits[stat]) throw new Error(relic.id + " changes something unknown: " + stat);
  }
  checkEffects(relic.id, relic.onHit || []);
  relics[relic.id] = relic;
  relicOrder.push(relic.id);
}
function gearInfo(id) { return weapons[id] || relics[id]; }
function gearSlot(id) { return weapons[id] ? "weapon" : "relic"; }
const emptySlot = { weapon: "fists", relic: "none" };

// ----- Adding up what gear does -----
// We always start again from 1, so gear can never leave a leftover bonus behind.
function gearStat(f, stat, extra = 1) {
  let amount = ((relics[f.relic].stats || {})[stat] || 1) * extra;
  for (const boost of f.boosts) if (boost.stat === stat) amount *= boost.amount;
  const [least, most] = gearRules.limits[stat];
  return keepBetween(amount, least, most);
}
// A boost that runs out. The same boost again starts its timer over, but never stacks.
function addBoost(world, f, { name, stat, amount, seconds }) {
  f.boosts = f.boosts.filter((b) => b.name !== name);
  f.boosts.push({ name, stat, amount, left: Math.min(seconds, gearRules.longestBoost) });
  tell(world, "Boosted", { who: f.id, name, x: f.x, y: f.y });
}
function isFriend(me, other) { return me === other || (me.team >= 0 && me.team === other.team); }

// Some relics help friends who are close. Only the strongest one counts.
function auraStat(world, f, stat) {
  let best = 1;
  for (const friend of world.fighters) {
    const { aura } = relics[friend.relic];
    if (!aura || aura.stat !== stat || aura.helps !== f.kind || !isActive(friend) || !isFriend(friend, f)) continue;
    if (Math.hypot(friend.x - f.x, friend.y - f.y) <= aura.radius * punchReach) best = Math.max(best, aura.amount);
  }
  return best;
}
function updateGearTimers(world, f, seconds) {
  for (const boost of f.boosts) boost.left -= seconds;
  f.boosts = f.boosts.filter((b) => b.left > 0);
  f.speedBoost = gearStat(f, "speed", auraStat(world, f, "speed"));
}

// ----- Taking and swapping -----
function addGear(world, id, x, y, fades = 0) {
  const item = addItem(world, "gear", x, y);
  item.gear = id;
  item.fades = fades; // dropped gear goes away after this many seconds (0 = it stays)
  return item;
}
function canEquip(f, item) { return item.kind === "gear" && !isBusy(f) && canGrab(f, item); }

// The host does this one press at a time, so a weapon can never go to two people.
// Cooldowns belong to the player, not the weapon, so swapping never resets them.
function equipGear(world, f, item) {
  if (!item || !canEquip(f, item)) return false;
  const slot = gearSlot(item.gear), old = f[slot];
  f[slot] = item.gear;
  removeItem(world, item);
  if (old !== emptySlot[slot]) dropGear(world, old, item.x, item.y);
  tell(world, "Equipped", { who: f.id, gear: f[slot], x: f.x, y: f.y });
  return true;
}
function dropGear(world, id, x, y) {
  addGear(world, id, x, y, gearRules.looseSeconds).holdOff = gearRules.pickupDelay;
  tell(world, "GearDropped", { gear: id, x, y });
}
// Someone left the match: their gear stays behind for a while.
function dropAllGear(world, f) {
  for (const slot of ["weapon", "relic"]) {
    if (f[slot] !== emptySlot[slot]) dropGear(world, f[slot], f.x, f.y);
    f[slot] = emptySlot[slot];
  }
}

// ----- Gear spots: where new gear appears -----
// Which gear a mode allows is in its "gear" rules. Where it appears is in the arena's gearSpots.
function startGear(world) {
  const rules = world.mode.gear;
  world.bags = { weapon: [], relic: [] };
  world.pads = [];
  if (!rules) return;
  const pools = [...Object.keys(rules.weapons || {}), ...Object.keys(rules.relics || {}), ...world.arena.gearSpots.map((s) => s.gear).filter(Boolean)];
  for (const id of pools) if (!gearInfo(id)) throw new Error("There is no gear called " + id);
  world.pads = world.arena.gearSpots.map((spot) => ({ spot, item: 0, wait: 0 }));
  // Spots with the same "pair" start with the same thing, so both sides get a fair choice.
  const pairs = {};
  for (const pad of world.pads) {
    const { spot } = pad;
    const id = spot.gear || (spot.pair && pairs[spot.pair]) || drawGearFromBag(world, spot.slot);
    if (spot.pair) pairs[spot.pair] = id;
    if (id) pad.item = addGear(world, id, spot.x, spot.y).id;
  }
}
// Like pulling from a bag: everything comes out once before anything comes out twice.
function drawGearFromBag(world, slot) {
  const bag = world.bags[slot];
  if (!bag.length) {
    for (const [id, copies] of Object.entries(world.mode.gear[slot + "s"] || {})) for (let i = 0; i < copies; i++) bag.push(id);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(roll(world) * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  }
  return bag.pop();
}
function updateGearSpots(world, seconds) {
  for (const item of world.items.filter((i) => i.fades > 0)) {
    item.fades -= seconds;
    if (item.fades <= 0) { tell(world, "Poof", { x: item.x, y: item.y }); removeItem(world, item); }
  }
  for (const pad of world.pads) {
    if (pad.item && findItem(world, pad.item)) continue; // still waiting for somebody
    if (pad.item) { pad.item = 0; pad.wait = world.mode.gear.respawn; }
    pad.wait -= seconds;
    if (pad.wait > 0) continue;
    const { spot } = pad, loose = world.items.filter((i) => i.kind === "gear");
    if (loose.length >= gearRules.mostOnGround || loose.some((i) => Math.hypot(i.x - spot.x, i.y - spot.y) < 60)) continue;
    const id = spot.gear || drawGearFromBag(world, spot.slot);
    if (!id) continue;
    pad.item = addGear(world, id, spot.x, spot.y).id;
    tell(world, "GearBack", { gear: id, x: spot.x, y: spot.y });
  }
}
