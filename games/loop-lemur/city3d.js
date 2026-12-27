// ===== THE CITY =====
// The city is a grid, like graph paper: 6 blocks across and 6 blocks deep.
const blockSize = 28; // from the middle of one building to the middle of the next
const blocks = 6;
const cityEdge = blocks * blockSize / 2 + 5; // he can't walk past this
const horizonColor = "#6f62b0";
const wallColors = ["#7d6fc0", "#4f8fa8", "#b0688e", "#5f78c4", "#a8785f", "#5f9c8a"];

// How tall each building is. 0 means a park. Change these to redesign the city!
const cityPlan = [
  [12, 16,  9, 18, 11, 14],
  [ 8, 19, 13,  7, 16,  0],
  [17, 10, 32, 14,  9, 18],
  [11, 15,  8, 10, 19, 12],
  [ 0, 18, 12, 16,  8, 15],
  [14,  9, 17, 11, 13, 10],
];
// Toasters live on these blocks: [row, column]. On a park block they stand on the grass.
const toasterBlocks = [[4, 2], [3, 4], [2, 1], [1, 3], [1, 5], [2, 4], [4, 0], [5, 5], [0, 2], [4, 4]];

const buildings = [], parks = [], balloons = [];
let startBuilding = 0;

// "Random" numbers that come out the same every time, so the city never changes.
let seed = 11;
function chance() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function between(low, high) { return low + chance() * (high - low); }
function blockMiddle(number) { return (number - (blocks - 1) / 2) * blockSize; }

cityPlan.forEach((row, r) => row.forEach((top, c) => {
  const place = { x: blockMiddle(c), z: blockMiddle(r), top };
  if (top === 0) { parks.push(place); return; }
  if (r === 3 && c === 3) startBuilding = buildings.length;
  buildings.push({ ...place, width: between(15, 18.5), deep: between(15, 18.5), color: wallColors[Math.floor(chance() * 6)] });
}));
const toasterHomes = toasterBlocks.map(([r, c]) => ({ x: blockMiddle(c), y: cityPlan[r][c] + 1, z: blockMiddle(r) }));

// Balloons float over every crossing, and halfway along every street.
for (let i = 0; i <= blocks * 2; i++) {
  for (let j = 0; j <= blocks * 2; j++) {
    if (i % 2 && j % 2) continue; // that's the middle of a block
    balloons.push({ x: (i - blocks) * blockSize / 2, y: 27 + (i * 5 + j * 3) % 5, z: (j - blocks) * blockSize / 2 });
  }
}

function insideBuilding(spot) {
  return buildings.some((b) => spot.y < b.top && Math.abs(spot.x - b.x) < b.width / 2 && Math.abs(spot.z - b.z) < b.deep / 2);
}
function wallBetween(a, b) { // check some spots along the line from a to b
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    if (insideBuilding({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })) return true;
  }
  return false;
}
function groundUnder(spot) { // how high is the roof or street below this spot?
  let height = 0;
  for (const b of buildings) {
    if (b.top <= spot.y && Math.abs(spot.x - b.x) < b.width / 2 && Math.abs(spot.z - b.z) < b.deep / 2) height = b.top;
  }
  return height;
}

