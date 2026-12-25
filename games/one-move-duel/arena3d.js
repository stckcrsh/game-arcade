// ===== THE FOREST ARENA =====
// These things never move, so engine3d.js bakes them into a few big shapes (see bake3D).
const skyColor = "#9fd8f2";
const groundLevel = -1.1; // the forest floor. The board sits higher, at 0.
const tileWide = 2;       // how wide one square is in the 3D world

// Turn a board square into a place in the 3D world.
function toWorld(spot) {
  return { x: (spot.x - (columns - 1) / 2) * tileWide, z: (spot.y - (rows - 1) / 2) * tileWide };
}

// "Random" numbers that come out the same every time, so the forest never changes.
let seed = 7;
function chance() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function between(low, high) { return low + chance() * (high - low); }

// A tube: radius 1, going from 0 up to 1. The kit didn't have one.
function tubeCorners(slices) {
  const list = [];
  for (let s = 0; s < slices; s++) {
    const a = 2 * Math.PI * s / slices, b = 2 * Math.PI * (s + 1) / slices;
    const ax = Math.cos(a), az = Math.sin(a), bx = Math.cos(b), bz = Math.sin(b);
    list.push(ax, 0, az, bx, 0, bz, bx, 1, bz, ax, 0, az, bx, 1, bz, ax, 1, az, 0, 1, 0, ax, 1, az, bx, 1, bz);
  }
  return list;
}

function buildTiles() {
  shape3D("box", 0, -0.62, 0, 17.6, 0.96, 13.6, "#6b5a4a"); // the dirt under the board
  for (const spot of allSquares()) {
    const { x, z } = toWorld(spot);
    const light = (spot.x + spot.y) % 2 === 0;
    shape3D("box", x, -0.1, z, 1.94, 0.2, 1.94, light ? "#79bf62" : "#61a851");
    shape3D("box", x, -0.04, z, 1.7, 0.1, 1.7, light ? "#84ca6b" : "#6ab45a");
    // Grass, flowers and pebbles near the edges of the square
    for (let i = 0; i < 4; i++) {
      const gx = x + between(-0.85, 0.85), gz = z + (chance() < 0.5 ? -1 : 1) * between(0.6, 0.85);
      for (let k = -1; k <= 1; k++) shape3D("cone", gx + k * 0.05, 0, gz, 0.03, between(0.12, 0.24), 0.03, light ? "#4f9a45" : "#47903f");
    }
    if (chance() < 0.3) {
      const fx = x + between(-0.8, 0.8), fz = z + 0.8, color = ["#ffffff", "#ffd84d", "#ff9ecb", "#c9a6ff"][Math.floor(chance() * 4)];
      shape3D("box", fx, 0.1, fz, 0.02, 0.2, 0.02, "#3f8a3a");
      for (let k = 0; k < 5; k++) shape3D("smallball", fx + Math.cos(k * 1.26) * 0.06, 0.2, fz + Math.sin(k * 1.26) * 0.06, 0.04, 0.025, 0.04, color);
      shape3D("smallball", fx, 0.22, fz, 0.035, 0.03, 0.035, "#ffb62e");
    }
    if (chance() < 0.25) shape3D("smallball", x + between(-0.8, 0.8), 0.02, z - 0.8, 0.08, 0.05, 0.07, "#a9a6b5");
  }
}

function buildBorder() {
  const stones = ["#9a96a8", "#8a8699", "#a8a4b5", "#7f7b8e"];
  const stone = (x, z, wide, deep) => {
    const tall = between(0.42, 0.58);
    shape3D("box", x, tall / 2 - 0.35, z, wide, tall + 0.3, deep, stones[Math.floor(chance() * 4)]);
    if (chance() < 0.35) shape3D("smallball", x + between(-0.3, 0.3), tall - 0.2, z, 0.3, 0.07, 0.24, "#5d9a4e"); // moss
  };
  for (let i = 0; i < 14; i++) for (const side of [-1, 1]) stone(-8.15 + i * 1.254, side * 6.4, 1.2, 0.65);
  for (let i = 0; i < 10; i++) for (const side of [-1, 1]) stone(side * 8.4, -5.65 + i * 1.255, 0.65, 1.2);
  for (const x of [-8.5, 8.5]) for (const z of [-6.5, 6.5]) { // corner posts that hold the torches
    shape3D("box", x, -0.3, z, 1.3, 1.6, 1.3, "#7f7b8e");
    shape3D("box", x, 0.6, z, 1.5, 0.22, 1.5, "#b3afc0");
    shape3D("tube", x, 0.7, z, 0.3, 0.7, 0.3, "#8a8699");
    shape3D("tube", x, 1.4, z, 0.5, 0.18, 0.5, "#5b4a3c");
    shape3D("tube", x, 1.55, z, 0.42, 0.06, 0.42, "#ff9a3c", 0.8);
  }
}

