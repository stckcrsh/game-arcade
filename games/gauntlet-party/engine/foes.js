// ===== MONSTERS: how each brain thinks, and getting hit =====
function addFoe(world, kind, x, y) {
  const about = monsters[kind], size = limit(world.size, 1, mostPlayers) - 1;
  const party = about.boss ? tune.party.bossHealth[size] : tune.party.health[size];
  const hp = Math.round(about.health * party * (kind === "dummy" ? 1 : world.difficulty.health));
  const foe = {
    id: world.nextId++, kind, about, x, y, face: Math.PI, pushX: 0, pushY: 0, radius: about.radius,
    hp, maxHp: hp, act: "", actTime: 0, actLength: 1, wait: 0.5 + world.dice() * 0.8, zones: [], link: 0, linkLeft: 0, helper: false,
    stun: 0, freeze: 0, slow: 0, calm: 0, spawning: about.boss ? 1.5 : 0.7, target: -1, thinkWait: 0,
    moveX: 0, moveY: 0, side: world.dice() < 0.5 ? 1 : -1, callWait: about.callEvery || 0, wantsCrystal: wantsCrystal(world, about), lured: 0, decoy: null, decoyLeft: 0, chillLeft: 0, chillBy: 0, lastMove: "", moveCount: 0, gone: false,
  };
  world.foes.push(foe);
  tell(world, about.boss ? "bossHere" : "poof", x, y, foe.radius);
  return foe;
}

function stepFoe(world, foe) {
  if (foe.gone) return;
  for (const wait of ["stun", "freeze", "slow", "wait", "calm", "lured", "decoyLeft", "chillLeft"]) foe[wait] = Math.max(0, foe[wait] - tickSeconds);
  if (foe.spawning > 0) { foe.spawning -= tickSeconds; return; }
  stepLink(world, foe);
  let moveX = 0, moveY = 0;
  if (foe.stun <= 0 && foe.freeze <= 0 && world.phase === "fight") {
    const hero = pickTarget(world, foe);
    if (foe.act) stepFoeAct(world, foe, hero);
    else if (hero) [moveX, moveY] = brains[foe.about.brain](world, foe, hero) || [0, 0];
  }
  // Turn smoothly instead of twitching.
  foe.moveX += (moveX - foe.moveX) * 0.25;
  foe.moveY += (moveY - foe.moveY) * 0.25;
  if (foe.freeze > 0 || foe.stun > 0 || foe.act === "windup" || foe.act === "rush") foe.moveX = foe.moveY = 0;
  if (attacking(foe) && foe.attack.rush) foe.pushX = foe.pushY = 0; // braced, so it can't be pushed off its line
  walkStep(world.room, foe, foe.moveX, foe.moveY, foe.about.speed * (1 - slowOf(foe)) * (hasBoon(world, "fleetPact") ? 1 + boons.fleetPact.foes : 1), foe.radius);
}

function pickTarget(world, foe) {
  const up = heroesUp(world), [crystal] = theCrystal(world);
  if (foe.decoyLeft > 0 && up.length && world.allies.includes(foe.decoy)) { foe.target = foe.decoy.slot; return foe.decoy; } // "look, a ghost!"
  if (crystal && foe.wantsCrystal && foe.lured <= 0 && up.length) { foe.target = crystal.slot; return crystal; }
  foe.thinkWait -= tickSeconds;
  const now = up.find((h) => h.slot === foe.target);
  if (now && foe.thinkWait > 0) return now;
  foe.thinkWait = 0.8 + world.dice() * 0.6;
  // The closest hero, but Guardians look a bit more annoying.
  const score = (h) => farApart(foe, h) - (h.person.cls === "guardian" ? 70 : 0) - (h === now ? 40 : 0);
  const hero = up.sort((a, b) => score(a) - score(b))[0] || null;
  foe.target = hero ? hero.slot : -1;
  return hero;
}

