// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 7;        // how fast you run
const turnSpeed = 2.5;        // how fast you turn
const jumpPower = 8;          // how hard you jump up
const doubleJump = true;      // press jump again in the air for a backflip!
const flipTime = 0.6;         // how many seconds one backflip takes. Smaller = faster flips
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
const carCount = 30;          // how many cars drive around the city
const carSpeed = 9;           // how fast they drive
const greenLightTime = 10;    // how many seconds each traffic light stays green
const peopleCount = 120;      // how many people walk on the sidewalks
const pigeonsPerPark = 6;
const showSpeed = true;       // show how many pictures (frames) the game draws each second
const driveTopSpeed = 25;     // the fastest your car can go
const carAcceleration = 10;   // how quickly your car speeds up
const steerSpeed = 2;         // how quickly your car turns
const rivalCount = 3;         // how many cars race against you (up to 5). 0 = race the clock instead
const rivalSpeed = 18;        // how fast the rival racers drive. Bigger = harder races!
const policeOn = true;        // false = no police at all
const policeSpeed = 22;       // how fast police cars drive (they get faster with more stars)
const maxPolice = 4;          // the most police cars that can chase you at once
const escapeTime = 6;         // seconds out of sight before you lose a wanted star
const bustFine = 10;          // coins you pay for each star when you get busted
const diamondEvery = 90;      // seconds between free Diamond Speedsters showing up in the city
const startWithDiamond = false; // true = start the game with a free Diamond Speedster parked nearby
const carShopAtStart = true;   // put a car shop right next to where you start
const skyPrices = 0.5;         // things in Sky City cost this much of the normal price (0.5 = half price)
const skyMoney = 2;           // coins you earn in Sky City are multiplied by this
const heliClimb = 9;          // how fast a helicopter goes up when you hold jump
const heliSink = 3;           // how fast it floats down when you let go
const snowOn = false;          // true = snow, reindeer and Santa's sleigh!
const snowAmount = 400;       // how many snowflakes fall round you
const sleighSpeed = 16;       // how fast Santa's sleigh flies
const presentEvery = 12;      // seconds between presents Santa drops near you
const presentCoins = 15;      // coins inside each present
const redNoseName = "Beacon";  // the name of the red-nosed reindeer. Give him any name you like!
const roomDrawDistance = 28;  // insides of buildings only get drawn this close
const blastSize = 1;          // how big explosions are. Try 2 for MEGA booms!
const breakSpeed = 6;         // how fast your car must go to smash lamps, hydrants and fences
const ramSpeed = 12;          // how fast your car must go to blow up another car
const tntComesBack = 25;      // seconds before a TNT barrel comes back
const ragdollBounce = 0.35;   // how bouncy floppy people are
const lieDownTime = 1.8;      // how long people lie on the ground before getting up
const startCoins = 20;        // coins you start with
const coinsInCity = 60;       // gold coins to find on the sidewalks
const coinValue = 5;          // how many coins each gold coin is worth
const hungerSpeed = 0.4;      // how fast your food bar goes down. Try 0 for never hungry!
const healSpeed = 2;          // how fast your health comes back when your food bar is over half full
const starveHurt = 2;         // how fast your health goes down when your food bar is empty
const backpackSlots = 6;      // how many slots your inventory has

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
const grassColor = snowOn ? "#eef4f8" : "#58b84f"; // snowy white in winter
const lineColor = "#f2d24b";
const windowColor = "#2a3f66";
const buildingColors = ["#d9cbb3", "#c7d3dd", "#e8b4a0", "#a9b8a3", "#d6d0e8", "#f0e0a8", "#b0b8c8"];
const carColors = ["#d62828", "#1d6fd1", "#f7f7f7", "#222222", "#f4c430", "#2a9d8f", "#9b5de5"];
const glassColors = ["#5d9cc9", "#4f8fa8", "#6aa5d8", "#3f7fb5"];
const brickColors = ["#a0522d", "#b5653a", "#8e4a32", "#c47a5a"];
const signColors = ["#e63946", "#2a9d8f", "#f4a261", "#8338ec", "#3a86ff", "#06d6a0"];
const ballColors = ["#ff5252", "#ffb300", "#40c4ff", "#69f0ae", "#e040fb", "#ff8a65", "#ffffff"];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words and buttons with this
setUp3D();

// The tiniest things (crosswalk stripes, pigeons, balcony railings) only get drawn even closer.
const closeDistance = detailDistance * 0.6;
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
player.flip = 0;   // how far round a backflip you are (0 = not flipping)
player.canFlip = false;
let jumpWasDown = false; // so a double jump needs a new press, not just holding the key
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

