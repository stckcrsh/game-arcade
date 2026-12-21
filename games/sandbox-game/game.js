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
const shoeColor = "#f2f2f2";
const eyeColor = "#3a6fd8";
const wearCap = false;        // true = your person wears a cap
const capColor = "#1d6fd1";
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
  // Which way the car points: some face one way, some the other.
  const facing = (alongZ ? 0 : Math.PI / 2) + (detailRandom() < 0.5 ? Math.PI : 0);
  cell.solids.push({ kind: "car", x, z, w: alongZ ? wide : long, d: alongZ ? long : wide, h: 1, color, facing });
  cell.solids.push({ kind: "cabin", x, z, w: alongZ ? wide - 0.2 : 2.2, d: alongZ ? 2.2 : wide - 0.2, h: 1.7 });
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
  // Three kinds of ball, each with its own pattern.
  ball.kind = size > 1.2 ? "beach" : pickWith(detailRandom, ["beach", "soccer", "basketball"]);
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

// The car is drawn as if it points along z, then turned to face the right way.
// That way every part only needs one set of numbers.
function drawCar(car) {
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
    shape3D("box", side * 0.65, 0.75, -2.01, 0.35, 0.18, 0.04, "#d01010", 0.8); // taillight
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
    drawCar(solid);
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
      if (distance < detailDistance) drawDucks(cell.pond);
    }
    for (const solid of cell.solids) drawSolid(solid, distance);
  }
}

function drawBall(ball) {
  save3D();
  move3D(ball.x, ball.y, ball.z);
  turnX(ball.rollX);
  turnZ(ball.rollZ);
  const r = ball.r;
  if (ball.kind === "soccer") {
    shape3D("ball", 0, 0, 0, r, r, r, "#f5f5f5");
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      shape3D("ball", x * r * 0.82, y * r * 0.82, z * r * 0.82, r * 0.3, r * 0.3, r * 0.3, "#222222"); // black patches
    }
  } else if (ball.kind === "basketball") {
    shape3D("ball", 0, 0, 0, r, r, r, "#e8772e");
    shape3D("ball", 0, 0, 0, r * 1.01, r * 0.04, r * 1.01, "#222222"); // the black lines
    shape3D("ball", 0, 0, 0, r * 0.04, r * 1.01, r * 1.01, "#222222");
    shape3D("ball", 0, 0, 0, r * 1.01, r * 1.01, r * 0.04, "#222222");
  } else { // beach ball: colored, with white stripes going both ways
    shape3D("ball", 0, 0, 0, r, r, r, ball.color);
    shape3D("ball", 0, 0, 0, r * 1.02, r * 0.3, r * 1.02, "#ffffff");
    shape3D("ball", 0, 0, 0, r * 0.3, r * 1.02, r * 1.02, "#ffd23f");
  }
  restore3D();
  shape3D("disc", ball.x, 0.12, ball.z, ball.r * 0.9, 1, ball.r * 0.9, "#333333", 0, 0.35); // shadow
}

// ----- The person -----
// The person is made of boxes and balls, like an action figure.
// Each arm and leg has a joint in the middle (elbow, knee) so it can bend.
// In turnX, a positive number swings a hanging leg backward, and a negative one forward.

function drawLeg(side, hipTurn, kneeBend) {
  save3D();
  move3D(side * 0.14, 1.0, 0);   // the hip
  turnX(hipTurn);
  shape3D("box", 0, -0.24, 0, 0.23, 0.5, 0.25, pantsColor);   // thigh
  move3D(0, -0.48, 0);           // the knee
  turnX(kneeBend);
  shape3D("box", 0, -0.21, 0, 0.21, 0.44, 0.23, pantsColor);  // shin
  shape3D("box", 0, -0.42, 0, 0.22, 0.06, 0.24, "#ffffff");   // sock
  shape3D("box", 0, -0.47, 0.06, 0.24, 0.12, 0.38, shoeColor);  // shoe
  shape3D("box", 0, -0.53, 0.06, 0.25, 0.03, 0.4, "#555555");  // sole
  restore3D();
}

function drawArm(side, shoulderTurn, outward, elbowBend) {
  save3D();
  move3D(side * 0.36, 1.62, 0);  // the shoulder
  turnX(shoulderTurn);
  turnZ(side * outward);         // lift the arm out to the side
  shape3D("box", 0, -0.11, 0, 0.19, 0.24, 0.21, shirtColor);  // short sleeve
  shape3D("box", 0, -0.24, 0, 0.15, 0.18, 0.16, skinColor);   // upper arm
  move3D(0, -0.32, 0);           // the elbow
  turnX(-elbowBend);
  shape3D("box", 0, -0.14, 0, 0.14, 0.3, 0.15, skinColor);    // forearm
  shape3D("ball", 0, -0.33, 0, 0.085, 0.1, 0.085, skinColor); // hand
  restore3D();
}

