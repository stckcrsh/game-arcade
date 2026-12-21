// ===== SETTINGS: change these numbers and see what happens! =====
const shotStrength = 3;       // how fast the ball goes for each step you pull back
const biggestShot = 22;       // the fastest shot allowed
const rollingSlowdown = 1.2;  // how quickly the grass slows the ball down
const bounciness = 0.7;       // 1 = walls bounce perfectly, 0 = walls stop the ball
const ballSize = 0.3;
const cupSize = 0.55;
const periscopeHeight = 1.2;  // how high the periscope pokes up out of the ball
const turnSpeed = 2;          // how fast the arrow keys spin the periscope
const showRealBall = false;   // true = cheat mode! You can see the secret ball on the map.

const grassColor = "#3fae4a";
const outsideColor = "#2d7a35";
const skyColor = "#9fd3ff";
// Each wall has its own color, so you can tell which way you're looking.
const topWallColor = "#e04040";
const rightWallColor = "#3a6fe0";
const bottomWallColor = "#f0c419";
const leftWallColor = "#9b4fd6";

// ===== THE HOLE =====
// x goes left and right. z goes up and down the map (smaller z = nearer the top).
const course = { left: -10, right: 10, top: -15, bottom: 15 };
const cup = { x: 0, z: -11 };
// Blocks in the way. x and z are the middle, w is how wide, d is how deep.
const blocks = [
  { x: -3, z: -4, w: 7, d: 1.5, color: "#8b5a2b" },
  { x: 5.5, z: 5, w: 1.5, d: 7, color: "#8b5a2b" },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words and lines with this
setUp3D();

const ball = { x: 0, z: 0, speedX: 0, speedZ: 0 };  // the REAL ball. It's a secret!
const guess = { x: 0, z: 0, speedX: 0, speedZ: 0 }; // where you think the ball is
let guessPlaced = false;
let state = "aiming";   // "aiming", "rolling" or "sunk"
let view = "map";       // "map" (phone flat) or "periscope" (phone standing up)
let shots = 0;
let pull = null;        // where you are pulling back to, while aiming
let draggingGuess = false;
let spinDrag = null;    // where your finger was last, while spinning the periscope

// ===== STARTING A ROUND =====
function insideBlock(x, z, extra) {
  return blocks.some((b) => Math.abs(x - b.x) < b.w / 2 + extra && Math.abs(z - b.z) < b.d / 2 + extra);
}

// Drop the real ball somewhere random in the bottom part of the hole.
function startRound() {
  do {
    ball.x = -8.5 + Math.random() * 17;
    ball.z = -1 + Math.random() * 14;
  } while (insideBlock(ball.x, ball.z, 1) || Math.hypot(ball.x - cup.x, ball.z - cup.z) < 8);
  ball.speedX = ball.speedZ = 0;
  guessPlaced = false;
  shots = 0;
  state = "aiming";
}
startRound();

// ===== TILTING THE PHONE =====
let tiltWorks = false;
let compass = 0;     // which way the phone points, from its sensor
let mapCompass = 0;  // which way it pointed when it was lying flat
let extraTurn = 0;   // spinning from dragging or arrow keys

window.addEventListener("deviceorientation", (event) => {
  if (event.beta === null) return;
  tiltWorks = true;
  compass = (event.alpha || 0) * Math.PI / 180;
  // beta is how far the phone is tipped up: 0 is flat, 90 is standing up.
  // Two different numbers stop it flicking back and forth in the middle.
  if (view === "map" && event.beta > 55) switchView("periscope");
  else if (view === "periscope" && Math.abs(event.beta) < 30) switchView("map");
  if (view === "map") mapCompass = compass;
});

// iPhones only share tilt after you tap and say yes.
let askedForTilt = false;
function askForTilt() {
  if (askedForTilt) return;
  askedForTilt = true;
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") {
    DeviceOrientationEvent.requestPermission().catch(() => {});
  }
}

function switchView(newView) {
  view = newView;
  extraTurn = 0; // start the periscope looking toward the top of the map
  pull = null;
  draggingGuess = false;
}

// How far the periscope is turned. Turning left makes it bigger.
function periscopeTurn() {
  return (tiltWorks ? compass - mapCompass : 0) + extraTurn;
}

// ===== MAP MATHS: turn finger spots into spots on the grass =====
const lensZoom = 1 / Math.tan(Math.PI / 8); // the same lens the 3D kit uses

// How high the map camera floats so the whole hole fits on the screen.
function mapHeight() {
  const aspect = canvas.clientWidth / canvas.clientHeight;
  return Math.max(18.5, 15 / aspect) * lensZoom;
}
function screenToGround(px, py) {
  const w = canvas.clientWidth, h = canvas.clientHeight, height = mapHeight();
  return {
    x: (px / w * 2 - 1) * height * (w / h) / lensZoom,
    z: -(1 - py / h * 2) * height / lensZoom,
  };
}
function groundToScreen(x, z) {
  const w = canvas.clientWidth, h = canvas.clientHeight, height = mapHeight();
  return {
    x: (x * lensZoom / (height * (w / h)) + 1) / 2 * w,
    y: (1 + z * lensZoom / height) / 2 * h,
  };
}

