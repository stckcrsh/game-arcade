// ===== BUILDINGS: Lantern Town, little villages, and the big things you can build =====
const wallColors = ["#c9566b", "#4f8fc9", "#d99a3f", "#6fa87a", "#8a6fc0", "#c97f5a", "#5aa7a8", "#e0c08a"];
const roofColors = ["#4b3a86", "#7a3346", "#2f5d73", "#5a4636"];
const buildings = [];

// Which side of the track is this spot on? Below 0 is the far side, where buildings can't block the camera.
function sideOfTrack(x, z) {
  let best = 0, closest = Infinity;
  for (let far = 0; far < trackLength; far += 3) {
    const gap = Math.hypot(trackMarkers[far].x - x, trackMarkers[far].z - z);
    if (gap < closest) { closest = gap; best = far; }
  }
  const spot = trackAt(best);
  const side = (x - spot.x) * Math.sin(spot.heading) + (z - spot.z) * Math.cos(spot.heading);
  return side < 0 ? -closest : closest;
}

function addBuilding(x, z, heading) {
  const n = buildings.length;
  const gap = sideOfTrack(x, z);
  const place = placeOnMap(x, z).id;
  if (gap < 0 ? gap > -14 : gap < 36) return;                              // too close to the track
  if (place !== "hills" && place !== "town") return;
  if (Math.hypot(x - mapMiddle.x, z - mapMiddle.z) > mapSize - 6) return;  // off the map
  if (insideMaze(x, z, 12) || (Math.abs(x) < 85 && z < 14)) return;        // keep the maze and station clear
  if (buildings.some((other) => Math.hypot(other.x - x, other.z - z) < 12.5)) return;
  const luckOf = (more) => luck(n * 7 + more + 2000);
  buildings.push({
    x, z, heading, number: n,
    wide: 7 + luckOf(1) * 2.5, deep: 6.5 + luckOf(2) * 2,
    floors: place === "town" ? 1 + Math.floor(luckOf(3) * 5) : 1 + Math.floor(luckOf(3) * 2.5),
    wall: wallColors[Math.floor(luckOf(4) * wallColors.length)],
    roof: roofColors[Math.floor(luckOf(5) * roofColors.length)],
    top: ["flat", "pointy", "pointy", "dome"][Math.floor(luckOf(6) * 4)],
    shop: luckOf(7) < 0.5,
  });
}

// Streets of buildings follow the track, and then more fill up the middle of the town.
for (let far = 0; far < trackLength; far += 13) {
  const spot = trackAt(far);
  for (const side of [-17, -31, -45, 40, 55]) {
    addBuilding(spot.x + side * Math.sin(spot.heading), spot.z + side * Math.cos(spot.heading), spot.heading + (side > 0 ? Math.PI : 0));
  }
}
const town = places.find((place) => place.id === "town");
for (let x = town.x - town.wideX; x < town.x + town.wideX; x += 13.5) {
  for (let z = town.z - town.wideZ; z < town.z + town.wideZ; z += 13.5) if (placeOnMap(x, z) === town) addBuilding(x, z, 0);
}
const buildingBoxes = buildings.map((b) => ({ x: b.x, z: b.z, heading: b.heading, halfX: b.wide / 2, halfZ: b.deep / 2 }));

// Clear away trees that would poke through a building.
for (let i = scenery.length - 1; i >= 0; i--) {
  if (buildings.some((b) => Math.hypot(b.x - scenery[i].x, b.z - scenery[i].z) < 7.5)) scenery.splice(i, 1);
}

