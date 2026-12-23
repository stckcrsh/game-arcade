// ============================================================
//  MODELS: what everything looks like, built from simple shapes.
//  shape3D(shape, x, y, z, width, height, length, color)
//  x is sideways, y is up, z is forward.
// ============================================================

function drawShadow(x, z, size) {
  shape3D("disc", x, 0.09, z, size, 1, size, "#000000", 1, 0.3);
}

function drawDragon(dragon, time) {
  const inAir = dragon.y / DRAGON.flyHeight; // 0 on the ground, 1 up high
  drawShadow(dragon.x, dragon.z, 1.8);

  save3D();
  move3D(dragon.x, dragon.y + 1.5, dragon.z);
  turnY(dragon.facing + dragon.tailSpin);
  turnZ(-dragon.lean * 0.5 * inAir);
  turnX(dragon.fallen * 0.6);
  const white = dragon.hurtFlash > 0;
  const colors = {
    skin: white ? "#ffffff" : DRAGON.color,
    belly: DRAGON.bellyColor,
    wing: white ? "#ffffff" : DRAGON.wingColor,
  };
  drawDragonBody(colors, inAir, dragon.moving, time);
  restore3D();
}

// Draws a dragon standing at the hand. Enemy dragons use this too.
// inAir is 0 on the ground and 1 up high.
function drawDragonBody(colors, inAir, moving, time) {
  const skin = colors.skin, belly = colors.belly;
  shape3D("ball", 0, 0, 0, 1.05, 0.9, 1.7, skin);
  shape3D("ball", 0, -0.25, 0.1, 0.85, 0.78, 1.5, belly);

  // Neck and head
  shape3D("ball", 0, 0.5, 1.5, 0.55, 0.6, 0.6, skin);
  shape3D("ball", 0, 0.95, 2, 0.48, 0.55, 0.5, skin);
  shape3D("box", 0, 1.4, 2.5, 0.95, 0.75, 1, skin);
  if (CHRISTMAS.on) drawSantaHat(0, 1.8, 2.45, 1);
  shape3D("box", 0, 1.3, 3.2, 0.7, 0.4, 0.8, skin);
  shape3D("box", 0, 1.02, 3.05, 0.6, 0.15, 0.9, belly);
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.42, 1.62, 2.8, 0.2, 0.24, 0.2, "#ffffff", 1);
    shape3D("ball", side * 0.5, 1.64, 2.92, 0.11, 0.14, 0.11, "#111111", 1);
    save3D();
    move3D(side * 0.3, 1.7, 2.2);
    turnX(-0.8);
    shape3D("cone", 0, 0, 0, 0.16, 0.9, 0.16, "#fff3d6");
    restore3D();
  }

  // Back spikes
  for (let i = 0; i < 5; i++) {
    shape3D("cone", 0, 0.65 - Math.abs(i - 2) * 0.1, 1 - i * 0.55, 0.16, 0.6, 0.25, belly);
  }

  // Tail: each piece sticks to the one before it, so it wiggles like a snake
  save3D();
  move3D(0, 0, -1.4);
  for (let i = 0; i < 7; i++) {
    const size = 0.6 - i * 0.07;
    turnY(Math.sin(time * 4 - i * 0.7) * 0.14);
    move3D(0, -0.04, -0.55);
    shape3D("ball", 0, 0, 0, size, size, 0.55, skin);
  }
  turnX(-Math.PI / 2);
  shape3D("cone", 0, 0.2, 0, 0.5, 0.9, 0.2, belly);
  restore3D();

  // Legs swing when walking and tuck in when flying
  for (const [sideX, sideZ, beat] of [[-1, 0.9, 0], [1, 0.9, Math.PI], [-1, -0.9, Math.PI], [1, -0.9, 0]]) {
    save3D();
    move3D(sideX * 0.75, -0.4, sideZ);
    turnX(inAir + (1 - inAir) * Math.sin(time * 11 + beat) * 0.5 * moving);
    shape3D("box", 0, -0.5, 0, 0.42, 1.1, 0.5, skin);
    shape3D("box", 0, -1, 0.15, 0.5, 0.2, 0.75, belly);
    restore3D();
  }

  // Wings flap in the air and fold up on the ground
  const flap = Math.sin(time * 9) * 0.55 * inAir + 0.15 + (1 - inAir) * 0.75;
  for (const side of [-1, 1]) {
    save3D();
    move3D(side * 0.6, 0.5, 0.3);
    stretch3D(side * (0.65 + 0.45 * inAir), 1, 1.2);
    turnZ(flap);
    shape3D("wing", 0, 0, 0, 1, 1, 1, colors.wing);
    restore3D();
  }
}

