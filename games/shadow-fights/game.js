// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = true;      // 🎄 Santa hats, a giant tree and snow! Set to false after Christmas
const playerSpeed = 7;       // how far you walk in one second
const jumpPower = 9;         // how high you jump
const gravity = 25;          // how fast things fall back down
const startHealth = 100;     // health at the start of each round
const punchDamage = 10;      // how much health one punch takes away
const punchReach = 1.8;      // how far a punch reaches
const punchCooldown = 0.35;  // seconds before you can punch again
const knockback = 8;         // how hard a punch pushes
const computerSpeed = 5;     // how fast the computer ninja walks
const computerThinkTime = 0.4; // seconds the computer waits before punching
const roundsToWin = 2;       // win this many rounds to win the match
const lavaDamage = 25;       // damage each second you stand in lava
const roundCoins = 20;       // coins for winning a round
const matchWinCoins = 40;    // extra coins for winning a match
const matchLoseCoins = 10;   // coins for trying, even if you lose
const iceSlide = 0.3;        // on ice, how much push is left after a second (bigger = more slide)
const cameraZoomOut = 0.7;   // how much the camera backs away when the ninjas are far apart
// The maps, and how big they are, are in maps.js.

// Shadow powers
const energyFillSpeed = 12;  // shadow energy you get each second (100 = full bar)
const cloneCost = 50;        // energy a Shadow Clone uses up
const cloneTime = 6;         // seconds your clone lasts
const cloneHealth = 30;      // health your clone has (30 = three punches)
const invisibleCost = 40;    // energy Invisibility uses up
const invisibleTime = 4;     // seconds you stay invisible (punching makes you visible again)
const ballCost = 30;         // energy a Shadow Ball uses up
const ballSpeed = 14;        // how fast a Shadow Ball flies
const ballDamage = 15;
const dashCost = 25;         // energy a Shadow Dash uses up
const dashSpeed = 25;        // how fast you zoom
const dashTime = 0.25;       // seconds the dash lasts
const dashDamage = 12;
const beamCost = 60;         // energy a Shadow Beam uses up
const beamTime = 0.8;        // seconds the beam shoots for
const beamLength = 12;       // how far the beam reaches
const beamDamage = 40;       // damage each second the beam is touching them
const sneakCost = 50;        // energy a Sneak Attack uses up
const sneakTime = 0.6;       // seconds you spend as a shadow puddle before you pop up
const sneakDamage = 20;

// How the ninjas look. Your ninja (playerLook) comes from the ninja maker in maker.js.
// The enemy gets a random look every match.
let enemyLook = { name1: "Red", name2: "Shadow", suit: "#141414", band: "#c81e1e", belt: "#c81e1e",
  eyes: "#ff4040", mask: "Oni", hat: "Horns", back: "Katana", aura: "None", size: "Medium" };
// Your clone looks like you, but purple and see-through. alpha 0.5 means half see-through.
const cloneLook = { suit: "#5a2a9e", band: "#c08cff", belt: "#c08cff", eyes: "#ffffff", alpha: 0.45 };

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw health bars and words with this
setUp3D();

let screen = "title"; // "title", "maker", "shop", "starter", "fight", "roundOver" or "matchOver"
let player, enemy;
let clone = null; // your Shadow Clone, when you have one
let shadowBalls = []; // Shadow Balls flying through the air
let playerWins = 0;
let enemyWins = 0;
let message = "";
let messageTimer = 0;
let clock = 0; // counts seconds, for things that bob up and down

function makeFighter(x, z) {
  return {
    x: x, z: z, // where you stand on the floor
    y: 0,       // how high up you are (0 = standing on the platform)
    vy: 0,      // speed up and down
    pushX: 0, pushZ: 0, // speed from being punched
    angle: 0,   // which way you face
    health: startHealth,
    onGround: true,
    punchTimer: 0,  // above 0 while the fist is out
    cooldown: 0,    // above 0 while waiting to punch again
    hitSomeone: false, // so one punch only hits once
    hurtTimer: 0,   // above 0 while blinking after a hit
    walkTime: 0,    // counts up while walking, to swing arms and legs
    thinkTimer: computerThinkTime,
    energy: 0,      // shadow energy for powers
    // Power timers: each one is above 0 while that power is going.
    invisibleTimer: 0, dashTimer: 0, beamTimer: 0, sneakTimer: 0,
    // Timers for the newer powers (morepowers.js): each one is above 0 while it lasts.
    slowTimer: 0, stunTimer: 0, burnTimer: 0, shieldTimer: 0, speedTimer: 0,
    giantTimer: 0, rageTimer: 0, spinTimer: 0, slamming: false,
  };
}

