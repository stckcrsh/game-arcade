// ===== MONSTERS: how each brain thinks, and getting hit =====
function addFoe(world, kind, x, y) {
  const about = monsters[kind], size = limit(world.size, 1, mostPlayers) - 1;
  const party = about.boss ? tune.party.bossHealth[size] : tune.party.health[size];
  const hp = Math.round(about.health * party * (kind === "dummy" ? 1 : world.difficulty.health));
  const foe = {
    id: world.nextId++, kind, about, x, y, face: Math.PI, pushX: 0, pushY: 0, radius: about.radius,
    hp, maxHp: hp, act: "", actTime: 0, actLength: 1, wait: 0.5 + world.dice() * 0.8, zone: null,
    stun: 0, freeze: 0, slow: 0, calm: 0, spawning: about.boss ? 1.5 : 0.7, target: -1, thinkWait: 0,
    moveX: 0, moveY: 0, side: world.dice() < 0.5 ? 1 : -1, callWait: about.callEvery || 0, lastMove: "", moveCount: 0, gone: false,
  };
  world.foes.push(foe);
  tell(world, about.boss ? "bossHere" : "poof", x, y, foe.radius);
  return foe;
}

function stepFoe(world, foe) {
  if (foe.gone) return;
  for (const wait of ["stun", "freeze", "slow", "wait", "calm"]) foe[wait] = Math.max(0, foe[wait] - tickSeconds);
  if (foe.spawning > 0) { foe.spawning -= tickSeconds; return; }
  let moveX = 0, moveY = 0;
  if (foe.stun <= 0 && foe.freeze <= 0 && world.phase === "fight") {
    const hero = pickTarget(world, foe);
    if (foe.act) stepFoeAct(world, foe, hero);
    else if (hero) [moveX, moveY] = brains[foe.about.brain](world, foe, hero) || [0, 0];
  }
  // Turn smoothly instead of twitching.
  foe.moveX += (moveX - foe.moveX) * 0.25;
  foe.moveY += (moveY - foe.moveY) * 0.25;
  if (foe.freeze > 0 || foe.stun > 0) foe.moveX = foe.moveY = 0;
  walkStep(world.room, foe, foe.moveX, foe.moveY, foe.about.speed * (foe.slow > 0 ? 0.5 : 1), foe.radius);
}

