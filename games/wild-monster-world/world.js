// ============================================================
//  WORLD: the 3D people and places, and the camera.
//  The game rules use flat spots from 0 to 800. These turn them
//  into 3D spots, where 25 flat steps is 1 big 3D step.
// ============================================================
const to3DX = (x) => (x - 400) / 25;
const to3DZ = (y) => (y - 280) / 25;
let worldTime = 0; // used to make things wiggle and bob

function setUpWorld() {
  setUp3D();
  addShape("tube", tubeCorners(14));
}

function tubeCorners(slices) { // a round post, from height 0 to 1
  const list = [];
  for (let i = 0; i < slices; i++) {
    const a = (2 * Math.PI * i) / slices;
    const b = (2 * Math.PI * (i + 1)) / slices;
    const [ax, az, bx, bz] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    list.push(ax, 0, az, bx, 0, bz, bx, 1, bz, ax, 0, az, bx, 1, bz, ax, 1, az); // side
    list.push(0, 1, 0, ax, 1, az, bx, 1, bz); // lid
  }
  return list;
}

// Where does a 3D spot show up on the flat screen? Used for name tags and touch.
function toScreen(x, height, z) {
  const m = cameraMatrix;
  const part = (row) => m[row] * x + m[4 + row] * height + m[8 + row] * z + m[12 + row];
  return { x: (part(0) / part(3) + 1) * 400, y: (1 - part(1) / part(3)) * 250 };
}

function skyColor() {
  return areaNumber === 2 ? "#e59a6f" : "#9fdcf5";
}

// ===== PEOPLE AND MONSTERS =====
function drawMonster3D(monster, x, z, facing, size, height = 0) {
  shape3D("disc", x, 0.06, z, size, 1, size, "#000000", 1, 0.25); // shadow
  save3D();
  move3D(x, height, z);
  turnY(facing);
  stretch3D(size, size, size);
  monster.model(worldTime);
  restore3D();
}

function drawPerson(x, z, facing, look, size = 1) {
  shape3D("disc", x, 0.06, z, 0.7 * size, 1, 0.7 * size, "#000000", 1, 0.25);
  save3D();
  move3D(x, 0, z);
  turnY(facing);
  stretch3D(size, size, size);
  const swing = look.walking ? Math.sin(worldTime * 12) * 0.7 : 0;
  for (const side of [-1, 1]) {
    save3D(); // leg
    move3D(side * 0.2, 0.7, 0);
    turnX(swing * side);
    shape3D("box", 0, -0.35, 0, 0.28, 0.7, 0.3, "#34495e");
    restore3D();
    save3D(); // arm
    move3D(side * 0.5, 1.45, 0);
    turnX(-swing * side);
    shape3D("box", 0, -0.3, 0, 0.2, 0.7, 0.24, look.shirt);
    restore3D();
  }
  shape3D("box", 0, 1.1, 0, 0.8, 0.85, 0.48, look.shirt);
  shape3D("ball", 0, 1.9, 0, 0.42, 0.44, 0.42, look.skin);
  for (const side of [-1, 1]) shape3D("ball", side * 0.16, 1.93, 0.38, 0.06, 0.08, 0.06, "#111111");
  shape3D("tube", 0, 2.12, 0, 0.62, 0.07, 0.62, look.hat);
  if (look.pointy) shape3D("cone", 0, 2.17, 0, 0.42, 0.95, 0.42, look.hat);
  else shape3D("ball", 0, 2.18, 0, 0.4, 0.34, 0.4, look.hat);
  restore3D();
}

function drawPlayer3D(x, z, facing, walking) {
  drawPerson(x, z, facing, { shirt: "#e4572e", hat: "#2d6a6a", skin: "#e8b98d", walking });
}

function drawBattler3D(x, z, facing, size) {
  const battler = battlers[areaNumber];
  drawPerson(x, z, facing, { shirt: battler.shirt, hat: battler.hat, skin: "#b97f56", pointy: true }, size);
}

// ===== PLACES =====
function drawTree(x, z, size) {
  shape3D("tube", x, 0, z, 0.3 * size, 1.3 * size, 0.3 * size, "#7a5230");
  shape3D("cone", x, size, z, 1.5 * size, 2.3 * size, 1.5 * size, "#3f8f47");
  shape3D("cone", x, 2.2 * size, z, 1.1 * size, 2 * size, 1.1 * size, "#56a955");
}

function drawPalm(x, z) {
  shape3D("tube", x, 0, z, 0.22, 3.6, 0.22, "#a87947");
  for (let i = 0; i < 6; i++) {
    save3D();
    move3D(x, 3.6, z);
    turnY((i / 6) * Math.PI * 2);
    turnX(0.35);
    shape3D("ball", 0, 0, 1, 0.3, 0.08, 1.2, "#4fa657");
    restore3D();
  }
}

