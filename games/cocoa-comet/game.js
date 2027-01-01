// ===== SETTINGS: change these numbers and see what happens! =====
const trainSpeed = 18;      // how fast your train goes around the track
const mugsOnTray = 4;       // how many hot chocolates you can carry
const refillSeconds = 1.2;  // how long it takes to fill the tray again
const coolSeconds = 14;     // how long before a waiting rider gets chilly
const smallestTip = 2;      // coins from a chilly rider
const fastTip = 4;          // extra coins if you are super quick
const toppingTip = 3;       // extra coins for the right topping
const startCars = 5;        // how many cars your train starts with
const carPrices = [50, 90, 130, 180, 240]; // what each extra train car costs
const walkSpeed = 9;        // how fast your explorer walks
const itemsPerPlace = 10;   // how many extra items hide close to where you hop off
const itemsOnMap = 120;     // how many items are spread over the whole map
const aboardSpeed = 4;      // how fast you walk inside the train
const walkTip = 2;          // extra coins for serving someone in person
const greetCoins = 3;       // coins for greeting a guest at the station
const allGuestsCoins = 15;  // bonus for greeting every guest
const powerSeconds = 10;    // how long the magic items work
const chestCoins = 40;      // the treasure in the middle of the maze
const animalRiders = false; // true turns everybody back into animals!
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
addShape("round", ballCorners(14, 24)); // a smoother ball, for faces
addShape("limb", drumCorners(14));      // for arms and legs
addShape("oval", roundCorners(72, 0)); // a smoother disc, for the big places on the map

const engineSpot = 7.4;
const firstCarSpot = 2.3;
const carGap = 5; // from the middle of one car to the middle of the next

// Your train starts with a few cars, and you can buy more.
function carSpots() {
  const spots = [];
  for (let i = 0; i < startCars + saved.extraCars; i++) spots.push(firstCarSpot - i * carGap);
  return spots;
}
// Every car has two seats, listed from left to right.
function seatSpots() {
  return carSpots().flatMap((x) => [x + 1.05, x - 1.05]).sort((a, b) => a - b);
}

// mode is "station", "leaving", "riding", "stopping", "walking" or "arriving"
let mode = "station";
let time = 0;
let traveled = 0;       // how far the train has gone, ever
let trainSpot = 0;      // how far around the track it is; 0 is the station
let speed = 0;
let placeNow = null;    // the place we are riding through
let placeWordsLeft = 0; // seconds left to show its name
let picked = 0;         // which topping you are holding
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
let drag = null;        // where a finger started, to turn the camera
const backpackSpot = { x: 42, y: 408 }; // where the backpack button is on the screen

// ===== SAVING: coins, station and paint stay in this browser =====
const saveName = "cocoa-comet-save";
const saved = { coins: 0, built: [], paint: 0, extraCars: 0, bag: {}, stationLevel: 1 };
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

// On a long train everyone waits a bit longer between drinks, so you can keep up.
function calm() { return Math.max(1, seatSpots().length / 7); }

function newRiders() {
  riders = seatSpots().map((x, seat) => ({
    x, seat,
    car: firstCarSpot - Math.round((firstCarSpot - x) / carGap) * carGap, // the middle of their car
    look: makeLook(),
    kind: Math.floor(Math.random() * riderKinds.length),
    scarf: pickOne(["#ff4f6d", "#ffd23f", "#4fc3ff", "#8dff9a", "#ff9a3c"]),
    mood: "resting",                 // resting, wants, served or happy
    wait: 2 + Math.random() * 9 * calm(),     // seconds until the next mood
    warmth: 1,                       // 1 is toasty, 0 is chilly
    order: 0,                        // the topping they want
    given: "marshmallow",            // the topping they got
  }));
  chosen = Math.min(chosen, riders.length - 1);
}
newRiders();
newGuests();
fillMapWithItems();

