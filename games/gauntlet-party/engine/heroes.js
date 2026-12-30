// ===== HEROES: walking, attacking, special moves, falling down and getting up =====
function noInput() { return { x: 0, y: 0, attack: false, help: false, auto: false, easy: false, busy: false, attacks: 0, specials: 0, order: 0 }; }

function addHero(world, person) {
  const hero = {
    slot: person.slot, person, x: 0, y: 0, face: 0, pushX: 0, pushY: 0, radius: tune.hero.radius,
    state: "up", away: false, awayFor: 0, hp: 1, stats: null,
    act: "", actTime: 0, actLength: 1, struck: false, aim: 0, chargeHit: null,
    attackWait: 0, specialWait: 0, safe: 0, slowed: 0, slowBy: 0, revive: 0, helping: -1,
    input: noInput(), usedAttacks: null, usedSpecials: 0, target: 0, hitCount: 0, sinceHurt: 9, brave: 0, bark: 0, fleet: 0, gearRest: {},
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
  if (hero.state === "up") hero.hp = Math.max(1, hero.stats.health * before);
}
function heroStats(person, level) {
  const kind = classes[person.cls], up = level - 1, gear = gearStats(person.worn || []);
  const talent = person.level >= tune.talentLevel && person.talent >= 0 ? talents[person.cls][person.talent].id : "";
  return {
    attack: attackFor(person, gear.effects, talent),
    health: Math.round(kind.health * (1 + up * tune.hero.levelHealth) * (1 + gear.health / 100)),
    damage: (1 + up * tune.hero.levelDamage) * (1 + gear.power / 100),
    magic: 1, // specials and magic gear hit this much harder
    speed: tune.hero.speed * kind.speed * (1 + gear.speed / 100),
    hurry: 1 / (1 + gear.haste / 100), // smaller means faster attacks
    cooldown: 1 - gear.cool / 100, // smaller means your special comes back sooner
    guard: 1 - gear.guard / 100, // smaller means hits hurt less
    effects: gear.effects,
    talent,
  };
}

const isUp = (hero) => hero.state === "up" && !hero.away;
const heroesUp = (world) => world.heroes.filter(isUp);

// How fast this hero walks right now. Friends' phones get this number to guess their own steps.
function paceOf(hero) {
  if (hero.away) return 0;
  if (hero.state === "down") return hero.stats.speed * tune.revive.crawl;
  let pace = hero.stats.speed;
  if (hero.act === "special") pace *= 0.35;
  else if (hero.act === "swing") pace *= hero.stats.attack.pace || 0.65;
  if (hero.helping >= 0) pace *= 0.3;
  if (hero.slowed > 0) pace *= 1 - hero.slowBy;
  if (hero.fleet > 0) pace *= 1.35;
  return pace;
}

function stepHero(world, hero) {
  const { input } = hero;
  for (const wait of ["attackWait", "specialWait", "safe", "slowed", "brave", "bark", "fleet"]) hero[wait] = Math.max(0, hero[wait] - tickSeconds);
  hero.sinceHurt += tickSeconds;
  // The first message tells us how many presses came before this match. Those don't count.
  if (hero.usedAttacks === null) { if (!input.order) return; hero.usedAttacks = input.attacks; hero.usedSpecials = input.specials; }
  if (hero.away) { hero.usedAttacks = input.attacks; hero.usedSpecials = input.specials; hero.act = ""; return; }

  const pushing = Math.hypot(input.x, input.y);
  walkStep(world.room, hero, input.x, input.y, paceOf(hero), hero.radius);
  if (pushing > 0.15 && !hero.act) hero.face = Math.atan2(input.y, input.x);

  // Presses are counted, so a quick tap between two messages still works and never works twice.
  const tapped = input.attacks > hero.usedAttacks, wantsSpecial = input.specials > hero.usedSpecials;
  hero.usedSpecials = input.specials;
  if (hero.state !== "up") { hero.usedAttacks = input.attacks; hero.act = ""; return; }

  if (pushing > 0.15 && world.phase === "fight") gearDo(world, hero, "walking");
  stepHelping(world, hero, pushing);
  if (hero.act) stepAct(world, hero);
  if (hero.act || hero.helping >= 0) return;
  if (wantsSpecial && hero.specialWait <= 0) { startSpecial(world, hero); return; }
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

// The class's normal attack, changed by the weapon, then special gear, then talents.
function attackFor(person, effects, talent) {
  const weapon = (person.worn || []).find((i) => items[i.b].slot === "weapon");
  const attack = { through: 0, ...weaponAttack(person.cls, weapon && items[weapon.b].kind) };
  gearAttack(attack, effects);
  if (talent === "cleave") Object.assign(attack, { angle: attack.angle * 2, range: attack.range + 12, radius: (attack.radius || 0) * 1.3, most: attack.most && attack.most + 1 });
  if (talent === "longshot") Object.assign(attack, { range: attack.range * 1.25, through: attack.through + 1 });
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
  const every = attack.every * hero.stats.hurry * boonHurry(world, hero);
  Object.assign(hero, { act: "swing", actTime: 0, actLength: Math.min(attack.length || 0.3, every * 0.8), struck: false, aim: hero.face, attackWait: every });
}
function startSpecial(world, hero) {
  const { special } = classes[hero.person.cls];
  const foe = findTarget(world, hero, special.range || 260);
  // Charging goes where you steer. The other two aim at a monster for you.
  const steering = Math.hypot(hero.input.x, hero.input.y) > 0.15;
  if (foe && !(special.kind === "charge" && steering)) hero.face = Math.atan2(foe.y - hero.y, foe.x - hero.x);
  hero.target = foe ? foe.id : 0;
  Object.assign(hero, { act: "special", actTime: 0, actLength: special.length, struck: false, aim: hero.face, specialWait: special.cooldown * hero.stats.cooldown, chargeHit: new Set() });
}

function stepAct(world, hero) {
  const move = hero.act === "swing" ? hero.stats.attack : classes[hero.person.cls].special;
  hero.actTime += tickSeconds;
  if (!hero.struck && hero.actTime >= move.windup) {
    hero.struck = true;
    if (hero.act === "swing") swingLands(world, hero, move); else specialLands(world, hero, move);
  }
  if (hero.act === "special" && move.kind === "charge") bumpWhileCharging(world, hero, move);
  if (hero.actTime >= hero.actLength) hero.act = "";
}

function swingLands(world, hero, attack) {
  const swing = { landed: false }; // three arrows at once are still one attack
  if (attack.kind !== "shot") {
    const reached = attack.kind === "slam" ? slamReaches(world, hero, attack) : swingReaches(world, hero, attack);
    for (const foe of reached) {
      const crush = foe.about.shield && attack.crush ? attack.crush : 1;
      hurtFoe(world, foe, attack.damage * crush * hero.stats.damage, { hero, way: awayFrom(hero, foe), push: attack.push, breaks: !!attack.crush, lucky: true });
    }
    reached.forEach((foe) => attackTouched(world, hero, foe, swing));
    if (attack.kind !== "slam") pokeHazards(world, hero, attack.range, hero, (h) => angleGap(awayFrom(hero, h), hero.aim) <= attack.angle + 0.2);
    return;
  }
  tell(world, attack.shot, hero.x, hero.y, hero.aim * 100, hero.slot);
  shoot(world, hero, attack, hero.aim, { swing });
  hero.shotCount = (hero.shotCount || 0) + 1;
  if (hero.stats.talent === "triple" && hero.shotCount % 4 === 0) for (const turn of [-0.2, 0.2]) shoot(world, hero, attack, hero.aim + turn, { swing });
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
    homing: move.homing || 0, splash: move.splash || 0, through: move.through || 0, target: hero.target, fade: move.fade || 1, pierce: move.kind === "pierce", wide: move.kind === "pierce" ? 26 : move.wide || 9,
    hero, already: new Set(), ...extra,
  });
}

