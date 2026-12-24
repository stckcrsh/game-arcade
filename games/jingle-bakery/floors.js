// ===== FLOORS: the bakery can grow upward! =====
// Each floor has a kind, which you pick when you buy it:
//   "cookies" = room for new cookie shops (the ground floor is one of these)
//   "copy"    = a shop for every cookie you knew when you built it
//   "cafe"    = a café: cocoa machines, a counter, and tables where customers sit and tip
const firstFloorPrice = 400; // the 2nd floor costs this; each floor after costs more
const floorPriceGrowth = 3;
const maxFloors = 6;
const groundFloorShops = 5; // the ground floor is big
const shopsPerFloor = 3;    // how many cookie shops fit on a cookie floor upstairs
const cafeTip = 15;         // coins a customer leaves after sitting in the café
const sitSeconds = 4;       // how long café customers sit and drink

const floorKinds = {
  copy: { emoji: "🏬", name: "Copy floor", about: "A shop for every cookie you know, each with an oven.", priceTimes: 1.5 },
  cookies: { emoji: "🆕", name: "Cookie floor", about: "Room for 3 new cookie shops.", priceTimes: 1 },
  cafe: { emoji: "☕", name: "Café floor", about: "Sell hot cocoa. Customers sit at tables and leave tips!", priceTimes: 1 },
};

const floors = []; // every floor, from the ground up
const elevator = { x: -5.6, z: 4.4 }; // the same spot on every floor

function addFloor(kind) {
  const floor = { kind, seats: [] };
  if (kind === "cafe") {
    // Tables in the right half of the café, two seats at each.
    for (const tz of [-2.5, 2.5]) {
      for (const tx of [10, 14, 18]) {
        floor.seats.push({ x: tx - 1.2, z: tz, tableX: tx, taken: false });
        floor.seats.push({ x: tx + 1.2, z: tz, tableX: tx, taken: false });
      }
    }
  }
  floors.push(floor);
  return floors.length - 1;
}

// Build a floor and fill it in, the way its kind says.
function buildFloor(kind) {
  const f = addFloor(kind);
  if (kind === "copy") {
    for (let cookie = 0; cookie < cookiesKnown; cookie++) addOven(addSection(f, cookie));
  }
  if (kind === "cafe") addOven(addSection(f, cocoaKind)); // one cocoa machine to start
}

function floorPrice(kind) {
  return Math.round(firstFloorPrice * floorPriceGrowth ** (floors.length - 1) * floorKinds[kind].priceTimes);
}

function sectionsOn(floor) {
  return counters.filter((counter) => counter.floor === floor);
}

// How many sections wide a floor is (the café is 2: the counter and the tables).
function floorWidth(floor) {
  if (floors[floor] && floors[floor].kind === "cafe") return 2;
  return Math.max(1, sectionsOn(floor).length);
}

function floorCapacity(floor) {
  return floor === 0 ? groundFloorShops : shopsPerFloor;
}

// The first cookie floor with room for one more shop, or null if they're all full.
function floorWithRoom() {
  for (let f = 0; f < floors.length; f++) {
    if (floors[f].kind === "cookies" && sectionsOn(f).length < floorCapacity(f)) return f;
  }
  return null;
}

function floorName(f) {
  return "Floor " + (f + 1) + " " + (f === 0 ? "🏠" : floorKinds[floors[f].kind].emoji);
}

// ----- The elevator -----
function onElevator() {
  return floors.length > 1 && distance(player, elevator) < 1.3;
}

function goToFloor(f) {
  if (f === player.floor || !floors[f]) return;
  player.floor = f;
  player.x = elevator.x;
  player.z = elevator.z; // (you keep any cookies you're carrying)
  cameraX = 0; // the camera jumps to the new floor
  playBuySound();
  refreshShop();
  fillElevatorPanel();
}

const elevatorPanel = document.getElementById("elevatorPanel");
let elevatorWasShown = false;

function updateElevator() {
  const show = onElevator();
  if (show !== elevatorWasShown) {
    elevatorWasShown = show;
    elevatorPanel.hidden = !show;
    if (show) fillElevatorPanel();
  }
}

function fillElevatorPanel() {
  const list = document.getElementById("elevatorButtons");
  list.innerHTML = "";
  // Top floor at the top, like a real elevator.
  for (let f = floors.length - 1; f >= 0; f--) {
    const button = document.createElement("button");
    button.textContent = floorName(f);
    if (f === player.floor) button.className = "picked";
    button.addEventListener("click", () => { goToFloor(f); button.blur(); });
    list.appendChild(button);
  }
}

// Standing in the elevator, the number keys pick a floor too.
window.addEventListener("keydown", (event) => {
  if (event.target.tagName === "INPUT") return;
  const f = Number(event.key) - 1;
  if (onElevator() && f >= 0 && f < floors.length) goToFloor(f);
});

// ----- The café: customers sit down with their cocoa, then leave a tip -----
function freeSeat(floor) {
  const seat = floors[floor].seats.find((s) => !s.taken);
  if (seat) seat.taken = true;
  return seat || null;
}

// ----- Picking a floor kind to buy -----
const floorPanel = document.getElementById("floorPanel");

