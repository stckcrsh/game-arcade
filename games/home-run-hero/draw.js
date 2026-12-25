// Everything that paints the picture. The rules of the game are in game.js.

// ===== COLORS: change these to make it your team! =====
const teamColor = "#e63946";
const teamHatColor = "#1d3557";
const otherTeamColor = "#457b9d";
const otherHatColor = "#1b263b";
const skinColor = "#e0a878";
const dirtColor = "#c98d5b";

const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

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
  if (isOutfieldMode()) { drawOutfield(); return; }
  drawStadium();
  drawField();
  drawFielders();
  drawPitcher();
  for (const runner of runners) drawRunner(runner);
  // A hit ball flies away behind the batter; a pitched ball comes in front.
  if (mode === "hit") drawHitBall();
  drawHitCircle();
  if (!batterIsRunning) drawBatter();
  if (mode === "pitch") { drawTrail(); drawBall(); }
  drawCatcher();
  if (mode === "hit" && modeTime < 0.15) drawBonk();
  for (const spark of sparks) circle(spark.color, spark.x, spark.y, 3);
  drawScoreboard();
  drawMessages();
}

// ===== THE BALLPARK =====
function drawStadium() {
  const sky = pen.createLinearGradient(0, 40, 0, 90);
  sky.addColorStop(0, "#4aa8f0");
  sky.addColorStop(1, "#cdeafe");
  box(sky, 0, 0, 800, 100);
  for (const [x, y] of [[130, 60], [330, 54], [520, 62], [700, 56]]) {
    oval("white", x, y, 34, 7);
    oval("white", x - 8, y - 5, 17, 8);
  }
  drawLightTower(60);
  drawLightTower(740);
  box("#4a5568", 0, 78, 800, 58);
  for (let row = 0; row < 3; row++) {
    box("#5c677d", 0, 94 + row * 17, 800, 4); // the benches
    for (let seat = 0; seat < 48; seat++) drawFan(row, seat);
  }
  drawFence();
}

function drawLightTower(x) {
  line("#6c757d", 5, [[x, 90], [x, 55]]);
  box("#343a40", x - 24, 44, 48, 18);
  for (let i = 0; i < 8; i++) circle("#fffbe0", x - 18 + (i % 4) * 12, 49 + Math.floor(i / 4) * 8, 3);
}

function drawFan(row, seat) {
  const shirts = ["#ffd166", "#ef476f", "#06d6a0", "#f8f9fa", "#118ab2", "#f3722c"];
  const skins = ["#f2c9a1", "#d59b6a", "#8d5a3a", "#e0a878"];
  const hairs = ["#2b2118", "#6b4423", "#d9a441", "#e63946"];
  const number = row * 50 + seat;
  const pick = (list, extra) => list[Math.floor(steadyRandom(number + extra) * list.length)];
  const bigCheer = (mode === "hit" && flight.homeRun) || mode === "fieldDone";
  const jumping = (mode === "hit" && !flight.foul && flight.landed) || (mode === "fieldDone" && fieldPlayWasGood);
  const hop = jumping ? Math.abs(Math.sin(modeTime * 9 + number)) * (bigCheer ? 7 : 3) : 0;
  const x = seat * 17 + (row % 2) * 8, y = 88 + row * 17 - hop;
  box(pick(shirts, 0.1), x - 5, y + 4, 10, 9);
  if (jumping) line(pick(skins, 0.2), 2, [[x - 7, y - 5], [x - 4, y + 5], [x + 4, y + 5], [x + 7, y - 5]]);
  circle(pick(skins, 0.2), x, y, 4.5);
  halfCircle(pick(hairs, 0.3), x, y - 0.5, 5);
}