function updateRiders(seconds) {
  for (const rider of riders) {
    if (rider.mood === "wants") {
      if (crystalLeft <= 0) rider.warmth = Math.max(0, rider.warmth - seconds / coolSeconds);
    } else if (rider.mood !== "served") {
      rider.wait -= seconds;
      if (rider.wait > 0) continue;
      if (rider.mood === "happy") {
        rider.mood = "resting";
        rider.wait = (2 + Math.random() * 4) * calm();
      } else if (mode === "riding") {
        rider.mood = "wants";
        rider.warmth = 1;
        rider.order = Math.floor(Math.random() * toppings.length);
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
  if (mugs === 0) { beep(220, 0.2); return; } // the big REFILL warning is already showing
  if (teapotLeft <= 0) mugs--;
  if (mugs === 0) { beep(440, 0.18, 0.09, 0.15); beep(330, 0.3, 0.09, 0.35); } // uh-oh, empty!
  rider.mood = "served";
  rider.given = toppings[picked].id;
  flyingMugs.push({ rider, part: 0, rightTopping: picked === rider.order, inPerson: closeTo(rider) });
  beep(500, 0.12);
}

function pickTopping(number) {
  picked = number;
  beep(420 + number * 90, 0.08);
  showButtons();
}

function mugLands(rider, rightTopping, inPerson = false) {
  // Being quick is worth more, and so is every amazing thing at your station.
  // The wrong topping still warms them up, but you only get the smallest tip.
  let tip = smallestTip;
  if (rightTopping) tip += Math.round(fastTip * rider.warmth) + toppingTip + saved.built.length + stationLevel() - 1;
  if (inPerson) tip += walkTip;
  if (gumdropLeft > 0) tip *= 2;
  rider.mood = "happy";
  rider.wait = (4 + Math.random() * 3) * calm();
  saved.coins += tip;
  coinsThisRide += tip;
  popWords.push({ rider, words: (rightTopping ? "Yum! +" : "Oops! +") + tip, age: 0 });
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
  placesSearched = [];
  makeMaze();
  fillMapWithItems();
  newGuests();
  crystalLeft = gumdropLeft = teapotLeft = 0;
  placeNow = hills;
  message = "Drag to look around. The 🎥 button (C) changes the view.";
  messageLeft = 5;
  toot();
  showButtons();
}

function toggleBuild() {
  if (mode !== "station") return;
  if (aboard) walkAboard();
  buildOpen = !buildOpen;
  fillBuildPanel();
}

function build(thing) {
  if (saved.built.includes(thing.id) || saved.coins < thing.price) return;
  saved.coins -= thing.price;
  saved.built.push(thing.id);
  newest = thing.id;
  popping = 0;
  showOffLeft = 5;
  message = "You built it! Tips are bigger now.";
  [523, 659, 784, 1047].forEach((pitch, i) => beep(pitch, 0.25, 0.08, i * 0.1));
  saveGame();
  fillBuildPanel();
}

function buyCar() {
  const price = carPrices[saved.extraCars];
  if (mode !== "station" || price === undefined || saved.coins < price) return;
  saved.coins -= price;
  saved.extraCars++;
  newRiders(); // someone needs to sit in it!
  message = "Your train is longer! Two more riders hopped on.";
  toot();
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
  panel.append(stationCard());
  const carPrice = carPrices[saved.extraCars]; // undefined when you own them all
  const carCard = document.createElement("button");
  carCard.className = "card" + (carPrice === undefined ? " built" : saved.coins < carPrice ? " tooMuch" : "");
  carCard.textContent = "🚃 " + (carPrice === undefined ? "Longest train ✓" : "New train car — " + carPrice + " 🟡");
  carCard.addEventListener("click", buyCar);
  panel.append(carCard);
  for (const thing of thingsToBuild) {
    const isBuilt = saved.built.includes(thing.id);
    const card = document.createElement("button");
    card.className = "card" + (isBuilt ? " built" : saved.coins < thing.price ? " tooMuch" : "");
    card.textContent = thing.name + (isBuilt ? " ✓" : " — " + thing.price + " 🟡");
    card.addEventListener("click", () => build(thing));
    panel.append(card);
  }
}

const buttonJobs = { goButton: startRide, buildButton: toggleBuild, paintButton: changePaint, refillButton: refill, tootButton: toot,
  hopButton: hopOffOrOn, backpackButton: toggleBackpack, viewButton: nextView, aboardButton: walkAboard, outButton: getOut,
  topping0: () => pickTopping(0), topping1: () => pickTopping(1), topping2: () => pickTopping(2) };
for (const id in buttonJobs) {
  const button = document.getElementById(id);
  button.addEventListener("click", () => {
    if (backpackOpen && id !== "backpackButton") toggleBackpack();
    buttonJobs[id]();
    button.blur(); // so Space plays the game instead of pressing the button again
  });
}
// Put a picture and a name on each topping button.
toppings.forEach((topping, i) => {
  const picture = document.createElement("canvas");
  picture.width = picture.height = 56;
  drawToppingPicture(picture.getContext("2d"), topping.id, 28, 28, 44);
  const keyHint = document.createElement("span");
  keyHint.className = "key";
  keyHint.textContent = " (" + (i + 1) + ")";
  document.getElementById("topping" + i).append(picture, topping.name, keyHint);
});

function showButtons() {
  const serving = !["station", "walking"].includes(mode);
  document.getElementById("aboardButton").classList.toggle("picked", aboard);
  toppings.forEach((topping, i) => {
    const button = document.getElementById("topping" + i);
    button.hidden = !serving;
    button.classList.toggle("picked", i === picked);
  });
  for (const id of ["goButton", "buildButton", "paintButton"]) document.getElementById(id).hidden = mode !== "station";
  document.getElementById("refillButton").hidden = !serving;
  document.getElementById("hopButton").hidden = !["station", "riding", "walking"].includes(mode);
  document.getElementById("hopWords").textContent = mode === "walking" ? "Get back on" : "Get off";
}
showButtons();
showBackpackCount();

// ===== CONTROLS =====
window.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return; // leave browser shortcuts alone
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === "i" || (key === "escape" && backpackOpen)) { toggleBackpack(); return; }
  if (backpackOpen) return; // the game is waiting
  keysDown[key] = true;
  if (key === "g") { hopOffOrOn(); return; }
  if (key === "x") { getOut(); return; }
  if (key === "w") { walkAboard(); return; }
  if (key === "m") { mapIsBig = !mapIsBig; return; }
  if (mode === "walking") {
    if (key === " ") jump();
    if (key === "t") toot();
    return;
  }
  if (key === "c") nextView();
  if (!aboard && (key === "arrowleft" || key === "arrowright")) {
    // If the camera is on the other side of the train, left and right swap over.
    const swapped = riderOnScreen(riders[0]).x > riderOnScreen(riders[riders.length - 1]).x;
    const step = (key === "arrowright") !== swapped ? 1 : -1;
    chosen = Math.max(0, Math.min(riders.length - 1, chosen + step));
  }
  if (key === " ") mode === "station" ? startRide() : aboard ? spaceAboard() : giveCocoa(chosen);
  if (["1", "2", "3"].includes(key)) pickTopping(Number(key) - 1);
  if (key === "r") refill();
  if (key === "t") toot();
  if (key === "b") toggleBuild();
  if (key === "p") changePaint();
});

