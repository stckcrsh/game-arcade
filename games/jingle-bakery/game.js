// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 6; // how many steps the elf walks in one second
const bakeSeconds = 3; // how long an oven takes to bake a cookie
const carryLimit = 3;  // how many cookies the elf can carry at once
const elfColor = "#2e9e44"; // your elf's green coat
const skyColor = "#14213d"; // the dark night outside the bakery

// ===== SETUP =====
setUp3D(); // from engine3d.js

// The bakery is made of sections side by side, one for each cookie you know.
// Each section is sectionWidth steps wide. x is left/right, z is back/front.
const sectionWidth = 14;
const roomDepth = 6; // the floor goes from -roomDepth (back wall) to +roomDepth (front door)
const ovensPerSection = 3;
const ovenSlots = [0, -4.5, 4.5]; // where ovens go in a section (left/right of its middle)

// You are an elf baker. carrying is a list of cookie kinds (numbers from cookies.js).
const player = { x: 0, z: -1, facing: Math.PI, carrying: [], walkTime: 0 };

const counters = []; // one counter per section; customers line up in front of it
const ovens = [];    // every oven you own, in every section
const tree = { x: -4.8, z: 3.8 }; // the Christmas tree in the first section
const reach = 2.2; // how close an elf must be to use something

let coins = 0;
let cookiesSold = 0;
let clock = 0;   // seconds since the game started, for wiggles and twinkles
let cameraX = 0; // the camera slides sideways to follow you

function sectionMiddle(section) { return section * sectionWidth; }
function roomLeft() { return -sectionWidth / 2; }
function roomRight() { return counters.length * sectionWidth - sectionWidth / 2; }

// Which section is this spot in?
function sectionAt(x) {
  return keepBetween(Math.round(x / sectionWidth), 0, counters.length - 1);
}

function ovensIn(section) {
  return ovens.filter((oven) => oven.section === section).length;
}

// A new section of the bakery, with a counter (and its own customers).
function addSection() {
  const section = counters.length;
  counters.push({ x: sectionMiddle(section), z: 1.5, section, line: [], spawnTimer: 0 });
}

