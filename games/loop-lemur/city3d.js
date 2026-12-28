// ===== BUILDING A CITY FROM ITS PLAN =====
// The plans, names and colors live in cities.js.
const blockSize = 28; // from the middle of one building to the middle of the next
const blocks = 6;
const cityEdge = blocks * blockSize / 2 + 5; // he can't walk past this

let cityNumber = 0, city = cities[0];
let buildings = [], parks = [], balloons = [], toasterHomes = [];
let startBuilding = 0;

// "Random" numbers that come out the same every time, so a city never changes.
let seed = 11;
function chance() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function between(low, high) { return low + chance() * (high - low); }
function blockMiddle(number) { return (number - (blocks - 1) / 2) * blockSize; }

function loadCity(number) {
  cityNumber = (number + cities.length) % cities.length; // after the last city comes the first
  city = cities[cityNumber];
  seed = 11 + cityNumber;
  buildings = []; parks = []; balloons = [];
  city.plan.forEach((row, r) => row.forEach((top, c) => {
    const place = { x: blockMiddle(c), z: blockMiddle(r), top };
    if (top === 0) { parks.push(place); return; }
    if (r === 3 && c === 3) startBuilding = buildings.length;
    buildings.push({ ...place, width: between(15, 18.5), deep: between(15, 18.5), color: city.walls[Math.floor(chance() * city.walls.length)] });
  }));
  toasterHomes = city.toasters.map(([r, c]) => ({ x: blockMiddle(c), y: city.plan[r][c] + 1, z: blockMiddle(r) }));

  // Balloons float over every crossing, and halfway along every street.
  for (let i = 0; i <= blocks * 2; i++) {
    for (let j = 0; j <= blocks * 2; j++) {
      if (i % 2 && j % 2) continue; // that's the middle of a block
      balloons.push({ x: (i - blocks) * blockSize / 2, y: city.balloonHeight + (i * 5 + j * 3) % 5, z: (j - blocks) * blockSize / 2 });
    }
  }
  if (!bakedShapes["city" + cityNumber]) bakeCity(); // only the first time you visit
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
        const color = lit ? city.windows[chance() < 0.8 ? 0 : 1] : city.darkWindow;
        const glow = lit ? city.windowGlow : 0;
        if (alongX) shape3D("box", b.x + spot * b.width, y, b.z + side * b.deep / 2, 2.4, 1.7, 0.16, color, glow);
        else shape3D("box", b.x + side * b.width / 2, y, b.z + spot * b.deep, 0.16, 1.7, 2.4, color, glow);
      }
    }
  }
}
function buildBuilding(b) {
  shape3D("box", b.x, 0.1, b.z, b.width + 3, 0.2, b.deep + 3, city.sidewalk); // sidewalk
  shape3D("box", b.x, b.top / 2, b.z, b.width, b.top, b.deep, b.color);
  if (city.snow) shape3D("box", b.x, b.top - 0.1, b.z, b.width, 0.28, b.deep, "#f8fbff");
  const edgeGlow = city.plants === "crystal" ? 0.8 : 0;
  for (const side of [-1, 1]) { // a pale edge, so you can see where the roof ends
    shape3D("box", b.x + side * b.width / 2, b.top - 0.1, b.z, 0.5, 0.5, b.deep + 0.5, city.roofEdge, edgeGlow);
    shape3D("box", b.x, b.top - 0.1, b.z + side * b.deep / 2, b.width + 0.5, 0.5, 0.5, city.roofEdge, edgeGlow);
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
// Every city has its own kind of plant.
function buildPlant(x, z, size) {
  if (city.plants === "palm") buildPalm(x, z, size);
  else if (city.plants === "pine") buildPine(x, z, size);
  else if (city.plants === "crystal") buildCrystal(x, z, size);
  else buildTree(x, z, size);
}
function buildTree(x, z, size) {
  shape3D("box", x, size * 0.5, z, size * 0.22, size, size * 0.22, "#7a5238");
  shape3D("smallball", x, size * 1.5, z, size * 0.85, size * 0.85, size * 0.85, "#4fa873");
  shape3D("smallball", x + size * 0.3, size * 2, z, size * 0.55, size * 0.55, size * 0.55, "#66c088");
}
function buildPalm(x, z, size) {
  const tall = size * 2.2;
  shape3D("box", x, tall / 2, z, size * 0.2, tall, size * 0.2, "#b08050");
  for (let i = 0; i < 6; i++) { // leaves point out in a circle, and droop
    save3D();
    move3D(x, tall, z);
    turnY(i * Math.PI / 3);
    turnX(0.35);
    shape3D("box", 0, 0, size * 0.65, size * 0.35, 0.08, size * 1.3, i % 2 ? "#3fae62" : "#5cc878");
    restore3D();
  }
  for (const side of [-1, 1]) shape3D("smallball", x + side * 0.25, tall - 0.25, z, 0.22, 0.22, 0.22, "#7a4a2c");
}
function buildPine(x, z, size) {
  shape3D("box", x, size * 0.4, z, size * 0.22, size * 0.8, size * 0.22, "#6b4a35");
  for (let i = 0; i < 3; i++) {
    const wide = size * (0.95 - i * 0.24), y = size * (0.6 + i * 0.65);
    shape3D("cone", x, y, z, wide, size, wide, "#3f8068");
    shape3D("cone", x, y + size * 0.5, z, wide * 0.56, size * 0.54, wide * 0.56, "#ffffff"); // snow on top
  }
}
function buildCrystal(x, z, size) {
  for (const [side, tilt, tall, color] of [[0, 0, 2.4, "#6ff0e0"], [-0.4, 0.4, 1.5, "#ff8fe0"], [0.4, -0.4, 1.3, "#a99bff"]]) {
    save3D();
    move3D(x + side * size, 0, z);
    turnZ(tilt);
    shape3D("cone", 0, 0, 0, size * 0.32, size * tall, size * 0.32, color, 0.55);
    restore3D();
  }
}
function buildStreets() {
  const wide = blocks * blockSize;
  shape3D("box", 0, -1.2, 0, 420, 1, 420, city.sea);               // the sea
  shape3D("box", 0, -0.55, 0, wide + 40, 1, wide + 40, city.land); // the island
  shape3D("box", 0, -0.5, 0, wide + 11, 1, wide + 11, city.road);  // the road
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
    shape3D("box", park.x, 0.05, park.z, 19, 0.1, 19, city.park);
    for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, -8], [-8, 0]]) buildPlant(park.x + x, park.z + z, between(1.4, 2));
  }
  for (let i = -8; i <= 8; i++) { // trees all around the edge of the island
    for (const side of [-1, 1]) {
      buildPlant(i * 11 + between(-2, 2), side * (wide / 2 + 13), between(1.5, 2.6));
      buildPlant(side * (wide / 2 + 13), i * 11 + between(-2, 2), between(1.5, 2.6));
    }
  }
}