function drawFence() {
  box("#1b4332", 0, 134, 800, 36);
  for (let x = 0; x <= 800; x += 80) box("#143728", x, 136, 2, 34);
  box("#ffd166", 0, 132, 800, 4);
  // Made-up signs on the fence.
  const signs = [[120, "HIT IT HERE!"], [280, "GO TEAM"], [520, "HOT DOGS"], [680, "PLAY BALL!"]];
  pen.font = "bold 14px system-ui, sans-serif";
  pen.textAlign = "center";
  for (const [x, text] of signs) {
    box("#f1faee", x - 56, 142, 112, 20);
    pen.fillStyle = "#1d3557";
    pen.fillText(text, x, 157);
  }
  box("#a86b3c", 0, 168, 800, 9); // the dirt strip by the wall
  line("#ffe600", 5, [[8, 172], [8, 62]]); // foul poles
  line("#ffe600", 5, [[792, 172], [792, 62]]);
}

function drawField() {
  box("#40a35a", 0, 176, 800, 324);
  for (let i = 0; i < 5; i++) box("#4ab366", 0, 184 + i * i * 14 + i * 14, 800, 9 + i * 9); // mowed stripes
  for (let i = 0; i < 90; i++) { // little tufts of grass
    const x = steadyRandom(i) * 800, y = 185 + steadyRandom(i + 500) * 310;
    line("#2f8a48", 1.5, [[x - 2, y - 4], [x, y], [x + 3, y - 4]]);
  }
  shape(dirtColor, [[400, 480], [690, 290], [400, 203], [110, 290]]);
  shape("#4ab366", [[400, 385], [555, 290], [400, 236], [245, 290]]);
  oval(dirtColor, 400, 440, 190, 50);
  line("white", 3, [[8, 176], [378, 424]]);
  line("white", 3, [[792, 176], [422, 424]]);
  oval("#b57a4a", 400, 261, 46, 12); // the pitcher's mound
  oval(dirtColor, 400, 258, 42, 10);
  box("white", 390, 257, 20, 3);
  for (let i = 0; i < 60; i++) { // pebbles in the home plate dirt
    const angle = steadyRandom(i) * 7, far = Math.sqrt(steadyRandom(i + 90));
    circle("#b07748", 400 + Math.cos(angle) * far * 180, 440 + Math.sin(angle) * far * 45, 1.5);
  }
  for (const side of [-1, 1]) { // the batter's boxes
    line("rgba(255,255,255,0.8)", 3, [[400 + side * 42, 418], [400 + side * 150, 418],
      [400 + side * 172, 464], [400 + side * 48, 464], [400 + side * 42, 418]]);
  }
  for (const base of baseSpots.slice(1, 4)) {
    shape("#c9c9c9", [[base.x - 12, base.y], [base.x, base.y + 6], [base.x + 12, base.y], [base.x + 12, base.y + 3], [base.x, base.y + 9], [base.x - 12, base.y + 3]]);
    shape("white", [[base.x - 12, base.y], [base.x, base.y - 6], [base.x + 12, base.y], [base.x, base.y + 6]]);
  }
  shape("#c9c9c9", [[378, 438], [400, 450], [422, 438], [422, 441], [400, 454], [378, 441]]);
  shape("white", [[378, 428], [422, 428], [422, 438], [400, 450], [378, 438]]);
}

