// ===== HEROES: walking, attacking, special moves, falling down and getting up =====
function noInput() { return { x: 0, y: 0, attack: false, help: false, auto: false, easy: false, busy: false, attacks: 0, specials: 0, order: 0 }; }

function addHero(world, person) {
  const hero = {
    slot: person.slot, person, x: 0, y: 0, face: 0, pushX: 0, pushY: 0, radius: tune.hero.radius,
    state: "up", away: false, awayFor: 0, hp: 1, stats: null,
    act: "", actTime: 0, actLength: 1, struck: false, aim: 0,
    attackWait: 0, specialWait: 0, safe: 0, slowed: 0, slowBy: 0, revive: 0, helping: -1,
    input: noInput(), usedAttacks: null, usedSpecials: 0, target: 0, hitCount: 0, sinceHurt: 9, brave: 0, bark: 0, fleet: 0, gearRest: {},
    shield: 0, shieldLeft: 0, afterSpecial: 0, glow: 0, mark: null, ignited: false, possessed: 0, possessHits: 0, growing: 0, ...calmDown(), // a shield soaks up hits, "glow" is the rest between heals from a Bastion
  };
  world.heroes.push(hero);
  freshenStats(world, hero);
  hero.hp = hero.stats.health;
  return hero;
}
// Work out the hero's numbers again, for example after leveling up.
function freshenStats(world, hero) {
  const biggest = Math.max(...world.heroes.map((h) => h.person.level));
  const level = Math.max(hero.person.level, biggest - tune.party.boost); // a little help for smaller heroes
  const before = hero.stats ? hero.hp / hero.stats.health : 1;
  hero.stats = boonStats(world, heroStats(hero.person, level));
  hero.stats.cooldown = Math.max(hero.stats.cooldown, 1 - tune.talents.mostFaster);
  if (hero.state === "up") hero.hp = Math.max(1, hero.stats.health * before);
}
function heroStats(person, level) {
  const kind = classes[person.cls], up = Math.min(level, 10) - 1 + Math.max(0, level - 10) * tune.hero.laterLevels, gear = gearStats(person.worn || []);
  const bonus = talentBonus(person), spec = specIdOf(person), attack = attackFor(person, gear.effects);
  attack.damage *= 1 + (bonus.might || 0) / 100;
  attack.range *= 1 + (bonus.range || 0) / 100;
  return {
    attack, bonus, // bonus: everything the talents add (engine/progress.js)
    special: spec ? specs[spec].special : null, // nothing at level 1
    punch: kind.attack.damage / kind.attack.every, // one second of this class's normal attacks, whatever weapon you hold
    health: Math.round(kind.health * (1 + up * tune.hero.levelHealth) * (1 + gear.health / 100) * (1 + (bonus.health || 0) / 100)),
    damage: (1 + up * tune.hero.levelDamage) * (1 + gear.power / 100),
    magic: 1, // specials and magic gear hit this much harder
    speed: tune.hero.speed * kind.speed * (1 + (gear.speed + (bonus.speed || 0)) / 100),
    hurry: 1 / (1 + (gear.haste + (bonus.haste || 0)) / 100), // smaller means faster attacks
    cooldown: (1 - gear.cool / 100) * (1 - (bonus.cool || 0) / 100), // smaller means your special comes back sooner
    guard: 1 - gear.guard / 100, // smaller means hits hurt less
    effects: gear.effects,
  };
}

const isUp = (hero) => hero.state === "up" && !hero.away;
const heroesUp = (world) => world.heroes.filter(isUp);

// How fast this hero walks right now. Friends' phones get this number to guess their own steps.
function paceOf(hero) {
  if (hero.away || hero.leap) return 0;
  if (hero.state === "down") return hero.stats.speed * tune.revive.crawl;
  let pace = hero.stats.speed;
  if (hero.act === "special") pace *= 0.35;
  else if (hero.act === "swing") pace *= hero.stats.attack.pace || 0.65;
  if (hero.helping >= 0) pace *= 0.3;
  if (hero.slowed > 0) pace *= 1 - hero.slowBy;
  if (hero.fleet > 0) pace *= 1.35;
  if (hero.raging > 0) pace *= 1 + (hero.stats.special.speed + (hero.stats.bonus.rageSpeed || 0)) / 100;
  if (hero.whirling > 0) pace *= 1 - hero.stats.special.slower;
  if (hero.sneaky > 0) pace *= 1 + classes.trickster.passive.more / 100;
  if (hero.afterSpecial > 0) pace *= 1 + (hero.stats.bonus.speedAfter || 0) / 100;
  return pace;
}

