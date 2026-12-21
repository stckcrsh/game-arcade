// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 7;        // how fast you run
const turnSpeed = 2.5;        // how fast you turn
const jumpPower = 8;          // how hard you jump up
const gravity = 20;           // how hard everything falls. Try 4 for the moon!
const playerWeight = 1;       // heavier = you shove balls harder
const bounciness = 0.6;       // 1 = balls bounce forever, 0 = no bounce at all
const rollingSlowdown = 0.5;  // how quickly rolling balls slow down
const kickLift = 0.35;        // how much balls pop up into the air when you kick them
const ballCount = 70;         // how many balls are in the city
const cityBlocks = 14;        // the city is this many blocks wide each way
const blockSize = 30;         // one block plus its road
const tallestBuilding = 70;   // how tall the downtown skyscrapers can get
const viewDistance = 125;     // how far away things still get drawn
const detailDistance = 70;    // small things (lamps, cars, windows) only get drawn this close. Bigger = slower!

const shirtColor = "#e0443e";
const pantsColor = "#2f4f9e";
const skinColor = "#f1c27d";
const hairColor = "#4a2b12";
const skyColor = "#9fd3ff";
const roadColor = "#4a4d55";
const sidewalkColor = "#b9b9b0";
const grassColor = "#58b84f";
const lineColor = "#f2d24b";
const windowColor = "#2a3f66";
const buildingColors = ["#d9cbb3", "#c7d3dd", "#e8b4a0", "#a9b8a3", "#d6d0e8", "#f0e0a8", "#b0b8c8"];
const carColors = ["#d62828", "#1d6fd1", "#f7f7f7", "#222222", "#f4c430", "#2a9d8f", "#9b5de5"];
const ballColors = ["#ff5252", "#ffb300", "#40c4ff", "#69f0ae", "#e040fb", "#ff8a65", "#ffffff"];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words and buttons with this
setUp3D();

const citySize = cityBlocks * blockSize;
const startCell = Math.floor(cityBlocks / 2);

// A "seeded" random maker: the same seed always builds the same city.
function makeRandom(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = makeRandom(2026);
// Details use their own random maker, so adding details doesn't move the buildings around.
const detailRandom = makeRandom(77);
function pickWith(randomMaker, list) { return list[Math.floor(randomMaker() * list.length)]; }
function pick(list) { return pickWith(random, list); }
function keepBetween(number, smallest, biggest) { return Math.max(smallest, Math.min(biggest, number)); }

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
    roofStuff: true, door: true,
  };
  cell.solids.push(building);
  // Tall buildings get a thinner tower on top, like real skyscrapers.
  if (height > 30 && detailRandom() < 0.6) {
    building.roofStuff = false;
    cell.solids.push({
      kind: "building", x: cell.x, z: cell.z, h: height + 8 + detailRandom() * 15,
      w: building.w * 0.6, d: building.d * 0.6, color: building.color, roofStuff: true, door: false,
    });
  }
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
}

// A parked car is two solids: the low body, and the cabin on top.
function addParkedCar(cell, x, z, alongZ) {
  const color = pickWith(detailRandom, carColors);
  const long = 4, wide = 1.9;
  cell.solids.push({ kind: "car", x, z, w: alongZ ? wide : long, d: alongZ ? long : wide, h: 1, color, alongZ });
  cell.solids.push({ kind: "cabin", x, z, w: alongZ ? wide - 0.2 : 2.2, d: alongZ ? 2.2 : wide - 0.2, h: 1.7, color });
}

// Street lamps, fire hydrants, trash cans and parked cars.
function addStreetStuff(cell) {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cell.solids.push({ kind: "lamp", x: cell.x + sx * 10.3, z: cell.z + sz * 10.3, w: 0.25, d: 0.25, h: 5, sx });
    }
  }
  if (!cell.park) {
    cell.solids.push({ kind: "hydrant", x: cell.x + 10.3, z: cell.z + 3, w: 0.4, d: 0.4, h: 0.8 });
    cell.solids.push({ kind: "trash", x: cell.x - 10.2, z: cell.z - 4, w: 0.7, d: 0.7, h: 1 });
  }
  // Parked cars wait by the curb on the road next to this block.
  if (detailRandom() < 0.5) addParkedCar(cell, cell.x - 12.3, cell.z - 6 + detailRandom() * 12, true);
  if (detailRandom() < 0.5) addParkedCar(cell, cell.x - 6 + detailRandom() * 12, cell.z - 12.3, false);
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
      addStreetStuff(cell);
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

