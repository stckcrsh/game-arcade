// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 6; // how many steps the elf walks in one second
const bakeSeconds = 3; // how long an oven takes to bake a cookie
const carryLimit = 3;  // how many cookies the elf can carry at once
const elfColor = "#2e9e44"; // your elf's green coat
const skyColor = "#14213d"; // the dark night outside the bakery

// ===== SETUP =====
setUp3D(); // from engine3d.js

// The bakery floor goes from -roomWidth to +roomWidth sideways,
// and from -roomDepth (back wall) to +roomDepth (front).
const roomWidth = 10;
const roomDepth = 6;

// You are an elf baker. x is left/right, z is back/front.
// carrying is a list of cookie kinds (numbers from cookies.js).
const player = { x: 0, z: 2, facing: 0, carrying: [], walkTime: 0 };

// Every spot where an oven can go, in the order you buy them.
// turn is which way the oven door faces (0 = toward the front, 1.57 = toward the right).
// The first one is free. Buy the rest in the shop.
const ovenSpots = [
  { x: -8.3, z: 0, turn: Math.PI / 2 },
  { x: -4.5, z: -4.5, turn: 0 },
  { x: -8.3, z: -3.5, turn: Math.PI / 2 },
  { x: -8.3, z: 3.5, turn: Math.PI / 2 },
  { x: 3.2, z: -4.5, turn: 0 },
];
const ovens = []; // the ovens you own

const counter = { x: 6, z: -1.5 };
const reach = 2.2; // how close an elf must be to use something

let coins = 0;
let cookiesSold = 0;
let clock = 0; // seconds since the game started, for wiggles and twinkles

function addOven() {
  const spot = ovenSpots[ovens.length];
  ovens.push({
    x: spot.x, z: spot.z, turn: spot.turn,
    // Where a helper stands to grab cookies: 2 steps out from the oven door.
    standX: spot.x + Math.sin(spot.turn) * 2,
    standZ: spot.z + Math.cos(spot.turn) * 2,
    bakeTimer: Math.random() * bakeSeconds, // so new ovens don't all pop at once
    readyCookie: null, // the kind of cookie sitting on top, or null if none
    claimedBy: null,   // the helper who is coming to get it
  });
}

// ===== CONTROLS =====
const keysDown = {};
let touchStart = null; // where the finger first pressed
let touchNow = null;   // where the finger is now

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll the page
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  touchStart = null;
});

// Touch works like a joystick: drag away from where you pressed to walk that way.
view3D.addEventListener("pointerdown", (event) => {
  touchStart = { x: event.clientX, y: event.clientY };
  touchNow = touchStart;
});
view3D.addEventListener("pointermove", (event) => {
  if (touchStart) touchNow = { x: event.clientX, y: event.clientY };
});
window.addEventListener("pointerup", () => { touchStart = null; });
window.addEventListener("pointercancel", () => { touchStart = null; });

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// Which way do the controls say to walk? Gives numbers from -1 to 1.
function readControls() {
  let dx = 0, dz = 0;
  if (keysDown.ArrowLeft) dx -= 1;
  if (keysDown.ArrowRight) dx += 1;
  if (keysDown.ArrowUp) dz -= 1;
  if (keysDown.ArrowDown) dz += 1;
  if (touchStart) {
    const pull = 40; // how far (in screen pixels) to drag for full speed
    dx += keepBetween((touchNow.x - touchStart.x) / pull, -1, 1);
    dz += keepBetween((touchNow.y - touchStart.y) / pull, -1, 1);
  }
  // Walking slanted shouldn't be faster than walking straight.
  const length = Math.hypot(dx, dz);
  if (length > 1) { dx /= length; dz /= length; }
  return { dx, dz };
}

