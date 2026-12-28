// ===== SETTINGS: change these numbers and see what happens! =====
const trainSpeed = 14;      // how fast the snowy world zooms by
const rideSeconds = 45;     // how long one ride is
const mugsOnTray = 4;       // how many hot chocolates you can carry
const refillSeconds = 1.2;  // how long it takes to fill the tray again
const coolSeconds = 11;     // how long before a waiting rider gets chilly
const smallestTip = 2;      // coins from a chilly rider
const fastTip = 4;          // extra coins if you are super quick
const soundOn = true;
const stationName = "MARSHMALLOW STOP";
const skyColor = "#1b2358";
const paints = [
  { main: "#7a3fd1", second: "#1fb5a8" },
  { main: "#ff6fa8", second: "#7fd8ff" },
  { main: "#2f7de0", second: "#ff9a3c" },
  { main: "#3dae5f", second: "#f5e663" },
  { main: "#f28b30", second: "#5b3fb0" },
];

// ===== SETUP =====
// There are two canvases: "world" for 3D at the back, "game" for words on top.
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d");
pen.scale(2, 2); // draw at double size so words look sharp; spots still go up to 800 by 500
const wide = 800, tall = 500;
setUp3D();
addShape("drum", drumCorners(18));

const engineSpot = 7.4;
const carSpots = [2.3, -2.7, -7.7];
const seatSpots = carSpots.flatMap((x) => [x + 1.05, x - 1.05]).sort((a, b) => a - b);

// mode is "station", "leaving", "riding" or "arriving"
let mode = "station";
let time = 0;
let traveled = 0;       // how far the train has gone
let speed = 0;
let stationSpot = 0;    // where the station is; 0 means the train is parked at it
let rideLeft = 0;
let riders = [];
let chosen = 0;         // which rider the arrow is over
let mugs = mugsOnTray;
let refillLeft = 0;     // more than 0 while the tray is filling
let flyingMugs = [];
let puffs = [];         // marshmallow clouds from the chimney
let puffWait = 0;
let popWords = [];      // little "+5" words that float up
let cheerTime = 0;
let coinsThisRide = 0;
let message = "Welcome! Press All aboard! to start your first ride.";
let buildOpen = false;
let newest = null;      // the thing you just built
let popping = 1;
let cameraSide = 0;

// ===== SAVING: coins, station and paint stay in this browser =====
const saveName = "cocoa-comet-save";
const saved = { coins: 0, built: [], paint: 0 };
try { Object.assign(saved, JSON.parse(localStorage.getItem(saveName))); } catch (error) { /* start fresh */ }
function saveGame() {
  try { localStorage.setItem(saveName, JSON.stringify(saved)); } catch (error) { /* playing still works */ }
}

// ===== SOUND: made from beeps, so there are no sound files =====
let speaker = null;
function beep(pitch, length, loudness = 0.08, wait = 0, shape = "triangle") {
  if (!soundOn) return;
  speaker = speaker || new AudioContext();
  speaker.resume();
  const start = speaker.currentTime + wait;
  const sound = speaker.createOscillator();
  const volume = speaker.createGain();
  sound.type = shape;
  sound.frequency.value = pitch;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(loudness, start + 0.03);
  volume.gain.linearRampToValueAtTime(0, start + length);
  sound.connect(volume).connect(speaker.destination);
  sound.start(start);
  sound.stop(start + length);
}

// ===== RIDERS =====
function pickOne(list) { return list[Math.floor(Math.random() * list.length)]; }

function newRiders() {
  riders = seatSpots.map((x, seat) => ({
    x, seat,
    kind: Math.floor(Math.random() * riderKinds.length),
    scarf: pickOne(["#ff4f6d", "#ffd23f", "#4fc3ff", "#8dff9a", "#ff9a3c"]),
    mood: "resting",                 // resting, wants, served or happy
    wait: 2 + Math.random() * 9,     // seconds until the next mood
    warmth: 1,                       // 1 is toasty, 0 is chilly
  }));
}
newRiders();

