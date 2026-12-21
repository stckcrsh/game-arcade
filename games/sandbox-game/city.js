// ===== CITY: building the city, and drawing it =====
// The settings are at the top of game.js.

// ===== THE CITY =====
// The city is a grid of blocks. Each block is a building or a park.
// "Solids" are things you can't walk through: buildings, tree trunks, planters.
const cells = [];

function makeBuilding(cell, i, j) {
  // Buildings get taller near the middle of the city, like a real downtown.
  const fromMiddle = Math.hypot(i + 0.5 - cityBlocks / 2, j + 0.5 - cityBlocks / 2) / (cityBlocks / 2);
  const downtown = Math.max(0, 1 - fromMiddle);
  const height = 6 + random() * 10 + downtown * downtown * tallestBuilding * (0.4 + random() * 0.6);
  const building = {
    kind: "building", x: cell.x, z: cell.z, h: height,
    w: 14 + random() * 5, d: 14 + random() * 5, color: pick(buildingColors),
    roof: "machines", door: true,
  };
  // Three styles: shiny glass skyscrapers, brick buildings, and plain ones.
  const roll = detailRandom();
  if (height > 35 && roll < 0.5) {
    building.style = "glass";
    building.color = pickWith(detailRandom, glassColors);
  } else if (roll < 0.75) {
    building.style = "brick";
    building.color = pickWith(detailRandom, brickColors);
    building.fireEscape = true;
  } else {
    building.style = "plain";
  }
  building.balconies = building.style !== "glass" && height < 40 && detailRandom() < 0.6;
  building.signColor = pickWith(detailRandom, signColors);
  building.signShape = pickWith(detailRandom, ["ball", "cone", "box"]);
  if (height < 30 && detailRandom() < 0.45) building.roof = "garden";
  cell.solids.push(building);
  // Tall buildings get a thinner tower on top, like real skyscrapers.
  if (height > 30 && detailRandom() < 0.6) {
    building.roof = "none";
    const tower = { ...building, h: height + 8 + detailRandom() * 15, w: building.w * 0.6, d: building.d * 0.6,
      y0: height - 0.5, door: false, balconies: false, fireEscape: false, roof: "machines" };
    cell.solids.push(tower);
  }
  makeHollow(building, cell); // the ground floor is a room you can walk into
  const top = cell.solids[cell.solids.length - 1];
  if (top.h > 60) top.roof = "helipad"; // the very tallest get a helicopter landing spot
}

function makePark(cell) {
  cell.park = true;
  for (const [dx, dz] of [[-7, -7], [7, -6], [-6, 7], [8, 8]]) {
    cell.solids.push({ kind: "tree", x: cell.x + dx, z: cell.z + dz, w: 0.8, d: 0.8, h: 3 });
  }
  // Low things you can jump onto, like steps.
  cell.solids.push({ kind: "planter", x: cell.x - 3, z: cell.z + 2, w: 5, d: 1.5, h: 1 });
  cell.solids.push({ kind: "kiosk", x: cell.x + 2, z: cell.z + 4, w: 3, d: 3, h: 2.3 });
  cell.solids.push({ kind: "bench", x: cell.x - 3, z: cell.z - 4, w: 2.4, d: 0.7, h: 0.5 });
  cell.solids.push({ kind: "bench", x: cell.x + 1, z: cell.z - 8, w: 2.4, d: 0.7, h: 0.5 });
  cell.pond = { x: cell.x + 6.5, z: cell.z + 1 };
  for (const [dx, dz] of [[-5, -6.5], [4, -6], [-1.5, 6.2]]) addTNT(cell, cell.x + dx, cell.z + dz); // careful! (open spots, away from poles)
}

// A parked car is two solids: the low body, and the cabin on top.
function addParkedCar(cell, x, z, alongZ) {
  const color = pickWith(detailRandom, carColors);
  const long = 4, wide = 1.9;
  // Which way the car points: some face one way, some the other.
  const facing = (alongZ ? 0 : Math.PI / 2) + (detailRandom() < 0.5 ? Math.PI : 0);
  const model = randomModel(detailRandom);
  cell.solids.push({ kind: "car", x, z, w: alongZ ? wide : long, d: alongZ ? long : wide, h: 1, color, facing, model });
  cell.solids.push({ kind: "cabin", x, z, w: alongZ ? wide - 0.2 : 2.2, d: alongZ ? 2.2 : wide - 0.2, h: 1.7 });
}