function moveElf(seconds) {
  const { dx, dz } = readControls();
  player.x += dx * playerSpeed * seconds;
  player.z += dz * playerSpeed * seconds;

  if (Math.hypot(dx, dz) > 0.1) {
    player.facing = Math.atan2(dx, dz); // turn to face where we're going
    player.walkTime += seconds;
  }

  // Stay inside the bakery walls.
  player.x = keepBetween(player.x, -roomWidth + 0.6, roomWidth - 0.6);
  player.z = keepBetween(player.z, -roomDepth + 0.6, roomDepth - 0.6);
  for (const oven of ovens) bumpInto(oven);
  bumpInto(counter);
}

// Don't walk through ovens or the counter: push the elf back out.
function bumpInto(thing) {
  const half = 1.6; // half the size of the thing, plus a little elf
  const ox = player.x - thing.x, oz = player.z - thing.z;
  if (Math.abs(ox) < half && Math.abs(oz) < half) {
    // Push out the shortest way.
    if (half - Math.abs(ox) < half - Math.abs(oz)) player.x = thing.x + Math.sign(ox || 1) * half;
    else player.z = thing.z + Math.sign(oz || 1) * half;
  }
}

function updateOvens(seconds) {
  for (const oven of ovens) {
    // Each oven keeps baking by itself until its cookie is ready.
    if (oven.readyCookie === null) {
      oven.bakeTimer += seconds;
      if (oven.bakeTimer >= bakeSeconds) {
        oven.readyCookie = bestCookie();
        oven.bakeTimer = 0;
      }
    }
    // Walk up to an oven to grab its cookie, if your hands aren't full.
    if (oven.readyCookie !== null && player.carrying.length < carryLimit && distance(player, oven) < reach) {
      player.carrying.push(oven.readyCookie);
      oven.readyCookie = null;
    }
  }
}

// Sell a cookie: get coins and show a "+5". Helpers use this too.
function sellCookie(kind) {
  const price = cookieKinds[kind].price;
  coins += price;
  cookiesSold += 1;
  popUp("+" + price, counter.x + (Math.random() - 0.5) * 2, 3, counter.z);
}

function updateCounter() {
  // Walk to the counter to sell everything you're carrying.
  if (player.carrying.length > 0 && distance(player, counter) < reach) {
    for (const kind of player.carrying) sellCookie(kind);
    player.carrying = [];
    saveGame();
    refreshShop();
  }
}

function update(seconds) {
  clock += seconds;
  moveElf(seconds);
  updateOvens(seconds);
  updateHelpers(seconds); // in helpers.js
  updateCounter();
}

// ===== POP-UPS: floating "+5" words =====
// Turn a spot in the 3D world into a spot on the flat screen.
function screenSpot(x, y, z) {
  const m = cameraMatrix;
  const sx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const sy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return {
    x: (sx / w + 1) / 2 * view3D.clientWidth,
    y: (1 - sy / w) / 2 * view3D.clientHeight,
  };
}

function popUp(text, x, y, z) {
  if (!cameraMatrix) return; // nothing drawn yet, so we don't know where things are
  const spot = screenSpot(x, y, z);
  const word = document.createElement("div");
  word.className = "popUp";
  word.textContent = text;
  word.style.left = spot.x + "px";
  word.style.top = spot.y + "px";
  document.body.appendChild(word);
  // Float up and fade out, then throw it away.
  word.animate(
    [{ opacity: 1, marginTop: "0px" }, { opacity: 0, marginTop: "-60px" }],
    { duration: 1000 }
  ).onfinish = () => word.remove();
}

