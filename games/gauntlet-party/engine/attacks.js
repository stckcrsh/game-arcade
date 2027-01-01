// ===== ATTACKS: what happens from the warning to the rest afterwards =====
// Every monster attack goes through the same steps. data/monsters.js has the numbers for each one.
//   1. walk up       the monster's brain does this (engine/foes.js)
//   2. windup        the warning is on the floor. With "aim", it follows the hero first...
//   3. lock          ...and then it stops following. Now is the time to step away!
//   4. attack        a hit, a shot, a run or a leap. Each attack hurts each hero once at most
//   5. recover       the monster rests. Hit it now!
//   6. wait          a little while until it may attack again
function startAct(foe, act, seconds) { Object.assign(foe, { act, actTime: 0, actLength: seconds }); }

// A "blow" is one attack, however many zones or arrows it has. It remembers who it already hit.
function newBlow(world, foe, attack, hero) {
  foe.blow = { id: world.nextId++, foe, attack, at: hero ? hero.slot : -1, hit: new Set() };
  if (dangerOf(attack) !== "small" && hero) world.lastDanger[hero.slot] = world.time; // the next big one waits a moment
}
// Hurts a hero, but only once for each blow. Gives true if it really hurt.
function blowHits(world, blow, hero, damage, way, push) {
  if (blow && blow.hit.has(hero.slot)) return false;
  const hurt = hurtHero(world, hero, damage, way, push);
  if (hurt && blow) blow.hit.add(hero.slot);
  return hurt;
}

function startFoeAttack(world, foe, attack, way, hero = null) {
  foe.face = way;
  foe.attack = attack;
  newBlow(world, foe, attack, hero);
  startAct(foe, "windup", attack.windup * world.difficulty.warn);
  foe.aimFor = attack.aim && hero ? hero : null;
  const spot = aimSpot(foe, attack, hero);
  foe.zones = (attack.fan || [0]).map((turn) => Object.assign(paintAttack(world, foe, attack, spot.x, spot.y, way + turn, false), { turn, lock: foe.aimFor ? attack.aim : 0 }));
}
// Where the warning goes: on the hero for a leap, or a bit in front of the monster.
function aimSpot(foe, attack, hero) {
  const ahead = attack.ahead || 0;
  return attack.leap && hero ? { x: hero.x, y: hero.y } : { x: foe.x + Math.cos(foe.face) * ahead, y: foe.y + Math.sin(foe.face) * ahead };
}
// Is the hero (or the crystal, or a pretend friend) still worth aiming at?
const canAimAt = (world, hero) => (hero.person ? isUp(hero) : theCrystal(world).includes(hero) || world.allies.includes(hero));

// The warning follows the hero, and then it locks. After that it never moves again.
function stepAim(world, foe) {
  const { attack, aimFor } = foe;
  if (!canAimAt(world, aimFor) || foe.actTime >= foe.actLength * attack.aim) {
    foe.aimFor = null;
    for (const zone of foe.zones) zone.lock = Math.min(zone.lock, zone.time / zone.total); // it can lock early, when the hero falls down
    if (dangerOf(attack) !== "small" || attack.shot) tell(world, "locked", foe.x, foe.y, foe.radius);
    return;
  }
  turnTo(foe, Math.atan2(aimFor.y - foe.y, aimFor.x - foe.x), tune.danger.aimTurn);
  const spot = aimSpot(foe, attack, aimFor);
  for (const zone of foe.zones) { Object.assign(zone, { x: spot.x, y: spot.y, angle: foe.face + zone.turn }); fitLine(world, foe, zone, attack); }
}

