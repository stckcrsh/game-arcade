// ===== NINJA MAKER: make your own ninja! =====
// Each row is one thing you can change. Add your own choices to any list!
// Your ninja is saved in this browser (localStorage), so it's still there next time.

const colorChoices = [
  "#1a1a24", "#3b3b4f", "#f2f2f2", "#9b4dff", "#c81e1e", "#2b6cff",
  "#1fbf5f", "#ffcc00", "#ff7a1a", "#ff5fc1", "#00e0e0", "#5a3a22",
];

const makerRows = [
  { label: "Name",  key: "name1", choices: ["Shadow", "Silent", "Night", "Moon", "Storm", "Ghost", "Midnight", "Smoke", "Iron", "Thunder", "Mystic", "Dark"] },
  { label: "",      key: "name2", choices: ["Fang", "Blade", "Claw", "Wolf", "Fox", "Star", "Viper", "Raven", "Tiger", "Dragon", "Strike", "Ninja"] },
  { label: "Suit",       key: "suit", choices: colorChoices },
  { label: "Headband",   key: "band", choices: colorChoices },
  { label: "Belt & gloves", key: "belt", choices: colorChoices },
  { label: "Eyes",       key: "eyes", choices: colorChoices },
  { label: "Mask",  key: "mask",  choices: ["Ninja", "Half", "Oni", "Fox", "Skull"] },
  { label: "Hat",   key: "hat",   choices: ["None", "Straw hat", "Hood", "Horns", "Cat ears", "Spiky hair"] },
  { label: "Back",  key: "back",  choices: ["None", "Katana", "Scarf", "Cape", "Shadow wings"] },
  { label: "Aura",  key: "aura",  choices: ["None", "Purple smoke", "Blue flames", "Green ghost", "Red fire"] },
  { label: "Size",  key: "size",  choices: ["Small", "Medium", "Big"] },
];

const startingNinja = {
  name1: "Shadow", name2: "Fang", suit: "#1a1a24", band: "#9b4dff", belt: "#9b4dff", eyes: "#f2f2f2",
  mask: "Ninja", hat: "None", back: "Scarf", aura: "None", size: "Medium",
};

const ninjaSaveName = "shadowFightsNinja";
let playerLook = loadNinja();
let makerRow = 0; // which row is picked
const showcase = { x: 0, y: 0, z: 0, angle: 0, walkTime: 0, punchTimer: 0, hurtTimer: 0 }; // the spinning ninja

function loadNinja() {
  try {
    const saved = JSON.parse(localStorage.getItem(ninjaSaveName));
    if (saved) return Object.assign({}, startingNinja, saved); // fills in anything new
  } catch (problem) { /* nothing saved yet, or it's broken */ }
  return Object.assign({}, startingNinja);
}

function saveNinja() {
  localStorage.setItem(ninjaSaveName, JSON.stringify(playerLook));
}

function ninjaName(look) {
  return look.name1 + " " + look.name2;
}

// A random ninja: used by the 🎲 button, and for the enemy every match.
function randomNinja() {
  const look = {};
  for (const row of makerRows) look[row.key] = row.choices[Math.floor(Math.random() * row.choices.length)];
  return look;
}

// Go to the next (+1) or last (-1) choice in a row, wrapping around at the ends.
function changeChoice(rowNumber, step) {
  const row = makerRows[rowNumber];
  const now = row.choices.indexOf(playerLook[row.key]);
  playerLook[row.key] = row.choices[(now + step + row.choices.length) % row.choices.length];
  saveNinja();
}

function openMaker() {
  screen = "maker";
}

function leaveMaker() {
  saveNinja();
  screen = "title";
}

// ----- Controls: up and down pick a row, left and right change it -----
window.addEventListener("keydown", (event) => {
  if (screen === "title" && event.key.toLowerCase() === "m") openMaker();
  if (screen === "title" && (event.key === "ArrowLeft" || event.key.toLowerCase() === "a")) changeMap(-1);
  if (screen === "title" && (event.key === "ArrowRight" || event.key.toLowerCase() === "d")) changeMap(1);
  if (screen !== "maker") return;
  const key = event.key.toLowerCase();
  if (key === "arrowup" || key === "w") makerRow = (makerRow + makerRows.length - 1) % makerRows.length;
  if (key === "arrowdown" || key === "s") makerRow = (makerRow + 1) % makerRows.length;
  if (key === "arrowleft" || key === "a") changeChoice(makerRow, -1);
  if (key === "arrowright" || key === "d") changeChoice(makerRow, 1);
  if (key === "r") { playerLook = randomNinja(); saveNinja(); }
  if (key === "enter" || key === "escape") leaveMaker();
});

// Where things are on the maker screen, so taps can find them.
const makerTop = 78, rowHeight = 34;
const randomButton = { x: 470, y: 440, width: 130, height: 44 };
const doneButton = { x: 620, y: 440, width: 150, height: 44 };
const fightButton = { x: 250, y: 330, width: 300, height: 56 };
const makeButton = { x: 150, y: 400, width: 240, height: 50 };

function inside(spot, box) {
  return spot.x > box.x && spot.x < box.x + box.width && spot.y > box.y && spot.y < box.y + box.height;
}

