// The outfield game: catch the fly ball, then throw out the runner.

// ===== OUTFIELD SETTINGS: change these numbers and see what happens! =====
const catchTiming = 0.14; // how close to perfect your catch must be, in seconds. Bigger = easier!
const perfectCatchTiming = 0.05;
const targetSize = 32; // how big the throwing target is. Bigger = easier!
const fingerHelp = 18; // fingers are bigger than a mouse, so taps get a bit extra
const targetSway = 38; // how far the target slides side to side
const throwSeconds = 0.5; // how long your throw takes to get there
const runnerSeconds = 2.7; // how long the runner takes to reach the next base
const throwsToSwitch = 3; // after this many perfect throws you bat again
const theirRunsForGameOver = 3; // in one inning

// ===== THE OUTFIELD'S MEMORY =====
// The outfield modes are: fly, aim, throw, fieldDone, toBat, fieldOver
const outfieldModes = ["fly", "aim", "throw", "fieldDone", "toBat", "fieldOver"];
let outsMade = 0; // in the whole game
let perfectThrows = 0, theirRuns = 0; // in this inning
let theirRunners = []; // each has a base (1, 2 or 3) and running (true or false)
let runTime = 0, runNeeds = 1; // seconds run so far, and seconds needed
let flySeconds = 2;
let gloveX = 400; // where the ball comes down
const gloveY = 320;
let triedToCatch = false;
let fieldPlayWasGood = false;
let aimSpot = { x: 400, y: 260 };
let throwFrom = null, throwTo = null, throwIsGood = false;

// Seen from the outfield, home is far away and first base is on the LEFT.
const farBases = [
  { x: 400, y: 212 }, { x: 215, y: 246 }, { x: 400, y: 288 }, { x: 585, y: 246 }, { x: 400, y: 212 },
];

function isOutfieldMode() { return outfieldModes.includes(mode); }

function startOutfield() {
  perfectThrows = 0;
  theirRuns = 0;
  theirRunners = [];
  nextFlyBall();
}

function nextFlyBall() {
  // There is always somebody to throw out.
  if (theirRunners.length === 0) theirRunners.push({ base: 1 + Math.floor(Math.random() * 3), running: false });
  const faster = Math.max(0.65, 1 - outsMade * 0.015);
  flySeconds = (1.7 + Math.random() * 0.9) * faster;
  runNeeds = runnerSeconds * faster;
  runTime = 0;
  gloveX = 230 + Math.random() * 340;
  triedToCatch = false;
  message = ""; smallMessage = "";
  playCrack();
  setMode("fly");
}

// ===== CATCHING =====
function tryCatch() {
  if (mode !== "fly" || triedToCatch) return; // you only get one try
  triedToCatch = true;
  const secondsOff = modeTime - flySeconds; // below 0 = early, above 0 = late
  if (Math.abs(secondsOff) > catchTiming) {
    smallMessage = secondsOff < 0 ? "Too early!" : "Too late!";
    playSwoosh();
    return;
  }
  const perfect = Math.abs(secondsOff) <= perfectCatchTiming;
  if (perfect) runNeeds += 0.4; // a perfect catch gives you more time to throw
  outsMade++; // the batter is out!
  playCatch();
  findLeadRunner().running = true; // the front runner sees a chance and goes
  startAiming(perfect ? "PERFECT CATCH!" : "CAUGHT IT!");
}

function dropBall() {
  // Nobody caught it, so the batter runs too and everyone moves up.
  theirRunners.push({ base: 0, running: false });
  for (const runner of theirRunners) runner.running = true;
  startAiming("DROPPED IT!");
}

function startAiming(bigWords) {
  message = bigWords;
  smallMessage = "Quick! Throw it to the target!";
  setMode("aim");
}

// The runner in front is the one closest to scoring.
function findLeadRunner() {
  return theirRunners.reduce((a, b) => (b.base > a.base ? b : a));
}

