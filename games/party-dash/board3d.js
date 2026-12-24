// ===== THE 3D BOARD =====
// The map is planned in "map pixels" (in game.js). Here we turn it into 3D:
// map x becomes 3D x, map y becomes 3D z (toward you), and 3D y is up.
// All the 3D shapes come from engine3d.js: box, ball, cone and disc.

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
function label3D(x, y, z, text, size, color = "white", outline = true) {
  labels.push({ x, y, z, text, size, color, outline });
}

// A flat oval lying on the ground, like a puddle or a patch of sand.
function oval3D(oval, extra, height, color, glow = 0, alpha = 1) {
  shape3D("disc", to3D(oval.x), height, to3D(oval.y), to3D(oval.width + extra), 1, to3D(oval.height + extra), color, glow, alpha);
}

// A box that goes from one map spot to another (used for the road).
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
  startFrame([lookX, cameraHeight, lookZ + cameraBack], [lookX, 0, lookZ], skyColor);

  drawLand3D(now);
  drawRoad3D();
  drawSpaces3D();
  scenery.forEach((thing) => { if (onCamera(thing.x, thing.y, 200)) drawThing3D(thing, now); });
  drawSpooky3D(now);
  drawSigns3D();
  starSpaces.forEach((s) => drawStarBlock3D(spaces[s], now));
  if (state === "choosing") drawArrows3D(now);
  players.forEach((_, i) => drawPlayer3D(i, now));
  if (["rolling", "showRoll", "moving", "choosing"].includes(state)) drawDice3D(now);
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
  oval3D(forest, 40, 0.02, "#2f6b34");
  oval3D(forest, 0, 0.03, "#24572a");
  oval3D(beach, 0, 0.02, "#f3dd9a");
  shape3D("box", to3D(oceanEdge) + 1.5, 0.01, 25, 3, 0.02, 100, "#f3dd9a");
  // The ocean, with waves rolling onto the beach.
  shape3D("box", to3D(oceanEdge) - 50, -0.135, 25, 100, 0.3, 100, "#2a8fd6");
  for (let y = -200; y < 2300; y += 90) {
    if (!onCamera(oceanEdge, y, 100)) continue;
    const wiggle = Math.sin(now * 2 + y) * 0.3;
    shape3D("box", to3D(oceanEdge) - 0.4 + wiggle, 0.03, to3D(y), 0.25, 0.05, 1.6, "#d8f0ff");
  }
  // Lava cave: dark rock with glowing pools.
  oval3D(lavaCave, 30, 0.02, "#3b2c2c");
  oval3D(lavaCave, 0, 0.03, "#4d3a36");
  lavaPools.forEach((pool, i) => {
    oval3D(pool, 8 + Math.sin(now * 3 + i) * 6, 0.04, "#ff5a00", 1);
    oval3D(pool, -12, 0.05, "#ffb300", 1);
    const bubble = (now * 0.8 + i * 0.37) % 1; // grows, rises, pops
    const r = 0.1 + bubble * 0.25;
    shape3D("ball", to3D(pool.x) + Math.sin(i * 5) * 0.5, 0.05 + bubble * 0.4, to3D(pool.y), r, r, r, "#ffe08a", 1, 1 - bubble * 0.8);
  });
  // The lake, with ducks and a fish swimming in circles.
  oval3D(lake, 16, 0.02, "#3a7d3a");
  oval3D(lake, 0, 0.03, "#3fa3e8");
  oval3D({ x: lake.x - 50, y: lake.y - 40, width: 90, height: 40 }, 0, 0.04, "#7cc8f5");
  for (let i = 0; i < 3; i++) {
    const angle = now * 0.4 + i * 2.1;
    const x = to3D(lake.x + Math.cos(angle) * 130), z = to3D(lake.y + Math.sin(angle) * 80);
    if (i === 2) {
      shape3D("ball", x, 0.05, z, 0.35, 0.15, 0.2, "#ff9f43"); // fish, just under the water
    } else {
      shape3D("ball", x, 0.25, z, 0.4, 0.28, 0.3, "#f5f5f5"); // duck body
      shape3D("ball", x + 0.3, 0.6, z, 0.18, 0.18, 0.18, "#1e7a3a"); // head
      shape3D("box", x + 0.5, 0.58, z, 0.18, 0.06, 0.1, "#ff9f1a"); // beak
    }
  }
}

// ----- The road between spaces -----
function drawRoad3D() {
  spaces.forEach((space) => {
    space.next.forEach((n) => {
      const other = spaces[n];
      if (!onCamera(space.x, space.y, 150) && !onCamera(other.x, other.y, 150)) return;
      beam3D(to3D(space.x), to3D(space.y), to3D(other.x), to3D(other.y), 0.05, 0.1, 1.1, "#b9925a");
      beam3D(to3D(space.x), to3D(space.y), to3D(other.x), to3D(other.y), 0.07, 0.1, 0.8, "#ecd59b");
    });
  });
}