function updateRiders(seconds) {
  for (const rider of riders) {
    if (rider.mood === "wants") {
      rider.warmth = Math.max(0, rider.warmth - seconds / coolSeconds);
    } else if (rider.mood !== "served") {
      rider.wait -= seconds;
      if (rider.wait > 0) continue;
      if (rider.mood === "happy") {
        rider.mood = "resting";
        rider.wait = 2 + Math.random() * 4;
      } else if (mode === "riding") {
        rider.mood = "wants";
        rider.warmth = 1;
      }
    }
  }
}

// ===== WHAT YOU CAN DO =====
function giveCocoa(seat) {
  const rider = riders[seat];
  if (mode !== "riding" || !rider) return;
  chosen = seat;
  if (rider.mood !== "wants" || refillLeft > 0) return;
  if (mugs === 0) { message = "Your tray is empty! Refill it."; return; }
  mugs--;
  rider.mood = "served";
  flyingMugs.push({ rider, part: 0 });
  beep(500, 0.12);
}

function mugLands(rider) {
  // Being quick is worth more, and so is every amazing thing at your station.
  const tip = smallestTip + Math.round(fastTip * rider.warmth) + saved.built.length;
  rider.mood = "happy";
  rider.wait = 4 + Math.random() * 3;
  saved.coins += tip;
  coinsThisRide += tip;
  popWords.push({ x: rider.x, words: "+" + tip + " 🟡", age: 0 });
  beep(784, 0.15); beep(1175, 0.25, 0.08, 0.09);
  saveGame();
}

function refill() {
  if (mode !== "riding" || refillLeft > 0 || mugs === mugsOnTray) return;
  refillLeft = refillSeconds;
  message = "";
  beep(260, refillSeconds, 0.05, 0, "sine");
}

function toot() {
  for (const pitch of [311, 392, 466]) { beep(pitch, 0.25, 0.05); beep(pitch, 0.8, 0.05, 0.32); }
  cheerTime = 1.5; // everyone bounces
  for (let i = 0; i < 6; i++) addPuff();
}

function startRide() {
  if (mode !== "station") return;
  if (buildOpen) toggleBuild();
  newRiders();
  mode = "leaving";
  mugs = mugsOnTray;
  coinsThisRide = 0;
  rideLeft = rideSeconds;
  message = "";
  toot();
  showButtons();
}

function toggleBuild() {
  if (mode !== "station") return;
  buildOpen = !buildOpen;
  fillBuildPanel();
}

function build(thing) {
  if (saved.built.includes(thing.id) || saved.coins < thing.price) return;
  saved.coins -= thing.price;
  saved.built.push(thing.id);
  newest = thing.id;
  popping = 0;
  message = "You built it! Tips are bigger now.";
  [523, 659, 784, 1047].forEach((pitch, i) => beep(pitch, 0.25, 0.08, i * 0.1));
  saveGame();
  fillBuildPanel();
}

function changePaint() {
  if (mode !== "station") return;
  saved.paint = (saved.paint + 1) % paints.length;
  beep(660, 0.12);
  saveGame();
}

// ===== BUTTONS AND BUILD PANEL =====
const panel = document.getElementById("buildPanel");

function fillBuildPanel() {
  panel.hidden = !buildOpen;
  panel.innerHTML = "<h2>🔨 Build your station</h2>";
  for (const thing of thingsToBuild) {
    const isBuilt = saved.built.includes(thing.id);
    const card = document.createElement("button");
    card.className = "card" + (isBuilt ? " built" : saved.coins < thing.price ? " tooMuch" : "");
    card.textContent = thing.name + (isBuilt ? " ✓" : " — " + thing.price + " 🟡");
    card.addEventListener("click", () => build(thing));
    panel.append(card);
  }
}

