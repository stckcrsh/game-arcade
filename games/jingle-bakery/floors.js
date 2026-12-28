// ===== FLOORS: the bakery can grow upward! =====
// Each floor has a kind, which you pick when you buy it:
//   "cookies" = room for new cookie shops (the ground floor is one of these)
//   "copy"    = a shop for every cookie you knew when you built it
//   "cafe"    = a café: cocoa machines, a counter, and tables where customers sit and tip
// Each floor also says which building it's in ("bakery", "cafe" or "gift", see buildings.js).
// The first floor of a building is its "ground" floor, with a front door.
const firstFloorPrice = 400; // the 2nd floor costs this; each floor after costs more
const floorPriceGrowth = 3;
const maxFloors = 6; // how tall the bakery can get
const groundFloorShops = 5; // the ground floor is big
const shopsPerFloor = 3;    // how many cookie shops fit on a cookie floor upstairs
const cafeTip = 15;         // coins a customer leaves after sitting in the café
const sitSeconds = 4;       // how long café customers sit and drink

const floorKinds = {
  copy: { emoji: "🏬", name: "Copy floor", about: "A shop for every cookie you know, each with an oven.", priceTimes: 1.5 },
  cookies: { emoji: "🆕", name: "Cookie floor", about: "Room for 3 new cookie shops.", priceTimes: 1 },
  cafe: { emoji: "☕", name: "Café floor", about: "Sell hot cocoa. Customers sit at tables and leave tips!", priceTimes: 1 },
  gift: { emoji: "🎁", name: "Gift Shop", about: "", priceTimes: 1 }, // only in the Gift Shop building
};

const floors = []; // every floor of every building
const elevator = { x: -5.6, z: 4.4 }; // the same spot on every floor

function addFloor(kind, building = "bakery") {
  const ground = !floors.some((f) => f.building === building);
  const floor = { kind, building, ground, seats: [] };
  if (kind === "cafe") {
    // 6 tables with 2 seats each. placeTables puts them after the drink counters.
    for (let i = 0; i < 12; i++) floor.seats.push({ x: 0, z: 0, tableX: 0, taken: false });
  }
  floors.push(floor);
  return floors.length - 1;
}

// Put a café's tables just past its last drink counter. When a new drink
// counter is added, the tables slide over to make room.
function placeTables(f) {
  const tablesX = Math.max(1, sectionsOn(f).length) * sectionWidth;
  floors[f].seats.forEach((seat, i) => {
    const table = Math.floor(i / 2); // 2 seats at each table
    const side = i % 2 === 0 ? -1 : 1;
    seat.tableX = tablesX + [-4, 0, 4][table % 3];
    seat.z = table < 3 ? -2.5 : 2.5;
    seat.x = seat.tableX + side * 1.2;
  });
}

// Build a bakery floor and fill it in, the way its kind says.
function buildFloor(kind) {
  const f = addFloor(kind);
  if (kind === "copy") {
    for (let i = 0; i < cookiesKnown; i++) addOven(addSection(f, cookieOrder[i]));
  }
  if (kind === "cafe") addOven(addSection(f, cocoaKind)); // one cocoa machine to start
}

// The bakery's floors, from the ground up.
function bakeryFloors() {
  return floors.map((f, i) => i).filter((i) => floors[i].building === "bakery");
}

function floorPrice(kind) {
  return Math.round(firstFloorPrice * floorPriceGrowth ** (bakeryFloors().length - 1) * floorKinds[kind].priceTimes);
}

function sectionsOn(floor) {
  return counters.filter((counter) => counter.floor === floor);
}

// How many sections wide a floor is (a café has one more, for the tables).
function floorWidth(floor) {
  if (floors[floor] && floors[floor].kind === "cafe") return Math.max(2, sectionsOn(floor).length + 1);
  return Math.max(1, sectionsOn(floor).length);
}

function floorCapacity(floor) {
  return floor === 0 ? groundFloorShops : shopsPerFloor;
}

// The first cookie floor with room for one more shop, or null if they're all full.
function floorWithRoom() {
  for (const f of bakeryFloors()) {
    if (floors[f].kind === "cookies" && sectionsOn(f).length < floorCapacity(f)) return f;
  }
  return null;
}

function floorName(f) {
  const floor = floors[f];
  if (floor.building !== "bakery") return buildingKinds[floor.building].emoji + " " + buildingKinds[floor.building].name;
  const number = bakeryFloors().indexOf(f) + 1;
  return "Floor " + number + " " + (f === 0 ? "🏠" : floorKinds[floor.kind].emoji);
}

// ----- The elevator (only the bakery has one) -----
function onElevator() {
  return floors[player.floor].building === "bakery" && bakeryFloors().length > 1 && distance(player, elevator) < 1.3;
}

