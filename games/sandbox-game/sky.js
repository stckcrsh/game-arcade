// ===== SKY: helicopters, and Sky City floating above the clouds =====
// Sky City floats high over the park where you start. Up there everything is cheaper,
// you earn more coins, and the police can't reach you.
// The settings (skyPrices, skyMoney, heliClimb, heliSink) are at the top of game.js.

const skyHeight = 120;   // how high Sky City floats
const skySize = 45;      // half the width of Sky City
let skyCenter = null;
const skyStands = [];    // market stands with things to buy
const skySellers = [];   // the people working at the stands
const skyBuildings = [];
const skyTrees = [];
const clouds = [];
const elevator = { ground: null, sky: null, charge: 0, waitToLeave: false };

// ----- Building Sky City -----
// Its floor and buildings are solids floating in the air (y0 is how high their bottom is),
// so you can walk on them, bump into them, and land a helicopter on them.
function addSkySolid(x, z, w, d, bottom, top) {
  cellAt(x, z).solids.push({ kind: "sky", x, z, w, d, y0: bottom, h: top });
}

function setUpSky() {
  const middle = cells[startCell][startCell];
  skyCenter = { x: middle.x, z: middle.z };
  const C = skyCenter, top = skyHeight;
  // The floor: one tile for each block, so every tile sits in its own block.
  for (let i = startCell - 1; i <= startCell + 1; i++) {
    for (let j = startCell - 1; j <= startCell + 1; j++) addSkySolid(cells[i][j].x, cells[i][j].z, blockSize, blockSize, top - 2, top);
  }
  // Pastel buildings with golden roofs round the edges. [sideways, forward, width, depth, height, color]
  for (const [dx, dz, w, d, h, color] of [
    [-32, 32, 12, 10, 14, "#ffd6e0"], [-8, 35, 14, 8, 10, "#d6f0ff"], [16, 33, 12, 10, 18, "#fff1b8"],
    [35, 14, 10, 14, 12, "#e0d6ff"], [35, -16, 10, 12, 16, "#d6ffe8"], [-35, -12, 10, 14, 11, "#ffe3c2"],
  ]) {
    const b = { x: C.x + dx, z: C.z + dz, w, d, h, color };
    skyBuildings.push(b);
    addSkySolid(b.x, b.z, w, d, top, top + h);
  }
  for (const [dx, dz] of [[-40, 40], [40, 40], [-40, -40], [40, -40], [-14, 26], [22, -2]]) {
    skyTrees.push({ x: C.x + dx, z: C.z + dz });
    addSkySolid(C.x + dx, C.z + dz, 0.8, 0.8, top, top + 3);
  }
  addSkySolid(C.x, C.z + 10, 5, 5, top, top + 0.8); // the fountain

  // Three market stalls: food, blasters and helicopters.
  addStall(C.x - 13, C.z - 22, ["apple", "sandwich", "pizza", "juice"], "#2a9d8f", null, top);
  addStall(C.x + 13, C.z - 22, ["foam", "splat", "mega", "rocket"], "#ff6b35", null, top);
  addStall(C.x - 22, C.z + 6, ["heli"], "#3a86ff", { x: C.x - 24, z: C.z + 18, y: top }, top); // helicopters appear on the helipad
  // A helicopter stall down on the ground too, at the edge of the park where you start (full price down here!).
  // Helicopters you buy there wait on the street next to it, so any parked car there gets towed away.
  const street = { x: C.x - 11.8, z: C.z + 1, y: 0 };
  middle.solids = middle.solids.filter((s) => !((s.kind === "car" || s.kind === "cabin") && Math.abs(s.x - street.x) < 3 && Math.abs(s.z - street.z) < 6));
  addStall(C.x - 8, C.z + 1.6, ["heli"], "#3a86ff", street, 0);

  // The Sky Elevator: a glowing ring in the park, and another one right above it in Sky City.
  elevator.ground = { x: C.x + 0.5, z: C.z - 6, y: 0 };
  elevator.sky = { x: C.x + 0.5, z: C.z - 6, y: top };

  // Gold coins up here are worth more (see skyMoney).
  for (let n = 0; n < 20; n++) {
    const coin = { x: 0, z: 0, spin: 0, sky: true };
    placeCoin(coin);
    goldCoins.push(coin);
  }
  // Fluffy clouds, a bit below Sky City.
  for (let n = 0; n < 70; n++) {
    clouds.push({ x: C.x + (Math.random() - 0.5) * 320, z: C.z + (Math.random() - 0.5) * 320, y: 100 + Math.random() * 12,
      size: 5 + Math.random() * 7, drift: Math.random() * 6 });
  }
}