function startRound() {
  const starts = currentMap().starts; // each map has its own starting spots (maps.js)
  player = makeFighter(starts[0][0], starts[0][1]);
  enemy = makeFighter(starts[1][0], starts[1][1]);
  clone = null;
  shadowBalls = [];
  projectiles = []; // thrown things from morepowers.js
  zones = [];       // black holes, traps, meteors and more
  screen = "fight";
  showMessage("FIGHT!", 1);
}

function startMatch() {
  enemyLook = randomNinja(); // a new enemy every match (maker.js)
  playerWins = 0;
  enemyWins = 0;
  startRound();
}

function showMessage(text, seconds) {
  message = text;
  messageTimer = seconds;
}

// ===== CONTROLS =====
const keysDown = {};

window.addEventListener("keydown", (event) => {
  keysDown[event.key.toLowerCase()] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if (screen === "title" && event.key === "Enter") startMatch();
  else if (screen === "matchOver" && event.key === "Enter") screen = "title";
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key.toLowerCase()] = false;
});

// On phones: drag on the left side to move, and tap buttons on the right.
const buttons = [
  { name: "jump",  label: "JUMP",  x: 630, y: 430, size: 42 },
  { name: "punch", label: "PUNCH", x: 735, y: 385, size: 48 },
];
const fingers = {};   // which button each finger is on
let stick = null;     // the moving finger: where it started and where it is now
let usingTouch = false;

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}

function buttonAt(spot) {
  for (const button of buttons) {
    if (Math.hypot(spot.x - button.x, spot.y - button.y) < button.size + 15) return button.name;
  }
  return null;
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") usingTouch = true;
  const spot = findSpot(event);
  if (screen === "title") { titleTap(spot); return; } // these two are in maker.js
  if (screen === "maker") { makerTap(spot); return; }
  if (screen === "shop") { shopTap(spot); return; }       // these two are in shop.js
  if (screen === "starter") { starterTap(spot); return; }
  if (screen === "matchOver") { screen = "title"; return; }
  if (spot.x < canvas.width / 2) {
    stick = { id: event.pointerId, startX: spot.x, startY: spot.y, x: spot.x, y: spot.y };
  } else {
    fingers[event.pointerId] = buttonAt(spot);
  }
});
canvas.addEventListener("pointermove", (event) => {
  const spot = findSpot(event);
  if (stick && event.pointerId === stick.id) {
    stick.x = spot.x;
    stick.y = spot.y;
  } else if (event.pointerId in fingers) {
    fingers[event.pointerId] = buttonAt(spot);
  }
});
function liftFinger(event) {
  delete fingers[event.pointerId];
  if (stick && event.pointerId === stick.id) stick = null;
}
window.addEventListener("pointerup", liftFinger);
window.addEventListener("pointercancel", liftFinger);

// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  for (const id in fingers) delete fingers[id];
  stick = null;
});

