// Everything that paints the picture. The rules of the game are in game.js.

// ===== COLORS: change these to make it your team! =====
const teamColor = "#e63946";
const teamHatColor = "#1d3557";
const otherTeamColor = "#457b9d";
const otherHatColor = "#1b263b";
const skinColor = "#e0a878";
const dirtColor = "#c98d5b";

const canvas = document.getElementById("game");
let pen = canvas.getContext("2d"); // we draw with this

// The game thinks the screen is 800 by 500. Sharpness 2 paints 2 tiny dots
// for each one, so edges look crisp.
const gameWidth = 800, gameHeight = 500;
const sharpness = 2;
canvas.width = gameWidth * sharpness;
canvas.height = gameHeight * sharpness;

// Where the bases are on the screen: home, first, second, third, home.
const baseSpots = [
  { x: 400, y: 435 }, { x: 620, y: 290 }, { x: 400, y: 222 }, { x: 180, y: 290 }, { x: 400, y: 435 },
];

// ===== DRAWING HELPERS =====
function box(color, x, y, width, height) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}
function oval(color, x, y, wide, tall) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fill();
}
function circle(color, x, y, size) { oval(color, x, y, size, size); }
function halfCircle(color, x, y, size) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, size, Math.PI, 0);
  pen.fill();
}
function shape(color, points) {
  pen.fillStyle = color;
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.fill();
}
function line(color, width, points) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.stroke();
}
function words(text, x, y, size, color = "white", align = "center") {
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.lineJoin = "round";
  pen.lineWidth = size / 6;
  pen.strokeStyle = "#0b1d38"; // a dark edge keeps words easy to read
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
// Looks random, but gives the same answer every time, so nothing flickers.
function steadyRandom(number) {
  const big = Math.sin(number * 127.1) * 43758.5;
  return big - Math.floor(big);
}

function draw() {
  pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
  if (isOutfieldMode()) { drawOutfield(); return; }
  if (mode === "hit" && modeTime < 0.18) shakeScreen();
  drawStadium();
  paintOnce("batting field", paintBattingField);
  drawFielders();
  drawPitcher();
  for (const runner of runners) drawRunner(runner);
  // A hit ball flies away behind the batter; a pitched ball comes in front.
  if (mode === "hit") drawHitBall();
  drawHitCircle();
  if (!batterIsRunning) drawBatter();
  if (mode === "pitch") { drawPitchShadow(); drawTrail(); drawBall(); }
  drawCatcher();
  if (mode === "hit" && modeTime < 0.15) drawBonk();
  drawSparks();
  drawScoreboard();
  drawMessages();
}

// ===== EFFECTS =====
function shakeScreen() {
  const strength = (0.18 - modeTime) * 30;
  pen.translate(-12, -7.5); // zoom in a tiny bit so the shaking never shows an edge
  pen.scale(1.03, 1.03);
  pen.translate(Math.sin(modeTime * 130) * strength, Math.cos(modeTime * 110) * strength);
}
function drawSparks() {
  for (const spark of sparks) {
    pen.globalAlpha = Math.min(1, spark.life * 3);
    if (spark.paper) { // confetti flips as it falls
      box(spark.color, spark.x, spark.y, 6, 5 * Math.sin(spark.life * 9 + spark.x));
    } else {
      circle(spark.color, spark.x, spark.y, 3);
      circle("rgba(255,255,255,0.6)", spark.x, spark.y, 1.2);
    }
  }
  pen.globalAlpha = 1;
}

// ===== THE BALL =====
function drawBall() {
  if (!ball) return;
  const { x, y, size } = ball;
  const paint = pen.createRadialGradient(x - size * 0.35, y - size * 0.4, size * 0.1, x, y, size);
  paint.addColorStop(0, "white");
  paint.addColorStop(0.65, "#f1f0ea");
  paint.addColorStop(1, "#a9adb3");
  circle(paint, x, y, size);
  pen.save(); // the red stitches spin
  pen.translate(x, y);
  pen.rotate(modeTime * 14);
  for (const side of [-1, 1]) drawStitches(side, size);
  pen.restore();
}
function drawStitches(side, size) {
  const middle = side === 1 ? 0 : Math.PI;
  pen.strokeStyle = "#d62828";
  pen.lineWidth = Math.max(0.8, size / 14);
  pen.beginPath();
  pen.arc(-side * size * 1.2, 0, size, middle - 0.6, middle + 0.6);
  pen.stroke();
  if (size < 8) return; // too small to see the little threads
  for (let i = -3; i <= 3; i++) {
    const angle = middle + i * 0.17;
    const inside = size * 0.88, outside = size * 1.12;
    line("#d62828", size / 20, [
      [-side * size * 1.2 + Math.cos(angle) * inside, Math.sin(angle) * inside],
      [-side * size * 1.2 + Math.cos(angle + 0.06) * outside, Math.sin(angle + 0.06) * outside],
    ]);
  }
}
// The shadow on the ground helps you see how close the ball is.
function drawPitchShadow() {
  if (!ball) return;
  const close = keepBetween((ball.size - 4) / 17, 0, 1);
  oval("rgba(0,0,0,0.28)", ball.x, 262 + 178 * close, ball.size * 0.9, ball.size * 0.28);
}

// Colored dots show the path. Each kind of pitch has its own color.
function drawTrail() {
  for (let i = 6; i >= 1; i--) {
    const progress = (modeTime - i * 0.025) / pitchSeconds;
    if (progress <= 0) continue;
    const spot = findPitchedBall(progress);
    pen.globalAlpha = 0.5 - i * 0.07;
    circle(pitch.color, spot.x, spot.y, spot.size * 0.8);
  }
  pen.globalAlpha = 1;
}

function drawHitBall() {
  const part = Math.min(1, modeTime / flight.seconds);
  if (part < 1 && !flight.homeRun) { // the shadow on the grass
    const groundY = flight.fromY + 80 + (flight.landY - flight.fromY - 80) * (1 - (1 - part) ** 2);
    oval("rgba(0,0,0,0.25)", ball.x, groundY, ball.size, ball.size / 3);
  }
  drawBall();
}

// The yellow circle shows the perfect spot. A perfect ball fills it exactly.
function drawHitCircle() {
  if (mode !== "windup" && mode !== "pitch") return;
  const pulse = 0.5 + Math.sin(clock() * 6) * 0.5;
  circle("rgba(255,224,102,0.12)", 400, 335, 24);
  pen.strokeStyle = "rgba(255,224,102," + (0.15 + pulse * 0.25) + ")";
  pen.lineWidth = 9;
  pen.beginPath();
  pen.arc(400, 335, 25, 0, Math.PI * 2);
  pen.stroke();
  pen.strokeStyle = "#ffe066";
  pen.lineWidth = 4;
  pen.beginPath();
  pen.arc(400, 335, 24, 0, Math.PI * 2);
  pen.stroke();
}

// A star burst where the bat meets the ball.
function drawBonk() {
  const points = [];
  for (let i = 0; i < 16; i++) {
    const far = i % 2 ? 22 : 50;
    points.push([400 + Math.cos(i * Math.PI / 8) * far, 335 + Math.sin(i * Math.PI / 8) * far]);
  }
  shape("#ffe066", points);
  circle("white", 400, 335, 16);
}

// ===== WORDS =====
function drawScoreboard() {
  paintOnce("scoreboard", paintScoreboard);
  drawScoreAndInning();
  drawLights("Strikes", 180, strikes, strikesForOut, "#ffd166");
  drawLights("Outs", 370, outs, outsToSwitch, "#ff5d5d");
  drawLittleBases(590, 21, runners.map((runner) => Math.round(runner.start + runProgress)));
}
function drawScoreAndInning() {
  words("You " + score + "  Them " + theirTotal, 14, 28, 19, "#ffe066", "left");
  words("Inning " + inning + " of " + inningsInGame, 788, 28, 19, "white", "right");
}
function paintScoreboard() {
  box(fade(0, 42, "#1c3761", "#0a1730"), 0, 0, 800, 42);
  for (let x = 4; x < 800; x += 5) for (let y = 4; y < 38; y += 5) circle("rgba(255,255,255,0.05)", x, y, 1);
  box(fade(38, 43, "#ffe9a8", "#c98f00"), 0, 39, 800, 3);
  for (let x = 10; x < 800; x += 26) circle("#fff8dc", x, 40.5, 1.3);
  box("rgba(0,0,0,0.3)", 0, 42, 800, 3);
}
// A light bulb that is on or off.
function drawBulb(color, isOn, x, y) {
  circle("#050d1c", x, y, 10);
  if (isOn) circle(color + "55", x, y, 13);
  circle(isOn ? color : "#2f4263", x, y, 8);
  oval("rgba(255,255,255," + (isOn ? 0.7 : 0.2) + ")", x - 2.5, y - 3, 3, 2);
}
// A sign with round corners and a gold edge.
function panel(color, x, y, width, height) {
  pen.beginPath();
  if (pen.roundRect) pen.roundRect(x, y, width, height, 16);
  else pen.rect(x, y, width, height); // older phones get square corners
  pen.fillStyle = color;
  pen.fill();
  pen.lineWidth = 3;
  pen.strokeStyle = "#ffd166";
  pen.stroke();
}
function drawLights(name, x, lit, total, color) {
  words(name, x, 28, 18, "white", "left");
  for (let i = 0; i < total; i++) drawBulb(color, i < lit, x + 85 + i * 24, 21);
}
// Three little diamonds light up when a runner is on that base.
function drawLittleBases(x, y, takenBases) {
  const spots = [[1, 18, 5], [2, 0, -8], [3, -18, 5]];
  for (const [base, sideX, sideY] of spots) {
    const taken = takenBases.includes(base);
    const bx = x + sideX, by = y + sideY;
    shape(taken ? "#80ffdb" : "#3d4f6e", [[bx - 9, by], [bx, by - 9], [bx + 9, by], [bx, by + 9]]);
  }
}

function drawMessages() {
  if (isBatting()) drawBattingHelp();
  if (mode === "title") drawTitle();
  else if (mode === "toField") {
    drawSwitchSign(outsToSwitch + " OUTS!", "Grab your glove! Time to play the outfield.", "Make " + throwsToSwitch + " perfect throws to bat again");
  }
  else if (message) {
    words(message, 400, 120, message === "HOME RUN!" ? 68 : 54, "#ffe066");
    if (smallMessage) box("rgba(11, 29, 56, 0.85)", 170, 136, 460, 32); // covers the fence signs
    words(smallMessage, 400, 158, 22);
    if (swingTime !== null || mode === "result") words(pitch.name, 785, 485, 22, pitch.color, "right");
    if (mode === "hit" && !flight.foul) drawRunHelp();
  }
}

function drawBattingHelp() {
  if (swingTime !== null) return; // already swung
  let text = "HOLD Space or the screen (tap fast to bunt)";
  if (isBunting) text = "Ready to bunt!";
  else if (holdTime !== null && holdTime >= quickTap) text = "LET GO when the ball fills the circle!";
  words(text, 400, 72, 24, "#80ffdb");
}

// The bar shrinks as the ball comes back. Be on a base before it's empty!
function drawRunHelp() {
  const text = isRunHeld() ? "Running! Let go to stop at a base" : "HOLD A (or hold the screen) TO RUN!";
  words(text, 400, 345, 27, isRunHeld() ? "white" : "#80ffdb");
  if (flight.homeRun) return;
  const left = keepBetween(1 - modeTime / flight.backSeconds, 0, 1);
  box("#0b1d38", 277, 360, 246, 22);
  box(left > 0.35 ? "#06d6a0" : "#ff5d5d", 280, 363, 240 * left, 16);
  words("Ball coming back!", 400, 377, 14);
}

function drawTitle() {
  panel("rgba(11, 29, 56, 0.85)", 60, 75, 680, 360);
  words("⚾ LIL TANK HITTER ⚾", 400, 130, 44, "#ffe066");
  words(inningsInGame + " innings. Most runs wins!   Best: " + best, 400, 168, 23);
  drawMenuCard(80, "#e63946", "1. BAT", ["Hold Space or the screen, then let", "go when the ball fills the circle", "Tap really fast to bunt", "Hold A or the screen to run"], "3 outs = go to outfield");
  drawMenuCard(410, "#2a9d5b", "2. OUTFIELD", ["Catch when the ball fills", "the yellow circle: S or tap", "Aim with the mouse, D to throw", "On a phone, tap the target"], "3 perfect throws = bat!");
  words("Press Space or tap to play!", 400, 466, 30, "#80ffdb");
}
function drawMenuCard(x, color, name, lines, howToStart) {
  panel(color, x, 185, 310, 235);
  words(name, x + 155, 228, 36);
  lines.forEach((text, i) => words(text, x + 155, 262 + i * 28, 18));
  words(howToStart, x + 155, 402, 23, "#ffe066");
}

// The sign between batting and playing the outfield.
function drawSwitchSign(title, firstLine, secondLine) {
  panel("rgba(11, 29, 56, 0.9)", 110, 130, 580, 240);
  words(title, 400, 190, 46, "#ffe066");
  words(firstLine, 400, 240, 25);
  words(secondLine, 400, 278, 23, "#ffd166");
  words("Press Space or tap to go!", 400, 340, 27, "#80ffdb");
}

function drawGameOver() {
  panel("rgba(11, 29, 56, 0.9)", 150, 75, 500, 350);
  let title = "TIE GAME!";
  if (score > theirTotal) title = "YOU WIN!";
  if (score < theirTotal) title = "THEY WIN!";
  words(title, 400, 132, 50, "#ffe066");
  words("You " + score + "   Them " + theirTotal, 400, 185, 34, "#80ffdb");
  words("Your best ever: " + best + (best === 1 ? " run" : " runs"), 400, 226, 21);
  words("Outs you made: " + outsMade, 400, 272, 21);
  words("Home runs: " + hitCounts["HOME RUN"] + "   Triples: " + hitCounts.TRIPLE, 400, 310, 21);
  words("Doubles: " + hitCounts.DOUBLE + "   Singles: " + hitCounts.SINGLE, 400, 342, 21);
  words("Press Space or tap for the menu", 400, 400, 25, "#80ffdb");
}
