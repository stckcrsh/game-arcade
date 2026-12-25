// ===== THE CAMERA, THE WORDS, AND THE GAME LOOP =====
const cameraTilt = 0.8; // how far the camera looks down. Bigger = more from above
let screenWide = 640;    // the word layer is always at least 640 by 580
let screenTall = 580;
let cameraFit = { shape: "", far: 24, middle: 0 };

function fitScreen() {
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  const zoom = Math.min(innerWidth / 640, innerHeight / 580, 1.6);
  const wide = Math.round(innerWidth * sharp), tall = Math.round(innerHeight * sharp);
  if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
  screenWide = innerWidth / zoom;
  screenTall = innerHeight / zoom;
  pen.setTransform(zoom * sharp, 0, 0, zoom * sharp, 0, 0);
  pen.clearRect(0, 0, screenWide, screenTall);
}

// Back the camera up until the whole board fits, on any phone or computer.
function findCameraFit() {
  const shape = innerWidth + "x" + innerHeight;
  if (cameraFit.shape === shape) return;
  const sin = Math.sin(cameraTilt), cos = Math.cos(cameraTilt), lens = 1 / Math.tan(Math.PI / 8);
  const top = 1 - 2 * 112 / screenTall, bottom = -0.97;
  for (let far = 14; far < 90; far += 0.5) {
    let best = null;
    for (let middle = -24; middle <= 8; middle += 0.25) {
      const spotOnScreen = (x, y, z) => { // where a 3D spot lands, from -1 to 1
        const back = far * cos + middle - z, high = far * sin - y;
        const deep = back * cos + high * sin;
        return { deep, x: x / deep * lens * innerHeight / innerWidth, y: (back * sin - high * cos) / deep * lens };
      };
      const front = spotOnScreen(8.9, 0, 6.9), behind = spotOnScreen(8.5, 1.6, -5.6);
      if (front.deep < 2) continue; // the camera would be past the board
      const fits = front.x < 0.99 && behind.y < top && front.y > bottom;
      const off = Math.abs((front.y + behind.y) / 2 - (top + bottom) / 2);
      if (!best || off < best.off) best = { off, middle, fits };
    }
    cameraFit = { shape, far, middle: best ? best.middle : 0 };
    if (best && best.fits) return;
  }
}

let cameraLean = 0;
function aimCamera(now, seconds) {
  findCameraFit();
  const { far, middle } = cameraFit, time = now / 1000;
  if (phase === "title") { // fly slowly around the arena
    const a = Math.sin(time * 0.15) * 0.7;
    startFrame([Math.sin(a) * 25, 9.5, Math.cos(a) * 25], [0, 1, -1], skyColor);
    return;
  }
  cameraLean += (toWorld(hero).x * 0.05 - cameraLean) * Math.min(1, seconds * 3);
  const boom = (now - boomTime) / boomLength;
  const bump = boom > 0.35 && boom < 0.8 ? Math.sin(now / 16) * 0.09 : 0; // the ground shakes
  startFrame([cameraLean, far * Math.sin(cameraTilt) + bump, middle + far * Math.cos(cameraTilt)], [0, bump, middle], skyColor);
}

// Find where a 3D spot lands on the flat screen, so words can sit above monsters.
function toScreen(x, y, z) {
  const m = cameraMatrix, deep = m[3] * x + m[7] * y + m[11] * z + m[15];
  return {
    x: screenWide / 2 * (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / deep),
    y: screenTall / 2 * (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / deep),
  };
}

// Which square did you tap? Check if the tap is inside each square's four corners.
function squareAt(tapX, tapY) {
  const x = tapX / innerWidth * screenWide, y = tapY / innerHeight * screenTall;
  return allSquares().find((spot) => {
    const middle = toWorld(spot);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toScreen(middle.x + a, 0, middle.z + b));
    return corners.every((a, i) => {
      const b = corners[(i + 1) % 4];
      return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0; // on the inside of this edge
    });
  });
}