// Which way to walk to reach a hero, going around walls when needed.
function wayTo(world, foe, hero) {
  if (!lineBlocked(world.room, foe.x, foe.y, hero.x, hero.y, true)) return Math.atan2(hero.y - foe.y, hero.x - foe.x);
  let flow = world.flows[hero.slot];
  if (!flow || world.time - flow.time > 0.4) flow = world.flows[hero.slot] = { time: world.time, far: flowFrom(world.room, hero) };
  const way = downhill(world.room, flow.far, foe);
  return way === null ? Math.atan2(hero.y - foe.y, hero.x - foe.x) : way;
}
// Slow turners can't follow you around, so you can run behind them.
function turnTo(foe, way) {
  const turn = Math.atan2(Math.sin(way - foe.face), Math.cos(way - foe.face)), most = (foe.about.turn || Infinity) * tickSeconds;
  foe.face += limit(turn, -most, most);
}
// Only a couple of monsters may attack the same hero at once, and giants take turns too.
const attacking = (foe) => (foe.act === "windup" || foe.act === "rush") && !foe.about.boss;
function mayAttack(world, foe, hero) {
  if (foe.about.boss) return true;
  const others = world.foes.filter((f) => f !== foe && attacking(f));
  if (foe.about.big && others.filter((f) => f.about.big).length >= tune.party.bigAtOnce[world.size - 1]) return false;
  return others.filter((f) => f.target === hero.slot).length < tune.party.attackersEach;
}
const going = (way, speed = 1) => [Math.cos(way) * speed, Math.sin(way) * speed];

