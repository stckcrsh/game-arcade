// ===== SKY: helicopters, and floating cities above the clouds =====
// Two cities float high over the real one: Sky City (big, over the park where you start)
// and Rainbow Island, joined to it by a rainbow bridge. Up there everything is cheaper,
// you earn more coins, and the police can't reach you.
// The settings (skyPrices, skyMoney, heliClimb, heliSink) are at the top of game.js.

const skyHeight = 120;   // how high the sky cities float
const skyStands = [];    // market stands with things to buy (up in the sky, and the helicopter stall on the ground)
const skySellers = [];   // the people working at the stands
const skyRooms = [];     // buildings in the sky you can walk into
const clouds = [];
const rings = [];        // Sky Elevator rings. Stand in one to be zapped to its partner.
const elevator = { charge: 0, arrived: null };
const roomInside = 4.5;  // how tall the rooms inside sky buildings are

// The floating cities. i and j say which block of the city below is in the middle.
// blocks is how many blocks wide it is (an odd number, so the middle block is in the middle).
const skyCities = [
  { name: "Sky City", i: 7, j: 7, blocks: 5, grass: "#bde8a8", path: "#e8e2d6", edge: "#ffd23f", blossom: "#ff9ec7" },
  { name: "Rainbow Island", i: 9, j: 1, blocks: 3, grass: "#e3d7ff", path: "#fff3fb", edge: "#ff7eb6", blossom: "#7fdcff" },
];
const rainbow = ["#ff4d4d", "#ff9f1c", "#ffd23f", "#4cd964", "#3a86ff", "#9b5de5"];
let bridge = null;       // the rainbow bridge between the two cities

// ----- Building the sky cities -----
// Floors, walls and buildings are solids floating in the air (y0 is how high their bottom is),
// so you can walk on them, bump into them, and land a helicopter on them.
function addSkySolid(x, z, w, d, bottom, top) {
  cellAt(x, z).solids.push({ kind: "sky", x, z, w, d, y0: bottom, h: top });
}

function setUpSky() {
  for (const city of skyCities) {
    city.x = (city.i + 0.5) * blockSize;
    city.z = (city.j + 0.5) * blockSize;
    city.size = city.blocks * blockSize / 2; // half its width
    city.buildings = [];
    city.trees = [];
    city.fountains = [];
    const half = Math.floor(city.blocks / 2);
    // The floor: one tile for each block, so every tile sits in its own block.
    for (let i = city.i - half; i <= city.i + half; i++) {
      for (let j = city.j - half; j <= city.j + half; j++) addSkySolid(cells[i][j].x, cells[i][j].z, blockSize, blockSize, skyHeight - 2, skyHeight);
    }
  }
  buildSkyCity(skyCities[0]);
  buildRainbowIsland(skyCities[1]);
  addRainbowBridge();
  addGroundHeliStall();
  // Gold coins up here are worth more (see skyMoney).
  for (let n = 0; n < 40; n++) {
    const coin = { x: 0, z: 0, spin: 0, sky: true, y: skyHeight, city: skyCities[n < 26 ? 0 : 1] };
    placeCoin(coin);
    goldCoins.push(coin);
  }
  // Fluffy clouds, a bit below the sky cities.
  for (let n = 0; n < 110; n++) {
    const near = skyCities[n % 3 === 2 ? 1 : 0];
    clouds.push({ x: near.x + (Math.random() - 0.5) * 300, z: near.z + (Math.random() - 0.5) * 300, y: 100 + Math.random() * 12,
      size: 5 + Math.random() * 7, drift: Math.random() * 6 });
  }
}

function buildSkyCity(C) {
  const top = skyHeight;
  // Buildings you can walk into. door: -1 = the door is on the -z side, 1 = on the +z side.
  addSkyRoom(C, { dx: -32, dz: 40, w: 14, d: 12, h: 12, door: -1, color: "#ffd6e0", type: "food", name: "🍎 Sky Snacks" });
  addSkyRoom(C, { dx: 0, dz: 40, w: 14, d: 12, h: 18, door: -1, color: "#d6f0ff", type: "blaster", name: "💥 Sky Blasters" });
  addSkyRoom(C, { dx: 32, dz: 40, w: 14, d: 12, h: 10, door: -1, color: "#fff1b8", type: "cafe", name: "☕ Cloud Café" });
  addSkyRoom(C, { dx: -32, dz: -46, w: 14, d: 12, h: 14, door: 1, color: "#e0d6ff", type: "arcade", name: "🕹️ Star Arcade" });
  addSkyRoom(C, { dx: 32, dz: -46, w: 14, d: 12, h: 9, door: 1, color: "#fff4d6", type: "vault", name: "💰 Coin Vault" });
  // Tall pastel towers with golden roofs. [sideways, forward, width, depth, height, color]
  for (const [dx, dz, w, d, h, color] of [
    [-62, 62, 10, 10, 30, "#ffd6e0"], [62, 62, 10, 10, 24, "#d6ffe8"], [-62, -62, 10, 10, 26, "#ffe3c2"],
    [62, -62, 10, 10, 34, "#d6f0ff"], [-64, 0, 8, 14, 18, "#e0d6ff"], [64, 0, 8, 14, 20, "#fff1b8"],
  ]) addSkyTower(C, C.x + dx, C.z + dz, w, d, h, color);
  for (const [dx, dz] of [[-50, 20], [50, 20], [-50, -20], [50, -20], [-14, 26], [22, -2], [-58, 40], [58, -38],
    [15, 62], [-15, -64], [-40, 62], [44, 62], [0, -64], [-62, -32]]) addSkyTree(C, C.x + dx, C.z + dz);
  addFountain(C, C.x, C.z + 10);
  addFountain(C, C.x - 48, C.z - 2);
  // Market stalls: food, blasters and helicopters.
  addStall(C.x - 13, C.z - 22, ["apple", "sandwich", "pizza", "juice"], "#2a9d8f", null, top);
  addStall(C.x + 13, C.z - 22, ["foam", "splat", "mega", "rocket"], "#ff6b35", null, top);
  addStall(C.x - 22, C.z + 6, ["heli", "sleigh"], "#3a86ff", { x: C.x - 24, z: C.z + 18, y: top }, top); // helicopters appear on the helipad
  // The Sky Elevator: a glowing ring in the park below, and one right above it here.
  const ground = { x: C.x + 0.5, z: C.z - 6, y: 0, to: "Sky City", beam: true };
  const up = { x: C.x + 0.5, z: C.z - 6, y: top, to: "the ground" };
  ground.partner = up;
  up.partner = ground;
  rings.push(ground, up);
}

