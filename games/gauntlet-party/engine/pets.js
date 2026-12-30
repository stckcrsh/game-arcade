// ===== PETS: the Wildheart's best friends, Ember, Bramble and Blossom =====
// A little pet always walks behind its hero. That part is only a picture (screen/pets.js), so nothing can hurt it.
// The special button makes the pet big and strong for a while. That part is here, because it changes the fight.
// The numbers are in data/specs.js. Each hero has one pet, and nobody has to steer it.
const petDistance = 560; // farther away than this, and the pet jumps back to its hero

function callPet(world, hero, special, { also = false, news = "petUp", ...more } = {}) {
  if (!also) world.allies = world.allies.filter((a) => a.hero !== hero);
  const id = world.nextId++, side = Math.cos(hero.aim) < 0 ? -1 : 1, pet = {
    id, slot: "ally" + id, kind: special.kind, hero, x: hero.x + side * 40, y: hero.y + 14, face: hero.aim, pushX: 0, pushY: 0, radius: 16,
    time: 0, total: special.seconds + extraOf(hero, "petSeconds"), act: "", actTime: 0, actLength: 0.35, struck: false, wait: 0.4, target: null, hits: 0, big: !!extraOf(hero, "petBig"), ...more,
  };
  keepInRoom(world.room, pet, pet.radius);
  world.allies.push(pet);
  if (news) tell(world, news, pet.x, pet.y, 0, hero.slot);
  return pet;
}
// "Look at me!" Normal monsters close by go for the helper first. Champions and bosses don't fall for it.
function lookAtMe(world, pet, { reach, distract }) {
  for (const foe of foesNear(world, pet, reach)) if (!foe.about.boss && !foe.about.elite) Object.assign(foe, { decoy: pet, decoyLeft: distract, thinkWait: 0 });
}
Object.assign(specialJobs, {
  fox(world, hero, special) { callPet(world, hero, special, { bursts: 0 }); },
  // The bear brings a shield, and monsters close by look at it first.
  bear(world, hero, special) {
    const bear = callPet(world, hero, special);
    giveShield(world, hero, special.shield + extraOf(hero, "bearShield") / 100, 4);
    lookAtMe(world, bear, special);
  },
  bunny(world, hero, special) { callPet(world, hero, special); },
});

function stepPet(world, pet) {
  const { hero } = pet;
  if (pet.time >= pet.total) { // the time is over. Some helpers do one last thing
    tell(world, "petDone", pet.x, pet.y, 0, hero.slot);
    if (petEnds[pet.kind] && isUp(hero)) petEnds[pet.kind](world, pet);
    return;
  }
  if (!isUp(hero) && !pet.stays) { pet.time = pet.total; tell(world, "petDone", pet.x, pet.y, 0, hero.slot); return; } // it goes back to being little, and stays next to its friend
  if (!pet.stays && farApart(pet, hero) > petDistance) Object.assign(pet, { x: hero.x, y: hero.y, act: "" });
  if (!pet.act || pet.flies) petSteps[pet.kind](world, pet, hero.stats.special);
  if (!pet.act) return;
  pet.actTime += tickSeconds;
  if (!pet.struck && pet.actTime > 0.14) {
    pet.struck = true;
    if (pet.target && !pet.target.gone && farApart(pet, pet.target) < 100 + pet.target.radius) petStrikes[pet.kind](world, pet, pet.target);
  }
  if (pet.actTime >= pet.actLength) pet.act = "";
}
// Run to a monster and bite or bonk it. With no monster around, run back to your friend.
function petHunts(world, pet, foe, { speed, every }) {
  const { hero } = pet, goal = foe || { x: hero.x - Math.cos(hero.face) * 50, y: hero.y + 14, radius: 0 }, far = farApart(pet, goal) - goal.radius;
  pet.target = foe;
  if (foe && far < 46) {
    if (pet.wait <= 0) Object.assign(pet, { act: "swing", actTime: 0, actLength: 0.35, struck: false, face: awayFrom(pet, foe), wait: every });
    return;
  }
  if (far < 20) return;
  pet.face = foe ? wayTo(world, pet, { x: foe.x, y: foe.y, slot: "foe" + foe.id }) : awayFrom(pet, goal);
  walkStep(world.room, pet, Math.cos(pet.face), Math.sin(pet.face), speed, pet.radius);
}
const petEnds = {}; // more of these are in engine/helpers.js
const closestTo = (spot, list) => list.sort((a, b) => farApart(a, spot) - farApart(b, spot))[0] || null;

