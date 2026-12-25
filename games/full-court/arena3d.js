// ===== THE ARENA: everything that stays still =====
// These things never change, so engine3d.js bakes them into a few big shapes (see bake3D).

// Which bars light up for each digit, like a calculator: top, top right, bottom right,
// bottom, bottom left, top left, middle.
const digitBars = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];
// Draw a number from little boxes. It faces toward +z.
function drawNumber(number, size, color, glow = 0.3) {
  const text = String(number);
  text.split("").forEach((digit, i) => {
    const x = (i - (text.length - 1) / 2) * size * 0.75;
    const w = size * 0.5, h = size * 0.5, t = size * 0.13;
    const bars = [[0, h, w, t], [w / 2, h / 2, t, h], [w / 2, -h / 2, t, h], [0, -h, w, t], [-w / 2, -h / 2, t, h], [-w / 2, h / 2, t, h], [0, 0, w, t]];
    bars.forEach(([bx, by, wide, tall], b) => {
      if (digitBars[digit][b] === "1") shape3D("box", x + bx, by, 0, wide, tall, 0.02, color, glow);
    });
  });
}

function floorLine(x, z, wide, deep, turn = 0, color = "#ffffff", y = 0.03) {
  save3D();
  move3D(x, y, z);
  turnY(turn);
  shape3D("box", 0, 0, 0, wide, 0.02, deep, color, 0.35);
  restore3D();
}
// A curved line made from short straight ones.
function floorCurve(x, size, from, to, pieces, thick = 0.08, color = "#ffffff", y = 0.03) {
  const step = (to - from) / pieces;
  for (let i = 0; i < pieces; i++) {
    const turn = from + step * (i + 0.5);
    floorLine(x + Math.cos(turn) * size, Math.sin(turn) * size, thick, Math.abs(step) * size + 0.04, -turn, color, y);
  }
}

function buildFloor() {
  shape3D("box", 0, -0.2, 0, 70, 0.2, 44, "#1c2340");
  shape3D("box", 0, -0.07, 0, 33, 0.1, 19, "#26346b"); // the painted edge around the court
  shape3D("box", 0, -0.055, 0, 28.1, 0.1, 15.1, "#a86c38"); // dark gaps between the boards
  // Wooden boards in lots of slightly different browns.
  const woods = ["#d99a5b", "#d3944f", "#dda366", "#cf8f50", "#d69755"];
  for (let row = 0; row < 30; row++) {
    for (let i = 0; i < 11; i++) {
      const x = -14 + i * 2.8 + (row % 2 ? 0.7 : -0.7);
      const left = Math.max(-14, x - 1.4), right = Math.min(14, x + 1.4);
      if (right - left < 0.05) continue;
      shape3D("box", (left + right) / 2, -0.04, -7.25 + row * 0.5, right - left - 0.015, 0.1, 0.485, woods[(row * 7 + i * 3) % 5]);
    }
  }
  // The big ball in the middle of the court.
  shape3D("disc", 0, 0.02, 0, 1.8, 1, 1.8, "#26346b");
  shape3D("disc", 0, 0.03, 0, 1.35, 1, 1.35, "#f07818", 0.15);
  floorLine(0, 0, 2.7, 0.06, 0, "#5b2a0c", 0.035);
  floorCurve(-1.75, 1.35, -0.8, 0.8, 10, 0.06, "#5b2a0c", 0.035);
  floorCurve(1.75, 1.35, Math.PI - 0.8, Math.PI + 0.8, 10, 0.06, "#5b2a0c", 0.035);

  for (const side of [-1, 1]) {
    // The painted area is the color of the team that shoots there.
    shape3D("box", side * 11.1, 0.015, 0, 5.8, 0.02, 4.9, teamColors[side === 1 ? 0 : 1]);
    floorCurve(side * 8.2, 1.8, Math.PI / 2, side * Math.PI + Math.PI / 2, 20);
    floorLine(side * court.endX, 0, 0.1, 15);
    floorLine(0, side * court.sideZ, 28.1, 0.1);
    floorLine(0, side * 4.45, 0.1, 5.3 + 0.8); // halfway line, stopping at the circle
    floorLine(side * 8.2, 0, 0.08, 4.9);
    for (const edge of [-1, 1]) {
      floorLine(side * 11.1, edge * 2.45, 5.8, 0.08);
      floorLine(side * 13.3, edge * threePointDistance, 1.4, 0.08); // three point line, straight part
      for (let k = 0; k < 4; k++) floorLine(side * (12 - k * 0.85), edge * 2.62, 0.08, 0.3);
    }
    floorCurve(side * hoopX, threePointDistance, Math.PI / 2, side * Math.PI + Math.PI / 2, 40);
    floorCurve(side * hoopX, 1.25, Math.PI / 2, side * Math.PI + Math.PI / 2, 14);
  }
  floorCurve(0, 1.8, 0, Math.PI * 2, 36);
}