function stepHero(world, hero) {
  const { input } = hero;
  // The special only gets ready while there is a fight. Waiting in a safe room doesn't help.
  if (world.phase === "fight") hero.specialWait = Math.max(0, hero.specialWait - tickSeconds);
  if (hero.shieldLeft <= 0) hero.shield = 0;
  for (const wait of ["attackWait", "safe", "slowed", "brave", "bark", "fleet", "shieldLeft", "afterSpecial", "glow", "possessed", "raging", "whirling", "sneaky"]) hero[wait] = Math.max(0, hero[wait] - tickSeconds);
  hero.sinceHurt += tickSeconds;
  stepMark(hero);
  // The first message tells us how many presses came before this match. Those don't count.
  if (hero.usedAttacks === null) { if (!input.order) return; hero.usedAttacks = input.attacks; hero.usedSpecials = input.specials; }
  if (hero.away) { hero.usedAttacks = input.attacks; hero.usedSpecials = input.specials; hero.act = ""; return; }

  const pushing = Math.hypot(input.x, input.y);
  const was = { x: hero.x, y: hero.y };
  if (hero.leap) stepLeap(world, hero);
  walkStep(world.room, hero, input.x, input.y, paceOf(hero), hero.radius);
  stepMomentum(hero);
  hero.strolled += farApart(hero, was);
  if (pushing > 0.15 && !hero.act) hero.face = Math.atan2(input.y, input.x);

  // Presses are counted, so a quick tap between two messages still works and never works twice.
  const tapped = input.attacks > hero.usedAttacks, wantsSpecial = input.specials > hero.usedSpecials;
  hero.usedSpecials = input.specials;
  if (hero.state !== "up") { hero.usedAttacks = input.attacks; hero.act = ""; return; }

  if (pushing > 0.15 && world.phase === "fight") gearDo(world, hero, "walking");
  stepHelping(world, hero, pushing);
  if (hero.act) stepAct(world, hero);
  if (hero.act || hero.helping >= 0) return;
  const { special } = hero.stats;
  if (wantsSpecial && special && hero.specialWait <= 0 && world.phase === "fight") {
    if (!special.aims || findTarget(world, hero, special.range)) { startSpecial(world, hero); return; }
    tell(world, "nobody", hero.x, hero.y, 0, hero.slot); // no monster close enough, so keep the special for later
  }
  const wants = input.attack || tapped || (input.auto && findTarget(world, hero, hero.stats.attack.range));
  if (wants && hero.attackWait <= 0) { hero.usedAttacks = input.attacks; startSwing(world, hero); }
}

// ----- Picking who to hit -----
// Close monsters win, but we like the one you're facing and the one you're already fighting.
function findTarget(world, hero, range) {
  let best = null, bestScore = Infinity;
  const looking = Math.hypot(hero.input.x, hero.input.y) > 0.15 ? Math.atan2(hero.input.y, hero.input.x) : hero.face;
  for (const foe of world.foes) {
    if (foe.gone || foe.spawning > 0) continue;
    const far = farApart(hero, foe) - foe.radius;
    if (far > range || lineBlocked(world.room, hero.x, hero.y, foe.x, foe.y)) continue;
    const turn = angleGap(looking, Math.atan2(foe.y - hero.y, foe.x - hero.x));
    const score = far + turn * range * 0.16 - (foe.id === hero.target ? range * 0.12 : 0);
    if (score < bestScore) { bestScore = score; best = foe; }
  }
  return best;
}