window.addEventListener("keyup", (event) => { keysDown[event.key.toLowerCase()] = false; });
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  touchSpot = null;
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * wide / box.width,
    y: (event.clientY - box.top) * tall / box.height,
  };
}
canvas.addEventListener("pointerdown", (event) => {
  if (backpackOpen) { toggleBackpack(); return; }
  const spot = findSpot(event);
  if (tappedMap(spot)) { mapIsBig = !mapIsBig; return; }
  if (mapIsBig) { mapIsBig = false; return; }
  if (mode === "riding" && !aboard && tappedArrow(spot)) return;
  if (mode === "walking" || aboard) { touchSpot = spot; touchStart = time; }
  else drag = { x: spot.x, y: spot.y, moved: 0 };
});
canvas.addEventListener("pointermove", (event) => {
  const spot = findSpot(event);
  if (touchSpot) touchSpot = spot;
  if (!drag) return;
  drag.moved += Math.hypot(spot.x - drag.x, spot.y - drag.y);
  if (drag.moved > 12) { // a tiny wiggle is still a tap
    dragTurn -= (spot.x - drag.x) * 0.008;
    dragTilt = Math.max(-0.6, Math.min(1, dragTilt + (spot.y - drag.y) * 0.005));
  }
  drag.x = spot.x;
  drag.y = spot.y;
});
window.addEventListener("pointerup", () => {
  if (drag && drag.moved <= 12) tapTrain(drag);
  if (aboard && touchSpot && time - touchStart <= 0.2) tapTrain(touchSpot);
  drag = touchSpot = null;
});
window.addEventListener("pointercancel", () => { drag = touchSpot = null; });

