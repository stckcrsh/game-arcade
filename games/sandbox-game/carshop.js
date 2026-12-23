// ===== CAR SHOP: new kinds of cars, and a shop where you buy them =====
// Every car has a "model". The old boxy car is "classic". The new ones are below.
// speed and pickup are compared to a classic car: 1.5 = one and a half times as much.
// seat is where the driver's head goes: how far down, and how far forward.

const carModels = {
  classic: { name: "Classic Car", speed: 1, pickup: 1, seat: [-0.6, -0.1] },
  truck:   { name: "Pickup Truck", speed: 1.05, pickup: 0.9, seat: [-0.25, 0.6], price: 40, colors: ["#3a5a40", "#1d3557", "#b23a48", "#e9c46a"] },
  sports:  { name: "Sports Car", speed: 1.35, pickup: 1.4, seat: [-0.85, -0.3], price: 80, colors: ["#e63946", "#ffbe0b", "#3a86ff", "#fb5607"] },
  super:   { name: "Super Car", speed: 1.8, pickup: 1.9, seat: [-1.05, -0.3], price: 160, colors: ["#80ff00", "#8338ec", "#ff006e", "#f8f9fa"], glow: ["#00e5ff", "#ff00ff", "#00ff9d", "#ffd23f"] },
  // The fastest car in the city, made of shining diamond!
  diamond: { name: "Diamond Speedster", speed: 2.6, pickup: 3, seat: [-1.1, -0.35], price: 500, colors: ["#b9f2ff"], glow: ["#ffffff"] },
  // A helicopter! speed is how fast it flies forward. Buy one at the helicopter stalls (in sky.js).
  heli: { name: "Helicopter", speed: 1.4, pickup: 1, seat: [-0.1, 0.6], flies: true, price: 250, colors: ["#e63946", "#3a86ff", "#ffbe0b", "#2a9d8f"] },
  // Santa's kind of sleigh: it flies just like a helicopter (hold jump to go up). seat has a third number: how far to the side.
  sleigh: { name: "Flying Sleigh", speed: 1.3, pickup: 1, seat: [-0.1, 0.35, 0], price: 300, colors: ["#c1121f"], flies: true },
  // Reindeer from the parks (in winter.js). You can't buy them: just hop on!
  reindeer: { name: "Reindeer", speed: 0.8, pickup: 1.8, seat: [0.3, -0.05, 0] },
  rednose: { name: "Red-Nosed Reindeer", speed: 1.3, pickup: 2.4, seat: [0.3, -0.05, 0] },
};
const carIcons = { truck: "🛻", sports: "🏎️", super: "⚡", diamond: "💎", heli: "🚁", sleigh: "🛷" };

// The car shop sells the new models. They go in the same list as everything else for sale,
// so the price tags and the BUY button work for them too.
for (const key of ["truck", "sports", "super", "diamond", "heli", "sleigh"]) {
  itemTypes[key] = { key, name: carModels[key].name, icon: carIcons[key], price: carModels[key].price, car: true };
}
shopItems.cars = ["truck", "sports", "super", "diamond"];

// Traffic and parked cars are sometimes new models too (but super cars you have to buy!).
function randomModel(randomMaker) {
  return pickWith(randomMaker, ["classic", "classic", "classic", "sports", "truck"]);
}

// Buying a car: it gets parked on the street right outside the shop, and it's yours.
function buyCar(key, stand) {
  if (stand.spawn) { // a helicopter: it appears on the helipad next to the stall
    const model = carModels[key];
    leftCars.push({ x: stand.spawn.x, y: stand.spawn.y, z: stand.spawn.z, facing: 0, color: pickWith(Math.random, model.colors), model: key, owned: true, speed: 0, vx: 0, vz: 0, braking: false });
    note("Your " + model.name + " is waiting for you! Press E next to it to fly.");
    return;
  }
  const shop = roomAround(stand.x, stand.z);
  const cell = cellAt(shop.x, shop.z);
  const model = carModels[key];
  const color = pickWith(Math.random, model.colors);
  const spot = { x: shop.x, z: cell.z - 11.8 }; // the parking lane in front of the shop
  // If a parked car is in the way, it gets towed away.
  cell.solids = cell.solids.filter((s) => !((s.kind === "car" || s.kind === "cabin") && Math.abs(s.x - spot.x) < 4 && Math.abs(s.z - spot.z) < 3));
  const glow = model.glow ? model.glow[model.colors.indexOf(color)] : null;
  leftCars.push({ ...spot, facing: Math.PI / 2, color, glow, model: key, owned: true, speed: 0, vx: 0, vz: 0, braking: false });
  note("Your new " + model.name + " is parked outside! Press E next to it to drive.");
}