// ===== PEOPLE =====
// One small person, used for runners, fielders and the pitcher. x, y is at the feet.
function drawPerson(x, y, size, look, step = 0) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  const stride = Math.sin(step) * 8;
  oval("rgba(0,0,0,0.25)", 0, 1, 15, 4);
  drawLeg(-stride - 4, 0);
  drawLeg(stride + 4, 0);
  if (!look.noArms) {
    line(look.shirt, 6, [[-7, -38], [-10, -31]]);
    line(look.shirt, 6, [[7, -38], [10, -31]]);
    line(skinColor, 4, [[-10, -31], [-9 + stride, -23]]);
    line(skinColor, 4, [[10, -31], [9 + stride, -23]]);
    if (look.glove) circle("#7f4f24", -10 + stride, -22, 5);
  }
  box(look.shirt, -8, -42, 16, 22);
  line("rgba(255,255,255,0.7)", 1, [[0, -41], [0, -22]]); // shirt buttons
  box("#222", -8, -22, 16, 3);
  drawFace(look);
  pen.restore();
}
function drawLeg(footX, footY) {
  line("#f1f3f5", 6, [[footX, footY - 8], [0, -20]]);
  line(teamHatColor, 5, [[footX, footY - 7], [footX, footY - 3]]); // socks
  line("#222", 4, [[footX - 1, footY], [footX + 4, footY]]);
}
function drawFace(look) {
  circle(skinColor, 0, -50, 8);
  circle("#222", -3, -49, 1.2);
  circle("#222", 3, -49, 1.2);
  line("#8a4b2a", 1, [[-2, -45], [0, -44.5], [2, -45]]);
  halfCircle(look.hat, 0, -52, 8.5);
  oval(look.hat, 0, -52, 10, 2.5);
}
const runnerLook = { shirt: teamColor, hat: teamHatColor };
const fielderLook = { shirt: otherTeamColor, hat: otherHatColor, glove: true };
const pitcherLook = { shirt: otherTeamColor, hat: otherHatColor, noArms: true };

function findRunnerSpot(runner) {
  const spot = runner.start + runProgress;
  const base = Math.min(3, Math.floor(spot));
  const from = baseSpots[base], to = baseSpots[base + 1];
  const part = spot - base;
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}
function drawRunner(runner) {
  const spot = findRunnerSpot(runner);
  const running = mode === "hit" && isRunHeld();
  drawPerson(spot.x, spot.y, spot.y / 330, runnerLook, running ? modeTime * 16 : 0);
}

function drawFielders() {
  for (const [x, y] of [[665, 268], [480, 224], [320, 224], [135, 268]]) drawPerson(x, y, 0.72, fielderLook);
  const homes = [{ x: 190, y: 205 }, { x: 400, y: 198 }, { x: 610, y: 205 }];
  const chasing = mode === "hit" && !flight.foul;
  // The outfielder closest to where the ball lands runs after it.
  let closest = null;
  if (chasing) {
    const gap = (home) => Math.abs(home.x - flight.landX);
    closest = homes.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  }
  for (const home of homes) {
    let { x, y } = home, part = 0;
    if (home === closest) {
      part = Math.min(1, modeTime / flight.seconds);
      x += (flight.landX - home.x) * part;
      y += (Math.max(186, flight.landY) - home.y) * part;
    }
    drawPerson(x, y, 0.55, fielderLook, part > 0 && part < 1 ? modeTime * 16 : 0);
  }
}

function drawPitcher() {
  const windingUp = mode === "windup" && modeTime > windupSeconds - 0.6;
  const throwing = mode === "pitch" && modeTime < 0.3;
  drawPerson(400, 258, 0.95, pitcherLook, throwing ? 1.3 : 0);
  let hand = [410, 230], glove = [391, 232];
  if (windingUp) { // arm goes back and the leg kicks up
    const part = (modeTime - (windupSeconds - 0.6)) / 0.6;
    hand = [410 + 12 * part, 230 - 34 * part];
    glove = [386, 224];
    line("#f1f3f5", 7, [[398, 240], [386, 238 - 6 * part], [385, 247 - 6 * part]]);
  }
  if (throwing) hand = [418 - modeTime * 30, 205 + modeTime * 110];
  line(otherTeamColor, 6, [[393, 222], [389, 228]]);
  circle("#7f4f24", glove[0], glove[1], 5);
  line(otherTeamColor, 6, [[407, 222], [(407 + hand[0]) / 2, (222 + hand[1]) / 2]]);
  line(skinColor, 4, [[(407 + hand[0]) / 2, (222 + hand[1]) / 2], hand]);
  if (mode === "windup") circle("white", hand[0], hand[1], 4);
}

