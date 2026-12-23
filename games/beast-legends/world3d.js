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
// Christmas lights twinkle in these colors.
const lightColors = ["#ff3b3b", "#ffd21f", "#3cdc3c", "#3b9bff", "#ff5ad2"];

function drawTree(x, z, time = 0) {
  shape3D("tube", x, 0, z, 0.1, 0.5, 0.1, "#7a5230");
  shape3D("cone", x, 0.35, z, 0.45, 0.8, 0.45, "#2f7a3a");
  shape3D("cone", x, 0.8, z, 0.32, 0.7, 0.32, "#3f9e48");
  if (!christmas) return;
  shape3D("cone", x, 1.25, z, 0.13, 0.25, 0.13, "#ffffff"); // snow on top
  // A ring of lights on each layer. Each light blinks at its own moment.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + x;
    const blink = Math.sin(time * 3 + i * 1.7 + x * 3 + z) > -0.3 ? 1 : 0.2;
    const color = lightColors[(i + Math.floor(x + z)) % lightColors.length];
    shape3D("ball", x + Math.cos(angle) * 0.36, 0.5, z + Math.sin(angle) * 0.36, 0.045, 0.045, 0.045, color, blink);
    shape3D("ball", x + Math.cos(angle + 0.5) * 0.24, 0.95, z + Math.sin(angle + 0.5) * 0.24, 0.04, 0.04, 0.04, color, blink);
  }
  // A gold star on top that spins.
  save3D();
  move3D(x, 1.55, z);
  turnY(time * 2);
  for (const tilt of [0, 1.26, 2.51, 3.77, 5.03]) {
    save3D();
    turnZ(tilt);
    shape3D("cone", 0, 0, 0, 0.05, 0.13, 0.03, "#ffd700", 1);
    restore3D();
  }
  restore3D();
}

// A wrapped present with a ribbon.
function drawPresent(x, z, size, color) {
  shape3D("box", x, size / 2, z, size, size, size, color);
  shape3D("box", x, size / 2, z, size * 1.02, size * 1.02, size * 0.2, "#ffd700");
  shape3D("box", x, size / 2, z, size * 0.2, size * 1.02, size * 1.02, "#ffd700");
  shape3D("ball", x, size, z, size * 0.18, size * 0.12, size * 0.18, "#ffd700");
}

// Snowflakes fall around a spot (x, z), then start again at the top.
function drawSnow(centerX, centerZ, time, spread) {
  for (let i = 0; i < 120; i++) {
    const fall = (time * 0.4 + (i * 0.618) % 1) % 1; // 0 at the top, 1 at the ground
    const x = centerX + (((i * 37) % 100) / 100 - 0.5) * spread + Math.sin(time + i) * 0.2;
    const z = centerZ + (((i * 71) % 100) / 100 - 0.5) * spread;
    shape3D("ball", x, 5 * (1 - fall), z, 0.055, 0.055, 0.055, "#ffffff", 1);
  }
}

function drawGrass(x, z, time) {
  // Four little blades that sway in the wind.
  for (const [dx, dz] of [[-0.25, -0.2], [0.2, -0.25], [-0.2, 0.22], [0.22, 0.2]]) {
    const sway = Math.sin(time * 3 + x + z + dx * 5) * 0.06;
    shape3D("cone", x + dx + sway, 0, z + dz, 0.16, 0.5, 0.16, "#2a8a2a");
  }
}

function drawHouse(x, z, time = 0) {
  shape3D("box", x, 0.3, z, 0.8, 0.6, 0.8, "#ffffff");
  shape3D("cone", x, 0.6, z, 0.65, 0.45, 0.65, "#e02a2a");
  // A glowing red cross on the front.
  shape3D("box", x, 0.35, z + 0.41, 0.25, 0.08, 0.02, "#ff3b3b", 1);
  shape3D("box", x, 0.35, z + 0.41, 0.08, 0.25, 0.02, "#ff3b3b", 1);
  if (!christmas) return;
  shape3D("cone", x, 0.95, z, 0.2, 0.15, 0.2, "#ffffff"); // snow on the roof
  for (let i = 0; i < 10; i++) {
    // Lights around the edge of the roof.
    const angle = (i / 10) * Math.PI * 2;
    const blink = Math.sin(time * 4 + i) > 0 ? 1 : 0.2;
    shape3D("ball", x + Math.cos(angle) * 0.62, 0.6, z + Math.sin(angle) * 0.62, 0.04, 0.04, 0.04, lightColors[i % lightColors.length], blink);
  }
}

