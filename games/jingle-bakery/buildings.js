// ===== BUILDINGS: a Café and a Gift Shop next door, decorations, and your bakery's name =====
// Each building is its own set of floors (see floors.js). You walk between them with
// the 🚪 side door on the left wall of every ground floor.
const buildingKinds = {
  bakery: { emoji: "🏠", name: "Bakery" },
  cafe: { emoji: "☕", name: "Café", price: 2500, about: "Its own building: Hot Cocoa, big Apple Cider, and tables where customers tip." },
  gift: { emoji: "🎁", name: "Gift Shop", price: 6000, about: christmas ? "Workbenches make Giant Candy Canes, Stockings and Nutcrackers." : "Workbenches make Giant Lollipops, Teddy Bears and Toy Robots." },
};

// Decorations for the front of the bakery. Each one brings customers faster.
// (arch, stocking and nutcrackers are the names your save remembers, so they stay the same all year.)
const decorKinds = christmas ? {
  arch: { emoji: "🍭", name: "Candy Cane Arch", price: 500 },
  stocking: { emoji: "🧦", name: "Giant Stocking", price: 1500 },
  nutcrackers: { emoji: "💂", name: "Nutcracker Guards", price: 4000 },
} : {
  arch: { emoji: "🎈", name: "Balloon Arch", price: 500 },
  stocking: { emoji: "🍩", name: "Giant Donut", price: 1500 },
  nutcrackers: { emoji: "🤖", name: "Robot Guards", price: 4000 },
};
const decorBoost = 0.15; // each decoration makes customers come 15% faster
let decorOwned = [];     // the decorations you bought, like ["arch"]

const sideDoor = { x: -5.9, z: -1.5 }; // where you stand to use the side door

function hasBuilding(building) { return floors.some((f) => f.building === building); }
function groundOf(building) { return floors.findIndex((f) => f.building === building && f.ground); }
function buildingList() { return Object.keys(buildingKinds).filter(hasBuilding); }

// Build a new building, with its shops already inside.
function buildBuilding(building) {
  if (building === "cafe") {
    const f = addFloor("cafe", "cafe");
    addOven(addSection(f, cocoaKind));
    addOven(addSection(f, ciderKind));
  }
  if (building === "gift") {
    const f = addFloor("gift", "gift");
    for (const gift of giftKinds) addOven(addSection(f, gift));
  }
}

// How many seconds between new customers at each counter.
function customerWait() {
  return customerSeconds / (1 + decorBoost * decorOwned.length);
}

// ----- Your bakery's name (only kept on this computer, never sent online) -----
const nameSaveName = "jingle-bakery-name";
let bakeryName = localStorage.getItem(nameSaveName) || "Jingle Bakery";

function shownName() {
  return online.mode === "guest" ? "Friend's Bakery" : bakeryName;
}

function renameBakery() {
  if (online.mode === "guest") { alert("This is your friend's bakery. Rename yours when you get back!"); return; }
  const typed = prompt("Name your bakery (a made-up name is best!):", bakeryName);
  if (typed === null) return; // pressed Cancel
  bakeryName = typed.trim().slice(0, 24) || "Jingle Bakery";
  localStorage.setItem(nameSaveName, bakeryName);
  refreshShop();
}
document.getElementById("nameButton").addEventListener("click", (event) => {
  renameBakery();
  event.target.blur();
});

// ----- The side door -----
const doorPanel = document.getElementById("doorPanel");
let doorWasShown = false;

function onSideDoor() {
  return floors[player.floor].ground && buildingList().length > 1 && distance(player, sideDoor) < 1.3;
}

function updateDoor() {
  const show = onSideDoor();
  if (show !== doorWasShown) {
    doorWasShown = show;
    doorPanel.hidden = !show;
    if (show) fillDoorPanel();
  }
}

function fillDoorPanel() {
  const list = document.getElementById("doorButtons");
  list.innerHTML = "";
  for (const building of buildingList()) {
    const button = document.createElement("button");
    button.textContent = buildingKinds[building].emoji + " " + buildingKinds[building].name;
    if (floors[player.floor].building === building) button.className = "picked";
    button.addEventListener("click", () => { goToFloor(groundOf(building)); button.blur(); });
    list.appendChild(button);
  }
}