// ===== DRAWING THE CITY (baked once, because it never moves) =====
function buildWindows(b) {
  for (const [alongX, side] of [[true, 1], [true, -1], [false, 1], [false, -1]]) {
    for (const spot of [-0.33, 0, 0.33]) {
      for (let y = 2.2; y < b.top - 1; y += 3.3) {
        const lit = chance() < 0.62;
        const color = lit ? (chance() < 0.8 ? "#ffe08a" : "#9fe8ff") : "#39406f";
        if (alongX) shape3D("box", b.x + spot * b.width, y, b.z + side * b.deep / 2, 2.4, 1.7, 0.16, color, lit ? 0.9 : 0);
        else shape3D("box", b.x + side * b.width / 2, y, b.z + spot * b.deep, 0.16, 1.7, 2.4, color, lit ? 0.9 : 0);
      }
    }
  }
}
function buildBuilding(b) {
  shape3D("box", b.x, 0.1, b.z, b.width + 3, 0.2, b.deep + 3, "#a39fc4"); // sidewalk
  shape3D("box", b.x, b.top / 2, b.z, b.width, b.top, b.deep, b.color);
  for (const side of [-1, 1]) { // a pale edge, so you can see where the roof ends
    shape3D("box", b.x + side * b.width / 2, b.top - 0.1, b.z, 0.5, 0.5, b.deep + 0.5, "#f1dcae");
    shape3D("box", b.x, b.top - 0.1, b.z + side * b.deep / 2, b.width + 0.5, 0.5, 0.5, "#f1dcae");
  }
  buildWindows(b);
  const cx = b.x + b.width * 0.36, cz = b.z - b.deep * 0.36; // things in the corner of the roof
  if (chance() < 0.5) {
    shape3D("box", cx, b.top + 0.5, cz, 2, 1, 1.6, "#c9cbe0");
    shape3D("box", cx, b.top + 1.03, cz, 1.4, 0.08, 1, "#5c5f80");
  } else {
    shape3D("ball", cx, b.top + 1, cz, 1.1, 1.2, 1.1, "#c78a55");
    shape3D("cone", cx, b.top + 1.7, cz, 1.3, 1, 1.3, "#8a5638");
  }
}
function buildTree(x, z, size) {
  shape3D("box", x, size * 0.5, z, size * 0.22, size, size * 0.22, "#7a5238");
  shape3D("smallball", x, size * 1.5, z, size * 0.85, size * 0.85, size * 0.85, "#4fa873");
  shape3D("smallball", x + size * 0.3, size * 2, z, size * 0.55, size * 0.55, size * 0.55, "#66c088");
}
function buildStreets() {
  const wide = blocks * blockSize;
  shape3D("box", 0, -1.2, 0, 420, 1, 420, "#3f6fb5");              // the sea
  shape3D("box", 0, -0.55, 0, wide + 40, 1, wide + 40, "#5aa574"); // the island
  shape3D("box", 0, -0.5, 0, wide + 11, 1, wide + 11, "#565a84");  // the road
  for (let line = 0; line <= blocks; line++) {
    const road = (line - blocks / 2) * blockSize;
    for (let along = -wide / 2 + 9; along < wide / 2; along += 7) {
      const nearCrossing = Math.abs((along + wide / 2 + 4) % blockSize - 4) < 5;
      if (nearCrossing) continue;
      shape3D("box", road, 0.02, along, 0.3, 0.04, 2.6, "#f5d98a");
      shape3D("box", along, 0.02, road, 2.6, 0.04, 0.3, "#f5d98a");
    }
  }
  for (const b of buildings) { // a street lamp on two corners of each block
    for (const side of [-1, 1]) {
      const x = b.x + side * (b.width / 2 + 1), z = b.z + side * (b.deep / 2 + 1);
      shape3D("box", x, 2, z, 0.16, 4, 0.16, "#2f3358");
      shape3D("smallball", x, 4.1, z, 0.4, 0.4, 0.4, "#fff0b0", 1);
    }
  }
  for (const park of parks) {
    shape3D("box", park.x, 0.05, park.z, 19, 0.1, 19, "#5fb87e");
    for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, -8], [-8, 0]]) buildTree(park.x + x, park.z + z, between(1.4, 2));
  }
  for (let i = -8; i <= 8; i++) { // trees all around the edge of the island
    for (const side of [-1, 1]) {
      buildTree(i * 11 + between(-2, 2), side * (wide / 2 + 13), between(1.5, 2.6));
      buildTree(side * (wide / 2 + 13), i * 11 + between(-2, 2), between(1.5, 2.6));
    }
  }
}

// The sky is a big can around the camera. It gets darker toward the top.
function buildSky() {
  const low = readColor(horizonColor), high = readColor("#1a1c48"), bands = 16, around = 24;
  const hex = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
  for (let i = -2; i < bands; i++) {
    const t = Math.pow(Math.max(0, i / (bands - 1)), 0.6);
    const color = "#" + low.map((n, k) => hex(n + (high[k] - n) * t)).join("");
    for (let k = 0; k < around; k++) {
      save3D();
      turnY(k / around * Math.PI * 2);
      shape3D("box", 0, i * 2 + 1, 40, 11, 2.02, 0.2, color, 1);
      restore3D();
    }
  }
  shape3D("disc", 0, bands * 2 - 0.2, 0, 42, 1, 42, "#1a1c48", 1);
  for (let i = 0; i < 130; i++) { // stars
    const a = between(0, Math.PI * 2), size = between(0.07, 0.17);
    shape3D("box", Math.sin(a) * 38.5, between(4, 31), Math.cos(a) * 38.5, size, size, size, "#fff6d8", 1);
  }
  shape3D("ball", 13, 9, 33, 3, 3, 3, "#fff3c9", 1); // the moon
  shape3D("smallball", 12, 9.8, 30.3, 0.5, 0.5, 0.3, "#ecdba6", 1);
  shape3D("smallball", 13.6, 8, 30.1, 0.7, 0.7, 0.3, "#ecdba6", 1);
}
function buildBalloon() {
  shape3D("ball", 0, 2.6, 0, 1.7, 1.9, 1.7, "#7fe0c3", 0.45);
  shape3D("ball", 0, 2.6, 0, 0.7, 1.94, 1.74, "#ffd45e", 0.45);
  shape3D("ball", 0, 2.6, 0, 1.74, 1.94, 0.7, "#ffd45e", 0.45);
  for (const side of [-1, 1]) shape3D("box", side * 0.35, 0.6, 0, 0.06, 0.8, 0.06, "#5a3a22");
  shape3D("box", 0, 0.1, 0, 0.9, 0.5, 0.9, "#8a5a38");
}
function buildCity() {
  bake3D("city", () => { buildStreets(); buildings.forEach(buildBuilding); });
  bake3D("sky", buildSky);
  bake3D("balloon", buildBalloon);
}

function drawCity(eye) {
  gl.depthMask(false); // the sky is always behind everything
  drawBaked("sky", eye[0], eye[1], eye[2]);
  gl.depthMask(true);
  drawBaked("city");
  const next = state === "play" ? hero.hook || findBalloon() : null;
  for (const balloon of balloons) {
    if (Math.hypot(balloon.x - eye[0], balloon.z - eye[2]) > 105) continue;
    drawBaked("balloon", balloon.x, balloon.y, balloon.z);
    if (balloon === next) shape3D("ball", balloon.x, balloon.y + 2.6, balloon.z, 2.6, 2.8, 2.6, "#ffffff", 1, 0.35);
  }
}