function buildPine(x, z, tall) {
  shape3D("tube", x, groundLevel, z, 0.22 * tall, 1.1 * tall, 0.22 * tall, "#7a5232");
  const greens = ["#2f7d4a", "#37905a", "#43a368"];
  for (let i = 0; i < 4; i++) {
    const wide = (1.35 - i * 0.27) * tall;
    shape3D("spike", x, groundLevel + (0.75 + i * 0.75) * tall, z, wide, 1.35 * tall, wide, greens[i % 3]);
  }
}
function buildRoundTree(x, z, tall) {
  shape3D("tube", x, groundLevel, z, 0.24 * tall, 1.7 * tall, 0.24 * tall, "#8a5f3b");
  const leaf = ["#58b04d", "#6cc25a", "#e8a33d", "#e57b45"][Math.floor(chance() * 4)];
  shape3D("smallball", x, groundLevel + 2.5 * tall, z, 1.15 * tall, 1.05 * tall, 1.15 * tall, leaf);
  for (let i = 0; i < 5; i++) {
    shape3D("smallball", x + Math.cos(i * 1.26) * 0.75 * tall, groundLevel + (2.1 + (i % 2) * 0.6) * tall, z + Math.sin(i * 1.26) * 0.75 * tall, 0.65 * tall, 0.6 * tall, 0.65 * tall, leaf);
  }
  for (let i = 0; i < 4; i++) shape3D("smallball", x + Math.cos(i * 1.6) * 0.95 * tall, groundLevel + 2.5 * tall, z + Math.sin(i * 1.6) * 0.95 * tall + 0.2, 0.1, 0.1, 0.1, "#e63946"); // apples
}
function buildMushroom(x, z, tall) {
  const cap = chance() < 0.6 ? "#e8485a" : "#8a6be0";
  shape3D("tube", x, groundLevel, z, 0.13 * tall, 0.5 * tall, 0.13 * tall, "#fff1dc");
  shape3D("smallball", x, groundLevel + 0.52 * tall, z, 0.42 * tall, 0.28 * tall, 0.42 * tall, cap);
  for (let i = 0; i < 5; i++) shape3D("smallball", x + Math.cos(i * 1.26) * 0.27 * tall, groundLevel + 0.7 * tall, z + Math.sin(i * 1.26) * 0.27 * tall, 0.07 * tall, 0.05 * tall, 0.07 * tall, "#ffffff");
}