// ===== WORDS =====
function words(text, x, y, fontSize, color = "white", align = "center") {
  pen.font = "bold " + fontSize + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.lineWidth = fontSize / 5;
  pen.strokeStyle = "rgba(20, 16, 45, 0.85)"; // a dark edge, so words show up on anything
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
function panel(x, y, wide, tall, color = "rgba(30, 25, 60, 0.78)") {
  pen.fillStyle = color;
  pen.beginPath();
  if (pen.roundRect) pen.roundRect(x, y, wide, tall, 14);
  else pen.rect(x, y, wide, tall);
  pen.fill();
}

function drawTop() {
  const middle = screenWide / 2, right = screenWide - 8;
  panel(8, 8, 252, 60);
  words("You", 20, 24, 18, "#8fd0ff", "left");
  words("❤️".repeat(hero.hearts), 18, 49, 20, "white", "left");
  panel(middle - 54, 8, 108, 60);
  words("Round " + round, middle, 24, 17, "#d9d4f5");
  words("🪙 " + saved.coins, middle, 49, 18, "#ffe066");
  panel(right - 150, 8, 150, 60);
  words("Fight " + (level + 1) + " of " + fights.length, right - 12, 24, 18, "#ff9aa8", "right");
  words("👾 " + monsters.length + " left", right - 12, 49, 18, "white", "right");
  if (message) words(message, middle, 90, 20, "#ffe066");
}

function drawMonsterHearts(enemy, now) {
  const spot = fighterPlace(enemy, now);
  const { x, y } = toScreen(spot.x, spot.y + (enemy.id === "king" ? 2.25 : 2), spot.z);
  const wide = enemy.hearts * 12 + 8;
  panel(x - wide / 2, y - 8, wide, 16, "rgba(20, 16, 45, 0.85)");
  for (let i = 0; i < enemy.hearts; i++) {
    pen.fillStyle = "#ff7bd0";
    pen.beginPath();
    pen.arc(x - wide / 2 + 10 + i * 12, y, 4.5, 0, Math.PI * 2);
    pen.fill();
  }
}
function drawFloaters(seconds) {
  floaters = floaters.filter((floater) => floater.life > 0);
  for (const floater of floaters) {
    floater.life -= seconds * 1.1;
    const { x, z } = toWorld(floater), spot = toScreen(x, 2.4 + (1 - floater.life) * 1.6, z);
    pen.globalAlpha = Math.max(0, Math.min(1, floater.life * 2));
    words(floater.text, spot.x, spot.y, 30, floater.color);
    pen.globalAlpha = 1;
  }
}

// Like "Boltbot and 2 friends"
function describeFight(number) {
  const ids = fights[number];
  if (!ids) return "";
  const friends = ids.length - 1;
  return monsterKinds[ids[0]].name + (friends ? " and " + friends + (friends === 1 ? " friend" : " friends") : "");
}

function drawPopup() {
  const screens = {
    title: ["Monster Fights", "You get ONE move each round.", "Red squares get hit next. Don't stop there!", "Stop on a 🎯 square to hit a monster.", "Tap a square, or use arrow keys and Space."],
    won: ["You won fight " + (level + 1) + "!", "All gone! POOF! +" + winCoins + " coins", "Next up: " + describeFight(level + 1)],
    lost: ["You got knocked out!", "The monsters win this time.", "You keep your 🪙 " + saved.coins + ". Go spend them!"],
    champion: ["YOU ARE THE CHAMPION!", "Every monster went POOF! +" + winCoins + " coins", "👑"],
  };
  const lines = screens[phase];
  if (!lines) return;
  const middle = screenWide / 2, top = screenTall / 2 - 150;
  panel(middle - 300, top, 600, 300, phase === "title" ? "rgba(24, 20, 50, 0.45)" : "rgba(24, 20, 50, 0.72)");
  words(lines[0], middle, top + 50, 44, "#ffe066");
  lines.slice(1).forEach((line, i) => words(line, middle, top + 108 + i * 34, 22));
  words("Tap or press Space", middle, top + 268, 25, "#8ee6ff");
}

// ===== GAME LOOP: draw, over and over =====
let lastTime = performance.now();
function gameLoop(now) {
  const seconds = Math.max(0, Math.min(0.05, (now - lastTime) / 1000)), time = now / 1000;
  lastTime = now;
  requestAnimationFrame(gameLoop);
  if (phase === "shop") return; // the shop covers everything, so take a rest

  fitScreen();
  aimCamera(now, seconds);
  drawArena(time);
  drawMarks(time);
  for (const rock of walls) drawRock(rock);
  drawPrize(time);
  for (const monster of monsters) drawMonster(monster, now);
  drawHero(now);
  drawShot(now);
  drawAttacks(now);
  drawSparkles(seconds);
  finishFrame();

  if (phase !== "title") {
    for (const monster of monsters) drawMonsterHearts(monster, now);
    drawFloaters(seconds);
    drawTop();
  }
  drawPopup();
}

setUp3D();
setUpArena();
startFight(0);
phase = "title"; // set up the board, but show the title first
requestAnimationFrame(gameLoop);
