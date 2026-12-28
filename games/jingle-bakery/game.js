// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = false; // 🎄 true = elves, snow, Santa, candy canes and wreaths!
const playerSpeed = 6; // how many steps the elf walks in one second
const bakeSeconds = 3; // how long an oven takes to bake a cookie
const carryLimit = 3;  // how many cookies the elf can carry at once
const glassCaseSize = 12; // how many cookies fit in the glass case on each counter
const paySeconds = 0.5;  // how long a customer takes to pick a cookie and pay
// The ? picks one of two things: the first at Christmas, the second on every other day.
const bakeryColor = christmas ? "#c0392b" : "#2a9d8f"; // the counters and the bottom of the walls
const stripeColor = christmas ? "#e01b24" : "#f4a261"; // the stripes on poles and door posts
const elfColor = christmas ? "#2e9e44" : "#3a86ff";    // your coat (or shirt)
const elfHat = christmas ? "#c0392b" : "#f4a261";      // your hat
const skyColor = christmas ? "#14213d" : "#a8dcff";    // a dark night, or a sunny day
const helperEmoji = christmas ? "🧝" : "🧑‍🍳";

// ===== SETUP =====
setUp3D(); // from engine3d.js

// The bakery is made of sections side by side, one for each cookie shop.
// It can have several floors (see floors.js); you only see the floor you're on.
// Each section is sectionWidth steps wide. x is left/right, z is back/front.
const sectionWidth = 14;
const roomDepth = 6; // the floor goes from -roomDepth (back wall) to +roomDepth (front door)
const ovensPerSection = 3;
const ovenSlots = [0, -4.5, 4.5]; // where ovens go in a section (left/right of its middle)

// You are a baker (an elf at Christmas, and the code calls every baker an elf). carrying is a list of cookie kinds (numbers from cookies.js).
// floor is which floor you're on (0 = the ground floor).
const player = { x: 0, z: -1, facing: Math.PI, carrying: [], walkTime: 0, floor: 0 };

const counters = []; // one counter per section; customers line up in front of it
const ovens = [];    // every oven you own, in every section, on every floor
const tree = { x: 4.8, z: 3.8 }; // the Christmas tree (or the cake table) in the first section of the ground floor
const reach = 2.2; // how close an elf must be to use something

let coins = 0;
let cookiesSold = 0;
let clock = 0;   // seconds since the game started, for wiggles and twinkles
let cameraX = 0; // the camera slides sideways to follow you

function sectionMiddle(section) { return counters[section].x; }
function sectionFloor(section) { return counters[section].floor; }
function roomLeft() { return -sectionWidth / 2; }
// The right wall of the floor you're looking at.
function roomRight(floor = player.floor) { return floorWidth(floor) * sectionWidth - sectionWidth / 2; }

// Which section is this spot in, on this floor? Gives null on an empty floor.
function sectionAt(x, floor = player.floor) {
  let best = null;
  for (const counter of sectionsOn(floor)) {
    if (best === null || Math.abs(counter.x - x) < Math.abs(counters[best].x - x)) best = counter.section;
  }
  return best;
}

function ovensIn(section) {
  return ovens.filter((oven) => oven.section === section).length;
}

// A new section on a floor, with a counter (and its own customers). cookie is what it sells.
// Gives back the new section's number.
function addSection(floor, cookie) {
  const section = counters.length;
  const slot = sectionsOn(floor).length; // the next spot along that floor
  counters.push({
    x: slot * sectionWidth, z: 1.5, section, floor, slot, cookie,
    cafe: Boolean(cookieKinds[cookie].drink), gift: Boolean(cookieKinds[cookie].gift),
    line: [], spawnTimer: 0,
    glass: [], payTimer: 0, // the cookies in its glass case, waiting for customers
  });
  if (floors[floor].kind === "cafe") placeTables(floor); // in floors.js
  return section;
}

// A new oven in a section. It bakes that section's cookie.
function addOven(section) {
  const slot = ovensIn(section);
  const x = sectionMiddle(section) + ovenSlots[slot], z = -4.2;
  ovens.push({
    x, z, section, floor: sectionFloor(section),
    standX: x, standZ: z + 2, // where a helper stands to grab cookies
    bakeTimer: Math.random() * bakeSeconds, // so ovens don't all pop at once
    readyCookie: null, // the kind of cookie sitting on top, or null if none
    claimedBy: null,   // the helper who is coming to get it
  });
}

