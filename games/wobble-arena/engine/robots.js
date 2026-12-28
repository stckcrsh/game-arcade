// ===== ROBOTS: computer players =====
// Robots only move a pretend joystick and press pretend buttons, so they
// follow exactly the same rules as people do.
function createRobots(world) {
  const brains = new Map();
  for (const f of world.fighters) if (f.robot) brains.set(f.id, { wait: roll(world) * robotSkill.thinkSeconds });
  return brains;
}

function runRobots(world, brains) {
  if (world.countdown > 0 || world.result) return;
  for (const [id, brain] of brains) {
    const me = findFighter(world, id);
    if (!me || me.gone) continue;
    brain.wait -= tickSeconds;
    if (brain.wait > 0) continue;
    brain.wait = robotSkill.thinkSeconds * (0.7 + roll(world) * 0.6);
    thinkRobot(world, me);
  }
}

// Tapping is pressing and letting go right away. Holding is pressing and letting go later.
function tapAction(me) { me.input.action++; me.input.letGo = me.input.action; }

function thinkRobot(world, me) {
  const goal = world.mode.robotGoal(world.api, me);
  const enemy = world.fighters.filter((f) => isHostile(me, f))
    .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
  const enemyFar = enemy ? Math.hypot(enemy.x - me.x, enemy.y - me.y) : 9999;

  const errand = goal.calm ? null : gearErrand(world, me);
  let spot = errand || goal;
  if (goal.runAway) spot = safestSpot(world, me);
  const far = Math.hypot(spot.x - me.x, spot.y - me.y);
  me.input.x = me.input.y = 0;
  if (far > (errand ? 8 : goal.close || 8)) {
    const step = nextStep(world.arena, me, spot);
    const dx = step.x - me.x, dy = step.y - me.y, size = Math.hypot(dx, dy) || 1;
    me.input.x = dx / size;
    me.input.y = dy / size;
  }
  if (goal.calm) return;

  if (me.press) { finishHolding(world, me, enemy, enemyFar); return; }
  const action = chooseAction(world, me);
  if (action.type === "mode" && action.label === goal.useLabel) { tapAction(me); return; }
  if (action.type === "equip" && errand && action.target === errand.id) { tapAction(me); return; }
  if (action.label === "THROW") {
    if (aimTarget(world, me, 380, 0.6) && roll(world) < robotSkill.throwChance) tapAction(me);
    else if (enemy && enemyFar < 380) faceEnemy(me, enemy, enemyFar, 1);
    else if (!enemy) tapAction(me);
    return;
  }
  if (action.type === "grab" && enemyFar > 130 && enemyFar < 450 && roll(world) < 0.3) { tapAction(me); return; }
  if (enemy && dodgeSwing(world, me, enemy, enemyFar)) return;
  // Every weapon says how close an enemy should be before its moves make sense.
  const { hit, power, charge } = weapons[me.weapon];
  const nearby = enemyFar < punchReach;
  const inFront = (move) => enemy && enemyFar < move.useWithin * punchReach && canSee(world, me, enemy);
  // Just swung? Make some room instead of standing there.
  if (nearby && !me.holding && !canCommit(me) && roll(world) < robotSkill.stepBackChance) { faceEnemy(me, enemy, enemyFar, -1); return; }
  if (power && me.powerWait <= 0 && !me.holding && inFront(power) && roll(world) < robotSkill.powerChance) {
    faceEnemy(me, enemy, enemyFar, 0.3);
    me.input.power++;
    return;
  }
  if (world.charging && charge && me.chargeWait <= 0 && !me.holding && action.type === "hit" && inFront(charge) && roll(world) < robotSkill.chargeChance) {
    faceEnemy(me, enemy, enemyFar, 0.3);
    me.input.action++; // and don't let go yet
    return;
  }
  if (inFront(hit) && !me.holding && (nearby || me.hitWait <= 0)) {
    // Up close they charge in. From far away they only turn to aim, then get back to their goal.
    faceEnemy(me, enemy, enemyFar, nearby ? 1 : 0.3);
    if (canCommit(me) && me.hitWait <= 0 && roll(world) < robotSkill.hitChance) tapAction(me);
    return;
  }
  // Zoom at somebody who is running off with the treasure.
  const chasing = enemy && enemy.holding && enemyFar > 130 && enemyFar < 260;
  if (chasing && !me.holding && roll(world) < 0.5) { me.input.dash++; return; }
  const chased = goal.runAway && enemyFar < 150;
  if (roll(world) < (chased ? 0.4 : robotSkill.dashChance) && far > 200) me.input.dash++;
}

// how: 1 runs at them, 0.3 mostly just turns, -1 runs away
function faceEnemy(me, enemy, far, how) {
  me.input.x = (enemy.x - me.x) / (far || 1) * how;
  me.input.y = (enemy.y - me.y) / (far || 1) * how;
}
// Keep aiming while the ring fills up. Then let go when it could work, or give up.
function finishHolding(world, me, enemy, enemyFar) {
  const move = chargeOf(me);
  if (enemy) faceEnemy(me, enemy, enemyFar, 0.3);
  const useful = enemy && enemyFar < move.useWithin * punchReach * 1.1;
  if (me.hold >= move.hold && (useful || me.hold > 1.4)) me.input.letGo = me.input.action;
}
// Somebody is winding up right at me: dash to the side.
function dodgeSwing(world, me, enemy, enemyFar) {
  if (!enemy.casting || enemy.windup <= 0 || enemyFar > punchReach * 1.5 || me.dashWait > 0 || isBusy(me)) return false;
  if (Math.abs(angleBetween(enemy.face, Math.atan2(me.y - enemy.y, me.x - enemy.x))) > 0.9 || roll(world) > robotSkill.dodgeChance) return false;
  const side = roll(world) < 0.5 ? 1 : -1;
  me.input.x = -Math.sin(enemy.face) * side;
  me.input.y = Math.cos(enemy.face) * side;
  me.input.dash++;
  return true;
}

// Is there gear close by for an empty slot? Then get that first.
function gearErrand(world, me) {
  if (me.holding) return null;
  return world.items.filter((i) => i.kind === "gear" && me[gearSlot(i.gear)] === emptySlot[gearSlot(i.gear)])
    .map((i) => ({ x: i.x, y: i.y, id: i.id, far: Math.hypot(i.x - me.x, i.y - me.y) }))
    .filter((i) => i.far < robotSkill.gearRange).sort((a, b) => a.far - b.far)[0] || null;
}

// Somewhere far from all enemies, but not a long walk past them.
function safestSpot(world, me) {
  const { width, height, spawns } = world.arena;
  const spots = [...spawns, { x: width / 2, y: height / 2 }, { x: width * 0.28, y: height / 2 }, { x: width * 0.72, y: height / 2 }];
  let best = spots[0], bestScore = -Infinity;
  for (const spot of spots) {
    let danger = 0;
    for (const f of world.fighters) if (isHostile(me, f)) danger += 40000 / (60 + Math.hypot(f.x - spot.x, f.y - spot.y));
    const score = -danger - Math.hypot(me.x - spot.x, me.y - spot.y) * 0.25;
    if (score > bestScore) { best = spot; bestScore = score; }
  }
  return best;
}
