// ===== SHADOW POWERS =====
// Each power uses up shadow energy. The energy bar fills up again by itself.
// You can have 3 powers at a time, on keys 1, 2 and 3. Buy more in the POWERS shop (shop.js).
// The numbers for these first six powers are in the settings at the top of game.js.

// The list of powers. Each one has:
//   name: a short code name    icon: its picture    title: its real name
//   cost: shadow energy it uses     price: coins to buy it in the shop
//   starter: true if you can pick it as your first free power
//   about: what it does         start: the function that runs when you use it
// More powers are added to this list in morepowers.js.
const powerList = [
  { name: "ball", icon: "🔮", title: "Shadow Ball", cost: ballCost, price: 80, starter: true,
    about: "Throw a dark glowing orb.", start: startShadowBall },
  { name: "dash", icon: "💨", title: "Shadow Dash", cost: dashCost, price: 80, starter: true,
    about: "Zoom forward and slam into them.", start: startDash },
  { name: "clone", icon: "👥", title: "Shadow Clone", cost: cloneCost, price: 150, starter: true,
    about: "A ghost copy of you fights too.", start: startClone },
  { name: "invisible", icon: "👻", title: "Invisibility", cost: invisibleCost, price: 120,
    about: "The enemy can't find you. Punching shows you.", start: startInvisible },
  { name: "beam", icon: "⚡", title: "Shadow Beam", cost: beamCost, price: 200,
    about: "A huge laser. You stand still while it fires.", start: startBeam },
  { name: "sneak", icon: "🌑", title: "Sneak Attack", cost: sneakCost, price: 180,
    about: "Become a puddle, pop up behind them, hit hard.", start: startSneak },
];

function powerByName(name) {
  return powerList.find((power) => power.name === name);
}

const heldLastFrame = {}; // so holding a key only uses the power once
let powersUsedCount = 0;  // the practice coach checks this

// You can't start a power while you're in the middle of a dash, beam, sneak or spin.
function busyWithPower() {
  return player.dashTimer > 0 || player.beamTimer > 0 || player.sneakTimer > 0 || player.spinTimer > 0;
}

function canUsePower(power) {
  if (!power || player.energy < power.cost || busyWithPower()) return false;
  if (power.name === "clone" && clone) return false;
  if (power.name === "invisible" && player.invisibleTimer > 0) return false;
  return true;
}

// While sneaking or beaming you stand still. While dashing you can't punch.
function powersChangeWants(wants) {
  if (player.sneakTimer > 0 || player.beamTimer > 0) {
    wants.moveX = 0;
    wants.moveZ = 0;
    wants.jump = false;
  }
  if (busyWithPower()) wants.punch = false;
  morePowersChangeWants(wants); // speed boost, tornado spin (morepowers.js)
}

// A shadow puddle can't be seen or hit.
function playerIsHidden() {
  return player.sneakTimer > 0;
}

function updatePowers(seconds) {
  player.energy = Math.min(100, player.energy + energyFillSpeed * seconds);

  // Start a power when its key (1, 2 or 3) or its button is first pressed.
  equippedPowers().forEach((power, slot) => {
    const held = keysDown[String(slot + 1)] || pressing("slot" + slot);
    if (held && !heldLastFrame[slot] && canUsePower(power)) {
      player.energy -= power.cost;
      powersUsedCount++;
      showMessage(power.title.toUpperCase() + "!", 0.7);
      power.start();
    }
    heldLastFrame[slot] = held;
  });

  updateInvisible(seconds);
  updateShadowBalls(seconds);
  updateDash(seconds);
  updateBeam(seconds);
  updateSneak(seconds);
  if (clone) updateClone(seconds);
  updateMorePowers(seconds); // morepowers.js
}


// ----- The enemy can't fight what it can't see -----
// When you're invisible or a puddle, it goes after your clone, or wanders around.
function enemyTarget() {
  const canSeeYou = player.invisibleTimer <= 0 && !playerIsHidden();
  if (canSeeYou) return player;
  if (clone) return clone;
  if (!enemy.wanderSpot || Math.hypot(enemy.x - enemy.wanderSpot.x, enemy.z - enemy.wanderSpot.z) < 1) {
    // Pick a new random spot on the ground to walk to (maps.js).
    enemy.wanderSpot = randomGroundSpot();
  }
  return enemy.wanderSpot;
}

function enemyWants(seconds) {
  const target = enemyTarget();
  const wants = computerWants(enemy, target, seconds, computerSpeed);
  if (target === enemy.wanderSpot) wants.punch = false; // nothing to punch
  enemyEffects(wants); // frozen or slowed by a power (morepowers.js)
  return wants;
}