function buildRainbowIsland(R) {
  const top = skyHeight;
  addSkyRoom(R, { dx: 18, dz: 24, w: 12, d: 10, h: 11, door: -1, color: "#ffc8e8", type: "food", name: "🍭 Rainbow Sweets" });
  addSkyRoom(R, { dx: 18, dz: -24, w: 12, d: 10, h: 15, door: 1, color: "#c8f0ff", type: "blaster", name: "🌈 Rainbow Blasters" });
  addSkyTower(R, R.x - 34, R.z - 34, 8, 8, 22, "#ffd6a5");
  addSkyTower(R, R.x + 36, R.z + 2, 6, 12, 16, "#caffbf");
  for (const [dx, dz] of [[-35, 20], [-10, 30], [35, -38], [-30, -12], [0, -36], [38, 36]]) addSkyTree(R, R.x + dx, R.z + dz);
  addFountain(R, R.x - 6, R.z + 2);
  // A ring here takes you straight back down to the park where you started.
  const home = { x: R.x - 8, z: R.z - 14, y: top, to: "the ground", partner: rings[0] };
  rings.push(home);
}

// The rainbow bridge: from the edge of Sky City to the edge of Rainbow Island, cut into one piece per block.
function addRainbowBridge() {
  const from = skyCities[1].z + skyCities[1].size, to = skyCities[0].z - skyCities[0].size;
  const x = 262;
  bridge = { x, z: (from + to) / 2, w: 4, d: to - from, size: 0 };
  for (let z = from; z < to; z += blockSize) {
    const length = Math.min(blockSize, to - z), middle = z + length / 2;
    addSkySolid(x, middle, 4, length, skyHeight - 1, skyHeight);
    for (const side of [-1, 1]) addSkySolid(x + side * 2.1, middle, 0.2, length, skyHeight, skyHeight + 1.1); // railings
  }
}

// The helicopter stall on the ground, at the edge of the park where you start (full price down here!).
// Helicopters you buy there wait on the street next to it, so any parked car there gets towed away.
function addGroundHeliStall() {
  const park = cells[startCell][startCell];
  const street = { x: park.x - 11.8, z: park.z + 1, y: 0 };
  park.solids = park.solids.filter((s) => !((s.kind === "car" || s.kind === "cabin") && Math.abs(s.x - street.x) < 3 && Math.abs(s.z - street.z) < 6));
  addStall(park.x - 8, park.z + 1.6, ["heli", "sleigh"], "#3a86ff", street, 0);
}

function addSkyTower(city, x, z, w, d, h, color) {
  city.buildings.push({ x, z, w, d, h, color });
  addSkySolid(x, z, w, d, skyHeight, skyHeight + h);
}
function addSkyTree(city, x, z) {
  city.trees.push({ x, z });
  addSkySolid(x, z, 0.8, 0.8, skyHeight, skyHeight + 3);
}
function addFountain(city, x, z) {
  city.fountains.push({ x, z });
  addSkySolid(x, z, 5, 5, skyHeight, skyHeight + 0.8);
}