const brains = {
  still: () => [0, 0],
  // Runs from one side to the other, so you can practice on something that moves.
  pacer(world, foe) {
    const [from, to] = world.room.runner || [80, world.room.w - 80];
    if (foe.x <= from) foe.side = 1; else if (foe.x >= to) foe.side = -1;
    foe.face = foe.side > 0 ? 0 : Math.PI;
    return [foe.side, 0];
  },

  // Walk up and swing. Only a couple may swing at the same hero at once, and the others circle.
  melee(world, foe, hero) {
    const { bash } = foe.about, attack = bash && foe.moveCount % 3 === 2 ? bash : foe.about.attack, way = wayTo(world, foe, hero), far = farApart(foe, hero) - hero.radius;
    turnTo(foe, way);
    const may = mayAttack(world, foe, hero), clear = !lineBlocked(world.room, foe.x, foe.y, hero.x, hero.y);
    if (far <= attack.startAt && clear) {
      if (foe.wait <= 0 && may && angleGap(foe.face, way) < 0.3) { foe.moveCount++; startFoeAttack(world, foe, attack, way); return [0, 0]; }
      return going(way + foe.side * 1.7, 0.35);
    }
    if (!may && far < attack.startAt + 70 && clear) return going(way + foe.side * 1.5, 0.5);
    return going(way);
  },

  // Does the attacks in "moves" one after another. Most of what it does is written in data/monsters.js.
  mover(world, foe, hero) {
    const { about } = foe, moves = movesOf(foe), move = about[moves[foe.moveCount % moves.length]], keep = about.keep || 0;
    const way = wayTo(world, foe, hero), far = farApart(foe, hero) - foe.radius, clear = !lineBlocked(world.room, foe.x, foe.y, hero.x, hero.y, !!move.rush);
    turnTo(foe, way);
    if (about.calls) callHelpers(world, foe);
    if (foe.wait <= 0 && clear && far <= move.at && mayAttack(world, foe, hero)) {
      foe.moveCount++;
      if (move.throws) throwThings(world, foe, move, hero, way); else startFoeAttack(world, foe, move, way, hero);
      return [0, 0];
    }
    if (clear && far < keep * 0.7) return going(way + Math.PI, 0.9);
    const near = foe.wait > 0 ? Math.max(keep, 40) : Math.min(Math.max(keep, 40), move.at * 0.85);
    return !clear || far > near ? going(way) : going(way + foe.side * 1.6, 0.4);
  },

  // Keep away and throw things at where a hero is standing.
  bomber(world, foe, hero) {
    const { attack } = foe.about, far = farApart(foe, hero), way = wayTo(world, foe, hero);
    foe.face = Math.atan2(hero.y - foe.y, hero.x - foe.x);
    if (far < attack.startAt && foe.wait <= 0) {
      paintAttack(world, foe, attack, hero.x, hero.y, 0, true);
      tell(world, "throw", foe.x, foe.y, 0);
      startAct(foe, "recover", attack.recover);
      foe.wait = attack.wait + attack.recover;
      return [0, 0];
    }
    if (far < attack.tooClose) return going(way + Math.PI, 0.9);
    return far > attack.startAt * 0.8 ? going(way) : going(way + foe.side * 1.57, 0.4);
  },

  // Stay behind the others, heal them and call little helpers. A good one to stop first.
  shaman(world, foe, hero) {
    const { cast } = foe.about, far = farApart(foe, hero), way = wayTo(world, foe, hero);
    foe.face = Math.atan2(hero.y - foe.y, hero.x - foe.x);
    if (foe.wait <= 0 && far < 620) { startAct(foe, "cast", cast.windup); tell(world, "chant", foe.x, foe.y); return [0, 0]; }
    if (far < cast.tooClose) return going(way + Math.PI, 0.9);
    return far > 380 ? going(way) : going(way + foe.side * 1.57, 0.35);
  },

  // Ties green ribbons to its friends, and then hits hardly hurt them. It throws thorns when it's lonely.
  enchanter(world, foe, hero) {
    const { cast, attack } = foe.about, far = farApart(foe, hero), way = wayTo(world, foe, hero), friends = world.foes.filter((f) => f !== foe && f.about.brain !== "enchanter");
    foe.face = Math.atan2(hero.y - foe.y, hero.x - foe.x);
    if (foe.wait <= 0 && !friends.length && far < 380) { throwThings(world, foe, attack, hero, way); return [0, 0]; }
    if (foe.wait <= 0 && linkable(world, foe).length) { startAct(foe, "cast", cast.windup * world.difficulty.warn); tell(world, "chant", foe.x, foe.y); return [0, 0]; }
    if (far < cast.tooClose) return going(way + Math.PI, 0.9);
    const friend = friends.sort((a, b) => farApart(a, foe) - farApart(b, foe))[0];
    if (friend && farApart(friend, foe) > cast.reach * 0.7) return going(wayTo(world, foe, { x: friend.x, y: friend.y, slot: "friend" + friend.id }));
    return far > 380 ? going(way) : going(way + foe.side * 1.57, 0.35);
  },

  // Three big moves, never the same one twice in a row, then a long rest.
  boss(world, foe, hero) {
    const { about } = foe, way = wayTo(world, foe, hero), far = farApart(foe, hero) - foe.radius;
    foe.face = way;
    callHelpers(world, foe);
    if (foe.wait > 0) return far > 60 ? going(way) : [0, 0];
    const choices = ["mud"];
    if (far < 230) choices.push("slam", "slam");
    if (far < 160) choices.push("whump", "whump");
    if (far > 260 && foe.lastMove === "mud") return going(way); // walk closer instead of throwing forever
    const move = choices.filter((c) => c !== foe.lastMove)[Math.floor(world.dice() * choices.filter((c) => c !== foe.lastMove).length)] || "slam";
    foe.lastMove = move;
    if (move === "mud") {
      for (const target of heroesUp(world)) paintAttack(world, foe, about.mud, target.x, target.y, 0, true);
      for (let i = 0; i < (foe.furious ? 3 : 1); i++) paintAttack(world, foe, about.mud, hero.x + (world.dice() - 0.5) * 380, hero.y + (world.dice() - 0.5) * 380, 0, true);
      startAct(foe, "recover", about.mud.recover);
      foe.wait = about.mud.recover + 0.7;
      tell(world, "throw", foe.x, foe.y);
      return [0, 0];
    }
    startFoeAttack(world, foe, about[move], way);
    return [0, 0];
  },
};

// Bosses learn new moves when they get weaker. Everybody else always has the same list.
function movesOf(foe) {
  const { phases, moves } = foe.about;
  return phases ? phases.filter(([part]) => foe.hp / foe.maxHp <= part).pop()[1] : moves;
}
function callHelpers(world, foe) {
  const { about } = foe;
  foe.callWait -= tickSeconds;
  if (foe.callWait > 0) return;
  foe.callWait = about.callEvery;
  const count = Math.round(about.callCount * tune.party.monsters[world.size - 1]);
  for (let i = 0; i < count && world.foes.length < 10; i++) spawnSomewhere(world, about.calls).helper = true;
  tell(world, "roar", foe.x, foe.y);
}