// ===== THROWING =====
function findTarget() {
  const base = farBases[findLeadRunner().base + 1];
  return { x: base.x + Math.sin(runTime * 3) * targetSway, y: base.y - 14 };
}

function throwBall(extraRoom) {
  // The short wait stops one long tap from catching AND throwing.
  if (mode !== "aim" || modeTime < 0.25) return;
  const target = findTarget();
  const howFarOff = Math.hypot(aimSpot.x - target.x, aimSpot.y - target.y);
  throwIsGood = howFarOff <= targetSize + extraRoom;
  throwFrom = { x: gloveX + 30, y: 390 };
  throwTo = { x: aimSpot.x, y: aimSpot.y };
  playSwoosh();
  setMode("throw");
}

function finishFieldPlay(runnerIsOut, bigWords, smallWords) {
  if (runnerIsOut) {
    const lead = findLeadRunner();
    theirRunners = theirRunners.filter((runner) => runner !== lead);
    outsMade++;
    perfectThrows++;
    playCheer();
  }
  for (const runner of theirRunners) {
    if (runner.running) runner.base++;
    runner.running = false;
  }
  const scored = theirRunners.filter((runner) => runner.base === 4).length;
  theirRunners = theirRunners.filter((runner) => runner.base < 4);
  theirRuns += scored;
  if (!runnerIsOut) playOut();
  fieldPlayWasGood = runnerIsOut;
  message = bigWords;
  smallMessage = scored > 0 ? "They scored a run!" : smallWords;
  setMode("fieldDone");
}

// ===== UPDATE =====
function updateOutfield(seconds) {
  if (mode === "fly") {
    ball = findFlyBall(modeTime / flySeconds);
    if (modeTime > flySeconds + catchTiming + 0.02) dropBall();
  } else if (mode === "aim") {
    runTime += seconds;
    ball = { x: gloveX + 30, y: 395, size: 11 };
    if (runTime >= runNeeds) finishFieldPlay(false, "SAFE!", "Throw sooner next time");
  } else if (mode === "throw") {
    updateThrow(seconds);
  } else if (mode === "fieldDone" && modeTime > 1.5) {
    finishFieldTurn();
  }
}

// Decide what comes next: game over, back to batting, or another fly ball.
function finishFieldTurn() {
  if (theirRuns >= theirRunsForGameOver) {
    saveBest();
    setMode("fieldOver");
  } else if (perfectThrows >= throwsToSwitch) {
    setMode("toBat");
  } else {
    nextFlyBall();
  }
}

// progress is 0 at the bat and 1 at your glove.
function findFlyBall(progress) {
  const looks = 1 / (1 + 6 * (1 - Math.min(1, progress)));
  const close = (looks - 1 / 7) / (6 / 7); // rushes at you near the end, like a pitch
  const past = Math.max(0, progress - 1);
  const up = Math.sin(Math.min(1, progress) * Math.PI) * 130; // up high, then down
  return {
    x: 400 + (gloveX - 400) * close,
    y: 200 + (gloveY - 200) * close - up + past * 500,
    size: 3 + 21 * close,
  };
}

function updateThrow(seconds) {
  runTime += seconds;
  const part = Math.min(1, modeTime / throwSeconds);
  ball = {
    x: throwFrom.x + (throwTo.x - throwFrom.x) * part,
    y: throwFrom.y + (throwTo.y - throwFrom.y) * part - Math.sin(part * Math.PI) * 35,
    size: 11 - 6 * part,
  };
  if (runTime >= runNeeds) finishFieldPlay(false, "SAFE!", "So close! Throw a bit sooner");
  else if (part === 1 && throwIsGood) finishFieldPlay(true, "PERFECT THROW!", "The runner is out!");
  else if (part === 1) finishFieldPlay(false, "WILD THROW!", "Aim right at the target");
}

function playCatch() { beep(200, 80, 0.12, "square"); }