// ----- Sky buildings you can walk into -----
// Walls with a gap for the door, and the upper floors as one block on top (like the rooms on the ground).
function addSkyRoom(city, b) {
  const T = skyHeight, H = roomInside, t = 0.4;
  b.x = city.x + b.dx;
  b.z = city.z + b.dz;
  b.city = city;
  b.things = [];
  const front = b.z + b.door * (b.d / 2 - t / 2), back = b.z - b.door * (b.d / 2 - t / 2);
  const piece = (b.w - 2.6) / 2; // the wall on each side of the door
  b.walls = [
    { x: b.x, z: back, w: b.w, d: t, y0: T, h: T + H },
    { x: b.x - b.w / 2 + t / 2, z: b.z, w: t, d: b.d, y0: T, h: T + H },
    { x: b.x + b.w / 2 - t / 2, z: b.z, w: t, d: b.d, y0: T, h: T + H },
    { x: b.x - 1.3 - piece / 2, z: front, w: piece, d: t, y0: T, h: T + H },
    { x: b.x + 1.3 + piece / 2, z: front, w: piece, d: t, y0: T, h: T + H },
    { x: b.x, z: front, w: 2.6, d: t, y0: T + 3.2, h: T + H }, // above the door
    { x: b.x, z: b.z, w: b.w, d: b.d, y0: T + H, h: T + b.h }, // the floors above
  ];
  for (const wall of b.walls) addSkySolid(wall.x, wall.z, wall.w, wall.d, wall.y0, wall.h);
  skyRooms.push(b);
  const away = -b.door; // the back of the room, away from the door
  const sellAt = b.z - away * 0.5;
  const add = (thing, solid = true) => {
    b.things.push(thing);
    if (solid) addSkySolid(thing.x, thing.z, thing.w, thing.d, T, T + thing.h);
  };
  if (b.type === "food") addStall(b.x, sellAt, ["apple", "sandwich", "pizza", "juice"], "#2a9d8f", null, T, away);
  if (b.type === "blaster") addStall(b.x, sellAt, ["foam", "splat", "mega", "rocket"], "#ff6b35", null, T, away);
  if (b.type === "cafe") {
    addStall(b.x, sellAt, ["juice", "pizza"], "#8b5e3c", null, T, away);
    for (const side of [-1, 1]) add({ kind: "table", x: b.x + side * 4.5, z: b.z - away * 3.3, w: 1.2, d: 1.2, h: 0.75 });
  }
  if (b.type === "arcade") {
    addStall(b.x, sellAt, ["mega", "rocket"], "#8338ec", null, T, away);
    for (const side of [-1, 1]) {
      for (const dz of [-2.6, 0, 2.6]) add({ kind: "machine", x: b.x + side * (b.w / 2 - 1.1), z: b.z + dz, w: 1.1, d: 1.3, h: 2.1, side, color: pickWith(Math.random, rainbow) });
    }
  }
  if (b.type === "vault") {
    // Piles of gold, and coins that come back a little while after you grab them.
    for (const [dx, dz] of [[-4.5, -away * 3], [4.5, -away * 3], [-4.5, away * 3], [4.5, away * 3]]) add({ kind: "goldPile", x: b.x + dx, z: b.z + dz, w: 1.6, d: 1.6, h: 0.8 });
    for (const [dx, dz] of [[-2, 0], [0, 0], [2, 0], [-2, away * 2.5], [0, away * 2.5], [2, away * 2.5]]) {
      goldCoins.push({ x: b.x + dx, z: b.z + dz, y: T, spin: Math.random() * 6, sky: true, vault: true, wait: 0 });
    }
  }
}

// Which sky room (if any) are you standing in?
function skyRoomAt(x, z, y) {
  for (const b of skyRooms) {
    if (y < skyHeight - 0.5 || y > skyHeight + roomInside) continue;
    if (Math.abs(x - b.x) < b.w / 2 - 0.3 && Math.abs(z - b.z) < b.d / 2 - 0.3) return b;
  }
  return null;
}

// A spot in a sky city where a coin can sit (not inside a wall or a building).
function placeSkyCoin(coin) {
  if (coin.vault) { coin.wait = 20; return; } // vault coins come back to the same spot in 20 seconds
  const city = coin.city;
  for (let tries = 0; tries < 30; tries++) {
    coin.x = city.x + (Math.random() * 2 - 1) * (city.size - 5);
    coin.z = city.z + (Math.random() * 2 - 1) * (city.size - 5);
    const blocked = solidsNear(coin.x, coin.z).some((s) => s.kind === "sky" && s.y0 >= skyHeight - 0.5 &&
      Math.abs(coin.x - s.x) < s.w / 2 + 0.8 && Math.abs(coin.z - s.z) < s.d / 2 + 0.8);
    if (!blocked && !skyRoomAt(coin.x, coin.z, skyHeight + 1)) break;
  }
  coin.spin = Math.random() * 6;
}

// A stall: a counter with a striped roof, stands with things for sale, and someone working there.
// floor is how high it stands: skyHeight for the sky, 0 for the ground.
// spawn is where a helicopter you buy here appears.
// back is which way the counter is from the stands: 1 = towards +z, -1 = towards -z.
function addStall(x, z, items, color, spawn, floor, back = 1) {
  const seller = { x, z: z + back * 2.5, turn: back > 0 ? Math.PI : 0, look: { ...randomLook(), size: 1 }, saying: "", sayTime: 0,
    hopHeight: floor, // so speech bubbles show up at the right height
    stall: { x, z, width: items.length * 2.2 + 1.5, color, floor, spawn, back } };
  items.forEach((item, n) => {
    const stand = { kind: "stand", item, topColor: color, sky: floor > 0, floor, spawn, seller,
      x: x + (n - (items.length - 1) / 2) * 2.2, z, w: 0.8, d: 0.8, h: 0.95 };
    skyStands.push(stand);
    addSkySolid(stand.x, stand.z, 0.8, 0.8, floor, floor + 0.95);
  });
  addSkySolid(x, z + back * 1.4, items.length * 2.2 + 1.5, 0.8, floor, floor + 1); // the counter
  skySellers.push(seller);
  workers.push(seller);
}