function buildForest() {
  shape3D("box", 0, groundLevel - 0.5, 0, 260, 1, 260, "#5c9f55");
  for (let i = 0; i < 60; i++) { // patches of lighter and darker grass
    const angle = between(0, 6.28), far = between(11, 45);
    shape3D("disc", Math.cos(angle) * far, groundLevel + 0.01 + i * 0.0008, Math.sin(angle) * far, between(1, 4), 1, between(1, 3), chance() < 0.5 ? "#6bb060" : "#529349");
  }
  for (let i = 0; i < 190; i++) { // trees, in a big ring around the arena
    const angle = between(0, 6.28), far = between(17, 50);
    const x = Math.cos(angle) * far * 1.1, z = Math.sin(angle) * far;
    if (z > 9 && Math.abs(x) < 26) continue;          // don't block the camera
    if (Math.abs(x) < 6 && z < 0 && z > -30) continue; // leave room for the castle and path
    if (chance() < 0.6) buildPine(x, z, between(0.9, 1.7));
    else buildRoundTree(x, z, between(0.8, 1.4));
  }
  for (let i = 0; i < 70; i++) { // bushes, mushrooms and rocks
    const angle = between(0, 6.28), far = between(13.5, 24);
    const x = Math.cos(angle) * far * 1.1, z = Math.sin(angle) * far;
    if (Math.abs(x) < 4 && z < 0) continue;
    const kind = i % 3;
    if (kind === 0) buildMushroom(x, z, between(0.8, 2));
    else if (kind === 1) for (let k = 0; k < 4; k++) shape3D("smallball", x + k * 0.4 - 0.6, groundLevel + 0.25, z + (k % 2) * 0.3, 0.5, 0.45, 0.45, k % 2 ? "#3f8f4a" : "#4aa055");
    else { shape3D("smallball", x, groundLevel + 0.2, z, 0.7, 0.5, 0.55, "#8d8a9c"); shape3D("smallball", x + 0.5, groundLevel + 0.1, z + 0.3, 0.35, 0.28, 0.3, "#a5a2b3"); }
  }
  for (let i = 0; i < 26; i++) { // mountains far away, with snow on top
    const angle = i / 26 * 6.28, x = Math.cos(angle) * 72, z = Math.sin(angle) * 72, tall = between(14, 28);
    shape3D("spike", x, groundLevel, z, tall * 0.62, tall, tall * 0.62, "#7d93b8");
    shape3D("spike", x, groundLevel + tall * 0.66, z, tall * 0.22, tall * 0.35, tall * 0.22, "#ffffff");
  }
}

function buildCastle() {
  for (let i = 0; i < 14; i++) shape3D("disc", Math.sin(i * 1.1) * 0.4, groundLevel + 0.06, -8 - i * 1.05, 0.9, 1, 0.5, i % 2 ? "#c9b48c" : "#b8a37b"); // path
  const z = -24;
  shape3D("box", 0, 1.6, z, 9, 5.4, 2.2, "#b9b2c9");
  shape3D("box", 0, 0.6, z + 1.12, 2.6, 3.4, 0.1, "#5a3d28"); // door
  shape3D("smallball", 0, 2.3, z + 1.05, 1.3, 1, 0.2, "#5a3d28");
  for (let i = -2; i <= 2; i++) shape3D("box", i * 0.5, 0.8, z + 1.2, 0.06, 3.4, 0.06, "#3a2718");
  shape3D("smallball", 0.8, 0.6, z + 1.25, 0.12, 0.12, 0.12, "#ffd84d");
  for (let i = -4; i <= 4; i++) shape3D("box", i, 4.7, z + 0.6, 0.55, 0.8, 0.8, "#cbc5d8");
  for (let i = 0; i < 40; i++) shape3D("box", between(-4.3, 4.3), between(-0.8, 4), z + 1.1, 0.6, 0.25, 0.06, chance() < 0.5 ? "#a7a0ba" : "#c9c2d8"); // bricks
  for (const x of [-5.2, 5.2]) {
    shape3D("tube", x, groundLevel, z, 1.6, 8, 1.6, "#c4bdd3");
    shape3D("tube", x, 6.7, z, 1.9, 0.5, 1.9, "#a7a0ba");
    shape3D("spike", x, 7.2, z, 2.1, 3.4, 2.1, "#d9485f");
    shape3D("box", x, 10.9, z, 0.08, 1.4, 0.08, "#6b5a4a");
    shape3D("box", x + 0.6, 11.3, z, 1.1, 0.55, 0.05, "#ffd84d");
    for (const y of [2, 4.6]) { shape3D("box", x, y, z + 1.55, 0.6, 1, 0.2, "#4a4460"); shape3D("box", x, y, z + 1.6, 0.44, 0.84, 0.2, "#ffe08a", 0.8); }
  }
}