// Street lamps, hydrants, trash cans, mailboxes, traffic lights, bus stops, fences and parked cars.
function addStreetStuff(cell, i, j) {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cell.solids.push({ kind: "lamp", x: cell.x + sx * 10.3, z: cell.z + sz * 10.3, w: 0.25, d: 0.25, h: 5, sx });
    }
  }
  if (!cell.park) {
    cell.solids.push({ kind: "hydrant", x: cell.x + 10.3, z: cell.z + 3, w: 0.4, d: 0.4, h: 0.8 });
    cell.solids.push({ kind: "trash", x: cell.x - 10.4, z: cell.z - 4, w: 0.7, d: 0.7, h: 1 });
    cell.solids.push({ kind: "mailbox", x: cell.x - 10.4, z: cell.z + 6, w: 0.55, d: 0.55, h: 1.25 });
  } else {
    // Parks get a bus stop, low fences you can hop over, and bushes.
    cell.solids.push({ kind: "busStop", x: cell.x - 4, z: cell.z - 10.5, w: 3, d: 0.9, h: 2.4 });
    for (const along of [-5, 5]) {
      cell.solids.push({ kind: "fence", x: cell.x + along, z: cell.z + 10.6, w: 6, d: 0.15, h: 0.7 });
      cell.solids.push({ kind: "fence", x: cell.x + 10.6, z: cell.z + along, w: 0.15, d: 6, h: 0.7 });
    }
    cell.bushes = [[-8.6, -1], [-8.6, 2.5], [-1, 8.6], [3, 8.6]];
  }
  // A traffic light on the corner, where two roads cross.
  if (i > 0 && j > 0) {
    cell.solids.push({ kind: "trafficLight", x: cell.x - 10.4, z: cell.z - 8.6, w: 0.25, d: 0.25, h: 5.5 });
  }
  // Puddles, potholes and manhole covers on the road next to this block.
  cell.roadSpots = [];
  for (let n = 0; n < 3; n++) {
    const kind = pickWith(detailRandom, ["puddle", "pothole", "manhole"]);
    const shift = -9 + detailRandom() * 18, across = -2.5 + detailRandom() * 5;
    if (detailRandom() < 0.5) cell.roadSpots.push({ kind, x: cell.x - blockSize / 2 + across, z: cell.z + shift });
    else cell.roadSpots.push({ kind, x: cell.x + shift, z: cell.z - blockSize / 2 + across });
  }
  // Parked cars wait by the curb on the road next to this block.
  if (detailRandom() < 0.5) addParkedCar(cell, cell.x - 12, cell.z - 6 + detailRandom() * 12, true);
  if (detailRandom() < 0.5) addParkedCar(cell, cell.x - 6 + detailRandom() * 12, cell.z - 12, false);
}

function buildCity() {
  for (let i = 0; i < cityBlocks; i++) {
    cells.push([]);
    for (let j = 0; j < cityBlocks; j++) {
      const cell = { x: (i + 0.5) * blockSize, z: (j + 0.5) * blockSize, park: false, solids: [] };
      const edge = i === 0 || j === 0 || i === cityBlocks - 1 || j === cityBlocks - 1;
      const isStart = i === startCell && j === startCell;
      if (!edge && (isStart || random() < 0.15)) makePark(cell);
      else makeBuilding(cell, i, j);
      addStreetStuff(cell, i, j);
      cells[i].push(cell);
    }
  }
}

function cellAt(x, z) {
  const i = Math.floor(x / blockSize), j = Math.floor(z / blockSize);
  if (i < 0 || j < 0 || i >= cityBlocks || j >= cityBlocks) return null;
  return cells[i][j];
}

// Only check the solids in the nearby blocks. Checking the whole city would be slow.
function solidsNear(x, z) {
  const near = [];
  const i = Math.floor(x / blockSize), j = Math.floor(z / blockSize);
  for (let a = i - 1; a <= i + 1; a++) {
    for (let b = j - 1; b <= j + 1; b++) {
      if (a >= 0 && b >= 0 && a < cityBlocks && b < cityBlocks) near.push(...cells[a][b].solids);
    }
  }
  return near;
}

// ===== DRAWING THE CITY =====

// Each building is drawn in layers: the main box, then windows, then extras.
// Far away buildings only get the first layers, so the game stays fast.
function drawBuilding(b, distance) {
  const glass = b.style === "glass";
  const bottom = b.y0 || 0; // towers on top of buildings start up high
  if (b.hollow) drawHollowOutside(b, glass ? 0.15 : 0);
  else shape3D("box", b.x, (bottom + b.h) / 2, b.z, b.w, b.h - bottom, b.d, b.color, glass ? 0.15 : 0);
  shape3D("box", b.x, b.h, b.z, b.w + 0.5, 0.5, b.d + 0.5, glass ? "#d8e6f0" : "#8a8a8a"); // roof edge
  if (b.hollow && distance < roomDrawDistance) drawRoom(b, performance.now() / 1000, distance < 16);
  if (distance > 90) return; // far away: the plain box is enough

  const top = Math.min(b.h, 76);
  const windowsFrom = Math.max(roomHeight, bottom); // no windows over the shop front
  if (glass) {
    drawGlassWindows(b, windowsFrom, top);
  } else {
    drawWindows(b, windowsFrom, top, distance);
  }
  if (b.door) drawShopFront(b, distance);
  if (distance > detailDistance) return;
  if (b.balconies && distance < closeDistance) drawBalconies(b);
  if (b.fireEscape && distance < closeDistance) drawFireEscape(b);
  if (b.roof === "machines") drawRoofMachines(b);
  if (b.roof === "garden") drawRoofGarden(b);
  if (b.roof === "helipad") drawHelipad(b);
}