// Does it fly? (helicopters and sleighs)
function flies(car) { return !!carModels[car.model || "classic"].flies; }

// How fast this car goes, and how quickly it speeds up.
function topSpeedOf(car) { return driveTopSpeed * carModels[car.model || "classic"].speed; }
function pickupOf(car) { return carAcceleration * carModels[car.model || "classic"].pickup; }

// ----- Drawing the new cars -----
// Like drawCar: +z is the front of the car, +x is its left side.
function drawFancyCar(car) {
  save3D();
  move3D(car.x, car.y || 0, car.z); // y is how high up it is: only helicopters leave the ground
  turnY(car.facing);
  if (car.model === "heli") drawHeli(car); // in sky.js
  else if (car.model === "sleigh") drawFlyingSleigh(car); // these three are in winter.js
  else if (isReindeer(car)) drawRideDeer(car);
  else if (car.model === "sports") drawSportsCar(car);
  else if (car.model === "super") drawSuperCar(car);
  else if (car.model === "diamond") drawDiamondCar(car);
  else drawTruck(car);
  restore3D();
}

function drawWheels(spread, length, size, rimColor) {
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      shape3D("box", side * spread, size / 2, end * length, 0.32, size, size, "#1a1a1a");                // tire
      shape3D("box", side * (spread + 0.17), size / 2, end * length, 0.04, size * 0.6, size * 0.6, rimColor); // shiny rim
    }
  }
}

function drawSportsCar(car) {
  const c = car.color, brake = car.braking;
  shape3D("box", 0, 0.5, 0, 1.95, 0.5, 4.2, c);                        // low body
  shape3D("box", 0, 0.4, 2.15, 1.85, 0.3, 0.3, c);                     // pointy nose
  shape3D("box", 0, 0.98, -0.35, 1.6, 0.5, 1.9, c);                    // small cabin
  shape3D("box", 0, 0.98, -0.35, 1.62, 0.32, 1.5, "#1b2733");          // side windows
  shape3D("box", 0, 0.98, -0.35, 1.35, 0.32, 1.92, "#1b2733");         // front and back windows
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.25, 0.76, 0, 0.22, 0.02, 4.22, "#ffffff");      // racing stripes
    shape3D("box", side * 0.25, 1.24, -0.35, 0.22, 0.02, 1.9, "#ffffff");
    shape3D("box", side * 0.65, 0.55, 2.11, 0.45, 0.1, 0.04, "#fff6c0", 0.9); // slim headlights
    shape3D("box", side * 0.6, 0.92, -1.9, 0.08, 0.4, 0.08, "#222222");     // spoiler posts
    shape3D("ball", side * 0.35, 0.3, -2.12, 0.07, 0.07, 0.07, "#555555");  // exhaust pipes
  }
  shape3D("box", 0, 1.15, -1.95, 1.9, 0.06, 0.4, "#222222");           // spoiler wing
  shape3D("box", 0, 0.6, -2.11, 1.7, 0.1, 0.04, brake ? "#ff3030" : "#a01010", brake ? 1 : 0.4); // taillight strip
  drawWheels(0.9, 1.35, 0.72, "#ffd23f");
}

