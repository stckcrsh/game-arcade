// ===== PLACES: the big map and everything on it =====
// Each place is a big oval: x and z are its middle, wideX and wideZ are how far it reaches.
const mapMiddle = { x: 0, z: 180 };
const mapSize = 262; // how far you can walk from the middle
const places = [
  { id: "cave",  name: "🧊 Glimmer Cave",     x: 162,  z: 205, wideX: 72, wideZ: 72,  ground: "#a9d8f5" },
  { id: "lake",  name: "🌉 Moonbeam Bridge",  x: 85,   z: 347, wideX: 85, wideZ: 44,  ground: "#8cc8f2" },
  { id: "candy", name: "🍭 Sugarpuff Forest", x: -100, z: 270, wideX: 95, wideZ: 108, ground: "#ffd3e8" },
  { id: "town",  name: "🏮 Lantern Town",     x: -170, z: 76,  wideX: 84, wideZ: 78,  ground: "#cdc6e0" },
];
const hills = { id: "hills", name: "⛰️ Snowy Hills", ground: "#dfe9ff" };

function placeOnMap(x, z) {
  return places.find((place) => Math.hypot((x - place.x) / place.wideX, (z - place.z) / place.wideZ) < 1) || hills;
}

const crystalColors = ["#7fe3ff", "#a9b8ff", "#d7a6ff"];
const candyColors = ["#ff7eb6", "#8be0c0", "#ffd166", "#b79cff", "#7fc8ff"];

// ----- The cave: walls and a roof that follow the track -----
const caveWide = 17, caveTall = 15;
const cavePieces = [];
const caveWalls = [];
for (let far = 0; far < trackLength; far += 6) {
  const spot = trackAt(far);
  if (placeOnMap(spot.x, spot.z).id !== "cave") continue;
  cavePieces.push(spot);
  for (const side of [-1, 1]) {
    caveWalls.push({ x: spot.x + side * caveWide * Math.sin(spot.heading), z: spot.z + side * caveWide * Math.cos(spot.heading),
                     heading: spot.heading, halfX: 4.2, halfZ: 1 });
  }
}

function drawCave() {
  cavePieces.forEach((spot, number) => {
    if (!canSee(spot.x, spot.z, 20, 190)) return;
    const bumpy = number * 5 % 3;
    save3D();
    move3D(spot.x, 0, spot.z);
    turnY(spot.heading);
    for (const side of [-1, 1]) {
      // Like a dollhouse: skip a wall when the camera is behind it, so you can always see in.
      const wall = caveWalls[number * 2 + (side + 1) / 2];
      const inFront = side * ((camera.eye[0] - wall.x) * Math.sin(spot.heading) + (camera.eye[2] - wall.z) * Math.cos(spot.heading)) < 0;
      if (!inFront) continue;
      shape3D("box", 0, caveTall / 2, side * (caveWide + bumpy * 0.4), 8.4, caveTall, 2, bumpy === 1 ? "#4a7fc0" : "#3f70b3");
      for (let i = 0; i < 2; i++) {
        const glow = 0.6 + Math.sin(time * 2 + number + i * 2) * 0.3;
        shape3D("cone", i * 2.5 - 1, 0, side * (caveWide - 3 - i), 0.8, 3 + (number + i) % 3 * 1.6, 0.8, crystalColors[(number + i) % 3], glow);
      }
    }
    if (camera.eye[1] < caveTall) {
      shape3D("box", 0, caveTall + 1 + bumpy * 0.3, 0, 8.4, 2, caveWide * 2 + 2, bumpy === 2 ? "#5a93d2" : "#4a7fc0");
      for (let i = 0; i < 3; i++) { // icicles are cones stretched downwards
        shape3D("cone", i * 2 - 2, caveTall, -9 + i * 9, 0.5, -1.6 - (number + i) % 3 * 0.8, 0.5, "#c8efff", 0.3);
      }
    }
    restore3D();
  });
}

// ----- Things standing around the map -----
// luck gives a number from 0 to 1 that looks random but is the same every time, so the map never changes.
function luck(number) {
  const messy = Math.sin(number * 127.1 + 3) * 43758.5453;
  return messy - Math.floor(messy);
}

const scenery = [];
for (let n = 0; n < 2100; n++) {
  const x = mapMiddle.x + (luck(n) - 0.5) * 590;
  const z = mapMiddle.z + (luck(n + 5000) - 0.5) * 590;
  const place = placeOnMap(x, z).id;
  const nearTrack = trackDistance(x, z);
  if (Math.hypot(x - mapMiddle.x, z - mapMiddle.z) > 288) continue;
  if (nearTrack < (place === "cave" ? 23 : 12) || place === "lake") continue;
  if (insideMaze(x, z, 5) || (Math.abs(x) < 9 && z > 0 && z < 66)) continue; // keep the path to the maze clear
  if (Math.abs(x) < 75 && z > -40 && z < -8) continue;                       // empty lots for big things to build
  if (Math.abs(x) < 32 && z > -36 && z < 18) continue;                       // and the station
  let kind = n % 23 === 0 ? "house" : n % 23 === 7 ? "snowman" : "pine";
  if (place === "candy") kind = n % 13 === 0 ? "cupcake" : n % 3 === 0 ? "gumdrop" : "lollipop";
  if (place === "cave" && n % 2) kind = "crystal";
  scenery.push({ x, z, kind, number: n, size: 1.1 + luck(n + 9000) * (nearTrack < 25 ? 0.3 : 1.1) });
}

