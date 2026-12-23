// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300;     // how far you walk in one second
const jumpPower = 650;       // how high you jump
const gravity = 1600;        // how fast things fall back down
const startHealth = 100;     // health at the start of each round
const punchDamage = 10;      // how much health one punch takes away
const punchReach = 75;       // how far a punch reaches
const punchCooldown = 0.35;  // seconds before you can punch again
const knockback = 250;       // how hard a punch pushes
const computerSpeed = 200;   // how fast the computer walks
const computerThinkTime = 0.4; // seconds the computer waits before punching
const roundsToWin = 2;       // win this many rounds to win the match

// The three modes on the menu. Each one has its own fighters and colors.
const modes = [
  { name: "Robots",  player: "🤖", enemy: "👾", sky: "#1b2440", ground: "#7a8899" },
  { name: "Animals", player: "🐻", enemy: "🦈", sky: "#1d3a2a", ground: "#6b4f2a" },
  { name: "Ninjas",  player: "🥷", enemy: "👺", sky: "#2a1838", ground: "#3a3a4a" },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

// The platform you fight on. Fall off the sides and you lose the round!
const platform = { left: 130, right: 670, y: 390 };

let screen = "menu"; // "menu", "fight", "roundOver" or "matchOver"
let mode = modes[0];
let player, enemy;
let playerWins = 0;
let enemyWins = 0;
let message = "";
let messageTimer = 0;

function makeFighter(x, emoji, facing) {
  return {
    x: x, y: platform.y, // x, y is where the feet are
    vx: 0, vy: 0,        // speed sideways and up/down
    pushX: 0,            // extra sideways speed from being punched
    facing: facing,      // 1 = right, -1 = left
    health: startHealth,
    emoji: emoji,
    onGround: true,
    punchTimer: 0,       // above 0 while the fist is out
    cooldown: 0,         // above 0 while waiting to punch again
    hitSomeone: false,   // so one punch only hits once
    hurtTimer: 0,        // above 0 while flashing after a hit
    thinkTimer: computerThinkTime,
  };
}

function startRound() {
  player = makeFighter(platform.left + 120, mode.player, 1);
  enemy = makeFighter(platform.right - 120, mode.enemy, -1);
  screen = "fight";
  showMessage("FIGHT!", 1);
}

function startMatch(modeNumber) {
  mode = modes[modeNumber];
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
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page

  if (screen === "menu" && event.key >= "1" && event.key <= "3") startMatch(Number(event.key) - 1);
  else if (screen === "matchOver" && (event.key === "Enter" || event.key === " ")) screen = "menu";
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
});

// Buttons on the screen for phones. Each finger can press its own button.
const buttons = [
  { name: "left",  label: "◀", x: 60,  y: 455, size: 34 },
  { name: "right", label: "▶", x: 150, y: 455, size: 34 },
  { name: "jump",  label: "⬆", x: 650, y: 455, size: 34 },
  { name: "punch", label: "👊", x: 740, y: 455, size: 34 },
];
const fingers = {}; // which button each finger is on

// The menu boxes, one for each mode.
function menuBox(number) {
  return { x: 70 + number * 230, y: 190, width: 200, height: 200 };
}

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
    if (Math.hypot(spot.x - button.x, spot.y - button.y) < button.size + 10) return button.name;
  }
  return null;
}

canvas.addEventListener("pointerdown", (event) => {
  const spot = findSpot(event);
  if (screen === "menu") {
    for (let i = 0; i < modes.length; i++) {
      const box = menuBox(i);
      if (spot.x > box.x && spot.x < box.x + box.width && spot.y > box.y && spot.y < box.y + box.height) startMatch(i);
    }
  } else if (screen === "matchOver") {
    screen = "menu";
  } else {
    fingers[event.pointerId] = buttonAt(spot);
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (event.pointerId in fingers) fingers[event.pointerId] = buttonAt(findSpot(event));
});
function liftFinger(event) { delete fingers[event.pointerId]; }
window.addEventListener("pointerup", liftFinger);
window.addEventListener("pointercancel", liftFinger);

// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  for (const id in fingers) delete fingers[id];
});