const floorTall = 3;
function drawBuilding(b, simple) {
  const tall = b.floors * floorTall;
  shape3D("box", 0, tall / 2, 0, b.wide, tall, b.deep, b.wall);
  if (b.top === "pointy") {
    save3D(); // a box turned on its corner makes a roof shape
    move3D(0, tall, 0);
    stretch3D(1, 0.75, 1);
    turnZ(Math.PI / 4);
    const slant = b.wide * 0.76;
    shape3D("box", 0, 0, 0, slant, slant, b.deep + 0.6, "#f4f8ff");
    shape3D("box", 0, 0, 0, slant - 0.3, slant - 0.3, b.deep + 0.8, b.roof);
    restore3D();
  } else {
    shape3D("box", 0, tall + 0.2, 0, b.wide + 0.6, 0.4, b.deep + 0.6, b.roof);
    shape3D("box", 0, tall + 0.5, 0, b.wide + 0.2, 0.25, b.deep + 0.2, "#ffffff");
    if (b.top === "dome") shape3D("ball", 0, tall + 0.5, 0, b.wide * 0.38, b.wide * 0.36, b.wide * 0.38, b.roof);
  }
  if (simple) { // far away, one glowing stripe looks like a row of windows
    for (let floor = 0; floor < b.floors; floor++) shape3D("box", 0, floor * floorTall + 1.8, 0, b.wide * 0.8, 0.8, b.deep + 0.1, "#e8c87a", 0.7);
    return;
  }
  const front = b.deep / 2 + 0.03, edge = b.wide / 2 + 0.03;
  for (let floor = 0; floor < b.floors; floor++) {
    const y = floor * floorTall + 1.8;
    for (let i = -1; i <= 1; i++) {
      const lit = luck(b.number * 31 + floor * 7 + i + 400) < 0.75; // some people are asleep
      const color = lit ? "#ffe08a" : "#33406e";
      if (floor > 0 || i !== 0) shape3D("box", i * b.wide * 0.3, y, front, 1.1, 1.3, 0.08, color, lit ? 1 : 0);
      shape3D("box", i * b.wide * 0.3, y, -front, 1.1, 1.3, 0.08, color, lit ? 1 : 0);
      if (i !== 0) for (const side of [-1, 1]) shape3D("box", side * edge, y, i * b.deep * 0.22, 0.08, 1.3, 1.1, color, lit ? 1 : 0);
    }
  }
  shape3D("box", 0, 1.1, front, 1.3, 2.2, 0.15, "#5a3524");
  shape3D("ball", 0.4, 1.1, front + 0.12, 0.09, 0.09, 0.09, gold);
  if (b.shop) { // a stripy shade over the shop
    for (let i = 0; i < 6; i++) shape3D("box", (i - 2.5) * b.wide / 6, 2.75, front + 0.6, b.wide / 6, 0.14, 1.3, i % 2 ? "#ffffff" : "#e2506a");
  }
  // A lantern by every door gives the town its name.
  shape3D("drum", 1.4, 0, front + 1.6, 0.07, 2.4, 0.07, "#2b2350");
  shape3D("ball", 1.4, 2.6, front + 1.6, 0.27, 0.34, 0.27, ["#ffb84a", "#ff8a5c", "#ffe08a"][b.number % 3], 1);
}

function drawTown() {
  for (const b of buildings) {
    if (!canSee(b.x, b.z, 9, 200)) continue;
    const far = Math.hypot(b.x - camera.eye[0], b.z - camera.eye[2]);
    if (far < 10 || blocksView(b.x, b.z, 5.5)) continue; // don't block the camera
    save3D();
    move3D(b.x, 0, b.z);
    turnY(b.heading);
    drawBuilding(b, far > 65); // simple ones are faster to draw
    restore3D();
  }
}

// ----- Extra big things to build next to the station -----
// Each one has its own empty lot. "at" is the middle, and "size" is how much room it takes.
const bigThings = [
  { id: "toyshop", name: "🧸 Toy shop",      price: 200, at: [-36, -18], size: [5, 4.5] },
  { id: "hotel",   name: "🏨 Grand hotel",   price: 260, at: [37, -20],  size: [6, 5] },
  { id: "wheel",   name: "🎡 Ferris wheel",  price: 330, at: [59, -26],  size: [4, 2.5] },
  { id: "castle",  name: "🏰 Ice palace",    price: 420, at: [-61, -26], size: [9, 7] },
];
thingsToBuild.push(...bigThings);
for (const thing of bigThings) {
  stationSpots[thing.id] = thing.at;
  builtBoxes[thing.id] = { x: thing.at[0], z: thing.at[1], heading: 0, halfX: thing.size[0], halfZ: thing.size[1] };
}