// ----- The crowd: little animals on log benches who jump when you land a hit -----
function buildCritter(x, y, z, kind, color) {
  shape3D("smallball", x, y + 0.35, z, 0.34, 0.4, 0.3, color);
  shape3D("smallball", x, y + 0.32, z + 0.14, 0.22, 0.28, 0.2, "#fff1dc");
  shape3D("smallball", x, y + 0.92, z, 0.33, 0.3, 0.3, color);
  shape3D("smallball", x, y + 0.84, z + 0.24, 0.15, 0.11, 0.12, "#fff1dc");
  shape3D("smallball", x, y + 0.9, z + 0.35, 0.05, 0.04, 0.04, "#3a2a2a");
  for (const side of [-1, 1]) {
    shape3D("smallball", x + side * 0.13, y + 0.98, z + 0.26, 0.05, 0.06, 0.04, "#222222");
    shape3D("smallball", x + side * 0.38, y + 0.6, z + 0.1, 0.1, 0.16, 0.1, color); // paws up, cheering
    if (kind === 0) shape3D("smallball", x + side * 0.14, y + 1.35, z, 0.08, 0.28, 0.06, color); // bunny
    else if (kind === 1) shape3D("smallball", x + side * 0.26, y + 1.16, z, 0.12, 0.12, 0.08, color); // bear
    else shape3D("cone", x + side * 0.2, y + 1.1, z, 0.12, 0.26, 0.08, color); // cat
  }
}
function buildCrowd(group) {
  seed = 90 + group;
  const colors = ["#d99a5b", "#f3f0ee", "#a8a4b5", "#8a5f3b", "#f2a3b8", "#f0b545"];
  const sit = (x, y, z, turn) => {
    save3D();
    move3D(x, y, z);
    turnY(turn);
    buildCritter(0, 0, 0, Math.floor(chance() * 3), colors[Math.floor(chance() * 6)]);
    restore3D();
  };
  for (let i = 0; i < 24; i++) {
    if (i % 3 !== group) continue;
    const row = Math.floor(i / 12), x = -8.8 + (i % 12) * 1.6;
    if (Math.abs(x) > 1.7) sit(x + between(-0.2, 0.2), groundLevel + 0.55 + row * 0.7, -9.4 - row * 1.5, 0);
    if (i < 14) { const side = i % 2 ? 1 : -1; sit(side * 11.6, groundLevel + 0.55, -5 + Math.floor(i / 2) * 1.6, -side * 1.3); }
  }
}
function buildBenches() {
  const log = (x, y, z, long, turned) => {
    shape3D("box", x, y, z, turned ? 0.7 : long, 0.45, turned ? long : 0.7, "#8a5f3b");
    shape3D("box", x, y + 0.24, z, turned ? 0.55 : long, 0.06, turned ? long : 0.55, "#b98a5a");
  };
  for (const side of [-1, 1]) {
    for (const row of [0, 1]) log(side * 5.6, groundLevel + 0.3 + row * 0.7, -9.4 - row * 1.5, 8, false);
    log(side * 11.6, groundLevel + 0.3, 0, 12, true);
    for (const z of [-7.4, 7.4]) { // flags on tall poles
      shape3D("tube", side * 11.4, groundLevel, z, 0.09, 4.6, 0.09, "#7a5232");
      shape3D("smallball", side * 11.4, 3.6, z, 0.18, 0.18, 0.18, "#ffd84d");
    }
  }
}

function setUpArena() {
  addShape("tube", tubeCorners(12));
  addShape("spike", roundCorners(14, 1)); // a smoother cone
  bake3D("arena", () => { buildTiles(); buildBorder(); buildForest(); buildCastle(); buildBenches(); });
  for (let group = 0; group < 3; group++) bake3D("crowd" + group, () => buildCrowd(group));
}