// Find what is closest to your finger: a rider, their bubble, or the engine.
function tapTrain(spot) {
  if (mode !== "riding") return;
  const gap = (place) => place.deep < 1 ? Infinity : Math.hypot(place.x - spot.x, place.y - spot.y);
  const gaps = riders.map((rider) => Math.min(gap(riderOnScreen(rider)), rider.mood === "wants" ? gap(bubbleSpot(rider)) : Infinity));
  const closest = Math.min(...gaps);
  const engine = onTrain(engineSpot, 0, 2.5, 0);
  if (gap(flatSpot(engine.x, engine.y, engine.z)) < Math.min(closest, 75)) refill(); // the giant mug fills your tray
  else if (closest < 45) giveCocoa(gaps.indexOf(closest));
}

// ===== UPDATE: move things =====
function needsRefill() { return mode === "riding" && mugs === 0 && refillLeft <= 0; }

// A spot on the train in the 3D world. "car" is which car, then forward, up and sideways from its middle.
function onTrain(car, forward, up, side) {
  const spot = trackAt(trainSpot + car);
  const c = Math.cos(spot.heading), s = Math.sin(spot.heading);
  return { x: spot.x + forward * c + side * s, y: spot.y + up + forward * Math.sin(spot.slope), z: spot.z - forward * s + side * c };
}
const seatSide = -0.65; // riders sit next to the walkway
function riderSpot(rider, up) { return onTrain(rider.car, rider.x - rider.car, up, seatSide); }
function riderOnScreen(rider) {
  const spot = riderSpot(rider, 2.6);
  return flatSpot(spot.x, spot.y, spot.z);
}

function addPuff() {
  const spot = onTrain(engineSpot, 0.8, 4.5, 0);
  puffs.push({ x: spot.x + Math.random() * 0.4, y: spot.y, z: spot.z + Math.random() * 0.4, size: 0.25 + Math.random() * 0.2, age: 0 });
}

function updateTrain(seconds) {
  if (mode === "leaving" || mode === "riding") speed = Math.min(trainSpeed, speed + 5 * seconds);
  // Slow down more and more as the station gets close.
  if (mode === "arriving") speed = Math.min(trainSpeed, 0.4 + (trackLength - trainSpot) * 0.6);
  if (mode === "stopping") {
    speed = Math.max(0, speed - 14 * seconds);
    if (speed === 0) startWalking("riding");
  }
  if (mode === "station" || mode === "walking") speed = 0;

  traveled += speed * seconds;
  trainSpot += speed * seconds;

  if (mode === "leaving" && trainSpot > 12) { mode = "riding"; showButtons(); }
  // When the train rolls into a new place, show its name.
  const spot = trackAt(trainSpot);
  const placeHere = placeOnMap(spot.x, spot.z);
  if (mode === "riding" && placeHere !== placeNow) {
    placeNow = placeHere;
    placeWordsLeft = 2.5;
    [660, 880, 990].forEach((pitch, i) => beep(pitch, 0.4, 0.05, i * 0.12, "sine"));
  }
  placeWordsLeft = Math.max(0, placeWordsLeft - seconds);

  if (mode === "riding") {
    if (trackLength - trainSpot < 50) {
      mode = "arriving";
      showButtons();
      riders.forEach((rider) => { if (rider.mood === "wants") rider.mood = "resting"; });
    }
  }
  if (mode === "arriving" && trainSpot >= trackLength) {
    mode = "station";
    trainSpot = 0;
    refillLeft = 0;
    messageLeft = 0;
    message = "You earned " + coinsThisRide + " coins! Time to build.";
    toot();
    showButtons();
  }
}

