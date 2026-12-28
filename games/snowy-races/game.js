// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = false;     // 🎄 true = Santa hats, tree lights, candy canes and presents!
const playerSpeed = 300;     // how fast you steer left and right
const startSpeed = 200;      // how fast everyone goes at the start
const topSpeed = 600;        // the fastest you can go without a boost
const speedUp = 18;          // how much faster you get every second
const raceLength = 1500;     // meters from the start to the finish line
const rivalCount = 3;        // how many computer riders race you (0 to 3)
const rivalSkill = 1;        // bigger makes the computer riders faster
const treeCount = 18;        // how many trees are on the mountain
const bumpCount = 6;         // how many snow bumps to jump off
const boostCount = 5;        // how many orange boost pads
const boostPower = 250;      // how much extra speed a boost gives
const boostTime = 2;         // how many seconds a boost lasts
const jumpPower = 7;         // how high a bump throws you (going faster throws you higher!)
const gravity = 16;          // how fast you fall back down
const flipTime = 0.6;        // seconds to do one flip
const spinTime = 0.45;       // seconds to do one spin
const flipPoints = 100;      // points for each flip
const spinPoints = 50;       // points for each spin
const wipeoutTime = 1;       // seconds you stay down after a crash
const snowflakeCount = 80;   // falling snowflakes
const playerSize = 40;
const hillSteepness = 0.3;   // 0 is flat, 1 is super steep
const snowColor = "#f4f9ff";
const skyColor = "#9fd0ff";

// Your rider's look: change these to design your own snowboarder!
const boardColor = "#ff8c1a";
const jacketColor = "#d6336c";
const pantsColor = "#2b3a67";
const hatColor = "#ffd166";
const scarfColor = "#3a86ff";
const hairColor = "#6b3e1f";
const skinColor = "#f1c27d";
const myNumber = 1;          // the number on your race bib (0 to 9)

// ===== SETUP =====
// There are two canvases: "world" for 3D at the back, "game" for words on top.
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words with this
const collectButton = document.getElementById("collect");
const spinButton = document.getElementById("spin");
setUp3D();

// The game keeps track of things in flat "pixel" spots, like a map. 10 pixels is 1 meter.
// pixelsPerStep turns those spots into 3D steps when we draw.
const pixelsPerStep = 40;
const seeAhead = 2800;             // how far down the mountain things can be, in pixels
const finishDist = raceLength * 10;
const screenSpotY = 140;           // where you are on the map. Everything else moves past you.
const placeNames = ["1st", "2nd", "3rd", "4th"];
const placePoints = [500, 300, 200, 100];

const myLook = {
  board: boardColor, jacket: jacketColor, pants: pantsColor, hat: hatColor,
  scarf: scarfColor, hair: hairColor, skin: skinColor, number: myNumber,
};

// Every rider (you and the computer riders) is kept track of the same way.
function makeRider(look, x) {
  return {
    x: x, dist: 0, speed: startSpeed, lean: 0,
    height: 0, upSpeed: 0, airTime: 0,    // jumping
    flipping: false, flipAngle: 0,        // flips (head over heels)
    spinning: false, spinAngle: 0,        // spins (round and round, like a top)
    wipeoutLeft: 0, boostLeft: 0,
    lastBump: null, finished: false, look: look,
    wipeouts: 0, boosts: 0, flips: 0, spins: 0, air: 0, // for the points at the end
  };
}

// mode is "countdown" (3, 2, 1...), "racing", or "finished" (showing your points)
let mode = "countdown";
let countdownLeft = 3;
let raceTime = 0;
let resultsTime = 0;
let results = null;
let player = makeRider(myLook, canvas.width / 2);
let rivals = [];
let popups = [];            // words that pop up, like "BOOST!"
let totalPoints = loadPoints();

// Everything on the mountain is a "thing" with a kind:
// tree (crash!), bump (jump!), boost (go fast!), lump (just snow), or pole (marks the edge).
const things = [];

// Where a rider is on the map. You are always at screenSpotY, and others are above or below you.
function riderY(rider) {
  return screenSpotY + (rider.dist - player.dist);
}