function specialLands(world, hero, special) {
  tell(world, special.kind, hero.x, hero.y, hero.aim * 100, hero.slot);
  const { talent } = hero.stats, near = (far) => heroesUp(world).filter((h) => farApart(h, hero) < far);
  if (talent === "protector") near(230).forEach((h) => { h.safe = Math.max(h.safe, 1.5); });
  if (talent === "fleet") hero.fleet = 3;
  if (talent === "kindFrost") near(270).forEach((h) => healHero(world, h, h.stats.health * 0.12));
  gearDo(world, hero, "special");
  if (special.kind === "charge") {
    hero.pushX = Math.cos(hero.aim) * special.dash;
    hero.pushY = Math.sin(hero.aim) * special.dash;
    hero.safe = Math.max(hero.safe, special.safe);
  }
  if (special.kind === "pierce") shoot(world, hero, { ...special, damage: special.damage * hero.stats.magic }, hero.aim);
  if (special.kind === "frost") {
    const foe = world.foes.find((f) => f.id === hero.target);
    const x = foe ? foe.x : hero.x + Math.cos(hero.aim) * 170, y = foe ? foe.y : hero.y + Math.sin(hero.aim) * 170;
    const radius = special.radius * (talent === "bigBurst" ? 1.4 : 1);
    tell(world, "ice", x, y, radius, hero.slot);
    pokeHazards(world, { x, y }, radius, hero);
    for (const other of [...world.foes]) {
      if (farApart(other, { x, y }) - other.radius > radius) continue;
      chillFoe(other, special.freeze + (talent === "deepFreeze" ? 1.2 : 0), special.slow);
      hurtFoe(world, other, special.damage * hero.stats.damage * hero.stats.magic, { hero, way: Math.atan2(other.y - y, other.x - x), push: 0, lucky: true });
    }
  }
}
function bumpWhileCharging(world, hero, special) {
  pokeHazards(world, hero, hero.radius + 14, hero);
  for (const foe of [...world.foes]) {
    if (hero.chargeHit.has(foe.id) || farApart(hero, foe) > hero.radius + foe.radius + 26) continue;
    hero.chargeHit.add(foe.id);
    stunFoe(world, foe, special.stun);
    hurtFoe(world, foe, special.damage * hero.stats.damage * hero.stats.magic, { hero, way: Math.atan2(foe.y - hero.y, foe.x - hero.x), push: special.push, breaks: true, lucky: true });
  }
}