// Your person's look comes from the color settings at the top.
const playerLook = {
  shirt: shirtColor, pants: pantsColor, skin: skinColor, hair: hairColor, shoes: shoeColor, eyes: eyeColor,
  cap: wearCap, capColor, hairStyle: "short", backpack: null, badge: true, size: 1,
};

buildCity();
addBalls();
addTraffic();
addPeople();
addPigeons();
setUpBackpack();
setUpSky(); // Sky City, high above the clouds (in sky.js)
setUpWinter(); // snow, reindeer and Santa (in winter.js)
setUpRaces();
if (carShopAtStart) {
  carShopNearStart(); // in insides.js
  note("🚗 There's a car shop right next to you! Look for the blue sign.");
}
if (startWithDiamond) addStartDiamond(); // a diamond car of your own, right at the start

// ===== CONTROLS =====
const keysDown = {};
let stick = null;       // a finger dragging to walk and turn
let jumpFinger = null;  // a finger on the jump button
let shootFinger = null; // a finger on the shoot button

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "e" && !event.repeat) useActionButton(); // buy something, or get in or out of a car
  if (event.key >= "1" && event.key <= String(backpackSlots) && !event.repeat) useSlot(Number(event.key) - 1); // eat or hold
  keysDown[event.key.toLowerCase()] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
});
window.addEventListener("keyup", (event) => { keysDown[event.key.toLowerCase()] = false; });
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  stick = null;
  jumpFinger = null;
  shootFinger = null;
});

function jumpButton() {
  return { x: canvas.width - 80, y: canvas.height - 80, r: 50 };
}
// The CAR button only shows up when you're next to a car, or driving one. Next to a shop stand it says BUY.
function carButton() {
  return { x: canvas.width - 80, y: canvas.height - 200, r: 42, shown: myCar !== null || nearestCar() !== null || standNearby() !== null };
}
// The SHOOT button only shows up while you hold a blaster.
function shootButton() {
  return { x: canvas.width - 190, y: canvas.height - 190, r: 42, shown: heldItem() !== null && !myCar };
}
canvas.addEventListener("pointerdown", (event) => {
  const b = jumpButton(), c = carButton(), s = shootButton();
  const slot = slotAt(event.clientX, event.clientY);
  if (c.shown && Math.hypot(event.clientX - c.x, event.clientY - c.y) < c.r) useActionButton();
  else if (s.shown && Math.hypot(event.clientX - s.x, event.clientY - s.y) < s.r) shootFinger = event.pointerId;
  else if (slot >= 0) useSlot(slot); // tap a slot to eat food or hold a blaster
  else if (Math.hypot(event.clientX - b.x, event.clientY - b.y) < b.r) jumpFinger = event.pointerId;
  else stick = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY };
});
canvas.addEventListener("pointermove", (event) => {
  if (stick && stick.id === event.pointerId) { stick.x = event.clientX; stick.y = event.clientY; }
});
function letGo(event) {
  if (stick && stick.id === event.pointerId) stick = null;
  if (jumpFinger === event.pointerId) jumpFinger = null;
  if (shootFinger === event.pointerId) shootFinger = null;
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
  const cy = keepBetween(body.y, solid.y0 || 0, solid.h); // y0 is the bottom. Most things start on the ground.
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
  for (const solid of solidsNear(body.x, body.z)) if (!solid.noCollide) hitSolid(body, solid, bounce);
  hitTraffic(body, bounce);
  hitWalkers(body, bounce);
  hitMyCars(body, bounce);
  hitPolice(body, bounce);
  touchTNT(body);
}

function physicsStep(seconds) {
  // People don't bounce, unless they've gone floppy. When you drive, the car moves you instead.
  if (!myCar) moveBody(player, seconds, player.rag ? ragdollBounce : 0);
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
    if (!myCar) bump(player, balls[n]);
    for (let m = n + 1; m < balls.length; m++) bump(balls[n], balls[m]);
  }
}

