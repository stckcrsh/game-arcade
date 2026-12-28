// ===== THE 3D BOARD =====
// The map is planned in "map pixels" (in game.js). Here we turn it into 3D:
// map x becomes 3D x, map y becomes 3D z (toward you), and 3D y is up.
// All the 3D shapes come from engine3d.js: box, ball, cone and disc.
// Other 3D files: characters3d.js (the players), scenery3d.js (trees, houses...),
// effects3d.js (coins, confetti, dust).

// ===== 3D SETTINGS =====
const unit3D = 40;          // map pixels in one 3D step
const cameraHeight = 13;    // how high the camera floats above the player
const cameraBack = 11;      // how far behind the player the camera is
const skyColor = "#8fd3ff";

const labels = []; // words and emoji to draw on top of the 3D picture

// Turn a map pixel into a 3D step.
function to3D(px) { return px / unit3D; }

// Is this map spot close enough to the camera to bother drawing?
function onCamera(px, py, extra = 0) {
  const dx = px - camera.x, dy = py - camera.y;
  return Math.abs(dx) < 1100 + extra && dy > -900 - extra && dy < 450 + extra;
}

// Where a 3D spot shows up on the flat screen. scale is bigger for close things.
function toScreen(x, y, z) {
  const m = cameraMatrix;
  if (!m) return null;
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (cw <= 0.1) return null; // behind the camera
  return {
    x: (cx / cw + 1) / 2 * canvas.width,
    y: (1 - cy / cw) / 2 * canvas.height,
    scale: 17 / cw,
  };
}

// Remember some words to draw on top later, stuck to a 3D spot.
function label3D(x, y, z, text, size, color = "white", outline = true, alpha = 1) {
  labels.push({ x, y, z, text, size, color, outline, alpha });
}

// A flat oval lying on the ground, like a puddle or a patch of sand.
function oval3D(oval, extra, height, color, glow = 0, alpha = 1) {
  shape3D("disc", to3D(oval.x), height, to3D(oval.y), to3D(oval.width + extra), 1, to3D(oval.height + extra), color, glow, alpha);
}

// A box that goes from one 3D spot to another (used for the road).
function beam3D(x1, z1, x2, z2, height, thick, wide, color) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  save3D();
  move3D((x1 + x2) / 2, height, (z1 + z2) / 2);
  turnY(-Math.atan2(z2 - z1, x2 - x1));
  shape3D("box", 0, 0, 0, length, thick, wide, color);
  restore3D();
}

function drawBoard3D() {
  const now = performance.now() / 1000;
  labels.length = 0;
  const lookX = to3D(camera.x), lookZ = to3D(camera.y + 10);
  const move = cameraMove(now); // animate.js: zooming, drifting and shaking
  startFrame([lookX + move.x, cameraHeight * move.zoom, lookZ + cameraBack * move.zoom + move.z], [lookX, 0, lookZ], skyColor);

  watchForEffects(now);   // effects3d.js: notices coins, stars and landings
  drawLand3D(now);
  drawRoad3D();
  drawSpaces3D(now);
  drawThumps3D(now);
  drawTrail3D(now);
  drawClouds3D(now);
  scenery.forEach((thing) => { if (onCamera(thing.x, thing.y, 200)) drawMovingThing3D(thing, now); });
  drawLiveScenery3D(now); // scenery3d.js: things that move around
  drawSigns3D();
  starSpaces.forEach((s) => drawStarBlock3D(spaces[s], now));
  if (state === "choosing") drawArrows3D(now);
  players.forEach((_, i) => drawPlayer3D(i, now)); // characters3d.js
  if (["rolling", "showRoll", "moving", "choosing", "buying"].includes(state)) drawDice3D(now);
  drawEffects3D(now);     // effects3d.js
  finishFrame();
  drawLabels();
}

// ----- The ground, water, sand and lava -----
function drawLand3D(now) {
  shape3D("box", 40, -0.5, 25, 140, 1, 100, "#58b84f"); // grass under everything
  for (let i = 0; i < 60; i++) {
    const x = -300 + fixedRandom(i + 7) * 3200, y = fixedRandom(i + 77) * 2100;
    if (onCamera(x, y, 100)) oval3D({ x, y, width: 90, height: 50 }, 0, 0.01, i % 2 ? "#63c45a" : "#4fa847");
  }
  // Cloud shadows slowly drifting across the land.
  for (let i = 0; i < 6; i++) {
    const x = ((fixedRandom(i + 40) * 3600 + now * 25) % 3800) - 400, y = fixedRandom(i + 41) * 2000;
    if (onCamera(x, y, 300)) oval3D({ x, y, width: 260, height: 140 }, 0, 0.045, "#000000", 0, 0.07);
  }
  oval3D(forest, 40, 0.02, "#2f6b34");
  oval3D(forest, 0, 0.03, "#24572a");
  oval3D(beach, 0, 0.02, "#f3dd9a");
  shape3D("box", to3D(oceanEdge) + 1.5, 0.01, 25, 3, 0.02, 100, "#f3dd9a");
  drawOcean3D(now);
  drawLava3D(now);
  drawLake3D(now);
}

