// ============================================================
//  DRAGON SIMULATOR EX - THE RULES OF THE GAME
//  The numbers to play with are in config.js!
// ============================================================

const world = { number: 0, look: null, patches: [], mountains: [], scenery: [] };
let mode = "title";      // "title", "playing", "paused", "falling" or "over"
let dragon = null;
let enemies = [];
let shots = [];
let puffs = [];          // fire, smoke and sparkles
let waitingEnemies = []; // enemies that have not arrived yet in this wave
let wave = 0;
let score = 0;
let spawnTimer = 0;
let waveBreak = 0;       // countdown to the next wave
let fallTimer = 0;
let time = 0;

// ===== SMALL HELPERS =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}
function randomBetween(a, b) { return a + Math.random() * (b - a); }
function flatDistance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
function degrees(amount) { return amount * Math.PI / 180; }
function angleTo(from, to) { return Math.atan2(to.x - from.x, to.z - from.z); }
// The shortest way to turn from one angle to another.
function angleGap(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
function stayInWorld(thing) {
  thing.x = keepBetween(thing.x, -WORLD.size, WORLD.size);
  thing.z = keepBetween(thing.z, -WORLD.size, WORLD.size);
}

// ===== BUILD THE WORLD =====
// number 0 is the first world in WORLDS. After the last one, it starts again.
function buildWorld(number) {
  world.number = number;
  const worlds = allWorlds();
  world.look = worlds[number % worlds.length];
  const spot = () => randomBetween(-WORLD.size, WORLD.size);
  world.patches = Array.from({ length: 25 }, () => ({ x: spot(), z: spot(), size: randomBetween(3, 8) }));

  world.mountains = [];
  const edge = WORLD.size + 14;
  for (let i = -edge; i <= edge; i += 13) {
    for (const [x, z] of [[i, -edge], [i, edge], [-edge, i], [edge, i]]) {
      world.mountains.push({ x: x + randomBetween(-2, 2), z: z + randomBetween(-2, 2), size: randomBetween(7, 10) });
    }
  }

  world.scenery = [];
  const wallColors = world.look.walls;
  for (let tries = 0; tries < 3000 && world.scenery.length < WORLD.trees + WORLD.houses; tries++) {
    const thing = {
      kind: world.scenery.length < WORLD.houses ? "house" : "tree",
      x: spot(), z: spot(), turn: randomBetween(0, 6), size: randomBetween(0.85, 1.3),
      color: wallColors[tries % wallColors.length], smashed: false,
    };
    const onRoad = Math.abs(thing.x) < 5 || Math.abs(thing.z) < 5;
    const tooClose = world.scenery.some((other) => flatDistance(other, thing) < 4.5);
    if (!onRoad && !tooClose) world.scenery.push(thing);
  }
}

// ===== STARTING =====
function newDragon() {
  return {
    x: 0, y: DRAGON.flyHeight, z: 0,
    facing: degrees(WORLD.cameraTurn), lean: 0, moving: 0,
    flying: true, canStomp: false,
    health: maxHealth(), hurtFlash: 0, safeTime: 0,
    breath: 1, // goes from 0 (empty) to 1 (full)
    tired: false, breathing: false, target: null, hole: null, flameCount: 0,
    tailTimer: 0, tailSpin: 0, fallen: 0,
  };
}

function startGame() {
  buildWorld(0);
  dragon = newDragon();
  enemies = [];
  shots = [];
  puffs = [];
  coins = [];
  clouds = [];
  score = 0;
  mode = "playing";
  showScreen(null);
  startWave(1);
}

function startWave(number) {
  wave = number;
  waitingEnemies = [];
  const police = WAVES.firstWavePolice + WAVES.extraPoliceEachWave * (wave - 1);
  const helicopters = enemyCount(WAVES.helicoptersStartOnWave, WAVES.extraHelicoptersEachWave);
  const dragons = enemyCount(WAVES.dragonsStartOnWave, WAVES.extraDragonsEachWave);
  for (let i = 0; i < police; i++) waitingEnemies.push("police");
  for (let i = 0; i < helicopters; i++) waitingEnemies.push("helicopter");
  for (let i = 0; i < dragons; i++) waitingEnemies.push("dragon");
  waitingEnemies.sort(() => Math.random() - 0.5); // mix them up
  spawnTimer = 1;
  waveBreak = 0;

  // Every few waves, fly to a new world.
  const worldNumber = Math.floor((wave - 1) / WORLD.wavesPerWorld);
  if (worldNumber !== world.number) buildWorld(worldNumber);
  const newWorld = wave === 1 || (wave - 1) % WORLD.wavesPerWorld === 0;
  const look = world.look;
  showBanner("WAVE " + wave + (newWorld ? "\n" + look.emoji + " " + look.name : ""));
}

// How many of an enemy come this wave. None before startWave, then more and more.
function enemyCount(startWave, extraEachWave) {
  if (wave < startWave) return 0;
  return Math.ceil((wave - startWave + 1) * extraEachWave);
}

// ===== ENEMIES =====
function addEnemy(kind) {
  const stats = ENEMIES[kind];
  const health = stats.health * (1 + WAVES.healthGrowsEachWave * (wave - 1));
  const enemy = {
    kind, x: 0, y: stats.flies ? DRAGON.flyHeight : 0, z: 0, facing: 0,
    health, fullHealth: health, hurtFlash: 0,
    shootTimer: stats.secondsBetweenShots * randomBetween(0.6, 1.2),
    slowTime: 0, slowTo: 1, burnTime: 0, burnDamage: 0,
    wobble: randomBetween(0, 6), circleWay: Math.random() < 0.5 ? -1 : 1,
    breathTime: 0, flameCount: 0,
    look: stats.looks ? stats.looks[Math.floor(Math.random() * stats.looks.length)] : null,
  };
  // Arrive far from the dragon, but inside the world.
  for (let i = 0; i < 50; i++) {
    const angle = randomBetween(0, Math.PI * 2);
    enemy.x = dragon.x + Math.sin(angle) * 29;
    enemy.z = dragon.z + Math.cos(angle) * 29;
    if (Math.abs(enemy.x) < WORLD.size && Math.abs(enemy.z) < WORLD.size) break;
  }
  stayInWorld(enemy);
  enemies.push(enemy);
}

function updateEnemy(enemy, seconds) {
  const stats = ENEMIES[enemy.kind];
  enemy.hurtFlash -= seconds;
  if (enemy.burnTime > 0) {
    enemy.burnTime -= seconds;
    hurtEnemy(enemy, enemy.burnDamage * seconds, false);
    if (enemy.health <= 0) return;
  }
  if (enemy.slowTime > 0) {
    enemy.slowTime -= seconds;
    seconds *= enemy.slowTo; // for a frozen enemy, time goes slower
  }
  // While breathing, enemies turn slowly, so you can fly out of the way.
  const turnSpeed = enemy.breathTime > 0 ? 1.2 : 5;
  enemy.facing += angleGap(enemy.facing, angleTo(enemy, dragon)) * Math.min(1, seconds * turnSpeed);
  if (enemy.breathTime > 0) {
    enemyBreath(enemy, stats, seconds);
    return;
  }
  moveEnemy(enemy, stats, seconds);

  if (flatDistance(enemy, dragon) < stats.range) {
    enemy.shootTimer -= seconds;
    if (enemy.shootTimer <= 0) {
      enemy.shootTimer = stats.secondsBetweenShots * randomBetween(0.85, 1.15);
      if (stats.breathes) enemy.breathTime = stats.breathSeconds;
      else shoot(enemy, stats);
    }
  } else {
    enemy.shootTimer = Math.max(enemy.shootTimer, 0.5);
  }
}

function moveEnemy(enemy, stats, seconds) {
  // Get close enough to shoot. Then helicopters fly in circles around you.
  let direction = angleTo(enemy, dragon);
  let speed = stats.speed;
  if (flatDistance(enemy, dragon) < stats.range * 0.75) {
    direction += enemy.circleWay * Math.PI / 2;
    speed = stats.flies ? stats.speed * 0.6 : 0;
  }
  enemy.x += Math.sin(direction) * speed * seconds;
  enemy.z += Math.cos(direction) * speed * seconds;

  for (const other of enemies) {
    if (other !== enemy && ENEMIES[other.kind].flies === stats.flies) pushApart(enemy, other, stats.flies ? 4 : 1.8);
  }
  if (!stats.flies) {
    for (const thing of world.scenery) {
      if (!thing.smashed) pushApart(enemy, thing, thing.kind === "house" ? 2.6 : 1.2);
    }
  }
  stayInWorld(enemy);
}

// Move "thing" away if it is overlapping "other".
function pushApart(thing, other, room) {
  const distance = flatDistance(thing, other);
  if (distance >= room) return;
  const angle = distance > 0.01 ? angleTo(other, thing) : Math.random() * 6;
  const newDistance = distance + (room - distance) * 0.3;
  thing.x = other.x + Math.sin(angle) * newDistance;
  thing.z = other.z + Math.cos(angle) * newDistance;
}

// Enemies hurt more on later waves.
function waveDamage(stats) {
  return stats.damage * (1 + WAVES.damageGrowsEachWave * (wave - 1));
}

function shoot(enemy, stats) {
  const from = { x: enemy.x, y: enemy.y + 1.4, z: enemy.z };
  const dx = dragon.x - from.x, dy = dragon.y + 1.4 - from.y, dz = dragon.z - from.z;
  const push = stats.shotSpeed / (Math.hypot(dx, dy, dz) || 1);
  shots.push({
    ...from, speedX: dx * push, speedY: dy * push, speedZ: dz * push, life: 3,
    damage: waveDamage(stats),
  });
}

// Enemy dragons breathe at you for a moment, like you do.
function enemyBreath(enemy, stats, seconds) {
  enemy.breathTime -= seconds;
  const gap = Math.abs(angleGap(enemy.facing, angleTo(enemy, dragon)));
  if (flatDistance(enemy, dragon) < stats.breathRange && gap < degrees(stats.breathWidth)) {
    hurtDragon(waveDamage(stats) * seconds, true);
  }
  const breath = BREATHS[enemy.look.breath] || BREATHS.fire;
  sprayBreath(enemy, stats.size, stats.breathRange, stats.breathWidth, breath.colors, dragon.y + 1.4, seconds);
}

function updateShots(seconds) {
  for (const shot of shots) {
    shot.x += shot.speedX * seconds;
    shot.y += shot.speedY * seconds;
    shot.z += shot.speedZ * seconds;
    shot.life -= seconds;
    if (shot.y < 0) shot.life = 0;
    const distance = Math.hypot(shot.x - dragon.x, shot.y - dragon.y - 1.4, shot.z - dragon.z);
    if (shot.life > 0 && distance < 1.6) {
      shot.life = 0;
      hurtDragon(shot.damage);
    }
  }
  shots = shots.filter((shot) => shot.life > 0);
}

function hurtEnemy(enemy, damage, flash = true) {
  if (enemy.health <= 0) return;
  enemy.health -= damage * rebirthPower() * upgradeBonus("damage"); // rebirths and upgrades make you stronger
  if (flash) enemy.hurtFlash = 0.08;
  if (enemy.health <= 0) {
    score += ENEMIES[enemy.kind].points;
    dropCoins(enemy, rebirthCoins(ENEMIES[enemy.kind].coins));
    poof(enemy.x, enemy.y + 1, enemy.z, 14, ["#ffffff", "#ffd84a", "#c9c9c9"], 6);
  }
}

// ===== DRAGON =====
// steady is for breath that hurts a little bit every moment.
function hurtDragon(damage, steady = false) {
  if (mode !== "playing" || (dragon.safeTime > 0 && !steady)) return;
  dragon.health -= damage;
  dragon.hurtFlash = 0.12;
  if (!steady) dragon.safeTime = 0.25; // a tiny rest so lots of shots can't all hit at once
  if (dragon.health <= 0) {
    dragon.health = 0;
    dragon.breathing = false;
    mode = "falling";
    fallTimer = 1.8;
  }
}

function updateDragon(seconds) {
  const push = readMoveControls();
  dragon.moving = Math.hypot(push.x, push.y);

  // Turn "up the screen" into a direction in the slanted 3D world.
  const turn = degrees(WORLD.cameraTurn);
  const goX = push.x * Math.cos(turn) + push.y * Math.sin(turn);
  const goZ = -push.x * Math.sin(turn) + push.y * Math.cos(turn);
  const speed = (dragon.flying ? DRAGON.flySpeed : DRAGON.walkSpeed) * upgradeBonus("speed");
  dragon.x += goX * speed * seconds;
  dragon.z += goZ * speed * seconds;
  stayInWorld(dragon);

  updateBreath(seconds);
  let wantFacing = dragon.facing;
  if (dragon.moving > 0.1) wantFacing = Math.atan2(goX, goZ);
  if (dragon.breathing && dragon.target) wantFacing = angleTo(dragon, dragon.target);
  const gap = angleGap(dragon.facing, wantFacing);
  dragon.facing += gap * Math.min(1, seconds * 9);
  dragon.lean += (keepBetween(gap, -1, 1) - dragon.lean) * Math.min(1, seconds * 6);

  updateHeight(seconds);

  // The tail whip is a quick full spin.
  dragon.tailTimer = Math.max(0, dragon.tailTimer - seconds);
  const spinLeft = keepBetween((dragon.tailTimer - TAIL_WHIP.secondsBetween) / 0.35 + 1, 0, 1);
  dragon.tailSpin = spinLeft * Math.PI * 2;

  dragon.hurtFlash -= seconds;
  dragon.safeTime -= seconds;
}

function updateHeight(seconds) {
  const wantHeight = dragon.flying ? DRAGON.flyHeight : 0;
  dragon.y += keepBetween(wantHeight - dragon.y, -16 * seconds, 11 * seconds);
  // You must fly up high again before you can do another stomp.
  if (dragon.y > DRAGON.flyHeight * 0.8) dragon.canStomp = true;
  if (dragon.y <= 0.01 && dragon.canStomp) landingStomp();
  if (dragon.y < 1) smashScenery(2.6);
}

function tailWhip() {
  if (mode !== "playing" || dragon.tailTimer > 0) return;
  dragon.tailTimer = TAIL_WHIP.secondsBetween;
  for (const enemy of enemies) {
    const sameHeight = ENEMIES[enemy.kind].flies === dragon.flying;
    if (sameHeight && flatDistance(dragon, enemy) < TAIL_WHIP.range) {
      const angle = angleTo(dragon, enemy);
      enemy.x += Math.sin(angle) * TAIL_WHIP.push;
      enemy.z += Math.cos(angle) * TAIL_WHIP.push;
      hurtEnemy(enemy, TAIL_WHIP.damage);
    }
  }
  // It also bats away shots!
  shots = shots.filter((shot) => flatDistance(dragon, shot) > TAIL_WHIP.range);
  if (dragon.y < 1) smashScenery(TAIL_WHIP.range);
  addRing(TAIL_WHIP.range, "#fff3c4", dragon.y + 1);
}

function flyOrLand() {
  if (mode === "playing") dragon.flying = !dragon.flying;
}

function landingStomp() {
  dragon.canStomp = false;
  for (const enemy of enemies) {
    if (!ENEMIES[enemy.kind].flies && flatDistance(dragon, enemy) < LANDING_STOMP.range) {
      hurtEnemy(enemy, LANDING_STOMP.damage);
    }
  }
  addRing(LANDING_STOMP.range, "#d8c49a", 0.4);
}

function smashScenery(range) {
  for (const thing of world.scenery) {
    if (flatDistance(dragon, thing) < range) smash(thing);
  }
}
function smash(thing) {
  if (thing.smashed) return;
  thing.smashed = true;
  score += WORLD.smashPoints;
  const colors = thing.kind === "tree" ? ["#3f9a4a", "#7a5230"] : [thing.color, "#b5493a"];
  poof(thing.x, 1.2, thing.z, 8, colors, 5);
}

// ===== PUFFS (fire, smoke and sparkles) =====
function addPuff(puff) {
  puff.fullLife = puff.life;
  puffs.push(puff);
  if (puffs.length > 220) puffs.shift(); // too many would slow down phones
}
function poof(x, y, z, count, colors, speed) {
  for (let i = 0; i < count; i++) {
    const angle = randomBetween(0, Math.PI * 2);
    const fast = randomBetween(speed * 0.3, speed);
    addPuff({
      x, y, z, speedX: Math.sin(angle) * fast, speedY: randomBetween(1, speed), speedZ: Math.cos(angle) * fast,
      life: randomBetween(0.4, 0.8), size: randomBetween(0.3, 0.7), grow: 0.5, color: colors[i % colors.length],
    });
  }
}
function addRing(range, color, height) {
  const life = 0.35;
  for (let i = 0; i < 24; i++) {
    const angle = i / 24 * Math.PI * 2;
    addPuff({
      x: dragon.x, y: height, z: dragon.z, speedY: 0,
      speedX: Math.sin(angle) * range / life, speedZ: Math.cos(angle) * range / life,
      life, size: 0.35, grow: 1, color,
    });
  }
}
function updatePuffs(seconds) {
  for (const puff of puffs) {
    puff.x += puff.speedX * seconds;
    puff.y += puff.speedY * seconds;
    puff.z += puff.speedZ * seconds;
    puff.size += puff.grow * seconds;
    puff.life -= seconds;
  }
  puffs = puffs.filter((puff) => puff.life > 0);
}

// ===== WAVES =====
function updateWave(seconds) {
  if (waveBreak > 0) {
    waveBreak -= seconds;
    if (waveBreak <= 0) startWave(wave + 1);
    return;
  }
  spawnTimer -= seconds;
  if (waitingEnemies.length > 0 && spawnTimer <= 0 && enemies.length < WAVES.mostEnemiesAtOnce) {
    addEnemy(waitingEnemies.pop());
    spawnTimer = WAVES.secondsBetweenEnemies;
  }
  if (waitingEnemies.length === 0 && enemies.length === 0) {
    score += WAVES.bonusPoints * wave;
    earnCoins(rebirthCoins(COINS.waveBonus * wave));
    dragon.health = Math.min(maxHealth(), dragon.health + WAVES.healAfterWave);
    shots = [];
    waveBreak = 3;
    showBanner("WAVE " + wave + " DONE!");
  }
}

// ===== UPDATE EVERYTHING =====
function update(seconds) {
  if (mode === "paused") return; // everything freezes
  time += seconds;
  if (mode === "playing") {
    updateDragon(seconds);
    enemies = enemies.filter((enemy) => enemy.health > 0);
    for (const enemy of enemies) updateEnemy(enemy, seconds);
    updateShots(seconds);
    updateClouds(seconds);
    updateCoins(seconds);
    if (mode === "playing") updateWave(seconds);
  } else if (mode === "falling") {
    dragon.y = Math.max(0, dragon.y - 7 * seconds);
    dragon.fallen = Math.min(1, dragon.fallen + seconds);
    dragon.hurtFlash = 0;
    fallTimer -= seconds;
    if (fallTimer <= 0) gameOver();
  }
  updatePuffs(seconds);
}

// ===== DRAW EVERYTHING =====
function pointCamera() {
  const turn = degrees(WORLD.cameraTurn);
  // Tall phone screens need the camera further back to see the sides.
  const screenShape = view3D.clientWidth / Math.max(1, view3D.clientHeight);
  const distance = WORLD.cameraDistance * keepBetween(1 / screenShape, 1, 1.5);
  const target = [dragon.x, 3, dragon.z];
  const eye = [
    dragon.x + Math.sin(turn) * distance * 0.66,
    3 + distance * 0.75,
    dragon.z + Math.cos(turn) * distance * 0.66,
  ];
  startFrame(eye, target, world.look.sky);
}

function draw() {
  pointCamera();
  drawGround(world);
  for (const thing of world.scenery) {
    if (flatDistance(thing, dragon) < 50) drawScenery(thing);
  }
  for (const enemy of enemies) drawEnemy(enemy, time);
  for (const coin of coins) CHRISTMAS.on ? drawPresent(coin, time) : drawCoin(coin, time);
  if (CHRISTMAS.on) drawSnow(time);
  for (const cloud of clouds) drawCloud(cloud, time);
  drawDragon(dragon, time);
  if (dragon.breathing && currentBreath().hole) drawBlackHole(dragon.hole, time);
  for (const shot of shots) {
    shape3D("ball", shot.x, shot.y, shot.z, 0.4, 0.4, 0.4, "#fff04a", 1);
    shape3D("disc", shot.x, 0.1, shot.z, 0.35, 1, 0.35, "#000000", 1, 0.3);
  }
  for (const puff of puffs) {
    const fade = puff.life / puff.fullLife * 0.85;
    shape3D("ball", puff.x, puff.y, puff.z, puff.size, puff.size, puff.size, puff.color, 1, fade);
  }
  finishFrame();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();
function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow devices.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  updateHud();
  requestAnimationFrame(gameLoop);
}

function openGame() {
  if (typeof DRAGON === "undefined") {
    showProblem("config.js has a typo, so the game can't read it. Look for a missing comma or quote near your last change.");
    return;
  }
  if (!gl) {
    showProblem("This browser can't draw 3D. Try a newer browser.");
    return;
  }
  setUp3D();
  loadTreasure();
  buildWorld(0);
  dragon = newDragon();
  setUpControls();
  showScreen("title");
  find("holiday").hidden = !CHRISTMAS.on;
  requestAnimationFrame(gameLoop);
}
openGame();