// A market stand right next to you, on the ground or in the sky?
function stallNearby() {
  if (myCar || player.rag) return null;
  for (const stand of skyStands) {
    if (Math.abs(player.y - stand.floor - 0.7) > 1.5) continue;
    if (Math.hypot(stand.x - player.x, stand.z - player.z) < 1.9) return stand;
  }
  return null;
}

// ----- Where things are -----
// Which sky city (or the bridge) is over this spot?
function skyPlaceAt(x, z) {
  for (const city of skyCities) {
    if (Math.abs(x - city.x) < city.size && Math.abs(z - city.z) < city.size) return city;
  }
  if (bridge && Math.abs(x - bridge.x) < bridge.w / 2 + 0.3 && Math.abs(z - bridge.z) < bridge.d / 2) return { name: "Rainbow Bridge" };
  return null;
}
function overSky(x, z) {
  return !!skyPlaceAt(x, z);
}
// Are you up in the sky? Gives back the sky city you're in.
function inSky() {
  return player.y > skyHeight - 3 ? skyPlaceAt(player.x, player.z) : null;
}
// How high is the floor under this spot? A sky city if you're above it, otherwise the ground.
function floorUnder(x, z, y) {
  return y > skyHeight - 1.5 && overSky(x, z) ? skyHeight : 0;
}
// Close to a Sky Elevator ring? Gives back the ring.
function nearElevator() {
  if (myCar) return null;
  return rings.find((ring) => Math.hypot(player.x - ring.x, player.z - ring.z) < 5 && Math.abs(player.y - ring.y) < 3) || null;
}
// Things in the sky are cheaper.
function priceOf(stand) {
  const price = itemTypes[stand.item].price;
  return stand.sky ? Math.max(1, Math.round(price * skyPrices)) : price;
}

// ----- Helicopters -----
// Hold jump to go up, let go to float slowly down. Arrows fly forward, back and turn.
function flyHeli(controls, seconds) {
  const heli = myCar;
  heli.y = heli.y || 0;
  heli.vy = heli.vy || 0;
  heli.flying = true;
  const floor = floorUnder(heli.x, heli.z, heli.y);
  const want = controls.jump ? heliClimb : -heliSink;
  heli.vy += (want - heli.vy) * Math.min(1, 3 * seconds);
  const landed = heli.y <= floor + 0.05 && heli.vy <= 0.5;
  if (landed) {
    heli.speed *= Math.max(0, 1 - 4 * seconds); // on the ground it stays put
  } else {
    heli.facing += controls.turn * 1.8 * seconds;
    heli.speed += (controls.walk * topSpeedOf(heli) - heli.speed) * Math.min(1, 1.5 * seconds);
  }
  heli.vx = Math.sin(heli.facing) * heli.speed;
  heli.vz = Math.cos(heli.facing) * heli.speed;
  heli.x += heli.vx * seconds;
  heli.z += heli.vz * seconds;
  heli.y += heli.vy * seconds;
  // A big invisible ball round the helicopter bumps into buildings.
  const ball = makeBody(heli.x, heli.y + 1.6, heli.z, 1.6, 1000);
  for (const solid of solidsNear(ball.x, ball.z)) if (!solid.noCollide) hitSolid(ball, solid, 0);
  hitCityEdge(ball);
  heli.x = ball.x;
  heli.z = ball.z;
  heli.y = Math.max(ball.y - 1.6, floorUnder(heli.x, heli.z, heli.y + 0.5)); // land on the ground, or on Sky City
  if (heli.y <= floorUnder(heli.x, heli.z, heli.y + 0.5)) heli.vy = Math.max(0, heli.vy);
  // You ride along inside.
  player.x = heli.x;
  player.z = heli.z;
  player.y = heli.y + 0.7;
  player.vx = player.vy = player.vz = 0;
  player.turn = heli.facing;
}

// A helicopter left in the air falls down until it lands.
function updateParkedHelis(seconds) {
  for (const car of leftCars) {
    if (!flies(car)) continue;
    car.flying = false;
    const floor = floorUnder(car.x, car.z, car.y || 0);
    if ((car.y || 0) <= floor) continue;
    car.vy = (car.vy || 0) - gravity * seconds;
    car.y += car.vy * seconds;
    if (car.y < floor) { car.y = floor; car.vy = 0; }
  }
}

