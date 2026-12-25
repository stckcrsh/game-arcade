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
const theirRunsToSwitch = 3; // if they score this many in one inning, you also bat again

// ===== THE OUTFIELD'S MEMORY =====
// The outfield modes are: fly, aim, throw, fieldDone, toBat, fieldOver
const outfieldModes = ["fly", "aim", "throw", "fieldDone", "toBat", "fieldOver"];
let outsMade = 0; // in the whole game
let perfectThrows = 0, theirRuns = 0; // in this inning
let theirTotal = 0; // their runs in the whole game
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
  puffOfDust(gloveX, gloveY, perfect ? "#ffe066" : "white");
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
  theirTotal += scored;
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

// Decide what comes next: another fly ball, back to batting, or the end of the game.
function finishFieldTurn() {
  const turnIsOver = perfectThrows >= throwsToSwitch || theirRuns >= theirRunsToSwitch;
  if (!turnIsOver) { nextFlyBall(); return; }
  saveBest();
  if (inning < inningsInGame) { setMode("toBat"); return; }
  setMode("fieldOver"); // that was the last inning
  if (score > theirTotal) { makeFireworks(); dropConfetti(); playCheer(); }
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
  paintOnce("far field", paintFarField);
  drawTeammates();
  const lead = theirRunners.length ? findLeadRunner() : null;
  for (const runner of theirRunners) drawTheirRunner(runner);
  if ((mode === "aim" || mode === "throw") && lead) drawTarget();
  drawYouInTheField();
  if (mode === "fly") drawGloveCircle();
  if (mode === "fly" || mode === "aim" || mode === "throw") drawBall();
  if (mode === "aim") drawAim();
  drawWindyGrass();
  drawSparks();
  drawOutfieldScoreboard();
  drawOutfieldMessages();
}

function drawTeammates() {
  // Your teammates. In this game YOU are on the red team in the field.
  const teammate = { shirt: teamColor, hat: teamHatColor, glove: true };
  const spots = [[400, 206, 0.5, 2], [240, 242, 0.6, 3], [560, 242, 0.6, 5], [400, 247, 0.55, 11], [350, 280, 0.65, 4]];
  for (const [x, y, size, number] of spots) {
    drawPerson(x, y, size, { ...teammate, number });
  }
}

function drawTheirRunner(runner) {
  const from = farBases[runner.base], to = farBases[Math.min(4, runner.base + 1)];
  const part = runner.running ? Math.min(1, runTime / runNeeds) : 0;
  const x = from.x + (to.x - from.x) * part;
  const y = from.y + (to.y - from.y) * part;
  drawPerson(x, y, 0.6 + (y - 212) / 250, { shirt: otherTeamColor, hat: otherHatColor, number: 10 + runner.base }, part ? runTime * 16 : 0);
}

function drawTarget() {
  const target = findTarget();
  circle("rgba(255,59,59,0.25)", target.x, target.y, targetSize + 5 + Math.sin(clock() * 9) * 4);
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

function drawOutfieldScoreboard() {
  paintOnce("scoreboard", paintScoreboard);
  drawScoreAndInning();
  drawCountLights("Perfect throws", 190, 330, perfectThrows, throwsToSwitch, "#06d6a0");
  drawCountLights("Their runs", 420, 525, theirRuns, theirRunsToSwitch, "#ff5d5d");
}
function drawCountLights(name, x, lightsX, lit, total, color) {
  words(name, x, 28, 18, "white", "left");
  for (let i = 0; i < total; i++) drawBulb(color, i < lit, lightsX + i * 24, 21);
}

function drawOutfieldMessages() {
  if (mode === "fieldOver") { drawGameOver(); return; }
  if (mode === "toBat") {
    const title = perfectThrows >= throwsToSwitch ? throwsToSwitch + " PERFECT THROWS!" : "THEY SCORED " + theirRuns + "!";
    drawSwitchSign(title, "Now it is your turn to bat.", "Inning " + (inning + 1) + " of " + inningsInGame);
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