// Put a thing somewhere down the mountain, ahead of you.
function placeThing(thing, startAnywhere) {
  thing.y = startAnywhere
    ? screenSpotY + 300 + Math.random() * seeAhead
    : screenSpotY + seeAhead + Math.random() * 400;
  thing.x = Math.random() * canvas.width;
  if (thing.kind === "pole") thing.x = Math.random() < 0.5 ? -15 : canvas.width + 15;
  thing.size = 25 + Math.random() * 20;
}
function addThings(kind, count) {
  for (let i = 0; i < count; i++) {
    const thing = { kind: kind };
    placeThing(thing, true);
    things.push(thing);
  }
}

function startRace() {
  player = makeRider(myLook, canvas.width / 2);
  rivals = makeRivals();
  things.length = 0;
  addThings("tree", treeCount);
  addThings("bump", bumpCount);
  addThings("boost", boostCount);
  addThings("lump", 40);
  addThings("pole", 14);
  particles = [];
  popups = [];
  results = null;
  collectButton.hidden = true;
  spinButton.hidden = false;
  mode = "countdown";
  countdownLeft = 3;
  raceTime = 0;
}

// ===== SAVING POINTS: kept only in this browser =====
function loadPoints() {
  try { return Number(localStorage.getItem("snowyRacesPoints")) || 0; } catch (e) { return 0; }
}
function savePoints() {
  try { localStorage.setItem("snowyRacesPoints", String(totalPoints)); } catch (e) { /* no saving here */ }
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if ((event.key === " " || event.key === "ArrowUp") && mode === "racing") startFlip(player);
  if (event.key === "ArrowDown" && mode === "racing") startSpin(player);
  if ((event.key === "Enter" || event.key === " ") && mode === "finished" && resultsTime > 1) collectPoints();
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
  if (mode === "racing") startFlip(player); // tapping in the air does a flip
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });
collectButton.addEventListener("click", collectPoints);

// The spin button is for phones. You can steer with one finger and tap it with another.
spinButton.addEventListener("pointerdown", () => { if (mode === "racing") startSpin(player); });
spinButton.addEventListener("pointerup", (event) => event.stopPropagation()); // so your steering finger keeps working
spinButton.addEventListener("mousedown", (event) => event.preventDefault());  // so Space still means flip

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function steerPlayer(seconds) {
  const step = playerSpeed * seconds;
  let move = 0;
  if (keysDown.ArrowLeft) move -= step;
  if (keysDown.ArrowRight) move += step;
  // On a phone, the rider slides toward your finger.
  if (touchSpot) move = keepBetween(touchSpot.x - player.x, -step, step);

  player.x = keepBetween(player.x + move, playerSize / 2, canvas.width - playerSize / 2);
  player.lean = move / step || 0; // -1 is leaning left, 1 is leaning right
}

function popup(text, color) {
  popups.push({ text: text, color: color, life: 1.2 });
}

function inTheAir(rider) {
  return rider.height > 0 || rider.upSpeed > 0;
}

// You can only do one trick at a time, so finish one before you start the next.
function canDoTrick(rider) {
  return inTheAir(rider) && !rider.flipping && !rider.spinning && rider.wipeoutLeft <= 0;
}

function startFlip(rider) {
  if (!canDoTrick(rider)) return;
  rider.flipping = true;
  rider.flipAngle = 0;
}

function startSpin(rider) {
  if (!canDoTrick(rider)) return;
  rider.spinning = true;
  rider.spinAngle = 0;
}

// Is a trick stuck in the middle? A little bit off is okay.
function isHalfway(angle) {
  return angle > 0.7 && angle < Math.PI * 2 - 0.7;
}

function wipeout(rider, words) {
  rider.wipeoutLeft = wipeoutTime;
  rider.speed = startSpeed; // crashing makes you start slow again
  rider.height = 0;
  rider.upSpeed = 0;
  rider.flipping = false;
  rider.spinning = false;
  rider.boostLeft = 0;
  rider.wipeouts += 1;
  spray(rider, 25, 2.5);
  if (rider === player) {
    shake = 0.5;
    popup(words, "crimson");
  }
}

function land(rider) {
  rider.height = 0;
  rider.upSpeed = 0;
  rider.air += rider.airTime;
  // Landing in the middle of a flip means landing on your head!
  // Landing in the middle of a spin means your board is sideways!
  if ((rider.flipping && isHalfway(rider.flipAngle)) || (rider.spinning && isHalfway(rider.spinAngle))) {
    wipeout(rider, "BAD LANDING!");
    return;
  }
  rider.flipping = false;
  rider.spinning = false;
  spray(rider, 12, 1.5);
  if (rider === player) {
    shake = 0.15;
    if (rider.airTime > 1) popup("BIG AIR! " + rider.airTime.toFixed(1) + " s", "#3a86ff");
  }
}

