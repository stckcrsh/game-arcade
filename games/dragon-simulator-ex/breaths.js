// ============================================================
//  BREATHS: how each kind of breath works.
//  Prices, damage and colors are in config.js!
// ============================================================

function findBreathTarget(breath) {
  let best = null;
  let bestDistance = breath.range + 2;
  for (const enemy of enemies) {
    const distance = flatDistance(dragon, enemy);
    const gap = Math.abs(angleGap(dragon.facing, angleTo(dragon, enemy)));
    if (distance < bestDistance && gap < degrees(BREATH_RULES.aimHelp)) {
      best = enemy;
      bestDistance = distance;
    }
  }
  return best;
}

function isInBreath(thing, breath, range) {
  const gap = Math.abs(angleGap(dragon.facing, angleTo(dragon, thing)));
  return flatDistance(dragon, thing) < range && gap < degrees(breath.width);
}

function updateBreath(seconds) {
  if (dragon.breath <= 0) dragon.tired = true;
  if (dragon.breath > 0.2) dragon.tired = false; // must catch its breath first
  dragon.breathing = buttons.breath && !dragon.tired;

  if (!dragon.breathing) {
    dragon.breath = Math.min(1, dragon.breath + seconds / BREATH_RULES.secondsToRefill);
    return;
  }
  dragon.breath = Math.max(0, dragon.breath - seconds / BREATH_RULES.secondsOfBreath);
  const breath = currentBreath();
  dragon.target = findBreathTarget(breath);

  if (breath.hole) updateBlackHole(breath, seconds);
  else updateNormalBreath(breath, seconds);
}

function updateNormalBreath(breath, seconds) {
  const hit = enemies.filter((enemy) => isInBreath(enemy, breath, breath.range));
  for (const enemy of hit) {
    const sameHeight = ENEMIES[enemy.kind].flies === dragon.flying;
    const power = sameHeight || breath.allHeights ? 1 : BREATH_RULES.wrongHeightPower;
    addSpecialPower(enemy, breath, seconds);
    const damage = breath.damage * power * seconds;
    hurtEnemy(enemy, damage);
    if (breath.healing) healDragon(damage * breath.healing);
  }
  if (breath.jumps && hit.length > 0) zapNearby(hit, breath, seconds);
  if (breath.blowsShots) shots = shots.filter((shot) => !isInBreath(shot, breath, breath.range));
  if (breath.cloud) dropPoisonCloud(breath, seconds);
  if (!dragon.flying) {
    for (const thing of world.scenery) {
      if (isInBreath(thing, breath, breath.range * 0.7)) smash(thing);
    }
  }
  addFlames(breath, seconds);
}

// Water pushes, ice slows, and lava keeps burning.
function addSpecialPower(enemy, breath, seconds) {
  if (breath.push) {
    const angle = angleTo(dragon, enemy);
    enemy.x += Math.sin(angle) * breath.push * seconds;
    enemy.z += Math.cos(angle) * breath.push * seconds;
    stayInWorld(enemy);
  }
  if (breath.slowSeconds) {
    enemy.slowTime = breath.slowSeconds;
    enemy.slowTo = breath.slowTo;
  }
  if (breath.burnSeconds) {
    enemy.burnTime = breath.burnSeconds;
    enemy.burnDamage = breath.burnDamage;
  }
}

// Electricity jumps from one enemy to the next closest one, like a chain.
function zapNearby(hit, breath, seconds) {
  const zapped = [...hit];
  let from = hit.includes(dragon.target) ? dragon.target : hit[0];
  for (let i = 0; i < breath.jumps; i++) {
    const next = enemies
      .filter((enemy) => !zapped.includes(enemy) && flatDistance(from, enemy) < breath.jumpRange)
      .sort((a, b) => flatDistance(from, a) - flatDistance(from, b))[0];
    if (!next) return;
    hurtEnemy(next, breath.damage * breath.jumpPower * seconds);
    if (Math.random() < seconds * 25) addSparks(from, next, breath.colors);
    zapped.push(next);
    from = next;
  }
}

// Poison breath leaves clouds behind that keep hurting enemies inside them.
let clouds = [];

function dropPoisonCloud(breath, seconds) {
  dragon.cloudTimer = (dragon.cloudTimer || 0) - seconds;
  if (dragon.cloudTimer > 0) return;
  dragon.cloudTimer = 0.3; // a new cloud this often
  const far = breath.range * 0.6;
  const spot = dragon.target || {
    x: dragon.x + Math.sin(dragon.facing) * far,
    z: dragon.z + Math.cos(dragon.facing) * far,
  };
  clouds.push({ x: spot.x, z: spot.z, ...breath.cloud, life: breath.cloud.seconds });
}