const buttonJobs = { goButton: startRide, buildButton: toggleBuild, paintButton: changePaint, refillButton: refill, tootButton: toot };
for (const id in buttonJobs) {
  const button = document.getElementById(id);
  button.addEventListener("click", () => {
    buttonJobs[id]();
    button.blur(); // so Space plays the game instead of pressing the button again
  });
}
function showButtons() {
  for (const id of ["goButton", "buildButton", "paintButton"]) document.getElementById(id).hidden = mode !== "station";
  document.getElementById("refillButton").hidden = mode === "station";
}
showButtons();

// ===== CONTROLS =====
window.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return; // leave browser shortcuts alone
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === "arrowleft") chosen = Math.max(0, chosen - 1);
  if (key === "arrowright") chosen = Math.min(riders.length - 1, chosen + 1);
  if (key === " ") mode === "station" ? startRide() : giveCocoa(chosen);
  if (key === "r") refill();
  if (key === "t") toot();
  if (key === "b") toggleBuild();
  if (key === "p") changePaint();
});

canvas.addEventListener("pointerdown", (event) => {
  // The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * wide / box.width;
  const y = (event.clientY - box.top) * tall / box.height;
  if (mode !== "riding" || y < 60) return;
  // Tapping the giant mug or the engine fills your tray.
  if (x > flatSpot(engineSpot - 2.3, 2, 0).x) { refill(); return; }
  const gaps = riders.map((rider) => Math.abs(flatSpot(rider.x, 3, 0).x - x));
  const closest = gaps.indexOf(Math.min(...gaps));
  if (gaps[closest] < 45) giveCocoa(closest);
});

// ===== UPDATE: move things =====
function addPuff() {
  puffs.push({ x: engineSpot + 0.8 + Math.random() * 0.4, y: 4.5, z: Math.random() * 0.6 - 0.3, size: 0.25 + Math.random() * 0.2, age: 0 });
}

function updateTrain(seconds) {
  if (mode === "leaving" || mode === "riding") speed = Math.min(trainSpeed, speed + 5 * seconds);
  // Slow down more and more as the station gets close.
  if (mode === "arriving") speed = Math.min(trainSpeed, 0.4 + stationSpot * 0.6);
  if (mode === "station") speed = 0;

  traveled += speed * seconds;
  stationSpot -= speed * seconds;

  if (mode === "leaving" && stationSpot < -12) mode = "riding";
  if (mode === "riding") {
    rideLeft -= seconds;
    if (rideLeft <= 0) {
      mode = "arriving";
      stationSpot = 60;
      riders.forEach((rider) => { if (rider.mood === "wants") rider.mood = "resting"; });
    }
  }
  if (mode === "arriving" && stationSpot <= 0) {
    mode = "station";
    stationSpot = 0;
    refillLeft = 0;
    message = "You earned " + coinsThisRide + " coins! Time to build.";
    toot();
    showButtons();
  }
}

function update(seconds) {
  time += seconds;
  updateTrain(seconds);
  updateRiders(seconds);
  cheerTime = Math.max(0, cheerTime - seconds);
  popping = Math.min(1, popping + seconds * 1.5);

  if (refillLeft > 0) {
    refillLeft -= seconds;
    if (refillLeft <= 0) mugs = mugsOnTray;
  }
  for (const mug of flyingMugs) {
    mug.part += seconds * 2.2;
    if (mug.part >= 1) mugLands(mug.rider);
  }
  flyingMugs = flyingMugs.filter((mug) => mug.part < 1);

  puffWait -= seconds;
  if (puffWait <= 0) { addPuff(); puffWait = speed > 1 ? 0.14 : 0.6; }
  for (const puff of puffs) {
    puff.age += seconds;
    puff.x -= speed * 0.5 * seconds;
    puff.y += 1.3 * seconds;
  }
  puffs = puffs.filter((puff) => puff.age < 2.5);
  popWords.forEach((word) => { word.age += seconds; });
  popWords = popWords.filter((word) => word.age < 1.2);
}

// ===== DRAW: the 3D world =====
// Things that slide off the left side come back on the right, so the world never ends.
function loopAround(spot, width) {
  return ((spot % width) + width) % width - width / 2;
}