function pressing(buttonName) {
  return Object.values(fingers).includes(buttonName);
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

// Turn keys and buttons into what the player wants to do.
function playerWants() {
  let move = 0;
  if (keysDown.ArrowLeft || keysDown.a || pressing("left")) move -= 1;
  if (keysDown.ArrowRight || keysDown.d || pressing("right")) move += 1;
  return {
    move: move,
    jump: keysDown.ArrowUp || keysDown.w || pressing("jump"),
    punch: keysDown[" "] || keysDown.f || pressing("punch"),
  };
}

// The computer's brain: walk to you, stay on the platform, punch when close.
function computerWants(seconds) {
  const gap = player.x - enemy.x;
  let move = 0;
  if (enemy.x < platform.left + 50) move = 1;        // too close to the left edge
  else if (enemy.x > platform.right - 50) move = -1; // too close to the right edge
  else if (Math.abs(gap) > punchReach - 15) move = Math.sign(gap);

  // Wait a little before punching, so you have a chance.
  let punch = false;
  if (Math.abs(gap) < punchReach) {
    enemy.thinkTimer -= seconds;
    if (enemy.thinkTimer <= 0) {
      punch = true;
      enemy.thinkTimer = computerThinkTime * (0.5 + Math.random());
    }
  }

  const jump = player.y < enemy.y - 60 && Math.random() < 0.02;
  return { move: move, jump: jump, punch: punch, speed: computerSpeed };
}

function moveFighter(fighter, wants, seconds) {
  const speed = wants.speed || playerSpeed;
  fighter.vx = wants.move * speed;
  if (wants.move !== 0 && fighter.punchTimer <= 0) fighter.facing = wants.move;

  if (wants.jump && fighter.onGround) {
    fighter.vy = -jumpPower;
    fighter.onGround = false;
  }

  if (wants.punch && fighter.cooldown <= 0) {
    fighter.punchTimer = 0.15;
    fighter.cooldown = punchCooldown;
    fighter.hitSomeone = false;
  }

  // Gravity pulls down. The punch push slowly fades away.
  fighter.vy += gravity * seconds;
  fighter.pushX *= Math.pow(0.02, seconds);
  fighter.x += (fighter.vx + fighter.pushX) * seconds;
  fighter.y += fighter.vy * seconds;

  // Land on the platform, but only if you're above it.
  const overPlatform = fighter.x > platform.left && fighter.x < platform.right;
  if (overPlatform && fighter.vy >= 0 && fighter.y >= platform.y && fighter.y < platform.y + 30) {
    fighter.y = platform.y;
    fighter.vy = 0;
    fighter.onGround = true;
  } else {
    fighter.onGround = false;
  }

  fighter.punchTimer -= seconds;
  fighter.cooldown -= seconds;
  fighter.hurtTimer -= seconds;
}

// If the fist is out and the other fighter is close, they get hit.
function checkPunch(attacker, target) {
  if (attacker.punchTimer <= 0 || attacker.hitSomeone) return;
  const ahead = (target.x - attacker.x) * attacker.facing; // how far in front
  const upDown = Math.abs(target.y - attacker.y);
  if (ahead > 0 && ahead < punchReach && upDown < 60) {
    attacker.hitSomeone = true;
    target.health = Math.max(0, target.health - punchDamage);
    target.hurtTimer = 0.3;
    // Hurt fighters fly farther, so ring-outs get easier.
    const power = knockback + (startHealth - target.health) * 6;
    target.pushX = attacker.facing * power;
    target.vy = -250;
    target.onGround = false;
  }
}

function endRound(playerWon, how) {
  if (playerWon) playerWins++;
  else enemyWins++;

  if (playerWins >= roundsToWin || enemyWins >= roundsToWin) {
    screen = "matchOver";
    showMessage(playerWins > enemyWins ? "YOU WIN! 🏆" : "YOU LOSE!", 999);
  } else {
    screen = "roundOver";
    showMessage(how, 2);
  }
}

function update(seconds) {
  messageTimer -= seconds;

  if (screen === "roundOver" && messageTimer <= 0) startRound();
  if (screen !== "fight") return;

  moveFighter(player, playerWants(), seconds);
  moveFighter(enemy, computerWants(seconds), seconds);
  checkPunch(player, enemy);
  checkPunch(enemy, player);

  // Win a round by knock out or by knocking them off the platform.
  if (enemy.health <= 0) endRound(true, "KNOCK OUT!");
  else if (player.health <= 0) endRound(false, "KNOCKED OUT!");
  else if (enemy.y > canvas.height + 100) endRound(true, "RING OUT!");
  else if (player.y > canvas.height + 100) endRound(false, "YOU FELL OFF!");
}

// ===== DRAW: show things =====
function drawMenu() {
  pen.fillStyle = "#0b0b14";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.font = "bold 56px system-ui";
  pen.fillText("SHADOW FIGHTS", 400, 100);
  pen.font = "22px system-ui";
  pen.fillText("Pick a mode (tap it, or press 1, 2 or 3)", 400, 150);

  for (let i = 0; i < modes.length; i++) {
    const box = menuBox(i);
    pen.fillStyle = modes[i].sky;
    pen.fillRect(box.x, box.y, box.width, box.height);
    pen.strokeStyle = "white";
    pen.lineWidth = 3;
    pen.strokeRect(box.x, box.y, box.width, box.height);
    pen.font = "60px system-ui";
    pen.fillText(modes[i].player + modes[i].enemy, box.x + 100, box.y + 100);
    pen.fillStyle = "white";
    pen.font = "bold 26px system-ui";
    pen.fillText((i + 1) + ". " + modes[i].name, box.x + 100, box.y + 165);
  }
}

function drawFighter(fighter, isEnemy) {
  // Flash while hurt.
  if (fighter.hurtTimer > 0 && Math.floor(fighter.hurtTimer * 20) % 2 === 0) return;

  pen.save();
  pen.translate(fighter.x, fighter.y);
  // A dark glow around each fighter: purple for you, red for the enemy.
  pen.shadowColor = isEnemy ? "red" : "violet";
  pen.shadowBlur = 20;
  pen.font = "64px system-ui";
  pen.textAlign = "center";
  pen.fillText(fighter.emoji, 0, -8);
  if (fighter.punchTimer > 0) {
    pen.scale(fighter.facing, 1); // point the fist the way you face
    pen.font = "36px system-ui";
    pen.fillText("👊", 50, -30);
  }
  pen.restore();
}

function drawHealthBar(fighter, x, wins, alignRight) {
  const width = 300;
  pen.fillStyle = "#400";
  pen.fillRect(x, 20, width, 22);
  pen.fillStyle = fighter.health > 30 ? "limegreen" : "orange";
  const filled = width * fighter.health / startHealth;
  pen.fillRect(alignRight ? x + width - filled : x, 20, filled, 22);
  pen.strokeStyle = "white";
  pen.strokeRect(x, 20, width, 22);
  // A star for each round won.
  pen.font = "22px system-ui";
  pen.textAlign = alignRight ? "right" : "left";
  pen.fillText("⭐".repeat(wins), alignRight ? x + width : x, 70);
}

function drawFight() {
  pen.fillStyle = mode.sky;
  pen.fillRect(0, 0, canvas.width, canvas.height);

  // The moon, for a spooky shadow feeling.
  pen.fillStyle = "#eee8c8";
  pen.beginPath();
  pen.arc(400, 140, 60, 0, Math.PI * 2);
  pen.fill();

  pen.fillStyle = mode.ground;
  pen.fillRect(platform.left, platform.y, platform.right - platform.left, 30);

  drawFighter(player, false);
  drawFighter(enemy, true);
  drawHealthBar(player, 30, playerWins, false);
  drawHealthBar(enemy, 470, enemyWins, true);

  // Phone buttons.
  pen.textAlign = "center";
  for (const button of buttons) {
    pen.fillStyle = pressing(button.name) ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.2)";
    pen.beginPath();
    pen.arc(button.x, button.y, button.size, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "white";
    pen.font = "30px system-ui";
    pen.fillText(button.label, button.x, button.y + 11);
  }

  if (messageTimer > 0) {
    pen.fillStyle = "white";
    pen.font = "bold 60px system-ui";
    pen.fillText(message, 400, 260);
    if (screen === "matchOver") {
      pen.font = "24px system-ui";
      pen.fillText("Tap or press Enter for the menu", 400, 310);
    }
  }
}

function draw() {
  if (screen === "menu") drawMenu();
  else drawFight();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