// Dark stripes for each floor, then wall-colored posts on top split the stripes into windows.
function drawWindows(b, from, top, distance) {
  for (let floor = from + 1.5; floor < Math.min(b.h - 1, 75); floor += 3) {
    shape3D("box", b.x, floor, b.z, b.w + 0.08, 1.4, b.d + 0.08, windowColor);
    if (distance < closeDistance) { // a stone ledge under each row of windows
      shape3D("box", b.x, floor - 0.8, b.z, b.w + 0.3, 0.12, b.d + 0.3, "#d8d4cc");
    }
  }
  if (top <= from) return;
  for (let k = 1; k < 5; k++) {
    shape3D("box", b.x - b.w / 2 + b.w * k / 5, (from + top) / 2, b.z, 0.6, top - from, b.d + 0.16, b.color);
    shape3D("box", b.x, (from + top) / 2, b.z - b.d / 2 + b.d * k / 5, b.w + 0.16, top - from, 0.6, b.color);
  }
}

// Glass skyscrapers: thin bright frames on a shiny blue wall.
function drawGlassWindows(b, from, top) {
  for (let floor = from + 3; floor < top; floor += 3) {
    shape3D("box", b.x, floor, b.z, b.w + 0.06, 0.15, b.d + 0.06, "#e3eef6");
  }
  if (top <= from) return;
  for (let k = 1; k < 8; k++) {
    shape3D("box", b.x - b.w / 2 + b.w * k / 8, (from + top) / 2, b.z, 0.12, top - from, b.d + 0.1, "#e3eef6");
    shape3D("box", b.x, (from + top) / 2, b.z - b.d / 2 + b.d * k / 8, b.w + 0.1, top - from, 0.12, "#e3eef6");
  }
}

function drawShopFront(b, distance) {
  // A stone ledge all the way round, above the shop. Four strips, so it doesn't poke into the room.
  shape3D("box", b.x, roomHeight, b.z - b.d / 2, b.w + 0.3, 0.25, 0.3, "#d8d4cc");
  shape3D("box", b.x, roomHeight, b.z + b.d / 2, b.w + 0.3, 0.25, 0.3, "#d8d4cc");
  shape3D("box", b.x - b.w / 2, roomHeight, b.z, 0.3, 0.25, b.d + 0.3, "#d8d4cc");
  shape3D("box", b.x + b.w / 2, roomHeight, b.z, 0.3, 0.25, b.d + 0.3, "#d8d4cc");
  if (distance > detailDistance) return;
  const front = b.z - b.d / 2;
  shape3D("box", b.x, 2.9, front - 0.6, b.w * 0.75, 0.15, 1.3, "#c0392b"); // awning
  for (let k = -3; k <= 3; k++) { // white stripes on the awning
    shape3D("box", b.x + k * b.w * 0.1, 2.91, front - 0.6, b.w * 0.04, 0.16, 1.32, "#ffffff");
  }
  // A glowing shop sign with a picture on it.
  shape3D("box", b.x, 3.75, front - 0.15, 4, 0.9, 0.2, "#222222");
  shape3D("box", b.x, 3.75, front - 0.26, 3.7, 0.65, 0.04, b.signColor, 0.6);
  shape3D(b.signShape, b.x - 1.3, 3.65, front - 0.3, 0.25, 0.4, 0.05, "#ffffff", 0.8);
  shape3D("box", b.x + 0.4, 3.85, front - 0.3, 2, 0.12, 0.04, "#ffffff", 0.8); // pretend writing
  shape3D("box", b.x + 0.2, 3.62, front - 0.3, 1.6, 0.12, 0.04, "#ffffff", 0.8);
  shape3D("box", b.x, 0.12, front - 0.4, 2.2, 0.25, 0.8, "#b5b0a5");           // front step
  // Shops show what they sell on top of the sign: a giant blaster, a giant apple or a little car.
  if (b.room && (b.room.type === "blaster" || b.room.type === "food" || b.room.type === "cars")) {
    save3D();
    if (b.room.type === "cars") { // a little sports car sitting on top of the sign
      move3D(b.x, 4.25, front - 0.4);
      stretch3D(0.6, 0.6, 0.6);
      drawCar({ x: 0, z: 0, facing: Math.PI / 2, color: "#e63946", model: "sports", braking: false });
    } else if (b.room.type === "blaster") {
      move3D(b.x, 5.4, front - 0.3);
      turnY(Math.PI / 2);
      stretch3D(4, 4, 4);
      drawBlasterModel("mega");
    } else {
      move3D(b.x, 4.75, front - 0.3);
      stretch3D(3, 3, 3);
      drawItemModel("apple");
    }
    restore3D();
  }
}