function drawOcean3D(now) {
  shape3D("box", to3D(oceanEdge) - 50, -0.135, 25, 100, 0.3, 100, "#2a8fd6");
  shape3D("box", to3D(oceanEdge) - 2.5, 0.012, 25, 5, 0.01, 100, "#45a8e8"); // shallow water
  for (let y = -200; y < 2300; y += 90) {
    if (!onCamera(oceanEdge, y, 100)) continue;
    const wiggle = Math.sin(now * 2 + y) * 0.3;
    shape3D("box", to3D(oceanEdge) - 0.4 + wiggle, 0.03, to3D(y), 0.25, 0.05, 1.6, "#d8f0ff");
    shape3D("box", to3D(oceanEdge) - 3 + wiggle * 0.6, 0.025, to3D(y + 45), 0.15, 0.04, 1, "#9fd4f5");
  }
}

function drawLava3D(now) {
  oval3D(lavaCave, 30, 0.02, "#3b2c2c");
  oval3D(lavaCave, 0, 0.03, "#4d3a36");
  // Cracks of glowing lava in the rock.
  for (let i = 0; i < 10; i++) {
    const px = lavaCave.x + (fixedRandom(i + 900) - 0.5) * 400, py = lavaCave.y + (fixedRandom(i + 950) - 0.5) * 800;
    if (!insideOval(lavaCave, px, py, -40) || nearPath(px, py, 60)) continue;
    save3D(); move3D(to3D(px), 0.035, to3D(py)); turnY(i);
    shape3D("box", 0, 0, 0, 1.2, 0.01, 0.06, "#ff7b00", 0.8 + Math.sin(now * 2 + i) * 0.2);
    restore3D();
  }
  lavaPools.forEach((pool, i) => {
    if (!onCamera(pool.x, pool.y, 200)) return;
    oval3D(pool, 14, 0.035, "#2a1f1f");
    oval3D(pool, 8 + Math.sin(now * 3 + i) * 6, 0.04, "#ff5a00", 1);
    oval3D(pool, -12, 0.05, "#ffb300", 1);
    for (let b = 0; b < 2; b++) { // bubbles that grow, rise and pop
      const bubble = (now * 0.8 + i * 0.37 + b * 0.5) % 1;
      const r = 0.1 + bubble * 0.25;
      shape3D("ball", to3D(pool.x) + Math.sin(i * 5 + b * 2) * 0.6, 0.05 + bubble * 0.4, to3D(pool.y) + b * 0.3 - 0.15, r, r, r, "#ffe08a", 1, 1 - bubble * 0.8);
    }
    // Every few seconds a pool shoots up like a geyser!
    const geyser = (now + i * 1.7) % 6;
    if (geyser < 1.2) {
      const height = Math.sin((geyser / 1.2) * Math.PI) * 3.5;
      for (let k = 0; k < 6; k++) {
        const y = (k / 6) * height;
        const r = 0.35 - k * 0.04;
        shape3D("ball", to3D(pool.x) + Math.sin(now * 9 + k) * 0.08, y + 0.1, to3D(pool.y), r, r, r, k % 2 ? "#ff8c00" : "#ffd000", 1);
      }
    }
  });
}