// ----- The spaces: round tiles with a symbol on top -----
function drawSpaces3D() {
  const colors = { blue: "#2f7bff", red: "#ff3b3b", start: "#ffffff", fork: "#9b59ff", lucky: "#22b866" };
  spaces.forEach((space) => {
    if (!onCamera(space.x, space.y)) return;
    const x = to3D(space.x), z = to3D(space.y);
    shape3D("disc", x + 0.08, 0.13, z + 0.12, 0.78, 1, 0.78, "#2d5a2a"); // shadow
    shape3D("box", x, 0.1, z, 1.15, 0.2, 1.15, "#ffffff"); // a thick white base
    shape3D("disc", x, 0.21, z, 0.72, 1, 0.72, "#ffffff");
    shape3D("disc", x, 0.22, z, 0.6, 1, 0.6, colors[space.type]);
    // Plus and minus are made of little white bars.
    if (space.type === "blue" || space.type === "red") shape3D("box", x, 0.24, z, 0.5, 0.03, 0.13, "#ffffff");
    if (space.type === "blue") shape3D("box", x, 0.24, z, 0.13, 0.03, 0.5, "#ffffff");
    if (space.type === "lucky") label3D(x, 0.25, z, "?", 34);
    if (space.type === "start") label3D(x, 0.25, z, "GO", 22, "#222", false);
    if (space.type === "fork") label3D(x, 0.25, z, "🪧", 26, "white", false);
  });
}