function drawSuperCar(car) {
  const c = car.color, brake = car.braking;
  shape3D("disc", 0, 0.1, 0, 1.4, 1, 2.6, car.glow || "#00e5ff", 1, 0.5);  // glowing light under the car
  shape3D("box", 0, 0.42, 0, 2.05, 0.4, 4.4, c);                       // very low body
  shape3D("box", 0, 0.55, -1.2, 2, 0.3, 1.8, c);                       // engine bump at the back
  shape3D("ball", 0, 0.8, -0.2, 0.8, 0.38, 1.5, "#1b2733", 0.2);       // bubble glass roof
  shape3D("box", 0, 0.63, 1.2, 0.3, 0.02, 2, "#111111");               // stripe on the hood
  for (const side of [-1, 1]) {
    shape3D("box", side * 1.03, 0.5, -0.9, 0.04, 0.25, 0.9, "#111111");    // air intakes on the sides
    shape3D("box", side * 0.7, 0.5, 2.21, 0.5, 0.06, 0.04, "#e0f7ff", 1);  // thin glowing headlights
    shape3D("box", side * 0.7, 0.85, -2.0, 0.08, 0.4, 0.08, "#111111");    // wing posts
  }
  shape3D("box", 0, 1.08, -2.05, 2.1, 0.06, 0.5, "#111111");           // big rear wing
  shape3D("box", 0, 0.55, -2.21, 1.9, 0.08, 0.04, brake ? "#ff3030" : "#c01010", brake ? 1 : 0.6);
  drawWheels(0.95, 1.45, 0.66, "#d0d0d0");
}

// The Diamond Speedster: low and pointy, see-through shiny diamond, with sparkles that twinkle.
function drawDiamondCar(car) {
  const time = performance.now() / 1000;
  const shine = 0.45 + 0.25 * Math.sin(time * 3); // the diamond shimmers
  const brake = car.braking;
  shape3D("disc", 0, 0.1, 0, 1.5, 1, 2.7, "#ffffff", 1, 0.45);           // white glow under the car
  shape3D("box", 0, 0.38, 0, 2.1, 0.36, 4.5, "#b9f2ff", shine);           // very low body
  shape3D("box", 0, 0.3, 2.0, 2.0, 0.2, 0.9, "#d6f8ff", shine + 0.1);     // sharp pointy nose
  shape3D("box", 0, 0.62, -1.45, 1.9, 0.22, 1.3, "#d6f8ff", shine);       // engine at the back
  shape3D("box", 0, 0.72, -0.25, 1.5, 0.34, 1.7, "#7fdcff", shine);       // low cabin
  shape3D("box", 0, 0.73, -0.25, 1.52, 0.22, 1.3, "#1b2733", 0.3);        // side windows
  shape3D("box", 0, 0.73, -0.25, 1.3, 0.22, 1.72, "#1b2733", 0.3);        // front and back windows
  shape3D("ball", 0, 0.52, 1.3, 0.24, 0.12, 0.34, "#ffffff", 1);          // a big diamond gem on the hood
  for (const side of [-1, 1]) {
    for (const z of [0.9, -0.9]) shape3D("box", side * 1.06, 0.42, z, 0.04, 0.16, 1, "#ffffff", 1); // shiny cut edges
    shape3D("box", side * 0.75, 0.42, 2.26, 0.5, 0.05, 0.04, "#ffffff", 1);  // thin glowing headlights
    shape3D("box", side * 0.75, 0.78, -2.05, 0.07, 0.35, 0.07, "#e0faff");  // wing posts
    shape3D("box", side * 0.7, 0.45, -2.26, 0.5, 0.08, 0.04, brake ? "#ff3030" : "#c01010", brake ? 1 : 0.6);
  }
  shape3D("box", 0, 0.98, -2.1, 2.2, 0.05, 0.45, "#e0faff", 0.8);        // rear wing
  drawWheels(1.0, 1.5, 0.64, "#e0faff");
  // Sparkles pop on and off all over the car.
  for (let k = 0; k < 6; k++) {
    const twinkle = Math.sin(time * 5 + k * 1.7);
    if (twinkle < 0.5) continue;
    const size = 0.05 + (twinkle - 0.5) * 0.12;
    shape3D("ball", Math.sin(k * 2.1) * 0.95, 0.6 + (k % 3) * 0.2, Math.cos(k * 1.3) * 2, size, size, size, "#ffffff", 1);
  }
}