function drawLake3D(now) {
  const lx = to3D(lake.x), lz = to3D(lake.y);
  oval3D(lake, 22, 0.033, "#c9b27c"); // a sandy shore
  oval3D(lake, 12, 0.036, "#3a7d3a");
  oval3D(lake, 0, 0.04, "#2f8fd8");
  oval3D(lake, -40, 0.043, "#3fa3e8");
  oval3D({ x: lake.x - 50, y: lake.y - 40, width: 90, height: 40 }, 0, 0.046, "#7cc8f5");
  // Lily pads, some with pink flowers.
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, d = 0.55 + fixedRandom(i + 60) * 0.35;
    const x = lx + Math.cos(a) * to3D(lake.width) * d, z = lz + Math.sin(a) * to3D(lake.height) * d;
    shape3D("disc", x, 0.05, z, 0.4, 1, 0.4, "#2e9e4a");
    if (i % 2 === 0) shape3D("ball", x + 0.1, 0.1, z, 0.12, 0.08, 0.12, "#ff8fc7");
  }
  // Reeds and cattails around the edge.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const px = lake.x + Math.cos(a) * (lake.width + 10), py = lake.y + Math.sin(a) * (lake.height + 10);
    if (nearPath(px, py, 70) || i % 3 === 0) continue;
    const sway = Math.sin(now * 1.5 + i) * 0.08;
    shape3D("box", to3D(px) + sway, 0.55, to3D(py), 0.05, 1.1, 0.05, "#4f8a2b");
    shape3D("box", to3D(px) + sway * 1.3, 1.05, to3D(py), 0.1, 0.3, 0.1, "#7a4a24");
  }
  // Ducks and a fish swimming in circles, with ripples behind them.
  for (let i = 0; i < 3; i++) {
    const angle = now * 0.4 + i * 2.1;
    const x = to3D(lake.x + Math.cos(angle) * 130), z = to3D(lake.y + Math.sin(angle) * 80);
    const ripple = (now * 0.7 + i * 0.3) % 1;
    shape3D("disc", x, 0.05, z, 0.4 + ripple * 0.6, 1, 0.3 + ripple * 0.45, "#ffffff", 0, 0.35 * (1 - ripple));
    if (i === 2) {
      const jump = Math.max(0, Math.sin(now * 1.3)) ** 6 * 1.2; // sometimes the fish jumps!
      shape3D("ball", x, 0.05 + jump, z, 0.35, 0.15, 0.2, "#ff9f43");
      shape3D("cone", x - 0.35, 0.05 + jump, z, 0.12, 0.2, 0.15, "#ff7f1f");
    } else {
      const facing = Math.sin(angle) > 0 ? -1 : 1; // which way it's swimming
      shape3D("ball", x, 0.25, z, 0.4, 0.28, 0.3, "#f5f5f5"); // body
      shape3D("ball", x - 0.3 * facing, 0.38, z, 0.15, 0.15, 0.2, "#e8e8e8"); // tail
      shape3D("ball", x + 0.3 * facing, 0.6, z, 0.18, 0.18, 0.18, "#1e7a3a"); // head
      shape3D("box", x + 0.5 * facing, 0.58, z, 0.18, 0.06, 0.1, "#ff9f1a"); // beak
      shape3D("ball", x + 0.35 * facing, 0.65, z + 0.15, 0.04, 0.04, 0.04, "#111111"); // eye
    }
  }
}

// ----- The road between spaces, with pebbles along the edges -----
function drawRoad3D() {
  spaces.forEach((space, index) => {
    space.next.forEach((n) => {
      const other = spaces[n];
      if (!onCamera(space.x, space.y, 150) && !onCamera(other.x, other.y, 150)) return;
      const x1 = to3D(space.x), z1 = to3D(space.y), x2 = to3D(other.x), z2 = to3D(other.y);
      beam3D(x1, z1, x2, z2, 0.05, 0.1, 1.1, "#b9925a");
      beam3D(x1, z1, x2, z2, 0.07, 0.1, 0.8, "#ecd59b");
      // Two pebbles on the sides of every piece of road.
      const length = Math.hypot(x2 - x1, z2 - z1), sideX = -(z2 - z1) / length, sideZ = (x2 - x1) / length;
      for (let k = 0; k < 2; k++) {
        const t = 0.3 + fixedRandom(index * 7 + k) * 0.4, side = k ? 0.62 : -0.62;
        const r = 0.08 + fixedRandom(index * 3 + k) * 0.06;
        shape3D("ball", x1 + (x2 - x1) * t + sideX * side, 0.1, z1 + (z2 - z1) * t + sideZ * side, r, r * 0.6, r, k ? "#a7a29a" : "#c4beb3");
      }
    });
  });
}

