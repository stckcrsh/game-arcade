// ===== SETTINGS: change these numbers and see what happens! =====

// How close to perfect your swing must be, in seconds. Bigger = easier!
const homeRunTiming = 0.03;
const tripleTiming = 0.055;
const doubleTiming = 0.085;
const singleTiming = 0.125;
const foulTiming = 0.17;

// The pitcher's throws. time = seconds to reach you (smaller = faster).
// bendX and bendY = how far the ball bends sideways and up before it comes back.
// late = when it bends. A big number means a sneaky bend at the last moment.
const pitches = [
  { name: "Fastball", time: 0.85, bendX: 0, bendY: -6, late: 1, color: "#ff6b6b" },
  { name: "Curveball", time: 1.4, bendX: -35, bendY: -85, late: 1, color: "#4cc9f0" },
  { name: "Slider", time: 1.05, bendX: 75, bendY: -8, late: 2, color: "#ffd166" },
  { name: "Splitter", time: 1.0, bendX: 0, bendY: -48, late: 5, color: "#c77dff" },
];
const speedUpPerRun = 0.01; // pitches get this much faster for every run
const strikesForOut = 3;
const inningsInGame = 9; // most runs after the last inning wins
const outsToSwitch = 3; // after this many outs you go play the outfield

const buntOutChance = 0.9; // 0.9 means 9 out of 10 bunts are outs
const quickTap = 0.2; // a press shorter than this many seconds is a tap, longer is a hold
const tapsToBunt = 2; // how many quick taps in a row make a bunt
const tapGap = 0.4; // the most seconds allowed between those taps

const runnerSpeed = 1.1; // bases you run in one second
const runTimeLimit = 5; // the most seconds you ever get to run the bases
const homeRunJog = 1.6; // on a home run you go this many times faster
const extraRunTime = 0.7; // spare seconds before the ball gets back. Bigger = easier!
const luckyRunTime = 0.5; // sometimes the fielder is slower, by up to this many seconds

// ===== THE GAME'S MEMORY =====
// mode is one of: title, windup, pitch, hit, result, toField, lobby
// (outfield.js has more modes for the outfield game)
let mode = "title";
let modeTime = 0; // seconds since this mode started
let score = 0, strikes = 0, outs = 0;
let inning = 1; // one inning = you bat, then you play the outfield
let hits = 0; // in the whole game
let runners = []; // each has a start base: 0 = home, 1 = first, 2 = second, 3 = third
let runProgress = 0; // how many bases everyone has run since the hit
let runKeyDown = false, screenHeld = false;
let pitch = pitches[0];
let pitchSeconds = 1;
let windupSeconds = 1;
let swingTime = null; // seconds since you swung, or null if you haven't
let holdTime = null; // seconds you have held the button, or null if you are not holding
let quickTaps = 0, sinceTap = 0;
let isBunting = false;
let batterIsRunning = false;
let ball = null;
let flight = null; // where a hit ball is going
let message = "", smallMessage = "";
let sparks = [];
let best = loadBest();

function loadBest() {
  // Some browsers block saving, so the game must still work without it.
  try { return Number(localStorage.getItem("home-run-hero-best")) || 0; } catch { return 0; }
}
function saveBest() {
  if (score <= best) return;
  best = score;
  try { localStorage.setItem("home-run-hero-best", best); } catch { /* can't save: that's ok */ }
}

function setMode(newMode) {
  mode = newMode;
  modeTime = 0;
}

function startGame() {
  score = 0;
  theirTotal = 0;
  outsMade = 0;
  inning = 1;
  hits = 0;
  startBatting();
}

function startBatting() {
  strikes = 0; outs = 0;
  runners = [];
  nextPitch();
}

function nextPitch() {
  pitch = pitches[Math.floor(Math.random() * pitches.length)];
  const faster = Math.max(0.7, 1 - score * speedUpPerRun);
  pitchSeconds = pitch.time * faster;
  windupSeconds = 0.9 + Math.random() * 0.8; // random, so you can't just count
  swingTime = null;
  holdTime = null;
  quickTaps = 0;
  isBunting = false;
  batterIsRunning = false;
  runProgress = 0;
  ball = null;
  flight = null;
  message = ""; smallMessage = "";
  setMode("windup");
}