// Gravity pulls you down a little more every moment, so jumps go up then curve down.
function fly(rider, seconds) {
  if (!inTheAir(rider)) return;
  rider.airTime += seconds;
  if (rider.flipping) {
    rider.flipAngle += (Math.PI * 2 / flipTime) * seconds;
    if (rider.flipAngle >= Math.PI * 2) { // a whole flip!
      rider.flipping = false;
      rider.flips += 1;
      rider.boostLeft = Math.max(rider.boostLeft, 0.8); // flips give you a little boost
      if (rider === player) popup("FLIP! +" + flipPoints, "#9b5de5");
    }
  }
  if (rider.spinning) {
    rider.spinAngle += (Math.PI * 2 / spinTime) * seconds; // Math.PI * 2 is one whole turn
    if (rider.spinAngle >= Math.PI * 2) { // all the way around!
      rider.spinning = false;
      rider.spins += 1;
      rider.boostLeft = Math.max(rider.boostLeft, 0.4); // half the boost of a flip
      if (rider === player) popup("SPIN! +" + spinPoints, "#00a8a8");
    }
  }
  rider.upSpeed -= gravity * seconds;
  rider.height += rider.upSpeed * seconds;
  if (rider.height <= 0) land(rider);
}

// Speed goes up bit by bit, jumps up with a boost, and drops after the finish line.
function changeSpeed(rider, seconds, top) {
  if (rider.finished) {
    rider.speed = Math.max(80, rider.speed - 200 * seconds);
  } else if (rider.boostLeft > 0) {
    rider.boostLeft -= seconds;
    rider.speed = Math.min(top + boostPower, rider.speed + 500 * seconds);
  } else if (rider.speed > top) {
    rider.speed = Math.max(top, rider.speed - 120 * seconds);
  } else {
    rider.speed = Math.min(top, rider.speed + speedUp * seconds);
  }
}

function updateRider(rider, seconds, top) {
  if (rider.wipeoutLeft > 0) {
    rider.wipeoutLeft -= seconds;
    return; // lying in the snow, so not moving
  }
  changeSpeed(rider, seconds, top);
  rider.dist += rider.speed * seconds;
  fly(rider, seconds);
  // Snow sprays off the board, more when going fast or turning hard.
  const nearYou = Math.abs(rider.dist - player.dist) < 2500;
  if (!inTheAir(rider) && nearYou) {
    const amount = (rider.speed / topSpeed) * 0.6 + Math.abs(rider.lean) * 2;
    spray(rider, Math.floor(amount * seconds * 60 + Math.random()), 1);
  }
}

function isTouching(thing, rider, reach) {
  return Math.abs(thing.x - rider.x) < reach && Math.abs(thing.y - riderY(rider)) < reach;
}

// See if a rider hits a tree, rides over a bump, or grabs a boost.
function checkThings(rider) {
  if (rider.wipeoutLeft > 0) return;
  for (const thing of things) {
    if (thing.kind === "bump" && thing !== rider.lastBump && !inTheAir(rider) && isTouching(thing, rider, 55)) {
      rider.lastBump = thing; // so the same bump can't throw you twice
      rider.airTime = 0;
      rider.upSpeed = jumpPower * Math.sqrt(rider.speed / startSpeed); // faster = higher
      if (rider !== player) maybeTrick(rider);
    }
    if (thing.kind === "boost" && rider.height < 1.5 && isTouching(thing, rider, 45)) {
      rider.boostLeft = boostTime;
      rider.boosts += 1;
      placeThing(thing, false); // used up, so it moves far ahead
      if (rider === player) popup("BOOST! +50", "#ff7b00");
    }
    // High in the air, you fly right over the trees!
    const reach = thing.size / 2 + playerSize / 3;
    if (thing.kind === "tree" && rider.height < 1.5 && isTouching(thing, rider, reach)) {
      wipeout(rider, "WIPEOUT!");
      // Slide off to the side, so you don't crash into the same tree again.
      const side = rider.x < thing.x ? -1 : 1;
      rider.x = keepBetween(thing.x + side * (reach + 5), playerSize / 2, canvas.width - playerSize / 2);
      return;
    }
  }
}