// Go to a floor. In the same building you ride the elevator;
// to another building you walk out the side door and come in through theirs.
function goToFloor(f) {
  if (f === player.floor || !floors[f]) return;
  const sameBuilding = floors[f].building === floors[player.floor].building;
  const arrive = sameBuilding ? elevator : sideDoor; // sideDoor is in buildings.js
  player.floor = f;
  player.x = arrive.x;
  player.z = arrive.z; // (you keep any cookies you're carrying)
  cameraX = 0; // the camera jumps to the new place
  playBuySound();
  refreshShop();
  if (elevatorWasShown) fillElevatorPanel();
  if (doorWasShown) fillDoorPanel();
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
  for (const f of bakeryFloors().reverse()) {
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
  const f = bakeryFloors()[Number(event.key) - 1];
  if (onElevator() && f !== undefined) goToFloor(f);
});

// ----- The café: customers sit down with their cocoa, then leave a tip -----
function freeSeat(floor) {
  const seat = floors[floor].seats.find((s) => !s.taken);
  if (seat) seat.taken = true;
  return seat || null;
}

// ----- Drawing -----
function drawElevator() {
  if (floors[player.floor].building !== "bakery" || bakeryFloors().length < 2) return;
  const { x, z } = elevator;
  shape3D("box", x, 0.05, z, 2.2, 0.1, 2.2, "#9aa3ad");          // metal floor
  shape3D("box", x, 0.11, z, 1.9, 0.02, 1.9, "#ffd23b", 0.5);    // glowing yellow square
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    shape3D("box", x + cx, 2, z + cz, 0.15, 4, 0.15, "#d4af37");  // gold posts
  }
  shape3D("box", x, 4.05, z, 2.3, 0.2, 2.3, "#d4af37");          // roof
  shape3D("ball", x - 0.3, 4.4, z + 1.1, 0.15, 0.15, 0.1, "#3bff6a", 1); // up light
  shape3D("ball", x + 0.3, 4.4, z + 1.1, 0.15, 0.15, 0.1, "#ff3b3b", 1); // down light
  if (!christmas) return;
  // A little bow on top, because it's Christmas.
  shape3D("ball", x - 0.2, 4.25, z, 0.22, 0.14, 0.1, "#e01b24");
  shape3D("ball", x + 0.2, 4.25, z, 0.22, 0.14, 0.1, "#e01b24");
}

// Upstairs floors have a balcony in front.
function drawBalcony(left, right) {
  const front = roomDepth + 2.5;
  shape3D("box", (left + right) / 2, -0.25, roomDepth + 1.25, right - left, 0.5, 2.5, "#8b5a2b");
  shape3D("box", (left + right) / 2, 1.1, front, right - left, 0.12, 0.12, "#ffffff"); // top rail
  for (let x = left + 0.5; x < right; x += 1) {
    shape3D("box", x, 0.55, front, 0.08, 1.1, 0.08, x % 2 < 1 ? stripeColor : "#ffffff"); // striped posts
  }
  // Pots of flowers along the rail.
  for (let x = left + 2; x < right; x += 7) {
    shape3D("box", x, 0.3, front - 0.6, 0.5, 0.6, 0.5, "#6b3e1f");
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      shape3D("ball", x + Math.cos(a) * 0.25, 0.75, front - 0.6 + Math.sin(a) * 0.25, 0.2, 0.08, 0.2, christmas ? "#e01b24" : "#ff6b81");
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
  // A striped pole between the drink counters and the tables.
  const poleX = sectionsOn(f).length * sectionWidth - sectionWidth / 2;
  for (let y = 0; y < 7; y += 0.5) {
    shape3D("box", poleX, y + 0.25, -roomDepth + 0.3, 0.4, 0.5, 0.4, (y * 2) % 2 === 0 ? stripeColor : "#ffffff");
  }
  const tables = new Set(floors[f].seats.map((s) => s.tableX + "," + s.z));
  for (const spot of tables) {
    const [tx, tz] = spot.split(",").map(Number);
    shape3D("box", tx, 0.6, tz, 0.15, 1.2, 0.15, "#3a3f47");        // table leg
    shape3D("disc", tx, 1.2, tz, 0.9, 1, 0.9, "#ffffff");          // round white top
    shape3D("disc", tx, 1.21, tz, 0.7, 1, 0.7, stripeColor);       // tablecloth middle
    shape3D("ball", tx, 1.35, tz, 0.1, 0.15, 0.1, "#fff1b8", 1);   // a little candle
  }
  for (const seat of floors[f].seats) {
    shape3D("box", seat.x, 0.45, seat.z, 0.6, 0.12, 0.6, "#8b5a2b"); // stool seat
    shape3D("box", seat.x, 0.2, seat.z, 0.12, 0.4, 0.12, "#3a3f47");
  }
}