// ----- The Sky Elevator -----
// Stand in a glowing ring for a moment and WHOOSH, you're zapped to its partner ring.
function updateElevator(seconds) {
  if (myCar || player.rag) { elevator.charge = 0; return; }
  const ring = rings.find((r) => Math.hypot(player.x - r.x, player.z - r.z) < 1.4 && Math.abs(player.y - r.y) < 2);
  if (!ring) { elevator.charge = 0; elevator.arrived = null; return; }
  if (ring === elevator.arrived) return; // you just arrived here: step off first
  elevator.charge += seconds;
  if (elevator.charge < 1) return;
  const to = ring.partner, goingUp = to.y > ring.y;
  for (let n = 0; n < 30; n++) {
    addParticle({ x: player.x, y: player.y, z: player.z, vx: wobble(3), vy: goingUp ? 8 : -2, vz: wobble(3), drag: 1,
      size: 0.15, color: "#b9f2ff", glow: 1, alpha: 1, life: 0.8 });
  }
  player.x = to.x;
  player.z = to.z;
  player.y = to.y + 1;
  player.vx = player.vy = player.vz = 0;
  elevator.charge = 0;
  elevator.arrived = to;
  beep(goingUp ? [523, 784, 1047] : [1047, 784, 523], 0.1);
  note(goingUp ? "☁️ Welcome to Sky City! Half price, double coins, and no police!" : "Back down on the ground!");
}

// Coins in the Coin Vault wait a bit before they come back.
function updateVaultCoins(seconds) {
  for (const coin of goldCoins) if (coin.vault && coin.wait > 0) coin.wait -= seconds;
}

let lastSkyPlace = null;
function updateSky(seconds) {
  updateParkedHelis(seconds);
  updateElevator(seconds);
  updateVaultCoins(seconds);
  checkBigFall();
  for (const seller of skySellers) { // sellers look at you when you're close
    if (Math.hypot(player.x - seller.x, player.z - seller.z) < 8 && Math.abs(player.y - seller.stall.floor) < 4) seller.turn = Math.atan2(player.x - seller.x, player.z - seller.z);
  }
  // Say where you are when you arrive somewhere new.
  const place = inSky();
  const name = place ? place.name : null;
  if (name && name !== lastSkyPlace && name !== "Rainbow Bridge") note("☁️ " + name + "!");
  lastSkyPlace = name;
}

// ----- Drawing -----
function drawSkyCities(eye, time) {
  for (const city of skyCities) {
    if (Math.hypot(city.x - eye[0], city.z - eye[2]) > viewDistance + city.size) continue;
    drawSkyCity(city, eye, time);
  }
  drawBridge(eye, time);
}

function drawSkyCity(C, eye, time) {
  const top = skyHeight, size = C.size;
  const close = eye[1] > top - 20; // the little things only matter when you're up there
  // The floor: white stone with a colored edge, and clouds stuck underneath.
  shape3D("box", C.x, top - 1, C.z, size * 2, 2, size * 2, "#f4f1ea", 0.2);
  shape3D("box", C.x, top + 0.02, C.z, size * 2 - 2, 0.04, size * 2 - 2, C.grass, 0.2);
  shape3D("box", C.x, top + 0.04, C.z, 4, 0.04, size * 2 - 6, C.path, 0.2);   // paths through the middle
  shape3D("box", C.x, top + 0.04, C.z, size * 2 - 6, 0.04, 4, C.path, 0.2);
  if (C === skyCities[0]) shape3D("box", C.x, top + 0.05, C.z - 22, 60, 0.04, 6, C.path, 0.2); // the market street
  for (const side of [-1, 1]) {
    shape3D("box", C.x + side * size, top - 0.6, C.z, 0.6, 1.4, size * 2 + 0.6, C.edge, 0.4);
    shape3D("box", C.x, top - 0.6, C.z + side * size, size * 2 + 0.6, 1.4, 0.6, C.edge, 0.4);
  }
  const puffs = C.blocks;
  for (let a = 0; a < puffs; a++) {
    for (let b = 0; b < puffs; b++) {
      shape3D("ball", C.x + (a - (puffs - 1) / 2) * 28, top - 6, C.z + (b - (puffs - 1) / 2) * 28, 18, 5, 18, "#ffffff", 0.4, 0.9);
    }
  }
  for (const b of C.buildings) {
    shape3D("box", b.x, top + b.h / 2, b.z, b.w, b.h, b.d, b.color, 0.25);
    shape3D("cone", b.x, top + b.h + 2, b.z, b.w * 0.55, 4, b.d * 0.55, C.edge, 0.4); // a pointy roof
    if (!close) continue;
    for (let floor = 2; floor < b.h - 1; floor += 3) { // glowing windows all the way round
      shape3D("box", b.x, top + floor, b.z, b.w + 0.05, 1, b.d * 0.7, "#9fd8ff", 0.6);
      shape3D("box", b.x, top + floor, b.z, b.w * 0.7, 1, b.d + 0.05, "#9fd8ff", 0.6);
    }
  }
  for (const b of skyRooms) if (b.city === C) drawSkyRoom(b, eye, time, close);
  for (const t of C.trees) {
    if (C === skyCities[1]) { // lollipop trees on Rainbow Island
      shape3D("box", t.x, top + 1.5, t.z, 0.25, 3, 0.25, "#ffffff");
      shape3D("ball", t.x, top + 3.6, t.z, 1.1, 1.1, 0.2, rainbow[Math.floor(t.x + t.z) % rainbow.length], 0.4);
      shape3D("ball", t.x, top + 3.6, t.z, 0.6, 0.6, 0.22, "#ffffff", 0.4);
    } else { // pink blossom trees
      shape3D("box", t.x, top + 1.5, t.z, 0.8, 3, 0.8, "#7a4a24");
      shape3D("ball", t.x, top + 3.8, t.z, 1.5, 1.4, 1.5, C.blossom, 0.2);
    }
  }
  // Fountains, with water bobbing up and down.
  for (const f of C.fountains) {
    shape3D("box", f.x, top + 0.4, f.z, 5, 0.8, 5, "#e8e2d6");
    shape3D("box", f.x, top + 0.82, f.z, 4.2, 0.05, 4.2, "#7fdcff", 0.5);
    shape3D("box", f.x, top + 1.8, f.z, 0.5, 2, 0.5, "#e8e2d6");
    shape3D("ball", f.x, top + 3 + Math.sin(time * 4 + f.x) * 0.2, f.z, 0.35, 0.45, 0.35, "#b9f2ff", 0.8, 0.7);
  }
  if (C === skyCities[1]) { // a big rainbow arch over the middle of Rainbow Island
    rainbow.forEach((color, n) => {
      const radius = 14 - n * 0.7;
      for (let k = 0; k <= 28; k++) {
        const a = Math.PI * k / 28;
        shape3D("box", C.x - 6 + Math.cos(a) * radius, top + Math.sin(a) * radius, C.z + 2, 0.9, 0.75, 0.9, color, 0.7);
      }
    });
  }
}

