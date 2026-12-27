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

  const action = chooseAction(world, me);
  if (action.type === "mode" && action.label === goal.useLabel) { me.input.action++; return; }
  if (action.type === "equip" && errand && action.target === errand.id) { me.input.action++; return; }
  if (action.label === "THROW") {
    if (aimTarget(world, me, 380, 0.6) && roll(world) < robotSkill.throwChance) me.input.action++;
    else if (enemy && enemyFar < 380) { me.input.x = (enemy.x - me.x) / enemyFar; me.input.y = (enemy.y - me.y) / enemyFar; }
    else if (!enemy) me.input.action++;
    return;
  }
  if (action.type === "grab" && enemyFar > 130 && enemyFar < 450 && roll(world) < 0.3) { me.input.action++; return; }
  // Every weapon says how close an enemy should be before its moves make sense.
  const { hit, power } = weapons[me.weapon];
  // Up close they charge in. From far away they only turn to aim, then get back to their goal.
  const nearby = enemyFar < punchReach;
  const face = () => {
    me.input.x = (enemy.x - me.x) / enemyFar * (nearby ? 1 : 0.3);
    me.input.y = (enemy.y - me.y) / enemyFar * (nearby ? 1 : 0.3);
  };
  const inFront = (move) => enemy && enemyFar < move.useWithin * punchReach && canSee(world, me, enemy);
  if (power && me.powerWait <= 0 && !me.holding && inFront(power) && roll(world) < robotSkill.powerChance) {
    face();
    me.input.power++;
    return;
  }
  if (inFront(hit) && !me.holding && (nearby || me.hitWait <= 0)) {
    face();
    if (roll(world) < robotSkill.hitChance) me.input.action++;
    return;
  }
  // Zoom at somebody who is running off with the treasure.
  const chasing = enemy && enemy.holding && enemyFar > 130 && enemyFar < 260;
  if (chasing && !me.holding && roll(world) < 0.5) { me.input.dash++; return; }
  const chased = goal.runAway && enemyFar < 150;
  if (roll(world) < (chased ? 0.4 : robotSkill.dashChance) && far > 200) me.input.dash++;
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