function pressing(buttonName) {
  return Object.values(fingers).includes(buttonName);
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

// Turn keys and finger drags into what the player wants to do.
function playerWants() {
  let moveX = 0, moveZ = 0;
  if (keysDown.arrowleft || keysDown.a) moveX -= 1;
  if (keysDown.arrowright || keysDown.d) moveX += 1;
  if (keysDown.arrowup || keysDown.w) moveZ -= 1; // up means "away from the camera"
  if (keysDown.arrowdown || keysDown.s) moveZ += 1;
  pen.globalAlpha = 1;
  if (stick) {
    moveX = keepBetween((stick.x - stick.startX) / 50, -1, 1);
    moveZ = keepBetween((stick.y - stick.startY) / 50, -1, 1);
  }
  return {
    moveX: moveX, moveZ: moveZ, speed: playerSpeed,
    jump: keysDown[" "] || pressing("jump"),
    punch: keysDown.f || keysDown.x || pressing("punch"),
  };
}

// The computer's brain: walk to the target, don't walk off the edge, punch when close.
// "me" is the ninja doing the thinking. The enemy uses it, and so does your clone.
function computerWants(me, target, seconds, speed) {
  let moveX = target.x - me.x;
  let moveZ = target.z - me.z;
  const gap = Math.hypot(moveX, moveZ);
  if (gap < punchReach - 0.4) { moveX = 0; moveZ = 0; } // close enough, stop
  let jump = target.y > 1 && Math.random() < 0.02;

  if (me.onGround) me.leap = null; // landed, so the jump is over

  // Look ahead before walking. Is there ground a step in front of me?
  const length = Math.hypot(moveX, moveZ);
  if (length > 0.1) {
    const aheadX = me.x + moveX / length * 1.2;
    const aheadZ = me.z + moveZ / length * 1.2;
    const farX = me.x + moveX / length * 3;
    const farZ = me.z + moveZ / length * 3;
    if (!groundAt(aheadX, aheadZ)) {
      if (groundAt(farX, farZ)) {
        jump = true; // a gap with ground on the other side: jump over it!
        me.leap = { x: moveX / length, z: moveZ / length }; // remember which way, to keep going in the air
      } else {
        const middle = nearestGroundMiddle(me.x, me.z); // the edge: go back to the middle
        moveX = middle.x - me.x;
        moveZ = middle.z - me.z;
      }
    }
  }
  // Flying through the air with no ground below? Keep going if I jumped a gap on purpose.
  // Otherwise (like after a big punch), steer back toward the ground.
  if (me.leap && !me.onGround) {
    moveX = me.leap.x;
    moveZ = me.leap.z;
  } else if (!me.onGround && !groundAt(me.x, me.z)) {
    const middle = nearestGroundMiddle(me.x, me.z);
    moveX = middle.x - me.x;
    moveZ = middle.z - me.z;
  }

  // Wait a little before punching, so the target has a chance.
  let punch = false;
  if (gap < punchReach) {
    me.thinkTimer -= seconds;
    if (me.thinkTimer <= 0) {
      punch = true;
      me.thinkTimer = computerThinkTime * (0.5 + Math.random());
    }
  }

  return { moveX: moveX, moveZ: moveZ, speed: speed, jump: jump, punch: punch };
}

function moveFighter(fighter, other, wants, seconds) {
  // Walking. Make diagonal moves the same speed as straight ones.
  const length = Math.hypot(wants.moveX, wants.moveZ);
  if (length > 0.1) {
    const step = wants.speed * Math.min(length, 1) / length;
    fighter.x += wants.moveX * step * seconds;
    fighter.z += wants.moveZ * step * seconds;
    fighter.walkTime += seconds;
  } else {
    fighter.walkTime = 0;
  }

  // Always face the other ninja, so punches go the right way.
  fighter.angle = Math.atan2(other.x - fighter.x, other.z - fighter.z);

  if (wants.jump && fighter.onGround) {
    fighter.vy = jumpPower;
    fighter.onGround = false;
  }

  if (wants.punch && fighter.cooldown <= 0) {
    fighter.punchTimer = 0.15;
    fighter.cooldown = punchCooldown;
    fighter.hitSomeone = false;
  }

  // Punch pushes slowly fade away. Gravity pulls down.
  fighter.x += fighter.pushX * seconds;
  fighter.z += fighter.pushZ * seconds;
  // On ice, pushes fade away much more slowly, so you slide!
  const fade = currentMap().slippery ? iceSlide : 0.02;
  fighter.pushX *= Math.pow(fade, seconds);
  fighter.pushZ *= Math.pow(fade, seconds);
  fighter.vy -= gravity * seconds;
  fighter.y += fighter.vy * seconds;
  keepOutOfPillars(fighter);

  // Land on the ground, but only if you're over it and not already falling past it.
  const overGround = groundAt(fighter.x, fighter.z);
  if (overGround && fighter.vy <= 0 && fighter.y <= 0 && fighter.y > -0.8) {
    fighter.y = 0;
    fighter.vy = 0;
    fighter.onGround = true;
  } else {
    fighter.onGround = false;
  }

  fighter.punchTimer -= seconds;
  fighter.cooldown -= seconds;
  fighter.hurtTimer -= seconds;
}

// If the fist is out and the other ninja is close, they get hit.
function checkPunch(attacker, target) {
  if (attacker.punchTimer <= 0 || attacker.hitSomeone) return;
  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const gap = Math.hypot(dx, dz);
  if (gap < punchReach && Math.abs(target.y - attacker.y) < 1.5) {
    attacker.hitSomeone = true;
    // Rage and Giant Mode make punches stronger (morepowers.js).
    hurt(target, punchDamage * punchBoost(attacker), attacker.angle, punchBoost(attacker));
  }
}

// Punches and powers all use this to hurt someone and knock them back.
// angle is the way they get pushed. pushScale 2 means twice as hard.
function hurt(target, damage, angle, pushScale) {
  if (target.shieldTimer > 0) return; // the Shadow Shield blocks everything!
  target.health = Math.max(0, target.health - damage);
  target.hurtTimer = 0.3;
  // Hurt ninjas fly farther, so ring outs get easier.
  const power = (knockback + (startHealth - target.health) * 0.12) * pushScale;
  target.pushX = Math.sin(angle) * power;
  target.pushZ = Math.cos(angle) * power;
  target.vy = 5;
  target.onGround = false;
}

// Ninjas are solid: if they get too close, slide them apart.
function keepApart(a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const gap = Math.hypot(dx, dz);
  const tooClose = 0.9 - gap;
  if (tooClose > 0 && gap > 0.01 && Math.abs(a.y - b.y) < 1.5) {
    a.x -= dx / gap * tooClose / 2;
    a.z -= dz / gap * tooClose / 2;
    b.x += dx / gap * tooClose / 2;
    b.z += dz / gap * tooClose / 2;
  }
}

function endRound(playerWon, how) {
  // Coins for winning a round. They're pretend coins, saved in this browser (shop.js).
  let coins = 0;
  if (playerWon) {
    playerWins++;
    coins += roundCoins;
  } else {
    enemyWins++;
  }

  if (playerWins >= roundsToWin || enemyWins >= roundsToWin) {
    const wonMatch = playerWins > enemyWins;
    coins += wonMatch ? matchWinCoins : matchLoseCoins;
    giveCoins(coins);
    screen = "matchOver";
    showMessage((wonMatch ? "YOU WIN! 🏆" : "YOU LOSE!") + "  +" + coins + "🪙", 999);
  } else {
    giveCoins(coins);
    screen = "roundOver";
    showMessage(how + (coins ? "  +" + coins + "🪙" : ""), 2);
  }
}

function update(seconds) {
  clock += seconds;
  messageTimer -= seconds;

  if (screen === "roundOver" && messageTimer <= 0) startRound();
  if (screen !== "fight") return;

  const wants = playerWants();
  powersChangeWants(wants); // some powers stop you walking or punching (powers.js)
  moveFighter(player, enemy, wants, seconds);
  moveFighter(enemy, enemyTarget(), enemyWants(seconds), seconds);
  if (!playerIsHidden()) {
    keepApart(player, enemy);
    checkPunch(enemy, player);
  }
  checkPunch(player, enemy);
  updatePowers(seconds); // shadow powers live in powers.js
  lavaBurn(player, seconds); // lava is in maps.js
  lavaBurn(enemy, seconds);
  if (clone) lavaBurn(clone, seconds);

  // Win a round by knock out, or by knocking them off the platform.
  if (enemy.health <= 0) endRound(true, "KNOCK OUT!");
  else if (player.health <= 0) endRound(false, "KNOCKED OUT!");
  else if (enemy.y < -15) endRound(true, "RING OUT!");
  else if (player.y < -15) endRound(false, "YOU FELL OFF!");
}

// ===== DRAW 3D: the world and the ninjas =====
// A dark spot under a ninja that is over the ground, so you can tell where they'll land.
function drawFootShadow(fighter) {
  if (!groundAt(fighter.x, fighter.z) || fighter.y < -0.5) return;
  shape3D("disc", fighter.x, 0.09, fighter.z, 0.6, 1, 0.6, "#000000", 0, 0.5);
}

function draw3D() {
  if (screen === "maker") {
    drawMaker3D(); // a close-up of your ninja, in maker.js
    finishFrame();
    return;
  }
  // The camera follows the middle of the two ninjas, from in front and above.
  // When they're far apart, it backs away so you can still see both.
  const fighting = player && (screen === "fight" || screen === "roundOver" || screen === "matchOver");
  const midX = fighting ? (player.x + enemy.x) / 2 : 0;
  const midZ = fighting ? (player.z + enemy.z) / 2 : 0;
  const apart = fighting ? Math.hypot(player.x - enemy.x, player.z - enemy.z) : 0;
  const back = Math.max(0, apart - 6) * cameraZoomOut;
  startFrame([midX, 6.5 + back * 0.5, midZ + 15 + back], [midX, 1.2, midZ], currentMap().sky);
  cameraFocus = { x: midX, z: midZ };
  drawMap(); // in maps.js
  if (fighting) {
    drawPlayer(); // in powers.js, because powers change how you look
    drawNinja(enemy, enemyLook);
    if (clone) drawNinja(clone, Object.assign({}, playerLook, cloneLook)); // your look, with clone colors on top
    drawPowers3D(); // Shadow Balls, the Shadow Beam and more
    if (!playerIsHidden() && player.invisibleTimer <= 0) drawFootShadow(player);
    drawFootShadow(enemy);
  }
  finishFrame();
}

// ===== DRAW 2D: health bars, words and buttons on top =====
function drawHealthBar(fighter, look, x, wins, color, alignRight) {
  const width = 300;
  pen.fillStyle = "#300";
  pen.fillRect(x, 20, width, 22);
  pen.fillStyle = fighter.health > 30 ? color : "orange";
  const filled = width * fighter.health / startHealth;
  pen.fillRect(alignRight ? x + width - filled : x, 20, filled, 22);
  pen.strokeStyle = "white";
  pen.lineWidth = 2;
  pen.strokeRect(x, 20, width, 22);
  // The ninja's name, inside the bar.
  pen.font = "bold 15px system-ui";
  pen.textAlign = alignRight ? "right" : "left";
  pen.lineWidth = 3;
  pen.strokeStyle = "black";
  pen.strokeText(ninjaName(look), alignRight ? x + width - 8 : x + 8, 37);
  pen.fillStyle = "white";
  pen.fillText(ninjaName(look), alignRight ? x + width - 8 : x + 8, 37);
  // A star for each round won.
  pen.font = "22px system-ui";
  pen.textAlign = alignRight ? "right" : "left";
  pen.fillText("⭐".repeat(wins), alignRight ? x + width : x, 88);
}

// Your shadow energy, under your health bar. It glows when you can use a power.
function drawEnergyBar() {
  const width = 200;
  pen.fillStyle = "#1a0f2e";
  pen.fillRect(30, 48, width, 10);
  pen.fillStyle = "#b36bff";
  pen.fillRect(30, 48, width * player.energy / 100, 10);
  pen.strokeStyle = "white";
  pen.lineWidth = 1;
  pen.strokeRect(30, 48, width, 10);
  pen.font = "14px system-ui";
  pen.textAlign = "left";
  pen.fillStyle = "white";
  pen.fillText("SHADOW", 240, 58);
}

function drawBigWords(text, y, size) {
  pen.textAlign = "center";
  pen.font = "bold " + size + "px system-ui";
  pen.lineWidth = 6;
  pen.strokeStyle = "black";
  pen.strokeText(text, 400, y);
  pen.fillStyle = "white";
  pen.fillText(text, 400, y);
}

function drawTouchControls() {
  if (!usingTouch) return;
  pen.textAlign = "center";
  for (const button of buttons) {
    // Power buttons go dim when you do not have enough shadow energy.
    pen.globalAlpha = button.power && !canUsePower(button.power) ? 0.35 : 1;
    pen.fillStyle = pressing(button.name) ? "rgba(180,110,255,0.7)" : "rgba(255,255,255,0.25)";
    pen.beginPath();
    pen.arc(button.x, button.y, button.size, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "white";
    pen.font = "bold 18px system-ui";
    pen.fillText(button.label, button.x, button.y + 6);
  }
  pen.globalAlpha = 1;
  if (stick) {
    pen.strokeStyle = "rgba(255,255,255,0.5)";
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(stick.startX, stick.startY, 50, 0, Math.PI * 2);
    pen.stroke();
  }
}

function drawFlat() {
  pen.clearRect(0, 0, canvas.width, canvas.height);

  if (screen === "title") {
    drawBigWords("SHADOW FIGHTS", 150, 64);
    drawTitleButtons(); // in maker.js
    return;
  }
  if (screen === "maker") {
    drawMakerFlat(); // in maker.js
    return;
  }
  if (screen === "shop") {
    drawShopFlat(); // in shop.js
    return;
  }
  if (screen === "starter") {
    drawStarterFlat(); // in shop.js
    return;
  }

  drawHealthBar(player, playerLook, 30, playerWins, "#b36bff", false);
  drawHealthBar(enemy, enemyLook, 470, enemyWins, "#ff4040", true);
  drawEnergyBar();
  drawPowerKeys(); // in powers.js
  drawTouchControls();

  if (messageTimer > 0) {
    drawBigWords(message, 240, 60);
    if (screen === "matchOver") drawBigWords("Press Enter or tap to go on (spend your coins in POWERS!)", 300, 22);
  }
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw3D();
  drawFlat();
  requestAnimationFrame(gameLoop);
}
// Wait until every file (powers.js, maker.js...) has loaded before starting,
// or the loop might try to use a function that is not there yet.
window.addEventListener("load", () => requestAnimationFrame(gameLoop));