function makerTap(spot) {
  if (inside(spot, randomButton)) { playerLook = randomNinja(); saveNinja(); return; }
  if (inside(spot, doneButton)) { leaveMaker(); return; }
  const rowNumber = Math.floor((spot.y - makerTop) / rowHeight);
  if (rowNumber < 0 || rowNumber >= makerRows.length || spot.x > 360) return;
  makerRow = rowNumber;
  if (spot.x < 150) changeChoice(rowNumber, -1); // the ◀ side
  else if (spot.x > 290) changeChoice(rowNumber, 1); // the ▶ side
}

// The map picker on the title screen: tap ◀ or ▶ to change the map (maps.js).
const mapPicker = { x: 200, y: 250, width: 400, height: 50 };

function titleTap(spot) {
  if (inside(spot, makeButton)) openMaker();
  else if (inside(spot, powersButton)) screen = "shop";
  else if (inside(spot, mapPicker)) changeMap(spot.x < 400 ? -1 : 1);
  else if (inside(spot, fightButton)) startMatch();
}

// ----- Drawing -----
// In 3D: your ninja spins slowly on the platform, with the camera close up.
function drawMaker3D() {
  cameraFocus = { x: 0, z: 0 };
  startFrame([-1.7, 2.3, 6.2], [-1.7, 1.3, 0], currentMap().sky);
  drawMap();
  showcase.angle = clock * 0.8;
  drawNinja(showcase, playerLook);
}

function drawButton(box, words, color) {
  pen.fillStyle = color;
  pen.fillRect(box.x, box.y, box.width, box.height);
  pen.strokeStyle = "white";
  pen.lineWidth = 2;
  pen.strokeRect(box.x, box.y, box.width, box.height);
  pen.fillStyle = "white";
  pen.font = "bold 20px system-ui";
  pen.textAlign = "center";
  pen.fillText(words, box.x + box.width / 2, box.y + box.height / 2 + 7);
}

function drawMakerFlat() {
  pen.fillStyle = "rgba(10, 5, 25, 0.8)";
  pen.fillRect(10, 10, 360, 480);
  pen.fillStyle = "white";
  pen.textAlign = "left";
  pen.font = "bold 26px system-ui";
  pen.fillText("MAKE YOUR NINJA", 24, 45);
  pen.font = "bold 18px system-ui";
  pen.fillStyle = "#d9b3ff";
  pen.fillText(ninjaName(playerLook), 24, 70);

  makerRows.forEach((row, i) => {
    const y = makerTop + i * rowHeight;
    if (i === makerRow) { // highlight the picked row
      pen.fillStyle = "rgba(155, 77, 255, 0.4)";
      pen.fillRect(16, y, 348, rowHeight - 3);
    }
    const value = playerLook[row.key];
    pen.fillStyle = "white";
    pen.textAlign = "left";
    pen.font = "16px system-ui";
    pen.fillText(row.label, 24, y + 21);
    pen.font = "bold 18px system-ui";
    pen.fillText("◀", 155, y + 22);
    pen.fillText("▶", 330, y + 22);
    if (value.startsWith("#")) { // a color: show a swatch
      pen.fillStyle = value;
      pen.fillRect(185, y + 5, 130, rowHeight - 13);
      pen.strokeStyle = "white";
      pen.strokeRect(185, y + 5, 130, rowHeight - 13);
    } else {
      pen.textAlign = "center";
      pen.font = "16px system-ui";
      pen.fillText(value, 250, y + 21);
    }
  });

  drawButton(randomButton, "🎲 Random", "#3b1a66");
  drawButton(doneButton, "✔ Done", "#6a2bbf");
  pen.fillStyle = "white";
  pen.font = "14px system-ui";
  pen.textAlign = "center";
  pen.fillText("Arrows pick and change. R = random. Enter = done.", 620, 425);
}

function drawTitleButtons() {
  drawButton(fightButton, "⚔ FIGHT (Enter)", "#6a2bbf");
  drawButton(makeButton, "🥷 MAKE NINJA (M)", "#3b1a66");
  drawButton(powersButton, "⚡ POWERS (P)", "#3b1a66"); // the shop, in shop.js
  pen.fillStyle = "white";
  pen.font = "bold 20px system-ui";
  pen.textAlign = "center";
  pen.fillText("You are " + ninjaName(playerLook) + "   🪙 " + powerSave.coins, 400, 225);

  // The map picker
  pen.fillStyle = "rgba(10, 5, 25, 0.75)";
  pen.fillRect(mapPicker.x, mapPicker.y, mapPicker.width, mapPicker.height);
  pen.strokeStyle = "white";
  pen.lineWidth = 2;
  pen.strokeRect(mapPicker.x, mapPicker.y, mapPicker.width, mapPicker.height);
  pen.fillStyle = "white";
  pen.font = "bold 22px system-ui";
  pen.fillText("◀", mapPicker.x + 25, mapPicker.y + 33);
  pen.fillText("▶", mapPicker.x + mapPicker.width - 25, mapPicker.y + 33);
  pen.fillText("🗺 " + currentMap().name, 400, mapPicker.y + 33);
  pen.font = "14px system-ui";
  pen.fillText("Map " + (mapNumber + 1) + " of " + maps.length + "  (left and right arrows)", 400, mapPicker.y + 68);
}