// A sky building you can go into: walls with a door, a room inside, floors above, and a sign.
function drawSkyRoom(b, eye, time, close) {
  const T = skyHeight, H = roomInside;
  for (let n = 0; n < b.walls.length - 1; n++) {
    const wall = b.walls[n];
    shape3D("box", wall.x, (wall.y0 + wall.h) / 2, wall.z, wall.w, wall.h - wall.y0, wall.d, b.color, 0.25);
  }
  shape3D("box", b.x, T + (H + b.h) / 2, b.z, b.w, b.h - H, b.d, b.color, 0.25);     // the floors above
  shape3D("cone", b.x, T + b.h + 2, b.z, b.w * 0.55, 4, b.d * 0.55, b.city.edge, 0.4); // a pointy roof
  if (!close) return;
  for (let floor = H + 1.5; floor < b.h - 1; floor += 3) { // windows on the floors above
    shape3D("box", b.x, T + floor, b.z, b.w + 0.05, 1, b.d * 0.7, "#9fd8ff", 0.6);
    shape3D("box", b.x, T + floor, b.z, b.w * 0.7, 1, b.d + 0.05, "#9fd8ff", 0.6);
  }
  const front = b.z + b.door * b.d / 2;
  shape3D("box", b.x, T + H + 0.9, front + b.door * 0.15, 7, 1.3, 0.2, "#ffffff", 0.6);          // the sign
  shape3D("box", b.x, T + H + 0.9, front + b.door * 0.2, 6.6, 1, 0.2, b.city.edge, 0.5);
  if (Math.hypot(b.x - eye[0], b.z - eye[2]) > 35) return;
  // Inside: a colored floor and a glowing lamp.
  shape3D("box", b.x, T + 0.06, b.z, b.w - 0.8, 0.04, b.d - 0.8, "#fff8ee", 0.3);
  shape3D("ball", b.x, T + H - 0.3, b.z, 0.4, 0.15, 0.4, "#fffbe0", 1);
  for (const thing of b.things) drawSkyThing(thing, time);
  for (const coin of goldCoins) { // a sparkle where a vault coin will come back
    if (coin.vault && coin.wait > 0 && Math.abs(coin.x - b.x) < b.w / 2 && Math.abs(coin.z - b.z) < b.d / 2) {
      shape3D("ball", coin.x, T + 1 + Math.sin(time * 5 + coin.x) * 0.2, coin.z, 0.08, 0.08, 0.08, "#fff6c2", 1);
    }
  }
}

function drawSkyThing(thing, time) {
  const T = skyHeight, { x, z, w, d, h } = thing;
  if (thing.kind === "table") {
    shape3D("box", x, T + h - 0.04, z, w, 0.08, d, "#c9a27a");
    shape3D("box", x, T + h / 2, z, 0.15, h, 0.15, "#8b5e3c");
    shape3D("box", x, T + h + 0.12, z, 0.15, 0.2, 0.15, "#ffffff");      // a cup
    for (const side of [-1, 1]) shape3D("box", x + side * 1, T + 0.25, z, 0.5, 0.5, 0.5, "#ff9ec7"); // stools
  } else if (thing.kind === "machine") {
    shape3D("box", x, T + h / 2, z, w, h, d, thing.color, 0.3);
    shape3D("box", x - thing.side * (w / 2 + 0.01), T + 1.5, z, 0.02, 0.6, 0.9, Math.sin(time * 3 + z) > 0 ? "#00ffcc" : "#ff00ff", 1); // flashing screen
    shape3D("box", x - thing.side * (w / 2 + 0.1), T + 1, z, 0.3, 0.06, 0.8, "#333333");   // buttons
    shape3D("ball", x - thing.side * (w / 2 + 0.1), T + 1.1, z + 0.2, 0.12, 0.12, 0.12, "#ff3030", 1);
  } else if (thing.kind === "goldPile") {
    shape3D("ball", x, T + 0.3, z, w / 2, h / 2, d / 2, "#ffd23f", 0.7);
    shape3D("ball", x + 0.2, T + 0.55, z - 0.1, w * 0.3, h * 0.35, d * 0.3, "#f4b400", 0.7);
    shape3D("ball", x - 0.3, T + 0.8, z + 0.2, 0.1, 0.1, 0.1, "#ffffff", 1); // a sparkle
  }
}