// ===== DRAW: show things =====
function drawRoom() {
  // Wooden floor with planks.
  shape3D("box", 0, -0.25, 0, roomWidth * 2, 0.5, roomDepth * 2, "#8b5a2b");
  for (let z = -roomDepth + 1; z < roomDepth; z += 2) {
    shape3D("box", 0, 0.01, z, roomWidth * 2, 0.02, 0.08, "#5e3b1a");
  }
  // Back wall and side walls, with red and white stripes.
  shape3D("box", 0, 3, -roomDepth - 0.25, roomWidth * 2, 6, 0.5, "#f3e6d0");
  shape3D("box", 0, 0.6, -roomDepth, roomWidth * 2, 1.2, 0.1, "#c0392b");
  shape3D("box", -roomWidth - 0.25, 3, 0, 0.5, 6, roomDepth * 2, "#e8d6ba");
  shape3D("box", roomWidth + 0.25, 3, 0, 0.5, 6, roomDepth * 2, "#e8d6ba");

  // Twinkly Christmas lights along the top of the back wall.
  const bulbColors = ["#ff3b3b", "#3bff6a", "#ffd23b", "#3bb4ff"];
  for (let i = 0; i < 20; i++) {
    const x = -roomWidth + 0.5 + i;
    const twinkle = (Math.floor(clock * 2) + i) % 4 === 0 ? 0.3 : 1;
    shape3D("ball", x, 5.2 - (i % 2) * 0.2, -roomDepth + 0.1, 0.18, 0.25, 0.18, bulbColors[i % 4], twinkle);
  }
}

function drawOven(oven) {
  save3D();
  move3D(oven.x, 0, oven.z);
  turnY(oven.turn); // so the door faces into the room
  const ready = oven.readyCookie !== null;
  shape3D("box", 0, 1.3, 0, 2.6, 2.6, 2.6, "#555b66");          // the oven
  shape3D("box", 0, 2.7, 0, 2.8, 0.2, 2.8, "#3a3f47");          // the top
  shape3D("box", 0, 1.1, 1.31, 1.8, 1.2, 0.05, ready ? "#ffcc66" : "#ff6a00", 0.8); // glowing window
  shape3D("box", 0, 2.1, 1.35, 1.6, 0.12, 0.12, "#c0c0c0");     // handle
  shape3D("box", 0.8, 3.6, -1, 0.5, 1.8, 0.5, "#3a3f47");       // chimney pipe

  if (ready) {
    // The cookie sits on top, bobbing so you notice it.
    drawCookie(oven.readyCookie, 0, 3.1 + Math.sin(clock * 5) * 0.15, 0, 0.7);
  } else {
    // A bar above the oven that fills up as the cookie bakes.
    const done = oven.bakeTimer / bakeSeconds;
    shape3D("box", 0, 4.2, 1.4, 2.4, 0.6, 0.1, "#222222");
    shape3D("box", -1.1 + done * 1.1, 4.2, 1.46, done * 2.2, 0.45, 0.1, "#4cd964", 0.6);
  }
  restore3D();
}

function drawSnowman(x, z) {
  shape3D("ball", x, 0.9, z, 0.9, 0.9, 0.9, "#ffffff");
  shape3D("ball", x, 2.2, z, 0.6, 0.6, 0.6, "#ffffff");
  shape3D("ball", x - 0.22, 2.35, z + 0.52, 0.08, 0.08, 0.08, "#111111"); // eyes
  shape3D("ball", x + 0.22, 2.35, z + 0.52, 0.08, 0.08, 0.08, "#111111");
  save3D();
  move3D(x, 2.15, z + 0.55);
  turnX(Math.PI / 2);
  shape3D("cone", 0, 0, 0, 0.1, 0.5, 0.1, "#ff7f27"); // carrot nose
  restore3D();
  shape3D("box", x, 2.95, z, 0.8, 0.1, 0.8, "#c0392b");  // hat brim
  shape3D("box", x, 3.25, z, 0.55, 0.55, 0.55, "#c0392b"); // hat
}

function drawCounter() {
  const { x, z } = counter;
  shape3D("box", x, 1, z, 2.8, 2, 2.4, "#c0392b");          // red counter
  shape3D("box", x, 2.05, z, 3, 0.15, 2.6, "#ffffff");      // white top
  shape3D("box", x - 0.6, 2.4, z, 0.8, 0.5, 0.6, "#f1c40f"); // cash box
  // A snowman customer waiting beside the counter, bouncing a little.
  drawSnowman(x + 2.4, z - 1 + Math.sin(clock * 3) * 0.05);
}