// ----- The 🏗️ Build panel: floors, buildings and decorations -----
const buildPanel = document.getElementById("buildPanel");

function addHeading(list, words) {
  const heading = document.createElement("h3");
  heading.textContent = words;
  list.appendChild(heading);
}

function addChoice(list, title, price, about, command) {
  const button = document.createElement("button");
  button.className = "floorChoice";
  button.innerHTML = `<b>${title}</b> 🪙${price}<br><span>${about}</span>`;
  button.dataset.price = price;
  button.disabled = coins < price;
  button.addEventListener("click", () => {
    pressCommand(command); // in shop.js
    buildPanel.hidden = true;
  });
  list.appendChild(button);
}

// Everything you could build right now, with its price.
function buildOptions() {
  const options = [];
  if (bakeryFloors().length < maxFloors) {
    for (const kind of ["copy", "cookies", "cafe"]) {
      const info = floorKinds[kind];
      options.push({ group: "🏢 New bakery floor", title: info.emoji + " " + info.name, price: floorPrice(kind), about: info.about, command: { k: "floor", f: kind } });
    }
  }
  for (const building of ["cafe", "gift"]) {
    if (hasBuilding(building)) continue;
    const info = buildingKinds[building];
    options.push({ group: "🏘️ New building", title: info.emoji + " " + info.name, price: info.price, about: info.about, command: { k: "building", b: building } });
  }
  for (const decor in decorKinds) {
    if (decorOwned.includes(decor)) continue;
    const info = decorKinds[decor];
    options.push({ group: (christmas ? "🎄" : "🎈") + " Decoration", title: info.emoji + " " + info.name, price: info.price, about: "Customers come 15% faster!", command: { k: "decor", d: decor } });
  }
  return options;
}

function fillBuildPanel() {
  const list = document.getElementById("buildChoices");
  list.innerHTML = "";
  let group = "";
  for (const option of buildOptions()) {
    if (option.group !== group) addHeading(list, (group = option.group));
    addChoice(list, option.title, option.price, option.about, option.command);
  }
  if (list.children.length === 0) list.textContent = "You built everything! 🎉";
}

document.getElementById("buildButton").addEventListener("click", (event) => {
  buildPanel.hidden = !buildPanel.hidden;
  if (!buildPanel.hidden) fillBuildPanel();
  event.target.blur();
});
document.getElementById("closeBuild").addEventListener("click", () => { buildPanel.hidden = true; });

// ----- Drawing -----
function drawBuildings() {
  const f = player.floor;
  const nameSign = document.getElementById("nameSign");
  if (!floors[f].ground) { nameSign.hidden = true; return; }
  drawFrontWall();
  if (buildingList().length > 1) drawSideDoor();
  if (f === 0) drawDecorations();
  drawNameSign(nameSign);
}

// A low brick wall across the front, with a doorway for each counter's line.
function drawFrontWall() {
  const z = roomDepth + 0.15, gap = 1.6;
  const doors = sectionsOn(player.floor).map((c) => c.x).sort((a, b) => a - b);
  let from = roomLeft();
  for (const doorX of [...doors, roomRight() + gap]) {
    const to = Math.min(doorX - gap, roomRight());
    if (to > from) {
      shape3D("box", (from + to) / 2, 0.5, z, to - from, 1, 0.3, "#b0413e");    // bricks
      shape3D("box", (from + to) / 2, 1.05, z, to - from, 0.12, 0.4, "#ffffff"); // white top (it looks like snow at Christmas)
    }
    from = doorX + gap;
  }
  for (const doorX of doors) {
    for (const side of [-1, 1]) {
      // Striped door posts with a gold light on top.
      for (let y = 0; y < 2; y += 0.4) {
        shape3D("box", doorX + side * gap, y + 0.2, z, 0.3, 0.4, 0.3, (y * 2.5) % 2 < 1 ? stripeColor : "#ffffff");
      }
      shape3D("ball", doorX + side * gap, 2.15, z, 0.18, 0.18, 0.18, "#ffd23b", 1);
    }
  }
}