// A stall: a counter with a striped roof, stands with things for sale, and someone working there.
// floor is how high it stands: skyHeight for Sky City, 0 for the ground.
// spawn is where a helicopter you buy here appears.
function addStall(x, z, items, color, spawn, floor) {
  const seller = { x, z: z + 2.5, turn: Math.PI, look: { ...randomLook(), size: 1 }, saying: "", sayTime: 0,
    hopHeight: floor, // so speech bubbles show up at the right height
    stall: { x, z, width: items.length * 2.2 + 1.5, color, floor, spawn } };
  items.forEach((item, n) => {
    const stand = { kind: "stand", item, topColor: color, sky: floor > 0, floor, spawn, seller,
      x: x + (n - (items.length - 1) / 2) * 2.2, z, w: 0.8, d: 0.8, h: 0.95 };
    skyStands.push(stand);
    addSkySolid(stand.x, stand.z, 0.8, 0.8, floor, floor + 0.95);
  });
  addSkySolid(x, z + 1.4, items.length * 2.2 + 1.5, 0.8, floor, floor + 1); // the counter
  skySellers.push(seller);
  workers.push(seller);
}

// A market stand right next to you, on the ground or in Sky City?
function stallNearby() {
  if (myCar || player.rag) return null;
  for (const stand of skyStands) {
    if (Math.abs(player.y - stand.floor - 0.7) > 1.5) continue;
    if (Math.hypot(stand.x - player.x, stand.z - player.z) < 1.9) return stand;
  }
  return null;
}

// ----- Where things are -----
function overSky(x, z) {
  return skyCenter && Math.abs(x - skyCenter.x) < skySize && Math.abs(z - skyCenter.z) < skySize;
}
function inSky() {
  return player.y > skyHeight - 3 && overSky(player.x, player.z);
}
// How high is the floor under this spot? Sky City if you're above it, otherwise the ground.
function floorUnder(x, z, y) {
  return y > skyHeight - 1.5 && overSky(x, z) ? skyHeight : 0;
}
// Close to a Sky Elevator ring (but not standing in it yet)?
function nearElevator() {
  if (myCar) return false;
  const pad = player.y > skyHeight - 3 ? elevator.sky : elevator.ground;
  const distance = Math.hypot(player.x - pad.x, player.z - pad.z);
  return distance < 5 && Math.abs(player.y - pad.y) < 3;
}
// Things in Sky City are cheaper.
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
    if (car.model !== "heli") continue;
    car.flying = false;
    const floor = floorUnder(car.x, car.z, car.y || 0);
    if ((car.y || 0) <= floor) continue;
    car.vy = (car.vy || 0) - gravity * seconds;
    car.y += car.vy * seconds;
    if (car.y < floor) { car.y = floor; car.vy = 0; }
  }
}

// ----- The Sky Elevator -----
// Stand in the glowing ring for a moment and WHOOSH, up you go (or down).
function updateElevator(seconds) {
  if (myCar || player.rag) { elevator.charge = 0; return; }
  const pad = player.y > skyHeight - 3 ? elevator.sky : elevator.ground;
  const onPad = Math.hypot(player.x - pad.x, player.z - pad.z) < 1.4 && Math.abs(player.y - pad.y) < 2;
  if (!onPad) { elevator.charge = 0; elevator.waitToLeave = false; return; }
  if (elevator.waitToLeave) return; // you just arrived: step off first
  elevator.charge += seconds;
  if (elevator.charge < 1) return;
  const goingUp = pad === elevator.ground;
  const to = goingUp ? elevator.sky : elevator.ground;
  for (let n = 0; n < 30; n++) {
    addParticle({ x: player.x, y: player.y, z: player.z, vx: wobble(3), vy: goingUp ? 8 : -2, vz: wobble(3), drag: 1,
      size: 0.15, color: "#b9f2ff", glow: 1, alpha: 1, life: 0.8 });
  }
  player.x = to.x;
  player.z = to.z;
  player.y = to.y + 1;
  player.vx = player.vy = player.vz = 0;
  elevator.charge = 0;
  elevator.waitToLeave = true;
  beep(goingUp ? [523, 784, 1047] : [1047, 784, 523], 0.1);
  note(goingUp ? "☁️ Welcome to Sky City! Half price, double coins, and no police!" : "Back down on the ground!");
}

function updateSky(seconds) {
  updateParkedHelis(seconds);
  updateElevator(seconds);
  checkBigFall();
  for (const seller of skySellers) { // sellers look at you when you're close
    if (Math.hypot(player.x - seller.x, player.z - seller.z) < 8 && Math.abs(player.y - seller.stall.floor) < 4) seller.turn = Math.atan2(player.x - seller.x, player.z - seller.z);
  }
}