// Throw at a hero (or at everybody). More than one also lands where they might run to.
// What is in the air keeps flying, even when the thrower gets popped.
function throwThings(world, foe, move, hero, way) {
  newBlow(world, foe, move, hero);
  const targets = move.each ? heroesUp(world) : [hero];
  for (const target of targets) for (let i = 0; i < move.throws; i++) {
    const side = way + (i % 2 ? 1.57 : -1.57), far = i ? 125 : 0;
    paintAttack(world, foe, move, target.x + Math.cos(side) * far, target.y + Math.sin(side) * far, 0, true);
  }
  tell(world, "throw", foe.x, foe.y);
  startAct(foe, "recover", move.recover);
  foe.wait = move.recover + (move.wait || 0.6);
}
// Paint a warning on the floor. When its time is up, it hurts anybody still standing there.
function paintAttack(world, foe, attack, x, y, angle, thrown) {
  const zone = {
    id: world.nextId++, kind: thrown ? (attack.leaves === "web" ? "web" : attack.leaves ? "spore" : "bomb") : attack.shot ? "aim" : attack.rush ? "path" : "swipe",
    shape: attack.shape, x, y, r: attack.radius || attack.reach + (attack.shape === "cone" ? foe.radius : 0), angle, half: attack.angle || attack.half || 0,
    time: 0, total: attack.windup * world.difficulty.warn, damage: attack.damage * world.difficulty.damage * tune.party.hurt[world.size - 1], foe, thrown, fromX: foe.x, fromY: foe.y,
    leaves: attack.leaves, push: attack.push, thud: attack.thud, blow: foe.blow, lock: 0, minor: dangerOf(attack) === "small",
  };
  fitLine(world, foe, zone, attack);
  world.zones.push(zone);
  return zone;
}
// A line stops at the first wall, so the paint always tells the truth.
function fitLine(world, foe, zone, attack) {
  if (attack.shape === "line") zone.r = freeLine(world.room, zone.x, zone.y, zone.angle, attack.reach, attack.rush ? foe.radius : 8, !!attack.rush);
}
function freeLine(room, x, y, angle, reach, wide, countWater) {
  const start = wide > 8 ? wide : 0;
  for (let far = start; far < reach; far += 8) {
    const at = { x: x + Math.cos(angle) * (far - start), y: y + Math.sin(angle) * (far - start) };
    if (at.x < wide - 1 || at.y < wide - 1 || at.x > room.w - wide + 1 || at.y > room.h - wide + 1) return Math.max(start, far - 8);
    if (room.blocks.some(([bx, by, bw, bh, kind]) => (countWater || kind !== "water") && Math.hypot(at.x - limit(at.x, bx, bx + bw), at.y - limit(at.y, by, by + bh)) < wide - 1)) return Math.max(start, far - 8);
  }
  return reach;
}
// Running along its painted line. It hurts everybody it bumps into, once.
function stepRush(world, foe) {
  const { attack, rush } = foe, far = attack.rush * tickSeconds, steps = Math.ceil(far / 10);
  for (let i = 0; i < steps && rush.left > 0; i++) {
    foe.x += (Math.cos(foe.face) * far) / steps;
    foe.y += (Math.sin(foe.face) * far) / steps;
    rush.left -= far / steps;
    pokeHazards(world, foe, foe.radius);
    const [crystal] = theCrystal(world);
    if (crystal && !foe.blow.hit.has(crystal.slot) && farApart(crystal, foe) < foe.radius + crystal.radius) { foe.blow.hit.add(crystal.slot); hurtCrystal(world, rush.damage); }
    for (const hero of heroesUp(world)) {
      if (foe.blow.hit.has(hero.slot) || farApart(hero, foe) > foe.radius + hero.radius * 0.4) continue;
      foe.blow.hit.add(hero.slot);
      if (hurtHero(world, hero, rush.damage, foe.face, attack.push)) gearDo(world, hero, "poked", foe);
    }
  }
  if (rush.left > 0) return;
  if (rush.wall) tell(world, "bonk", foe.x, foe.y, foe.radius);
  endAttack(world, foe, rush.wall ? attack.bonk : attack.recover);
}
function endAttack(world, foe, rest) {
  foe.zones = [];
  foe.wait = rest + (foe.attack.wait || 0.6) * (0.8 + world.dice() * 0.5);
  startAct(foe, foe.about.boss ? "dizzy" : "recover", rest);
}