// The class's normal attack, changed by the weapon, then special gear.
function attackFor(person, effects) {
  const weapon = (person.worn || []).find((i) => items[i.b].slot === "weapon");
  const attack = { through: 0, ...weaponAttack(person.cls, weapon && items[weapon.b].kind) };
  gearAttack(attack, effects);
  return attack;
}
function startSwing(world, hero) {
  const { attack } = hero.stats;
  const foe = findTarget(world, hero, attack.range + 25);
  if (foe) {
    hero.target = foe.id;
    hero.face = Math.atan2(foe.y - hero.y, foe.x - hero.x);
    // Melee heroes step in a little, so young players don't have to line up perfectly.
    const gap = farApart(hero, foe) - foe.radius - hero.radius;
    if (attack.kind !== "shot" && gap > Math.max(12, attack.range - 90)) { hero.pushX += Math.cos(hero.face) * 190; hero.pushY += Math.sin(hero.face) * 190; }
  }
  const every = attack.every * hero.stats.hurry * boonHurry(world, hero) / (hero.afterSpecial > 0 ? moreOf(hero, "hasteAfter") : 1);
  Object.assign(hero, { act: "swing", actTime: 0, actLength: Math.min(attack.length || 0.3, every * 0.8), struck: false, aim: hero.face, attackWait: every });
}
function startSpecial(world, hero) {
  const { special } = hero.stats, foe = findTarget(world, hero, special.range || 260);
  if (foe) hero.face = Math.atan2(foe.y - hero.y, foe.x - hero.x);
  hero.target = foe ? foe.id : 0;
  Object.assign(hero, { act: "special", actTime: 0, actLength: special.length, struck: false, aim: hero.face, specialWait: special.cooldown * hero.stats.cooldown });
}

function stepAct(world, hero) {
  const move = hero.act === "swing" ? hero.stats.attack : hero.stats.special;
  hero.actTime += tickSeconds;
  if (!hero.struck && hero.actTime >= move.windup) {
    hero.struck = true;
    if (hero.act === "swing") swingLands(world, hero, move); else specialLands(world, hero, move);
  }
  if (hero.actTime >= hero.actLength) hero.act = "";
}

function swingLands(world, hero, attack) {
  const swing = { landed: false }, { bonus } = hero.stats; // one swing can hit many monsters, but it counts once
  const fresh = hero.afterSpecial > 0 ? 1 + (bonus.mightAfter || 0) / 100 : 1;
  if (fresh > 1) attack = { ...attack, damage: attack.damage * fresh };
  if (attack.kind !== "shot") {
    const reached = attack.kind === "slam" ? slamReaches(world, hero, attack) : swingReaches(world, hero, attack);
    for (const foe of reached) {
      const breaker = (attack.crush || 1) * (1 + (bonus.crackShields || 0) / 100), crush = foe.about.shield ? breaker : 1; // "Armor Breaker" and Stonebreaker
      hurtFoe(world, foe, attack.damage * crush * attackMore(world, hero, foe) * hero.stats.damage, { hero, way: awayFrom(hero, foe), push: attack.push, breaks: !!attack.crush, lucky: true, crack: (attack.crack || 1) * breaker });
    }
    reached.forEach((foe) => attackTouched(world, hero, foe, swing));
    if (attack.kind !== "slam") pokeHazards(world, hero, attack.range, hero, (h) => angleGap(awayFrom(hero, h), hero.aim) <= attack.angle + 0.2);
    return;
  }
  tell(world, attack.shot, hero.x, hero.y, hero.aim * 100, hero.slot);
  shoot(world, hero, attack, hero.aim, { swing });
}
// Who does a sword or spear reach? The closest ones first, because a spear only goes through a few.
function swingReaches(world, hero, attack) {
  tell(world, attack.most ? "thrust" : "swing", hero.x, hero.y, hero.aim * 100, hero.slot);
  return foesNear(world, hero, attack.range)
    .filter((f) => (farApart(hero, f) <= f.radius + 30 || angleGap(awayFrom(hero, f), hero.aim) <= attack.angle) && !lineBlocked(world.room, hero.x, hero.y, f.x, f.y))
    .sort((a, b) => farApart(hero, a) - farApart(hero, b)).slice(0, attack.most || Infinity);
}
// A hammer lands on one spot, and everybody around that spot gets bonked.
function slamReaches(world, hero, attack) {
  const foe = world.foes.find((f) => f.id === hero.target && !f.gone), far = Math.min(attack.reach, foe ? farApart(hero, foe) : attack.reach);
  const spot = { x: hero.x + Math.cos(hero.aim) * far, y: hero.y + Math.sin(hero.aim) * far };
  tell(world, "slam", spot.x, spot.y, attack.radius, hero.slot);
  pokeHazards(world, spot, attack.radius, hero);
  return foesNear(world, spot, attack.radius).filter((f) => !lineBlocked(world.room, hero.x, hero.y, f.x, f.y));
}
function shoot(world, hero, move, angle, extra = {}) {
  world.shots.push({
    id: world.nextId++, kind: move.shot, x: hero.x + Math.cos(angle) * 22, y: hero.y + Math.sin(angle) * 22, angle,
    speed: move.speed, left: move.range / move.speed + 0.12, damage: move.damage * hero.stats.damage, push: move.push,
    homing: move.homing || 0, splash: move.splash || 0, through: move.through || 0, target: hero.target, fade: move.fade || 1, wide: move.wide || 9, crack: move.crack || 1,
    hero, already: new Set(), ...extra,
  });
}

