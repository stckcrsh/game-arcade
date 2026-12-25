// ===== SETTINGS: change these numbers and see what happens! =====
const gameSeconds = 60;       // how long one game lasts
const gravity = 900;          // how hard the ball gets pulled down
const bounciness = 0.6;       // 0 = no bounce, 1 = super bouncy
const aimDots = 9;            // more dots = easier to aim
const streakForFire = 3;      // baskets in a row to catch fire
const ballColor = "darkorange";
const shirtColor = "crimson";

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const floorY = 450;
const ballSize = 14;
const slowestShot = 300;
const fastestShot = 1100;
const farthestDrag = 200; // dragging this far gives full power
const hoop = { left: 650, right: 710, y: 190 };
const backboard = { left: 722, right: 732, top: 90, bottom: 205 };
const threePointX = 290; // shooting from left of this line is worth 3

let mode = "title"; // title, play or over
let score = 0;
let streak = 0;
let timeLeft = gameSeconds;
let playerX = 420;
let ball;
let aim = { angle: 60, power: 0 };
let dragStart = null;    // where the finger or mouse went down
let charging = false;    // true while Space is held
let chargeTime = 0;
let nextBallWait = 0;    // small pause before the next ball
let overTime = 0;        // how long the game over screen has been up
let netWiggle = 0;
let message = { text: "", time: 0 };
let sparks = [];

// Some browsers block saving, so the game must still work without it.
let best = 0;
try { best = Number(localStorage.getItem("hoop-shot-best")) || 0; } catch (error) { /* no saving */ }

function newBall() {
  ball = {
    x: playerX + 24, y: 325, speedX: 0, speedY: 0,
    flying: false, touchedRim: false, scored: false, done: false, airTime: 0, spin: 0,
  };
  aim.power = 0;
  dragStart = null;
  charging = false;
}
newBall();

function startGame() {
  mode = "play";
  score = 0;
  streak = 0;
  timeLeft = gameSeconds;
  playerX = 420;
  message.time = 0;
  newBall();
}

function endGame() {
  mode = "over";
  overTime = 0;
  if (score > best) {
    best = score;
    try { localStorage.setItem("hoop-shot-best", best); } catch (error) { /* no saving */ }
  }
  playSound(140, 0.7, "sawtooth");
}

// ===== SOUND =====
let speaker = null;
function playSound(pitch, seconds, shape = "sine") {
  try {
    speaker = speaker || new AudioContext();
    if (speaker.state === "suspended") speaker.resume();
    const note = speaker.createOscillator();
    const volume = speaker.createGain();
    note.type = shape;
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(0.12, speaker.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, speaker.currentTime + seconds);
    note.connect(volume).connect(speaker.destination);
    note.start();
    note.stop(speaker.currentTime + seconds);
  } catch (error) { /* no sound is okay */ }
}

// ===== CONTROLS =====
const keysDown = {};

// Leave the game over screen up for a moment so nobody skips it by accident.
function pressToStart() {
  if (mode === "title" || (mode === "over" && overTime > 1)) startGame();
}

function canAim() {
  return mode === "play" && !ball.flying && timeLeft > 0;
}

window.addEventListener("keydown", (event) => {
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
  keysDown[event.key] = true;
  if (event.key !== " " || event.repeat) return;
  if (mode !== "play") { pressToStart(); return; }
  if (canAim() && !dragStart) { charging = true; chargeTime = 0; }
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
  if (event.key === " " && charging) shoot();
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  cancelAim();
});

function cancelAim() {
  dragStart = null;
  charging = false;
  aim.power = 0;
}

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}
canvas.addEventListener("pointerdown", (event) => {
  if (mode !== "play") { pressToStart(); return; }
  if (canAim() && !charging && event.isPrimary) dragStart = findSpot(event);
});
window.addEventListener("pointermove", (event) => {
  if (!dragStart || !event.isPrimary) return;
  const spot = findSpot(event);
  // Like a slingshot: the ball goes the opposite way from your drag.
  const backX = Math.max(0, dragStart.x - spot.x);
  const downY = Math.max(0, spot.y - dragStart.y);
  aim.power = Math.min(1, Math.hypot(backX, downY) / farthestDrag);
  if (aim.power > 0) aim.angle = Math.atan2(downY, backX) * 180 / Math.PI;
});
window.addEventListener("pointerup", (event) => {
  if (!dragStart || !event.isPrimary) return;
  if (aim.power > 0.1) shoot(); // a tiny drag means "never mind"
  else cancelAim();
});
window.addEventListener("pointercancel", cancelAim);