// ----- 1. Shadow Clone: a see-through copy of you that fights the enemy -----
function startClone() {
  // Pop the clone out at your side.
  const side = player.angle + Math.PI / 2;
  clone = makeFighter(player.x + Math.sin(side) * 1.2, player.z + Math.cos(side) * 1.2);
  clone.y = player.y;
  clone.health = cloneHealth;
  clone.timeLeft = cloneTime;
}

function updateClone(seconds) {
  // The clone uses the same brain as the computer, but chases the enemy.
  moveFighter(clone, enemy, computerWants(clone, enemy, seconds, playerSpeed), seconds);
  keepApart(clone, enemy);
  checkPunch(clone, enemy);
  checkPunch(enemy, clone); // the enemy can hit your clone too

  clone.timeLeft -= seconds;
  if (clone.timeLeft <= 0 || clone.health <= 0 || clone.y < -10) clone = null; // poof!
}

// ----- 2. Invisibility: the enemy loses track of you -----
function startInvisible() {
  player.invisibleTimer = invisibleTime;
}

function updateInvisible(seconds) {
  player.invisibleTimer -= seconds;
  if (player.punchTimer > 0) player.invisibleTimer = 0; // punching gives you away!
}

// ----- 3. Shadow Ball: a dark glowing orb that flies at the enemy -----
function startShadowBall() {
  shadowBalls.push({
    x: player.x, y: player.y + 1.5, z: player.z,
    angle: player.angle, life: 1.5, // seconds before it fades away
  });
  player.punchTimer = 0.15; // throw it with your punching arm
  player.hitSomeone = true;  // ...but this throw is not also a punch
}

function updateShadowBalls(seconds) {
  for (const ball of shadowBalls) {
    ball.x += Math.sin(ball.angle) * ballSpeed * seconds;
    ball.z += Math.cos(ball.angle) * ballSpeed * seconds;
    ball.life -= seconds;
    if (pillarAt(ball.x, ball.z)) ball.life = 0; // pillars block Shadow Balls
    const close = Math.hypot(enemy.x - ball.x, enemy.z - ball.z) < 1;
    if (close && Math.abs(enemy.y + 1.2 - ball.y) < 1.3) {
      hurt(enemy, ballDamage, ball.angle, 1.2);
      ball.life = 0;
    }
  }
  shadowBalls = shadowBalls.filter((ball) => ball.life > 0);
}

// ----- 4. Shadow Dash: zoom forward as a shadow and slam into them -----
function startDash() {
  player.dashTimer = dashTime;
  player.dashAngle = player.angle;
  player.dashHit = false;
}

function updateDash(seconds) {
  if (player.dashTimer <= 0) return;
  player.dashTimer -= seconds;
  player.x += Math.sin(player.dashAngle) * dashSpeed * seconds;
  player.z += Math.cos(player.dashAngle) * dashSpeed * seconds;
  const gap = Math.hypot(enemy.x - player.x, enemy.z - player.z);
  if (!player.dashHit && gap < 1.3 && Math.abs(enemy.y - player.y) < 1.5) {
    hurt(enemy, dashDamage, player.dashAngle, 1.5);
    player.dashHit = true;
    player.dashTimer = 0; // stop when you hit, so you don't zoom off the edge
  }
}

// ----- 5. Shadow Beam: a long dark laser, aimed where you face when it starts -----
function startBeam() {
  player.beamTimer = beamTime;
  player.beamAngle = player.angle;
}

function updateBeam(seconds) {
  if (player.beamTimer <= 0) return;
  player.beamTimer -= seconds;
  // How far along the beam the enemy is, and how far off to the side.
  const dx = enemy.x - player.x;
  const dz = enemy.z - player.z;
  const along = dx * Math.sin(player.beamAngle) + dz * Math.cos(player.beamAngle);
  const side = dx * Math.cos(player.beamAngle) - dz * Math.sin(player.beamAngle);
  if (along > 0 && along < beamLength && Math.abs(side) < 0.8 && Math.abs(enemy.y - player.y) < 1.5) {
    enemy.health = Math.max(0, enemy.health - beamDamage * seconds);
    enemy.hurtTimer = 0.1;
    // The beam slowly shoves them backward.
    enemy.pushX += Math.sin(player.beamAngle) * 30 * seconds;
    enemy.pushZ += Math.cos(player.beamAngle) * 30 * seconds;
  }
}

// ----- 6. Sneak Attack: melt into a shadow, pop up behind them, and strike! -----
function spotBehindEnemy() {
  // enemy.angle is the way the enemy faces, so "behind" is the other way.
  let x = enemy.x - Math.sin(enemy.angle) * 1.3;
  let z = enemy.z - Math.cos(enemy.angle) * 1.3;
  // Don't pop up off the edge or inside a pillar. Use the enemy's own spot instead.
  if (!groundAt(x, z) || pillarAt(x, z)) return { x: enemy.x, z: enemy.z };
  return { x: x, z: z };
}