// Only show pop-ups for things on the floor you're looking at.
function popUpOn(floor, text, x, y, z) {
  if (floor === player.floor) popUp(text, x, y, z);
}

// ===== CONTROLS =====
const keysDown = {};
let touchStart = null; // where the finger first pressed
let touchNow = null;   // where the finger is now

window.addEventListener("keydown", (event) => {
  if (event.target.tagName === "INPUT") return; // typing a room code, not walking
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
  // Only bump into things on your own floor.
  for (const oven of ovens) if (oven.floor === player.floor) bumpInto(oven);
  for (const counter of sectionsOn(player.floor)) bumpInto(counter);
  if (player.floor === 0) bumpInto(tree);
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

// Everyone who can carry cookies: you, plus your friend's elf when baking together online.
function bakers() {
  return online.friendElf ? [player, online.friendElf] : [player];
}

function updateOvens(seconds) {
  for (const oven of ovens) {
    // Each oven keeps baking its section's cookie until one is ready.
    if (oven.readyCookie === null) {
      oven.bakeTimer += seconds;
      if (oven.bakeTimer >= bakeSeconds) {
        oven.readyCookie = counters[oven.section].cookie;
        oven.bakeTimer = 0;
      }
    }
    // Walk up to an oven to grab its cookie, if your hands aren't full.
    for (const elf of bakers()) {
      if (oven.readyCookie !== null && elf.floor === oven.floor && elf.carrying.length < carryLimit && distance(elf, oven) < reach) {
        elf.carrying.push(oven.readyCookie);
        oven.readyCookie = null;
      }
    }
  }
}

// Get coins for a cookie and show a "+5". Customers and helpers use this too.
function sellCookie(kind, counter) {
  const price = cookieKinds[kind].price;
  coins += price;
  cookiesSold += 1;
  playSaleSound(); // in christmas.js
  popUpOn(counter.floor, "+" + price, counter.x + (Math.random() - 0.5) * 2, 3, counter.z);
  online.noteSale(price, counter.section); // so a friend sees it too, in online.js
  saveGame();
  refreshShop();
}

function updateCounters() {
  // Stand at a counter to put the cookies you carry into its glass case.
  for (const elf of bakers()) {
    for (const counter of counters) {
      if (counter.floor !== elf.floor || distance(elf, counter) >= reach) continue;
      while (elf.carrying.length > 0 && counter.glass.length < glassCaseSize) {
        counter.glass.push(elf.carrying.shift());
      }
    }
  }
}

let shopSection = -1; // which section the shop buttons are showing
function update(seconds) {
  clock += seconds;
  moveElf(seconds);
  if (christmas) updateSnow(seconds); // in christmas.js
  updateSmoke(seconds);     // in details.js
  updateElevator();         // in floors.js
  updateDoor();             // in buildings.js
  if (online.mode === "guest") {
    // Baking in a friend's bakery: their computer runs the bakery, we just copy it (online.js).
    online.smoothFromHost(seconds);
  } else {
    online.moveFriendElf(seconds); // in online.js
    updateOvens(seconds);
    updateCustomers(seconds); // in customers.js
    updateHelpers(seconds);   // in helpers.js
    updateCounters();
  }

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
// Only the floor you're on gets drawn.
function drawRoom() {
  const f = player.floor;
  const left = roomLeft(), right = roomRight();
  const width = right - left, middle = (left + right) / 2;

  if (floors[f].ground) {
    // Snow or grass outside the front door, where customers come from.
    shape3D("box", middle, -0.3, roomDepth + 10, width + 60, 0.5, 20, christmas ? "#f4f8ff" : "#7fce63");
  } else {
    drawBalcony(left, right); // in floors.js
  }
  // Wooden floor: planks in two shades, with dark lines between them.
  shape3D("box", middle, -0.25, 0, width, 0.5, roomDepth * 2, "#8b5a2b");
  for (let z = -roomDepth + 1, i = 0; z < roomDepth; z += 2, i++) {
    if (i % 2 === 0) shape3D("box", middle, 0.005, z, width, 0.01, 1.9, "#97632f");
    shape3D("box", middle, 0.01, z + 1, width, 0.02, 0.08, "#5e3b1a");
  }
  if (floors[f].kind === "cafe") drawCafe(f); // in floors.js
  // Back wall with striped wallpaper, a colored stripe at the bottom and white trim.
  // Each floor kind has its own wallpaper color.
  const wallColors = { cookies: ["#f3e6d0", "#ecdcc0"], copy: ["#e3f0e6", "#d6e8da"], cafe: ["#f6e0e4", "#efd2d8"], gift: ["#e3eafa", "#d3ddf4"] };
  const [wall, stripe] = f === 0 ? wallColors.cookies : wallColors[floors[f].kind];
  shape3D("box", middle, 3.5, -roomDepth - 0.25, width, 7, 0.5, wall);
  for (let x = left + 0.5; x < right; x += 1) {
    shape3D("box", x, 4.1, -roomDepth + 0.01, 0.35, 5.8, 0.02, stripe);
  }
  shape3D("box", middle, 0.6, -roomDepth, width, 1.2, 0.1, bakeryColor);
  shape3D("box", middle, 1.25, -roomDepth + 0.05, width, 0.12, 0.12, "#ffffff");
  // Side walls, with the same colored stripe and trim.
  for (const x of [left - 0.25, right + 0.25]) {
    const inside = x < middle ? 0.27 : -0.27; // the side of the wall that faces in
    shape3D("box", x, 3.5, 0, 0.5, 7, roomDepth * 2, "#e8d6ba");
    shape3D("box", x + inside, 0.6, 0, 0.05, 1.2, roomDepth * 2, bakeryColor);
    shape3D("box", x + inside, 1.25, 0, 0.1, 0.12, roomDepth * 2, "#ffffff");
  }

  // Twinkly lights along the top of the back wall: Christmas colors, or warm yellow.
  const bulbColors = christmas ? ["#ff3b3b", "#3bff6a", "#ffd23b", "#3bb4ff"] : ["#ffe9a8", "#ffd98a", "#fff3c9", "#ffe08f"];
  for (let i = 0; left + 0.5 + i < right; i++) {
    const twinkle = (Math.floor(clock * 2) + i) % 4 === 0 ? 0.3 : 1;
    shape3D("ball", left + 0.5 + i, 6.6 - (i % 2) * 0.2, -roomDepth + 0.1, 0.18, 0.25, 0.18, bulbColors[i % 4], twinkle);
  }

  for (const counter of sectionsOn(f)) {
    // A big cookie sign on the wall shows which cookie this section makes.
    save3D();
    move3D(counter.x, 5.3, -roomDepth + 0.1);
    if (!counter.cafe && !counter.gift) turnX(Math.PI / 2); // stand the cookie up so it faces you
    drawCookie(counter.cookie, 0, 0, 0, 0.9);
    restore3D();
    // A striped pole between sections.
    if (counter.slot > 0) {
      const x = counter.x - sectionWidth / 2;
      for (let y = 0; y < 7; y += 0.5) {
        shape3D("box", x, y + 0.25, -roomDepth + 0.3, 0.4, 0.5, 0.4, (y * 2) % 2 === 0 ? stripeColor : "#ffffff");
      }
      shape3D("box", x, 0.02, 0, 0.15, 0.03, roomDepth * 2, bakeryColor); // a line on the floor
    }
  }
  // An empty cookie floor shows a sign of where new shops will go.
  if (sectionsOn(f).length === 0) {
    save3D();
    move3D(0, 4, -roomDepth + 0.1);
    turnX(Math.PI / 2);
    shape3D("disc", 0, 0, 0, 1.2, 1, 1.2, "#ffffff", 0.3);
    restore3D();
    shape3D("box", 0, 4, -roomDepth + 0.15, 0.25, 1.2, 0.05, "#2aa847", 0.5); // a green plus sign
    shape3D("box", 0, 4, -roomDepth + 0.15, 1.2, 0.25, 0.05, "#2aa847", 0.5);
  }
  drawElevator(); // in floors.js
}

function drawOven(oven) {
  save3D();
  move3D(oven.x, 0, oven.z);
  const ready = oven.readyCookie !== null;
  if (counters[oven.section].cafe) {
    drawCocoaMachine(oven);
  } else if (counters[oven.section].gift) {
    drawWorkbench(oven);
  } else {
    shape3D("box", 0, 1.3, 0, 2.6, 2.6, 2.6, "#555b66");          // the oven
    shape3D("box", 0, 2.7, 0, 2.8, 0.2, 2.8, "#3a3f47");          // the top
    shape3D("box", 0, 1.1, 1.31, 1.8, 1.2, 0.05, ready ? "#ffcc66" : "#ff6a00", 0.8); // glowing window
    shape3D("box", 0, 2.1, 1.35, 1.6, 0.12, 0.12, "#c0c0c0");     // handle
    shape3D("box", 0.8, 3.6, -1, 0.5, 1.8, 0.5, "#3a3f47");       // chimney pipe
    drawOvenDetails(oven); // in details.js
  }
  if (christmas && !counters[oven.section].gift) drawOvenHat(); // in christmas.js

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

// A cocoa machine for the café: a shiny red machine with a tap that fills a mug.
function drawCocoaMachine(oven) {
  shape3D("box", 0, 1.3, -0.2, 2.2, 2.6, 2.0, "#b0141c");        // red body
  shape3D("box", 0, 2.7, -0.2, 2.4, 0.2, 2.2, "#d4af37");        // gold top
  shape3D("ball", 0.5, 3.2, -0.7, 0.5, 0.55, 0.5, "#dff3ff", 0.2, 0.5); // glass tank...
  shape3D("ball", 0.5, 3.05, -0.7, 0.4, 0.3, 0.4, "#6b3e1f");    // ...full of cocoa
  shape3D("box", 0, 1.2, 0.85, 1.6, 0.9, 0.1, "#2d3436");        // dark nook for the mug
  shape3D("box", 0, 1.75, 0.95, 0.25, 0.2, 0.25, "#c0c0c0");     // the tap
  if (oven.readyCookie === null) {
    // Cocoa pours into a mug while it's making one.
    shape3D("box", 0, 1.4, 0.95, 0.08, 0.5, 0.08, "#6b3e1f", 0.2);
    drawMug(0, 0.95, 0.95, 0.35);
  }
  shape3D("ball", -0.6, 2.25, 0.82, 0.12, 0.12, 0.05, "#3bff6a", 1); // buttons
  shape3D("ball", 0.6, 2.25, 0.82, 0.12, 0.12, 0.05, "#ffd23b", 1);
}


// A workbench for the Gift Shop: a wooden table with tools, and a hammer that taps away.
function drawWorkbench(oven) {
  shape3D("box", 0, 1.3, 0, 2.6, 0.2, 1.8, "#a0642d");            // table top
  for (const [x, z] of [[-1.1, -0.75], [1.1, -0.75], [-1.1, 0.75], [1.1, 0.75]]) {
    shape3D("box", x, 0.6, z, 0.2, 1.2, 0.2, "#6b3e1f");          // legs
  }
  shape3D("box", 0, 2.2, -0.85, 2.6, 1.8, 0.12, "#c8a06a");       // a board at the back for tools
  shape3D("box", -0.7, 2.3, -0.77, 0.12, 0.8, 0.05, "#808890");   // a saw blade...
  shape3D("box", -0.7, 2.8, -0.77, 0.3, 0.25, 0.06, "#e01b24");   // ...with a red handle
  shape3D("box", 0.2, 2.4, -0.77, 0.6, 0.08, 0.05, "#3a3f47");    // a wrench
  shape3D("disc", 0.9, 2.5, -0.78, 0.35, 0.1, 0.35, christmas ? "#1e7a34" : "#54c7ec");   // a little wreath (or a blue plate)
  shape3D("box", 0.9, 1.5, 0.4, 0.6, 0.2, 0.4, "#e8c890");        // a pile of wood
  if (oven.readyCookie === null) {
    // The gift being made, small for now, and a hammer going tap tap tap.
    drawCookie(counters[oven.section].cookie, -0.3, 1.75, 0.2, 0.35);
    save3D();
    move3D(0.4, 1.5, 0.3);
    turnZ(0.6 + Math.sin(clock * 12) * 0.5);
    shape3D("box", 0, 0.35, 0, 0.08, 0.7, 0.08, "#8b5a2b");       // hammer handle
    shape3D("box", 0, 0.7, 0, 0.3, 0.15, 0.15, "#3a3f47");        // hammer head
    restore3D();
  }
}
function drawCounter(counter) {
  const { x, z } = counter;
  shape3D("box", x, 1, z, 2.8, 2, 2.4, bakeryColor);        // the counter
  shape3D("box", x, 2.05, z, 3, 0.15, 2.6, "#ffffff");      // white top
  drawCounterDetails(counter); // cash register and cookie jar, in details.js
  if (christmas) drawCounterGarland(counter); // in christmas.js
}

function drawTree() {
  const { x, z } = tree;
  shape3D("box", x, 0.4, z, 0.4, 0.8, 0.4, "#6b3e1f");
  shape3D("cone", x, 0.6, z, 1.6, 1.8, 1.6, "#1e7a34");
  shape3D("cone", x, 1.6, z, 1.25, 1.6, 1.25, "#24913d");
  shape3D("cone", x, 2.5, z, 0.9, 1.4, 0.9, "#2aa847");
  // A star on top: five pointy cones in a circle.
  save3D();
  move3D(x, 4.05, z);
  turnY(clock * 1.5); // the star spins slowly
  for (let i = 0; i < 5; i++) {
    save3D();
    turnZ(i / 5 * Math.PI * 2);
    shape3D("cone", 0, 0, 0, 0.12, 0.4, 0.12, "#ffd700", 1);
    restore3D();
  }
  shape3D("ball", 0, 0, 0, 0.16, 0.16, 0.16, "#fff6b0", 1);
  restore3D();

  // Gold tinsel winding around the tree, from the bottom to the top.
  for (let i = 0; i < 40; i++) {
    const up = i / 40;
    const angle = up * Math.PI * 6;
    const radius = 1.5 * (1 - up) + 0.15;
    shape3D("ball", x + Math.cos(angle) * radius, 0.75 + up * 3, z + Math.sin(angle) * radius, 0.07, 0.07, 0.07, "#ffd700", 0.6);
  }
  // Lots of ornaments, in rings around the tree. They twinkle one after another.
  const ornamentColors = ["#ff3b3b", "#3bb4ff", "#ffd23b", "#b84bff", "#ffffff"];
  for (let ring = 0; ring < 3; ring++) {
    const y = 1.0 + ring * 0.95, radius = 1.3 - ring * 0.35;
    for (let i = 0; i < 7 - ring * 2; i++) {
      const angle = i / (7 - ring * 2) * Math.PI * 2 + ring;
      const twinkle = (Math.floor(clock * 3) + i + ring) % 5 === 0 ? 1 : 0.25;
      shape3D("ball", x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius, 0.14, 0.14, 0.14, ornamentColors[(i + ring) % 5], twinkle);
    }
  }
  // Presents under the tree.
  drawPresent(x - 1.3, z + 0.9, 0.6, 0.6, "#3bb4ff", "#ffffff");
  drawPresent(x + 1.3, z + 0.9, 0.7, 0.5, "#ff3b3b", "#ffd700");
  drawPresent(x - 0.3, z + 1.5, 0.5, 0.4, "#2aa847", "#e01b24");
  drawPresent(x + 0.7, z + 1.6, 0.4, 0.7, "#b84bff", "#ffffff");
}

// Draws any baker: you or a helper. hatColor lets helpers look different.
function drawElf(elf, coatColor, hatColor) {
  if (!christmas) { drawBaker(elf, coatColor, hatColor); return; } // no elves today! (in everyday.js)
  save3D();
  move3D(elf.x, 0, elf.z);
  turnY(elf.facing);
  // Little legs swing back and forth while walking.
  const swing = Math.sin(elf.walkTime * 12) * 0.25;
  // Striped stockings and pointy elf shoes that curl up at the toe.
  for (const [side, legSwing] of [[-0.2, swing], [0.2, -swing]]) {
    shape3D("box", side, 0.45, legSwing, 0.22, 0.5, 0.22, "#e01b24");
    shape3D("box", side, 0.45, legSwing, 0.23, 0.12, 0.23, "#ffffff"); // stripe
    shape3D("box", side, 0.1, legSwing + 0.08, 0.26, 0.2, 0.4, "#1b5e20"); // shoe
    save3D();
    move3D(side, 0.1, legSwing + 0.28);
    turnX(1.2); // point the toe forward and up
    shape3D("cone", 0, 0, 0, 0.1, 0.3, 0.1, "#1b5e20");
    restore3D();
    shape3D("ball", side, 0.33, legSwing + 0.5, 0.05, 0.05, 0.05, "#ffd700", 0.5); // jingle bell on the toe
  }
  shape3D("box", 0, 1.1, 0, 0.8, 0.9, 0.5, coatColor);           // coat
  shape3D("ball", 0, 1.52, 0, 0.5, 0.12, 0.34, "#ffffff");       // fluffy white collar
  shape3D("box", 0, 0.68, 0, 0.84, 0.1, 0.54, "#ffffff");        // fluffy coat bottom
  shape3D("box", 0, 0.85, 0, 0.82, 0.12, 0.52, "#3b2314");       // belt
  shape3D("box", 0, 0.85, 0.27, 0.18, 0.14, 0.02, "#ffd700");    // buckle
  for (const y of [1.1, 1.3]) shape3D("ball", 0, y, 0.26, 0.05, 0.05, 0.02, "#ffd700"); // buttons
  shape3D("ball", 0, 1.85, 0, 0.38, 0.38, 0.38, "#f5c9a0");      // head
  // Pointy elf ears.
  for (const side of [-1, 1]) {
    save3D();
    move3D(side * 0.34, 1.9, 0);
    turnZ(-side * 1.2);
    shape3D("cone", 0, 0, 0, 0.09, 0.35, 0.06, "#f5c9a0");
    restore3D();
  }
  shape3D("ball", -0.13, 1.92, 0.34, 0.05, 0.06, 0.05, "#111111"); // eyes
  shape3D("ball", 0.13, 1.92, 0.34, 0.05, 0.06, 0.05, "#111111");
  shape3D("ball", 0, 1.82, 0.38, 0.06, 0.06, 0.06, "#f0a888");   // nose
  shape3D("ball", -0.22, 1.76, 0.29, 0.07, 0.05, 0.03, "#ff9a9a"); // rosy cheeks
  shape3D("ball", 0.22, 1.76, 0.29, 0.07, 0.05, 0.03, "#ff9a9a");
  shape3D("box", 0, 1.68, 0.36, 0.14, 0.03, 0.02, "#a0522d");    // smile
  shape3D("box", 0, 2.12, 0, 0.82, 0.12, 0.82, "#ffffff");       // white hat brim
  // The hat flops a little to the side.
  save3D();
  move3D(0, 2.15, 0);
  turnZ(0.25 + Math.sin(elf.walkTime * 6) * 0.06);
  shape3D("cone", 0, 0, 0, 0.4, 0.9, 0.4, hatColor);             // hat
  shape3D("ball", 0, 0.92, 0, 0.12, 0.12, 0.12, "#ffffff");      // pom-pom
  restore3D();
  if (elf.carrying.length > 0) {
    // Arms stick out holding a stack of cookies.
    shape3D("box", -0.35, 1.25, 0.4, 0.15, 0.15, 0.6, coatColor);
    shape3D("box", 0.35, 1.25, 0.4, 0.15, 0.15, 0.6, coatColor);
    elf.carrying.forEach((kind, i) => drawCookie(kind, 0, 1.4 + i * 0.25, 0.75, 0.5));
  } else {
    // Arms swing at the sides while walking, with white mittens.
    for (const [side, armSwing] of [[-0.48, -swing], [0.48, swing]]) {
      shape3D("box", side, 1.15, armSwing * 0.8, 0.15, 0.6, 0.15, coatColor);
      shape3D("ball", side, 0.82, armSwing * 0.8, 0.1, 0.1, 0.1, "#ffffff");
    }
  }
  restore3D();
}

function draw() {
  // The camera floats above and in front of the bakery.
  startFrame([cameraX, 17, 23], [cameraX, 0, 0.5], skyColor);
  drawRoom();
  if (christmas && player.floor === 0) drawTree();
  for (const oven of ovens) if (oven.floor === player.floor) drawOven(oven);
  sectionsOn(player.floor).forEach(drawCounter);
  if (christmas) drawChristmas(); // in christmas.js
  else drawEveryday();            // in everyday.js
  drawDetails();   // in details.js
  drawBuildings(); // in buildings.js
  drawCustomers(); // in customers.js
  drawHelpers();   // in helpers.js
  drawElf(player, elfColor, elfHat);
  // Your friend, when baking together online, has different colors.
  if (online.otherElf && online.otherElf.floor === player.floor) drawElf(online.otherElf, christmas ? "#c0392b" : "#b5179e", christmas ? "#2e9e44" : "#ffd23b");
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
