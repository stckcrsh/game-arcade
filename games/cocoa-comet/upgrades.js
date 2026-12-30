// ===== STATION LEVELS: spend coins to make the station itself better =====
// Level 1 is what you start with. Each line here is the next level up.
const stationLevels = [
  { price: 100, news: "a second floor and a chandelier" },
  { price: 220, news: "two new side rooms" },
  { price: 380, news: "a glowing dome and two towers" },
  { price: 600, news: "a golden roof and fireworks" },
];

function stationLevel() { return saved.stationLevel; }

function upgradeStation() {
  const next = stationLevels[stationLevel() - 1]; // undefined when you are at the top level
  if (mode !== "station" || !next || saved.coins < next.price) return;
  saved.coins -= next.price;
  saved.stationLevel++;
  newest = "station";
  popping = 0;
  message = "Station level " + stationLevel() + "! You got " + next.news + ".";
  messageLeft = 6;
  [392, 523, 659, 784, 1047].forEach((pitch, i) => beep(pitch, 0.3, 0.08, i * 0.1));
  saveGame();
  fillBuildPanel();
}

function stationCard() {
  const next = stationLevels[stationLevel() - 1];
  const card = document.createElement("button");
  card.className = "card" + (!next ? " built" : saved.coins < next.price ? " tooMuch" : "");
  card.innerHTML = next
    ? `<b>⭐ Better station — ${next.price} 🟡</b><br>Level ${stationLevel() + 1}: ${next.news}`
    : "⭐ Best station ever! Level " + stationLevel() + " ✓";
  card.addEventListener("click", upgradeStation);
  return card;
}

// The side rooms are solid, so you can't walk through them.
const sideRooms = [-1, 1].map((side) => ({ x: side * 13.8, z: -18, heading: 0, halfX: 2.7, halfZ: 3 }));

// Everything above and beside the main hall. A higher level adds more pieces.
function drawStationOutside() {
  const level = stationLevel();
  const wall = "#b8577a", roof = level >= 5 ? gold : "#4b3a86";
  save3D();
  if (newest === "station") { // new parts rise up out of the old roof
    move3D(0, 6.2 * (1 - popping), 0);
    stretch3D(1, Math.max(0.05, popping), 1);
  }
  let top = 6.45;
  if (level >= 2) { // the second floor
    shape3D("box", 0, top + 2.1, hall.z, 19, 4.2, 11.5, wall);
    for (let i = -3; i <= 3; i++) shape3D("box", i * 2.5, top + 2.5, hall.z + 5.8, 1.4, 2, 0.1, "#ffe9a0", 1);
    shape3D("box", 0, top + 0.9, hall.z + 7.2, 22, 0.15, 0.15, gold); // balcony rail
    for (let i = -7; i <= 7; i++) shape3D("box", i * 1.55, top + 0.45, hall.z + 7.2, 0.1, 0.9, 0.1, gold);
    top += 4.2;
  }
  shape3D("box", 0, top + 0.7, hall.z, 20, 1.4, 12.2, roof, level >= 5 ? 0.25 : 0);
  shape3D("box", 0, top + 1.5, hall.z, 19, 0.3, 11.2, "#ffffff");
  top += 1.6;
  if (level >= 4) {
    shape3D("ball", 0, top, hall.z, 4.6, 4.4, 4.6, "#ffdf9a", 0.65);
    for (let i = 0; i < 6; i++) { // ribs around the dome
      const around = i / 6 * Math.PI * 2;
      drawLimb([Math.cos(around) * 4.7, top, hall.z + Math.sin(around) * 4.7], [0, top + 4.5, hall.z], 0.14, roof);
    }
    for (const side of [-1, 1]) {
      shape3D("drum", side * 9.5, 6.4, -9.6, 1.6, top - 4, 1.6, "#cf7596");
      shape3D("cone", side * 9.5, top + 2.4, -9.6, 2.1, 3.6, 2.1, roof);
      const wave = Math.sin(time * 4 + side) * 0.25;
      shape3D("box", side * 9.5 + 0.6, top + 6.2 + wave * 0.3, -9.6, 1.2, 0.7, 0.06, side < 0 ? "#ff5f7e" : "#4fc3ff");
      shape3D("drum", side * 9.5, top + 5.6, -9.6, 0.05, 1.2, 0.05, gold);
    }
  }
  if (level >= 5) {
    drawStar(0, top + 6, hall.z, 1.9, time * 0.6);
    for (let burst = 0; burst < 3; burst++) { // fireworks: dots fly out, then start again
      const part = (time * 0.45 + burst / 3) % 1;
      for (let i = 0; i < 14; i++) {
        const around = i / 14 * Math.PI * 2;
        const x = (burst - 1) * 13 + Math.cos(around) * part * 5;
        const size = 0.3 * (1 - part);
        shape3D("ball", x, 25 + burst * 2 + Math.sin(around) * part * 5 - part * part * 2, -20, size, size, size, bulbColors[(burst + i) % 5], 1);
      }
    }
  }
  restore3D();
  if (level >= 3) for (const room of sideRooms) {
    shape3D("box", room.x, 2.9, room.z, 5.4, 4.8, 6, "#cf7596");
    shape3D("box", room.x, 5.45, room.z, 5.9, 0.4, 6.6, roof);
    shape3D("box", room.x, 5.75, room.z, 5.5, 0.25, 6.2, "#ffffff");
    for (const side of [-1.2, 1.2]) shape3D("box", room.x + side, 3.1, room.z + 3.04, 1.3, 1.9, 0.1, "#ffe9a0", 1);
  }
  shape3D("box", 0, 7.1, -6.9, 14, 1.5, 0.25, "#33296b"); // the name sign
  shape3D("box", 0, 7.95, -6.9, 14.3, 0.15, 0.35, gold);
}

// Nicer things inside for higher levels.
function drawStationExtrasInside() {
  const level = stationLevel();
  if (level >= 2) {
    for (let i = 0; i < 10; i++) {
      const around = i / 10 * Math.PI * 2 + time * 0.2;
      shape3D("ball", Math.cos(around) * 1.8, 5.4, -14.5 + Math.sin(around) * 1.8, 0.18, 0.26, 0.18, "#ffe08a", 1);
    }
  }
  if (level >= 3) for (const x of [-4.6, 4.6]) {
    save3D();
    move3D(x, 0.5, -20);
    drawPine(0, 0, 0.9);
    for (let i = 0; i < 9; i++) shape3D("ball", Math.cos(i * 2.4) * (0.95 - i * 0.08), 0.9 + i * 0.24, Math.sin(i * 2.4) * (0.95 - i * 0.08), 0.1, 0.1, 0.1, bulbColors[i % 5], 0.8);
    restore3D();
  }
  if (level >= 4) for (const x of [-10.4, 10.4]) shape3D("box", x, 0.6, -14.5, 0.35, 0.08, 12.6, gold, 0.4);
  if (level >= 5) drawStar(0, 4.6, -20.6, 1, Math.sin(time) * 0.4);
}
