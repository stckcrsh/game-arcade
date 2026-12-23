// ===== 3D WORLD SETTINGS =====
const worldEye = [0, 3.4, 10];     // where the camera is outside and in the studio
const worldLookAt = [0, 2.9, 0];   // what the camera looks at

// The game remembers places as flat spots from 0 to 800 (like player.x).
// This turns a flat spot into a 3D spot, so it lines up on screen even if it's further back (z).
function wx(x, z) {
  return (x - 400) * (worldEye[2] - z) / 603;
}

// ===== DRAW EVERYTHING IN 3D =====
function drawWorldWith3D() {
  pen.clearRect(0, 0, canvas.width, canvas.height); // see through to the 3D layer
  if (scene === "inside") {
    drawInside3D();
    drawInsideLabels();
    drawKids(); // hands, words and hints (see teach.js)
  } else {
    drawOutside3D();
    drawOutsideLabels();
  }
  drawComboFlash();
  drawMoveButtons();
  drawBagButton();
  drawWords();
}

// A quick white flash of light when a combo starts.
function drawComboFlash() {
  const { combo, progress } = readPose(player);
  if (!combo || progress > 0.15) return;
  pen.fillStyle = "rgba(255, 255, 255, " + (0.6 * (1 - progress / 0.15)) + ")";
  pen.fillRect(0, 0, canvas.width, canvas.height);
}

// ===== OUTSIDE =====
function drawOutside3D() {
  startFrame(worldEye, worldLookAt, look.sky);
  shape3D("box", 0, -0.05, -10, 60, 0.1, 30, look.ground);              // the ground
  shape3D("ball", -14, -7, -30, 14, 11, 8, look.ground);                // hills far away
  shape3D("ball", 12, -8, -34, 16, 12, 8, look.ground);

  drawTrickShop3D();
  drawShelter3D();
  drawStudio3D();
  for (const tree of trees) drawTree3D(tree);
  drawDancer3D(rival, wx(rival.x, 0), rival.facing * 0.9, rival.walkTime * 10 / Math.PI, 0);
  drawDancer3D(player, wx(player.x, 0.4), player.facing * 0.9, player.walkTime * 10 / Math.PI, 0.4);
  drawComboEffects3D(player, wx(player.x, 0.4), player.facing * 0.9, 0.4); // see dancers3d.js

  // Snowflakes, petals or leaves drifting down, in front of everything.
  if (look.falling) {
    const color = hexColor(look.falling);
    for (const flake of flakes) {
      shape3D("ball", wx(flake.x, 2), (groundY - flake.y) / 60, 2, 0.05, 0.05, 0.05, color, 0.5);
    }
  }
  finishFrame();
}

function drawTree3D(tree) {
  const x = wx(tree.x, -0.8);
  const wiggle = tree.shake > 0 ? Math.sin(tree.shake * 60) * 0.12 : 0;
  shape3D("box", x, 0.85, -0.8, 0.35, 1.7, 0.35, "#6b4226");                  // trunk
  shape3D("ball", x + wiggle, 2.4, -0.8, 1.0, 0.95, 1.0, look.leaves);        // leaves
  shape3D("ball", x + wiggle - 0.5, 2.0, -0.6, 0.6, 0.55, 0.6, look.leaves);
  shape3D("ball", x + wiggle + 0.5, 2.0, -0.6, 0.6, 0.55, 0.6, look.leaves);
  if (christmas) decorateTree3D(x + wiggle, tree.x);
}

// ===== CHRISTMAS =====
const lightColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];

// Twinkly balls on the front of a tree and a star on top.
function decorateTree3D(x, seed) {
  const spots = [[-0.5, 2.5], [0.45, 2.75], [0, 2.1], [-0.75, 1.95], [0.8, 2.0], [0.15, 3.0]];
  spots.forEach(([dx, y], i) => {
    const twinkle = 0.5 + Math.sin(discoSpin * 3 + i + seed) * 0.5;
    shape3D("ball", x + dx, y, 0.05, 0.11, 0.11, 0.11, lightColors[i % 5], twinkle);
  });
  shape3D("ball", x, 3.42, -0.8, 0.2, 0.2, 0.2, "#ffe066", 1); // the star
}

// A row of blinking lights along the front edge of a roof.
function drawRoofLights(x, y, z, width) {
  for (let i = 0; i < 7; i++) {
    const on = Math.sin(discoSpin * 4 - i) > 0 ? 1 : 0.2;
    shape3D("ball", x - width / 2 + (i + 0.5) * width / 7, y, z, 0.07, 0.07, 0.07, lightColors[i % 5], on);
  }
}