function drawTile(tile, column, row, time) {
  const x = column + 0.5; // the middle of the tile
  const z = row + 0.5;
  const summer = { ".": "#c9b77a", "g": "#4caf3f", "#": "#5aa845", "H": "#8fd46a" };
  const winter = { ".": "#f2f6ff", "g": "#5cb84f", "#": "#e6eef8", "H": "#f2f6ff" };
  const groundColor = christmas ? winter : summer;
  if (tile === "~") {
    // Water sits a bit lower and shines. At Christmas it is frozen ice.
    shape3D("box", x, -0.6, z, 1, 1, 1, christmas ? "#9fd4f5" : "#1d5fb0");
    shape3D("box", x, -0.12 + Math.sin(time * 2 + x + z) * 0.02, z, 1, 0.02, 1, christmas ? "#d8f2ff" : "#4fa8ff", 0.3, 0.8);
    return;
  }
  shape3D("box", x, -0.5, z, 1, 1, 1, groundColor[tile]);
  if (tile === "#") {
    drawTree(x, z, time);
    // Some trees get a present. The math picks the same trees every time.
    if (christmas && (column * 7 + row * 13) % 4 === 0) {
      drawPresent(x + 0.3, z + 0.32, 0.22, lightColors[(column + row) % lightColors.length]);
    }
  }
  if (tile === "g") drawGrass(x, z, time);
  if (tile === "H") drawHouse(x, z, time);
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
  if (christmas) {
    shape3D("tube", 0, 2.1, 0, 0.46, 0.14, 0.46, "#ffffff"); // fluffy hat brim
    save3D(); // a floppy Santa hat that leans back
    move3D(0, 2.22, 0);
    turnX(-0.35);
    shape3D("cone", 0, 0, 0, 0.4, 0.75, 0.4, "#e02a2a");
    shape3D("ball", 0, 0.75, 0, 0.12, 0.12, 0.12, "#ffffff"); // pom-pom
    restore3D();
  } else {
    shape3D("ball", 0, 2.15, 0, 0.44, 0.3, 0.44, "#e02a2a"); // cap
    shape3D("box", 0, 2.12, 0.38, 0.5, 0.06, 0.4, "#e02a2a");  // cap brim
  }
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
  startFrame([px, 6, pz + 5], [px, 0, pz - 0.3], christmas ? "#b8d4ee" : "#8fd0ff");
  map.forEach((row, rowNumber) => {
    for (let column = 0; column < row.length; column++) drawTile(row[column], column, rowNumber, time);
  });
  drawPlayer3D(px, pz, player.facing, player.walking, time);
  // Your first beast follows you around.
  const buddy = followerPlace();
  if (team.length > 0 && buddy) drawBeast3D(team[0].name, buddy, 0.4, time);
  if (christmas) drawSnow(px, pz, time, 12);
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
  startFrame([-2.6, 3.6, 7.5], [0.3, -0.8, -0.8], christmas ? "#b8d4ee" : "#8fd0ff");
  shape3D("box", 0, -0.5, -2, 40, 1, 40, christmas ? "#eef4fc" : "#6cc24a"); // the ground
  for (let i = 0; i < 14; i++) {
    // A ring of trees far behind the arena.
    const angle = Math.PI * 0.9 + (i / 13) * Math.PI * 1.2;
    const x = Math.cos(angle) * 9;
    const z = Math.sin(angle) * 9 - 2;
    save3D();
    move3D(x, 0, z);
    stretch3D(2.5, 2.5, 2.5);
    drawTree(0, 0, time + i);
    restore3D();
  }
  if (myName) {
    drawPlatform("mine", beastKinds[myName].type, time);
    drawBeast3D(myName, beastPlace3D("mine"), 1, time);
  }
  drawPlatform("wild", beastKinds[wildName].type, time);
  if (showWild) drawBeast3D(wildName, beastPlace3D("wild"), 1, time);
  if (christmas) drawSnow(0, -1, time, 14);
  finishFrame();
}
