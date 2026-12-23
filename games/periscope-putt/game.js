// ===== SETTINGS: change these numbers and see what happens! =====
const shotStrength = 3;       // how fast the ball goes for each step you pull back
const biggestShot = 26;       // the fastest shot allowed
const rollingSlowdown = 1.2;  // how quickly the grass slows the ball down
const bounciness = 0.7;       // 1 = walls bounce perfectly, 0 = walls stop the ball
const ballSize = 0.3;
const cupSize = 0.55;
const periscopeHeight = 1.2;  // how high the periscope pokes up out of the ball
const turnSpeed = 2;          // how fast the arrow keys spin the periscope
const secondsPerShot = 60;    // speed golf: each shot adds this many seconds to your score
const showRealBall = false;   // true = cheat mode! You can see the secret ball on the map.
const christmas = true;       // 🎄 snow, presents, tree lights and a candy-cane flag! Set to false after Christmas

const grassColor = "#3fae4a";
const outsideColor = christmas ? "#eef5ff" : "#2d7a35"; // snow all around the course at Christmas
const skyColor = "#9fd3ff";
// Each wall has its own color, so you can tell which way you're looking.
const topWallColor = "#e04040";
const rightWallColor = "#3a6fe0";
const bottomWallColor = "#f0c419";
const leftWallColor = "#9b4fd6";