function drawTruck(car) {
  const c = car.color, brake = car.braking;
  shape3D("box", 0, 0.8, 0, 2, 0.6, 4.4, c);                           // lower body
  shape3D("box", 0, 1.5, 0.65, 1.9, 0.85, 1.7, c);                     // cab
  shape3D("box", 0, 1.6, 0.65, 1.92, 0.45, 1.3, "#2a3644");            // side windows
  shape3D("box", 0, 1.6, 0.65, 1.6, 0.45, 1.72, "#2a3644");            // front and back windows
  shape3D("box", 0, 1.12, -1.15, 1.8, 0.05, 2, "#333333");             // floor of the open back
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.95, 1.3, -1.15, 0.1, 0.4, 2.1, c);             // sides of the back
    shape3D("box", side * 0.7, 0.95, 2.21, 0.35, 0.25, 0.04, "#fff6c0", 0.9); // headlights
    shape3D("box", side * 0.8, 1.0, -2.21, 0.25, 0.3, 0.04, brake ? "#ff3030" : "#a01010", brake ? 1 : 0.4);
  }
  shape3D("box", 0, 1.3, -2.15, 2, 0.4, 0.1, c);                       // tailgate
  shape3D("box", 0, 0.9, 2.21, 0.9, 0.35, 0.04, "#c0c0c0");            // big shiny grille
  for (const end of [-1, 1]) shape3D("box", 0, 0.55, end * 2.25, 2.05, 0.2, 0.12, "#c0c0c0"); // bumpers
  for (const x of [-0.4, 0, 0.4]) shape3D("ball", x, 1.97, 1.2, 0.08, 0.06, 0.06, "#ffd23f", 0.8); // roof lights
  drawWheels(0.95, 1.4, 0.9, "#c0c0c0");
}

// ----- Inside the car shop -----
// A car on a slowly turning platform. Stand next to it to see its price and buy it.
function drawCarStand(stand, time) {
  const special = stand.item === "diamond"; // the diamond car gets a glowing platform
  shape3D("disc", stand.x, 0.2, stand.z, 2.4, 1, 2.4, special ? "#7fdcff" : "#cfd8dc", special ? 1 : 0.4);
  shape3D("disc", stand.x, 0.21, stand.z, 2.2, 1, 2.2, special ? "#e0faff" : "#eceff1", special ? 0.8 : 0.4);
  const model = carModels[stand.item];
  drawCar({ x: stand.x, z: stand.z, facing: time * 0.4 + stand.x, color: model.colors[stand.colorNumber % model.colors.length], glow: model.glow ? model.glow[stand.colorNumber % model.glow.length] : null, model: stand.item, braking: false });
}

// Balloons tied to the floor, because car shops always have balloons.
function drawBalloons(thing, time) {
  for (let n = 0; n < 3; n++) {
    const sway = Math.sin(time * 1.5 + n * 2) * 0.08;
    const x = thing.x + (n - 1) * 0.3 + sway, z = thing.z + sway * 0.5, top = 2 + n * 0.2;
    shape3D("box", (thing.x + x) / 2, top / 2, z, 0.01, top, 0.01, "#ffffff");
    shape3D("ball", x, top + 0.2, z, 0.2, 0.25, 0.2, ["#e63946", "#ffd23f", "#3a86ff"][n], 0.3);
  }
}

function drawTireStack(thing) {
  for (let n = 0; n < 4; n++) shape3D("ball", thing.x, 0.3 + n * 0.24, thing.z, 0.45, 0.13, 0.45, n % 2 ? "#2a2a2a" : "#1a1a1a"); // a pile of tires
}

// ----- A free Diamond Speedster that shows up somewhere in the city -----
// Every diamondEvery seconds (a setting in game.js), one appears parked on a street,
// with a sparkly beam over it. Find it and it's yours. The police don't mind!
let wildDiamond = null; // the free diamond car waiting to be found, or null
let diamondClock = 20; // the first one comes quite soon