function drawBalconies(b) {
  const front = b.z - b.d / 2;
  for (let floor = 7.5; floor < Math.min(b.h - 2, 36); floor += 3) {
    for (const k of [1, 3]) {
      const bx = b.x - b.w / 2 + b.w * (k + 0.5) / 5;
      const wide = b.w / 5 * 0.8;
      shape3D("box", bx, floor - 0.8, front - 0.5, wide, 0.15, 1, "#cfcac0");    // floor
      shape3D("box", bx, floor - 0.35, front - 0.98, wide, 0.06, 0.06, "#333333"); // railing
      for (let post = -1; post <= 1; post++) {
        shape3D("box", bx + post * wide / 2.2, floor - 0.55, front - 0.98, 0.05, 0.45, 0.05, "#333333");
      }
      if ((k + floor) % 2 < 1) { // some balconies have a plant pot
        shape3D("box", bx + wide * 0.35, floor - 0.6, front - 0.4, 0.3, 0.3, 0.3, "#b5653a");
        shape3D("ball", bx + wide * 0.35, floor - 0.3, front - 0.4, 0.25, 0.25, 0.25, "#3fae4a");
      }
    }
  }
}

// Metal stairs that zig-zag down the side of brick buildings.
function drawFireEscape(b) {
  const side = b.x + b.w / 2;
  for (let floor = 4; floor < Math.min(b.h - 2, 30); floor += 3) {
    shape3D("box", side + 0.5, floor, b.z, 1, 0.08, 3.2, "#2b2b2b");      // platform
    shape3D("box", side + 1, floor + 0.45, b.z, 0.05, 0.05, 3.2, "#2b2b2b"); // railing
    shape3D("box", side + 1, floor + 0.22, b.z - 1.6, 0.05, 0.45, 0.05, "#2b2b2b");
    shape3D("box", side + 1, floor + 0.22, b.z + 1.6, 0.05, 0.45, 0.05, "#2b2b2b");
    if (floor + 3 < Math.min(b.h - 2, 30)) {
      save3D(); // the stairs lean, so we tilt them with turnX
      move3D(side + 0.5, floor + 1.5, b.z);
      turnX(Math.floor(floor / 3) % 2 ? 0.98 : -0.98);
      shape3D("box", 0, 0, 0, 0.7, 0.08, 3.5, "#3a3a3a");
      restore3D();
    }
  }
}

function drawRoofMachines(b) {
  shape3D("box", b.x + b.w * 0.2, b.h + 0.8, b.z - b.d * 0.15, 2.2, 1.2, 1.6, "#9a9ea3"); // air conditioner
  shape3D("disc", b.x + b.w * 0.2, b.h + 1.42, b.z - b.d * 0.15, 0.6, 1, 0.6, "#555555");  // its fan
  shape3D("box", b.x - b.w * 0.2, b.h + 1.7, b.z + b.d * 0.2, 2, 2.4, 2, "#8b5e3c");       // water tank
  shape3D("cone", b.x - b.w * 0.2, b.h + 2.9, b.z + b.d * 0.2, 1.5, 0.8, 1.5, "#6b4528");
  for (const sx of [-0.7, 0.7]) {
    shape3D("box", b.x - b.w * 0.2 + sx, b.h + 0.4, b.z + b.d * 0.2 + sx, 0.15, 0.8, 0.15, "#4a3220"); // tank legs
  }
  shape3D("box", b.x + b.w * 0.3, b.h + 0.5, b.z + b.d * 0.3, 1, 1, 1, "#b0b0b0");  // roof door
  shape3D("box", b.x - b.w * 0.3, b.h + 0.6, b.z - b.d * 0.3, 0.1, 1.2, 0.1, "#999999"); // satellite dish
  shape3D("disc", b.x - b.w * 0.3, b.h + 1.2, b.z - b.d * 0.3 - 0.1, 0.5, 1, 0.5, "#eeeeee");
  if (b.h > 45) { // an antenna with a blinking red light
    shape3D("box", b.x, b.h + 4, b.z, 0.2, 8, 0.2, "#cccccc");
    if (Math.floor(performance.now() / 700) % 2 === 0) shape3D("ball", b.x, b.h + 8, b.z, 0.3, 0.3, 0.3, "#ff2020", 1);
  }
}

function drawRoofGarden(b) {
  shape3D("box", b.x, b.h + 0.3, b.z, b.w * 0.8, 0.12, b.d * 0.8, "#5cb85c"); // grass
  for (const [fx, fz] of [[-0.25, -0.25], [0.25, -0.2], [-0.2, 0.25]]) {
    const tx = b.x + fx * b.w, tz = b.z + fz * b.d;
    shape3D("box", tx, b.h + 0.9, tz, 0.25, 1.2, 0.25, "#7a4a24");
    shape3D("ball", tx, b.h + 1.9, tz, 1, 0.9, 1, "#3e9b4a");
  }
  for (let k = -1; k <= 1; k++) { // vegetable beds with red tomatoes
    shape3D("box", b.x + k * 2, b.h + 0.55, b.z + b.d * 0.25, 1.5, 0.4, 0.8, "#8b5e3c");
    shape3D("ball", b.x + k * 2, b.h + 0.85, b.z + b.d * 0.25, 0.5, 0.25, 0.3, "#2f8a2f");
    shape3D("ball", b.x + k * 2 + 0.3, b.h + 0.95, b.z + b.d * 0.25, 0.1, 0.1, 0.1, "#e63946");
  }
  shape3D("box", b.x + b.w * 0.25, b.h + 0.6, b.z + b.d * 0.05, 1.6, 0.1, 0.5, "#a0522d"); // a bench
}

