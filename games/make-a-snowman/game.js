// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300;   // how fast the snowball steers left and right
const rollSpeed = 220;     // how fast the hill goes by
const hillLength = 4000;   // how long one roll down the hill is
const startSize = 12;      // how big a new snowball starts
const growPerSecond = 3;   // the ball grows a little just from rolling
const powderGrow = 6;      // extra size from a fresh powder patch
const rockShrink = 10;     // how much size a rock knocks off
const ballsInSnowman = 3;  // bottom, middle and head
const snowColor = "#eef6ff";
const ballColor = "white";

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

// mode is "rolling" (going down the hill), "between" (ball done) or "finished"
let mode = "rolling";
let ball = { x: canvas.width / 2, y: 120, size: startSize, spin: 0 };
let distance = 0;          // how far down the hill we are
let things = [];           // powder patches and rocks on the hill
let snowmanBalls = [];     // sizes of the balls we have made so far
let message = "";

// Put powder patches and rocks all the way down the hill.
function makeHill() {
  things = [];
  for (let y = 400; y < hillLength; y += 70) {
    const isRock = Math.random() < 0.35;
    things.push({
      x: 40 + Math.random() * (canvas.width - 80),
      y: y,
      size: isRock ? 18 : 26,
      kind: isRock ? "rock" : "powder",
      used: false,
    });
  }
}

function startRoll() {
  ball = { x: canvas.width / 2, y: 120, size: startSize, spin: 0 };
  distance = 0;
  makeHill();
  mode = "rolling";
}