// ----- Trees, houses, mountains and everything else -----
// Each scenery thing has an emoji name (from game.js). Here we build it from shapes.
function drawThing3D(thing, now) {
  const x = to3D(thing.x), z = to3D(thing.y);
  const big = thing.size / 42; // so a bigger emoji makes a bigger 3D thing
  switch (thing.emoji) {
    case "🌳":
      shape3D("box", x, 0.5, z, 0.25, 1, 0.25, "#7a4a24");
      shape3D("ball", x, 1.4, z, 0.8, 0.75, 0.8, "#2e9e3e");
      shape3D("ball", x + 0.3, 1.7, z + 0.2, 0.45, 0.45, 0.45, "#3cb44b");
      break;
    case "🌲": {
      const dark = insideOval(forest, thing.x, thing.y, 0);
      shape3D("box", x, 0.3, z, 0.22, 0.6, 0.22, "#6b3e1e");
      shape3D("cone", x, 0.5, z, 0.75, 1.3, 0.75, dark ? "#1a4d26" : "#227a3a");
      shape3D("cone", x, 1.2, z, 0.55, 1.1, 0.55, dark ? "#1f5c2d" : "#2b8f45");
      break;
    }
    case "🍄":
      shape3D("box", x, 0.3, z, 0.2, 0.6, 0.2, "#f5ecd7");
      shape3D("ball", x, 0.65, z, 0.45, 0.28, 0.45, "#e8352f");
      shape3D("ball", x + 0.2, 0.85, z + 0.15, 0.08, 0.08, 0.08, "#ffffff");
      shape3D("ball", x - 0.15, 0.88, z - 0.1, 0.07, 0.07, 0.07, "#ffffff");
      break;
    case "🪨":
      shape3D("ball", x, 0.2, z, 0.55 * big, 0.38 * big, 0.45 * big, "#8a8f96");
      break;
    case "🌼": case "🌷": case "🌸": case "🌻": {
      const petal = { "🌼": "#ffe14d", "🌷": "#ff4d6d", "🌸": "#ffb3d1", "🌻": "#ffa31a" }[thing.emoji];
      shape3D("box", x, 0.15, z, 0.04, 0.3, 0.04, "#2e8b3a");
      shape3D("ball", x, 0.32, z, 0.13, 0.08, 0.13, petal);
      break;
    }
    case "⛰️": case "🏔️":
      shape3D("cone", x, 0, z, 3.2, 3.6, 3.2, "#7d6b5d");
      shape3D("cone", x + 0.6, 0, z + 0.5, 2.2, 2.4, 2.2, "#8f7c6b");
      if (thing.emoji === "🏔️") shape3D("cone", x, 2.4, z, 1.07, 1.2, 1.07, "#ffffff");
      break;
    case "🏠": case "🏡": case "🏘️": {
      const roof = { "🏠": "#c0392b", "🏡": "#2e86de", "🏘️": "#8e44ad" }[thing.emoji];
      shape3D("box", x, 0.6, z, 1.4, 1.2, 1.2, "#f6e7c8");
      shape3D("cone", x, 1.2, z, 1.15, 0.9, 1.0, roof);
      shape3D("box", x, 0.4, z + 0.61, 0.35, 0.8, 0.02, "#7a4a24"); // door
      shape3D("box", x + 0.45, 0.75, z + 0.61, 0.3, 0.3, 0.02, "#9fd8ff"); // window
      break;
    }
    case "⛪":
      shape3D("box", x, 0.9, z, 1.3, 1.8, 1.3, "#ffffff");
      shape3D("cone", x, 1.8, z, 1.0, 1.8, 1.0, "#5d6d7e");
      shape3D("box", x, 4.0, z, 0.08, 0.6, 0.08, "#f1c40f");
      shape3D("box", x, 4.1, z, 0.35, 0.08, 0.08, "#f1c40f");
      break;
    case "🌴":
      for (let i = 0; i < 5; i++) shape3D("box", x + i * 0.06, 0.25 + i * 0.5, z, 0.22, 0.5, 0.22, i % 2 ? "#a47148" : "#8b5a2b");
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        shape3D("ball", x + 0.3 + Math.cos(a) * 0.6, 2.55, z + Math.sin(a) * 0.6, 0.6, 0.12, 0.6, "#2ecc71");
      }
      break;
    case "🦀": {
      const walk = Math.sin(now * 2 + x) * 0.3; // crabs walk sideways!
      shape3D("ball", x + walk, 0.18, z, 0.35, 0.18, 0.25, "#e74c3c");
      shape3D("ball", x + walk - 0.35, 0.25, z + 0.15, 0.12, 0.12, 0.12, "#c0392b");
      shape3D("ball", x + walk + 0.35, 0.25, z + 0.15, 0.12, 0.12, 0.12, "#c0392b");
      break;
    }
    case "🐚":
      shape3D("cone", x, 0, z, 0.22, 0.4, 0.22, "#ffc0cb");
      break;
    case "⛱️":
      shape3D("box", x, 0.8, z, 0.06, 1.6, 0.06, "#ffffff");
      shape3D("cone", x, 1.4, z, 1.0, 0.45, 1.0, "#ff6b6b");
      break;
    case "🌋": {
      shape3D("cone", x, 0, z, 3.4, 4.2, 3.4, "#5a3b2e");
      shape3D("disc", x, 3.4, z, 0.7, 1, 0.7, "#ff6a00", 1); // the glowing top
      for (let i = 0; i < 3; i++) { // smoke puffs rising
        const rise = (now * 0.4 + i / 3) % 1;
        const r = 0.5 + rise;
        shape3D("ball", x, 3.6 + rise * 4, z, r, r, r, "#777777", 0, 0.7 * (1 - rise));
      }
      break;
    }
    case "🔥": {
      const flicker = 1 + Math.sin(now * 9 + x * 3) * 0.15;
      shape3D("cone", x, 0, z, 0.35, 0.8 * flicker, 0.35, "#ff5a00", 1);
      shape3D("cone", x, 0, z, 0.2, 0.55 * flicker, 0.2, "#ffd000", 1);
      break;
    }
    case "💎":
      shape3D("cone", x, 0.35, z, 0.3, 0.4, 0.3, "#5ee7ff", 0.4);
      shape3D("cone", x, 0.35, z, 0.3, -0.35, 0.3, "#3cc9e6", 0.4);
      break;
  }
}

// Cartoon ghosts and a bat in the spooky forest. They just say boo.
function drawSpooky3D(now) {
  [[1340, 700], [1740, 960], [1350, 1290]].forEach(([px, py], i) => {
    if (!onCamera(px, py, 100)) return;
    const x = to3D(px), z = to3D(py), y = 1.8 + Math.sin(now * 1.5 + i) * 0.4;
    if (i === 1) {
      const flap = Math.sin(now * 12) * 0.5;
      shape3D("ball", x, y, z, 0.25, 0.22, 0.2, "#2b2b2b");
      save3D(); move3D(x - 0.2, y, z); turnZ(flap); shape3D("box", -0.35, 0, 0, 0.7, 0.05, 0.35, "#3a3a3a"); restore3D();
      save3D(); move3D(x + 0.2, y, z); turnZ(-flap); shape3D("box", 0.35, 0, 0, 0.7, 0.05, 0.35, "#3a3a3a"); restore3D();
    } else {
      shape3D("ball", x, y, z, 0.5, 0.65, 0.5, "#ffffff", 0.3, 0.75);
      shape3D("ball", x - 0.17, y + 0.15, z + 0.45, 0.08, 0.12, 0.05, "#222222");
      shape3D("ball", x + 0.17, y + 0.15, z + 0.45, 0.08, 0.12, 0.05, "#222222");
    }
  });
}