function stepFoeAct(world, foe) {
  foe.actTime += tickSeconds;
  if (foe.act === "rush") { stepRush(world, foe); return; }
  if (foe.act === "windup" && foe.aimFor) stepAim(world, foe);
  if (foe.act === "windup" && foe.attack.leap && foe.actTime > foe.actLength * 0.65) { // flying to where it will land
    const part = tickSeconds / Math.max(tickSeconds, foe.actLength - foe.actTime + tickSeconds), [spot] = foe.zones;
    foe.x += (spot.x - foe.x) * part;
    foe.y += (spot.y - foe.y) * part;
  }
  if (foe.actTime < foe.actLength) return;
  if (foe.act === "windup") { // the painted zone does the hurting, in stepZones
    const { attack } = foe, [first] = foe.zones;
    if (attack.hop) tell(world, "plop", foe.x, foe.y);
    if (attack.rush) {
      foe.rush = { left: first.r - foe.radius, wall: first.r < attack.reach - 20, damage: first.damage };
      startAct(foe, "rush", Math.max(0.05, foe.rush.left / attack.rush));
      tell(world, "rush", foe.x, foe.y);
      return;
    }
    if (attack.shot) {
      tell(world, attack.shot, foe.x, foe.y);
      // It flies along the paint, even if somebody pushed the archer a bit.
      for (const zone of foe.zones) world.shots.push({ id: world.nextId++, kind: attack.shot, foe: true, blow: foe.blow, x: zone.x, y: zone.y, angle: zone.angle, speed: attack.speed, left: zone.r / attack.speed, damage: zone.damage, wide: attack.half });
    }
    endAttack(world, foe, attack.recover);
    return;
  }
  if (foe.act === "cast") {
    const { cast } = foe.about;
    if (cast.links) { blowBubbles(world, foe); foe.wait = cast.wait; startAct(foe, "recover", cast.recover); return; }
    for (const other of world.foes) if (other !== foe && !other.about.boss && farApart(foe, other) < cast.healReach && other.hp < other.maxHp) {
      other.hp = Math.min(other.maxHp, other.hp + cast.heal * world.difficulty.health);
      tell(world, "foeHeal", other.x, other.y);
    }
    const helpers = world.foes.filter((f) => f.kind === cast.summon).length;
    for (let i = 0; i < cast.count && helpers + i < 4 + world.size; i++) {
      const spot = { x: foe.x + Math.cos(foe.face + (i ? 1 : -1)) * 60, y: foe.y + Math.sin(foe.face + (i ? 1 : -1)) * 60 };
      keepInRoom(world.room, spot, 16);
      addFoe(world, cast.summon, spot.x, spot.y).helper = true;
    }
    foe.wait = cast.wait;
    startAct(foe, "recover", cast.recover);
    return;
  }
  foe.act = "";
}

// ----- Something interrupted it -----
// "stops" in data/monsters.js says what happens then:
//   cancel: the attack is off, and it tries again soon (this is the normal one)
//   tired:  the attack is off, and it has to rest as if it had done it. So stopping it pays off!
//   keep:   once the warning is locked, nothing but getting popped can stop it
// "over" means the monster is popped or the fight has ended, so it doesn't do anything anymore.
// Either way the warning disappears. Things already in the air keep flying.
const unstoppable = (foe) => attacking(foe) && !foe.aimFor && foe.attack.stops === "keep";
function stopFoe(world, foe, over = false) {
  const { act, attack } = foe;
  if (foe.zones.length) { world.zones = world.zones.filter((z) => !foe.zones.includes(z)); foe.zones = []; }
  foe.aimFor = null;
  if (!attacking(foe) && act !== "cast") return;
  foe.act = "";
  foe.wait = Math.max(foe.wait, act === "cast" ? 3 : 0.8);
  if (act !== "cast" && attack.stops === "tired" && !over) endAttack(world, foe, attack.recover);
}