// ===== DRAW =====
function drawOutfield() {
  drawStadium();
  drawFarField();
  const lead = theirRunners.length ? findLeadRunner() : null;
  for (const runner of theirRunners) drawTheirRunner(runner);
  if ((mode === "aim" || mode === "throw") && lead) drawTarget();
  drawYouInTheField();
  if (mode === "fly") drawGloveCircle();
  if (mode === "fly" || mode === "aim" || mode === "throw") drawBall();
  if (mode === "aim") drawAim();
  for (const spark of sparks) circle(spark.color, spark.x, spark.y, 3);
  drawOutfieldScoreboard();
  drawOutfieldMessages();
}

function drawFarField() {
  // The wall and net behind home plate cover up the fence.
  box("#1d3557", 0, 134, 800, 50);
  box("#ffd166", 0, 132, 800, 4);
  for (const x of [150, 650]) { // the dugouts, where the teams sit
    box("#0b1d38", x - 80, 148, 160, 36);
    for (let i = 0; i < 6; i++) circle(i % 2 ? teamHatColor : skinColor, x - 60 + i * 24, 172, 5);
  }
  for (let x = 330; x <= 470; x += 10) line("rgba(255,255,255,0.3)", 1, [[x, 136], [x, 184]]);
  for (let y = 142; y <= 184; y += 10) line("rgba(255,255,255,0.3)", 1, [[330, y], [470, y]]);

  box("#40a35a", 0, 184, 800, 316);
  for (let i = 0; i < 5; i++) box("#4ab366", 0, 192 + i * i * 14 + i * 14, 800, 9 + i * 9);
  for (let i = 0; i < 90; i++) {
    const x = steadyRandom(i) * 800, y = 315 + steadyRandom(i + 500) * 185;
    line("#2f8a48", 2, [[x - 3, y - 7], [x, y], [x + 4, y - 7]]);
  }
  shape(dirtColor, [[400, 200], [150, 246], [400, 308], [650, 246]]);
  shape("#4ab366", [[400, 219], [275, 247], [400, 275], [525, 247]]);
  oval(dirtColor, 400, 212, 48, 10);
  oval(dirtColor, 400, 246, 26, 6); // the pitcher's mound
  line("white", 2, [[400, 212], [0, 285]]);
  line("white", 2, [[400, 212], [800, 285]]);
  for (const base of farBases.slice(0, 4)) {
    shape("white", [[base.x - 9, base.y], [base.x, base.y - 4], [base.x + 9, base.y], [base.x, base.y + 4]]);
  }
  // Your teammates. In this game YOU are on the red team in the field.
  const teammate = { shirt: teamColor, hat: teamHatColor, glove: true };
  for (const [x, y, size] of [[400, 247, 0.55], [240, 242, 0.6], [350, 280, 0.65], [560, 242, 0.6], [400, 206, 0.5]]) {
    drawPerson(x, y, size, teammate);
  }
}

function drawTheirRunner(runner) {
  const from = farBases[runner.base], to = farBases[Math.min(4, runner.base + 1)];
  const part = runner.running ? Math.min(1, runTime / runNeeds) : 0;
  const x = from.x + (to.x - from.x) * part;
  const y = from.y + (to.y - from.y) * part;
  drawPerson(x, y, 0.6 + (y - 212) / 250, { shirt: otherTeamColor, hat: otherHatColor }, part ? runTime * 16 : 0);
}

function drawTarget() {
  const target = findTarget();
  const colors = ["#ff3b3b", "white", "#ff3b3b"];
  pen.globalAlpha = 0.75;
  colors.forEach((color, i) => circle(color, target.x, target.y, targetSize * (1 - i / 3)));
  pen.globalAlpha = 1;
}