function goToMenu() {
  score = 0; theirTotal = 0; inning = 1;
  strikes = 0; outs = 0;
  message = ""; smallMessage = "";
  runners = [];
  batterIsRunning = false;
  swingTime = null;
  holdTime = null;
  isBunting = false;
  setMode("title");
}

// ===== SWINGING =====
function pressButton() {
  wakeUpSound();
  if (mode === "title") startGame();
  if (modeTime < 0.7) return; // the wait stops accidental presses
  if (mode === "toField") startOutfield();
  else if (mode === "toBat") { inning++; startBatting(); }
  else if (online.room && (mode === "lobby" || mode === "fieldOver")) online.press();
  else if (mode === "fieldOver") goToMenu();
}

function isBatting() { return mode === "windup" || mode === "pitch"; }

// Pressing loads up the bat. Letting go swings it!
function pressDown() {
  if (!isBatting()) { pressButton(); return; }
  wakeUpSound();
  if (swingTime === null && !isBunting) holdTime = 0;
}
function letGo() {
  if (holdTime === null || !isBatting()) return;
  const wasQuick = holdTime < quickTap;
  holdTime = null;
  if (wasQuick) countQuickTap();
  else if (mode === "pitch") swing();
}
function countQuickTap() {
  quickTaps = sinceTap <= tapGap ? quickTaps + 1 : 1;
  sinceTap = 0;
  if (quickTaps >= tapsToBunt) isBunting = true; // hold the bat out and wait for the ball
}

// Turn "how far off was the swing?" into what happens.
function judgeSwing(secondsOff) {
  const off = Math.abs(secondsOff);
  if (off <= homeRunTiming) return "HOME RUN";
  if (off <= tripleTiming) return "TRIPLE";
  if (off <= doubleTiming) return "DOUBLE";
  if (off <= singleTiming) return "SINGLE";
  if (off <= foulTiming) return "FOUL";
  return "MISS";
}

function swing() {
  swingTime = 0;
  const secondsOff = modeTime - pitchSeconds; // below 0 = early, above 0 = late
  const result = judgeSwing(secondsOff);
  smallMessage = describeTiming(secondsOff);
  if (result === "MISS") { playSwoosh(); return; } // the ball keeps going to the catcher
  playCrack();
  if (result === "FOUL") hitFoul(secondsOff);
  else hitFair(result, secondsOff);
}

function describeTiming(secondsOff) {
  if (Math.abs(secondsOff) <= homeRunTiming) return "Perfect timing!";
  const howMuch = Math.abs(secondsOff) <= doubleTiming ? "A tiny bit" : "Too";
  return howMuch + (secondsOff < 0 ? " early" : " late");
}

function hitFair(result, secondsOff) {
  const bases = { SINGLE: 1, DOUBLE: 2, TRIPLE: 3, "HOME RUN": 4 }[result];
  hits++;
  strikes = 0;
  message = "HIT!"; // we do not say how big: watch the ball and decide how far to run
  // Early swings go left and late swings go right, like real baseball.
  const side = secondsOff / singleTiming;
  const landX = 400 + side * 170 + (Math.random() - 0.5) * 150;
  const landY = { SINGLE: 218, DOUBLE: 196, TRIPLE: 180, "HOME RUN": 95 }[result];
  const height = { SINGLE: 40, DOUBLE: 90, TRIPLE: 120, "HOME RUN": 150 }[result];
  // A bigger hit takes longer to throw back, so you have time for more bases.
  const throwBack = bases / runnerSpeed + extraRunTime + Math.random() * luckyRunTime;
  const backSeconds = bases === 4 ? runTimeLimit : Math.min(runTimeLimit, throwBack);
  flight = {
    fromX: ball.x, fromY: ball.y, landX, landY, height, seconds: 0.7 + bases * 0.25,
    backSeconds, landed: false, foul: false, homeRun: bases === 4,
  };
  runners.push({ start: 0 });
  runProgress = 0;
  batterIsRunning = true;
  setMode("hit");
}