// ===== THINGS THAT MOVE =====
// Everything that moves is a "body": a ball shape with a place, a speed and a weight.
// The player is a body too, so the same physics pushes you and the balls around.
function makeBody(x, y, z, size, weight) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, r: size, mass: weight, onGround: false, rollX: 0, rollZ: 0 };
}

const startSpot = startCell * blockSize;
const player = makeBody(startSpot, 2, startSpot, 0.7, playerWeight);
player.turn = 0;   // which way you face
player.walk = 0;   // swings your legs
const balls = [];

function addBall(x, z, size) {
  const ball = makeBody(x, size + random() * 3, z, size, size * size * size * 2);
  ball.color = pick(ballColors);
  balls.push(ball);
}

function addBalls() {
  // A pile of balls in the park right next to where you start.
  const park = cells[startCell][startCell];
  for (let n = 0; n < 12; n++) addBall(park.x - 8 + random() * 12, park.z - 8 + random() * 8, 0.35 + random() * 0.5);
  addBall(park.x + 6.5, park.z + 4, 1.8); // a giant ball. Jump on it from the kiosk roof!
  // The rest go in random parks and on random roads.
  const parks = cells.flat().filter((c) => c.park && c !== park);
  while (balls.length < ballCount) {
    if (random() < 0.5 && parks.length > 0) {
      const p = pick(parks);
      addBall(p.x - 6 + random() * 12, p.z - 9 + random() * 6, 0.35 + random() * (random() < 0.15 ? 2 : 0.6));
    } else {
      const road = (1 + Math.floor(random() * (cityBlocks - 1))) * blockSize;
      const along = blockSize + random() * (citySize - 2 * blockSize);
      if (random() < 0.5) addBall(road + random() * 4 - 2, along, 0.4 + random() * 0.6);
      else addBall(along, road + random() * 4 - 2, 0.4 + random() * 0.6);
    }
  }
}

buildCity();
addBalls();

// ===== CONTROLS =====
const keysDown = {};
let stick = null;       // a finger dragging to walk and turn
let jumpFinger = null;  // a finger on the jump button

window.addEventListener("keydown", (event) => {
  keysDown[event.key.toLowerCase()] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
});
window.addEventListener("keyup", (event) => { keysDown[event.key.toLowerCase()] = false; });
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  stick = null;
  jumpFinger = null;
});

function jumpButton() {
  return { x: canvas.width - 80, y: canvas.height - 80, r: 50 };
}
canvas.addEventListener("pointerdown", (event) => {
  const b = jumpButton();
  if (Math.hypot(event.clientX - b.x, event.clientY - b.y) < b.r) jumpFinger = event.pointerId;
  else stick = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY };
});
canvas.addEventListener("pointermove", (event) => {
  if (stick && stick.id === event.pointerId) { stick.x = event.clientX; stick.y = event.clientY; }
});
function letGo(event) {
  if (stick && stick.id === event.pointerId) stick = null;
  if (jumpFinger === event.pointerId) jumpFinger = null;
}
window.addEventListener("pointerup", letGo);
window.addEventListener("pointercancel", letGo);

// Turns keys and fingers into two numbers from -1 to 1: walking and turning.
function readControls() {
  let walk = 0, turn = 0;
  if (keysDown.arrowup || keysDown.w) walk += 1;
  if (keysDown.arrowdown || keysDown.s) walk -= 1;
  if (keysDown.arrowleft || keysDown.a) turn += 1;
  if (keysDown.arrowright || keysDown.d) turn -= 1;
  if (stick) {
    walk += keepBetween((stick.startY - stick.y) / 60, -1, 1);
    turn += keepBetween((stick.startX - stick.x) / 60, -1, 1);
  }
  const jump = keysDown[" "] || jumpFinger !== null;
  return { walk: keepBetween(walk, -1, 1), turn: keepBetween(turn, -1, 1), jump };
}

// ===== PHYSICS =====
// Stop a body falling through the ground, and bounce it.
function hitGround(body, bounce) {
  if (body.y >= body.r) return;
  body.y = body.r;
  if (body.vy < 0) body.vy = -body.vy * bounce;
  if (body.vy < 1) body.vy = 0; // tiny bounces would jiggle forever
  body.onGround = true;
}