// ----- Protection ribbons -----
const linkable = (world, foe) => world.foes.filter((f) => f !== foe && !f.gone && f.spawning <= 0 && !f.link && !f.about.boss && f.about.brain !== "enchanter" && farApart(f, foe) < foe.about.cast.reach);
function tieRibbons(world, foe) {
  const { links, lasts } = foe.about.cast;
  for (const friend of linkable(world, foe).sort((a, b) => b.maxHp - a.maxHp).slice(0, links)) { Object.assign(friend, { link: foe.id, linkLeft: lasts }); tell(world, "linked", friend.x, friend.y); }
}
const guardOf = (world, foe) => (foe.link ? world.foes.find((f) => f.id === foe.link && !f.gone) : null);
function stepLink(world, foe) {
  if (!foe.link) return;
  foe.linkLeft -= tickSeconds;
  const guard = guardOf(world, foe);
  if (!guard || foe.linkLeft <= 0 || guard.stun > 0 || guard.freeze > 0 || farApart(guard, foe) > guard.about.cast.reach) foe.link = 0;
}

// ----- Attacks -----
function startAct(foe, act, seconds) { Object.assign(foe, { act, actTime: 0, actLength: seconds }); }
function startFoeAttack(world, foe, attack, way, hero = null) {
  foe.face = way;
  foe.attack = attack;
  startAct(foe, "windup", attack.windup * world.difficulty.warn);
  const ahead = attack.ahead || 0, spot = attack.leap && hero ? hero : { x: foe.x + Math.cos(way) * ahead, y: foe.y + Math.sin(way) * ahead };
  foe.zones = (attack.fan || [0]).map((turn) => paintAttack(world, foe, attack, spot.x, spot.y, way + turn, false));
}
// Throw at a hero (or at everybody). More than one also lands where they might run to.
function throwThings(world, foe, move, hero, way) {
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
    leaves: attack.leaves, push: attack.push, thud: attack.thud,
  };
  // A line stops at the first wall, so the paint always tells the truth.
  if (attack.shape === "line") zone.r = freeLine(world.room, x, y, angle, attack.reach, attack.rush ? foe.radius : 8, !!attack.rush);
  world.zones.push(zone);
  return zone;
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
    if (crystal && !rush.hit.has(crystal.slot) && farApart(crystal, foe) < foe.radius + crystal.radius) { rush.hit.add(crystal.slot); hurtCrystal(world, rush.damage); }
    for (const hero of heroesUp(world)) {
      if (rush.hit.has(hero.slot) || farApart(hero, foe) > foe.radius + hero.radius * 0.4) continue;
      rush.hit.add(hero.slot);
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

function stepFoeAct(world, foe, hero) {
  foe.actTime += tickSeconds;
  if (foe.act === "rush") { stepRush(world, foe); return; }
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
      foe.rush = { left: first.r - foe.radius, wall: first.r < attack.reach - 20, damage: first.damage, hit: new Set() };
      startAct(foe, "rush", Math.max(0.05, foe.rush.left / attack.rush));
      tell(world, "rush", foe.x, foe.y);
      return;
    }
    if (attack.shot) {
      tell(world, attack.shot, foe.x, foe.y);
      for (const zone of foe.zones) world.shots.push({ id: world.nextId++, kind: attack.shot, foe: true, x: foe.x, y: foe.y, angle: zone.angle, speed: attack.speed, left: zone.r / attack.speed, damage: zone.damage, wide: attack.half });
    }
    endAttack(world, foe, attack.recover);
    return;
  }
  if (foe.act === "cast") {
    const { cast } = foe.about;
    if (cast.links) { tieRibbons(world, foe); foe.wait = cast.wait; startAct(foe, "recover", cast.recover); return; }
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
function stopFoe(world, foe) { // something interrupted it, so its warning disappears too
  if (foe.zones.length) { world.zones = world.zones.filter((z) => !foe.zones.includes(z)); foe.zones = []; }
  if (foe.act === "windup" || foe.act === "rush" || foe.act === "cast") { foe.wait = Math.max(foe.wait, 0.8); if (foe.act === "cast") foe.wait = 3; foe.act = ""; }
}
function stunFoe(world, foe, seconds) {
  if (foe.about.boss) return;
  foe.stun = Math.max(foe.stun, seconds);
  stopFoe(world, foe);
}
function chillFoe(foe, freeze, slow) {
  foe.slow = Math.max(foe.slow, slow);
  if (!foe.about.boss) foe.freeze = Math.max(foe.freeze, freeze);
}

// A weaker slow, for a Blizzard or a trap. "by" 0.25 means a quarter slower. Bosses and champions feel half of it.
function coolFoe(foe, by, seconds) {
  if (foe.about.boss || foe.about.elite) by /= 2;
  foe.chillBy = foe.chillLeft > 0 ? Math.max(foe.chillBy, by) : by;
  foe.chillLeft = Math.max(foe.chillLeft, seconds);
}
// Two slows don't add up. The strongest one counts.
const slowOf = (foe) => Math.max(foe.slow > 0 ? 0.5 : 0, foe.chillLeft > 0 ? Math.min(0.6, foe.chillBy) : 0);

function hurtFoe(world, foe, amount, { hero, way = 0, push = 0, breaks = false, lucky = false, blast = false }) {
  if (foe.gone || foe.spawning > 0) return;
  if (foe.freeze > 0) stopFoe(world, foe);
  let blocked = false;
  // A shield stops hits from the front, unless its owner is stunned or frozen.
  if (foe.about.shield && !breaks && foe.stun <= 0 && foe.freeze <= 0 && foe.act !== "recover" && angleGap(way + Math.PI, foe.face) < 1.1) {
    amount *= 0.2;
    push *= 0.3;
    blocked = true;
  }
  if (lucky && hasBoon(world, "lucky") && world.dice() < boons.lucky.chance) { // a hero's own hit, not a spark or a flame
    amount *= 1 + boons.lucky.more;
    tell(world, "lucky", foe.x, foe.y - foe.radius, 0, hero ? hero.slot : -1);
  }
  if (foe.act === "dizzy") amount *= foe.about.dizzy;
  if (foe.act === "recover" && foe.about.soft) amount *= foe.about.soft;
  const guard = guardOf(world, foe);
  if (guard) { amount *= guard.about.cast.guard; push *= 0.3; tell(world, "guard", foe.x, foe.y - foe.radius); }
  if (hero && foe.wantsCrystal) foe.lured = tune.crystal.lure; // "hey, over here!"
  const heavy = foe.about.heavy === undefined ? 1 : foe.about.heavy;
  foe.hp -= amount;
  if (heavy > 0) {
    foe.pushX += Math.cos(way) * push * heavy;
    foe.pushY += Math.sin(way) * push * heavy;
  }
  tell(world, blocked ? "block" : "hit", foe.x, foe.y - foe.radius, Math.max(1, amount), hero ? hero.slot : -1);
  if (foe.hp <= 0) { popFoe(world, foe, hero, blast); return; }
  if (foe.about.boss && !foe.furious && foe.hp < foe.maxHp / 2) { foe.furious = true; foe.callWait = Math.min(foe.callWait, 2); tell(world, "bossHurt", foe.x, foe.y); }
}
function popFoe(world, foe, hero, blast = false) {
  foe.gone = true;
  stopFoe(world, foe);
  tell(world, foe.about.boss ? "bossPop" : "pop", foe.x, foe.y, foe.radius, monsterOrder.indexOf(foe.kind));
  if (foe.about.splits) {
    const [kind, count] = foe.about.splits;
    for (let i = 0; i < count; i++) {
      const way = world.dice() * 6.28 + i * 3.14, small = addFoe(world, kind, foe.x + Math.cos(way) * 14, foe.y + Math.sin(way) * 14);
      small.spawning = 0.25;
      small.helper = foe.helper; // pieces of a helper pay nothing too
      small.pushX = Math.cos(way) * 260;
      small.pushY = Math.sin(way) * 260;
    }
  }
  if (hero) gearDo(world, hero, "popped", foe, blast);
  boonPopped(world, hero, foe, blast);
  onFoeGone(world, foe);
}

// Nobody stands inside anybody else.
function spreadFoes(world) {
  const { foes } = world;
  for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) {
    const a = foes[i], b = foes[j], far = farApart(a, b), want = a.radius + b.radius + 2;
    if (far >= want || far < 0.01) continue;
    const push = (want - far) * 0.25, x = ((b.x - a.x) / far) * push, y = ((b.y - a.y) / far) * push;
    if (!a.about.boss) { a.x -= x; a.y -= y; }
    if (!b.about.boss) { b.x += x; b.y += y; }
  }
}