// ===== THE HOLES =====
// x goes left and right. z goes up and down the map (smaller z = nearer the top).
// Every hole is the same size, so the map always fits.
const course = { left: -8, right: 8, top: -20, bottom: 20 };
// Blocks: x and z are the middle, w is how wide, d is how deep.
// Landmarks are big things outside the walls that help you work out where you are.
// start: the real ball is dropped somewhere between these two z lines.
const holes = [
  {
    name: "Straight Shot",
    cup: { x: 0, z: -16 },
    start: { top: 6, bottom: 18 },
    blocks: [
      { x: -2, z: -6, w: 9, d: 1.5 },
      { x: 4, z: 6, w: 1.5, d: 9 },
    ],
    landmarks: [
      { kind: "barn", x: -11.5, z: -17 }, { kind: "tower", x: 11.5, z: -8 },
      { kind: "dome", x: 11.5, z: 6 }, { kind: "tree", x: -11.5, z: 10 },
      { kind: "tree", x: 11.5, z: 17 }, { kind: "cone", x: 0, z: 22.5 },
    ],
  },
  {
    name: "Zigzag",
    cup: { x: 5, z: -16 },
    start: { top: 12, bottom: 18 },
    blocks: [
      { x: -3, z: 8, w: 10, d: 1.5 },
      { x: 3, z: -3, w: 10, d: 1.5 },
      { x: -4, z: -13, w: 2, d: 2 },
    ],
    landmarks: [
      { kind: "tower", x: -11.5, z: -14 }, { kind: "dome", x: -11.5, z: 2 },
      { kind: "barn", x: 11.5, z: 12 }, { kind: "cone", x: 11.5, z: -18 },
      { kind: "tree", x: -11.5, z: 17 }, { kind: "tree", x: 0, z: -22.5 },
    ],
  },
  {
    name: "Block Party",
    cup: { x: -5, z: -16 },
    start: { top: 8, bottom: 18 },
    blocks: [
      { x: 0, z: -9, w: 3, d: 3 }, { x: -4, z: 0, w: 3, d: 3 },
      { x: 4, z: 1, w: 3, d: 3 }, { x: 0, z: 10, w: 3, d: 3 },
      { x: 5, z: -15, w: 2, d: 2 },
    ],
    landmarks: [
      { kind: "tree", x: -11.5, z: -18 }, { kind: "tree", x: -11.5, z: -6 },
      { kind: "barn", x: 11.5, z: -2 }, { kind: "cone", x: -11.5, z: 8 },
      { kind: "dome", x: 11.5, z: 16 }, { kind: "tower", x: 0, z: 22.5 },
    ],
  },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words and lines with this
setUp3D();

const ball = { x: 0, z: 0, speedX: 0, speedZ: 0 };  // the REAL ball. It's a secret!
const guess = { x: 0, z: 0, speedX: 0, speedZ: 0 }; // where you think the ball is
let guessPlaced = false;
let holeNumber = 0;     // 0 is the first hole
let state = "aiming";   // "aiming", "rolling", "holeDone" or "finished"
let view = "map";       // "map" (phone flat) or "periscope" (phone standing up)
let pull = null;        // where you are pulling back to, while aiming
let draggingGuess = false;
let spinDrag = null;    // where your finger was last, while spinning the periscope

// Speed golf scoring: your time plus a penalty for each shot. Lowest wins.
let shots = 0, holeTime = 0;           // this hole
let totalShots = 0, totalTime = 0;     // all the holes so far
let clockStarted = false;              // the clock waits for your first touch
let bestScore = Number(localStorage.getItem("periscopePuttBest")) || 0;

function hole() { return holes[holeNumber]; }

// ===== STARTING A HOLE =====
function insideBlock(x, z, extra) {
  return hole().blocks.some((b) => Math.abs(x - b.x) < b.w / 2 + extra && Math.abs(z - b.z) < b.d / 2 + extra);
}

// Drop the real ball somewhere random in the hole's start area.
function startHole() {
  const { start, cup } = hole();
  do {
    ball.x = course.left + 1 + Math.random() * (course.right - course.left - 2);
    ball.z = start.top + Math.random() * (start.bottom - start.top);
  } while (insideBlock(ball.x, ball.z, 1) || Math.hypot(ball.x - cup.x, ball.z - cup.z) < 8);
  ball.speedX = ball.speedZ = 0;
  guessPlaced = false;
  shots = 0;
  holeTime = 0;
  state = "aiming";
}

function startGame() {
  holeNumber = 0;
  totalShots = 0;
  totalTime = 0;
  clockStarted = false;
  startHole();
}
startGame();

function finishHole() {
  totalShots += shots;
  totalTime += holeTime;
  if (holeNumber < holes.length - 1) {
    state = "holeDone";
    return;
  }
  state = "finished";
  const score = speedScore(totalShots, totalTime);
  if (!bestScore || score < bestScore) {
    bestScore = score;
    localStorage.setItem("periscopePuttBest", bestScore);
  }
}

function speedScore(shotCount, seconds) {
  return seconds + shotCount * secondsPerShot;
}
// Turns 83 seconds into "1:23".
function clockText(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// ===== TILTING THE PHONE =====
let tiltStatus = "off"; // "off", "asking", "on" or "blocked"
let tiltWorks = false;
let compass = 0;     // which way the phone points (turning left makes it bigger)
let mapCompass = 0;  // which way it pointed when it was lying flat

// Work out which way the phone points, from its three tilt angles.
// When it's flat we use its top edge. When it's standing up we use its back,
// which is where a camera would look. Both give the same answer when you tip it up.
function phoneDirection(alpha, beta, gamma) {
  const toRad = Math.PI / 180;
  const cA = Math.cos(alpha * toRad), sA = Math.sin(alpha * toRad);
  const cB = Math.cos(beta * toRad), sB = Math.sin(beta * toRad);
  const cG = Math.cos(gamma * toRad), sG = Math.sin(gamma * toRad);
  const topX = -cB * sA, topY = cA * cB;
  const backX = -(cG * sA * sB + cA * sG), backY = -(sA * sG - cA * cG * sB);
  const useBack = Math.hypot(backX, backY) > Math.hypot(topX, topY);
  const x = useBack ? backX : topX, y = useBack ? backY : topY;
  return Math.atan2(-x, y);
}

window.addEventListener("deviceorientation", (event) => {
  if (event.beta === null || event.alpha === null) return;
  tiltWorks = true;
  tiltStatus = "on";
  compass = phoneDirection(event.alpha, event.beta, event.gamma || 0);
  // beta is how far the phone is tipped up: 0 is flat, 90 is standing up.
  // Two different numbers stop it flicking back and forth in the middle.
  if (view === "map" && event.beta > 55) switchView("periscope");
  else if (view === "periscope" && Math.abs(event.beta) < 30) switchView("map");
  if (view === "map") mapCompass = compass;
});

// iPhones only share tilt after you tap and say yes. They only let us ask
// when a finger LIFTS off the screen, not when it goes down.
function askForTilt() {
  if (tiltWorks || tiltStatus === "asking" || tiltStatus === "blocked") return;
  if (!window.DeviceOrientationEvent || typeof DeviceOrientationEvent.requestPermission !== "function") return;
  tiltStatus = "asking";
  DeviceOrientationEvent.requestPermission()
    .then((answer) => { tiltStatus = answer === "granted" ? "on" : "blocked"; })
    .catch(() => { tiltStatus = "off"; }); // not allowed to ask yet; try on the next tap
}

let extraTurn = 0;   // spinning from dragging or arrow keys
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

// How high the map camera floats so the whole hole and its landmarks fit on the screen.
function mapHeight() {
  const aspect = canvas.clientWidth / canvas.clientHeight;
  return Math.max(24, 13.5 / aspect) * lensZoom;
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
  clockStarted = true;
  if (state === "holeDone") { holeNumber++; startHole(); return; }
  if (state === "finished") { startGame(); return; }
  switchView(view === "map" ? "periscope" : "map");
}

canvas.addEventListener("pointerdown", (event) => {
  const box = buttonBox();
  if (event.offsetX > box.x && event.offsetX < box.x + box.w && event.offsetY > box.y && event.offsetY < box.y + box.h) {
    pressedButton();
    return;
  }
  if (state === "holeDone" || state === "finished") { pressedButton(); return; }
  clockStarted = true;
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
  askForTilt();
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

// ===== ROLLING =====
// The balls always move in the same tiny time steps. That way the shot preview
// and the real roll come out exactly the same.
const STEP = 1 / 240;

function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}
function isStopped(b) { return b.speedX === 0 && b.speedZ === 0; }
function inCup(b) {
  const { cup } = hole();
  return Math.hypot(b.x - cup.x, b.z - cup.z) < cupSize && Math.hypot(b.speedX, b.speedZ) < 9;
}

// Move one ball one tiny step. Gives back true if it bounced off something.
function rollStep(b) {
  let bounced = false;
  b.x += b.speedX * STEP;
  b.z += b.speedZ * STEP;

  if (b.x < course.left + ballSize) { b.x = course.left + ballSize; b.speedX = Math.abs(b.speedX) * bounciness; bounced = true; }
  if (b.x > course.right - ballSize) { b.x = course.right - ballSize; b.speedX = -Math.abs(b.speedX) * bounciness; bounced = true; }
  if (b.z < course.top + ballSize) { b.z = course.top + ballSize; b.speedZ = Math.abs(b.speedZ) * bounciness; bounced = true; }
  if (b.z > course.bottom - ballSize) { b.z = course.bottom - ballSize; b.speedZ = -Math.abs(b.speedZ) * bounciness; bounced = true; }

  for (const block of hole().blocks) {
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
        bounced = true;
      }
    }
  }

  const slow = 1 - rollingSlowdown * STEP;
  b.speedX *= slow;
  b.speedZ *= slow;
  if (Math.hypot(b.speedX, b.speedZ) < 0.15) b.speedX = b.speedZ = 0;

  // A ball that drops in the cup stops there.
  if (inCup(b)) {
    b.x = hole().cup.x;
    b.z = hole().cup.z;
    b.speedX = b.speedZ = 0;
  }
  return bounced;
}

// Pretend to shoot the guess ball, and remember the path it would take.
function previewShot() {
  const speed = shotSpeed();
  const test = { x: guess.x, z: guess.z, speedX: speed.x, speedZ: speed.z };
  const path = [{ x: test.x, z: test.z }];
  const bounces = [];
  for (let i = 0; i < 240 * 15 && !isStopped(test); i++) {
    if (rollStep(test)) bounces.push({ x: test.x, z: test.z });
    if (i % 6 === 0) path.push({ x: test.x, z: test.z });
  }
  path.push({ x: test.x, z: test.z });
  const sunk = test.x === hole().cup.x && test.z === hole().cup.z;
  return { path, bounces, sunk, power: Math.hypot(speed.x, speed.z) / biggestShot };
}

let leftoverTime = 0;
function update(seconds) {
  if (view === "periscope") {
    if (keysDown.ArrowLeft) extraTurn += turnSpeed * seconds;
    if (keysDown.ArrowRight) extraTurn -= turnSpeed * seconds;
  }
  if (clockStarted && (state === "aiming" || state === "rolling")) holeTime += seconds;
  if (state !== "rolling") return;

  leftoverTime += seconds;
  while (leftoverTime >= STEP) {
    rollStep(ball);
    rollStep(guess);
    leftoverTime -= STEP;
  }
  if (ball.x === hole().cup.x && ball.z === hole().cup.z) { finishHole(); return; }
  if (isStopped(ball) && isStopped(guess)) state = "aiming";
}

// ===== DRAW THE 3D WORLD =====
function drawWorld() {
  const { cup, blocks, landmarks } = hole();
  // The ground outside, and the green.
  shape3D("box", 0, -0.35, 0, 120, 0.2, 120, outsideColor);
  shape3D("box", 0, -0.1, 0, course.right - course.left, 0.2, course.bottom - course.top, grassColor);

  // Four walls, each its own color.
  const wide = course.right - course.left, deep = course.bottom - course.top;
  shape3D("box", 0, 0.4, course.top - 0.25, wide + 1, 0.8, 0.5, topWallColor);
  shape3D("box", 0, 0.4, course.bottom + 0.25, wide + 1, 0.8, 0.5, bottomWallColor);
  shape3D("box", course.left - 0.25, 0.4, 0, 0.5, 0.8, deep, leftWallColor);
  shape3D("box", course.right + 0.25, 0.4, 0, 0.5, 0.8, deep, rightWallColor);

  for (const b of blocks) shape3D("box", b.x, 0.4, b.z, b.w, 0.8, b.d, "#8b5a2b");

  // The cup and its flag.
  shape3D("disc", cup.x, 0.02, cup.z, cupSize, 1, cupSize, "#111111");
  shape3D("box", cup.x, 1.5, cup.z, 0.08, 3, 0.08, "#ffffff");
  if (christmas) {
    // Red stripes turn the flag pole into a candy cane.
    for (let up = 0.2; up < 2.8; up += 0.5) shape3D("box", cup.x, up, cup.z, 0.1, 0.2, 0.1, "#e02b2b");
  }
  shape3D("box", cup.x + 0.5, 2.7, cup.z, 1, 0.6, 0.05, christmas ? "#2e9e4f" : "#ff3030");

  for (const thing of landmarks) drawLandmark(thing);
  if (christmas) drawPresents();
}

// ===== CHRISTMAS =====
const ornamentColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];
const presentColors = ["#e02b2b", "#2e9e4f", "#4fb8ff", "#b46bff"];