// ===== SHOOTING =====
function shotSpeed() {
  const speed = slowestShot + (fastestShot - slowestShot) * aim.power;
  const turn = aim.angle * Math.PI / 180;
  return { x: Math.cos(turn) * speed, y: -Math.sin(turn) * speed };
}

function shoot() {
  const speed = shotSpeed();
  ball.speedX = speed.x;
  ball.speedY = speed.y;
  ball.flying = true;
  dragStart = null;
  charging = false;
  playSound(300, 0.12);
}

function onFire() {
  return streak >= streakForFire;
}

function makeBasket() {
  let points = playerX < threePointX ? 3 : 2;
  let words = points === 3 ? "THREE!" : "NICE!";
  if (!ball.touchedRim) { points += 1; words = "SWISH! +1"; }
  if (onFire()) points *= 2;
  score += points;
  streak += 1;
  if (streak === streakForFire) words = "ON FIRE! Double points!";
  ball.scored = true;
  ball.speedX *= 0.3; // the net slows the ball down
  ball.speedY *= 0.5;
  netWiggle = 1;
  message = { text: words + "  (" + points + ")", time: 1.3 };
  for (let i = 0; i < 25; i++) {
    sparks.push({ x: 680, y: 215, speedX: Math.random() * 400 - 200, speedY: Math.random() * -350, life: 0.8, color: i % 2 ? "gold" : "white" });
  }
  playSound(520, 0.15);
  setTimeout(() => playSound(780, 0.25), 100);
}

function finishShot() {
  ball.done = true;
  nextBallWait = 0.35;
  if (!ball.scored) {
    streak = 0;
    message = { text: "Miss! Try again", time: 0.8 };
  }
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

// Bounce the ball off one spot, like the edge of the rim.
function bounceOff(x, y) {
  const awayX = ball.x - x;
  const awayY = ball.y - y;
  const distance = Math.hypot(awayX, awayY);
  if (distance >= ballSize || distance === 0) return;
  const pushX = awayX / distance;
  const pushY = awayY / distance;
  ball.x = x + pushX * ballSize;
  ball.y = y + pushY * ballSize;
  const hitSpeed = ball.speedX * pushX + ball.speedY * pushY;
  if (hitSpeed >= 0) return; // already moving away
  ball.speedX -= (1 + bounciness) * hitSpeed * pushX;
  ball.speedY -= (1 + bounciness) * hitSpeed * pushY;
  ball.touchedRim = true;
  if (hitSpeed < -60) playSound(200, 0.1, "triangle");
}

function moveBall(seconds) {
  const oldY = ball.y;
  ball.speedY += gravity * seconds;
  ball.x += ball.speedX * seconds;
  ball.y += ball.speedY * seconds;
  ball.spin += ball.speedX * seconds / 40;
  ball.airTime += seconds;

  if (!ball.scored) {
    bounceOff(hoop.left, hoop.y);
    bounceOff(hoop.right, hoop.y);
  }
  // The closest spot on the backboard is the one the ball would touch.
  bounceOff(
    keepBetween(ball.x, backboard.left, backboard.right),
    keepBetween(ball.y, backboard.top, backboard.bottom)
  );

  const crossedRim = oldY < hoop.y && ball.y >= hoop.y;
  if (!ball.scored && !ball.done && crossedRim && ball.x > hoop.left && ball.x < hoop.right) makeBasket();

  if (ball.y > floorY - ballSize) {
    ball.y = floorY - ballSize;
    ball.speedY *= -bounciness;
    if (!ball.done) { playSound(110, 0.12, "triangle"); finishShot(); }
  }
  // Off the side, or stuck on the rim: don't make the player wait.
  if (!ball.done && (ball.x < -50 || ball.x > 850 || ball.airTime > 5)) finishShot();
}

function nextShot() {
  // Only move to a new spot after a basket, so a miss lets you fix your aim.
  if (ball.scored) playerX = 90 + Math.random() * 380;
  newBall();
}

function updateAim(seconds) {
  if (keysDown.ArrowUp) aim.angle += 50 * seconds;
  if (keysDown.ArrowDown) aim.angle -= 50 * seconds;
  aim.angle = keepBetween(aim.angle, 0, 90);
  if (charging) {
    chargeTime += seconds;
    // Power goes up, then down, then up again.
    aim.power = 1 - Math.abs(1 - (chargeTime / 1.3) % 2);
  }
}

function update(seconds) {
  netWiggle = Math.max(0, netWiggle - seconds * 2);
  message.time -= seconds;
  for (const spark of sparks) {
    spark.x += spark.speedX * seconds;
    spark.y += spark.speedY * seconds;
    spark.speedY += 700 * seconds;
    spark.life -= seconds;
  }
  sparks = sparks.filter((spark) => spark.life > 0);

  if (mode === "over") overTime += seconds;
  if (mode !== "play") return;

  timeLeft = Math.max(0, timeLeft - seconds);
  if (!ball.flying) {
    updateAim(seconds);
    if (timeLeft === 0) endGame();
    return;
  }
  // Tiny steps stop a fast ball from jumping right through the rim.
  for (let i = 0; i < 8; i++) moveBall(seconds / 8);
  if (ball.done) {
    nextBallWait -= seconds;
    // A ball in the air at zero still counts: a buzzer beater!
    if (nextBallWait <= 0) {
      if (timeLeft === 0) endGame();
      else nextShot();
    }
  }
}

// ===== DRAW: show things =====
function drawLine(x1, y1, x2, y2, color, width) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  pen.moveTo(x1, y1);
  pen.lineTo(x2, y2);
  pen.stroke();
}