// ----- The spaces: round tiles with a symbol on top -----
function drawSpaces3D(now) {
  const colors = { blue: "#2f7bff", red: "#ff3b3b", start: "#ffffff", fork: "#9b59ff", lucky: "#22b866" };
  const darker = { blue: "#1f56c2", red: "#c42626", start: "#cccccc", fork: "#6e3bc4", lucky: "#178a4b" };
  spaces.forEach((space, index) => {
    if (!onCamera(space.x, space.y)) return;
    const x = to3D(space.x), z = to3D(space.y);
    save3D();
    move3D(0, tileLift(index, now), 0); // tiles ripple, and dip when you land
    shape3D("disc", x + 0.1, 0.09, z + 0.14, 0.85, 1, 0.8, "#000000", 0, 0.25); // shadow
    shape3D("ball", x, 0.12, z, 0.8, 0.13, 0.8, darker[space.type]); // a rounded puck
    shape3D("disc", x, 0.248, z, 0.74, 1, 0.74, "#ffffff");
    shape3D("disc", x, 0.25, z, 0.62, 1, 0.62, colors[space.type]);
    shape3D("disc", x - 0.18, 0.252, z - 0.2, 0.18, 1, 0.1, "#ffffff", 0, 0.35); // a shiny spot
    // Plus and minus are made of little white bars.
    if (space.type === "blue" || space.type === "red") shape3D("box", x, 0.27, z, 0.5, 0.03, 0.13, "#ffffff");
    if (space.type === "blue") shape3D("box", x, 0.27, z, 0.13, 0.03, 0.5, "#ffffff");
    if (space.type === "lucky") label3D(x, 0.3 + Math.sin(now * 3 + x) * 0.08, z, "?", 34);
    if (space.type === "start") {
      label3D(x, 0.28, z, "GO", 22, "#222", false);
      // A checkered flag waving in the wind.
      shape3D("box", x + 0.9, 1.1, z - 0.4, 0.07, 2.2, 0.07, "#dddddd");
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const wave = Math.sin(now * 5 - c) * 0.06;
          shape3D("box", x + 1.05 + c * 0.2, 2.05 - r * 0.2, z - 0.4 + wave, 0.2, 0.2, 0.02, (r + c) % 2 ? "#111111" : "#ffffff");
        }
      }
    }
    if (space.type === "fork") {
      // A signpost with two arrows.
      shape3D("box", x - 0.85, 0.8, z - 0.3, 0.1, 1.6, 0.1, "#6b4423");
      shape3D("box", x - 0.55, 1.4, z - 0.3, 0.6, 0.18, 0.05, "#a0703f");
      shape3D("box", x - 1.15, 1.1, z - 0.3, 0.6, 0.18, 0.05, "#a0703f");
      label3D(x, 0.28, z, "🪧", 26, "white", false);
    }
    restore3D();
  });
}

// Wooden signs that name the side paths.
function drawSigns3D() {
  sidePaths.forEach((side) => {
    const [px, py] = side.sign;
    if (!onCamera(px, py, 200)) return;
    const x = to3D(px), z = to3D(py);
    shape3D("box", x - 1.6, 0.75, z, 0.15, 1.5, 0.15, "#6b4423");
    shape3D("box", x + 1.6, 0.75, z, 0.15, 1.5, 0.15, "#6b4423");
    shape3D("box", x, 1.5, z, 4.2, 0.85, 0.12, "#a0703f");
    shape3D("box", x, 1.5, z + 0.04, 4.4, 0.1, 0.1, "#6b4423");
    shape3D("box", x, 1.95, z + 0.04, 4.4, 0.1, 0.1, "#6b4423");
    label3D(x, 1.5, z + 0.1, side.name, 20);
  });
}

// A spinning golden block floating above its space, with a light beam and sparkles.
function drawStarBlock3D(space, now) {
  if (!onCamera(space.x, space.y, 300)) return;
  const x = to3D(space.x), z = to3D(space.y), y = 2.3 + Math.sin(now * 3 + x) * 0.15;
  shape3D("box", x, 2.5, z, 0.35, 5, 0.35, "#fff3a0", 1, 0.12); // light beam you can see from far away
  save3D();
  move3D(x, y, z);
  turnY(now * 1.5);
  shape3D("box", 0, 0, 0, 1.1, 1.1, 1.1, "#ffd700", 0.25);
  shape3D("box", 0, 0, 0, 1.18, 0.3, 0.3, "#ff9f1a");
  shape3D("box", 0, 0, 0, 0.3, 1.18, 0.3, "#ff9f1a");
  restore3D();
  for (let i = 0; i < 4; i++) { // sparkles flying around it
    const a = now * 2 + i * (Math.PI / 2);
    const r = 0.08 + Math.abs(Math.sin(now * 4 + i)) * 0.06;
    shape3D("ball", x + Math.cos(a) * 1.1, y + Math.sin(now * 3 + i) * 0.5, z + Math.sin(a) * 1.1, r, r, r, "#fffbd0", 1);
  }
  shape3D("disc", x, 0.26, z, 0.45, 1, 0.45, "#000000", 0, 0.25); // its shadow
  label3D(x, y, z + 0.6, "⭐", 34, "white", false);
}