// A pile of presents past the top and bottom walls. They're the same on every hole.
function drawPresents() {
  for (let i = 0; i < 8; i++) {
    const x = [-7, -5, 5, 7][i % 4]; // kept away from the middle, where some landmarks are
    const z = i < 4 ? course.top - 2 : course.bottom + 2;
    const s = 0.7 + (i % 3) * 0.25;
    shape3D("box", x, s / 2, z, s, s, s, presentColors[i % 4]);
    shape3D("box", x, s / 2, z, s * 0.22, s * 1.02, s * 1.02, "#ffd23f"); // ribbons
    shape3D("box", x, s / 2, z, s * 1.02, s * 1.02, s * 0.22, "#ffd23f");
    shape3D("ball", x, s * 1.05, z, s * 0.3, s * 0.18, s * 0.3, "#ffd23f"); // bow
  }
}

// Twinkly balls on the tree landmark and a star on top.
function decorateTree(x, z) {
  const now = performance.now() / 1000;
  for (let i = 0; i < 7; i++) {
    const up = 2 + (i % 3) * 0.8;
    const out = 1.3 - (i % 3) * 0.37; // the tree gets thinner near the top
    const twinkle = 0.6 + Math.sin(now * 3 + i) * 0.4;
    shape3D("ball", x + Math.sin(i * 2.4) * out, up, z + Math.cos(i * 2.4) * out, 0.18, 0.18, 0.18, ornamentColors[i % 5], twinkle);
  }
  shape3D("ball", x, 5.1, z, 0.35, 0.35, 0.35, "#ffe066", 1);
}