function drawHead(blink) {
  shape3D("box", 0, 1.74, 0, 0.14, 0.14, 0.14, skinColor);    // neck
  shape3D("ball", 0, 1.96, 0, 0.24, 0.27, 0.24, skinColor);   // head
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.24, 1.95, 0, 0.04, 0.07, 0.05, skinColor);                       // ear
    shape3D("ball", side * 0.085, 1.99, 0.19, 0.055, 0.06 * blink, 0.05, "#ffffff");           // eye
    shape3D("ball", side * 0.085, 1.99, 0.235, 0.028, 0.032 * blink, 0.015, eyeColor);         // colored part
    shape3D("ball", side * 0.085, 1.99, 0.245, 0.013, 0.015 * blink, 0.01, "#111111");         // pupil
    shape3D("box", side * 0.085, 2.07, 0.215, 0.09, 0.022, 0.03, hairColor);                   // eyebrow
    shape3D("ball", side * 0.15, 1.9, 0.18, 0.04, 0.025, 0.02, "#f29b8f");                     // rosy cheek
  }
  shape3D("ball", 0, 1.93, 0.24, 0.035, 0.04, 0.035, "#e0a96a");  // nose
  shape3D("box", 0, 1.85, 0.218, 0.1, 0.022, 0.02, "#8a3b2b");    // mouth
  shape3D("box", -0.06, 1.86, 0.214, 0.03, 0.022, 0.02, "#8a3b2b"); // the corners turn up: a smile
  shape3D("box", 0.06, 1.86, 0.214, 0.03, 0.022, 0.02, "#8a3b2b");
  if (wearCap) {
    shape3D("ball", 0, 2.07, 0, 0.26, 0.16, 0.26, capColor);
    shape3D("box", 0, 2.07, 0.26, 0.3, 0.03, 0.2, capColor);     // the brim, at the front
    shape3D("ball", 0, 1.98, -0.02, 0.255, 0.12, 0.255, hairColor); // hair peeking out
  } else {
    shape3D("ball", 0, 2.06, -0.03, 0.265, 0.2, 0.265, hairColor);  // hair on top
    shape3D("box", 0, 1.95, -0.14, 0.44, 0.3, 0.2, hairColor);       // hair at the back
    shape3D("ball", 0.05, 2.1, 0.13, 0.2, 0.07, 0.11, hairColor);    // fringe, swept to one side
  }
}

function drawPlayer() {
  const feet = player.y - player.r;
  const time = performance.now() / 1000;
  const run = keepBetween(Math.hypot(player.vx, player.vz) / playerSpeed, 0, 1); // 0 = standing, 1 = full speed
  const swing = Math.sin(player.walk) * 0.8 * run;
  const bounce = Math.abs(Math.sin(player.walk)) * 0.06 * run;
  const breathe = (1 - run) * Math.sin(time * 2) * 0.012;
  const blink = (time % 3.5) < 0.12 ? 0.15 : 1; // close the eyes for a moment every few seconds

  shape3D("disc", player.x, 0.12, player.z, 0.5, 1, 0.5, "#333333", 0, 0.35); // shadow
  save3D();
  move3D(player.x, feet + bounce, player.z);
  turnY(player.turn);
  turnX(0.12 * run); // lean forward when running

  if (player.onGround) {
    for (const side of [-1, 1]) {
      const legSwing = -swing * side;
      // The knee bends most when the leg is swinging back up behind you.
      const knee = run * (0.3 + 0.9 * Math.max(0, Math.sin(player.walk + side * 1.2)));
      drawLeg(side, legSwing, knee);
      drawArm(side, swing * side, 0.08, 0.3 + 0.9 * run);
    }
  } else { // jumping: one knee up, arms out
    drawLeg(-1, -0.8, 1.1);
    drawLeg(1, 0.3, 0.4);
    drawArm(-1, -0.6, 0.7, 0.4);
    drawArm(1, -0.6, 0.7, 0.4);
  }

  shape3D("box", 0, 1.06, 0, 0.52, 0.14, 0.3, "#3b2a1a");                    // belt
  shape3D("box", 0, 1.06, 0.155, 0.1, 0.09, 0.02, "#d4af37");                // buckle
  shape3D("box", 0, 1.38, 0, 0.56 + breathe, 0.56, 0.32 + breathe, shirtColor); // body
  shape3D("box", 0, 1.64, 0, 0.6, 0.1, 0.33, shirtColor);                    // shoulders
  shape3D("box", 0, 1.68, 0.1, 0.2, 0.05, 0.14, "#ffffff");                  // collar
  shape3D("ball", 0, 1.45, 0.165, 0.07, 0.07, 0.01, "#ffd23f", 0.3);         // a star badge on the shirt
  drawHead(blink);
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