function drawWorld() {
  shape3D("box", 0, -0.5, -20, 160, 1, 90, "#dfe9ff");
  for (let i = 0; i < 9; i++) { // far mountains slide slowly, which makes them feel far away
    const x = loopAround(i * 14 - traveled * 0.08, 126);
    const high = 8 + (i * 7 % 5);
    shape3D("cone", x, -0.5, -46, 10, high, 6, "#5666a8");
    shape3D("cone", x, high * 0.6 - 0.5, -46, 4.1, high * 0.41, 2.5, "#e8f0ff");
  }
  for (let i = 0; i < 40; i++) { // stars in the sky
    shape3D("ball", (i * 37 % 90) - 45, 11 + (i * 23 % 13), -50, 0.12, 0.12, 0.12, "#ffffff", 1);
  }
  for (let i = 0; i < 26; i++) drawPine(loopAround(i * 3.7 - traveled, 96), -16 - (i * 11 % 17), 1.1 + (i % 4) * 0.25);
  for (let i = 0; i < 5; i++) drawHouse(loopAround(i * 22 + 9 - traveled, 110), -15 - (i % 2) * 4, i);
  // The track.
  for (let i = 0; i < 34; i++) shape3D("box", loopAround(i * 1.2 - traveled, 40.8), 0.03, 0, 0.45, 0.08, 2.6, "#6b4a3a");
  for (const z of [-0.85, 0.85]) shape3D("box", 0, 0.1, z, 60, 0.1, 0.12, "#aab4d4");
}

function drawHouse(x, z, number) {
  const walls = ["#c9566b", "#4f8fc9", "#d99a3f"][number % 3];
  shape3D("box", x, 1.3, z, 3.4, 2.6, 2.6, walls);
  save3D();
  move3D(x, 2.6, z);
  turnZ(Math.PI / 4);
  shape3D("box", 0, 0, 0, 2.5, 2.5, 2.9, "#f4f8ff");
  restore3D();
  for (const side of [-0.8, 0.8]) shape3D("box", x + side, 1.5, z + 1.32, 0.7, 0.8, 0.06, "#ffe08a", 1);
}

function draw3D() {
  // Slide the camera over when the build panel is open, so you can see your station.
  cameraSide += ((buildOpen ? 5 : 0) - cameraSide) * 0.08;
  const back = 21 + cameraSide;
  startFrame([cameraSide + Math.sin(time * 0.3) * 0.4, 8, back], [cameraSide, 4.4, 0], skyColor);
  drawWorld();
  if (saved.built.includes("aurora")) drawAurora(time);
  if (Math.abs(stationSpot) < 45) drawStation(stationSpot, saved.built, newest, popping, time);

  const paint = paints[saved.paint] || paints[0];
  drawEngine(engineSpot, paint, traveled, time);
  for (const x of carSpots) drawCar(x, paint, traveled, time);
  for (const rider of riders) drawRider(rider, rider.x, time);
  for (const mug of flyingMugs) {
    const x = engineSpot + (mug.rider.x - engineSpot) * mug.part;
    drawMug(x, 4 - mug.part * 2 + Math.sin(mug.part * Math.PI) * 2.5, 1.4, 0.7, "#ff6b6b");
  }
  for (const puff of puffs) {
    const size = puff.size * (1 + puff.age);
    shape3D("ball", puff.x, puff.y, puff.z, size, size * 0.85, size, "#ffffff", 0.5, 0.75 * (1 - puff.age / 2.5));
  }
  finishFrame();
}

// ===== DRAW: the words on top =====
// Finds where a 3D spot lands on the flat screen.
function flatSpot(x, y, z) {
  const m = cameraMatrix;
  const deep = m[3] * x + m[7] * y + m[11] * z + m[15];
  return {
    x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / deep + 1) * wide / 2,
    y: (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / deep) * tall / 2,
  };
}