const sceneryDrawings = {
  pine: (thing) => drawPine(0, 0, thing.size),
  house: (thing) => drawHouse(0, 0, thing.number),
  snowman() {
    shape3D("ball", 0, 0.9, 0, 1.1, 1, 1.1, "#ffffff");
    shape3D("ball", 0, 2.3, 0, 0.8, 0.75, 0.8, "#ffffff");
    shape3D("ball", 0, 3.4, 0, 0.55, 0.55, 0.55, "#ffffff");
    shape3D("drum", 0, 2.85, 0, 0.6, 0.25, 0.6, "#ff5f7e");
    for (const side of [-0.2, 0.2]) shape3D("ball", side, 3.5, 0.5, 0.07, 0.07, 0.07, "#1a1a2e");
    shape3D("ball", 0, 3.35, 0.65, 0.09, 0.09, 0.25, "#ff9a3c");
  },
  lollipop: (thing) => drawLollipop(0, 0, thing.size, thing.number),
  gumdrop: (thing) => shape3D("ball", 0, 0.3, 0, thing.size * 1.2, thing.size * 1.4, thing.size * 1.2, candyColors[thing.number % 5]),
  cupcake: (thing) => drawCupcakeHouse(0, 0, thing.number),
  crystal(thing) {
    for (let i = 0; i < 3; i++) shape3D("cone", i - 1, 0, i % 2, 0.6, thing.size * (2 + i), 0.6, crystalColors[(thing.number + i) % 3], 0.6);
  },
};

function drawScenery() {
  for (const thing of scenery) {
    if (!canSee(thing.x, thing.z, 5, 170)) continue;
    const far = Math.hypot(thing.x - camera.eye[0], thing.z - camera.eye[2]);
    if (far < 8 || blocksView(thing.x, thing.z, 2.6)) continue; // don't let a tree block the camera
    if (thing.kind === "pine" && far > 80) { // far trees only need one simple shape
      shape3D("cone", thing.x, 0, thing.z, thing.size * 1.1, thing.size * 3.6, thing.size * 1.1, "#3a7a68");
      continue;
    }
    save3D();
    move3D(thing.x, 0, thing.z);
    turnY(thing.kind === "pine" ? 0 : luck(thing.number + 300) * 6.28);
    sceneryDrawings[thing.kind](thing);
    restore3D();
  }
}

function drawLollipop(x, z, size, number) {
  const color = candyColors[number % candyColors.length];
  save3D();
  move3D(x, 0, z);
  stretch3D(size, size, size);
  shape3D("drum", 0, 0, 0, 0.12, 3, 0.12, "#ffffff");
  move3D(0, 3.6, -0.2);
  turnX(Math.PI / 2); // turn the flat drums on their side
  // Thinner rings are deeper, so the stripes show on the front and the back.
  shape3D("drum", 0, 0, 0, 1.2, 0.4, 1.2, color);
  shape3D("drum", 0, -0.05, 0, 0.85, 0.5, 0.85, "#ffffff");
  shape3D("drum", 0, -0.1, 0, 0.5, 0.6, 0.5, color);
  restore3D();
}

function drawCupcakeHouse(x, z, number) {
  shape3D("drum", x, 0, z, 1.7, 2.2, 1.7, "#c98552");
  shape3D("box", x, 0.7, z + 1.65, 0.8, 1.4, 0.2, "#6b3a1e");
  const icing = candyColors[number % candyColors.length];
  for (let i = 0; i < 3; i++) shape3D("ball", x, 2.4 + i * 0.75, z, 2 - i * 0.55, 0.7, 2 - i * 0.55, icing);
  shape3D("ball", x, 4.75, z, 0.35, 0.35, 0.35, "#ff3b4f", 0.3);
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

function drawGroundAndSky() {
  const [eyeX, , eyeZ] = camera.eye;
  shape3D("box", mapMiddle.x, -0.5, mapMiddle.z, 1100, 1, 1100, hills.ground);
  for (const place of places) shape3D("oval", place.x, 0.03, place.z, place.wideX, 1, place.wideZ, place.ground);
  for (let i = 0; i < 24; i++) { // a ring of mountains all around the map
    const turn = i / 24 * Math.PI * 2;
    const x = mapMiddle.x + Math.sin(turn) * 385, z = mapMiddle.z + Math.cos(turn) * 385;
    if (!canSee(x, z, 60, 700)) continue;
    const high = 34 + luck(i) * 26;
    shape3D("cone", x, -1, z, 52, high, 52, "#5666a8");
    shape3D("cone", x, high * 0.6 - 1, z, 21.2, high * 0.41, 21.2, "#e8f0ff");
  }
  // Stars and the moon move with the camera, so you can never reach them.
  for (let i = 0; i < 90; i++) {
    const turn = luck(i + 50) * 6.28, up = 0.12 + luck(i + 150) * 0.7;
    const x = Math.sin(turn) * 450, z = Math.cos(turn) * 450;
    if (canSee(eyeX + x, eyeZ + z, 5, 700)) shape3D("ball", eyeX + x, up * 450, eyeZ + z, 1.1, 1.1, 1.1, "#ffffff", 1);
  }
  shape3D("ball", eyeX - 170, 130, eyeZ - 410, 20, 20, 20, "#fff6d0", 1);
}
