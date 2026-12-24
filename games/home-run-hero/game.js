// ===== SETTINGS: change these numbers and see what happens! =====

// How close to perfect your swing must be, in seconds. Bigger = easier!
const homeRunTiming = 0.03;
const tripleTiming = 0.055;
const doubleTiming = 0.085;
const singleTiming = 0.125;
const foulTiming = 0.17;

// How many seconds each pitch takes to reach you. Smaller = faster!
const pitches = [
  { name: "Slow ball", time: 1.5 },
  { name: "Normal pitch", time: 1.15 },
  { name: "Fastball", time: 0.85 },
];
const speedUpPerRun = 0.01; // pitches get this much faster for every run
const strikesForOut = 3;
const outsForGameOver = 3;
const runnerSpeed = 1.7; // bases a runner passes in one second

// ===== THE GAME'S MEMORY =====
// mode is one of: title, windup, pitch, hit, result, over
let mode = "title";
let modeTime = 0; // seconds since this mode started
let score = 0, strikes = 0, outs = 0;
let hitCounts = {};
let runners = []; // each has a spot: 0 = home, 1 = first, 2 = second, 3 = third, 4 = home again
let pitch = pitches[1];
let pitchSeconds = 1;
let windupSeconds = 1;
let swingTime = null; // seconds since you swung, or null if you haven't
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
  score = 0; strikes = 0; outs = 0;
  hitCounts = { "HOME RUN": 0, TRIPLE: 0, DOUBLE: 0, SINGLE: 0 };
  runners = [];
  nextPitch();
}

function nextPitch() {
  pitch = pitches[Math.floor(Math.random() * pitches.length)];
  const faster = Math.max(0.7, 1 - score * speedUpPerRun);
  pitchSeconds = pitch.time * faster;
  windupSeconds = 0.9 + Math.random() * 0.8; // random, so you can't just count
  swingTime = null;
  batterIsRunning = false;
  ball = null;
  flight = null;
  message = ""; smallMessage = "";
  setMode("windup");
}

// ===== SWINGING =====
function pressButton() {
  wakeUpSound();
  if (mode === "title") startGame();
  else if (mode === "over" && modeTime > 0.7) startGame(); // the wait stops accidental restarts
  else if (mode === "pitch" && swingTime === null) swing();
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
  hitCounts[result]++;
  strikes = 0;
  message = result + "!";
  // Early swings go left and late swings go right, like real baseball.
  const side = secondsOff / singleTiming;
  const landX = 400 + side * 170 + (Math.random() - 0.5) * 150;
  const landY = { SINGLE: 218, DOUBLE: 196, TRIPLE: 180, "HOME RUN": 95 }[result];
  const height = { SINGLE: 40, DOUBLE: 90, TRIPLE: 120, "HOME RUN": 150 }[result];
  flight = { fromX: ball.x, fromY: ball.y, landX, landY, height, seconds: 0.7 + bases * 0.25, landed: false };

  runners.push({ spot: 0, goal: 0 });
  for (const runner of runners) runner.goal = Math.min(4, runner.goal + bases);
  batterIsRunning = true;
  setMode("hit");
}

function hitFoul(secondsOff) {
  const side = secondsOff < 0 ? -1 : 1;
  flight = { fromX: ball.x, fromY: ball.y, landX: 400 + side * 520, landY: 200, height: 130, seconds: 0.9, landed: false };
  message = "FOUL BALL";
  if (strikes < strikesForOut - 1) strikes++; // a foul can't be your last strike
  setMode("hit");
}

function addStrike() {
  strikes++;
  message = "STRIKE " + strikes + "!";
  if (swingTime === null) smallMessage = "You have to swing!";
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
  moveSparks(seconds);

  if (mode === "windup" && modeTime >= windupSeconds) setMode("pitch");
  if (mode === "pitch") updatePitch();
  if (mode === "hit") updateHit(seconds);
  if (mode === "result" && modeTime > 1.3) finishResult();
}

function updatePitch() {
  ball = findPitchedBall(modeTime / pitchSeconds);
  // Wait until even the latest foul swing is impossible.
  if (modeTime > pitchSeconds + foulTiming + 0.03) addStrike();
}

// progress is 0 at the pitcher's hand and 1 at the plate.
function findPitchedBall(progress) {
  if (progress > 1) {
    const past = progress - 1;
    return { x: 400, y: 335 + past * 130, size: 21 + past * 25 };
  }
  // Far things look small and seem slow. This makes the ball rush at you at the end.
  const farAway = 1 / 7;
  const looks = 1 / (1 + 6 * (1 - progress));
  const close = (looks - farAway) / (1 - farAway);
  const arc = Math.sin(progress * Math.PI) * 18;
  return { x: 418 - 18 * close, y: 205 + 130 * close - arc, size: 4 + 17 * close };
}

function updateHit(seconds) {
  const progress = Math.min(1, modeTime / flight.seconds);
  const away = 1 - (1 - progress) * (1 - progress); // fast at first, then slower
  ball = {
    x: flight.fromX + (flight.landX - flight.fromX) * away,
    y: flight.fromY + (flight.landY - flight.fromY) * away - Math.sin(progress * Math.PI) * flight.height,
    size: 21 - 16 * away,
  };
  if (progress === 1 && !flight.landed) {
    flight.landed = true;
    if (message === "HOME RUN!") { makeFireworks(); playCheer(); }
  }
  moveRunners(seconds);
  const everyoneSafe = runners.every((runner) => runner.spot === runner.goal);
  if (everyoneSafe && modeTime > flight.seconds + 0.9) nextPitch();
}

function moveRunners(seconds) {
  for (const runner of runners) {
    runner.spot = Math.min(runner.goal, runner.spot + runnerSpeed * seconds);
    if (runner.spot === 4) { score++; playRun(); }
  }
  runners = runners.filter((runner) => runner.spot < 4); // home runners leave the field
}

function finishResult() {
  if (outs < outsForGameOver) { nextPitch(); return; }
  saveBest();
  setMode("over");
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
function playSwoosh() { beep(350, 90, 0.2, "sine"); }
function playRun() { beep(660, 990, 0.18, "triangle"); }
function playCheer() { [523, 659, 784, 1047].forEach((note, i) => beep(note, note, 0.25, "triangle", i * 0.12)); }

// ===== CONTROLS =====
window.addEventListener("keydown", (event) => {
  if (event.key !== " " && event.key !== "Enter") return;
  event.preventDefault(); // don't scroll the page
  if (!event.repeat) pressButton(); // holding the key down doesn't count
});
canvas.addEventListener("pointerdown", pressButton);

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