Object.assign(stationDrawings, {
  toyshop(time) {
    drawBuilding({ number: 3, wide: 10, deep: 9, floors: 2, wall: "#f2b33d", roof: "#d6455f", top: "flat", shop: true }, false);
    // Giant toy blocks and a bouncing ball on the roof.
    const blocks = [[-2.6, 7.5, "#4fb8ff"], [0, 7.5, "#ff6b8a"], [-1.3, 9.5, "#7ddf8a"]];
    for (const [x, y, color] of blocks) shape3D("box", x, y, 0, 2, 2, 2, color);
    shape3D("ball", 3, 7.6 + Math.abs(Math.sin(time * 3)) * 2, 0, 1, 1, 1, "#b46bff");
  },
  hotel(time) {
    drawBuilding({ number: 8, wide: 12, deep: 10, floors: 6, wall: "#a8486a", roof: "#33336b", top: "flat", shop: true }, false);
    for (const side of [-4.6, 4.6]) {
      shape3D("drum", side, 18.5, 0, 1.4, 2.5, 1.4, "#c96a88");
      shape3D("cone", side, 21, 0, 1.8, 3, 1.8, "#33336b");
    }
    drawStar(0, 21, 0, 1.8, Math.sin(time) * 0.3);
  },
  wheel(time) {
    const middle = 11, reach = 9;
    for (const z of [-1.6, 1.6]) for (const side of [-1, 1]) drawLimb([side * 4, 0, z], [0, middle, z], 0.28, "#5b4a94");
    save3D();
    move3D(0, middle, 0);
    shape3D("ball", 0, 0, 0, 0.9, 0.9, 1.8, gold);
    for (let i = 0; i < 10; i++) {
      const turn = time * 0.35 + i / 10 * Math.PI * 2;
      const x = Math.cos(turn) * reach, y = Math.sin(turn) * reach;
      const next = turn + Math.PI / 5;
      drawLimb([0, 0, 0], [x, y, 0], 0.12, "#d8d8ee");
      drawLimb([x, y, 0], [Math.cos(next) * reach, Math.sin(next) * reach, 0], 0.14, "#d8d8ee");
      shape3D("ball", x * 0.6, y * 0.6, 0.3, 0.22, 0.22, 0.22, bulbColors[i % 5], 0.7 + Math.sin(time * 5 + i) * 0.3);
      // The seats hang straight down, however far the wheel turns.
      shape3D("box", x, y - 1.3, 0, 1.6, 1, 1.5, bulbColors[i % 5]);
      shape3D("cone", x, y - 0.4, 0, 1.2, 0.7, 1.2, "#ffffff");
    }
    restore3D();
  },
  castle(time) {
    const ice = "#a9dcf7", dark = "#6fb1e0";
    shape3D("box", 0, 3, 0, 13, 6, 9, ice);
    shape3D("box", 0, 1.8, 4.6, 3, 3.6, 0.4, "#33569a");
    for (let i = 0; i < 7; i++) shape3D("box", -6 + i * 2, 6.5, 4.2, 1, 1, 0.8, "#e4f6ff");
    for (const x of [-7, 7]) for (const z of [-4.5, 4.5]) {
      shape3D("drum", x, 0, z, 1.7, 9, 1.7, dark);
      shape3D("cone", x, 9, z, 2.2, 4, 2.2, "#eafaff", 0.3);
    }
    shape3D("drum", 0, 6, -1, 2.6, 8, 2.6, dark);
    shape3D("cone", 0, 14, -1, 3.3, 6, 3.3, "#eafaff", 0.3);
    for (let i = 0; i < 6; i++) shape3D("cone", -5 + i * 2, 0, 5.4, 0.5, 1.5 + (i % 3) * 0.7, 0.5, crystalColors[i % 3], 0.6 + Math.sin(time * 2 + i) * 0.3);
    for (const x of [-3.6, 3.6]) shape3D("box", x, 3.6, 4.55, 1.4, 1.8, 0.1, "#fff0b0", 1);
  },
});