const enemyModels = {
  police(enemy, color, time) {
    const step = Math.sin(time * 10 + enemy.wobble) * 0.5;
    for (const side of [-1, 1]) {
      save3D();
      move3D(side * 0.22, 0.75, 0);
      turnX(step * side);
      shape3D("box", 0, -0.35, 0, 0.3, 0.8, 0.35, "#1b2440");
      restore3D();
      shape3D("box", side * 0.52, 1.25, 0.3, 0.2, 0.25, 0.85, color);
    }
    shape3D("box", 0, 1.2, 0, 0.85, 0.95, 0.5, color);
    shape3D("box", 0.2, 1.4, 0.27, 0.2, 0.2, 0.05, "#ffd84a", 1);
    shape3D("ball", 0, 2, 0, 0.38, 0.4, 0.38, "#e0a878");
    shape3D("box", 0, 2.3, 0.05, 0.85, 0.22, 0.85, "#1b2440");
    if (CHRISTMAS.on) drawSantaHat(0, 2.45, 0.05, 0.8);
    shape3D("box", 0, 2.2, 0.5, 0.7, 0.08, 0.35, "#1b2440");
    shape3D("box", 0, 1.3, 0.8, 0.2, 0.25, 0.7, "#3a3a3a");
  },

  helicopter(enemy, color, time) {
    move3D(0, 1.2, 0);
    turnX(0.12);
    shape3D("ball", 0, 0, 0, 1, 0.95, 1.5, color);
    shape3D("ball", 0, 0.2, 0.75, 0.75, 0.65, 0.85, "#9fe3ff");
    shape3D("box", 0, 0.2, -2.3, 0.35, 0.4, 2.6, color);
    shape3D("box", 0, 0.8, -3.4, 0.15, 1.1, 0.6, color);
    shape3D("box", 0, 1.1, 0, 0.2, 0.5, 0.2, "#333333");
    for (const side of [-1, 1]) {
      shape3D("box", side * 0.75, -1.1, 0, 0.15, 0.15, 2.4, "#333333");
      shape3D("box", side * 1.05, -0.3, 0.3, 0.35, 0.35, 1, "#333333");
    }
    save3D();
    move3D(0, 1.4, 0);
    turnY(time * 25);
    shape3D("box", 0, 0, 0, 5.4, 0.08, 0.3, "#222222");
    shape3D("box", 0, 0, 0, 0.3, 0.08, 5.4, "#222222");
    restore3D();
  },

  dragon(enemy, color, time) {
    move3D(0, 1.5, 0);
    const colors = { skin: color, belly: enemy.look.belly, wing: enemy.look.wing };
    drawDragonBody(colors, 1, 0, time + enemy.wobble);
  },
};

function drawCloud(cloud, time) {
  const fade = Math.min(1, cloud.life) * 0.35;
  const puff = cloud.size * (0.8 + Math.sin(time * 4 + cloud.x) * 0.05);
  shape3D("ball", cloud.x, 1, cloud.z, puff, puff * 0.45, puff, "#7bd13a", 1, fade);
  shape3D("ball", cloud.x, 1.6, cloud.z, puff * 0.6, puff * 0.4, puff * 0.6, "#a35ad6", 1, fade);
}

function drawCoin(coin, time) {
  save3D();
  move3D(coin.x, coin.y, coin.z);
  turnY(time * 5 + coin.speedX); // each coin spins a bit differently
  const size = coin.worth > 1 ? 0.6 : 0.45;
  shape3D("ball", 0, 0, 0, size, size, 0.12, "#ffd21f", 0.7);
  shape3D("box", 0, 0, 0, size * 0.35, size * 0.9, 0.28, "#d99a00", 0.7);
  restore3D();
}

function drawBlackHole(hole, time) {
  const size = 1.7 + Math.sin(time * 12) * 0.15;
  shape3D("ball", hole.x, hole.y, hole.z, size, size, size, "#08000f", 1);
  save3D();
  move3D(hole.x, hole.y, hole.z);
  turnY(time * 6);
  turnX(0.25);
  shape3D("disc", 0, 0, 0, size * 2, 1, size * 2, "#b46bff", 1, 0.5);
  shape3D("disc", 0, 0.02, 0, size * 1.45, 1, size * 1.45, "#ffd9ff", 1, 0.6);
  restore3D();
}

function enemyColor(enemy, stats) {
  if (enemy.hurtFlash > 0) return "#ffffff";
  if (enemy.burnTime > 0) return "#ff6a1f";
  if (enemy.slowTime > 0) return "#a8ecff";
  return enemy.look ? enemy.look.skin : stats.color;
}