// A bunt only rolls a little way, so the throw to first is usually faster than you.
function hitBunt() {
  const isOut = Math.random() < buntOutChance;
  const timeToFirst = 1 / runnerSpeed;
  strikes = 0;
  message = "BUNT!";
  smallMessage = "Run to first!";
  playSoftHit();
  flight = {
    fromX: ball.x, fromY: ball.y, landX: 370 + Math.random() * 60, landY: 340, height: 8, seconds: 0.4,
    backSeconds: isOut ? timeToFirst * 0.8 : timeToFirst + 1.2,
    landed: false, foul: false, homeRun: false, bunt: true,
  };
  runners.push({ start: 0 });
  runProgress = 0;
  batterIsRunning = true;
  setMode("hit");
}

function hitFoul(secondsOff) {
  const side = secondsOff < 0 ? -1 : 1;
  flight = {
    fromX: ball.x, fromY: ball.y, landX: 400 + side * 520, landY: 200, height: 130, seconds: 0.9,
    landed: false, foul: true, homeRun: false,
  };
  message = "FOUL BALL";
  if (strikes < strikesForOut - 1) strikes++; // a foul can't be your last strike
  setMode("hit");
}

function addStrike() {
  strikes++;
  message = "STRIKE " + strikes + "!";
  if (swingTime === null) smallMessage = holdTime !== null ? "Let go to swing!" : "Hold, then let go to swing!";
  if (strikes >= strikesForOut) {
    outs++;
    strikes = 0;
    message = "STRIKEOUT!";
  }
  setMode("result");
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function update(seconds) {
  modeTime += seconds;
  if (swingTime !== null) swingTime += seconds;
  if (holdTime !== null) holdTime += seconds;
  sinceTap += seconds;
  moveSparks(seconds);
  if (isOutfieldMode()) updateOutfield(seconds);

  if (mode === "windup" && modeTime >= windupSeconds) setMode("pitch");
  if (mode === "pitch") updatePitch();
  if (mode === "hit") updateHit(seconds);
  if (mode === "result" && modeTime > 1.3) finishResult();
}

function updatePitch() {
  ball = findPitchedBall(modeTime / pitchSeconds);
  if (isBunting && modeTime >= pitchSeconds) { hitBunt(); return; }
  // Wait until even the latest foul swing is impossible.
  if (modeTime > pitchSeconds + foulTiming + 0.03) addStrike();
}

// progress is 0 at the pitcher's hand and 1 at the plate.
function findPitchedBall(progress) {
  if (progress > 1) {
    const past = progress - 1; // keep bending the same way as it flies past
    return { x: 400 - past * pitch.bendX, y: 335 + past * (130 - pitch.bendY), size: 21 + past * 25 };
  }
  // Far things look small and seem slow. This makes the ball rush at you at the end.
  const farAway = 1 / 7;
  const looks = 1 / (1 + 6 * (1 - progress));
  const close = (looks - farAway) / (1 - farAway);
  const bend = findBend(progress);
  return {
    x: 418 - 18 * close + pitch.bendX * bend,
    y: 205 + 130 * close + pitch.bendY * bend,
    size: 4 + 17 * close,
  };
}

// The bend grows from 0 up to 1, then goes back to 0 right at the plate.
// So every pitch ends in the yellow circle, but takes a different path.
function findBend(progress) {
  const top = pitch.late / (pitch.late + 1); // the moment of the biggest bend
  const biggest = top ** pitch.late * (1 - top);
  return (progress ** pitch.late * (1 - progress)) / biggest;
}

function updateHit(seconds) {
  moveHitBall();
  if (flight.foul) {
    if (modeTime > flight.seconds + 0.5) nextPitch();
    return;
  }
  moveRunners(seconds);
  if (runProgress === 4) finishPlay("YOU SCORED!", "All the way around the bases!");
  else if (modeTime >= flight.backSeconds) ballIsBack();
}

function moveHitBall() {
  const progress = Math.min(1, modeTime / flight.seconds);
  const away = 1 - (1 - progress) * (1 - progress); // fast at first, then slower
  ball = {
    x: flight.fromX + (flight.landX - flight.fromX) * away,
    y: flight.fromY + (flight.landY - flight.fromY) * away - Math.sin(progress * Math.PI) * flight.height,
    size: 21 - (flight.bunt ? 10 : 16) * away,
  };
  if (progress === 1 && !flight.landed) {
    flight.landed = true;
    if (flight.homeRun) { makeFireworks(); dropConfetti(); playCheer(); }
  }
  // The fielder throws the ball back to the pitcher.
  const throwPart = findThrowPart();
  if (throwPart > 0) {
    // A bunt gets thrown to first base. Other hits go back to the pitcher.
    const goal = flight.bunt ? { x: 640, y: 262 } : { x: 400, y: 225 };
    ball.x = flight.landX + (goal.x - flight.landX) * throwPart;
    ball.y = flight.landY + (goal.y - flight.landY) * throwPart - Math.sin(throwPart * Math.PI) * 25;
  }
}
// 0 = not thrown yet, 1 = back at the pitcher.
function findThrowPart() {
  if (flight.foul || flight.homeRun) return 0;
  const throwSeconds = flight.bunt ? 0.3 : 0.55;
  return keepBetween((modeTime - (flight.backSeconds - throwSeconds)) / throwSeconds, 0, 1);
}

// ===== RUNNING =====
function isRunHeld() { return runKeyDown || screenHeld; }

function moveRunners(seconds) {
  const step = runnerSpeed * (flight.homeRun ? homeRunJog : 1) * seconds;
  if (isRunHeld()) {
    runProgress = Math.min(4, runProgress + step);
    if (Math.random() < 0.3) kickUpDust();
  } else if (runProgress > 1) {
    // Let go and everyone heads for the nearest base.
    const nearest = Math.round(runProgress);
    runProgress += keepBetween(nearest - runProgress, -step, step);
  }
  scoreRunners();
}

function scoreRunners() {
  const isHome = (runner) => runner.start + runProgress >= 4;
  const homeCount = runners.filter(isHome).length;
  if (homeCount > 0) playRun();
  score += homeCount;
  runners = runners.filter((runner) => !isHome(runner)); // they leave the field
}

// Time is up, or the pitcher has the ball again. Anyone between bases is in trouble!
function ballIsBack() {
  const nearlyThere = 0.1; // sliding in counts as safe
  const reached = Math.floor(runProgress + nearlyThere);
  const isOut = reached === 0 || runProgress - reached > nearlyThere;
  if (isOut) {
    if (reached === 0) runners.pop(); // the batter never got to first base
    else runners.shift(); // the runner in front gets tagged
    outs++;
    playOut();
  }
  runProgress = reached;
  scoreRunners();
  const baseName = ["", "first base", "second base", "third base", "home"][reached];
  if (!isOut) finishPlay("SAFE!", "You made it to " + baseName);
  else if (reached === 0 && flight.bunt) finishPlay("OUT!", "They threw your bunt to first base");
  else if (reached === 0) finishPlay("OUT!", "Hold A or the screen to run to first");
  else finishPlay("TAGGED OUT!", "Let go at a base before the ball gets back");
}

function finishPlay(bigWords, smallWords) {
  for (const runner of runners) runner.start += runProgress;
  runProgress = 0;
  message = bigWords;
  smallMessage = smallWords;
  setMode("result");
}

function finishResult() {
  if (outs < outsToSwitch) { nextPitch(); return; }
  setMode("toField"); // three outs: time to play the outfield!
}

function kickUpDust() {
  for (const runner of runners) {
    const spot = findRunnerSpot(runner);
    sparks.push({ x: spot.x, y: spot.y, color: "#e6c9a8", life: 0.3,
      speedX: (Math.random() - 0.5) * 60, speedY: -30 * Math.random() });
  }
}

// ===== FIREWORKS =====
function makeFireworks() {
  const colors = ["gold", "tomato", "deepskyblue", "white", "hotpink"];
  for (let i = 0; i < 120; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 160;
    sparks.push({
      x: 200 + (i % 3) * 200, y: 85, color: colors[i % colors.length], life: 1.5,
      speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed,
    });
  }
}
function dropConfetti() {
  const colors = [teamColor, "#ffd166", "#4cc9f0", "#80ffdb", "#ff8fab"];
  for (let i = 0; i < 90; i++) {
    sparks.push({
      x: Math.random() * 800, y: 40 - Math.random() * 60, color: colors[i % 5], paper: true,
      life: 2 + Math.random() * 1.5, speedX: (Math.random() - 0.5) * 60, speedY: 20 + Math.random() * 60,
    });
  }
}
function puffOfDust(x, y, color) {
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    sparks.push({ x, y, color, life: 0.4, speedX: Math.cos(angle) * 110, speedY: Math.sin(angle) * 110 });
  }
}
function moveSparks(seconds) {
  for (const spark of sparks) {
    spark.x += spark.speedX * seconds;
    spark.y += spark.speedY * seconds;
    spark.speedY += 90 * seconds; // gravity
    spark.life -= seconds;
  }
  sparks = sparks.filter((spark) => spark.life > 0);
}