function drawHelipad(b) {
  shape3D("disc", b.x, b.h + 0.3, b.z, Math.min(b.w, b.d) * 0.4, 1, Math.min(b.w, b.d) * 0.4, "#333333");
  shape3D("disc", b.x, b.h + 0.31, b.z, Math.min(b.w, b.d) * 0.33, 1, Math.min(b.w, b.d) * 0.33, "#f2d24b");
  shape3D("disc", b.x, b.h + 0.32, b.z, Math.min(b.w, b.d) * 0.3, 1, Math.min(b.w, b.d) * 0.3, "#333333");
  shape3D("box", b.x - 0.8, b.h + 0.33, b.z, 0.35, 0.02, 2.2, "#ffffff"); // a big letter H
  shape3D("box", b.x + 0.8, b.h + 0.33, b.z, 0.35, 0.02, 2.2, "#ffffff");
  shape3D("box", b.x, b.h + 0.33, b.z, 1.6, 0.02, 0.35, "#ffffff");
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // landing lights
    shape3D("ball", b.x + cx * b.w * 0.4, b.h + 0.4, b.z + cz * b.d * 0.4, 0.15, 0.15, 0.15, "#40ff60", 1);
  }
}

// The car is drawn as if it points along z, then turned to face the right way.
// That way every part only needs one set of numbers.
function drawCar(car) {
  if (car.model && car.model !== "classic") { drawFancyCar(car); return; } // the new cars are in carshop.js
  save3D();
  move3D(car.x, 0, car.z);
  turnY(car.facing);
  shape3D("box", 0, 0.65, 0, 1.9, 0.7, 4, car.color);                 // body
  shape3D("box", 0, 0.75, 0.1, 1.92, 0.5, 0.03, "#222222");          // door gap
  shape3D("box", 0, 0.92, -0.5, 1.92, 0.04, 2.4, "#222222");         // where the windows start
  // Cabin: painted frame, then glass sticking out of the sides, front and back.
  shape3D("box", 0, 1.35, -0.2, 1.7, 0.7, 2.2, car.color);
  shape3D("box", 0, 1.33, -0.2, 1.72, 0.45, 1.8, "#2a3644");
  shape3D("box", 0, 1.33, -0.2, 1.45, 0.45, 2.22, "#2a3644");
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      shape3D("box", side * 0.87, 0.35, end * 1.3, 0.3, 0.7, 0.7, "#1a1a1a"); // tire
      shape3D("box", side * 1.03, 0.35, end * 1.3, 0.04, 0.35, 0.35, "#c0c0c0"); // hubcap
    }
    shape3D("box", side * 1.02, 1.15, 0.75, 0.18, 0.13, 0.22, car.color);      // side mirror
    shape3D("box", side * 0.6, 0.75, 2.01, 0.4, 0.18, 0.04, "#fff6c0", 0.9);   // headlight
    shape3D("box", side * 0.65, 0.75, -2.01, 0.35, 0.18, 0.04, car.braking ? "#ff3030" : "#a01010", car.braking ? 1 : 0.4); // taillight: bright when braking
  }
  for (const end of [-1, 1]) {
    shape3D("box", 0, 0.4, end * 2.04, 1.95, 0.2, 0.1, "#8a8f96");      // bumper
    shape3D("box", 0, 0.45, end * 2.1, 0.5, 0.15, 0.02, "#f5f5f5");     // license plate
  }
  shape3D("box", 0, 0.68, 2.01, 0.7, 0.22, 0.04, "#333333");           // grille
  restore3D();
}

// The ducks bob up and down and swim slowly round the pond.
function drawDucks(pond) {
  const time = performance.now() / 1000;
  for (let n = 0; n < 2; n++) {
    const angle = time * 0.3 + n * Math.PI;
    const x = pond.x + Math.cos(angle) * 1.3, z = pond.z + Math.sin(angle) * 1.3;
    const bob = Math.sin(time * 3 + n) * 0.03;
    save3D();
    move3D(x, 0.3 + bob, z);
    turnY(-angle); // face the way it is swimming
    shape3D("ball", 0, 0, 0, 0.22, 0.15, 0.3, "#ffe14d");
    shape3D("ball", 0, 0.18, 0.2, 0.12, 0.12, 0.12, "#ffe14d");
    shape3D("box", 0, 0.16, 0.34, 0.08, 0.04, 0.12, "#ff8c1a");
    shape3D("ball", -0.06, 0.22, 0.3, 0.02, 0.02, 0.02, "#111111");
    shape3D("ball", 0.06, 0.22, 0.3, 0.02, 0.02, 0.02, "#111111");
    restore3D();
  }
  for (const [dx, dz] of [[-1.4, 0.6], [0.9, -1.5], [1.6, 1.1]]) { // lily pads
    shape3D("disc", pond.x + dx, 0.17, pond.z + dz, 0.35, 1, 0.35, "#3e9b4a");
  }
}