// The cross shows where your throw will go.
function drawAim() {
  const { x, y } = aimSpot;
  for (const [color, wide] of [["#0b1d38", 6], ["#80ffdb", 3]]) {
    line(color, wide, [[x - 14, y], [x + 14, y]]);
    line(color, wide, [[x, y - 14], [x, y + 14]]);
  }
}

function drawGloveCircle() {
  pen.strokeStyle = "#ffe066";
  pen.lineWidth = 4;
  pen.beginPath();
  pen.arc(gloveX, gloveY, 27, 0, Math.PI * 2);
  pen.stroke();
}

// You, seen from behind, running to where the ball comes down.
function drawYouInTheField() {
  const running = mode === "fly" ? Math.min(1, modeTime / (flySeconds * 0.6)) : 1;
  const x = 400 + (gloveX - 400) * running - 20;
  const stride = mode === "fly" && running < 1 ? Math.sin(modeTime * 16) * 9 : 0;
  oval("rgba(0,0,0,0.25)", x, 494, 42, 7);
  for (const side of [-1, 1]) {
    line("#f1f3f5", 15, [[x + side * 14, 480 + side * stride], [x + side * 8, 448]]);
    line("#222", 9, [[x + side * 14 - 3, 491 + side * stride], [x + side * 14 + 4, 491 + side * stride]]);
  }
  shape(teamColor, [[x - 24, 398], [x + 24, 398], [x + 17, 452], [x - 17, 452]]);
  box("#222", x - 17, 448, 34, 5);
  words("7", x, 437, 27);
  line(teamColor, 11, [[x - 20, 404], [x - 30, 428]]);
  circle(skinColor, x - 31, 434, 6);
  // The glove is up for catching, and down when you are throwing.
  const glove = mode === "fly" ? { x: x + 20, y: gloveY + 10 } : { x: x + 46, y: 398 };
  line(teamColor, 11, [[x + 20, 404], [glove.x, glove.y + 18]]);
  circle("#7f4f24", glove.x, glove.y, 24);
  for (let i = -1.5; i <= 1.5; i++) line("#7f4f24", 10, [[glove.x + i * 11, glove.y], [glove.x + i * 14, glove.y - 26]]);
  circle("#a47148", glove.x, glove.y, 14);
  circle(skinColor, x, 380, 16);
  circle(teamHatColor, x, 375, 18);
  line("#ffd166", 2, [[x - 7, 388], [x + 7, 388]]);
}

function drawOutfieldScoreboard() {
  box("#0b1d38", 0, 0, 800, 42);
  box("#ffd166", 0, 40, 800, 2);
  words("Runs: " + score, 20, 29, 22, "#ffe066", "left");
  words("Inning " + inning, 780, 29, 22, "white", "right");
  drawCountLights("Perfect throws", 160, 300, perfectThrows, throwsToSwitch, "#06d6a0");
  drawCountLights("Their runs", 420, 525, theirRuns, theirRunsForGameOver, "#ff5d5d");
}
function drawCountLights(name, x, lightsX, lit, total, color) {
  words(name, x, 28, 18, "white", "left");
  for (let i = 0; i < total; i++) circle(i < lit ? color : "#3d4f6e", lightsX + i * 24, 21, 8);
}

function drawOutfieldMessages() {
  if (mode === "fieldOver") { drawGameOver(); return; }
  if (mode === "toBat") {
    drawSwitchSign(throwsToSwitch + " PERFECT THROWS!", "Great job! Now it's your turn to bat.", "Inning " + (inning + 1));
    return;
  }
  if (message) words(message, 400, 112, 50, "#ffe066");
  if (smallMessage) {
    box("rgba(11, 29, 56, 0.85)", 190, 124, 420, 32);
    words(smallMessage, 400, 147, 22);
  }
  if (mode === "fly" && !triedToCatch) words("Press S (or tap) when the ball fills the circle!", 400, 72, 24, "#80ffdb");
  if (mode === "aim") words("Aim with the mouse, D to throw (or tap the target)", 400, 480, 24, "#80ffdb");
}