function buildHoop(side) {
  const x = side * hoopX, color = teamColors[side === 1 ? 0 : 1];
  // The stand, with a soft pad in the team's color.
  shape3D("box", side * 16.1, 0.3, 0, 1.5, 0.6, 1.2, "#323c63");
  shape3D("box", side * 15.65, 1.2, 0, 0.5, 2.1, 0.7, color);
  shape3D("box", side * 15.8, 2.4, 0, 0.3, 3, 0.3, "#5a668f");
  save3D();
  move3D(side * 14.6, 3.7, 0);
  turnZ(side * 0.12);
  shape3D("box", 0, 0, 0, 2.5, 0.16, 0.2, "#5a668f");
  restore3D();
  // The backboard: white edges and a square to aim at. (The glass is drawn in court3d.js.)
  const bx = side * 13.35;
  shape3D("box", bx, 4.28, 0, 0.1, 0.09, 2.2, "#ffffff", 0.3);
  shape3D("box", bx, 3.0, 0, 0.14, 0.14, 2.24, color, 0.2);
  for (const edge of [-1, 1]) {
    shape3D("box", bx, 3.65, edge * 1.06, 0.1, 1.3, 0.09, "#ffffff", 0.3);
    shape3D("box", bx - side * 0.05, 3.52, edge * 0.32, 0.03, 0.52, 0.06, color, 0.3);
  }
  shape3D("box", bx - side * 0.05, 3.77, 0, 0.03, 0.06, 0.7, color, 0.3);
  shape3D("box", bx - side * 0.05, 3.27, 0, 0.03, 0.06, 0.7, color, 0.3);
  shape3D("box", side * 13.18, hoopHeight - 0.02, 0, 0.32, 0.12, 0.26, "#d9480f");
  for (let i = 0; i < 24; i++) {
    const turn = i / 24 * Math.PI * 2;
    save3D();
    move3D(x + Math.cos(turn) * 0.46, hoopHeight, Math.sin(turn) * 0.46);
    turnY(-turn);
    shape3D("box", 0, 0, 0, 0.06, 0.06, 0.14, "#ff6b1a", 0.35);
    restore3D();
  }
}

// One person in the crowd. The number n picks their clothes, hair and what they do.
function buildFan(x, y, z, turn, n) {
  const shirt = crowdColors[(n * 7 + 3) % crowdColors.length], skin = skinColors[(n * 3) % 5];
  save3D();
  move3D(x, y, z);
  turnY(turn);
  shape3D("smallball", 0, 0.32, 0, 0.32, 0.42, 0.24, shirt);
  shape3D("smallball", 0, 0.98, 0, 0.22, 0.25, 0.22, skin);
  shape3D("smallball", 0, 1.07, -0.05, 0.24, 0.2, 0.23, n % 9 === 0 ? shirt : hairColors[(n * 2) % 5]);
  if (n % 9 === 0) shape3D("box", 0, 1.1, 0.24, 0.3, 0.04, 0.2, shirt); // cap
  shape3D("box", -0.08, 0.99, 0.21, 0.04, 0.05, 0.03, "#15151f");
  shape3D("box", 0.08, 0.99, 0.21, 0.04, 0.05, 0.03, "#15151f");
  const up = n % 4 === 0;
  for (const side of [-1, 1]) shape3D("smallball", side * 0.35, up ? 0.85 : 0.35, 0.08, 0.08, 0.32, 0.08, up ? skin : shirt);
  if (n % 12 === 4) { // a big foam finger
    shape3D("box", 0.36, 1.35, 0.08, 0.3, 0.32, 0.12, "#ffd166");
    shape3D("box", 0.36, 1.62, 0.08, 0.11, 0.3, 0.12, "#ffd166");
  }
  if (n % 16 === 0) { // a sign in a team's color
    shape3D("box", 0, 1.5, 0.1, 0.95, 0.5, 0.05, "#ffffff", 0.2);
    shape3D("box", 0, 1.5, 0.14, 0.7, 0.26, 0.03, teamColors[n % 32 === 0 ? 0 : 1], 0.3);
  }
  restore3D();
}

// The crowd is in 4 groups, so each group can jump at a different time.
function buildCrowd(group) {
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 26; i++) {
      const n = row * 27 + i;
      if (n % 4 !== group || n % 13 === 6) continue; // a few empty seats
      buildFan(-18.7 + i * 1.5 + (row % 2) * 0.6, 0.65 + row * 0.85, -12 - row * 1.35, 0, n * 5 + row);
    }
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 9; i++) {
        const n = row * 9 + i;
        if (n % 4 === group) buildFan(side * (19.4 + row * 1.35), 0.65 + row * 0.85, -7 + i * 1.5, -side * Math.PI / 2, n * 7 + row + (side + 1) * 20);
      }
    }
  }
}