// The sky is a big can around the camera. It gets darker toward the top.
function buildSky() {
  const low = readColor(city.horizon), high = readColor(city.skyTop), bands = 16, around = 24;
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
  shape3D("disc", 0, bands * 2 - 0.2, 0, 42, 1, 42, city.skyTop, 1);
  for (let i = 0; i < city.stars; i++) { // stars
    const a = between(0, Math.PI * 2), size = between(0.07, 0.17);
    shape3D("box", Math.sin(a) * 38.5, between(4, 31), Math.cos(a) * 38.5, size, size, size, "#fff6d8", 1);
  }
  shape3D("ball", 13, 9, 33, 3, 3, 3, city.skyBall, 1); // the moon, the sun or a planet
  shape3D("smallball", 12, 9.8, 30.3, 0.5, 0.5, 0.3, city.skyBallSpots, 1);
  shape3D("smallball", 13.6, 8, 30.1, 0.7, 0.7, 0.3, city.skyBallSpots, 1);
  if (city.skyRing) { // a ring made of little pieces, all the way around the planet
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2;
      shape3D("box", 13 + Math.cos(a) * 5, 9 + Math.sin(a) * 1.1 + Math.cos(a), 33 + Math.sin(a) * 2.5, 0.75, 0.14, 0.4, city.skyRing, 1);
    }
  }
}
function buildBalloon() {
  shape3D("ball", 0, 2.6, 0, 1.7, 1.9, 1.7, "#7fe0c3", 0.45);
  shape3D("ball", 0, 2.6, 0, 0.7, 1.94, 1.74, "#ffd45e", 0.45);
  shape3D("ball", 0, 2.6, 0, 1.74, 1.94, 0.7, "#ffd45e", 0.45);
  for (const side of [-1, 1]) shape3D("box", side * 0.35, 0.6, 0, 0.06, 0.8, 0.06, "#5a3a22");
  shape3D("box", 0, 0.1, 0, 0.9, 0.5, 0.9, "#8a5a38");
}
function bakeCity() {
  bake3D("city" + cityNumber, () => { buildStreets(); buildings.forEach(buildBuilding); });
  bake3D("sky" + cityNumber, buildSky);
  if (!bakedShapes.balloon) bake3D("balloon", buildBalloon);
}

// The same flakes are used over and over. When one leaves the space around
// the camera, it comes back in on the other side.
function drawSnow(eye, time) {
  const wrap = (n) => ((n % 36) + 36) % 36 - 18;
  for (let i = 0; i < 90; i++) {
    const x = wrap(i * 7.3 + Math.sin(time + i) - eye[0]), y = wrap(i * 11.9 - time * 3 - eye[1]), z = wrap(i * 5.7 - eye[2]);
    shape3D("box", eye[0] + x, eye[1] + y, eye[2] + z, 0.12, 0.12, 0.12, "#ffffff", 1);
  }
}

function drawCity(eye, time) {
  gl.depthMask(false); // the sky is always behind everything
  drawBaked("sky" + cityNumber, eye[0], eye[1], eye[2]);
  gl.depthMask(true);
  drawBaked("city" + cityNumber);
  if (city.snow) drawSnow(eye, time);
  const next = state === "play" ? hero.hook || findBalloon() : null;
  for (const balloon of balloons) {
    if (Math.hypot(balloon.x - eye[0], balloon.z - eye[2]) > 105) continue;
    drawBaked("balloon", balloon.x, balloon.y, balloon.z);
    if (balloon === next) shape3D("ball", balloon.x, balloon.y + 2.6, balloon.z, 2.6, 2.8, 2.6, "#ffffff", 1, 0.35);
  }
}