function update(seconds) {
  time += seconds;
  updateTrain(seconds);
  if (mode === "walking") updateWalking(seconds);
  else updateRiders(seconds); // riders wait nicely while you explore
  if (aboard) updateAboard(seconds);
  updateGuests(seconds);
  updateCamera(seconds);
  updateFlyingItems(seconds);
  updateOutButton();
  document.getElementById("refillButton").classList.toggle("needed", needsRefill());
  if (mode === "riding") {
    crystalLeft = Math.max(0, crystalLeft - seconds);
    gumdropLeft = Math.max(0, gumdropLeft - seconds);
    teapotLeft = Math.max(0, teapotLeft - seconds);
  }
  if (messageLeft > 0) {
    messageLeft -= seconds;
    if (messageLeft <= 0) message = "";
  }
  cheerTime = Math.max(0, cheerTime - seconds);
  popping = Math.min(1, popping + seconds * 1.5);

  if (refillLeft > 0) {
    refillLeft -= seconds;
    if (refillLeft <= 0) {
      mugs = mugsOnTray;
      beep(660, 0.12); beep(990, 0.2, 0.08, 0.1); // ding! ready to serve
    }
  }
  for (const mug of flyingMugs) {
    mug.part += seconds * 2.2;
    if (mug.part >= 1) mugLands(mug.rider, mug.rightTopping, mug.inPerson);
  }
  flyingMugs = flyingMugs.filter((mug) => mug.part < 1);

  puffWait -= seconds;
  if (puffWait <= 0) { addPuff(); puffWait = speed > 1 ? 0.14 : 0.6; }
  for (const puff of puffs) {
    puff.age += seconds;
    puff.y += 1.3 * seconds;
  }
  puffs = puffs.filter((puff) => puff.age < 2.5);
  popWords.forEach((word) => { word.age += seconds; });
  popWords = popWords.filter((word) => word.age < 1.2);
}

// ===== DRAW: the 3D world =====
function draw3D() {
  startFrame(camera.eye, camera.look, skyColor);
  drawGroundAndSky();
  drawScenery();
  drawTown();
  drawTrack();
  drawCave();
  drawMaze();
  if (saved.built.includes("aurora")) drawAurora(time);
  if (canSee(0, -12, 80, 260)) drawStation(saved.built, newest, popping, time);
  if (canSee(0, -12, 30, 120)) drawGuests();

  // Every car sits on its own bit of track, so the train bends around corners.
  const paint = paints[saved.paint] || paints[0];
  drawOnTrack(trainSpot + engineSpot, () => drawEngine(0, paint, traveled, time));
  for (const car of carSpots()) {
    const place = trackAt(trainSpot + car);
    if (!canSee(place.x, place.z, 5, 200)) continue;
    drawOnTrack(trainSpot + car, () => {
      drawCar(0, paint, traveled, time, aboard && camera.pitch > 0.4); // no roof when you look from above
      save3D();
      move3D(0, animalRiders ? 0.1 : 0, seatSide);
      for (const rider of riders) if (Math.abs(rider.car - car) < 0.1) drawRider(rider, rider.x - car, time);
      restore3D();
      if (aboard && carYouAreIn() === car) drawAboard(car);
    });
  }
  for (const mug of flyingMugs) {
    const from = mug.inPerson && aboard ? insideSpot(2) : onTrain(engineSpot, 0.8, 4, 0), to = riderSpot(mug.rider, 2);
    const between = (a, b) => a + (b - a) * mug.part;
    drawMug(between(from.x, to.x), between(from.y, to.y) + Math.sin(mug.part * Math.PI) * (mug.inPerson ? 0.4 : 3.5), between(from.z, to.z), 0.7, "#ff6b6b", mug.rider.given);
  }
  drawThingsInSnow();
  if (mode === "walking") drawExplorer();
  for (const puff of puffs) {
    const size = puff.size * (1 + puff.age);
    shape3D("ball", puff.x, puff.y, puff.z, size, size * 0.85, size, "#ffffff", 0.5, 0.75 * (1 - puff.age / 2.5));
  }
  finishFrame();
}