function startSneak() {
  player.sneakTimer = sneakTime;
  player.sneakFromX = player.x;
  player.sneakFromZ = player.z;
  player.invisibleTimer = 0;
}

function updateSneak(seconds) {
  if (player.sneakTimer <= 0) return;
  player.sneakTimer -= seconds;
  if (player.sneakTimer > 0) return;

  // Pop up behind the enemy and hit them hard!
  const spot = spotBehindEnemy();
  player.x = spot.x;
  player.z = spot.z;
  player.angle = Math.atan2(enemy.x - player.x, enemy.z - player.z);
  player.punchTimer = 0.2;
  player.hitSomeone = true; // the sneak hit counts as this punch
  hurt(enemy, sneakDamage, player.angle, 1.8);
  showMessage("SNEAK ATTACK!", 0.8);
}

// ===== DRAWING THE POWERS =====
function drawPlayer() {
  if (player.sneakTimer > 0) return; // you're a puddle right now (see drawPowers3D)

  if (player.invisibleTimer > 0) {
    // Almost invisible. You can see yourself a tiny bit, but the enemy can't.
    drawNinja(player, Object.assign({}, playerLook, { suit: "#9b4dff", band: "#d9b3ff", belt: "#d9b3ff", aura: "None", alpha: 0.15 }));
  } else if (player.dashTimer > 0) {
    // A trail of shadows behind you as you zoom.
    for (let i = 1; i <= 3; i++) {
      const ghost = Object.assign({}, player, {
        x: player.x - Math.sin(player.dashAngle) * i * 0.7,
        z: player.z - Math.cos(player.dashAngle) * i * 0.7,
      });
      drawNinja(ghost, Object.assign({}, playerLook, { suit: "#000000", band: "#6a2bbf", belt: "#6a2bbf", aura: "None", alpha: 0.5 - i * 0.12 }));
    }
    drawNinja(playerForDrawing(), boostedLook(playerLook)); // giant mode, tornado spin (morepowers.js)
  } else {
    drawNinja(playerForDrawing(), boostedLook(playerLook)); // giant mode, tornado spin (morepowers.js)
  }
}

function drawPowers3D() {
  // Shadow Balls: a glowing purple middle inside a dark see-through cloud.
  for (const ball of shadowBalls) {
    shape3D("ball", ball.x, ball.y, ball.z, 0.25, 0.25, 0.25, "#d9b3ff", 1);
    shape3D("ball", ball.x, ball.y, ball.z, 0.5, 0.5, 0.5, "#2a0a4a", 0, 0.6);
  }

  // Shadow Beam: a long glowing box pointing the way you aimed.
  if (player.beamTimer > 0) {
    const wobble = 0.35 + Math.sin(clock * 40) * 0.08;
    save3D();
    move3D(player.x, player.y + 1.6, player.z);
    turnY(player.beamAngle);
    shape3D("box", 0, 0, 0.6 + beamLength / 2, 0.15, 0.15, beamLength, "#ffffff", 1);
    shape3D("box", 0, 0, 0.6 + beamLength / 2, wobble * 2, wobble * 2, beamLength, "#7a2bff", 1, 0.6);
    restore3D();
  }

  // Sneak Attack: a dark puddle sliding across the floor to behind the enemy.
  if (player.sneakTimer > 0) {
    const spot = spotBehindEnemy();
    const done = 1 - player.sneakTimer / sneakTime; // 0 at the start, 1 at the end
    const x = player.sneakFromX + (spot.x - player.sneakFromX) * done;
    const z = player.sneakFromZ + (spot.z - player.sneakFromZ) * done;
    shape3D("disc", x, 0.05, z, 0.9, 1, 0.9, "#000000", 0, 0.8);
    shape3D("ball", x - 0.15, 0.1, z, 0.06, 0.04, 0.06, "#d9b3ff", 1); // eyes in the puddle
    shape3D("ball", x + 0.15, 0.1, z, 0.06, 0.04, 0.06, "#d9b3ff", 1);
  }

  drawMorePowers3D(); // the 20 newer powers (morepowers.js)
}

// On a computer: show your 3 powers and their keys, dim if you don't have enough energy.
function drawPowerKeys() {
  if (usingTouch) return; // phones get buttons instead
  pen.font = "18px system-ui";
  pen.textAlign = "left";
  equippedPowers().forEach((power, slot) => {
    pen.globalAlpha = canUsePower(power) ? 1 : 0.35;
    pen.fillStyle = "white";
    pen.fillText((slot + 1) + power.icon, 30 + slot * 60, 115);
  });
  pen.globalAlpha = 1;
}
