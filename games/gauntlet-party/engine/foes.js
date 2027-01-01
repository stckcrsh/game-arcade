// ===== MONSTERS: how each brain thinks, and getting hit =====
// What an attack does is in engine/attacks.js. Who may attack, and which hero, is in engine/danger.js.
function addFoe(world, kind, x, y) {
  const about = monsters[kind], size = limit(world.size, 1, mostPlayers) - 1;
  const party = about.boss ? tune.party.bossHealth[size] : tune.party.health[size];
  const hp = Math.round(about.health * party * (kind === "dummy" ? 1 : world.difficulty.health));
  const foe = {
    id: world.nextId++, kind, about, x, y, face: Math.PI, pushX: 0, pushY: 0, radius: about.radius,
    hp, maxHp: hp, act: "", actTime: 0, actLength: 1, wait: about.group === "practice" ? 1 : 0.1 + world.dice() * 0.6, zones: [], helper: false,
    armor: 0, maxArmor: 0, link: 0, linkLeft: 0, bubble: 0, maxBubble: 0, bubbleRest: 0, // engine/defenses.js
    attack: null, blow: null, aimFor: null, focus: 0,
    stun: 0, freeze: 0, slow: 0, calm: 0, spawning: about.boss ? 1.5 : 0.7, target: -1, thinkWait: 0,
    moveX: 0, moveY: 0, side: world.dice() < 0.5 ? 1 : -1, callWait: about.callEvery || 0, wantsCrystal: wantsCrystal(world, about), lured: 0, decoy: null, decoyLeft: 0, chillLeft: 0, chillBy: 0, lastMove: "", moveCount: 0, gone: false,
  };
  if (about.armor) foe.armor = foe.maxArmor = Math.round(hp * defenseOf(foe, "armor").part);
  world.foes.push(foe);
  tell(world, about.boss ? "bossHere" : "poof", x, y, foe.radius);
  return foe;
}