function drawSolid(solid, distance) {
  if (solid.kind === "building") { drawBuilding(solid, distance); return; }
  if (solid.kind === "tree") {
    shape3D("box", solid.x, 1.5, solid.z, solid.w, 3, solid.d, "#7a4a24");
    shape3D("cone", solid.x, 2.2, solid.z, 2.6, 3, 2.6, "#256f33");
    shape3D("cone", solid.x, 3.6, solid.z, 2.1, 2.6, 2.1, "#2e8b3d");
    shape3D("cone", solid.x, 4.9, solid.z, 1.5, 2.2, 1.5, "#3fae4f");
    if (distance < detailDistance) { // roots poking out at the bottom
      shape3D("box", solid.x, 0.12, solid.z, 1.4, 0.25, 0.3, "#6b3f1e");
      shape3D("box", solid.x, 0.12, solid.z, 0.3, 0.25, 1.4, "#6b3f1e");
    }
    return;
  }
  if (distance > detailDistance) return; // small things are too tiny to see far away
  if (solid.kind === "planter") {
    shape3D("box", solid.x, 0.5, solid.z, solid.w, 1, solid.d, "#a0714f");
    shape3D("box", solid.x, 1.0, solid.z, solid.w + 0.15, 0.1, solid.d + 0.15, "#8a5d3f"); // rim
    shape3D("box", solid.x, 1.02, solid.z, solid.w - 0.3, 0.05, solid.d - 0.3, "#5a3b22");   // soil
    for (let k = -2; k <= 2; k++) { // flowers: a stem, leaves, and a petal ball with a middle
      const fx = solid.x + k * 0.9;
      shape3D("box", fx, 1.2, solid.z, 0.05, 0.35, 0.05, "#2f8a2f");
      shape3D("ball", fx, 1.15, solid.z, 0.15, 0.06, 0.1, "#3fae4a");
      shape3D("ball", fx, 1.42, solid.z, 0.17, 0.12, 0.17, ["#ff4f8b", "#ffd23f", "#ffffff"][(k + 2) % 3]);
      shape3D("ball", fx, 1.47, solid.z, 0.07, 0.07, 0.07, "#ffb000");
    }
  } else if (solid.kind === "kiosk") {
    shape3D("box", solid.x, solid.h / 2, solid.z, solid.w, solid.h, solid.d, "#f4a261");
    shape3D("box", solid.x, solid.h, solid.z, solid.w + 0.6, 0.25, solid.d + 0.6, "#e76f51");
    shape3D("box", solid.x, 1.4, solid.z - solid.d / 2, solid.w * 0.7, 0.9, 0.05, "#3b2a1a"); // serving window
    shape3D("box", solid.x, 0.95, solid.z - solid.d / 2 - 0.2, solid.w * 0.75, 0.08, 0.45, "#d9d9d9"); // counter
    for (let k = 0; k < 6; k++) { // striped awning
      const stripeX = solid.x - solid.w / 2 + (k + 0.5) * solid.w / 6;
      shape3D("box", stripeX, 2.0, solid.z - solid.d / 2 - 0.35, solid.w / 6, 0.08, 0.7, k % 2 ? "#ffffff" : "#e63946");
    }
    shape3D("box", solid.x, solid.h + 0.55, solid.z, 2, 0.6, 0.15, "#ffdd57", 0.5); // glowing sign
    shape3D("ball", solid.x - 0.5, solid.h + 0.55, solid.z - 0.1, 0.18, 0.18, 0.05, "#e63946", 0.6); // ice cream picture
    shape3D("cone", solid.x - 0.5, solid.h + 0.45, solid.z - 0.1, 0.13, -0.35, 0.05, "#c68642", 0.4);
  } else if (solid.kind === "bench") {
    for (const dz of [-0.22, 0, 0.22]) { // seat slats with gaps between
      shape3D("box", solid.x, 0.47, solid.z + dz, solid.w, 0.07, 0.16, "#a0522d");
    }
    for (const dy of [0.7, 0.95]) { // back slats
      shape3D("box", solid.x, dy, solid.z + solid.d / 2, solid.w, 0.15, 0.06, "#a0522d");
    }
    for (const sx of [-1, 1]) { // metal legs and armrests
      shape3D("box", solid.x + sx * (solid.w / 2 - 0.2), 0.3, solid.z, 0.08, 0.6, solid.d, "#333333");
      shape3D("box", solid.x + sx * (solid.w / 2 - 0.2), 0.65, solid.z, 0.08, 0.06, solid.d, "#333333");
      shape3D("box", solid.x + sx * (solid.w / 2 - 0.2), 0.75, solid.z + solid.d / 2, 0.08, 0.6, 0.08, "#333333");
    }
  } else if (solid.kind === "lamp") {
    shape3D("box", solid.x, 0.25, solid.z, 0.5, 0.5, 0.5, "#2c2f35"); // heavy base
    shape3D("box", solid.x, solid.h / 2, solid.z, solid.w, solid.h, solid.d, "#3c4048");
    shape3D("box", solid.x + solid.sx * 0.6, solid.h, solid.z, 1.3, 0.15, 0.15, "#3c4048");
    shape3D("box", solid.x + solid.sx * 1.2, solid.h - 0.02, solid.z, 0.7, 0.18, 0.45, "#3c4048"); // lamp cover
    shape3D("box", solid.x + solid.sx * 1.2, solid.h - 0.13, solid.z, 0.55, 0.06, 0.35, "#fff3b0", 1);
    shape3D("box", solid.x, 2.6, solid.z + 0.14, 0.5, 0.7, 0.04, "#1f6fd1"); // a little street sign
  } else if (solid.kind === "hydrant") {
    shape3D("box", solid.x, 0.06, solid.z, 0.5, 0.12, 0.5, "#b01e1e");
    shape3D("box", solid.x, 0.38, solid.z, solid.w, 0.6, solid.d, "#d62828");
    shape3D("ball", solid.x, 0.72, solid.z, 0.22, 0.18, 0.22, "#d62828");
    shape3D("box", solid.x, 0.86, solid.z, 0.08, 0.08, 0.08, "#b01e1e"); // top nut
    shape3D("box", solid.x, 0.45, solid.z, 0.6, 0.12, 0.12, "#b01e1e");  // side nozzles
    shape3D("box", solid.x, 0.45, solid.z, 0.15, 0.15, 0.55, "#c9c9c9");
  } else if (solid.kind === "trash") {
    shape3D("box", solid.x, 0.5, solid.z, solid.w, 1, solid.d, "#2f6b3a");
    for (const y of [0.25, 0.75]) shape3D("box", solid.x, y, solid.z, solid.w + 0.04, 0.06, solid.d + 0.04, "#244f2c"); // bands
    shape3D("box", solid.x, 1.03, solid.z, solid.w + 0.1, 0.08, solid.d + 0.1, "#244f2c");
    shape3D("box", solid.x, 1.12, solid.z, 0.3, 0.06, 0.08, "#888888"); // lid handle
  } else if (solid.kind === "car") {
    if (distance < closeDistance) drawCar(solid);
    else drawFarCar(solid);
  } else if (solid.kind === "mailbox") {
    shape3D("box", solid.x, 0.35, solid.z, 0.12, 0.7, 0.12, "#1d3f8f");            // leg
    shape3D("box", solid.x, 0.95, solid.z, solid.w, 0.6, solid.d, "#1d4fbf");       // box
    shape3D("ball", solid.x, 1.25, solid.z, solid.w / 2, 0.2, solid.d / 2, "#1d4fbf"); // round top
    shape3D("box", solid.x + solid.w / 2, 1.05, solid.z, 0.03, 0.08, 0.35, "#111111"); // letter slot
  } else if (solid.kind === "busStop") {
    drawBusStop(solid);
  } else if (solid.kind === "fence") {
    if (distance < closeDistance) drawFence(solid);
  } else if (solid.kind === "tnt") {
    drawTNT(solid, performance.now() / 1000);
  } else if (solid.kind === "trafficLight") {
    drawTrafficLight(solid, distance);
  }
}