// ----- Getting hurt, falling down, and helping a friend up -----
function hurtHero(world, hero, amount, way, push = 170) {
  if (!isUp(hero) || hero.safe > 0 || hero.sinceHurt < tune.hero.hurtBreak || world.phase !== "fight" || world.dungeon.town) return false;
  // The best cover counts, never two at once.
  const cover = Math.min(hero.brave > 0 ? 0.5 : 1, hero.bark > 0 ? 1 - gearEffects.ironroot.guard : 1, 1 - bastionGuard(world, hero));
  const hit = Math.max(1, Math.round(amount * hero.stats.guard * cover)), soaked = Math.min(Math.ceil(hero.shield), hit), hurt = hit - soaked;
  hero.shield = Math.max(0, hero.shield - soaked);
  hero.hp -= hurt;
  hero.sinceHurt = 0;
  hero.pushX += Math.cos(way) * push;
  hero.pushY += Math.sin(way) * push;
  world.stats.hits++;
  if (soaked) tell(world, "soak", hero.x, hero.y, soaked, hero.slot);
  if (hurt) tell(world, "ouch", hero.x, hero.y, hurt, hero.slot);
  if (hero.hp <= 0) fallDown(world, hero);
  steadfast(world, hero);
  gearDo(world, hero, "hurt", null, hurt);
  return true;
}
function healHero(world, hero, amount) {
  if (hero.state !== "up") return;
  const before = hero.hp;
  hero.hp = Math.min(hero.stats.health, hero.hp + amount * moreOf(hero, "healedMore"));
  if (hero.hp - before >= 1) tell(world, "heal", hero.x, hero.y, hero.hp - before, hero.slot);
}
function fallDown(world, hero) {
  Object.assign(hero, { hp: 0, state: "down", act: "", revive: 0, helping: -1, shield: 0, possessed: 0, growing: 0, ...calmDown() });
  world.stats.downs++;
  tell(world, "down", hero.x, hero.y, 0, hero.slot);
}
function getUp(world, hero, health = tune.revive.health) {
  if (hero.state !== "down") return; // only one helper can finish the job
  Object.assign(hero, { state: "up", hp: Math.max(1, Math.round(hero.stats.health * health)), safe: tune.revive.safe, revive: 0, sinceHurt: 9 });
  tell(world, "up", hero.x, hero.y, 0, hero.slot);
}

function friendToHelp(world, hero) {
  const reach = hero.input.easy ? tune.revive.easyReach : tune.revive.reach;
  let best = null, bestFar = reach;
  for (const friend of world.heroes) {
    if (friend === hero || friend.state !== "down" || friend.away) continue;
    const far = farApart(hero, friend);
    if (far <= bestFar) { best = friend; bestFar = far; }
  }
  return best;
}
function stepHelping(world, hero, pushing) {
  const friend = friendToHelp(world, hero);
  // In easy mode, just standing still next to a friend helps them.
  const wants = hero.input.help || (hero.input.easy && pushing < 0.15 && !hero.input.attack);
  if (!friend || !wants || hero.act === "special" || (hero.helping !== friend.slot && world.heroes.some((h) => h !== hero && h.helping === friend.slot))) {
    hero.helping = -1;
    return;
  }
  hero.helping = friend.slot;
  hero.act = "";
  hero.face = Math.atan2(friend.y - hero.y, friend.x - hero.x);
}
// Runs once a tick after everyone has moved. Letting go makes the circle empty out again.
function stepRevives(world) {
  for (const friend of world.heroes) {
    if (friend.state !== "down") continue;
    const helper = world.heroes.find((h) => h.helping === friend.slot && isUp(h));
    if (!helper) { friend.revive = Math.max(0, friend.revive - tickSeconds * 2); continue; }
    friend.revive += tickSeconds * helpSpeed(helper);
    if (friend.revive < tune.revive.seconds) continue;
    helper.helping = -1;
    world.stats.revives++;
    getUp(world, friend);
    helpedUp(world, helper, friend);
    boonHelpedUp(world, helper);
  }
}