// Everything on the mountain moves up as far as you went down.
function moveThings(moved) {
  for (const thing of things) {
    thing.y -= moved;
    if (thing.y < screenSpotY - 300) placeThing(thing, false); // behind you, so reuse it
  }
}

function currentPlace() {
  if (results) return results.place;
  return 1 + rivals.filter((rival) => rival.dist > player.dist).length;
}

function checkFinish() {
  for (const rival of rivals) {
    if (!rival.finished && rival.dist >= finishDist) rival.finished = true;
  }
  if (mode === "racing" && player.dist >= finishDist) finishRace();
}

// Work out your points: place, speed, stability, boosts, and air and tricks.
function finishRace() {
  mode = "finished";
  resultsTime = 0;
  player.finished = true;
  const place = 1 + rivals.filter((rival) => rival.finished).length;
  const averageSpeed = finishDist / raceTime / 10;
  const lines = [
    ["Place: " + placeNames[place - 1], placePoints[place - 1]],
    ["Speed: average " + Math.round(averageSpeed), Math.round(averageSpeed) * 5],
    ["Stability: " + player.wipeouts + " crashes", Math.max(0, 300 - 100 * player.wipeouts)],
    ["Boosts: " + player.boosts, 50 * player.boosts],
    ["Air " + player.air.toFixed(1) + " s, flips " + player.flips + ", spins " + player.spins,
      Math.round(player.air * 40) + flipPoints * player.flips + spinPoints * player.spins],
  ];
  let total = 0;
  for (const line of lines) total += line[1];
  results = { place: place, lines: lines, total: total };
  collectButton.hidden = false;
  spinButton.hidden = true;
}

function collectPoints() {
  if (!results) return;
  totalPoints += results.total;
  savePoints();
  startRace(); // back to the top of the mountain!
}

function update(seconds) {
  updateEffects(seconds);
  for (const p of popups) p.life -= seconds;
  popups = popups.filter((p) => p.life > 0);

  if (mode === "countdown") {
    countdownLeft -= seconds;
    if (countdownLeft <= 0) {
      mode = "racing";
      popup("GO!", "#2e9e4f");
    }
    return; // everyone waits at the start
  }
  if (mode === "racing") raceTime += seconds;
  if (mode === "finished") resultsTime += seconds;

  const before = player.dist;
  if (player.wipeoutLeft <= 0) steerPlayer(seconds);
  updateRider(player, seconds, topSpeed);
  for (const rival of rivals) {
    if (rival.wipeoutLeft <= 0) steerRival(rival, seconds);
    updateRider(rival, seconds, topSpeed * rival.skill);
    farAwayCrash(rival, seconds);
  }
  moveThings(player.dist - before);
  checkThings(player);
  for (const rival of rivals) checkThings(rival);
  checkFinish();
}

// ===== DRAW 3D: the mountain =====
// The mountain tilts down as it goes away from you, so things far ahead sit lower.
function groundHeight(z) {
  return hillSteepness * z;
}

// Stand on the sloped ground at x, z (so things stand up straight on the hill).
function standOnHill(x, z) {
  move3D(x, groundHeight(z), z);
  turnX(-Math.atan(hillSteepness));
}

function stepsX(x) { return (x - canvas.width / 2) / pixelsPerStep; }
function stepsZ(dist) { return -(dist - player.dist) / pixelsPerStep; } // down the mountain is "into the screen"

function drawTree(s) {
  shape3D("box", 0, 0.5, 0, 0.4, 1, 0.4, "#6b4226");
  shape3D("cone", 0, 1, 0, 0.9 * s, 3 * s, 0.9 * s, "#2f6b3a");
  shape3D("cone", 0, 1 + 1.6 * s, 0, 0.65 * s, 2.2 * s, 0.65 * s, "#3c8248");
  shape3D("cone", 0, 1 + 3.2 * s, 0, 0.3 * s, 0.7 * s, 0.3 * s, "#ffffff"); // snow on top
  shape3D("disc", 0, 0.03, 0, 1.1 * s, 1, 1.1 * s, "#dde8f3");          // shady snow under it
  if (christmas) decorateTree(s);
}

// ===== CHRISTMAS =====
const ornamentColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];