// The catcher crouches right in front of us, so we only see the top.
function drawCatcher() {
  oval(otherTeamColor, 400, 512, 48, 30);
  line("#222", 5, [[372, 494], [400, 508], [428, 494]]); // straps
  circle(otherHatColor, 400, 478, 17);
  line("#e9ecef", 2, [[386, 478], [414, 478]]);
  line("#e9ecef", 2, [[400, 463], [400, 492]]);
  circle("#7f4f24", 446, 474, 14); // the mitt
  circle("#a47148", 446, 474, 8);
}

// You, seen from behind.
function drawBatter() {
  const x = 285;
  const breathe = Math.sin(performance.now() / 350) * 1.5;
  oval("rgba(0,0,0,0.22)", x, 448, 55, 10);
  for (const side of [-1, 1]) {
    line("#f1f3f5", 22, [[x + side * 25, 425], [x + side * 12, 375]]);
    line(teamColor, 2, [[x + side * 32, 425], [x + side * 21, 382]]); // stripe on the pants
    line(teamHatColor, 17, [[x + side * 25, 426], [x + side * 26, 438]]);
    line("#222", 12, [[x + side * 26 - 4, 446], [x + side * 26 + 7, 446]]);
    line("white", 2, [[x + side * 26 - 6, 451], [x + side * 26 + 9, 451]]);
  }
  shape(teamColor, [[x - 32, 297 + breathe], [x + 32, 297 + breathe], [x + 24, 382], [x - 24, 382]]);
  shape("rgba(0,0,0,0.13)", [[x - 32, 297 + breathe], [x - 18, 297 + breathe], [x - 13, 382], [x - 24, 382]]);
  box("#222", x - 24, 376, 48, 7);
  box("#ffd166", x - 4, 376, 8, 7);
  words("7", x, 356 + breathe, 38);
  box(skinColor, x - 9, 282 + breathe, 18, 14);
  circle(skinColor, x, 268 + breathe, 21);
  circle(teamHatColor, x, 262 + breathe, 24);
  oval("rgba(255,255,255,0.3)", x - 9, 250 + breathe, 7, 4); // shiny helmet
  box(teamHatColor, x, 262 + breathe, 33, 7);
  circle("#142640", x + 16, 274 + breathe, 9); // ear cover
  drawArmsAndBat(x, breathe);
}

function drawArmsAndBat(x, breathe) {
  const ready = -1.9, across = 0.05; // bat angles: pointing up, and pointing over the plate
  let turn = 0; // 0 = ready, 1 = swung
  if (swingTime !== null) {
    if (swingTime < 0.07) turn = swingTime / 0.07;
    else if (swingTime < 0.35) turn = 1;
    else turn = Math.max(0, 1 - (swingTime - 0.35) / 0.3);
  }
  const wiggle = turn === 0 ? Math.sin(performance.now() / 180) * 0.05 : 0;
  const angle = ready + (across - ready) * turn + wiggle;
  const handX = x + 34 + 12 * turn, handY = 308 + 24 * turn + breathe;
  if (swingTime !== null && swingTime < 0.18) { // whoosh mark behind the bat
    pen.strokeStyle = "rgba(255,255,255,0.45)";
    pen.lineWidth = 16;
    pen.beginPath();
    pen.arc(handX, handY, 88, ready, angle);
    pen.stroke();
  }
  line(teamColor, 15, [[x - 24, 305 + breathe], [handX - 14, handY + 6]]);
  line(teamColor, 15, [[x + 24, 305 + breathe], [handX, handY]]);
  pen.save();
  pen.translate(handX, handY);
  pen.rotate(angle);
  circle("#8a5a2b", -8, 0, 6);
  line("#222", 7, [[-6, 0], [22, 0]]); // grip tape
  line("#a86b32", 8, [[24, 0], [48, 0]]);
  line("#c68642", 14, [[54, 0], [100, 0]]);
  line("#e0a868", 3, [[56, -3], [98, -3]]);
  pen.restore();
  circle("white", handX, handY, 9); // batting gloves
  circle(teamColor, handX, handY, 5);
}