// Keep bodies inside the city.
function hitCityEdge(body) {
  for (const axis of ["x", "z"]) {
    const speed = "v" + axis;
    if (body[axis] < body.r) { body[axis] = body.r; body[speed] = Math.abs(body[speed]); }
    if (body[axis] > citySize - body.r) { body[axis] = citySize - body.r; body[speed] = -Math.abs(body[speed]); }
  }
}

// Find the spot on the box closest to the ball. If it's closer than the
// ball's size, they are touching, so push the ball out and bounce it.
function hitSolid(body, solid, bounce) {
  const cx = keepBetween(body.x, solid.x - solid.w / 2, solid.x + solid.w / 2);
  const cy = keepBetween(body.y, 0, solid.h);
  const cz = keepBetween(body.z, solid.z - solid.d / 2, solid.z + solid.d / 2);
  const dx = body.x - cx, dy = body.y - cy, dz = body.z - cz;
  const distance = Math.hypot(dx, dy, dz);
  if (distance >= body.r) return;
  if (distance === 0) { // stuck right inside: pop out on top
    body.y = solid.h + body.r;
    body.vy = Math.max(0, body.vy);
    return;
  }
  const nx = dx / distance, ny = dy / distance, nz = dz / distance; // which way is "out"
  const push = body.r - distance;
  body.x += nx * push; body.y += ny * push; body.z += nz * push;
  const along = body.vx * nx + body.vy * ny + body.vz * nz;
  if (along < 0) {
    body.vx -= (1 + bounce) * along * nx;
    body.vy -= (1 + bounce) * along * ny;
    body.vz -= (1 + bounce) * along * nz;
  }
  if (ny > 0.6) { // standing on top of it
    body.onGround = true;
    if (Math.abs(body.vy) < 1) body.vy = 0;
  }
}

// Two bodies bumping. Light things get pushed more than heavy things.
function bump(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const distance = Math.hypot(dx, dy, dz);
  const touching = a.r + b.r;
  if (distance >= touching || distance === 0) return;
  const nx = dx / distance, ny = dy / distance, nz = dz / distance;
  const lightA = 1 / a.mass, lightB = 1 / b.mass;
  const share = (touching - distance) / (lightA + lightB);
  a.x -= nx * share * lightA; a.y -= ny * share * lightA; a.z -= nz * share * lightA;
  b.x += nx * share * lightB; b.y += ny * share * lightB; b.z += nz * share * lightB;

  const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
  if (closing < 0) {
    const shove = -(1 + bounciness) * closing / (lightA + lightB);
    a.vx -= shove * lightA * nx; a.vy -= shove * lightA * ny; a.vz -= shove * lightA * nz;
    b.vx += shove * lightB * nx; b.vy += shove * lightB * ny; b.vz += shove * lightB * nz;
    if (a === player) b.vy += shove * lightB * kickLift; // kicks pop the ball up
  }
  if (ny < -0.6) a.onGround = true; // a is standing on b
  if (ny > 0.6) b.onGround = true;  // b is standing on a
}

function moveBody(body, seconds, bounce) {
  body.onGround = false;
  body.vy -= gravity * seconds;
  body.x += body.vx * seconds;
  body.y += body.vy * seconds;
  body.z += body.vz * seconds;
  hitGround(body, bounce);
  hitCityEdge(body);
  for (const solid of solidsNear(body.x, body.z)) hitSolid(body, solid, bounce);
}

function physicsStep(seconds) {
  moveBody(player, seconds, 0); // people don't bounce
  for (const ball of balls) {
    moveBody(ball, seconds, bounciness);
    if (ball.onGround) {
      const slow = Math.max(0, 1 - rollingSlowdown * seconds);
      ball.vx *= slow;
      ball.vz *= slow;
    }
    // Spin the ball the way it's rolling, so you can see it roll.
    ball.rollX += ball.vz * seconds / ball.r;
    ball.rollZ -= ball.vx * seconds / ball.r;
  }
  for (let n = 0; n < balls.length; n++) {
    bump(player, balls[n]);
    for (let m = n + 1; m < balls.length; m++) bump(balls[n], balls[m]);
  }
}