function updateClouds(seconds) {
  for (const cloud of clouds) cloud.life -= seconds;
  clouds = clouds.filter((cloud) => cloud.life > 0);
  for (const enemy of enemies) {
    // Being in two clouds at once doesn't hurt twice.
    const cloud = clouds.find((c) => flatDistance(c, enemy) < c.size);
    if (cloud) hurtEnemy(enemy, cloud.damage * seconds, false);
  }
}

// The black hole floats in front of the dragon and pulls in everything near it.
function updateBlackHole(breath, seconds) {
  const hole = breath.hole;
  const spot = {
    x: dragon.x + Math.sin(dragon.facing) * hole.distance,
    y: dragon.y + 1.5,
    z: dragon.z + Math.cos(dragon.facing) * hole.distance,
  };
  dragon.hole = spot;

  for (const enemy of enemies) {
    const distance = flatDistance(enemy, spot);
    if (distance > hole.reach) continue;
    const step = Math.min(distance, hole.pull * seconds);
    const angle = angleTo(enemy, spot);
    enemy.x += Math.sin(angle) * step;
    enemy.z += Math.cos(angle) * step;
    if (distance < hole.reach * 0.6) hurtEnemy(enemy, breath.damage * seconds);
  }
  shots = shots.filter((shot) => flatDistance(shot, spot) > hole.reach * 0.6); // it eats shots too
  for (const thing of world.scenery) {
    if (flatDistance(thing, spot) < hole.reach * 0.4) smash(thing);
  }
  addSwirl(spot, hole.reach * 0.6, breath.colors, seconds);
}

// ===== HOW THE BREATHS LOOK =====
function pickColor(colors) { return colors[Math.floor(Math.random() * colors.length)]; }

function addFlames(breath, seconds) {
  let targetY = dragon.flying ? dragon.y : 1.5;
  if (dragon.target) targetY = dragon.target.y + 1.2;
  sprayBreath(dragon, 1, breath.range, breath.width, breath.colors, targetY, seconds);
}

// Any dragon can use this: you, or an enemy dragon. size is how big it is.
function sprayBreath(who, size, range, width, colors, targetY, seconds) {
  const mouth = {
    x: who.x + Math.sin(who.facing) * 3.6 * size,
    y: who.y + 2.7 * size,
    z: who.z + Math.cos(who.facing) * 3.6 * size,
  };
  const life = 0.5;
  const speed = (range - 3.6 * size) / life;
  who.flameCount += seconds * 70;
  while (who.flameCount >= 1) {
    who.flameCount--;
    const angle = who.facing + randomBetween(-0.5, 0.5) * degrees(width);
    addPuff({
      ...mouth, speedX: Math.sin(angle) * speed, speedZ: Math.cos(angle) * speed,
      speedY: (targetY - mouth.y) / life + randomBetween(-2, 2),
      life, size: 0.35, grow: 2.2, color: pickColor(colors),
    });
  }
}

function addSparks(from, to, colors) {
  for (let i = 0; i <= 8; i++) {
    const part = i / 8; // 0 is at the first enemy, 1 is at the second
    addPuff({
      x: from.x + (to.x - from.x) * part + randomBetween(-0.5, 0.5),
      y: from.y + (to.y - from.y) * part + 1.2 + randomBetween(-0.5, 0.5),
      z: from.z + (to.z - from.z) * part + randomBetween(-0.5, 0.5),
      speedX: 0, speedY: 0, speedZ: 0, life: 0.15, size: 0.25, grow: 0, color: pickColor(colors),
    });
  }
}

function addSwirl(spot, reach, colors, seconds) {
  const life = 0.5;
  dragon.flameCount += seconds * 60;
  while (dragon.flameCount >= 1) {
    dragon.flameCount--;
    const angle = randomBetween(0, Math.PI * 2);
    const inward = -reach / life;
    const around = 7;
    addPuff({
      x: spot.x + Math.sin(angle) * reach, y: spot.y + randomBetween(-1, 1), z: spot.z + Math.cos(angle) * reach,
      speedX: Math.sin(angle) * inward + Math.cos(angle) * around,
      speedZ: Math.cos(angle) * inward - Math.sin(angle) * around,
      speedY: 0, life, size: 0.45, grow: -0.5, color: pickColor(colors),
    });
  }
}

// Healing breaths give you back some health.
function healDragon(amount) {
  dragon.health = Math.min(DRAGON.health, dragon.health + amount);
}