// A new oven in a section. It bakes that section's cookie.
function addOven(section) {
  const slot = ovensIn(section);
  const x = sectionMiddle(section) + ovenSlots[slot], z = -4.2;
  ovens.push({
    x, z, section,
    standX: x, standZ: z + 2, // where a helper stands to grab cookies
    bakeTimer: Math.random() * bakeSeconds, // so ovens don't all pop at once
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
  player.x = keepBetween(player.x, roomLeft() + 0.6, roomRight() - 0.6);
  player.z = keepBetween(player.z, -roomDepth + 0.6, roomDepth - 0.6);
  for (const oven of ovens) bumpInto(oven);
  for (const counter of counters) bumpInto(counter);
  bumpInto(tree);
}

// Don't walk through things: push the elf back out.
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
    // Each oven keeps baking its section's cookie until one is ready.
    if (oven.readyCookie === null) {
      oven.bakeTimer += seconds;
      if (oven.bakeTimer >= bakeSeconds) {
        oven.readyCookie = oven.section;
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

// Get coins for a cookie and show a "+5". Customers and helpers use this too.
function sellCookie(kind, counter) {
  const price = cookieKinds[kind].price;
  coins += price;
  cookiesSold += 1;
  playSaleSound(); // in christmas.js
  popUp("+" + price, counter.x + (Math.random() - 0.5) * 2, 3, counter.z);
  saveGame();
  refreshShop();
}

function updateCounters() {
  // Stand at a counter to sell to the customers waiting there: one cookie each.
  for (const counter of counters) {
    while (player.carrying.length > 0 && distance(player, counter) < reach && serveCustomer(counter, player.carrying[0])) {
      player.carrying.shift();
    }
  }
}

let shopSection = -1; // which section the shop buttons are showing
function update(seconds) {
  clock += seconds;
  moveElf(seconds);
  updateOvens(seconds);
  updateCustomers(seconds); // in customers.js
  updateSnow(seconds);      // in christmas.js
  updateHelpers(seconds);   // in helpers.js
  updateCounters();

  // The camera slides smoothly toward you, but stops at the ends of the bakery.
  const wantX = keepBetween(player.x, roomLeft() + 7, Math.max(roomRight() - 7, roomLeft() + 7));
  cameraX += (wantX - cameraX) * Math.min(1, seconds * 4);

  // The oven button depends on which section you're in, so update it when you walk to another one.
  if (sectionAt(player.x) !== shopSection) {
    shopSection = sectionAt(player.x);
    refreshShop();
  }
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
  const left = roomLeft(), right = roomRight();
  const width = right - left, middle = (left + right) / 2;

  // Snow outside the front door, where customers come from.
  shape3D("box", middle, -0.3, roomDepth + 10, width + 60, 0.5, 20, "#f4f8ff");
  // Wooden floor with planks.
  shape3D("box", middle, -0.25, 0, width, 0.5, roomDepth * 2, "#8b5a2b");
  for (let z = -roomDepth + 1; z < roomDepth; z += 2) {
    shape3D("box", middle, 0.01, z, width, 0.02, 0.08, "#5e3b1a");
  }
  // Back wall and side walls, with a red stripe.
  shape3D("box", middle, 3.5, -roomDepth - 0.25, width, 7, 0.5, "#f3e6d0");
  shape3D("box", middle, 0.6, -roomDepth, width, 1.2, 0.1, "#c0392b");
  shape3D("box", left - 0.25, 3.5, 0, 0.5, 7, roomDepth * 2, "#e8d6ba");
  shape3D("box", right + 0.25, 3.5, 0, 0.5, 7, roomDepth * 2, "#e8d6ba");

  // Twinkly Christmas lights along the top of the back wall.
  const bulbColors = ["#ff3b3b", "#3bff6a", "#ffd23b", "#3bb4ff"];
  for (let i = 0; left + 0.5 + i < right; i++) {
    const twinkle = (Math.floor(clock * 2) + i) % 4 === 0 ? 0.3 : 1;
    shape3D("ball", left + 0.5 + i, 6.6 - (i % 2) * 0.2, -roomDepth + 0.1, 0.18, 0.25, 0.18, bulbColors[i % 4], twinkle);
  }

  for (const counter of counters) {
    // A big cookie sign on the wall shows which cookie this section makes.
    save3D();
    move3D(counter.x, 5.3, -roomDepth + 0.1);
    turnX(Math.PI / 2); // stand the cookie up so it faces you
    drawCookie(counter.section, 0, 0, 0, 0.9);
    restore3D();
    // A candy cane pole between sections.
    if (counter.section > 0) {
      const x = counter.x - sectionWidth / 2;
      for (let y = 0; y < 7; y += 0.5) {
        shape3D("box", x, y + 0.25, -roomDepth + 0.3, 0.4, 0.5, 0.4, (y * 2) % 2 === 0 ? "#e01b24" : "#ffffff");
      }
      shape3D("box", x, 0.02, 0, 0.15, 0.03, roomDepth * 2, "#c0392b"); // a red line on the floor
    }
  }
}

function drawOven(oven) {
  save3D();
  move3D(oven.x, 0, oven.z);
  const ready = oven.readyCookie !== null;
  shape3D("box", 0, 1.3, 0, 2.6, 2.6, 2.6, "#555b66");          // the oven
  shape3D("box", 0, 2.7, 0, 2.8, 0.2, 2.8, "#3a3f47");          // the top
  shape3D("box", 0, 1.1, 1.31, 1.8, 1.2, 0.05, ready ? "#ffcc66" : "#ff6a00", 0.8); // glowing window
  shape3D("box", 0, 2.1, 1.35, 1.6, 0.12, 0.12, "#c0c0c0");     // handle
  shape3D("box", 0.8, 3.6, -1, 0.5, 1.8, 0.5, "#3a3f47");       // chimney pipe
  drawOvenHat(); // in christmas.js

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

function drawCounter(counter) {
  const { x, z } = counter;
  shape3D("box", x, 1, z, 2.8, 2, 2.4, "#c0392b");          // red counter
  shape3D("box", x, 2.05, z, 3, 0.15, 2.6, "#ffffff");      // white top
  shape3D("box", x - 0.6, 2.4, z, 0.8, 0.5, 0.6, "#f1c40f"); // cash box
  drawCookie(counter.section, x + 0.6, 2.25, z, 0.35);       // a sample cookie
  drawCounterGarland(counter); // in christmas.js
}

function drawTree() {
  const { x, z } = tree;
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
  // The camera floats above and in front of the bakery.
  startFrame([cameraX, 17, 23], [cameraX, 0, 0.5], skyColor);
  drawRoom();
  drawTree();
  ovens.forEach(drawOven);
  counters.forEach(drawCounter);
  drawChristmas(); // in christmas.js
  drawCustomers(); // in customers.js
  drawHelpers();   // in helpers.js
  drawElf(player, elfColor, "#c0392b");
  finishFrame();
}

// ===== GAME LOOP: update and draw, over and over =====
// (shop.js starts it, because it loads last.)
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