// A present with a ribbon and a bow.
function drawPresent3D(x, z, size, color) {
  shape3D("box", x, size / 2, z, size, size, size, color);
  shape3D("box", x, size / 2, z, size * 0.22, size * 1.02, size * 1.02, "#ffd23f");
  shape3D("box", x, size / 2, z, size * 1.02, size * 1.02, size * 0.22, "#ffd23f");
  shape3D("ball", x, size * 1.05, z, size * 0.3, size * 0.18, size * 0.3, "#ffd23f");
}

// A big Christmas tree for inside the studio, with presents under it.
function drawStudioTree(x, z) {
  shape3D("box", x, 0.3, z, 0.3, 0.6, 0.3, "#6b4226");
  shape3D("cone", x, 0.5, z, 1.1, 2.2, 1.1, "#2f7a3e");
  shape3D("cone", x, 1.7, z, 0.8, 1.8, 0.8, "#3c8f4a");
  for (let i = 0; i < 9; i++) {
    const up = 0.9 + (i % 3) * 0.65;
    const out = 0.95 - (i % 3) * 0.28;
    const twinkle = 0.5 + Math.sin(discoSpin * 3 + i) * 0.5;
    shape3D("ball", x + Math.sin(i * 2.4) * out, up, z + Math.cos(i * 2.4) * out, 0.11, 0.11, 0.11, lightColors[i % 5], twinkle);
  }
  shape3D("ball", x, 3.6, z, 0.22, 0.22, 0.22, "#ffe066", 1);
  drawPresent3D(x - 0.9, z + 0.5, 0.45, "#e02b2b");
  drawPresent3D(x + 0.8, z + 0.6, 0.35, "#4fb8ff");
  drawPresent3D(x + 0.1, z + 1.0, 0.4, "#b46bff");
}

// A pointy roof made of two tilted boards.
function drawRoof3D(x, y, z, width, depth, color) {
  for (const side of [1, -1]) {
    save3D();
    move3D(x + side * width * 0.25, y, z);
    turnZ(-side * 0.55);
    shape3D("box", 0, 0, 0, width * 0.62, 0.15, depth, color);
    restore3D();
  }
}

function drawShelter3D() {
  const z = -1.2;
  const x = wx(shelter.x, z);
  shape3D("box", x, 0.7, z, 1.8, 1.4, 1.6, "#8d5a3b");          // walls
  drawRoof3D(x, 1.7, z, 2.2, 1.9, "#5a3522");
  shape3D("box", x, 0.45, z + 0.81, 0.5, 0.9, 0.04, "#3b2416"); // door
  if (christmas) {
    drawRoofLights(x, 1.42, z + 0.85, 1.8);
    drawPresent3D(x + 0.65, z + 1.05, 0.3, "#e02b2b");
    drawPresent3D(x - 0.6, z + 1.1, 0.25, "#2e9e4f");
  }
}

function drawTrickShop3D() {
  const z = -1.2;
  const x = wx(trickShop.x, z);
  shape3D("box", x, 0.75, z, 1.5, 1.5, 1.5, "#ff8fc8");          // pink walls
  // A striped awning over the door.
  for (let i = 0; i < 5; i++) {
    shape3D("box", x - 0.6 + i * 0.3, 1.45, z + 0.95, 0.3, 0.08, 0.5, i % 2 ? "#ffffff" : "#9b30ff");
  }
  shape3D("box", x, 0.45, z + 0.76, 0.5, 0.9, 0.04, "#6a1b9a");  // door
  if (christmas) drawRoofLights(x, 1.52, z + 0.78, 1.5);
  // A big glowing star on top, so you can find it.
  shape3D("ball", x, 1.8 + Math.sin(discoSpin * 3) * 0.08, z, 0.22, 0.22, 0.22, "#ffd700", 1);
}