// ===== CONTROLS =====
const keysDown = {};
window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
  if (event.key === " ") pressedButton();
});
window.addEventListener("keyup", (event) => { keysDown[event.key] = false; });
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  pull = null;
  spinDrag = null;
  draggingGuess = false;
});

function buttonBox() {
  return { x: canvas.clientWidth / 2 - 90, y: canvas.clientHeight - 70, w: 180, h: 52 };
}
function pressedButton() {
  if (state === "sunk") { startRound(); return; }
  switchView(view === "map" ? "periscope" : "map");
}

canvas.addEventListener("pointerdown", (event) => {
  askForTilt();
  const box = buttonBox();
  if (event.offsetX > box.x && event.offsetX < box.x + box.w && event.offsetY > box.y && event.offsetY < box.y + box.h) {
    pressedButton();
    return;
  }
  if (state === "sunk") { startRound(); return; }
  canvas.setPointerCapture(event.pointerId);

  if (view === "periscope") { spinDrag = event.offsetX; return; }
  if (state !== "aiming") return;
  const spot = screenToGround(event.offsetX, event.offsetY);
  // Touching your guess ball starts a shot. Touching anywhere else moves the guess there.
  if (guessPlaced && Math.hypot(spot.x - guess.x, spot.z - guess.z) < 1.5) {
    pull = spot;
  } else {
    placeGuess(spot.x, spot.z);
    draggingGuess = true;
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (spinDrag !== null) {
    extraTurn += (event.offsetX - spinDrag) * 0.008; // drag right to look left, like grabbing the world
    spinDrag = event.offsetX;
  }
  const spot = screenToGround(event.offsetX, event.offsetY);
  if (pull) pull = spot;
  if (draggingGuess) placeGuess(spot.x, spot.z);
});
function fingerUp() {
  if (pull) shoot();
  pull = null;
  spinDrag = null;
  draggingGuess = false;
}
canvas.addEventListener("pointerup", fingerUp);
canvas.addEventListener("pointercancel", () => { pull = null; spinDrag = null; draggingGuess = false; });

function placeGuess(x, z) {
  guess.x = keepBetween(x, course.left + ballSize, course.right - ballSize);
  guess.z = keepBetween(z, course.top + ballSize, course.bottom - ballSize);
  guessPlaced = true;
}

// Like a slingshot: pull back, and the ball goes the other way.
function shotSpeed() {
  const backX = guess.x - pull.x, backZ = guess.z - pull.z;
  const length = Math.hypot(backX, backZ);
  const speed = Math.min(length * shotStrength, biggestShot);
  return { x: backX / length * speed, z: backZ / length * speed, length };
}
function shoot() {
  const speed = shotSpeed();
  if (speed.length < 0.3) return; // too tiny, probably a slip
  // The same shot goes to BOTH balls. If your guess was right, they roll the same way.
  for (const b of [ball, guess]) {
    b.speedX = speed.x;
    b.speedZ = speed.z;
  }
  shots++;
  state = "rolling";
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

// Move one ball a tiny bit, bouncing off walls and blocks.
function rollStep(b, seconds) {
  b.x += b.speedX * seconds;
  b.z += b.speedZ * seconds;

  if (b.x < course.left + ballSize) { b.x = course.left + ballSize; b.speedX = Math.abs(b.speedX) * bounciness; }
  if (b.x > course.right - ballSize) { b.x = course.right - ballSize; b.speedX = -Math.abs(b.speedX) * bounciness; }
  if (b.z < course.top + ballSize) { b.z = course.top + ballSize; b.speedZ = Math.abs(b.speedZ) * bounciness; }
  if (b.z > course.bottom - ballSize) { b.z = course.bottom - ballSize; b.speedZ = -Math.abs(b.speedZ) * bounciness; }

  for (const block of blocks) {
    // Find the spot on the block nearest the ball. If it's closer than the ball's size, we hit it.
    const nearX = keepBetween(b.x, block.x - block.w / 2, block.x + block.w / 2);
    const nearZ = keepBetween(b.z, block.z - block.d / 2, block.z + block.d / 2);
    const away = Math.hypot(b.x - nearX, b.z - nearZ);
    if (away < ballSize && away > 0) {
      const outX = (b.x - nearX) / away, outZ = (b.z - nearZ) / away;
      b.x = nearX + outX * ballSize;
      b.z = nearZ + outZ * ballSize;
      const into = b.speedX * outX + b.speedZ * outZ;
      if (into < 0) {
        b.speedX -= (1 + bounciness) * into * outX;
        b.speedZ -= (1 + bounciness) * into * outZ;
      }
    }
  }
}

function roll(b, seconds) {
  // Lots of small steps, so a fast ball can't jump right through a wall.
  const steps = Math.ceil(Math.hypot(b.speedX, b.speedZ) * seconds / 0.1) + 1;
  for (let i = 0; i < steps; i++) rollStep(b, seconds / steps);
  const slow = Math.max(0, 1 - rollingSlowdown * seconds);
  b.speedX *= slow;
  b.speedZ *= slow;
  if (Math.hypot(b.speedX, b.speedZ) < 0.15) b.speedX = b.speedZ = 0;
}

function update(seconds) {
  if (view === "periscope") {
    if (keysDown.ArrowLeft) extraTurn += turnSpeed * seconds;
    if (keysDown.ArrowRight) extraTurn -= turnSpeed * seconds;
  }
  if (state !== "rolling") return;

  roll(ball, seconds);
  roll(guess, seconds);

  // Into the cup if it's close enough and not going too fast.
  if (Math.hypot(ball.x - cup.x, ball.z - cup.z) < cupSize && Math.hypot(ball.speedX, ball.speedZ) < 9) {
    state = "sunk";
    return;
  }
  if (ball.speedX === 0 && ball.speedZ === 0 && guess.speedX === 0 && guess.speedZ === 0) state = "aiming";
}

// ===== DRAW THE 3D WORLD =====
function drawWorld() {
  // The ground outside, and the green.
  shape3D("box", 0, -0.35, 0, 90, 0.2, 90, outsideColor);
  shape3D("box", 0, -0.1, 0, course.right - course.left, 0.2, course.bottom - course.top, grassColor);

  // Four walls, each its own color.
  const wide = course.right - course.left, deep = course.bottom - course.top;
  shape3D("box", 0, 0.4, course.top - 0.25, wide + 1, 0.8, 0.5, topWallColor);
  shape3D("box", 0, 0.4, course.bottom + 0.25, wide + 1, 0.8, 0.5, bottomWallColor);
  shape3D("box", course.left - 0.25, 0.4, 0, 0.5, 0.8, deep, leftWallColor);
  shape3D("box", course.right + 0.25, 0.4, 0, 0.5, 0.8, deep, rightWallColor);

  for (const b of blocks) shape3D("box", b.x, 0.4, b.z, b.w, 0.8, b.d, b.color);

  // The cup and its flag.
  shape3D("disc", cup.x, 0.02, cup.z, cupSize, 1, cupSize, "#111111");
  shape3D("box", cup.x, 1.5, cup.z, 0.08, 3, 0.08, "#ffffff");
  shape3D("box", cup.x + 0.5, 2.7, cup.z, 1, 0.6, 0.05, "#ff3030");

  drawLandmarks();
}

// Big things outside the hole that help you work out where you are.
function drawLandmarks() {
  // A red barn, top left.
  shape3D("box", -13, 1.25, -13, 3, 2.5, 3, "#c0392b");
  shape3D("cone", -13, 2.5, -13, 2.3, 1.5, 2.3, "#6b3a1e");
  // A tall blue tower, right side.
  shape3D("box", 13, 3.5, -6, 1.5, 7, 1.5, "#2e86de");
  shape3D("ball", 13, 7.4, -6, 1, 1, 1, "#ffd23f", 0.6);
  // A purple dome, right side lower down.
  shape3D("ball", 12.5, 0, 4, 1.8, 1.8, 1.8, "#8e44ad");
  // Two trees.
  for (const [x, z] of [[-13, 9], [12.5, 13]]) {
    shape3D("box", x, 1, z, 0.6, 2, 0.6, "#7a4a24");
    shape3D("cone", x, 1.5, z, 1.6, 3.5, 1.6, "#1e8449");
  }
  // A giant orange cone at the bottom.
  shape3D("cone", 0, 0, 17.5, 1.5, 4, 1.5, "#ff8c1a");
}

function drawBall(b, color) {
  shape3D("ball", b.x, ballSize, b.z, ballSize, ballSize, ballSize, color);
}

// ===== DRAW: show everything =====
function draw() {
  // Keep the word layer the same size as the screen, so it stays sharp.
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * sharp)) canvas.width = Math.round(w * sharp);
  if (canvas.height !== Math.round(h * sharp)) canvas.height = Math.round(h * sharp);
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  pen.clearRect(0, 0, w, h);

  if (view === "map") drawMapView(w, h);
  else drawPeriscopeView(w, h);
  drawWords(w, h);
}