// ----- Getting hurt, falling down, and helping a friend up -----
function hurtHero(world, hero, amount, way, push = 170) {
  if (!isUp(hero) || hero.safe > 0 || hero.sinceHurt < tune.hero.hurtBreak || world.phase !== "fight" || world.dungeon.town) return false;
  const cover = hero.brave > 0 ? 0.5 : hero.bark > 0 ? 1 - gearEffects.ironroot.guard : 1; // the best one counts, not both
  const hurt = Math.max(1, Math.round(amount * hero.stats.guard * cover));
  hero.hp -= hurt;
  hero.sinceHurt = 0;
  hero.pushX += Math.cos(way) * push;
  hero.pushY += Math.sin(way) * push;
  world.stats.hits++;
  tell(world, "ouch", hero.x, hero.y, hurt, hero.slot);
  if (hero.hp <= 0) fallDown(world, hero);
  gearDo(world, hero, "hurt", null, hurt);
  return true;
}
function healHero(world, hero, amount) {
  if (hero.state !== "up") return;
  const before = hero.hp;
  hero.hp = Math.min(hero.stats.health, hero.hp + amount);
  if (hero.hp - before >= 1) tell(world, "heal", hero.x, hero.y, hero.hp - before, hero.slot);
}
function fallDown(world, hero) {
  Object.assign(hero, { hp: 0, state: "down", act: "", revive: 0, helping: -1 });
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
    helpedUp(world, helper);
    boonHelpedUp(world, helper);
  }
}