function drawStudio3D() {
  const z = -1.5;
  const x = wx(studio.x, z);
  if (piecesBuilt === 0) {
    // An empty lot with orange cones at the corners.
    for (const [dx, dz] of [[-1.1, -0.9], [1.1, -0.9], [-1.1, 0.9], [1.1, 0.9]]) {
      shape3D("cone", x + dx, 0, z + dz, 0.15, 0.45, 0.15, "#ff8c00");
    }
  }
  if (piecesBuilt >= 1) shape3D("box", x, 0.07, z, 2.6, 0.15, 2.2, "#c9a26b");   // floor
  if (piecesBuilt >= 2) shape3D("box", x, 1.05, z, 2.4, 1.8, 2.0, "#b388ff");    // walls
  if (piecesBuilt >= 2 && christmas) drawRoofLights(x, 1.92, z + 1.03, 2.4);
  if (piecesBuilt >= 3) drawRoof3D(x, 2.25, z, 2.9, 2.3, "#6a1b9a");            // roof
  if (piecesBuilt >= 4) {
    shape3D("box", x, 1.55, z + 1.02, 1.8, 0.4, 0.05, "#ffd700", 0.5);          // sign
    shape3D("box", x, 0.6, z + 1.02, 0.6, 1.1, 0.05, "#3b2416");                // door
  }
}

// Words on top of the 3D world, placed with toScreen so they sit on the right building.
function drawLabel(text, spot, color, size) {
  pen.font = "bold " + size + "px system-ui";
  pen.textAlign = "center";
  pen.fillStyle = color;
  pen.fillText(text, spot.x, spot.y);
}

function drawOutsideLabels() {
  const shopSpot = toScreen(wx(trickShop.x, -1.2), 1.15, -0.4);
  drawLabel("TRICK", { x: shopSpot.x, y: shopSpot.y - 8 }, "white", 13);
  drawLabel("SHOP", { x: shopSpot.x, y: shopSpot.y + 8 }, "white", 13);
  drawLabel("SHELTER", toScreen(wx(shelter.x, -1.2), 1.15, -0.4), "white", 13);
  if (studioDone()) drawLabel("DANCE STUDIO", toScreen(wx(studio.x, -1.5), 1.5, -0.45), "#6a1b9a", 13);

  const label = studioDone() ? "Press ↑ or tap to go in" : "Studio " + piecesBuilt + "/4  ($" + studioPieceCost + " each)";
  drawLabel(label, { x: studio.x, y: groundY + 22 }, "#222", 13);

  const nearRival = Math.abs(player.x - rival.x) < 35;
  drawLabel(nearRival ? "Press ↑ or tap to BATTLE!" : "⚔️ RIVAL", { x: rival.x, y: groundY - 150 }, "#222", 14);
  const nearShop = Math.abs(player.x - trickShop.x) < 40;
  if (nearShop) drawLabel("Press ↑ or tap the shop!", { x: trickShop.x + 50, y: groundY - 150 }, "#222", 14);
}

// ===== INSIDE THE STUDIO =====
function drawInside3D() {
  startFrame(worldEye, worldLookAt, "#3a1a5e");
  shape3D("box", 0, 3, -3.2, 30, 8, 0.2, "#3a1a5e");                    // back wall
  shape3D("box", 0.8, 2.6, -3.0, 9.4, 3.6, 0.05, "#c0c0c0");            // mirror frame
  shape3D("box", 0.8, 2.6, -2.95, 9, 3.3, 0.05, "#cfe8ff", 0.45);       // mirror
  shape3D("box", 0.8, 1.5, -2.7, 9, 0.08, 0.08, "#8b5a2b");             // ballet bar

  // Light-up dance floor. The tiles light up under you, and all of them when you dance.
  for (let col = 0; col < 10; col++) {
    const color = floorColors[(col + Math.floor(discoSpin * 2)) % floorColors.length];
    const under = Math.floor(player.x / 80) === col;
    const glow = under || busyDancing() ? 0.8 : 0.15;
    shape3D("box", wx(col * 80 + 40, 0), -0.05, -0.5, 1.28, 0.1, 6, color, glow);
  }

  shape3D("box", wx(40, -1.2), 1.0, -1.2, 0.9, 2.0, 0.1, "#6b4226");  // exit door
  drawDiscoBall3D(wx(680, -1), 5.2, -1);
  if (christmas) drawStudioTree(wx(760, -2), -2);

  for (const kid of kids) drawDancer3D(kid, wx(kid.x, -0.9), kid.facing * 0.5, 0, -0.9, kidSize);
  drawDancer3D(player, wx(player.x, 0.4), player.facing * 0.9, player.walkTime * 10 / Math.PI, 0.4);
  drawComboEffects3D(player, wx(player.x, 0.4), player.facing * 0.9, 0.4); // see dancers3d.js
  finishFrame();
}

function drawInsideLabels() {
  drawLabel("MY DANCE STUDIO", { x: canvas.width / 2, y: 125 }, "gold", 26);
  drawLabel("EXIT", toScreen(wx(40, -1.2), 2.2, -1.2), "white", 14);
}