function drawCircle(x, y, size, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
}

function drawWords(text, x, y, size, color = "white", align = "center") {
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.lineJoin = "round";
  pen.lineWidth = 5;
  pen.strokeStyle = "#1b1026";
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}

function drawCourt() {
  const sky = pen.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, "#2b1b5a");
  sky.addColorStop(1, "#ff8a5c");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 800, 500);
  drawCircle(180, 330, 60, "#ffd27a");
  // City buildings. The % trick makes different heights without a list.
  for (let i = 0; i < 12; i++) {
    const height = 70 + (i * 47) % 110;
    pen.fillStyle = "#3b2458";
    pen.fillRect(i * 70 - 10, floorY - height, 62, height);
    pen.fillStyle = "#ffcf70";
    for (let y = floorY - height + 12; y < floorY - 20; y += 24) {
      pen.fillRect(i * 70 + 4, y, 9, 11);
      pen.fillRect(i * 70 + 29, y, 9, 11);
    }
  }
  pen.fillStyle = "#b5653a";
  pen.fillRect(0, floorY, 800, 50);
  drawLine(0, floorY, 800, floorY, "white", 3);
  drawLine(threePointX, floorY, threePointX - 25, 500, "white", 5);
  drawWords("3 points", threePointX - 85, 485, 18);
  drawWords("2 points", threePointX + 70, 485, 18);
}

function drawHoopBack() {
  pen.fillStyle = "#555";
  pen.fillRect(755, 130, 12, floorY - 130);
  pen.fillRect(730, 145, 30, 8);
  pen.fillStyle = "white";
  pen.fillRect(backboard.left, backboard.top, 10, backboard.bottom - backboard.top);
  drawLine(hoop.right, hoop.y, backboard.left, hoop.y, "orangered", 6);
}

function drawHoopFront() {
  const wiggle = Math.sin(netWiggle * 20) * netWiggle * 8;
  for (let i = 0; i <= 5; i++) {
    const top = hoop.left + i * 12;
    const bottom = hoop.left + 12 + i * 7.2 + wiggle;
    drawLine(top, hoop.y, bottom, hoop.y + 50, "white", 2);
  }
  drawLine(hoop.left + 5, hoop.y + 18, hoop.right - 5, hoop.y + 18, "white", 2);
  drawLine(hoop.left + 9, hoop.y + 35, hoop.right - 9, hoop.y + 35, "white", 2);
  drawLine(hoop.left, hoop.y, hoop.right, hoop.y, "orangered", 6);
}