function drawMapView(w, h) {
  // The camera floats high above and looks straight down.
  startFrame([0, mapHeight(), 0.001], [0, 0, 0], skyColor);
  drawWorld();
  if (showRealBall || state === "sunk") drawBall(ball, "#ffffff");
  if (guessPlaced) {
    drawBall(guess, "#ff66cc");
    shape3D("disc", guess.x, 0.03, guess.z, 0.9, 1, 0.9, "#ff66cc", 1, 0.35);
  }
  finishFrame();

  if (guessPlaced) {
    const spot = groundToScreen(guess.x, guess.z);
    pen.fillStyle = "white";
    pen.font = "bold 14px system-ui";
    pen.textAlign = "center";
    pen.fillText("me?", spot.x, spot.y - 18);
  }
  if (pull) drawAimLine();
}

function drawAimLine() {
  const speed = shotSpeed();
  if (speed.length < 0.3) return;
  const from = groundToScreen(guess.x, guess.z);
  const finger = groundToScreen(pull.x, pull.z);
  const reach = Math.hypot(speed.x, speed.z) * 0.45; // longer line = stronger shot
  const to = groundToScreen(guess.x + speed.x / Math.hypot(speed.x, speed.z) * reach,
                            guess.z + speed.z / Math.hypot(speed.x, speed.z) * reach);
  pen.lineCap = "round";
  pen.setLineDash([6, 8]);
  pen.strokeStyle = "rgba(255,255,255,0.6)";
  pen.lineWidth = 3;
  pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(finger.x, finger.y); pen.stroke();
  pen.setLineDash([]);
  // The arrow goes from yellow to red as the shot gets stronger.
  const power = Math.hypot(speed.x, speed.z) / biggestShot;
  pen.strokeStyle = `rgb(255, ${Math.round(220 - 200 * power)}, 40)`;
  pen.lineWidth = 6;
  pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(to.x, to.y); pen.stroke();
}

