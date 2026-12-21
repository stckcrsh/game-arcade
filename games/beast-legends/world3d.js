// ============================================================
//  WORLD 3D: draws the map, the player and the battle arena in 3D.
//  The game rules in game.js still use flat spots (x and y in pixels).
//  Here 1 tile (40 pixels) becomes 1 big 3D step.
//  shape3D(shape, x, y, z, width, height, length, color, glow, seeThrough)
//  x is sideways, y is UP, z is toward the camera.
// ============================================================
const to3D = (pixels) => pixels / 40;

setUp3D();
addShape("tube", tubeCorners(14));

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

// Where does a 3D spot show up on the flat 800 x 480 screen? Used to put beasts and words in the right place.
function toScreen(x, height, z) {
  const m = cameraMatrix;
  const part = (row) => m[row] * x + m[4 + row] * height + m[8 + row] * z + m[12 + row];
  return { x: (part(0) / part(3) + 1) * 400, y: (1 - part(1) / part(3)) * 240 };
}

// ===== THE MAP =====
function drawTree(x, z) {
  shape3D("tube", x, 0, z, 0.1, 0.5, 0.1, "#7a5230");
  shape3D("cone", x, 0.35, z, 0.45, 0.8, 0.45, "#2f7a3a");
  shape3D("cone", x, 0.8, z, 0.32, 0.7, 0.32, "#3f9e48");
}

function drawGrass(x, z, time) {
  // Four little blades that sway in the wind.
  for (const [dx, dz] of [[-0.25, -0.2], [0.2, -0.25], [-0.2, 0.22], [0.22, 0.2]]) {
    const sway = Math.sin(time * 3 + x + z + dx * 5) * 0.06;
    shape3D("cone", x + dx + sway, 0, z + dz, 0.16, 0.5, 0.16, "#2a8a2a");
  }
}

function drawHouse(x, z) {
  shape3D("box", x, 0.3, z, 0.8, 0.6, 0.8, "#ffffff");
  shape3D("cone", x, 0.6, z, 0.65, 0.45, 0.65, "#e02a2a");
  // A glowing red cross on the front.
  shape3D("box", x, 0.35, z + 0.41, 0.25, 0.08, 0.02, "#ff3b3b", 1);
  shape3D("box", x, 0.35, z + 0.41, 0.08, 0.25, 0.02, "#ff3b3b", 1);
}

function drawTile(tile, column, row, time) {
  const x = column + 0.5; // the middle of the tile
  const z = row + 0.5;
  const groundColor = { ".": "#c9b77a", "g": "#4caf3f", "#": "#5aa845", "H": "#8fd46a" };
  if (tile === "~") {
    // Water sits a bit lower and shines.
    shape3D("box", x, -0.6, z, 1, 1, 1, "#1d5fb0");
    shape3D("box", x, -0.12 + Math.sin(time * 2 + x + z) * 0.02, z, 1, 0.02, 1, "#4fa8ff", 0.3, 0.8);
    return;
  }
  shape3D("box", x, -0.5, z, 1, 1, 1, groundColor[tile]);
  if (tile === "#") drawTree(x, z);
  if (tile === "g") drawGrass(x, z, time);
  if (tile === "H") drawHouse(x, z);
}

// A little trainer with a red cap. Legs and arms swing when walking.
function drawPlayer3D(x, z, facing, walking, time) {
  shape3D("disc", x, 0.02, z, 0.3, 1, 0.3, "#000000", 1, 0.25); // shadow
  save3D();
  move3D(x, 0, z);
  turnY(facing);
  stretch3D(0.4, 0.4, 0.4);
  const swing = walking ? Math.sin(time * 12) * 0.7 : 0;
  for (const side of [-1, 1]) {
    save3D(); // leg
    move3D(side * 0.2, 0.7, 0);
    turnX(swing * side);
    shape3D("box", 0, -0.35, 0, 0.28, 0.7, 0.3, "#2b2b55");
    restore3D();
    save3D(); // arm
    move3D(side * 0.5, 1.45, 0);
    turnX(-swing * side);
    shape3D("box", 0, -0.3, 0, 0.2, 0.7, 0.24, "#1f3fbf");
    restore3D();
  }
  shape3D("box", 0, 1.1, 0, 0.8, 0.85, 0.48, "#1f3fbf");
  shape3D("ball", 0, 1.9, 0, 0.42, 0.44, 0.42, "#ffd2a8");
  for (const side of [-1, 1]) shape3D("ball", side * 0.16, 1.93, 0.38, 0.06, 0.08, 0.06, "#111111");
  shape3D("ball", 0, 2.15, 0, 0.44, 0.3, 0.44, "#e02a2a"); // cap
  shape3D("box", 0, 2.12, 0.38, 0.5, 0.06, 0.4, "#e02a2a");  // cap brim
  restore3D();
}

// Draw one beast's 3D body. place has x, y, z and facing (which way it looks).
function drawBeast3D(name, place, size, time) {
  shape3D("disc", place.x, 0.04, place.z, 0.6 * size, 1, 0.6 * size, "#000000", 1, 0.3); // shadow
  save3D();
  move3D(place.x, place.y, place.z);
  turnY(place.facing);
  stretch3D(size, size, size);
  beastModels[name](time);
  restore3D();
}

// The camera floats above and behind the player.
function drawWorld3D(time) {
  const px = to3D(player.x);
  const pz = to3D(player.y);
  startFrame([px, 6, pz + 5], [px, 0, pz - 0.3], "#8fd0ff");
  map.forEach((row, rowNumber) => {
    for (let column = 0; column < row.length; column++) drawTile(row[column], column, rowNumber, time);
  });
  drawPlayer3D(px, pz, player.facing, player.walking, time);
  // Your first beast follows you around.
  const buddy = followerPlace();
  if (team.length > 0 && buddy) drawBeast3D(team[0].name, buddy, 0.4, time);
  finishFrame();
}

// ===== THE BATTLE ARENA =====
// Where each beast stands in the arena (x, z).
const arenaSpots = { mine: [-1.6, 1.2], wild: [1.8, -1.6] };

function drawPlatform(who, type, time) {
  const [x, z] = arenaSpots[who];
  shape3D("tube", x, -0.3, z, 1.3, 0.3, 1.3, "#7a6a50");
  shape3D("disc", x, 0.02, z, 1.15, 1, 1.15, typeColors[type], 0.6 + Math.sin(time * 4) * 0.2); // glowing ring
  shape3D("disc", x, 0.03, z, 0.95, 1, 0.95, "#5a9a3a");
}

// myName is your beast (or nothing), showWild says if the wild beast is out.
function drawArena3D(time, myName, wildName, showWild) {
  startFrame([-2.6, 3.6, 7.5], [0.3, -0.8, -0.8], "#8fd0ff");
  shape3D("box", 0, -0.5, -2, 40, 1, 40, "#6cc24a"); // the ground
  for (let i = 0; i < 14; i++) {
    // A ring of trees far behind the arena.
    const angle = Math.PI * 0.9 + (i / 13) * Math.PI * 1.2;
    const x = Math.cos(angle) * 9;
    const z = Math.sin(angle) * 9 - 2;
    save3D();
    move3D(x, 0, z);
    stretch3D(2.5, 2.5, 2.5);
    drawTree(0, 0);
    restore3D();
  }
  if (myName) {
    drawPlatform("mine", beastKinds[myName].type, time);
    drawBeast3D(myName, beastPlace3D("mine"), 1, time);
  }
  drawPlatform("wild", beastKinds[wildName].type, time);
  if (showWild) drawBeast3D(wildName, beastPlace3D("wild"), 1, time);
  finishFrame();
}
