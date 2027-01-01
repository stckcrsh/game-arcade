// ===== DEFENSES: armor, shields and bubbles =====
// Three ways a monster can protect itself. The numbers are in tune.defenses (settings.js), and a monster's
// row in data/monsters.js can have its own, like  armor: { part: 0.6 }.  "true" means the normal numbers.
//   shield: stops hits from the front. Run around it, or wait until it rests
//   bubble: soaks up hits until it pops. A Briar Shaman blows it, and it's gone when the Shaman is
//   armor:  a second bar. Hits are softer until it cracks, and it never grows back
//
// Every hit goes through them in this order (hurtFoe in engine/foes.js): shield, then bubble, then armor.
// Every normal hit cracks armor. "crack" makes a heavy hit crack it faster. Things that hurt again and
// again, like fire ("tick"), never crack armor, but armor still makes them softer.
const defenseOf = (foe, kind) => (foe.about[kind] ? { ...tune.defenses[kind], ...foe.about[kind] } : null);

// How much of a hit gets past the shield: 1 is all of it. "breaks" hits (specials, traps, barrels) go right through.
function pastShield(foe, way, breaks) {
  const shield = defenseOf(foe, "shield");
  if (!shield || breaks || foe.stun > 0 || foe.freeze > 0 || foe.act === "recover") return 1;
  return angleGap(way + Math.PI, foe.face) < shield.arc ? shield.lets : 1;
}

// ----- Armor -----
// The hit cracks the armor, and a part of the same hit hurts the monster. What's left of a big hit isn't used
// twice: the NEXT hit is the first one that does full damage. Gives back how much hurts.
function hitArmor(foe, amount, { crack = 1, tick = false }) {
  if (foe.armor <= 0) return amount;
  if (!tick) foe.armor = Math.max(0, foe.armor - amount * limit(crack, 1, tune.defenses.mostCrack));
  return amount * (1 - defenseOf(foe, "armor").resist);
}
// Crack! It happens once for each monster, because armor never grows back. So nobody gets stuck resting forever.
function breakArmor(world, foe) {
  const { rest } = defenseOf(foe, "armor");
  if (foe.about.boss || unstoppable(foe)) return; // too strong to be surprised
  stopFoe(world, foe);
  if (foe.act !== "recover" || foe.actLength - foe.actTime < rest) startAct(foe, "recover", rest);
  foe.wait = Math.max(foe.wait, rest + 0.4);
}

// ----- Bubbles -----
// Only for friends without a shield or armor, so nobody has two defenses at once.
const bubbleOf = (foe) => ({ ...tune.defenses.bubble, ...foe.about.cast.bubble });
const canBubble = (world, foe) => world.foes.filter((f) => f !== foe && !f.gone && f.spawning <= 0 && !f.link && f.bubbleRest <= 0 && !f.about.boss && !f.about.armor && !f.about.shield && f.about.brain !== "enchanter" && farApart(f, foe) < foe.about.cast.reach);
function blowBubbles(world, foe) {
  const { part, lasts } = bubbleOf(foe);
  for (const friend of canBubble(world, foe).sort((a, b) => b.maxHp - a.maxHp).slice(0, foe.about.cast.links)) {
    const size = Math.round(friend.maxHp * part);
    Object.assign(friend, { link: foe.id, linkLeft: lasts, bubble: size, maxBubble: size });
    tell(world, "linked", friend.x, friend.y);
  }
}
const guardOf = (world, foe) => (foe.link ? world.foes.find((f) => f.id === foe.link && !f.gone) : null);
// However it ends, this friend can't get a new bubble for a while, not even from another Shaman.
function endBubble(foe) { Object.assign(foe, { link: 0, linkLeft: 0, bubble: 0, bubbleRest: tune.defenses.bubble.rest }); }
function stepBubble(world, foe) {
  if (!foe.link) return;
  foe.linkLeft -= tickSeconds;
  const guard = guardOf(world, foe);
  if (!guard || foe.linkLeft <= 0 || guard.stun > 0 || guard.freeze > 0 || farApart(guard, foe) > guard.about.cast.reach) endBubble(foe);
}
// The bubble takes what it can. Gives back what is left for the monster.
function hitBubble(world, foe, amount) {
  if (!guardOf(world, foe)) { endBubble(foe); return amount; } // its Shaman was popped a moment ago
  const soaked = Math.min(foe.bubble, amount);
  foe.bubble -= soaked;
  if (foe.bubble > 0) tell(world, "guard", foe.x, foe.y - foe.radius, Math.max(1, soaked));
  else { endBubble(foe); tell(world, "bubblePop", foe.x, foe.y, foe.radius); }
  return amount - soaked;
}