function drawBusStop(stop) {
  const back = stop.z + stop.d / 2;
  shape3D("box", stop.x, stop.h, stop.z, stop.w + 0.3, 0.12, stop.d + 0.3, "#2f6fb0");    // roof
  shape3D("box", stop.x, 1.3, back, stop.w, 1.8, 0.05, "#bfe3f5", 0.2, 0.5);            // glass back
  for (const sx of [-1, 1]) {
    shape3D("box", stop.x + sx * stop.w / 2, stop.h / 2, back, 0.1, stop.h, 0.1, "#555555"); // posts
    shape3D("box", stop.x + sx * stop.w / 2, stop.h / 2, stop.z - stop.d / 2, 0.1, stop.h, 0.1, "#555555");
  }
  shape3D("box", stop.x, 0.48, stop.z + 0.1, stop.w * 0.8, 0.08, 0.4, "#a0522d");        // seat
  shape3D("box", stop.x + stop.w / 2 + 0.6, 1.5, stop.z, 0.08, 3, 0.08, "#555555");       // sign pole
  shape3D("disc", stop.x + stop.w / 2 + 0.6, 2.9, stop.z - 0.05, 0.4, 1, 0.4, "#2fb06b", 0.4);
  shape3D("box", stop.x - stop.w * 0.25, 1.3, back - 0.04, 0.8, 1.1, 0.02, "#ff9f1c", 0.3); // poster
}

function drawFence(fence) {
  const alongX = fence.w > fence.d;
  const length = alongX ? fence.w : fence.d;
  for (const y of [0.3, 0.6]) { // two rails
    shape3D("box", fence.x, y, fence.z, alongX ? length : 0.06, 0.08, alongX ? 0.06 : length, "#f5f5f5");
  }
  for (let k = 0; k <= 6; k++) { // posts
    const shift = -length / 2 + length * k / 6;
    shape3D("box", fence.x + (alongX ? shift : 0), 0.38, fence.z + (alongX ? 0 : shift), 0.12, 0.76, 0.12, "#ffffff");
  }
}