// ===== UPDATE: move things =====
function update(seconds) {
  const controls = readControls();
  honkTime = Math.max(0, honkTime - seconds);
  if (player.rag || faintTime > 0) {
    // Floppy (or fainted)! No steering until you get back up.
  } else if (myCar) {
    driveCar(controls, seconds);
  } else {
    player.turn += controls.turn * turnSpeed * seconds;
    // You get to steer well on the ground, but only a little in the air.
    const wantX = Math.sin(player.turn) * controls.walk * playerSpeed;
    const wantZ = Math.cos(player.turn) * controls.walk * playerSpeed;
    const grip = Math.min(1, (player.onGround ? 10 : 2) * seconds);
    player.vx += (wantX - player.vx) * grip;
    player.vz += (wantZ - player.vz) * grip;
    const newPress = controls.jump && !jumpWasDown;
    if (player.onGround) player.canFlip = true;
    if (controls.jump && player.onGround) {
      player.vy = jumpPower;
    } else if (newPress && doubleJump && player.canFlip) { // the second jump, in the air: a backflip!
      player.vy = jumpPower;
      player.canFlip = false;
      player.flip = 0.001;
    }
    if (keysDown.f || shootFinger !== null) shoot(); // hold to keep shooting
  }

  jumpWasDown = controls.jump;
  // Spin all the way round once, then stop. Landing early ends the flip too.
  if (player.flip > 0) {
    player.flip += seconds * Math.PI * 2 / flipTime;
    if (player.flip >= Math.PI * 2 || (player.onGround && player.flip > 1) || player.rag) player.flip = 0;
  }

  updateTraffic(seconds);
  updatePeople(seconds);
  updatePigeons(seconds);
  updateRooms(seconds);
  updateRagdolls(seconds);
  updateBoom(seconds);
  updateBackpack(seconds);
  updateRaces(seconds);
  updatePolice(seconds);
  updateWildDiamond(seconds);
  updateSky(seconds);
  updateWinter(seconds);
  // Two small steps are steadier than one big one, so fast balls don't slip through things.
  physicsStep(seconds / 2);
  physicsStep(seconds / 2);

  player.walk += Math.hypot(player.vx, player.vz) * seconds * 1.6;
}

// ===== DRAW: show things =====
let cameraTurn = 0;
const cameraDistance = 8;
const cameraHeight = 3.5;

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

// Find where a spot in the 3D world shows up on the flat screen.
// It uses the same camera numbers the 3D drawing kit used.
function toScreen(x, y, z) {
  const m = cameraMatrix;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (w <= 0.1) return null; // behind the camera
  return {
    x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * canvas.width,
    y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * canvas.height,
  };
}

function drawSpeechBubbles() {
  pen.font = "bold 16px system-ui";
  pen.textAlign = "center";
  for (const w of walkers.concat(workers)) {
    if (w.sayTime <= 0) continue;
    const spot = toScreen(w.x, 2.6 * w.look.size + w.hopHeight, w.z);
    if (!spot) continue;
    const width = pen.measureText(w.saying).width + 16;
    pen.fillStyle = "white";
    pen.strokeStyle = "#333";
    pen.lineWidth = 2;
    pen.beginPath();
    pen.roundRect(spot.x - width / 2, spot.y - 28, width, 26, 10);
    pen.moveTo(spot.x - 6, spot.y - 2); // the little tail pointing at the person
    pen.lineTo(spot.x, spot.y + 8);
    pen.lineTo(spot.x + 6, spot.y - 2);
    pen.fill();
    pen.stroke();
    pen.fillStyle = "#222";
    pen.fillText(w.saying, spot.x, spot.y - 9);
  }
  pen.textAlign = "left";
}