// Twinkly balls on the tree and a glowing star on top.
function decorateTree(s) {
  const now = performance.now() / 1000;
  for (let i = 0; i < 6; i++) {
    const up = 1.3 + (i % 3) * 0.7 * s;
    const out = (0.8 - (i % 3) * 0.2) * s;
    const turn = i * 2.1;
    const twinkle = 0.6 + Math.sin(now * 3 + i) * 0.4; // glow goes up and down
    shape3D("ball", Math.sin(turn) * out, up, Math.cos(turn) * out, 0.13 * s, 0.13 * s, 0.13 * s, ornamentColors[i % 5], twinkle);
  }
  shape3D("ball", 0, 1 + 3.9 * s, 0, 0.22 * s, 0.22 * s, 0.22 * s, "#ffe066", 1); // the star
}

// A present with ribbons and a bow, sitting in the snow.
function drawPresent(s, number) {
  turnY(number);
  shape3D("box", 0, s / 2, 0, s, s, s, ["#e02b2b", "#2e9e4f", "#4fb8ff", "#b46bff"][number % 4]);
  shape3D("box", 0, s / 2, 0, s * 0.22, s * 1.02, s * 1.02, "#ffd23f");
  shape3D("box", 0, s / 2, 0, s * 1.02, s * 1.02, s * 0.22, "#ffd23f");
  shape3D("ball", 0, s * 1.05, 0, s * 0.3, s * 0.18, s * 0.3, "#ffd23f");
}

function drawBump() {
  shape3D("ball", 0, 0, 0, 1.6, 0.7, 1.3, "#e3f0ff");
  shape3D("ball", 0, 0.45, 0.2, 1.0, 0.35, 0.7, "#ffffff"); // fresh snow on top
  // Blue flags so you can see the bump coming.
  shape3D("box", -1.7, 0.6, 0, 0.06, 1.2, 0.06, "#555555");
  shape3D("box", -1.5, 1.05, 0, 0.35, 0.25, 0.04, "#3a86ff");
  shape3D("box", 1.7, 0.6, 0, 0.06, 1.2, 0.06, "#555555");
  shape3D("box", 1.9, 1.05, 0, 0.35, 0.25, 0.04, "#3a86ff");
}

// A glowing pad with two arrows pointing down the mountain.
function drawBoostPad() {
  shape3D("disc", 0, 0.03, 0, 0.9, 1, 1.1, "#ffb347", 0.5, 0.6);
  for (const ahead of [0.3, -0.4]) {
    for (const side of [-1, 1]) {
      save3D();
      move3D(side * 0.32, 0.06, ahead);
      turnY(-side * 0.7);
      shape3D("box", 0, 0, 0, 0.8, 0.06, 0.16, "#ff7b00", 1);
      restore3D();
    }
  }
  const bob = Math.sin(performance.now() / 200) * 0.15;
  shape3D("ball", 0, 0.9 + bob, 0, 0.22, 0.22, 0.22, "#ffd166", 1); // floating glow ball
}

function drawThing3D(thing) {
  const z = -(thing.y - screenSpotY) / pixelsPerStep;
  if (z < -75 || z > 8) return; // too far to see
  save3D();
  standOnHill(stepsX(thing.x), z);
  if (thing.kind === "tree") drawTree(thing.size / 35);
  if (thing.kind === "bump") drawBump();
  if (thing.kind === "boost") drawBoostPad();
  if (thing.kind === "lump") {
    const s = thing.size / 120;
    shape3D("ball", 0, 0, 0, s * 1.4, s * 0.6, s, "#e6eef8");
    // Every other snow lump has a present on it. It's just for looks, you ride right through.
    if (christmas && Math.round(thing.x) % 2 === 0) drawPresent(0.5, Math.round(thing.x));
  }
  if (christmas && thing.kind === "pole") {
    // Edge poles become candy canes: red and white stripes with a hook on top.
    for (let i = 0; i < 6; i++) shape3D("box", 0, 0.15 + i * 0.28, 0, 0.13, 0.28, 0.13, i % 2 ? "#ffffff" : "#e02b2b");
    shape3D("box", 0.15, 1.75, 0, 0.42, 0.13, 0.13, "#ffffff");
    shape3D("box", 0.33, 1.6, 0, 0.13, 0.3, 0.13, "#e02b2b");
  } else if (thing.kind === "pole") {
    shape3D("box", 0, 0.8, 0, 0.12, 1.6, 0.12, "#ff4d4d");
    shape3D("box", 0, 1.7, 0, 0.14, 0.2, 0.14, "#ffffff");
  }
  restore3D();
}