// A door in the left wall, to walk to your other buildings.
function drawSideDoor() {
  const x = roomLeft() + 0.03, z = sideDoor.z;
  shape3D("box", x, 1.6, z, 0.25, 3.2, 2, christmas ? "#1e7a34" : bakeryColor); // the door
  shape3D("box", x + 0.03, 3.25, z, 0.12, 0.15, 2.2, "#d4af37");   // gold frame on top
  shape3D("ball", x + 0.1, 1.5, z + 0.7, 0.1, 0.1, 0.1, "#ffd700"); // door knob
  shape3D("disc", x + 0.08, 2.4, z, 0.5, 0.1, 0.5, christmas ? "#1b5e20" : "#dff3ff"); // a little wreath (or a window)
  shape3D("ball", sideDoor.x, 0.06, sideDoor.z, 0.8, 0.04, 0.9, "#ffd23b", 0.5); // glowing spot to stand on
}

function drawDecorations() {
  if (!christmas) { // these are in everyday.js
    if (decorOwned.includes("arch")) drawBalloonArch();
    if (decorOwned.includes("stocking")) drawGiantDonut(roomLeft() + 0.4, 4.9, sideDoor.z); // over the side door
    if (decorOwned.includes("nutcrackers")) for (const side of [-1, 1]) drawRobot(side * 2.8, 0, roomDepth + 1, 1.5);
    return;
  }
  if (decorOwned.includes("arch")) {
    // A big candy cane arch over the front door.
    const z = roomDepth + 0.8, r = 2;
    for (let i = 0; i <= 16; i++) {
      const a = i / 16 * Math.PI;
      shape3D("ball", Math.cos(a) * r, 2.6 + Math.sin(a) * r, z, 0.25, 0.25, 0.25, i % 2 ? "#ffffff" : "#e01b24");
    }
    for (const side of [-1, 1]) {
      for (let y = 0; y < 2.6; y += 0.4) {
        shape3D("box", side * r, y + 0.2, z, 0.35, 0.4, 0.35, (y * 2.5) % 2 < 1 ? "#e01b24" : "#ffffff");
      }
    }
  }
  if (decorOwned.includes("stocking")) drawGift("stocking", roomLeft() + 0.5, 4.5, sideDoor.z, 1.5); // hanging over the side door
  if (decorOwned.includes("nutcrackers")) {
    for (const side of [-1, 1]) drawNutcracker(side * 2.6, 0, roomDepth + 1, 1.6);
  }
}

// A sign outside with the bakery's name. The words are a web page label laid on top.
const signSpot = { x: -4.3, y: 1.9, z: roomDepth + 1.8 };
function drawNameSign(nameSign) {
  const { x, y, z } = signSpot;
  shape3D("box", x - 1.2, y / 2, z, 0.15, y, 0.15, "#6b3e1f"); // posts
  shape3D("box", x + 1.2, y / 2, z, 0.15, y, 0.15, "#6b3e1f");
  shape3D("box", x, y + 0.3, z, 3.2, 1.1, 0.12, bakeryColor);  // the board
  shape3D("box", x, y + 0.3, z + 0.07, 3, 0.9, 0.02, "#fff6e0"); // cream middle
  shape3D("box", x, y + 0.9, z, 3.3, 0.15, 0.3, "#ffffff");     // white top
  const building = floors[player.floor].building;
  nameSign.textContent = shownName() + (building === "bakery" ? "" : " " + buildingKinds[building].name);
  const spot = screenSpot(x, y + 0.3, z + 0.1);
  nameSign.style.left = spot.x + "px";
  nameSign.style.top = spot.y + "px";
  nameSign.hidden = false;
}

// ----- New drinks for the Café building -----
function inCafeBuilding() {
  return floors[player.floor].building === "cafe";
}

// The next drink the Café doesn't sell yet (a number in cookieKinds), or null.
function nextDrink() {
  if (!hasBuilding("cafe")) return null;
  const selling = sectionsOn(groundOf("cafe")).map((counter) => counter.cookie);
  const next = drinkOrder.find((kind) => !selling.includes(kind));
  return next === undefined ? null : next;
}
