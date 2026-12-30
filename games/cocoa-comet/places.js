// ===== PLACES: what you ride through =====
// Each ride goes: Snowy Hills, Glimmer Cave, Sugarpuff Forest, then home.
// "from" and "to" are parts of the ride: 0 is the start and 1 is the end.
const places = [
  { id: "cave",  name: "🧊 Glimmer Cave",     from: 0.22, to: 0.5,  ground: "#a9d8f5" },
  { id: "candy", name: "🍭 Sugarpuff Forest", from: 0.56, to: 0.92, ground: "#ffd3e8" },
];
const hills = { id: "hills", name: "⛰️ Snowy Hills", ground: "#dfe9ff" };

// Which place is at this spot? x is 0 at the middle of the screen.
// Asking about each spot (not the whole screen) lets new places slide in from the side.
function placeAt(x) {
  const part = (x + traveled - rideStart) / (trainSpeed * rideSeconds);
  return places.find((place) => part >= place.from && part < place.to) || hills;
}

const crystalColors = ["#7fe3ff", "#a9b8ff", "#d7a6ff"];
const candyColors = ["#ff7eb6", "#8be0c0", "#ffd166", "#b79cff", "#7fc8ff"];

// One piece of cave: a wall, a roof, icicles and glowing crystals.
function drawCavePiece(x, number) {
  const bumpy = number * 5 % 3;
  shape3D("box", x, 6, -14 - bumpy * 0.5, 6.02, 12, 3, bumpy === 1 ? "#4a7fc0" : "#3f70b3");
  shape3D("box", x, 15 + bumpy * 0.3, -8.5, 6.02, 7, 12, bumpy === 2 ? "#5a93d2" : "#4a7fc0");
  for (let i = 0; i < 3; i++) { // icicles are cones stretched downwards
    shape3D("cone", x - 2 + i * 2, 11.8 + bumpy * 0.3, -4 - i * 2, 0.4, -1.4 - (number + i) % 3 * 0.7, 0.4, "#c8efff", 0.3);
  }
  for (let i = 0; i < 3; i++) {
    const glow = 0.6 + Math.sin(time * 2 + number + i * 2) * 0.3;
    save3D();
    move3D(x - 0.5 + i * 0.8, 0, -8.5 + i % 2);
    turnZ(0.4 - i * 0.4);
    shape3D("cone", 0, 0, 0, 0.6, 3 + (number + i) % 3 * 1.3, 0.6, crystalColors[(number + i) % 3], glow);
    restore3D();
  }
}

function drawLollipop(x, z, size, number) {
  const color = candyColors[number % candyColors.length];
  save3D();
  move3D(x, 0, z);
  stretch3D(size, size, size);
  shape3D("drum", 0, 0, 0, 0.12, 3, 0.12, "#ffffff");
  move3D(0, 3.6, 0);
  turnX(Math.PI / 2); // turn the flat drums to face us
  shape3D("drum", 0, 0, 0, 1.2, 0.3, 1.2, color);
  shape3D("drum", 0, 0.05, 0, 0.85, 0.3, 0.85, "#ffffff");
  shape3D("drum", 0, 0.1, 0, 0.5, 0.3, 0.5, color);
  restore3D();
}

function drawCupcakeHouse(x, z, number) {
  shape3D("drum", x, 0, z, 1.7, 2.2, 1.7, "#c98552");
  shape3D("box", x, 0.7, z + 1.65, 0.8, 1.4, 0.2, "#6b3a1e");
  const icing = candyColors[number % candyColors.length];
  for (let i = 0; i < 3; i++) shape3D("ball", x, 2.4 + i * 0.75, z, 2 - i * 0.55, 0.7, 2 - i * 0.55, icing);
  shape3D("ball", x, 4.75, z, 0.35, 0.35, 0.35, "#ff3b4f", 0.3);
}

// The plants change to match the place they are standing in.
function drawPlant(x, z, size, number) {
  const place = placeAt(x);
  if (place.id === "hills") drawPine(x, z, size);
  if (place.id === "candy") {
    if (number % 3 === 0) shape3D("ball", x, 0.3, z, size * 1.2, size * 1.4, size * 1.2, candyColors[number % 5]); // a gumdrop
    else drawLollipop(x, z, size, number);
  }
}

function drawPlaces() {
  shape3D("box", 0, -0.5, -20, 180, 1, 90, hills.ground);
  for (let i = 0; i < 20; i++) {
    const x = loopAround(i * 6 - traveled, 120);
    const place = placeAt(x);
    if (place !== hills) shape3D("box", x, -0.03, -15, 6.3, 0.12, 72, place.ground);
    if (place.id === "cave") drawCavePiece(x, i);
  }
  for (let i = 0; i < 30; i++) drawPlant(loopAround(i * 4 - traveled, 120), -16 - (i * 11 % 17), 1.1 + (i % 4) * 0.25, i);
  for (let i = 0; i < 5; i++) {
    const x = loopAround(i * 24 + 9 - traveled, 120);
    const z = -15 - (i % 2) * 4;
    if (placeAt(x).id === "hills") drawHouse(x, z, i);
    if (placeAt(x).id === "candy") drawCupcakeHouse(x, z, i);
  }
}