function newSnowman() {
  snowmanBalls = [];
  startRoll();
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if (event.key === " " || event.key === "Enter") nextStep();
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  touchSpot = null;
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}
canvas.addEventListener("pointerdown", (event) => {
  touchSpot = findSpot(event);
  nextStep();
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

// Space or a tap moves on when a ball is done.
function nextStep() {
  if (mode === "between") startRoll();
  else if (mode === "finished") newSnowman();
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function update(seconds) {
  if (mode !== "rolling") return;

  // Steer left and right.
  const step = playerSpeed * seconds;
  if (keysDown.ArrowLeft) ball.x -= step;
  if (keysDown.ArrowRight) ball.x += step;
  if (touchSpot) ball.x += keepBetween(touchSpot.x - ball.x, -step, step);
  ball.x = keepBetween(ball.x, ball.size, canvas.width - ball.size);

  // Roll down the hill. The ball grows just by rolling.
  distance += rollSpeed * seconds;
  ball.spin += rollSpeed * seconds / ball.size;
  ball.size += growPerSecond * seconds;

  checkBumps();

  if (distance >= hillLength) finishBall();
}

// Did the ball touch a powder patch or a rock?
function checkBumps() {
  for (const thing of things) {
    if (thing.used) continue;
    const screenY = thing.y - distance;
    const gap = Math.hypot(thing.x - ball.x, screenY - ball.y);
    if (gap < thing.size + ball.size) {
      thing.used = true;
      if (thing.kind === "powder") ball.size += powderGrow;
      else ball.size = Math.max(startSize, ball.size - rockShrink);
    }
  }
}

function finishBall() {
  snowmanBalls.push(Math.round(ball.size));
  if (snowmanBalls.length < ballsInSnowman) {
    mode = "between";
    message = "Nice ball! Size " + Math.round(ball.size) + ". Tap or press Space for the next one.";
  } else {
    mode = "finished";
  }
}

// ===== SCORE =====
// Bigger balls = more points. A snowman whose balls get smaller going up
// stands nicely, so it gets a bonus.
function scoreSnowman() {
  let points = 0;
  for (const size of snowmanBalls) points += size;
  let stacksWell = true;
  for (let i = 1; i < snowmanBalls.length; i++) {
    if (snowmanBalls[i] >= snowmanBalls[i - 1]) stacksWell = false;
  }
  return { points: points, bonus: stacksWell ? 50 : 0 };
}

// ===== DRAW: show things =====
function drawBall(x, y, size, spin) {
  pen.fillStyle = ballColor;
  pen.strokeStyle = "#9bb";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
  // A little line that turns, so you can see it rolling.
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(x + Math.cos(spin) * size * 0.7, y + Math.sin(spin) * size * 0.7);
  pen.stroke();
}

function drawHill() {
  pen.fillStyle = snowColor;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  for (const thing of things) {
    const screenY = thing.y - distance;
    if (thing.used || screenY < -40 || screenY > canvas.height + 40) continue;
    pen.fillStyle = thing.kind === "rock" ? "#777" : "#bfe3ff";
    pen.beginPath();
    pen.arc(thing.x, screenY, thing.size, 0, Math.PI * 2);
    pen.fill();
    if (thing.kind === "powder") {
      pen.fillStyle = "white";
      pen.fillText("✨", thing.x - 8, screenY + 6);
    }
  }
}

// Draw the snowman so far, stacked from the bottom up.
function drawSnowman(centerX, groundY, scale, finished) {
  let y = groundY;
  let headY = y;
  for (const size of snowmanBalls) {
    const r = size * scale;
    drawBall(centerX, y - r, r, 0);
    headY = y - r;
    y -= r * 1.8; // balls squish into each other a bit
  }
  if (finished && snowmanBalls.length > 0) {
    const r = snowmanBalls[snowmanBalls.length - 1] * scale;
    pen.fillStyle = "black";
    pen.beginPath(); pen.arc(centerX - r * 0.35, headY - r * 0.2, r * 0.1, 0, Math.PI * 2); pen.fill();
    pen.beginPath(); pen.arc(centerX + r * 0.35, headY - r * 0.2, r * 0.1, 0, Math.PI * 2); pen.fill();
    pen.fillStyle = "orange"; // carrot nose
    pen.beginPath();
    pen.moveTo(centerX, headY);
    pen.lineTo(centerX + r * 0.7, headY + r * 0.1);
    pen.lineTo(centerX, headY + r * 0.2);
    pen.fill();
  }
}

function draw() {
  pen.font = "20px system-ui, sans-serif";
  drawHill();

  if (mode === "rolling") {
    drawBall(ball.x, ball.y, ball.size, ball.spin);
    pen.fillStyle = "#234";
    pen.textAlign = "left";
    pen.fillText("Ball " + (snowmanBalls.length + 1) + " of " + ballsInSnowman + "   Size: " + Math.round(ball.size), 12, 28);
    const left = Math.max(0, Math.ceil((hillLength - distance) / rollSpeed));
    pen.fillText("Bottom of the hill in " + left + "s", 12, 54);
  }

  // The snowman you are building stands in the corner.
  // When it's done, make it as big as fits on the screen.
  let total = 0;
  for (const size of snowmanBalls) total += size * 1.8;
  const scale = mode === "finished" ? Math.min(2, 360 / total) : 0.6;
  const x = mode === "finished" ? canvas.width / 2 : canvas.width - 70;
  drawSnowman(x, canvas.height - 20, scale, mode === "finished");

  pen.fillStyle = "#234";
  pen.textAlign = "center";
  if (mode === "between") {
    pen.fillText(message, canvas.width / 2, 40);
  }
  if (mode === "finished") {
    const score = scoreSnowman();
    pen.font = "28px system-ui, sans-serif";
    pen.fillText("Your snowman scored " + (score.points + score.bonus) + " points!", canvas.width / 2, 40);
    pen.font = "18px system-ui, sans-serif";
    const bonusText = score.bonus > 0 ? "Stacks perfectly! +" + score.bonus + " bonus" : "Tip: make each ball smaller than the one under it for a bonus";
    pen.fillText(bonusText, canvas.width / 2, 68);
    pen.fillText("Tap or press Space to build another", canvas.width / 2, 94);
  }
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
newSnowman();
requestAnimationFrame(gameLoop);