// A banner across the mountain: blue and white at the start, checkered at the finish.
function drawGate(dist, isFinish) {
  const z = stepsZ(dist);
  if (z < -75 || z > 8) return;
  save3D();
  standOnHill(0, z);
  shape3D("box", -10.3, 2.2, 0, 0.3, 4.4, 0.3, "#555555");
  shape3D("box", 10.3, 2.2, 0, 0.3, 4.4, 0.3, "#555555");
  for (let i = 0; i < 20; i++) {
    const x = -9.5 + i;
    if (isFinish) {
      shape3D("box", x, 4.0, 0, 1, 0.5, 0.1, i % 2 ? "#111111" : "#ffffff");
      shape3D("box", x, 3.5, 0, 1, 0.5, 0.1, i % 2 ? "#ffffff" : "#111111");
      shape3D("box", x, 0.02, 0, 1, 0.02, 0.5, i % 2 ? "#111111" : "#ffffff"); // line on the snow
    } else {
      const stripe = christmas ? (i % 2 ? "#e02b2b" : "#2e9e4f") : (i % 2 ? "#3a86ff" : "#ffffff"); // red and green at Christmas
      shape3D("box", x, 3.8, 0, 1, 0.7, 0.1, stripe);
      shape3D("box", x, 0.02, 0, 1, 0.02, 0.3, christmas ? "#e02b2b" : "#3a86ff");
    }
  }
  restore3D();
}

// Big mountains far away. They don't move, because they are so far off.
function drawFarMountains() {
  for (let i = -3; i <= 3; i++) {
    const x = i * 22 + (i % 2) * 6;
    const tall = 30 + (i * i) % 4 * 4;
    shape3D("cone", x, -30, -80, 16, tall, 16, "#6f84a3");
    shape3D("cone", x, -30 + tall * 0.7, -80, 16 * 0.3, tall * 0.3, 16 * 0.3, "#ffffff");
  }
}

function drawMountain3D() {
  const riderX = stepsX(player.x);
  // The camera floats behind and above you, looking down the mountain.
  const lift = player.height * 0.5; // the camera rises a bit when you jump
  const wobble = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  startFrame([riderX * 0.6 + wobble, 3.2 + lift + wobble, 6], [riderX * 0.8, -1.5 + lift, -8], skyColor);

  drawFarMountains();
  save3D();
  standOnHill(0, 0);
  shape3D("box", 0, -0.1, -40, 120, 0.2, 160, snowColor);
  restore3D();

  drawGate(400, false); // the start banner, just ahead of the starting line
  drawGate(finishDist, true);
  for (const thing of things) drawThing3D(thing);
  drawParticles3D();
  for (const rival of rivals) {
    const z = stepsZ(rival.dist);
    if (z > -75 && z < 8) drawRider3D(rival, stepsX(rival.x), z);
  }
  drawRider3D(player, riderX, 0);
  finishFrame();
}

// ===== DRAW WORDS: on the flat canvas on top =====
// Find where a 3D spot shows up on the flat screen, so we can write names there.
function screenSpot(x, y, z) {
  const m = cameraMatrix;
  const sx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const sy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const sw = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (sw < 0.5) return null; // behind the camera
  return { x: (sx / sw + 1) / 2 * canvas.width, y: (1 - sy / sw) / 2 * canvas.height };
}

function drawNames() {
  pen.font = "bold 15px sans-serif";
  pen.textAlign = "center";
  for (const rival of rivals) {
    const z = stepsZ(rival.dist);
    if (z < -45 || z > 4) continue;
    const spot = screenSpot(stepsX(rival.x), groundHeight(z) + rival.height + 2.5, z);
    if (!spot) continue;
    const width = pen.measureText(rival.name).width + 12;
    pen.fillStyle = rival.look.jacket;
    pen.fillRect(spot.x - width / 2, spot.y - 18, width, 22);
    pen.fillStyle = "white";
    pen.fillText(rival.name, spot.x, spot.y - 2);
  }
}

// A bar on the right: top is the start, bottom is the finish. Each dot is a rider.
function drawProgressBar() {
  const top = 110, bottom = 420, x = 770;
  pen.fillStyle = "rgba(20, 33, 61, 0.5)";
  pen.fillRect(x - 6, top, 12, bottom - top);
  pen.fillStyle = "#111111";
  pen.fillRect(x - 12, bottom, 24, 6); // the finish
  for (const rider of rivals.concat([player])) {
    const part = keepBetween(rider.dist / finishDist, 0, 1);
    pen.fillStyle = rider.look.jacket;
    pen.beginPath();
    pen.arc(x, top + part * (bottom - top), rider === player ? 10 : 7, 0, Math.PI * 2);
    pen.fill();
    if (rider === player) { pen.strokeStyle = "white"; pen.lineWidth = 3; pen.stroke(); }
  }
}