function buildStands() {
  for (let row = 0; row < 5; row++) {
    const y = row * 0.85, z = -12 - row * 1.35;
    shape3D("box", 0, y / 2 + 0.1, z, 42, y + 0.2, 1.35, row % 2 ? "#2b3563" : "#333f72");
    shape3D("box", 0, y + 0.19, z + 0.66, 42, 0.04, 0.05, "#7f8fd0", 0.3);
    for (let i = 0; i < 26; i++) shape3D("box", -18.7 + i * 1.5 + (row % 2) * 0.6, y + 0.62, z - 0.35, 0.85, 0.75, 0.1, "#46549a");
    if (row > 2) continue;
    for (const side of [-1, 1]) shape3D("box", side * (19.4 + row * 1.35), y / 2 + 0.1, -1, 1.35, y + 0.2, 15, row % 2 ? "#2b3563" : "#333f72");
  }
  // The back wall, with banners.
  shape3D("box", 0, 6, -19.4, 70, 13, 0.4, "#18204a");
  for (let i = 0; i < 9; i++) {
    const x = -20 + i * 5;
    shape3D("box", x, 7, -19.1, 1.7, 2.4, 0.08, teamColors[i % 2]);
    shape3D("box", x, 8.25, -19.05, 1.9, 0.1, 0.1, "#ffd166", 0.3);
    shape3D("ball", x, 7.2, -19.05, 0.5, 0.5, 0.06, "#ffffff", 0.3);
    shape3D("box", x, 6.2, -19.02, 1.1, 0.14, 0.04, "#ffd166", 0.3);
  }
}

// The boards, benches and tables next to the court. The boards have patterns, not ads.
function buildSideline() {
  const colors = ["#e63946", "#ffd166", "#2a6ff0", "#06d6a0"];
  for (let i = 0; i < 12; i++) {
    const x = -16.5 + i * 3;
    shape3D("box", x, 0.42, -10.7, 2.95, 0.8, 0.12, "#0f1633");
    for (let k = 0; k < 5; k++) {
      save3D();
      move3D(x - 1.1 + k * 0.55, 0.42, -10.62);
      turnZ(-0.5);
      shape3D("box", 0, 0, 0, 0.2, 0.55, 0.03, colors[i % 4], 0.6);
      restore3D();
    }
  }
  // Team benches, with players waiting on them.
  for (const side of [-1, 1]) {
    const color = teamColors[side === -1 ? 0 : 1];
    shape3D("box", side * 7.2, 0.45, -9.5, 6, 0.12, 0.5, "#b9c3e8");
    shape3D("box", side * 7.2, 0.8, -9.8, 6, 0.4, 0.08, color);
    for (let i = 0; i < 4; i++) {
      const x = side * 7.2 - 2.2 + i * 1.45, skin = skinColors[(i * 2 + side + 1) % 5];
      shape3D("ball", x, 0.98, -9.5, 0.28, 0.42, 0.2, color);
      shape3D("ball", x, 1.62, -9.5, 0.21, 0.24, 0.21, skin);
      shape3D("ball", x, 1.72, -9.55, 0.23, 0.18, 0.22, hairColors[(i + 1) % 5]);
      for (const leg of [-0.13, 0.13]) {
        shape3D("ball", x + leg, 0.58, -9.25, 0.11, 0.11, 0.3, color);
        shape3D("ball", x + leg, 0.3, -9.02, 0.08, 0.28, 0.08, skin);
        shape3D("ball", x + leg, 0.07, -8.95, 0.1, 0.08, 0.16, "#ffffff");
      }
    }
    // Water bottles and a rack of basketballs.
    for (let i = 0; i < 3; i++) shape3D("box", side * (3.9 - i * 0.2), 0.14, -9.2, 0.1, 0.28, 0.1, i % 2 ? "#06d6a0" : "#7fd6ff");
    shape3D("box", side * 12.6, 0.35, -9.6, 2.2, 0.06, 0.5, "#8792bd");
    shape3D("box", side * 12.6, 0.95, -9.6, 2.2, 0.06, 0.5, "#8792bd");
    for (let i = 0; i < 4; i++) for (const y of [0.62, 1.22]) shape3D("ball", side * 12.6 - 0.8 + i * 0.54, y, -9.6, 0.25, 0.25, 0.25, "#f07818");
  }
  // The scorer's table.
  shape3D("box", 0, 0.5, -9.4, 5, 1, 0.8, "#26346b");
  shape3D("box", 0, 1.03, -9.4, 5.2, 0.07, 1, "#e8ecff");
  shape3D("box", 0, 0.52, -8.98, 4.6, 0.6, 0.03, "#ffb703", 0.5);
  for (const x of [-1.5, 1.5]) {
    shape3D("box", x, 1.28, -9.35, 0.7, 0.42, 0.05, "#1a1f33");
    shape3D("ball", x, 1.25, -9.95, 0.28, 0.4, 0.2, "#3d4a80");
    shape3D("ball", x, 1.85, -9.95, 0.21, 0.24, 0.21, skinColors[x > 0 ? 1 : 0]);
    shape3D("ball", x, 1.95, -10, 0.23, 0.18, 0.22, "#1b1b1b");
  }
}

function buildArena() {
  bake3D("arena", () => {
    buildFloor();
    buildHoop(1);
    buildHoop(-1);
    buildStands();
    buildSideline();
  });
  for (let group = 0; group < 4; group++) bake3D("crowd" + group, () => buildCrowd(group));
}