function drawPlayer() {
  const x = playerX;
  pen.lineCap = "round";
  drawLine(x - 4, 410, x - 12, 445, "#8d5a3b", 9);
  drawLine(x + 4, 410, x + 12, 445, "#8d5a3b", 9);
  drawLine(x - 14, 446, x - 5, 446, "white", 9);
  drawLine(x + 10, 446, x + 19, 446, "white", 9);
  drawLine(x, 380, x, 398, shirtColor, 26);
  drawLine(x, 408, x, 412, "#222", 26);
  drawLine(x + 5, 377, x + 18, 344, "#8d5a3b", 8);
  drawLine(x - 5, 377, x + 10, 338, "#8d5a3b", 8);
  drawCircle(x, 352, 15, "#8d5a3b");
  drawLine(x - 12, 345, x + 12, 345, onFire() ? "gold" : "white", 5); // headband
  drawCircle(x + 7, 353, 2, "black");
  pen.lineCap = "butt";
}

function drawBall() {
  if (onFire()) {
    for (let i = 0; i < 4; i++) {
      drawCircle(ball.x - ball.speedX * i * 0.012 + Math.random() * 6 - 3, ball.y - ball.speedY * i * 0.012 - 5, ballSize + 5 - i * 3, i % 2 ? "gold" : "orangered");
    }
  }
  drawCircle(ball.x, ball.y, ballSize, ballColor);
  pen.save();
  pen.translate(ball.x, ball.y);
  pen.rotate(ball.spin);
  drawLine(-ballSize, 0, ballSize, 0, "#4a2208", 2);
  drawLine(0, -ballSize, 0, ballSize, "#4a2208", 2);
  pen.beginPath();
  pen.arc(0, 0, ballSize, 0, Math.PI * 2);
  pen.stroke();
  pen.restore();
  // Point to the ball when it flies above the screen.
  if (ball.y < -ballSize) drawWords("▲", ball.x, 95, 24, ballColor);
}

function drawAim() {
  if (!canAim()) return;
  const speed = shotSpeed();
  if (aim.power > 0) {
    for (let i = 1; i <= aimDots; i++) {
      const time = i * 0.05;
      drawCircle(ball.x + speed.x * time, ball.y + speed.y * time + gravity * time * time / 2, 4, "white");
    }
    pen.fillStyle = "#1b1026";
    pen.fillRect(playerX - 60, 335, 16, 104);
    pen.fillStyle = aim.power > 0.85 ? "red" : "lime";
    pen.fillRect(playerX - 58, 437 - aim.power * 100, 12, aim.power * 100);
  } else {
    const turn = aim.angle * Math.PI / 180;
    drawLine(ball.x + Math.cos(turn) * 25, ball.y - Math.sin(turn) * 25, ball.x + Math.cos(turn) * 60, ball.y - Math.sin(turn) * 60, "white", 4);
  }
}

function drawScreenWords() {
  if (mode === "play") {
    drawWords("Score " + score, 20, 40, 28, "white", "left");
    drawWords("Best " + best, 20, 68, 18, "gold", "left");
    drawWords(String(Math.ceil(timeLeft)), 400, 46, 40, timeLeft < 10 ? "tomato" : "white");
    drawWords(onFire() ? "🔥 x2 points" : "Streak " + streak, 780, 40, 24, onFire() ? "gold" : "white", "right");
    if (message.time > 0) drawWords(message.text, 400, 130, 36, "gold");
    return;
  }
  pen.fillStyle = "rgba(27, 16, 38, 0.75)";
  pen.fillRect(0, 0, 800, 500);
  if (mode === "title") {
    drawWords("🏀 HOOP SHOT", 400, 130, 60, "orange");
    drawWords("Drag back and down, then let go to shoot", 400, 210, 24);
    drawWords("Or: ↑ ↓ to aim, hold Space for power, let go", 400, 248, 24);
    drawWords(streakForFire + " baskets in a row = ON FIRE, double points!", 400, 300, 24, "gold");
    drawWords("Tap or press Space to start", 400, 390, 30);
  } else {
    drawWords("TIME'S UP!", 400, 140, 60, "orange");
    drawWords("Score " + score, 400, 225, 48);
    drawWords(score > 0 && score === best ? "That's your best score!" : "Best " + best, 400, 280, 28, "gold");
    if (overTime > 1) drawWords("Tap or press Space to play again", 400, 380, 30);
  }
}

function draw() {
  drawCourt();
  drawHoopBack();
  drawAim();
  drawPlayer();
  drawBall();
  drawHoopFront();
  for (const spark of sparks) drawCircle(spark.x, spark.y, 4, spark.color);
  drawScreenWords();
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