// ===== SOUNDS: made by the browser, no sound files needed =====
let speaker = null;
function wakeUpSound() {
  // Browsers only allow sound after a key press or tap.
  const Sound = window.AudioContext || window.webkitAudioContext;
  if (!speaker && Sound) speaker = new Sound();
  if (speaker && speaker.state === "suspended") speaker.resume();
}
function beep(startNote, endNote, length, shape, wait = 0) {
  if (!speaker) return;
  const start = speaker.currentTime + wait;
  const tone = speaker.createOscillator();
  const volume = speaker.createGain();
  tone.type = shape;
  tone.frequency.setValueAtTime(startNote, start);
  tone.frequency.exponentialRampToValueAtTime(endNote, start + length);
  volume.gain.setValueAtTime(0.15, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + length);
  tone.connect(volume).connect(speaker.destination);
  tone.start(start);
  tone.stop(start + length);
}
function playCrack() { beep(1100, 150, 0.09, "square"); }
function playSoftHit() { beep(500, 200, 0.06, "square"); }
function playSwoosh() { beep(350, 90, 0.2, "sine"); }
function playRun() { beep(660, 990, 0.18, "triangle"); }
function playCheer() { [523, 659, 784, 1047].forEach((note, i) => beep(note, note, 0.25, "triangle", i * 0.12)); }