function fillFloorPanel() {
  const list = document.getElementById("floorChoices");
  list.innerHTML = "";
  if (floors.length >= maxFloors) list.textContent = "Your bakery is as tall as it can get! 🏢";
  else for (const kind of ["copy", "cookies", "cafe"]) {
    const info = floorKinds[kind];
    const price = floorPrice(kind);
    const button = document.createElement("button");
    button.className = "floorChoice";
    button.innerHTML = `<b>${info.emoji} ${info.name}</b> 🪙${price}<br><span>${info.about}</span>`;
    button.disabled = coins < price;
    button.addEventListener("click", () => {
      pressFloorChoice(kind); // in shop.js
      floorPanel.hidden = true;
    });
    list.appendChild(button);
  }
}

document.getElementById("floorButton").addEventListener("click", (event) => {
  floorPanel.hidden = !floorPanel.hidden;
  if (!floorPanel.hidden) fillFloorPanel();
  event.target.blur();
});
document.getElementById("closeFloor").addEventListener("click", () => { floorPanel.hidden = true; });

// ----- Drawing -----
function drawElevator() {
  if (floors.length < 2) return;
  const { x, z } = elevator;
  shape3D("box", x, 0.05, z, 2.2, 0.1, 2.2, "#9aa3ad");          // metal floor
  shape3D("box", x, 0.11, z, 1.9, 0.02, 1.9, "#ffd23b", 0.5);    // glowing yellow square
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    shape3D("box", x + cx, 2, z + cz, 0.15, 4, 0.15, "#d4af37");  // gold posts
  }
  shape3D("box", x, 4.05, z, 2.3, 0.2, 2.3, "#d4af37");          // roof
  shape3D("ball", x - 0.3, 4.4, z + 1.1, 0.15, 0.15, 0.1, "#3bff6a", 1); // up light
  shape3D("ball", x + 0.3, 4.4, z + 1.1, 0.15, 0.15, 0.1, "#ff3b3b", 1); // down light
  // A little bow on top, because it's Christmas.
  shape3D("ball", x - 0.2, 4.25, z, 0.22, 0.14, 0.1, "#e01b24");
  shape3D("ball", x + 0.2, 4.25, z, 0.22, 0.14, 0.1, "#e01b24");
}

// Upstairs floors have a balcony in front instead of snow.
function drawBalcony(left, right) {
  const front = roomDepth + 2.5;
  shape3D("box", (left + right) / 2, -0.25, roomDepth + 1.25, right - left, 0.5, 2.5, "#8b5a2b");
  shape3D("box", (left + right) / 2, 1.1, front, right - left, 0.12, 0.12, "#ffffff"); // top rail
  for (let x = left + 0.5; x < right; x += 1) {
    shape3D("box", x, 0.55, front, 0.08, 1.1, 0.08, x % 2 < 1 ? "#e01b24" : "#ffffff"); // candy cane posts
  }
  // Pots of red Christmas flowers along the rail.
  for (let x = left + 2; x < right; x += 7) {
    shape3D("box", x, 0.3, front - 0.6, 0.5, 0.6, 0.5, "#6b3e1f");
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      shape3D("ball", x + Math.cos(a) * 0.25, 0.75, front - 0.6 + Math.sin(a) * 0.25, 0.2, 0.08, 0.2, "#e01b24");
    }
    shape3D("ball", x, 0.8, front - 0.6, 0.08, 0.08, 0.08, "#ffd23b");
  }
}

// The café's checkered floor, tables and chairs.
function drawCafe(f) {
  const left = roomLeft(), right = roomRight();
  // Every other square is light, like a checkerboard.
  for (let i = 0; left + i * 2 < right; i++) {
    for (let j = 0; j < roomDepth; j++) {
      if ((i + j) % 2 === 0) shape3D("box", left + i * 2 + 1, 0.006, -roomDepth + j * 2 + 1, 2, 0.01, 2, "#f3e6d0");
    }
  }
  // A candy cane pole between the counter half and the tables half.
  for (let y = 0; y < 7; y += 0.5) {
    shape3D("box", sectionWidth / 2, y + 0.25, -roomDepth + 0.3, 0.4, 0.5, 0.4, (y * 2) % 2 === 0 ? "#e01b24" : "#ffffff");
  }
  const tables = new Set(floors[f].seats.map((s) => s.tableX + "," + s.z));
  for (const spot of tables) {
    const [tx, tz] = spot.split(",").map(Number);
    shape3D("box", tx, 0.6, tz, 0.15, 1.2, 0.15, "#3a3f47");        // table leg
    shape3D("disc", tx, 1.2, tz, 0.9, 1, 0.9, "#ffffff");          // round white top
    shape3D("disc", tx, 1.21, tz, 0.7, 1, 0.7, "#e01b24");         // red tablecloth middle
    shape3D("ball", tx, 1.35, tz, 0.1, 0.15, 0.1, "#fff1b8", 1);   // a little candle
  }
  for (const seat of floors[f].seats) {
    shape3D("box", seat.x, 0.45, seat.z, 0.6, 0.12, 0.6, "#8b5a2b"); // stool seat
    shape3D("box", seat.x, 0.2, seat.z, 0.12, 0.4, 0.12, "#3a3f47");
  }
}