function updateWildDiamond(seconds) {
  if (wildDiamond) return; // only one at a time
  diamondClock -= seconds;
  if (diamondClock > 0) return;
  diamondClock = diamondEvery;
  // Pick a street that isn't too close, and isn't too far either.
  for (let tries = 0; tries < 30; tries++) {
    const cell = cells[1 + Math.floor(Math.random() * (cityBlocks - 2))][1 + Math.floor(Math.random() * (cityBlocks - 2))];
    const spot = { x: cell.x + (Math.random() * 2 - 1) * 7, z: cell.z - 11.8 };
    const distance = Math.hypot(spot.x - player.x, spot.z - player.z);
    if (distance < 40 || distance > 110) continue;
    // Tow away any parked car in the way.
    cell.solids = cell.solids.filter((s) => !((s.kind === "car" || s.kind === "cabin") && Math.abs(s.x - spot.x) < 4 && Math.abs(s.z - spot.z) < 3));
    wildDiamond = { ...spot, facing: Math.PI / 2, color: "#b9f2ff", glow: "#ffffff", model: "diamond", owned: true, speed: 0, vx: 0, vz: 0, braking: false };
    leftCars.push(wildDiamond);
    note("💎 A Diamond Speedster appeared somewhere in the city! Look for the sparkly beam!");
    beep([1319, 1568, 2093], 0.1);
    return;
  }
}

// Called when you get into a car you left (or found): was it the free diamond car?
function checkFoundDiamond(car) {
  if (car !== wildDiamond) return;
  wildDiamond = null;
  diamondClock = diamondEvery;
  note("💎 You found the Diamond Speedster! It's yours, and the police don't mind!");
  beep([1047, 1319, 1568, 2093], 0.1);
}

// A sparkly beam over the free diamond car, so you can find it from far away.
function drawWildDiamond(eye, time) {
  if (!wildDiamond) return;
  const d = wildDiamond;
  shape3D("box", d.x, 24, d.z, 1, 40, 1, "#b9f2ff", 1, 0.3 + Math.sin(time * 4) * 0.1); // starts high, above the camera
  for (let n = 0; n < 6; n++) { // sparkles spinning round the beam
    const a = time * 2 + n * 1.05;
    shape3D("ball", d.x + Math.cos(a) * 1.5, 5 + n * 3 + Math.sin(time * 3 + n), d.z + Math.sin(a) * 1.5, 0.2, 0.2, 0.2, "#ffffff", 1);
  }
}

// A label floating over it, when it's not too far away.
function drawWildDiamondLabel() {
  if (!wildDiamond) return;
  const distance = Math.hypot(wildDiamond.x - player.x, wildDiamond.z - player.z);
  if (distance > 120) return;
  const spot = toScreen(wildDiamond.x, 4, wildDiamond.z);
  if (!spot) return;
  pen.textAlign = "center";
  pen.font = "bold 16px system-ui";
  pen.strokeStyle = "rgba(0,0,0,0.6)";
  pen.lineWidth = 4;
  pen.fillStyle = "#b9f2ff";
  const words = "💎 Free Diamond Speedster! " + Math.round(distance) + "m";
  pen.strokeText(words, spot.x, spot.y);
  pen.fillText(words, spot.x, spot.y);
  pen.textAlign = "left";
}

// ----- Your own Diamond Speedster, waiting for you when the game starts -----
function addStartDiamond() {
  const park = cells[startCell][startCell];
  const spot = { x: player.x + 12, z: park.z - 11.8 }; // in the parking lane, just down the street from you
  park.solids = park.solids.filter((s) => !((s.kind === "car" || s.kind === "cabin") && Math.abs(s.x - spot.x) < 4 && Math.abs(s.z - spot.z) < 3));
  leftCars.push({ ...spot, facing: Math.PI / 2, color: "#b9f2ff", glow: "#ffffff", model: "diamond", owned: true, speed: 0, vx: 0, vz: 0, braking: false });
  note("💎 Your Diamond Speedster is parked just down the street! Walk up to it and press E.");
}