// The rainbow bridge, with stripes of every color.
function drawBridge(eye, time) {
  if (!bridge || Math.hypot(bridge.x - eye[0], bridge.z - eye[2]) > viewDistance + bridge.d / 2) return;
  const T = skyHeight;
  shape3D("box", bridge.x, T - 0.5, bridge.z, 4, 1, bridge.d, "#ffffff", 0.3);
  rainbow.forEach((color, n) => {
    shape3D("box", bridge.x - 1.75 + n * 0.7, T + 0.02, bridge.z, 0.7, 0.04, bridge.d, color, 0.8);
  });
  for (const side of [-1, 1]) shape3D("box", bridge.x + side * 2.1, T + 1, bridge.z, 0.2, 0.15, bridge.d, "#ffffff", 0.6);
  for (let z = bridge.z - bridge.d / 2; z <= bridge.z + bridge.d / 2; z += 5) {
    for (const side of [-1, 1]) shape3D("box", bridge.x + side * 2.1, T + 0.5, z, 0.2, 1, 0.2, "#ffffff", 0.6);
  }
}

// Names over the doors of sky buildings, when you're close.
function drawSkyLabels() {
  if (player.y < skyHeight - 3) return;
  pen.textAlign = "center";
  pen.font = "bold 15px system-ui";
  for (const b of skyRooms) {
    const front = b.z + b.door * b.d / 2;
    if (Math.hypot(b.x - player.x, front - player.z) > 22 || skyRoomAt(player.x, player.z, player.y) === b) continue;
    const spot = toScreen(b.x, skyHeight + roomInside + 0.9, front + b.door * 0.4);
    if (!spot) continue;
    pen.strokeStyle = "rgba(0,0,0,0.6)";
    pen.lineWidth = 4;
    pen.strokeText(b.name, spot.x, spot.y + 5);
    pen.fillStyle = "white";
    pen.fillText(b.name, spot.x, spot.y + 5);
  }
  pen.textAlign = "left";
}

// The market stalls, in the sky and on the ground. Only drawn when you're near them.
function drawStalls(eye, time) {
  for (const seller of skySellers) {
    const floor = seller.stall.floor;
    if (Math.abs(eye[1] - floor) > 30 || Math.hypot(seller.x - eye[0], seller.z - eye[2]) > detailDistance) continue;
    drawStall(seller, time);
    if (seller.stall.spawn) drawHelipad(seller.stall.spawn);
  }
  for (const stand of skyStands) {
    if (Math.abs(eye[1] - stand.floor) > 30) continue;
    const distance = Math.hypot(stand.x - eye[0], stand.z - eye[2]);
    if (distance > detailDistance) continue;
    save3D();
    move3D(0, stand.floor, 0); // the stands are drawn as if they were on the ground, then lifted up
    drawStand(stand, time, distance < 20);
    restore3D();
  }
}

function drawStall(seller, time) {
  const { x, z, width, color, floor: top, back } = seller.stall;
  shape3D("box", x, top + 0.5, z + back * 1.4, width, 1, 0.8, "#c9a27a");                  // counter
  for (const side of [-1, 1]) shape3D("box", x + side * width / 2, top + 1.5, z + back * 1.6, 0.15, 3, 0.15, "#8b5e3c");
  shape3D("box", x, top + 3.05, z + back * 0.8, width + 0.6, 0.15, 2.6, color, 0.4);       // roof
  for (let k = 0; k < width; k += 1.2) shape3D("box", x - width / 2 + k + 0.3, top + 3.07, z + back * 0.8, 0.5, 0.16, 2.62, "#ffffff", 0.4);
  drawPerson(seller.look, { x: seller.x, feet: top, floor: top, z: seller.z, turn: seller.turn, walk: 0, run: 0, onGround: true, time, blinkOffset: x, closeUp: true });
}