// Each traffic light shows red, yellow or green. The ones facing the z road and
// the ones facing the x road always show opposite colors, so cars take turns.
function drawLight(x, y, z, facesZ, color) {
  shape3D("box", x, y, z, facesZ ? 0.45 : 0.6, 1.3, facesZ ? 0.6 : 0.45, "#222222");
  const lights = [["red", "#ff2a2a", "#4a1010", 0.4], ["yellow", "#ffd21a", "#4a3f10", 0], ["green", "#2aff6a", "#104a20", -0.4]];
  for (const [name, bright, dark, dy] of lights) {
    const on = color === name;
    for (const face of [-1, 1]) {
      const fx = facesZ ? 0 : face * 0.31, fz = facesZ ? face * 0.31 : 0;
      shape3D("ball", x + fx, y + dy, z + fz, 0.14, 0.14, 0.06, on ? bright : dark, on ? 1 : 0);
    }
  }
}

function drawTrafficLight(pole, distance) {
  shape3D("box", pole.x, pole.h / 2, pole.z, pole.w, pole.h, pole.d, "#3c4048");
  shape3D("box", pole.x - 1.6, pole.h, pole.z, 3.2, 0.15, 0.15, "#3c4048"); // arm over the road
  if (distance > closeDistance) return; // the lights themselves are small
  drawLight(pole.x - 3, pole.h - 0.7, pole.z, true, lightFor("z"));
  drawLight(pole.x, 3.2, pole.z - 0.4, false, lightFor("x"));
  shape3D("box", pole.x + 0.2, 1.2, pole.z, 0.1, 0.25, 0.2, "#ffd21a"); // walk button
}

function drawRoadSpot(spot) {
  if (spot.kind === "puddle") {
    shape3D("disc", spot.x, 0.025, spot.z, 1.3, 1, 0.8, "#7fb6e8", 0.3, 0.55);
  } else if (spot.kind === "pothole") {
    shape3D("disc", spot.x, 0.02, spot.z, 0.6, 1, 0.5, "#2a2b2f");
    shape3D("disc", spot.x + 0.1, 0.022, spot.z, 0.35, 1, 0.3, "#1b1c1f");
  } else {
    shape3D("disc", spot.x, 0.02, spot.z, 0.6, 1, 0.6, "#5c5f66");
    for (const shift of [-0.25, 0, 0.25]) shape3D("box", spot.x + shift, 0.025, spot.z, 0.05, 0.01, 0.9, "#45474d");
  }
}

function drawBush(x, z) {
  shape3D("ball", x, 0.5, z, 0.9, 0.6, 0.7, "#2f8a3a");
  shape3D("ball", x + 0.4, 0.7, z + 0.1, 0.5, 0.45, 0.5, "#3aa046");
  shape3D("ball", x - 0.35, 0.65, z - 0.1, 0.45, 0.4, 0.45, "#2a7a34");
}

// Zebra stripes where people cross the road, on all four sides of the crossing.
function drawCrosswalks(x, z) {
  for (let k = -2; k <= 2; k++) {
    const step = k * 1.5;
    shape3D("box", x + step, 0.015, z - 5.5, 0.7, 0.03, 2.4, "#f4f4f4");
    shape3D("box", x + step, 0.015, z + 5.5, 0.7, 0.03, 2.4, "#f4f4f4");
    shape3D("box", x - 5.5, 0.015, z + step, 2.4, 0.03, 0.7, "#f4f4f4");
    shape3D("box", x + 5.5, 0.015, z + step, 2.4, 0.03, 0.7, "#f4f4f4");
  }
}

function drawCity(eye, forwardX, forwardZ) {
  shape3D("box", citySize / 2, -0.5, citySize / 2, citySize, 1, citySize, roadColor);
  for (const cell of cells.flat()) {
    const dx = cell.x - eye[0], dz = cell.z - eye[2];
    const distance = Math.hypot(dx, dz);
    if (distance > viewDistance) continue;
    if (dx * forwardX + dz * forwardZ < -40) continue; // behind the camera: no need to draw
    shape3D("box", cell.x, 0.05, cell.z, blockSize - 8, 0.1, blockSize - 8, cell.park ? grassColor : sidewalkColor);
    shape3D("box", cell.x, 0.11, cell.z, blockSize - 8.4, 0.1, blockSize - 8.4, cell.park ? grassColor : "#c9c9c0"); // curb edge
    for (const offset of [-6, 0, 6]) { // dashed road lines
      shape3D("box", cell.x - blockSize / 2, 0.01, cell.z + offset, 0.25, 0.02, 2.5, lineColor);
      shape3D("box", cell.x + offset, 0.01, cell.z - blockSize / 2, 2.5, 0.02, 0.25, lineColor);
    }
    if (distance < detailDistance) {
      if (distance < closeDistance) drawCrosswalks(cell.x - blockSize / 2, cell.z - blockSize / 2);
      for (const spot of cell.roadSpots) drawRoadSpot(spot);
      if (cell.bushes) for (const [bx, bz] of cell.bushes) drawBush(cell.x + bx, cell.z + bz);
    }
    if (cell.pond) {
      shape3D("disc", cell.pond.x, 0.13, cell.pond.z, 2.8, 1, 2.8, "#8d8d86");
      shape3D("disc", cell.pond.x, 0.15, cell.pond.z, 2.4, 1, 2.4, "#3d8fd6", 0.15);
      if (distance < detailDistance) drawDucks(cell.pond);
    }
    for (const solid of cell.solids) drawSolid(solid, distance);
  }
}