function drawTree() {
  const x = 0, z = -4.5;
  shape3D("box", x, 0.4, z, 0.4, 0.8, 0.4, "#6b3e1f");
  shape3D("cone", x, 0.6, z, 1.6, 1.8, 1.6, "#1e7a34");
  shape3D("cone", x, 1.6, z, 1.25, 1.6, 1.25, "#24913d");
  shape3D("cone", x, 2.5, z, 0.9, 1.4, 0.9, "#2aa847");
  shape3D("ball", x, 4, z, 0.25, 0.25, 0.25, "#ffd700", 1); // star
  // Ornaments.
  const ornaments = [[0.9, 1, 0.5, "#ff3b3b"], [-0.8, 1.2, 0.6, "#3bb4ff"], [0.5, 2.1, 0.6, "#ffd23b"], [-0.4, 2.8, 0.5, "#ff3b3b"]];
  for (const [ox, oy, oz, color] of ornaments) shape3D("ball", x + ox, oy, z + oz, 0.15, 0.15, 0.15, color, 0.3);
  // Presents under the tree.
  shape3D("box", x - 1.3, 0.3, z + 0.9, 0.6, 0.6, 0.6, "#3bb4ff");
  shape3D("box", x + 1.3, 0.25, z + 0.9, 0.7, 0.5, 0.5, "#ff3b3b");
}

// Draws any elf: you or a helper. hatColor lets helpers look different.
function drawElf(elf, coatColor, hatColor) {
  save3D();
  move3D(elf.x, 0, elf.z);
  turnY(elf.facing);
  // Little legs swing back and forth while walking.
  const swing = Math.sin(elf.walkTime * 12) * 0.25;
  shape3D("box", -0.2, 0.35, swing, 0.25, 0.7, 0.25, "#1b5e20");
  shape3D("box", 0.2, 0.35, -swing, 0.25, 0.7, 0.25, "#1b5e20");
  shape3D("box", 0, 1.1, 0, 0.8, 0.9, 0.5, coatColor);           // coat
  shape3D("box", 0, 0.75, 0, 0.82, 0.12, 0.52, "#3b2314");       // belt
  shape3D("box", 0, 0.75, 0.27, 0.18, 0.14, 0.02, "#ffd700");    // buckle
  shape3D("ball", 0, 1.85, 0, 0.38, 0.38, 0.38, "#f5c9a0");      // head
  shape3D("ball", -0.38, 1.9, 0, 0.08, 0.16, 0.08, "#f5c9a0");   // ears
  shape3D("ball", 0.38, 1.9, 0, 0.08, 0.16, 0.08, "#f5c9a0");
  shape3D("ball", -0.13, 1.92, 0.34, 0.05, 0.06, 0.05, "#111111"); // eyes
  shape3D("ball", 0.13, 1.92, 0.34, 0.05, 0.06, 0.05, "#111111");
  shape3D("cone", 0, 2.1, 0, 0.4, 0.9, 0.4, hatColor);           // hat
  shape3D("ball", 0, 3.0, 0, 0.12, 0.12, 0.12, "#ffffff");       // pom-pom
  if (elf.carrying.length > 0) {
    // Arms stick out holding a stack of cookies.
    shape3D("box", -0.35, 1.25, 0.4, 0.15, 0.15, 0.6, coatColor);
    shape3D("box", 0.35, 1.25, 0.4, 0.15, 0.15, 0.6, coatColor);
    elf.carrying.forEach((kind, i) => drawCookie(kind, 0, 1.4 + i * 0.25, 0.75, 0.5));
  }
  restore3D();
}

function draw() {
  // The camera floats above and in front of the bakery, sliding a bit to follow the elf.
  const eye = [player.x * 0.4, 13, 17];
  const target = [player.x * 0.4, 0.5, -1];
  startFrame(eye, target, skyColor);
  drawRoom();
  drawTree();
  ovens.forEach(drawOven);
  drawCounter();
  drawHelpers(); // in helpers.js
  drawElf(player, elfColor, "#c0392b");
  finishFrame();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