// ===== UPDATE: move things =====
function update(seconds) {
  const controls = readControls();
  player.turn += controls.turn * turnSpeed * seconds;

  // You get to steer well on the ground, but only a little in the air.
  const wantX = Math.sin(player.turn) * controls.walk * playerSpeed;
  const wantZ = Math.cos(player.turn) * controls.walk * playerSpeed;
  const grip = Math.min(1, (player.onGround ? 10 : 2) * seconds);
  player.vx += (wantX - player.vx) * grip;
  player.vz += (wantZ - player.vz) * grip;
  if (controls.jump && player.onGround) player.vy = jumpPower;

  // Two small steps are steadier than one big one, so fast balls don't slip through things.
  physicsStep(seconds / 2);
  physicsStep(seconds / 2);

  player.walk += Math.hypot(player.vx, player.vz) * seconds * 1.6;
}

// ===== DRAW: show things =====
let cameraTurn = 0;
const cameraDistance = 8;
const cameraHeight = 3.5;

function drawBuilding(b, distance) {
  shape3D("box", b.x, b.h / 2, b.z, b.w, b.h, b.d, b.color);
  shape3D("box", b.x, b.h, b.z, b.w + 0.5, 0.5, b.d + 0.5, "#8a8a8a"); // roof edge
  if (distance > 90) return; // far away: the plain box is enough

  // Windows: dark stripes for each floor, then wall-colored posts on top
  // split the stripes into separate windows.
  for (let floor = 4.5; floor < Math.min(b.h - 1, 75); floor += 3) {
    shape3D("box", b.x, floor, b.z, b.w + 0.08, 1.4, b.d + 0.08, windowColor);
  }
  const top = Math.min(b.h, 76);
  for (let k = 1; k < 5; k++) {
    shape3D("box", b.x - b.w / 2 + b.w * k / 5, 3 + (top - 3) / 2, b.z, 0.6, top - 3, b.d + 0.16, b.color);
    shape3D("box", b.x, 3 + (top - 3) / 2, b.z - b.d / 2 + b.d * k / 5, b.w + 0.16, top - 3, 0.6, b.color);
  }
  if (b.door) { // shop windows and doors on the ground floor
    shape3D("box", b.x, 1.4, b.z, b.w * 0.7, 2.2, b.d + 0.1, "#9fc6e0");
    shape3D("box", b.x, 1.4, b.z, b.w + 0.1, 2.2, b.d * 0.7, "#9fc6e0");
    shape3D("box", b.x, 1.3, b.z, 2, 2.6, b.d + 0.14, "#5a3b22");
    shape3D("box", b.x, 2.9, b.z - b.d / 2 - 0.6, b.w * 0.75, 0.15, 1.3, "#c0392b"); // awning
  }
  if (b.roofStuff && distance < detailDistance) {
    shape3D("box", b.x + b.w * 0.2, b.h + 0.8, b.z - b.d * 0.15, 2.2, 1.2, 1.6, "#9a9ea3"); // air conditioner
    shape3D("box", b.x - b.w * 0.2, b.h + 1.7, b.z + b.d * 0.2, 2, 2.4, 2, "#8b5e3c");     // water tank
    shape3D("cone", b.x - b.w * 0.2, b.h + 2.9, b.z + b.d * 0.2, 1.5, 0.8, 1.5, "#6b4528");
    if (b.h > 45) { // an antenna with a blinking red light
      shape3D("box", b.x, b.h + 4, b.z, 0.2, 8, 0.2, "#cccccc");
      if (Math.floor(performance.now() / 700) % 2 === 0) shape3D("ball", b.x, b.h + 8, b.z, 0.3, 0.3, 0.3, "#ff2020", 1);
    }
  }
}

function drawCar(car) {
  const long = car.alongZ ? car.d : car.w;
  shape3D("box", car.x, 0.65, car.z, car.w, 0.7, car.d, car.color);
  for (const front of [-1, 1]) {
    for (const side of [-1, 1]) {
      const along = front * long * 0.32, across = side * 0.85;
      const wx = car.alongZ ? across : along, wz = car.alongZ ? along : across;
      shape3D("box", car.x + wx, 0.35, car.z + wz, car.alongZ ? 0.3 : 0.7, 0.7, car.alongZ ? 0.7 : 0.3, "#1a1a1a");
    }
    // Headlights at one end, red taillights at the other.
    const lx = car.alongZ ? 0 : front * (long / 2 + 0.01), lz = car.alongZ ? front * (long / 2 + 0.01) : 0;
    shape3D("box", car.x + lx, 0.75, car.z + lz, car.alongZ ? 1.4 : 0.05, 0.2, car.alongZ ? 0.05 : 1.4,
      front > 0 ? "#fff6c0" : "#d01010", 0.8);
  }
}