// Snowflakes fall on the flat word layer, in front of everything.
const flakes = Array.from({ length: 70 }, () => ({
  across: Math.random(), start: Math.random(), speed: 0.05 + Math.random() * 0.07, size: 1.5 + Math.random() * 2.5,
}));
function drawSnowfall(w, h) {
  const now = performance.now() / 1000;
  pen.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (const flake of flakes) {
    // % (remainder) wraps a flake back to the top after it falls off the bottom.
    const y = ((flake.start + now * flake.speed) % 1) * (h + 20) - 10;
    const x = flake.across * w + Math.sin(now + flake.start * 10) * 15;
    pen.beginPath();
    pen.arc(x, y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

function drawLandmark({ kind, x, z }) {
  if (kind === "barn") {
    shape3D("box", x, 1.25, z, 3, 2.5, 3, "#c0392b");
    shape3D("cone", x, 2.5, z, 2.3, 1.5, 2.3, "#6b3a1e");
    if (christmas) shape3D("cone", x, 3.2, z, 1.2, 0.8, 1.2, "#ffffff"); // snow on the roof
  } else if (kind === "tower") {
    shape3D("box", x, 3.5, z, 1.5, 7, 1.5, "#2e86de");
    shape3D("ball", x, 7.4, z, 1, 1, 1, "#ffd23f", 0.6);
  } else if (kind === "dome") {
    shape3D("ball", x, 0, z, 1.8, 1.8, 1.8, "#8e44ad");
  } else if (kind === "tree") {
    shape3D("box", x, 1, z, 0.6, 2, 0.6, "#7a4a24");
    shape3D("cone", x, 1.5, z, 1.6, 3.5, 1.6, "#1e8449");
    if (christmas) decorateTree(x, z);
  } else if (kind === "cone") {
    shape3D("cone", x, 0, z, 1.5, 4, 1.5, "#ff8c1a");
  }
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

  if (view === "map") drawMapView();
  else drawPeriscopeView(w, h);
  drawWords(w, h);
}

function drawMapView() {
  // The camera floats high above and looks straight down.
  startFrame([0, mapHeight(), 0.001], [0, 0, 0], skyColor);
  drawWorld();
  const holeOver = state === "holeDone" || state === "finished";
  if (showRealBall || holeOver) drawBall(ball, "#ffffff");
  if (guessPlaced && !holeOver) {
    drawBall(guess, "#ff66cc");
    shape3D("disc", guess.x, 0.03, guess.z, 0.9, 1, 0.9, "#ff66cc", 1, 0.35);
  }
  finishFrame();

  if (guessPlaced && !holeOver) {
    const spot = groundToScreen(guess.x, guess.z);
    pen.fillStyle = "white";
    pen.font = "bold 14px system-ui";
    pen.textAlign = "center";
    pen.fillText("me?", spot.x, spot.y - 18);
  }
  if (pull && shotSpeed().length >= 0.3) drawShotPreview();
}

// Show the whole path the pink ball would roll, with a dot at every bounce.
function drawShotPreview() {
  const from = groundToScreen(guess.x, guess.z);
  const finger = groundToScreen(pull.x, pull.z);
  const { path, bounces, sunk, power } = previewShot();

  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.setLineDash([6, 8]);
  pen.strokeStyle = "rgba(255,255,255,0.5)";
  pen.lineWidth = 3;
  pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(finger.x, finger.y); pen.stroke();

  // The path goes from yellow to red as the shot gets stronger.
  pen.setLineDash([2, 7]);
  pen.strokeStyle = `rgb(255, ${Math.round(230 - 200 * power)}, 40)`;
  pen.lineWidth = 5;
  pen.beginPath();
  path.forEach((p, i) => {
    const s = groundToScreen(p.x, p.z);
    if (i === 0) pen.moveTo(s.x, s.y); else pen.lineTo(s.x, s.y);
  });
  pen.stroke();
  pen.setLineDash([]);

  pen.fillStyle = "white";
  for (const b of bounces) {
    const s = groundToScreen(b.x, b.z);
    pen.beginPath(); pen.arc(s.x, s.y, 5, 0, Math.PI * 2); pen.fill();
  }
  // Where it would stop.
  const end = groundToScreen(path[path.length - 1].x, path[path.length - 1].z);
  pen.strokeStyle = "white";
  pen.lineWidth = 3;
  pen.beginPath(); pen.arc(end.x, end.y, 10, 0, Math.PI * 2); pen.stroke();
  if (sunk) {
    pen.font = "bold 16px system-ui";
    pen.textAlign = "center";
    pen.fillText("IN!", end.x, end.y - 16);
  }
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
  if (christmas) drawSnowfall(w, h);
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.shadowColor = "black";
  pen.shadowBlur = 4;
  pen.font = "bold 18px system-ui";
  pen.fillText(`${christmas ? "🎄 " : ""}Hole ${holeNumber + 1}/${holes.length}: ${hole().name}`, w / 2, 26);
  pen.font = "16px system-ui";
  pen.fillText(`⛳ Shots ${shots}   ⏱ ${clockText(holeTime)}`, w / 2, 48);

  // A small sign so we can tell if the phone's tilt sensor is working.
  pen.textAlign = "left";
  pen.font = "12px system-ui";
  const tiltWords = { off: "Tilt: off", asking: "Tilt: asking...", on: "Tilt: on", blocked: "Tilt: blocked" };
  pen.fillText(tiltWords[tiltStatus], 8, h - 8);
  pen.textAlign = "center";

  pen.font = "15px system-ui";
  let hint = "";
  if (state === "rolling") hint = "Rolling...";
  else if (state !== "aiming") hint = "";
  else if (view === "periscope") hint = tiltWorks ? "Turn around to find where you are. Lay the phone flat for the map."
                                                  : "Drag or use ← → to look around.";
  else if (!guessPlaced) hint = "Tap where you think your ball is.";
  else hint = tiltWorks ? "Pull back from your pink ball to aim. Stand the phone up to look around."
                        : "Pull back from your pink ball to aim. Space = periscope.";
  pen.fillText(hint, w / 2, h - 86);

  if (state === "holeDone" || state === "finished") drawScoreCard(w, h);

  // The button at the bottom.
  const box = buttonBox();
  pen.shadowBlur = 0;
  pen.fillStyle = "rgba(20,20,40,0.75)";
  pen.beginPath(); pen.roundRect(box.x, box.y, box.w, box.h, 14); pen.fill();
  pen.fillStyle = "white";
  pen.font = "bold 18px system-ui";
  const label = state === "holeDone" ? "➡️ Next hole" : state === "finished" ? "🔁 Play again"
              : view === "map" ? "👀 Periscope" : "🗺️ Map";
  pen.fillText(label, w / 2, box.y + 33);
}

function drawScoreCard(w, h) {
  pen.shadowBlur = 0;
  pen.fillStyle = "rgba(10,10,30,0.8)";
  pen.beginPath(); pen.roundRect(w / 2 - 150, h / 2 - 95, 300, 190, 16); pen.fill();
  pen.fillStyle = "white";
  pen.font = "bold 24px system-ui";
  pen.fillText(`In the hole in ${shots} ${shots === 1 ? "shot" : "shots"}!`, w / 2, h / 2 - 58);
  pen.font = "16px system-ui";
  pen.fillText("The white ball was really you.", w / 2, h / 2 - 32);
  pen.fillText(`Total: ${totalShots} shots, ${clockText(totalTime)} time`, w / 2, h / 2 + 2);
  pen.font = "bold 20px system-ui";
  const score = speedScore(totalShots, totalTime);
  pen.fillText(`Speed golf score: ${clockText(score)}`, w / 2, h / 2 + 34);
  pen.font = "15px system-ui";
  if (state === "finished") pen.fillText(`Best ever: ${clockText(bestScore)}`, w / 2, h / 2 + 62);
  else pen.fillText(`(time + ${secondsPerShot} seconds per shot)`, w / 2, h / 2 + 62);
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