// Big 3D arrows at a fork, the same colors as the cards. The picked one glows and bounces.
function drawArrows3D(now) {
  const here = spaces[players[turn].space];
  here.next.forEach((option, i) => {
    const spot = arrowSpot(option);
    const angle = Math.atan2(spaces[option].y - here.y, spaces[option].x - here.x);
    const picked = i === choice;
    const color = choiceColors[i];
    save3D();
    move3D(to3D(spot.x), 0.6, to3D(spot.y));
    turnY(-angle);
    move3D(picked ? Math.sin(now * 8) * 0.2 : 0, 0, 0);
    shape3D("box", -0.3, 0, 0, 0.8, 0.2, 0.35, color, picked ? 0.4 : 0);
    turnZ(-Math.PI / 2); // tip the cone over so it points forward
    shape3D("cone", 0, 0.1, 0, 0.2, 0.7, 0.55, color, picked ? 0.4 : 0);
    restore3D();
    label3D(to3D(spot.x), 1.4, to3D(spot.y), String(i + 1), picked ? 34 : 24);
  });
}

// ----- The dice, with real dots -----
// Opposite sides add up to 7, like a real dice.
const diceFaces = [
  { n: 1, axis: "z", sign: 1 }, { n: 6, axis: "z", sign: -1 },
  { n: 2, axis: "x", sign: 1 }, { n: 5, axis: "x", sign: -1 },
  { n: 3, axis: "y", sign: 1 }, { n: 4, axis: "y", sign: -1 },
];
const diceDots = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function drawDice3D(now) {
  const spot = playerSpot(turn);
  const x = to3D(spot.x), z = to3D(spot.y + 10 + spot.height), y = 3.3 + spot.height / 30;
  const number = state === "rolling" ? diceNumber : stepsLeft;
  save3D();
  // When you roll, the dice drops, bounces and spins until it settles.
  const settle = state === "showRoll" && !message ? clamp01(stateAge(now) / 0.6) : 1;
  move3D(x, y + Math.sin(now * 3) * 0.08 + Math.abs(Math.cos(settle * Math.PI * 2.5)) * (1 - settle) * 1.6, z);
  const pop = 1 + Math.sin(settle * Math.PI) * 0.45 * animationPower;
  stretch3D(pop, pop, pop);
  turnY((1 - easeOut(settle)) * 9);
  if (state === "rolling") {
    turnX(now * 7); turnY(now * 5); // tumbling
  } else {
    turnX(-0.7); // tip it toward the camera, then turn the right number to the front
    if (number === 6) turnY(Math.PI);
    if (number === 2) turnY(-Math.PI / 2);
    if (number === 5) turnY(Math.PI / 2);
    if (number === 3) turnX(Math.PI / 2);
    if (number === 4) turnX(-Math.PI / 2);
  }
  shape3D("box", 0, 0, 0, 0.9, 0.9, 0.9, "#ffffff", 0.15);
  diceFaces.forEach((face) => {
    diceDots[face.n].forEach(([u, v]) => {
      const a = u * 0.24, b = v * 0.24, out = face.sign * 0.455, color = face.n === 1 ? "#e02020" : "#222222";
      if (face.axis === "z") shape3D("box", a, b, out, 0.14, 0.14, 0.02, color);
      if (face.axis === "x") shape3D("box", out, b, a, 0.02, 0.14, 0.14, color);
      if (face.axis === "y") shape3D("box", a, out, b, 0.14, 0.02, 0.14, color);
    });
  });
  restore3D();
  // A bigger dice than 6 sides can't show dots, so show the number too.
  if (number > 6) label3D(x, y + 0.8, z, number, 34, "#ffffff");
}

// Draw all the remembered words on top, the right size for how far away they are.
function drawLabels() {
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  labels.forEach((l) => {
    const spot = toScreen(l.x, l.y, l.z);
    if (!spot) return;
    const size = Math.round(l.size * spot.scale);
    if (size < 6) return;
    pen.globalAlpha = Math.max(0, Math.min(1, l.alpha));
    pen.font = "bold " + size + "px sans-serif";
    if (l.outline) {
      pen.lineWidth = Math.max(2, size / 7);
      pen.strokeStyle = "rgba(0,0,0,0.75)";
      pen.strokeText(l.text, spot.x, spot.y);
    }
    pen.fillStyle = l.color;
    pen.fillText(l.text, spot.x, spot.y);
  });
  pen.globalAlpha = 1;
}