function drawEnemy(enemy, time) {
  const stats = ENEMIES[enemy.kind];
  drawShadow(enemy.x, enemy.z, (stats.flies ? 1.6 : 0.7) * stats.size);
  save3D();
  move3D(enemy.x, enemy.y, enemy.z);
  turnY(enemy.facing);
  stretch3D(stats.size, stats.size, stats.size);
  // A little red light means it is about to shoot!
  const lightHeight = enemy.look ? 5 : 3.2; // dragons are taller
  if (enemy.shootTimer < 0.45) shape3D("ball", 0, lightHeight, 0, 0.3, 0.3, 0.3, "#ff2b2b", 1);
  enemyModels[enemy.kind](enemy, enemyColor(enemy, stats), time);
  restore3D();

  if (enemy.health < enemy.fullHealth) drawHealthBar(enemy, stats);
}

function drawHealthBar(enemy, stats) {
  const left = Math.max(0, enemy.health / enemy.fullHealth);
  save3D();
  move3D(enemy.x, enemy.y + 4.2 * stats.size, enemy.z);
  turnY(WORLD.cameraTurn * Math.PI / 180); // face the camera
  shape3D("box", 0, 0, 0, 2.1, 0.28, 0.05, "#222222", 1);
  shape3D("box", left - 1, 0, 0.06, 2 * left, 0.2, 0.05, "#7dff5a", 1);
  restore3D();
}

function drawScenery(thing) {
  if (thing.smashed) {
    shape3D("disc", thing.x, 0.07, thing.z, 1.5, 1, 1.5, "#5d4a35");
    return;
  }
  save3D();
  move3D(thing.x, 0, thing.z);
  turnY(thing.turn);
  const look = world.look;
  if (thing.kind === "tree") {
    treeModels[look.tree](thing.size, look);
  } else {
    shape3D("box", 0, 1, 0, 3, 2, 2.6, thing.color);
    shape3D("cone", 0, 2, 0, 2.5, 1.6, 2.5, look.roof);
    shape3D("box", 0, 0.6, 1.31, 0.6, 1.2, 0.06, "#5a3a22");
    shape3D("box", 0.95, 1.1, 1.31, 0.55, 0.55, 0.06, "#ffe9a0", 1);
  }
  restore3D();
}

// Each kind of tree, for the different worlds. "size" makes some taller.
const treeModels = {
  pine(size, look) {
    shape3D("box", 0, 0.6, 0, 0.5, 1.2, 0.5, look.trunk);
    shape3D("cone", 0, 1, 0, 1.6, 2.2 * size, 1.6, look.leaves);
    shape3D("cone", 0, 2.1 * size, 0, 1.15, 1.9 * size, 1.15, look.leaves2);
  },
  cactus(size, look) {
    shape3D("box", 0, 1.3 * size, 0, 0.7, 2.6 * size, 0.7, look.leaves);
    for (const [side, height] of [[-1, 1.1], [1, 1.6]]) {
      shape3D("box", side * 0.6, height * size, 0, 0.9, 0.45, 0.45, look.leaves);
      shape3D("box", side * 1, (height + 0.45) * size, 0, 0.45, 1, 0.45, look.leaves);
    }
    shape3D("ball", 0, 2.65 * size, 0, 0.3, 0.2, 0.3, look.leaves2); // a flower on top
  },
  dead(size, look) {
    shape3D("box", 0, 1.2 * size, 0, 0.4, 2.4 * size, 0.4, look.trunk);
    for (const [turn, height] of [[0.8, 1.6], [-0.7, 2.1]]) {
      save3D();
      move3D(0, height * size, 0);
      turnZ(turn);
      shape3D("box", 0, 0.6, 0, 0.25, 1.2, 0.25, look.trunk);
      restore3D();
    }
  },
};

function drawGround(world) {
  const look = world.look;
  const shine = look.glows ? 1 : 0;
  const edge = WORLD.size + 4;
  shape3D("box", 0, -0.55, 0, 400, 1, 400, look.outside);
  shape3D("box", 0, -0.5, 0, edge * 2, 1, edge * 2, look.ground);
  for (const patch of world.patches) {
    shape3D("disc", patch.x, 0.03, patch.z, patch.size, 1, patch.size, look.patches, shine);
  }
  // Roads
  shape3D("box", 0, 0, 0, edge * 2, 0.1, 5, look.road);
  shape3D("box", 0, 0, 0, 5, 0.1, edge * 2, look.road);
  for (let i = -edge + 2; i < edge; i += 6) {
    shape3D("box", i, 0.01, 0, 2.5, 0.12, 0.3, look.roadLines);
    shape3D("box", 0, 0.01, i, 0.3, 0.12, 2.5, look.roadLines);
  }
  for (const hill of world.mountains) {
    shape3D("cone", hill.x, 0, hill.z, hill.size, hill.size * 1.3, hill.size, look.mountains);
    shape3D("cone", hill.x, hill.size * 0.93, hill.z, hill.size * 0.31, hill.size * 0.42, hill.size * 0.31, look.mountainTops, shine);
  }
}