// Glowing rings for the Sky Elevator, with a beam from the park up to Sky City.
function drawElevator(time) {
  const pulse = 0.6 + Math.sin(time * 4) * 0.3;
  for (const ring of rings) {
    shape3D("disc", ring.x, ring.y + 0.15, ring.z, 1.5, 1, 1.5, "#7fdcff", pulse, 0.8);
    shape3D("disc", ring.x, ring.y + 0.16, ring.z, 1.1, 1, 1.1, "#ffffff", 1, 0.6);
    // The beam starts high enough that the camera is never inside it.
    if (ring.beam) shape3D("box", ring.x, (8 + skyHeight - 2) / 2, ring.z, 0.8, skyHeight - 10, 0.8, "#b9f2ff", 1, 0.25);
  }
  const charge = elevator.charge;
  if (charge > 0) { // sparkles swirl round you while it charges up
    for (let n = 0; n < 6; n++) {
      const a = time * 6 + n;
      shape3D("ball", player.x + Math.cos(a) * 1.2, player.y - 0.5 + charge * 2 + n * 0.2, player.z + Math.sin(a) * 1.2, 0.12, 0.12, 0.12, "#ffffff", 1);
    }
  }
}

function drawClouds(eye, time) {
  for (const cloud of clouds) {
    const x = cloud.x + Math.sin(time * 0.05 + cloud.drift) * 6; // drifting slowly
    if (Math.hypot(x - eye[0], cloud.z - eye[2]) > viewDistance + 20) continue;
    const s = cloud.size;
    shape3D("ball", x, cloud.y, cloud.z, s, s * 0.45, s * 0.8, "#ffffff", 0.5, 0.85);
    shape3D("ball", x + s * 0.7, cloud.y + 0.5, cloud.z + s * 0.2, s * 0.7, s * 0.4, s * 0.6, "#ffffff", 0.5, 0.85);
    shape3D("ball", x - s * 0.6, cloud.y - 0.2, cloud.z - s * 0.2, s * 0.6, s * 0.35, s * 0.55, "#ffffff", 0.5, 0.85);
  }
}

// A helicopter. Like the cars, +z is the front and +x is its left side.
function drawHeli(car) {
  const c = car.color, time = performance.now() / 1000;
  const spin = car.flying ? time * 25 : 0.4; // the rotors only spin while you fly
  shape3D("ball", 0, 1.1, 0, 1.1, 0.8, 1.9, c);                                // round body
  shape3D("ball", 0, 1.6, 0.5, 0.95, 0.75, 1.3, "#9fd8ff", 0.3, 0.45);          // see-through glass bubble
  shape3D("box", 0, 1.45, 0.35, 2.05, 0.1, 2.2, "#ffffff");                    // a white stripe
  shape3D("box", 0, 1.4, -3.4, 0.4, 0.4, 3.4, c);                              // tail
  shape3D("box", 0, 1.9, -5.0, 0.1, 1.1, 0.7, c);                              // tail fin
  shape3D("ball", 0, 2.5, -5.05, 0.12, 0.12, 0.12, Math.sin(time * 6) > 0 ? "#ff3030" : "#551010", 1); // blinking light
  save3D(); // the little rotor on the tail
  move3D(0.2, 1.9, -5.0);
  turnX(spin * 1.5);
  shape3D("box", 0, 0, 0, 0.05, 1.5, 0.18, "#333333");
  restore3D();
  for (const side of [-1, 1]) {
    shape3D("box", side * 1.05, 0.1, 0.2, 0.14, 0.14, 3.6, "#555555");          // skids to land on
    for (const z of [1.1, -0.8]) shape3D("box", side * 0.9, 0.4, z, 0.1, 0.6, 0.1, "#555555");
  }
  shape3D("box", 0, 2.75, 0.2, 0.22, 0.5, 0.22, "#333333");                    // rotor mast
  save3D(); // the big rotor on top
  move3D(0, 3.0, 0.2);
  turnY(spin);
  shape3D("box", 0, 0, 0, 9, 0.06, 0.4, "#222222");
  shape3D("box", 0, 0, 0, 0.4, 0.06, 9, "#222222");
  restore3D();
  if (car.flying) shape3D("disc", 0, 3.02, 0.2, 4.5, 1, 4.5, "#dddddd", 0, 0.15); // the blur of the spinning rotor
}

// A big H in a circle, where helicopters land.
function drawHelipad(spot) {
  shape3D("disc", spot.x, spot.y + 0.06, spot.z, 5, 1, 5, "#555555");
  shape3D("disc", spot.x, spot.y + 0.07, spot.z, 4.6, 1, 4.6, "#ffd23f", 0.3);
  shape3D("disc", spot.x, spot.y + 0.08, spot.z, 4.3, 1, 4.3, "#555555");
  shape3D("box", spot.x - 1.5, spot.y + 0.1, spot.z, 0.6, 0.02, 4, "#ffffff", 0.5);
  shape3D("box", spot.x + 1.5, spot.y + 0.1, spot.z, 0.6, 0.02, 4, "#ffffff", 0.5);
  shape3D("box", spot.x, spot.y + 0.1, spot.z, 3, 0.02, 0.6, "#ffffff", 0.5);
}

// Hit the ground hard after a big fall, and you go floppy.
let fallingFast = false;
function checkBigFall() {
  if (myCar || player.rag) { fallingFast = false; return; }
  if (player.vy < -28) fallingFast = true;
  else if (fallingFast && player.vy > -5) {
    fallingFast = false;
    startRagdoll(player, wobble(3), 5, wobble(3));
    note("OOF! That was a long way down!");
  }
}