// ===== THINGS THAT MOVE A LITTLE =====
function drawTorches(time) {
  for (const x of [-8.5, 8.5]) for (const z of [-6.5, 6.5]) {
    for (let i = 0; i < 4; i++) {
      const flicker = Math.sin(time * 11 + i * 2 + x) * 0.07;
      const tall = 0.95 - i * 0.2 + flicker;
      shape3D("spike", x + Math.sin(time * 7 + i + z) * 0.06, 1.55, z, 0.34 - i * 0.07, tall, 0.34 - i * 0.07, ["#ff6b2c", "#ff9a3c", "#ffd84d", "#fff6c9"][i], 1);
    }
    shape3D("ball", x, 2, z, 0.95, 0.95, 0.95, "#ffb347", 1, 0.13);
  }
}
function drawFlags(time) {
  for (const side of [-1, 1]) for (const z of [-7.4, 7.4]) for (let i = 0; i < 5; i++) {
    shape3D("box", side * 11.4 + 0.2 + i * 0.3, 3 + Math.sin(time * 4 - i * 0.8) * 0.07 * i, z, 0.31, 0.95 - i * 0.12, 0.05, i % 2 ? "#ffd84d" : "#ef5b6e");
  }
}
function drawSkyThings(time) {
  for (let i = 0; i < 9; i++) { // clouds, high up
    const x = ((i * 23 + time * 0.7) % 150) - 75, z = -58 + (i % 3) * 6, y = 20 + (i % 4) * 3;
    for (let k = 0; k < 4; k++) shape3D("smallball", x + k * 2.2 - 3, y + (k % 2) * 0.8, z, 2.4, 1.4, 1.6, "#ffffff", 0.6);
  }
  for (let i = 0; i < 6; i++) { // butterflies
    const angle = time * 0.35 + i * 1.05, far = 9.5 + Math.sin(time * 0.5 + i) * 1.4;
    save3D();
    move3D(Math.cos(angle) * far, 1.6 + Math.sin(time * 1.7 + i * 2) * 0.5, Math.sin(angle) * far * 0.8);
    turnY(-angle);
    shape3D("smallball", 0, 0, 0, 0.03, 0.03, 0.11, "#33283a");
    for (const side of [-1, 1]) {
      save3D();
      turnZ(side * (0.3 + Math.abs(Math.sin(time * 10 + i)) * 0.9));
      shape3D("disc", side * 0.15, 0, -0.03, 0.15, 1, 0.13, ["#ffd84d", "#ff9ecb", "#8ee6ff"][i % 3], 0.4);
      restore3D();
    }
    restore3D();
  }
  for (let i = 0; i < 16; i++) { // leaves drifting down
    const fall = (time * 0.5 + i * 0.63) % 6;
    save3D();
    move3D(-11 + (i * 5.3 % 22) + Math.sin(time + i) * 0.8, 6 - fall, -8 + (i * 3.7 % 13));
    turnX(time * 2 + i);
    shape3D("disc", 0, 0, 0, 0.1, 1, 0.06, i % 2 ? "#e8a33d" : "#8fce5a", 0.2);
    restore3D();
  }
}
function drawArena(time) {
  drawBaked("arena");
  for (let group = 0; group < 3; group++) {
    const jump = cheer > 0 ? Math.abs(Math.sin(time * 9 + group * 1.2)) * 0.4 : Math.max(0, Math.sin(time * 2 + group * 2)) * 0.05;
    drawBaked("crowd" + group, 0, jump, 0);
  }
  drawTorches(time);
  drawFlags(time);
  drawSkyThings(time);
}

function drawRock(spot) {
  const { x, z } = toWorld(spot);
  const kind = (spot.x * 3 + spot.y * 5) % 4; // each square gets its own look
  save3D();
  move3D(x, 0, z);
  shape3D("disc", 0.1, 0.03, 0.08, 0.95, 1, 0.85, "#000000", 0, 0.25);
  turnY(kind * 1.4);
  shape3D("ball", 0, 0.4, 0, 0.68, 0.62, 0.6, "#8f8b9e");
  shape3D("ball", 0.38, 0.25, 0.25, 0.42, 0.36, 0.38, "#a19daf");
  shape3D("ball", -0.42, 0.22, 0.2, 0.36, 0.32, 0.36, "#7d798c");
  shape3D("ball", 0.05, 0.85, -0.06, 0.42, 0.24, 0.38, "#a5a1b4");
  shape3D("ball", -0.08, 1.02, -0.02, 0.32, 0.09, 0.28, "#62a552"); // moss
  shape3D("ball", 0.42, 0.55, 0.22, 0.2, 0.07, 0.18, "#62a552");
  if (kind === 1) { // a tiny mushroom
    shape3D("tube", 0.45, 0.55, 0.3, 0.05, 0.2, 0.05, "#fff1dc");
    shape3D("ball", 0.45, 0.78, 0.3, 0.15, 0.1, 0.15, "#e8485a");
  }
  if (kind === 2) for (const [cx, tall] of [[-0.25, 0.6], [0.05, 0.85], [0.3, 0.5]]) shape3D("cone", cx, 0.8, 0.12, 0.13, tall, 0.13, "#8ee6ff", 0.4); // crystals
  restore3D();
}