function drawPlace() {
  shape3D("box", 0, -0.5, 0, 400, 1, 400, areas[areaNumber].ground);
  if (areaNumber === 0) drawMeadow();
  if (areaNumber === 1) drawBeach();
  if (areaNumber === 2) drawVolcano();

  // Arrows show which sides lead to another area.
  for (const side of [-1, 1]) {
    if (!areas[areaNumber + side]) continue;
    save3D();
    move3D(side * (15.2 + Math.sin(worldTime * 4) * 0.25), 1.3, 0);
    turnZ((-side * Math.PI) / 2);
    shape3D("cone", 0, 0, 0, 0.8, 1.4, 0.4, "#ffffff", 1);
    restore3D();
  }
}

function drawMeadow() {
  for (let i = 0; i < 15; i++) drawTree(-28 + i * 4, -14 - (i % 3) * 2, 1 + (i % 4) * 0.15);
  for (const side of [-1, 1]) {
    for (const z of [-9, -4, 5, 10]) drawTree(side * (19 + Math.abs(z % 3)), z, 1);
  }
  for (let i = 0; i < 32; i++) {
    const x = ((i * 137) % 320) / 10 - 16;
    const z = ((i * 83) % 220) / 10 - 11;
    shape3D("ball", x, 0.12, z, 0.16, 0.14, 0.16, i % 2 ? "#ffffff" : "#ffd166");
  }
}

function drawBeach() {
  const wave = Math.sin(worldTime) * 0.4;
  shape3D("box", 0, -0.42, -113 + wave, 400, 1, 200, "#d9f5fa");
  shape3D("box", 0, -0.38, -114 + wave, 400, 1, 200, "#3aa7cf");
  for (const [x, z] of [[-18.5, -8], [-20, 3], [19, -6], [21, 6], [-22, 10]]) drawPalm(x, z);
  for (let i = 0; i < 18; i++) {
    const x = ((i * 173) % 320) / 10 - 16;
    const z = ((i * 97) % 210) / 10 - 10;
    shape3D("ball", x, 0.06, z, 0.26, 0.14, 0.2, i % 2 ? "#f7a8a0" : "#ffffff");
  }
}

function drawVolcano() {
  shape3D("cone", 0, 0, -34, 22, 20, 16, "#4a3234");
  shape3D("cone", 0, 13.6, -34, 7.3, 6.8, 5.5, "#ff6b3d", 1);
  for (let i = 0; i < 5; i++) { // puffs of smoke going up
    const rise = (worldTime * 0.25 + i / 5) % 1;
    const size = 1 + rise * 2.5;
    shape3D("ball", Math.sin(i * 9) * 2, 20 + rise * 8, -34, size, size, size, "#6b5a5c", 0.4, 0.7 * (1 - rise));
  }
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    shape3D("ball", side * (19 + (i % 3) * 2), 0.5, -12 + i * 2, 1.3, 1.6, 1.2, "#5d4144");
  }
  for (let i = 0; i < 9; i++) {
    const x = ((i * 191) % 300) / 10 - 15;
    const z = ((i * 89) % 200) / 10 - 10;
    shape3D("disc", x, 0.03, z, 1.2, 1, 0.8, "#ff8a3d", 1);
  }
}

// ===== CAMERAS =====
function startWalkCamera() {
  const x = to3DX(player.x) * 0.85;
  const z = to3DZ(player.y);
  startFrame([x, 10, z + 16], [x, 1, z - 1], skyColor());
}

// A still camera for meeting and battling.
function startCloseCamera() {
  startFrame([0, 5, 16], [0, 1.4, 0], skyColor());
  drawPlace();
}

function drawWalk3D() {
  startWalkCamera();
  drawPlace();
  for (const coin of groundCoins) {
    save3D();
    move3D(to3DX(coin.x), 0.7, to3DZ(coin.y));
    turnY(worldTime * 4);
    shape3D("ball", 0, 0, 0, 0.45, 0.45, 0.12, "#ffd23f", 0.6);
    restore3D();
  }
  if (wild) {
    const hop = Math.abs(Math.sin(worldTime * 6)) * 0.25;
    drawMonster3D(wild.monster, to3DX(wild.x), to3DZ(wild.y), wild.facing || 0, 0.9, hop);
  }
  drawBattler3D(to3DX(battlerSpot.x), to3DZ(battlerSpot.y), 0, 1);
  const buddyHop = buddy.walking ? Math.abs(Math.sin(worldTime * 10)) * 0.25 : 0;
  drawMonster3D(starter, to3DX(buddy.x), to3DZ(buddy.y), buddy.facing, 0.8, buddyHop);
  drawPlayer3D(to3DX(player.x), to3DZ(player.y), player.facing, player.walking);
  finishFrame();
}