function drawSolid(solid, distance) {
  if (solid.kind === "building") { drawBuilding(solid, distance); return; }
  if (solid.kind === "tree") {
    shape3D("box", solid.x, 1.5, solid.z, solid.w, 3, solid.d, "#7a4a24");
    shape3D("cone", solid.x, 2.2, solid.z, 2.4, 3.5, 2.4, "#2e8b3d");
    shape3D("cone", solid.x, 4, solid.z, 1.8, 3, 1.8, "#38a14a");
    return;
  }
  if (distance > detailDistance) return; // small things are too tiny to see far away
  if (solid.kind === "planter") {
    shape3D("box", solid.x, 0.5, solid.z, solid.w, 1, solid.d, "#a0714f");
    shape3D("box", solid.x, 1.02, solid.z, solid.w - 0.3, 0.05, solid.d - 0.3, "#3f9b3a");
    for (let k = -2; k <= 2; k++) { // flowers
      shape3D("ball", solid.x + k * 0.9, 1.2, solid.z, 0.2, 0.2, 0.2, ["#ff4f8b", "#ffd23f", "#ffffff"][(k + 2) % 3]);
    }
  } else if (solid.kind === "kiosk") {
    shape3D("box", solid.x, solid.h / 2, solid.z, solid.w, solid.h, solid.d, "#f4a261");
    shape3D("box", solid.x, solid.h, solid.z, solid.w + 0.6, 0.25, solid.d + 0.6, "#e76f51");
    shape3D("box", solid.x, 1.4, solid.z - solid.d / 2, solid.w * 0.7, 0.9, 0.05, "#3b2a1a"); // serving window
  } else if (solid.kind === "bench") {
    shape3D("box", solid.x, 0.45, solid.z, solid.w, 0.1, solid.d, "#a0522d");
    shape3D("box", solid.x, 0.85, solid.z + solid.d / 2, solid.w, 0.5, 0.1, "#a0522d");
    shape3D("box", solid.x - solid.w / 2 + 0.2, 0.2, solid.z, 0.12, 0.4, solid.d, "#333333");
    shape3D("box", solid.x + solid.w / 2 - 0.2, 0.2, solid.z, 0.12, 0.4, solid.d, "#333333");
  } else if (solid.kind === "lamp") {
    shape3D("box", solid.x, solid.h / 2, solid.z, solid.w, solid.h, solid.d, "#3c4048");
    shape3D("box", solid.x + solid.sx * 0.6, solid.h, solid.z, 1.3, 0.15, 0.15, "#3c4048");
    shape3D("ball", solid.x + solid.sx * 1.2, solid.h - 0.15, solid.z, 0.3, 0.2, 0.3, "#fff3b0", 1);
  } else if (solid.kind === "hydrant") {
    shape3D("box", solid.x, 0.35, solid.z, solid.w, 0.7, solid.d, "#d62828");
    shape3D("ball", solid.x, 0.72, solid.z, 0.22, 0.2, 0.22, "#d62828");
    shape3D("box", solid.x, 0.45, solid.z, 0.6, 0.12, 0.12, "#b01e1e");
  } else if (solid.kind === "trash") {
    shape3D("box", solid.x, 0.5, solid.z, solid.w, 1, solid.d, "#2f6b3a");
    shape3D("box", solid.x, 1.03, solid.z, solid.w + 0.1, 0.08, solid.d + 0.1, "#244f2c");
  } else if (solid.kind === "car") {
    drawCar(solid);
  } else if (solid.kind === "cabin") {
    shape3D("box", solid.x, 1.35, solid.z, solid.w, 0.7, solid.d, "#2a3644"); // windows all round
    shape3D("box", solid.x, 1.68, solid.z, solid.w + 0.04, 0.06, solid.d + 0.04, solid.color); // roof
  }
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
    if (distance < detailDistance) drawCrosswalks(cell.x - blockSize / 2, cell.z - blockSize / 2);
    if (cell.pond) {
      shape3D("disc", cell.pond.x, 0.13, cell.pond.z, 2.8, 1, 2.8, "#8d8d86");
      shape3D("disc", cell.pond.x, 0.15, cell.pond.z, 2.4, 1, 2.4, "#3d8fd6", 0.15);
    }
    for (const solid of cell.solids) drawSolid(solid, distance);
  }
}