// ----- Drawing -----
function drawSkyCity(eye, time) {
  const C = skyCenter, top = skyHeight;
  if (Math.hypot(C.x - eye[0], C.z - eye[2]) > viewDistance + skySize) return;
  const close = eye[1] > top - 20; // the little things only matter when you're up there
  // The floor: white stone with a golden edge, and clouds stuck underneath.
  shape3D("box", C.x, top - 1, C.z, skySize * 2, 2, skySize * 2, "#f4f1ea", 0.2);
  shape3D("box", C.x, top + 0.02, C.z, skySize * 2 - 2, 0.04, skySize * 2 - 2, "#bde8a8", 0.2);  // grass
  shape3D("box", C.x, top + 0.04, C.z - 6, 4, 0.04, 50, "#e8e2d6", 0.2);                        // a path
  shape3D("box", C.x, top + 0.04, C.z - 22, 60, 0.04, 6, "#e8e2d6", 0.2);                       // the market street
  for (const side of [-1, 1]) {
    shape3D("box", C.x + side * skySize, top - 0.6, C.z, 0.6, 1.4, skySize * 2 + 0.6, "#ffd23f", 0.4);
    shape3D("box", C.x, top - 0.6, C.z + side * skySize, skySize * 2 + 0.6, 1.4, 0.6, "#ffd23f", 0.4);
  }
  for (let n = 0; n < 9; n++) {
    const cx = C.x + ((n % 3) - 1) * 28, cz = C.z + (Math.floor(n / 3) - 1) * 28;
    shape3D("ball", cx, top - 6, cz, 18, 5, 18, "#ffffff", 0.4, 0.9);
  }
  for (const b of skyBuildings) {
    shape3D("box", b.x, top + b.h / 2, b.z, b.w, b.h, b.d, b.color, 0.25);
    shape3D("cone", b.x, top + b.h + 2, b.z, b.w * 0.55, 4, b.d * 0.55, "#ffd23f", 0.4); // golden roof
    if (!close) continue;
    for (let floor = 2; floor < b.h - 1; floor += 3) { // glowing windows all the way round
      shape3D("box", b.x, top + floor, b.z, b.w + 0.05, 1, b.d * 0.7, "#9fd8ff", 0.6);
      shape3D("box", b.x, top + floor, b.z, b.w * 0.7, 1, b.d + 0.05, "#9fd8ff", 0.6);
    }
  }
  for (const t of skyTrees) {
    shape3D("box", t.x, top + 1.5, t.z, 0.8, 3, 0.8, "#7a4a24");
    shape3D("ball", t.x, top + 4, t.z, 2, 2, 2, "#ff9ec7", 0.2); // pink blossom trees
  }
  // The fountain, with water bobbing up and down.
  shape3D("box", C.x, top + 0.4, C.z + 10, 5, 0.8, 5, "#e8e2d6");
  shape3D("box", C.x, top + 0.82, C.z + 10, 4.2, 0.05, 4.2, "#7fdcff", 0.5);
  shape3D("box", C.x, top + 1.8, C.z + 10, 0.5, 2, 0.5, "#e8e2d6");
  shape3D("ball", C.x, top + 3 + Math.sin(time * 4) * 0.2, C.z + 10, 0.7, 0.9, 0.7, "#b9f2ff", 0.8, 0.7);
}

// The market stalls, in Sky City and on the ground. Only drawn when you're near them.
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
  const { x, z, width, color, floor: top } = seller.stall;
  shape3D("box", x, top + 0.5, z + 1.4, width, 1, 0.8, "#c9a27a");                  // counter
  for (const side of [-1, 1]) shape3D("box", x + side * width / 2, top + 1.5, z + 1.6, 0.15, 3, 0.15, "#8b5e3c");
  shape3D("box", x, top + 3.05, z + 0.8, width + 0.6, 0.15, 2.6, color, 0.4);       // roof
  for (let k = 0; k < width; k += 1.2) shape3D("box", x - width / 2 + k + 0.3, top + 3.07, z + 0.8, 0.5, 0.16, 2.62, "#ffffff", 0.4);
  drawPerson(seller.look, { x: seller.x, feet: top, floor: top, z: seller.z, turn: seller.turn, walk: 0, run: 0, onGround: true, time, blinkOffset: x, closeUp: true });
}

// Glowing rings for the Sky Elevator, with a beam joining them.
function drawElevator(time) {
  const pulse = 0.6 + Math.sin(time * 4) * 0.3;
  for (const pad of [elevator.ground, elevator.sky]) {
    shape3D("disc", pad.x, pad.y + 0.15, pad.z, 1.5, 1, 1.5, "#7fdcff", pulse, 0.8);
    shape3D("disc", pad.x, pad.y + 0.16, pad.z, 1.1, 1, 1.1, "#ffffff", 1, 0.6);
  }
  // The beam starts high enough that the camera is never inside it.
  shape3D("box", elevator.ground.x, (8 + skyHeight - 2) / 2, elevator.ground.z, 0.8, skyHeight - 10, 0.8, "#b9f2ff", 1, 0.25);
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
  shape3D("ball", 0, 1.1, 0, 2.2, 1.6, 3.8, c);                                // round body
  shape3D("ball", 0, 1.75, 0.5, 2.0, 1.7, 2.8, "#9fd8ff", 0.3, 0.45);          // see-through glass bubble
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