function write(words, x, y, size, color = "white", side = "center") {
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.textAlign = side;
  pen.textBaseline = "middle";
  pen.lineWidth = size / 5;
  pen.lineJoin = "round";
  pen.strokeStyle = "#141a45";
  pen.strokeText(words, x, y);
  pen.fillStyle = color;
  pen.fillText(words, x, y);
}

const flakes = Array.from({ length: 80 }, () => ({ x: Math.random() * wide, y: Math.random() * tall, size: 1 + Math.random() * 2 }));
function drawSnowfall() {
  pen.fillStyle = "rgba(255, 255, 255, 0.8)";
  for (const flake of flakes) {
    const x = wide - ((wide - flake.x + traveled * 12 * flake.size) % wide); // the wind blows harder when you go fast
    const y = (flake.y + time * 22 * flake.size) % tall;
    pen.beginPath();
    pen.arc(x, y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

function drawBubble(rider) {
  const spot = flatSpot(rider.x, 5.2, 0.5);
  const y = spot.y + Math.sin(time * 5 + rider.seat) * 3;
  pen.beginPath();
  pen.arc(spot.x, y, 22, 0, Math.PI * 2);
  pen.fillStyle = "white";
  pen.fill();
  // The ring shrinks as the rider cools down.
  pen.beginPath();
  pen.arc(spot.x, y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (rider.warmth || 1));
  pen.lineWidth = 5;
  pen.strokeStyle = rider.warmth > 0.5 ? "#35c46a" : rider.warmth > 0 ? "#ff9a3c" : "#5fb8ff";
  pen.stroke();
  pen.font = "24px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "#14213d";
  pen.fillText(rider.warmth > 0 ? "☕" : "🥶", spot.x, y + 1);
}

function drawRideWords() {
  // Your tray of mugs.
  const showing = refillLeft > 0 ? Math.floor((1 - refillLeft / refillSeconds) * mugsOnTray) : mugs;
  for (let i = 0; i < mugsOnTray; i++) {
    pen.globalAlpha = i < showing ? 1 : 0.25;
    write("☕", wide - 24 - i * 32, 26, 24);
  }
  pen.globalAlpha = 1;
  // A little train slides along the line to the station.
  const part = 1 - Math.max(0, rideLeft) / rideSeconds;
  pen.fillStyle = "rgba(255, 255, 255, 0.35)";
  pen.fillRect(250, 24, 260, 5);
  write("🏠", 524, 24, 20);
  write("⭐", 250 + part * 250, 26, 20);

  for (const rider of riders) if (rider.mood === "wants") drawBubble(rider);
  if (mode === "riding") {
    const spot = flatSpot(riders[chosen].x, 0, 1);
    write("▲", spot.x, spot.y + 14, 22, "#ffd166");
    if (mugs === 0 && refillLeft <= 0) {
      const mugSpot = flatSpot(engineSpot + 0.8, 6, 0);
      write("Refill!", mugSpot.x, mugSpot.y + Math.sin(time * 8) * 4, 20, "#ffd166");
    }
  }
}

function drawWords() {
  pen.clearRect(0, 0, wide, tall);
  drawSnowfall();
  write("🟡 " + saved.coins, 14, 26, 24, "#ffd166", "left");
  if (Math.abs(stationSpot) < 25) {
    const sign = flatSpot(stationSpot, 5.55, -7.5);
    write(stationName, sign.x, sign.y, 14, "#ffe9a0");
  }
  if (mode !== "station") drawRideWords();
  for (const word of popWords) {
    const spot = flatSpot(word.x, 5 + word.age * 1.5, 0);
    write(word.words, spot.x, spot.y, 22, "#ffd166");
  }
  const hint = mode === "riding" ? "Tap a rider with a ☕ bubble, or use ← → and Space. Refill with R." : "";
  write(message || hint, buildOpen ? 250 : wide / 2, tall - 24, buildOpen ? 15 : 18);
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();
function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  update(seconds);
  draw3D();
  drawWords();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