// Wooden signs that name the side paths.
function drawSigns3D() {
  sidePaths.forEach((side) => {
    const [px, py] = side.sign;
    if (!onCamera(px, py, 200)) return;
    const x = to3D(px), z = to3D(py);
    shape3D("box", x, 0.7, z, 0.15, 1.4, 0.15, "#6b4423");
    shape3D("box", x, 1.5, z, 4.2, 0.8, 0.12, "#a0703f");
    label3D(x, 1.5, z + 0.1, side.name, 20);
  });
}

// A spinning golden block floating above its space, with a star on it.
function drawStarBlock3D(space, now) {
  if (!onCamera(space.x, space.y)) return;
  const x = to3D(space.x), z = to3D(space.y), y = 2.3 + Math.sin(now * 3 + x) * 0.15;
  save3D();
  move3D(x, y, z);
  turnY(now * 1.5);
  shape3D("box", 0, 0, 0, 1.1, 1.1, 1.1, "#ffd700", 0.25);
  shape3D("box", 0, 0, 0, 1.18, 0.3, 0.3, "#ff9f1a");
  restore3D();
  shape3D("disc", x, 0.25, z, 0.4, 1, 0.4, "#000000", 0, 0.25); // its shadow
  label3D(x, y, z + 0.6, "⭐", 34, "white", false);
}

// Big 3D arrows at a fork. The picked one is gold and bounces.
function drawArrows3D(now) {
  const here = spaces[players[turn].space];
  here.next.forEach((option, i) => {
    const spot = arrowSpot(option);
    const angle = Math.atan2(spaces[option].y - here.y, spaces[option].x - here.x);
    const picked = i === choice;
    const color = picked ? "#ffd700" : "#ffffff";
    save3D();
    move3D(to3D(spot.x), 0.6, to3D(spot.y));
    turnY(-angle);
    move3D(picked ? Math.sin(now * 8) * 0.2 : 0, 0, 0);
    shape3D("box", -0.3, 0, 0, 0.8, 0.2, 0.35, color, picked ? 0.4 : 0);
    turnZ(-Math.PI / 2); // tip the cone over so it points forward
    shape3D("cone", 0, 0.1, 0, 0.2, 0.7, 0.55, color, picked ? 0.4 : 0);
    restore3D();
  });
}

// Each player is a round buddy in their color, with eyes and their emoji above.
function drawPlayer3D(i, now) {
  const spot = playerSpot(i);
  const x = to3D(spot.x), z = to3D(spot.y + 10 + spot.height), up = spot.height / 30;
  const squish = i === turn && state === "rolling" ? 1 + Math.sin(now * 10) * 0.05 : 1; // waiting bounce
  shape3D("disc", x, 0.26, z, 0.45 - up * 0.1, 1, 0.3, "#000000", 0, 0.3); // shadow
  shape3D("ball", x, 0.75 + up, z, 0.48, 0.55 * squish, 0.48, playerColors[i]);
  shape3D("ball", x, 1.45 + up, z, 0.38, 0.38, 0.38, playerColors[i]);
  shape3D("ball", x - 0.13, 1.52 + up, z + 0.32, 0.1, 0.13, 0.06, "#ffffff");
  shape3D("ball", x + 0.13, 1.52 + up, z + 0.32, 0.1, 0.13, 0.06, "#ffffff");
  shape3D("ball", x - 0.13, 1.5 + up, z + 0.37, 0.05, 0.07, 0.03, "#111111");
  shape3D("ball", x + 0.13, 1.5 + up, z + 0.37, 0.05, 0.07, 0.03, "#111111");
  label3D(x, 2.15 + up, z, playerEmojis[i], 24, "white", false);
}

// The dice floats above the player whose turn it is. It tumbles while it spins.
function drawDice3D(now) {
  const spot = playerSpot(turn);
  const x = to3D(spot.x), z = to3D(spot.y + 10 + spot.height), y = 3.3 + spot.height / 30;
  const number = state === "moving" || state === "choosing" ? stepsLeft : diceNumber;
  save3D();
  move3D(x, y, z);
  if (state === "rolling") { turnX(now * 7); turnY(now * 5); }
  shape3D("box", 0, 0, 0, 0.9, 0.9, 0.9, "#ffffff", 0.15);
  restore3D();
  label3D(x, y + 0.12, z + 0.46, number, 34, "#111", false);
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
    pen.font = "bold " + size + "px sans-serif";
    if (l.outline) {
      pen.lineWidth = Math.max(2, size / 7);
      pen.strokeStyle = "rgba(0,0,0,0.75)";
      pen.strokeText(l.text, spot.x, spot.y);
    }
    pen.fillStyle = l.color;
    pen.fillText(l.text, spot.x, spot.y);
  });
}