function stepFoe(world, foe) {
  if (foe.gone) return;
  for (const wait of ["stun", "freeze", "slow", "wait", "calm", "lured", "decoyLeft", "chillLeft", "bubbleRest"]) foe[wait] = Math.max(0, foe[wait] - tickSeconds);
  if (foe.spawning > 0) { foe.spawning -= tickSeconds; return; }
  stepBubble(world, foe);
  foe.focus += tickSeconds; // how long it has been after the same hero
  let moveX = 0, moveY = 0;
  if (foe.stun <= 0 && foe.freeze <= 0 && world.phase === "fight") {
    if (foe.act) stepFoeAct(world, foe); // busy with an attack, so no changing its mind
    else {
      const hero = pickTarget(world, foe);
      if (hero) [moveX, moveY] = brains[foe.about.brain](world, foe, hero) || [0, 0];
    }
  }
  // Turn smoothly instead of twitching.
  foe.moveX += (moveX - foe.moveX) * 0.25;
  foe.moveY += (moveY - foe.moveY) * 0.25;
  if (foe.freeze > 0 || foe.stun > 0 || foe.act === "windup" || foe.act === "rush") foe.moveX = foe.moveY = 0;
  if (attacking(foe) && foe.attack.rush) foe.pushX = foe.pushY = 0; // braced, so it can't be pushed off its line
  walkStep(world.room, foe, foe.moveX, foe.moveY, foe.about.speed * (1 - slowOf(foe)) * (hasBoon(world, "fleetPact") ? 1 + boons.fleetPact.foes : 1), foe.radius);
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
function turnTo(foe, way, fastest = Infinity) {
  const turn = Math.atan2(Math.sin(way - foe.face), Math.cos(way - foe.face)), most = Math.min(foe.about.turn || Infinity, fastest) * tickSeconds;
  foe.face += limit(turn, -most, most);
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
    const may = mayAttack(world, foe, attack, hero), clear = !lineBlocked(world.room, foe.x, foe.y, hero.x, hero.y);
    if (far <= attack.startAt && clear) {
      if (foe.wait <= 0 && may && angleGap(foe.face, way) < 0.3) { foe.moveCount++; startFoeAttack(world, foe, attack, way, hero); return [0, 0]; }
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
    if (foe.wait <= 0 && clear && far <= move.at && mayAttack(world, foe, move, hero)) {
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
    if (far < attack.startAt && foe.wait <= 0 && mayAttack(world, foe, attack, hero)) { throwThings(world, foe, attack, hero, way); return [0, 0]; }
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

  // Blows bubbles around its friends. It throws thorns when it's lonely.
  enchanter(world, foe, hero) {
    const { cast, attack } = foe.about, far = farApart(foe, hero), way = wayTo(world, foe, hero), friends = world.foes.filter((f) => f !== foe && f.about.brain !== "enchanter");
    foe.face = Math.atan2(hero.y - foe.y, hero.x - foe.x);
    if (foe.wait <= 0 && !friends.length && far < 380 && mayAttack(world, foe, attack, hero)) { throwThings(world, foe, attack, hero, way); return [0, 0]; }
    if (foe.wait <= 0 && canBubble(world, foe).length) { startAct(foe, "cast", cast.windup * world.difficulty.warn); tell(world, "chant", foe.x, foe.y); return [0, 0]; }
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
      newBlow(world, foe, about.mud, hero);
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

// ----- Stunned, frozen and slow -----
function stunFoe(world, foe, seconds) {
  if (foe.about.boss || unstoppable(foe)) return;
  foe.stun = Math.max(foe.stun, seconds);
  stopFoe(world, foe);
}
function chillFoe(foe, freeze, slow) {
  foe.slow = Math.max(foe.slow, slow);
  if (!foe.about.boss && !unstoppable(foe)) foe.freeze = Math.max(foe.freeze, freeze);
}

// A weaker slow, for a Blizzard or a trap. "by" 0.25 means a quarter slower. Bosses and champions feel half of it.
function coolFoe(foe, by, seconds) {
  if (foe.about.boss || foe.about.elite) by /= 2;
  foe.chillBy = foe.chillLeft > 0 ? Math.max(foe.chillBy, by) : by;
  foe.chillLeft = Math.max(foe.chillLeft, seconds);
}
// Two slows don't add up. The strongest one counts.
const slowOf = (foe) => Math.max(foe.slow > 0 ? 0.5 : 0, foe.chillLeft > 0 ? Math.min(0.6, foe.chillBy) : 0);

// Every hit on a monster comes through here. First everything that makes the hit bigger, and then what protects
// the monster, always in the same order: shield, bubble, armor (engine/defenses.js).
function hurtFoe(world, foe, amount, { hero, way = 0, push = 0, breaks = false, lucky = false, blast = false, crack = 1, tick = false }) {
  if (foe.gone || foe.spawning > 0) return;
  if (foe.freeze > 0) stopFoe(world, foe);
  amount = Math.max(0, amount) || 0; // a strange number never heals a monster
  if (lucky && hasBoon(world, "lucky") && world.dice() < boons.lucky.chance) { // a hero's own hit, not a spark or a flame
    amount *= 1 + boons.lucky.more;
    tell(world, "lucky", foe.x, foe.y - foe.radius, 0, hero ? hero.slot : -1);
  }
  if (foe.act === "dizzy") amount *= foe.about.dizzy;
  if (foe.act === "recover" && foe.about.soft) amount *= foe.about.soft;
  if (hero && foe.wantsCrystal) foe.lured = tune.crystal.lure; // "hey, over here!"
  const past = pastShield(foe, way, breaks), blocked = past < 1, wrapped = foe.bubble > 0, hard = foe.armor > 0;
  amount *= past;
  if (blocked) push *= defenseOf(foe, "shield").push;
  if (wrapped) { amount = hitBubble(world, foe, amount); push *= tune.defenses.bubble.push; }
  const heavy = foe.about.heavy === undefined ? 1 : foe.about.heavy;
  if (heavy > 0) {
    foe.pushX += Math.cos(way) * push * heavy;
    foe.pushY += Math.sin(way) * push * heavy;
  }
  if (wrapped && amount <= 0) return; // the bubble took all of it
  amount = hitArmor(foe, amount, { crack, tick });
  foe.hp -= amount;
  tell(world, blocked ? "block" : hard ? "armorHit" : "hit", foe.x, foe.y - foe.radius, Math.max(1, amount), hero ? hero.slot : -1);
  const cracked = hard && foe.armor <= 0;
  if (cracked) tell(world, "armorBreak", foe.x, foe.y, foe.radius);
  if (foe.hp <= 0) { popFoe(world, foe, hero, blast); return; }
  if (cracked) breakArmor(world, foe);
  if (foe.about.boss && !foe.furious && foe.hp < foe.maxHp / 2) { foe.furious = true; foe.callWait = Math.min(foe.callWait, 2); tell(world, "bossHurt", foe.x, foe.y); }
}
function popFoe(world, foe, hero, blast = false) {
  foe.gone = true;
  stopFoe(world, foe, true);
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