function drawPeriscopeView(w, h) {
  const turn = periscopeTurn();
  const eye = [ball.x, periscopeHeight, ball.z];
  // Turn 0 looks toward the top of the map. Bigger turn spins to the left.
  const look = [ball.x - Math.sin(turn) * 10, periscopeHeight, ball.z - Math.cos(turn) * 10];
  startFrame(eye, look, skyColor);
  drawWorld();
  finishFrame();

  // A dark ring around the edge, like looking through a periscope.
  const radius = Math.min(w, h) * 0.46;
  pen.fillStyle = "#0b0b12";
  pen.beginPath();
  pen.rect(0, 0, w, h);
  pen.arc(w / 2, h / 2, radius, 0, Math.PI * 2);
  pen.fill("evenodd");
  pen.strokeStyle = "#555";
  pen.lineWidth = 8;
  pen.beginPath(); pen.arc(w / 2, h / 2, radius, 0, Math.PI * 2); pen.stroke();
  // Crosshairs in the middle.
  pen.strokeStyle = "rgba(0,0,0,0.45)";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(w / 2 - 20, h / 2); pen.lineTo(w / 2 + 20, h / 2);
  pen.moveTo(w / 2, h / 2 - 20); pen.lineTo(w / 2, h / 2 + 20);
  pen.stroke();
}

function drawWords(w, h) {
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.shadowColor = "black";
  pen.shadowBlur = 4;
  pen.font = "bold 20px system-ui";
  pen.fillText(`Periscope Putt   ⛳ Shots: ${shots}`, w / 2, 30);

  pen.font = "15px system-ui";
  let hint;
  if (state === "sunk") hint = "";
  else if (state === "rolling") hint = "Rolling...";
  else if (view === "periscope") hint = tiltWorks ? "Turn around to find where you are. Lay the phone flat for the map."
                                                  : "Drag or use ← → to look around.";
  else if (!guessPlaced) hint = "Tap where you think your ball is.";
  else hint = tiltWorks ? "Pull back from your pink ball to shoot. Stand the phone up to look around."
                        : "Pull back from your pink ball to shoot. Space = periscope.";
  pen.fillText(hint, w / 2, h - 86);

  if (state === "sunk") {
    pen.font = "bold 30px system-ui";
    pen.fillText(`In the hole in ${shots} ${shots === 1 ? "shot" : "shots"}!`, w / 2, h / 2 - 10);
    pen.font = "18px system-ui";
    pen.fillText("The white ball was really you.", w / 2, h / 2 + 22);
  }

  // The button at the bottom.
  const box = buttonBox();
  pen.shadowBlur = 0;
  pen.fillStyle = "rgba(20,20,40,0.75)";
  pen.beginPath(); pen.roundRect(box.x, box.y, box.w, box.h, 14); pen.fill();
  pen.fillStyle = "white";
  pen.font = "bold 18px system-ui";
  const label = state === "sunk" ? "🔁 Play again" : view === "map" ? "👀 Periscope" : "🗺️ Map";
  pen.fillText(label, w / 2, box.y + 33);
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