function pickTarget(world, foe) {
  const up = heroesUp(world);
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
const going = (way, speed = 1) => [Math.cos(way) * speed, Math.sin(way) * speed];

const brains = {
  still: () => [0, 0],

  // Walk up and swing. Only a couple may swing at the same hero at once, and the others circle.
  melee(world, foe, hero) {
    const { attack } = foe.about, way = wayTo(world, foe, hero), far = farApart(foe, hero) - hero.radius;
    foe.face = way;
    const busy = world.foes.filter((f) => f !== foe && f.act === "windup" && f.target === hero.slot && !f.about.boss).length;
    const clear = !lineBlocked(world.room, foe.x, foe.y, hero.x, hero.y);
    if (far <= attack.startAt && clear) {
      if (foe.wait <= 0 && busy < tune.party.attackersEach) { startFoeAttack(world, foe, attack, way); return [0, 0]; }
      return going(way + foe.side * 1.7, 0.35);
    }
    if (busy >= tune.party.attackersEach && far < attack.startAt + 70 && clear) return going(way + foe.side * 1.5, 0.5);
    return going(way);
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

  // The champion of an Elite room. Its moves come in a fixed order.
  champion(world, foe, hero) {
    const { about } = foe, way = wayTo(world, foe, hero), far = farApart(foe, hero) - foe.radius, clear = !lineBlocked(world.room, foe.x, foe.y, hero.x, hero.y);
    const name = about.moves[foe.moveCount % about.moves.length], move = about[name];
    foe.face = way;
    if (foe.wait > 0) return far > 40 ? going(way) : going(way + foe.side * 1.6, 0.4);
    if (!clear || far > (name === "sweep" ? 80 : 420)) return going(way);
    foe.moveCount++;
    if (name === "bombs") { // one at the hero, and two where they might run to
      for (const turn of [0, 1, -1]) paintAttack(world, foe, move, hero.x + Math.cos(way + turn * 1.57) * 125 * Math.abs(turn), hero.y + Math.sin(way + turn * 1.57) * 125 * Math.abs(turn), 0, true);
      startAct(foe, "recover", move.recover);
      foe.wait = move.recover + move.wait;
      tell(world, "throw", foe.x, foe.y);
      return [0, 0];
    }
    startFoeAttack(world, foe, move, way);
    if (move.leap) Object.assign(foe.zone, { x: hero.x, y: hero.y });
    return [0, 0];
  },

  // Three big moves, never the same one twice in a row, then a long rest.
  boss(world, foe, hero) {
    const { about } = foe, way = wayTo(world, foe, hero), far = farApart(foe, hero) - foe.radius;
    foe.face = way;
    foe.callWait -= tickSeconds;
    if (foe.callWait <= 0) {
      foe.callWait = about.callEvery;
      const count = Math.round(about.callCount * tune.party.monsters[world.size - 1]);
      for (let i = 0; i < count && world.foes.length < 10; i++) spawnSomewhere(world, about.calls);
      tell(world, "roar", foe.x, foe.y);
    }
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

function startAct(foe, act, seconds) { Object.assign(foe, { act, actTime: 0, actLength: seconds }); }
function startFoeAttack(world, foe, attack, way) {
  foe.face = way;
  foe.attack = attack;
  startAct(foe, "windup", attack.windup);
  foe.zone = paintAttack(world, foe, attack, foe.x, foe.y, way, false);
}
// Paint a warning on the floor. When its time is up, it hurts anybody still standing there.
function paintAttack(world, foe, attack, x, y, angle, thrown) {
  const zone = {
    id: world.nextId++, kind: thrown ? "bomb" : "swipe", shape: attack.shape, x, y, r: attack.radius || attack.reach + foe.radius, angle, half: attack.angle || 0,
    time: 0, total: attack.windup, damage: attack.damage * world.difficulty.damage * tune.party.hurt[world.size - 1], foe, thrown, fromX: foe.x, fromY: foe.y,
  };
  world.zones.push(zone);
  return zone;
}

function stepFoeAct(world, foe, hero) {
  foe.actTime += tickSeconds;
  if (foe.zone && foe.attack.leap && foe.actTime > foe.actLength * 0.65) { // flying to where it will land
    const part = tickSeconds / Math.max(tickSeconds, foe.actLength - foe.actTime + tickSeconds);
    foe.x += (foe.zone.x - foe.x) * part;
    foe.y += (foe.zone.y - foe.y) * part;
  }
  if (foe.actTime < foe.actLength) return;
  if (foe.act === "windup") { // the painted zone does the hurting, in stepZones
    foe.zone = null;
    if (foe.attack.hop) tell(world, "plop", foe.x, foe.y);
    foe.wait = foe.attack.recover + (foe.attack.wait || 0.6) * (0.8 + world.dice() * 0.5);
    startAct(foe, foe.about.boss ? "dizzy" : "recover", foe.attack.recover);
    return;
  }
  if (foe.act === "cast") {
    const { cast } = foe.about;
    for (const other of world.foes) if (other !== foe && !other.about.boss && farApart(foe, other) < cast.healReach && other.hp < other.maxHp) {
      other.hp = Math.min(other.maxHp, other.hp + cast.heal * world.difficulty.health);
      tell(world, "foeHeal", other.x, other.y);
    }
    const helpers = world.foes.filter((f) => f.kind === cast.summon).length;
    for (let i = 0; i < cast.count && helpers + i < 4 + world.size; i++) {
      const spot = { x: foe.x + Math.cos(foe.face + (i ? 1 : -1)) * 60, y: foe.y + Math.sin(foe.face + (i ? 1 : -1)) * 60 };
      keepInRoom(world.room, spot, 16);
      addFoe(world, cast.summon, spot.x, spot.y);
    }
    foe.wait = cast.wait;
    startAct(foe, "recover", cast.recover);
    return;
  }
  foe.act = "";
}
function stopFoe(world, foe) { // something interrupted it, so its warning disappears too
  if (foe.zone) { world.zones = world.zones.filter((z) => z !== foe.zone); foe.zone = null; }
  if (foe.act === "windup" || foe.act === "cast") { foe.wait = Math.max(foe.wait, 0.8); if (foe.act === "cast") foe.wait = 3; foe.act = ""; }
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