function playOut() { beep(300, 120, 0.35, "sawtooth"); }

// ===== CONTROLS =====
// When you type a room code, those letters should not play the game.
function isTyping(event) { return event.target instanceof Element && event.target.matches("input, button"); }
window.addEventListener("keydown", (event) => {
  if (isTyping(event)) return;
  const key = event.key.toLowerCase();
  if (key === "a") runKeyDown = true;
  if (key === "s" && !event.repeat) pressCatchKey();
  if (key === "d" && !event.repeat) throwBall(0);
  if (event.key !== " " && event.key !== "Enter") return;
  event.preventDefault(); // don't scroll the page
  if (!event.repeat) pressDown(); // a held key sends lots of repeats, so skip those
});
window.addEventListener("keyup", (event) => {
  if (event.key.toLowerCase() === "a") runKeyDown = false;
  if (event.key === " " || event.key === "Enter") letGo();
});
function pressCatchKey() {
  wakeUpSound();
  if (mode === "fly") tryCatch();
  else if (mode !== "pitch") pressButton(); // S also works on the menus
}

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const area = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - area.left) * (gameWidth / area.width),
    y: (event.clientY - area.top) * (gameHeight / area.height),
  };
}
canvas.addEventListener("pointermove", (event) => { aimSpot = findSpot(event); });
canvas.addEventListener("pointerdown", (event) => {
  if (document.activeElement) document.activeElement.blur(); // stop typing in the code box
  aimSpot = findSpot(event);
  screenHeld = true;
  if (mode === "fly") tryCatch();
  else if (mode === "aim") throwBall(event.pointerType === "touch" ? fingerHelp : 0);
  else pressDown();
});
window.addEventListener("pointerup", () => { screenHeld = false; letGo(); });
window.addEventListener("pointercancel", () => { screenHeld = false; holdTime = null; });
// iPhones only turn sound on when a finger lifts up.
canvas.addEventListener("touchend", wakeUpSound);
// Stop the phone's long-press menu from popping up while you hold to run.
canvas.addEventListener("contextmenu", (event) => event.preventDefault());
canvas.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => { runKeyDown = false; screenHeld = false; holdTime = null; });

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