// ===== THE BALL =====
function drawBall() {
  if (!ball) return;
  circle("#cfd4da", ball.x, ball.y, ball.size);
  circle("white", ball.x - ball.size * 0.08, ball.y - ball.size * 0.08, ball.size * 0.9);
  pen.save(); // the red stitches spin
  pen.translate(ball.x, ball.y);
  pen.rotate(modeTime * 14);
  pen.strokeStyle = "#d62828";
  pen.lineWidth = Math.max(1, ball.size / 9);
  for (const side of [-1, 1]) {
    pen.beginPath();
    const middle = side === 1 ? 0 : Math.PI;
    pen.arc(-side * ball.size * 1.2, 0, ball.size, middle - 0.6, middle + 0.6);
    pen.stroke();
  }
  pen.restore();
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
  box("#0b1d38", 0, 0, 800, 42);
  box("#ffd166", 0, 40, 800, 2);
  words("Runs: " + score, 20, 29, 22, "#ffe066", "left");
  words("Inning " + inning, 780, 29, 22, "white", "right");
  drawLights("Strikes", 180, strikes, strikesForOut, "#ffd166");
  drawLights("Outs", 370, outs, outsToSwitch, "#ff5d5d");
  drawLittleBases(590, 21, runners.map((runner) => Math.round(runner.start + runProgress)));
}
function drawLights(name, x, lit, total, color) {
  words(name, x, 28, 18, "white", "left");
  for (let i = 0; i < total; i++) circle(i < lit ? color : "#3d4f6e", x + 85 + i * 24, 21, 8);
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
  box("rgba(11, 29, 56, 0.85)", 60, 75, 680, 360);
  words("⚾ LIL TANK HITTER ⚾", 400, 130, 44, "#ffe066");
  words("Best: " + best + (best === 1 ? " run" : " runs"), 400, 168, 23);
  drawMenuCard(80, "#e63946", "1. BAT", ["Swing when the ball fills", "the yellow circle: Space or tap", "HOLD A or the screen to run", "Let go to stop at a base"], "3 outs = go to outfield");
  drawMenuCard(410, "#2a9d5b", "2. OUTFIELD", ["Catch when the ball fills", "the yellow circle: S or tap", "Aim with the mouse, D to throw", "On a phone, tap the target"], "3 perfect throws = bat!");
  words("Press Space or tap to play!", 400, 466, 30, "#80ffdb");
}
function drawMenuCard(x, color, name, lines, howToStart) {
  box(color, x, 185, 310, 235);
  words(name, x + 155, 228, 36);
  lines.forEach((text, i) => words(text, x + 155, 262 + i * 28, 18));
  words(howToStart, x + 155, 402, 23, "#ffe066");
}

// The sign between batting and playing the outfield.
function drawSwitchSign(title, firstLine, secondLine) {
  box("rgba(11, 29, 56, 0.9)", 110, 130, 580, 240);
  words(title, 400, 190, 46, "#ffe066");
  words(firstLine, 400, 240, 25);
  words(secondLine, 400, 278, 23, "#ffd166");
  words("Press Space or tap to go!", 400, 340, 27, "#80ffdb");
}

function drawGameOver() {
  box("rgba(11, 29, 56, 0.9)", 150, 75, 500, 350);
  words("GAME OVER", 400, 128, 44, "#ffe066");
  words("They scored " + theirRunsForGameOver + " runs in one inning", 400, 162, 20);
  words("You scored " + score + (score === 1 ? " run!" : " runs!"), 400, 205, 30, "#80ffdb");
  words("Best ever: " + best, 400, 238, 21);
  words("Innings played: " + inning + "   Outs you made: " + outsMade, 400, 276, 21);
  words("Home runs: " + hitCounts["HOME RUN"] + "   Triples: " + hitCounts.TRIPLE, 400, 310, 21);
  words("Doubles: " + hitCounts.DOUBLE + "   Singles: " + hitCounts.SINGLE, 400, 342, 21);
  words("Press Space or tap for the menu", 400, 400, 25, "#80ffdb");
}