function drawBall(ball) {
  save3D();
  move3D(ball.x, ball.y, ball.z);
  turnX(ball.rollX);
  turnZ(ball.rollZ);
  shape3D("ball", 0, 0, 0, ball.r, ball.r, ball.r, ball.color);
  shape3D("ball", 0, 0, 0, ball.r * 1.02, ball.r * 0.3, ball.r * 1.02, "#ffffff"); // a stripe, so you can see it spin
  restore3D();
  shape3D("disc", ball.x, 0.12, ball.z, ball.r * 0.9, 1, ball.r * 0.9, "#333333", 0, 0.35); // shadow
}

// The person is made of boxes and balls, like a toy.
function drawPlayer() {
  const feet = player.y - player.r;
  const swing = player.onGround ? Math.sin(player.walk) * 0.7 : 0.4;
  shape3D("disc", player.x, 0.12, player.z, 0.5, 1, 0.5, "#333333", 0, 0.35); // shadow
  save3D();
  move3D(player.x, feet, player.z);
  turnY(player.turn);
  for (const side of [-1, 1]) {
    save3D(); // a leg swings from the hip
    move3D(side * 0.15, 0.9, 0);
    turnX(swing * side);
    shape3D("box", 0, -0.45, 0, 0.22, 0.9, 0.26, pantsColor);
    restore3D();
    save3D(); // an arm swings from the shoulder, opposite to the leg
    move3D(side * 0.42, 1.55, 0);
    turnX(-swing * side);
    shape3D("box", 0, -0.33, 0, 0.18, 0.66, 0.2, skinColor);
    restore3D();
  }
  shape3D("box", 0, 1.28, 0, 0.62, 0.75, 0.36, shirtColor);
  shape3D("ball", 0, 1.88, 0, 0.24, 0.26, 0.24, skinColor);
  shape3D("ball", 0, 2.0, -0.03, 0.25, 0.16, 0.25, hairColor);
  shape3D("ball", -0.09, 1.92, 0.21, 0.04, 0.04, 0.04, "#222222"); // eyes, on the front
  shape3D("ball", 0.09, 1.92, 0.21, 0.04, 0.04, 0.04, "#222222");
  restore3D();
}

function drawHud() {
  if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  }
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.font = "bold 22px system-ui";
  pen.fillStyle = "white";
  pen.strokeStyle = "rgba(0,0,0,0.6)";
  pen.lineWidth = 4;
  pen.strokeText("Sandbox Game", 16, 34);
  pen.fillText("Sandbox Game", 16, 34);
  pen.font = "15px system-ui";
  const hint = "Arrows or WASD to move, Space to jump. Kick the balls! Phone: drag to walk.";
  pen.strokeText(hint, 16, 58);
  pen.fillText(hint, 16, 58);

  const b = jumpButton();
  pen.fillStyle = jumpFinger !== null ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)";
  pen.beginPath();
  pen.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "#123";
  pen.font = "bold 18px system-ui";
  pen.textAlign = "center";
  pen.fillText("JUMP", b.x, b.y + 6);
  pen.textAlign = "left";

  if (stick) { // show the finger joystick
    pen.strokeStyle = "rgba(255,255,255,0.7)";
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(stick.startX, stick.startY, 60, 0, Math.PI * 2);
    pen.stroke();
    pen.fillStyle = "rgba(255,255,255,0.6)";
    pen.beginPath();
    pen.arc(stick.x, stick.y, 22, 0, Math.PI * 2);
    pen.fill();
  }
}

function draw(seconds) {
  // The camera slowly swings round to stay behind you.
  cameraTurn += (player.turn - cameraTurn) * Math.min(1, 4 * seconds);
  const forwardX = Math.sin(cameraTurn), forwardZ = Math.cos(cameraTurn);
  const eye = [player.x - forwardX * cameraDistance, player.y + cameraHeight, player.z - forwardZ * cameraDistance];
  startFrame(eye, [player.x, player.y + 1, player.z], skyColor);
  drawCity(eye, forwardX, forwardZ);
  for (const ball of balls) {
    if (Math.hypot(ball.x - eye[0], ball.z - eye[2]) < viewDistance) drawBall(ball);
  }
  drawPlayer();
  finishFrame();
  drawHud();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw(seconds);
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