const petSteps = {
  // Ember loves to run, so after a bite it goes to a different monster if there is one close.
  fox(world, pet, special) {
    const foes = foesNear(world, pet.hero, 400), others = foes.filter((f) => f.id !== pet.bitten && farApart(f, pet) < 230);
    const same = pet.target && !pet.target.gone && pet.target.id !== pet.bitten && foes.includes(pet.target) ? pet.target : null;
    petHunts(world, pet, same || closestTo(pet, others) || closestTo(pet, foes), { speed: 400, every: special.every });
  },
  bear(world, pet, special) {
    const foe = closestTo(pet, foesNear(world, pet.hero, 340)), close = foe && farApart(pet, foe) < 80 + foe.radius;
    if (pet.big && foe && (close || pet.total - pet.time < 2)) { // Big Brave Bear: up on two legs, and then... BOOM. Once
      Object.assign(pet, { big: false, act: "windup", actTime: 0, actLength: 0.8, struck: true });
      world.zones.push(friendlyZone(world, "bearSlam", pet.hero, pet, 150, 0.8));
      return;
    }
    petHunts(world, pet, foe, { speed: 265, every: special.every });
  },
  // Blossom flies to the friend who is hurt the most. When everybody is fine, it helps in the fight.
  bunny(world, pet, special) {
    const { hero } = pet, part = (h) => h.hp / h.stats.health;
    const hurt = heroesUp(world).filter((h) => part(h) < 0.995 && farApart(h, hero) < 480).sort((a, b) => part(a) - part(b) || a.slot - b.slot)[0] || null;
    const foe = hurt ? null : foesNear(world, hero, 260).find((f) => f.id === hero.target) || closestTo(hero, foesNear(world, hero, 260));
    const goal = hurt || foe || hero, far = farApart(pet, goal);
    if (far > 42) {
      const step = Math.min(far - 40, 330 * tickSeconds);
      pet.face = awayFrom(pet, goal);
      pet.x += Math.cos(pet.face) * step;
      pet.y += Math.sin(pet.face) * step;
    }
    if (pet.wait > 0 || far > 130) return;
    Object.assign(pet, { act: "cast", actTime: 0, actLength: 0.3, struck: true, wait: special.every });
    tell(world, "pollen", pet.x, pet.y, special.radius, hero.slot);
    if (hurt) {
      healHero(world, hurt, hurt.stats.health * (special.heal + extraOf(hero, "bunnyHeal") / 100));
      if (pet.big) { pet.big = false; world.zones.push({ ...friendlyZone(world, "garden", hero, hurt, 95, 5), healed: new Set() }); tell(world, "garden", hurt.x, hurt.y, 95, hero.slot); }
    }
    for (const near of foesNear(world, pet, special.radius)) specialHit(world, hero, near, special.power * moreOf(hero, "petDamage"), pet);
  },
};
const petStrikes = {
  fox(world, pet, foe) {
    const { hero } = pet, { special } = hero.stats;
    pet.hits++;
    pet.bitten = foe.id;
    specialHit(world, hero, foe, special.power * moreOf(hero, "petDamage"), pet, { push: 40 });
    if (pet.big && pet.bursts < 2 && pet.hits % 4 === 1) { // Mighty Flame Fox: bite 1 and bite 5 go boom
      pet.bursts++;
      tell(world, "foxBurst", foe.x, foe.y, 85, hero.slot);
      for (const other of foesNear(world, foe, 85)) specialHit(world, hero, other, 0.5, foe, { push: 60 });
    }
    if (pet.hits % 3) return;
    clearMine(world, hero, "flame"); // one fire at a time
    world.zones.push({ ...friendlyZone(world, "flame", hero, foe, 46, 2), power: special.trail * moreOf(hero, "trailDamage"), burned: new Map(), tickWait: 0.4 });
  },
  bear(world, pet, foe) { specialHit(world, pet.hero, foe, pet.hero.stats.special.power * moreOf(pet.hero, "petDamage"), pet, { push: 170 }); },
};

// ----- What the big ones leave on the floor -----
Object.assign(friendlyZones, {
  bearSlam(world, zone) {
    if (zoneLives(world, zone)) return;
    if (!world.heroes.includes(zone.hero)) return;
    tell(world, "bearSlam", zone.x, zone.y, zone.r, zone.hero.slot);
    pokeHazards(world, zone, zone.r, zone.hero);
    for (const foe of foesNear(world, zone, zone.r)) specialHit(world, zone.hero, foe, 1.2, zone, { push: 260, lucky: true });
    for (const friend of heroesUp(world)) if (friend === zone.hero || farApart(friend, zone) < 230) giveShield(world, friend, 0.06, 4);
  },
  garden(world, zone) { // everybody gets one heal from it, and monsters get slow
    if (!zoneLives(world, zone)) return;
    for (const friend of heroesUp(world)) if (!zone.healed.has(friend.slot) && farApart(friend, zone) < zone.r) { zone.healed.add(friend.slot); healHero(world, friend, friend.stats.health * 0.03); }
    for (const foe of foesNear(world, zone, zone.r)) coolFoe(foe, 0.2, 0.3);
    if (zone.thorns) pokeInside(world, zone, zone.thorns); // the garden from a treant also pokes
  },
});
// Best Friends (Wildheart) and Verdant Heart (Warden): a little heal on every fifth hit, if you're hurt.
function littleHeal(world, hero, passive) {
  if (hero.hp >= hero.stats.health || !rested(world, hero, passive.id, passive.rest)) return;
  tell(world, passive.news, hero.x, hero.y, 0, hero.slot);
  healHero(world, hero, hero.stats.health * (passive.heal + extraOf(hero, passive.id) / 100));
}