// ===== DRAW: the words on top =====
// Finds where a 3D spot lands on the flat screen. If deep is below 0, it is behind the camera.
function flatSpot(x, y, z) {
  const m = cameraMatrix;
  const deep = m[3] * x + m[7] * y + m[11] * z + m[15];
  return {
    deep,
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
    const x = wide - ((wide - flake.x + traveled * 4 * flake.size) % wide); // the wind blows harder when you go fast
    const y = (flake.y + time * 22 * flake.size) % tall;
    pen.beginPath();
    pen.arc(x, y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

function bubbleSpot(rider) {
  const place = riderSpot(rider, 5.2);
  const spot = flatSpot(place.x, place.y, place.z);
  if (rider.seat % 2) spot.y -= 32; // every other bubble floats higher, so they don't bump
  return spot;
}

function drawBubble(rider) {
  const spot = bubbleSpot(rider);
  if (spot.deep < 1) return;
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
  drawToppingPicture(pen, toppings[rider.order].id, spot.x, y, 26);
  if (rider.warmth <= 0) write("🥶", spot.x + 16, y - 16, 16);
}

// Tells you when to refill: a big warning when the tray is empty, and a small one for the last mug.
function drawRefillWarning() {
  if (needsRefill()) {
    const grow = 1 + Math.sin(time * 8) * 0.08; // it pulses so you can't miss it
    write("☕ REFILL! ☕", wide / 2, 66, 38 * grow, "#ff6b6b");
    write("Press R, or tap the Refill button", wide / 2, 99, 18);
  } else if (mode === "riding" && refillLeft > 0) {
    write("Filling up...", wide / 2, 66, 24, "#ffd166");
  } else if (mode === "riding" && mugs === 1) {
    write("Last one!", wide - 64, 170, 15, "#ffd166");
  }
}

// Arrows at the edges tell you how many thirsty riders are off the screen.
const edgeArrows = [{ x: 38, y: 140, side: -1 }, { x: wide - 38, y: 200, side: 1 }];
function thirstyRiders(side) {
  return riders.filter((rider) => {
    if (rider.mood !== "wants") return false;
    const spot = riderOnScreen(rider);
    return side < 0 ? spot.x < 10 : spot.x > wide - 10;
  });
}
function drawEdgeArrows() {
  if (mode !== "riding") return;
  for (const arrow of edgeArrows) {
    const count = thirstyRiders(arrow.side).length;
    if (count === 0) continue;
    pen.beginPath();
    pen.arc(arrow.x, arrow.y, 27, 0, Math.PI * 2);
    pen.fillStyle = "#e2405a";
    pen.fill();
    write(arrow.side < 0 ? "◀ " + count : count + " ▶", arrow.x, arrow.y, 20);
  }
}
// Tapping an arrow slides the camera to the closest thirsty rider on that side.
function tappedArrow(spot) {
  for (const arrow of edgeArrows) {
    const thirsty = thirstyRiders(arrow.side);
    if (thirsty.length === 0 || Math.hypot(spot.x - arrow.x, spot.y - arrow.y) > 34) continue;
    const gap = (rider) => Math.abs(rider.seat - chosen);
    chosen = thirsty.reduce((best, rider) => (gap(rider) < gap(best) ? rider : best)).seat;
    return true;
  }
  return false;
}

function drawRideWords() {
  // Your tray of mugs.
  const showing = refillLeft > 0 ? Math.floor((1 - refillLeft / refillSeconds) * mugsOnTray) : mugs;
  for (let i = 0; i < mugsOnTray; i++) {
    pen.globalAlpha = i < showing ? 1 : 0.25;
    write("☕", wide - 24 - i * 32, 26, 24);
  }
  pen.globalAlpha = 1;
  if (mode !== "walking") for (const rider of riders) if (rider.mood === "wants") drawBubble(rider);
  // Show the magic items that are working right now, one under the other.
  const powers = [["💎 No cold! ", crystalLeft], ["🍬 Double tips! ", gumdropLeft], ["🫖 Endless cocoa! ", teapotLeft]].filter((power) => power[1] > 0);
  powers.forEach(([words, left], i) => write(words + Math.ceil(left), 14, 56 + i * 26, 18, "#ffe0f2", "left"));
  if (mode === "riding") {
    const under = onTrain(riders[chosen].car, riders[chosen].x - riders[chosen].car, 0, 0);
    const spot = flatSpot(under.x, under.y, under.z);
    if (spot.deep > 1) write("▲", spot.x, spot.y + 24, 22, "#ffd166");
    if (mugs === 0 && refillLeft <= 0) {
      const mugPlace = onTrain(engineSpot, 0.8, 6, 0);
      const mugSpot = flatSpot(mugPlace.x, mugPlace.y, mugPlace.z);
      if (mugSpot.deep > 1) write("Refill!", mugSpot.x, mugSpot.y + Math.sin(time * 8) * 4, 20, "#ffd166");
    }
  }
}

function drawWords() {
  pen.clearRect(0, 0, wide, tall);
  drawSnowfall();
  write("🟡 " + saved.coins, 14, 26, 24, "#ffd166", "left");
  const sign = flatSpot(0, 7.1, -6.75);
  if (sign.deep > 5 && sign.deep < 80 && camera.eye[2] > -5 && !youAreInHall()) write(stationName, sign.x, sign.y, 20 * 28 / sign.deep, "#ffe9a0");
  const atStation = mode === "station" || (mode === "walking" && walkFrom === "station");
  if (!atStation) drawRideWords();
  drawGuestWords();
  drawAboardWords();
  if (!buildOpen) drawMap();
  drawFlyingItems();
  for (const word of popWords) {
    const place = riderSpot(word.rider, 5 + word.age * 1.5);
    const spot = flatSpot(place.x, place.y, place.z);
    if (spot.deep > 1) write(word.words, spot.x, spot.y, 22, "#ffd166");
  }
  if (!atStation && !aboard) drawEdgeArrows();
  if (!atStation) drawRefillWarning(); // last, so the bubbles can't cover it
  if (placeWordsLeft > 0 && placeNow) write(placeNow.name, wide / 2, needsRefill() || refillLeft > 0 ? 145 : 90, 34, "#ffffff");
  const hint = mode === "riding" && aboard ? "Walk up to a bubble, pick the topping (1, 2, 3), then press Space or tap the rider!" : mode === "riding" ? "Pick the topping in the bubble (1, 2, 3), then tap the rider (or ← → and Space)." : "";
  write(message || hint, buildOpen ? 250 : wide / 2, tall - 24, buildOpen ? 15 : 18);
}

// ===== GAME LOOP: update and draw, over and over =====
updateCamera(10); // start with the camera already in place
let lastTime = performance.now();
function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  if (!backpackOpen) update(seconds); // looking in your backpack pauses the game
  draw3D();
  drawWords();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