function drawScoreboard() {
  pen.fillStyle = "rgba(20, 33, 61, 0.6)";
  pen.fillRect(0, 0, 250, 100);
  pen.fillStyle = "white";
  pen.font = "bold 22px sans-serif";
  pen.textAlign = "left";
  pen.fillText("Place: " + placeNames[currentPlace() - 1] + " of " + (rivals.length + 1), 12, 30);
  pen.fillText("Speed: " + Math.floor(player.speed / 10) + (player.boostLeft > 0 ? " 🔥" : ""), 12, 58);
  const left = Math.max(0, Math.ceil((finishDist - player.dist) / 10));
  pen.fillText("Finish: " + left + " m", 12, 86);

  pen.textAlign = "right";
  pen.fillStyle = "rgba(20, 33, 61, 0.6)";
  pen.fillRect(canvas.width - 190, 0, 190, 72);
  pen.fillStyle = "white";
  pen.fillText("Time: " + raceTime.toFixed(1) + " s", canvas.width - 12, 30);
  pen.fillText("⭐ " + totalPoints, canvas.width - 12, 58);
}

function drawPopups() {
  pen.textAlign = "center";
  pen.font = "bold 46px sans-serif";
  popups.forEach((p, i) => {
    pen.fillStyle = p.color;
    pen.globalAlpha = Math.min(1, p.life * 2);
    pen.fillText(p.text, canvas.width / 2, 190 - (1.2 - p.life) * 50 - i * 50);
  });
  pen.globalAlpha = 1;
  if (player.flipping || player.spinning) {
    pen.fillStyle = player.flipping ? "#9b5de5" : "#00a8a8";
    pen.font = "bold 30px sans-serif";
    pen.fillText(player.flipping ? "Flipping..." : "Spinning...", canvas.width / 2, 250);
  }
}

function drawCountdown() {
  pen.textAlign = "center";
  pen.fillStyle = "#ffd166";
  pen.strokeStyle = "#14213d";
  pen.lineWidth = 6;
  pen.font = "bold 120px sans-serif";
  const number = String(Math.ceil(countdownLeft));
  pen.strokeText(number, canvas.width / 2, canvas.height / 2);
  pen.fillText(number, canvas.width / 2, canvas.height / 2);
}

function drawResults() {
  const w = 440, h = 300, x = (canvas.width - w) / 2, y = 70;
  pen.fillStyle = "rgba(20, 33, 61, 0.9)";
  pen.fillRect(x, y, w, h);
  pen.textAlign = "center";
  pen.fillStyle = "#ffd166";
  pen.font = "bold 36px sans-serif";
  const medal = ["🏆", "🥈", "🥉", "🏁"][results.place - 1];
  pen.fillText(medal + " " + placeNames[results.place - 1] + " place! " + medal, canvas.width / 2, y + 46);
  pen.font = "20px sans-serif";
  results.lines.forEach((line, i) => {
    pen.fillStyle = "white";
    pen.textAlign = "left";
    pen.fillText(line[0], x + 30, y + 90 + i * 32);
    pen.textAlign = "right";
    pen.fillStyle = "#ffd166";
    pen.fillText("+" + line[1], x + w - 30, y + 90 + i * 32);
  });
  pen.font = "bold 28px sans-serif";
  pen.textAlign = "center";
  pen.fillStyle = "#ffd166";
  pen.fillText("Total: " + results.total + " points", canvas.width / 2, y + h - 22);
}

function drawWords() {
  pen.clearRect(0, 0, canvas.width, canvas.height); // see-through, so the 3D shows
  drawSnowflakes2D();
  drawSpeedLines2D();
  drawNames();
  drawProgressBar();
  drawScoreboard();
  drawPopups();
  if (mode === "countdown") drawCountdown();
  if (mode === "finished") drawResults();
}

function draw() {
  drawMountain3D();
  drawWords();
}

// ===== GAME LOOP: update and draw, over and over =====
makeSnowflakes();
startRace();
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