function drawRoundButton(button, label, pressed) {
  pen.fillStyle = pressed ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)";
  pen.beginPath();
  pen.arc(button.x, button.y, button.r, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "#123";
  pen.font = "bold 18px system-ui";
  pen.textAlign = "center";
  pen.fillText(label, button.x, button.y + 6);
  pen.textAlign = "left";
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
  const nearCar = !myCar && nearestCar();
  let hint = "Arrows or WASD to move, Space to jump (twice for a backflip!). Smash things for coins! Phone: drag to walk.";
  const stand = standNearby();
  const forRace = raceHint();
  if (faintTime > 0) hint = "You fainted...";
  else if (player.rag) hint = "Whoaaa! You went flying! Getting back up...";
  else if (stars > 0) hint = "🚨 The police are chasing you! Get far away, or hide inside a shop.";
  else if (forRace) hint = forRace;
  else if (myCar && flies(myCar)) hint = "Flying! Hold Space (or UP) to go up, let go to float down. Arrows to fly and turn. E = get out.";
  else if (myCar && isReindeer(myCar)) hint = "Giddy up! Up = gallop, Down = slow down, arrows to turn, E = hop off.";
  else if (myCar) hint = "Driving! Up = gas, Down = brake and back up, Space = honk, E = get out.";
  else if (stand) hint = "Press E (or tap BUY) to buy the " + itemTypes[stand.item].name + " for " + priceOf(stand) + " coins.";
  else if (nearCar && nearCar.kind === "deer") hint = "Press E (or tap CAR) to ride the reindeer!";
  else if (nearCar) hint = "Press E (or tap CAR) to get in the car!";
  else if (nearElevator()) hint = "Stand in the glowing ring to ride the Sky Elevator to " + nearElevator().to + "!";
  else if (skyRoomAt(player.x, player.z, player.y)) hint = "You're inside " + skyRoomAt(player.x, player.z, player.y).name + "! Walk out the door to leave.";
  else if (inSky()) hint = "☁️ " + inSky().name + "! Half price, double coins, and no police. Don't fall off the edge!";
  else if (food < 25) hint = "You're hungry! Find a shop with a green sign to buy food, then press its number to eat.";
  else if (heldItem()) hint = "Hold F (or SHOOT) to fire your " + heldItem().name + ". Press its number again to put it away.";
  else if (player.y < roomHeight && roomAround(player.x, player.z)) hint = "You're inside! Walk out the front door to leave.";
  pen.strokeText(hint, 16, 58);
  pen.fillText(hint, 16, 58);

  drawRoundButton(jumpButton(), myCar ? (flies(myCar) ? "UP" : "HONK") : "JUMP", jumpFinger !== null);
  const c = carButton();
  if (c.shown) drawRoundButton(c, myCar ? "OUT" : stand ? "BUY" : "CAR", false);
  const s = shootButton();
  if (s.shown) drawRoundButton(s, "SHOOT", shootFinger !== null);

  drawSpeechBubbles();
  drawBackpackHud(performance.now() / 1000);
  drawRaceHud();
  drawWantedHud();
  drawWildDiamondLabel();
  drawSkyLabels();
  drawWinterLabels();
  if (showSpeed) {
    pen.font = "bold 15px system-ui";
    pen.strokeText(framesPerSecond + " frames per second", 16, 82);
    pen.fillStyle = framesPerSecond >= 40 ? "#9dffb0" : framesPerSecond >= 25 ? "#ffe07a" : "#ff8a8a";
    pen.fillText(framesPerSecond + " frames per second", 16, 82);
  }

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
  // The camera is further back when you drive, and close in when you're inside a building.
  const room = myCar ? null : player.y > roomHeight ? skyRoomAt(player.x, player.z, player.y) : roomAround(player.x, player.z); // sky rooms are in sky.js
  let back = cameraDistance, up = cameraHeight;
  if (myCar) { back = 11; up = 4.5; }
  if (myCar && flies(myCar)) { back = 14; up = 6; } // further back, to see more when you fly
  if (room) { back = 3.4; up = 1.3; }
  const eye = [player.x - forwardX * back, player.y + up, player.z - forwardZ * back];
  if (room) { // keep the camera inside the room, so the walls don't block the view
    eye[0] = keepBetween(eye[0], room.x - room.w / 2 + 0.5, room.x + room.w / 2 - 0.5);
    eye[2] = keepBetween(eye[2], room.z - room.d / 2 + 0.5, room.z + room.d / 2 - 0.5);
  }
  for (let n = 0; n < 3; n++) eye[n] += (Math.random() - 0.5) * shake; // explosions shake the camera
  startFrame(eye, [player.x, player.y + 1, player.z], skyColor);
  const time = performance.now() / 1000;
  drawCity(eye, forwardX, forwardZ);
  drawTraffic(eye, forwardX, forwardZ);
  drawPeople(eye, forwardX, forwardZ, time);
  drawPigeons(eye, time);
  drawSkyBirds(time);
  for (const ball of balls) {
    if (Math.hypot(ball.x - eye[0], ball.z - eye[2]) < viewDistance) drawBall(ball);
  }
  drawMyCars(eye);
  drawBoom(eye);
  drawBackpackThings(eye, time);
  drawRaces(eye, time);
  drawPolice(eye, time);
  drawWildDiamond(eye, time);
  drawSkyCities(eye, time);
  drawClouds(eye, time);
  drawStalls(eye, time);
  drawElevator(time);
  drawWinter(eye, time, !!room);
  if (player.rag) {
    drawPerson(playerLook, ragdollPose(player, player, 1, time, true));
  } else if (!myCar) { // when you drive, drawMyCars shows you in the driver's seat instead
    drawPerson(playerLook, {
      x: player.x, feet: player.y - player.r, z: player.z, floor: floorUnder(player.x, player.z, player.y), turn: player.turn, walk: player.walk,
      run: keepBetween(Math.hypot(player.vx, player.vz) / playerSpeed, 0, 1), // 0 = standing, 1 = full speed
      onGround: player.onGround, time, blinkOffset: 0, closeUp: true,
      holding: heldItem() ? heldItem().key : null, // the blaster in your hand
      flip: player.flip, // backflip spin
    });
  }
  finishFrame();
  drawHud();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();
let framesPerSecond = 60, frameCount = 0, frameClock = 0;

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const realSeconds = (now - lastTime) / 1000;
  // Never let this be 0: car speed is distance / seconds, and dividing by 0 breaks the game.
  const seconds = keepBetween(realSeconds, 0.001, 0.05);
  lastTime = now;
  // Count the frames for one second, then show the number.
  frameCount++;
  frameClock += realSeconds;
  if (frameClock >= 1) { framesPerSecond = frameCount; frameCount = 0; frameClock = 0; }
  update(seconds);
  draw(seconds);
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
