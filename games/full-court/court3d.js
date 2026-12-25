// ===== THE 3D COURT AND PLAYERS =====
// All the shapes come from engine3d.js: box, ball, cone and disc.
const skinColors = ["#8d5a3b", "#f0c39a", "#5c3a24", "#d99a6c", "#b97a50"];
const hairColors = ["#1b1b1b", "#6b3f1d", "#101010", "#d9b44a", "#3a2415"];
const crowdColors = ["#e63946", "#2a6ff0", "#ffd166", "#06d6a0", "#f78c6b", "#c77dff"];
let cameraX = 0;
let cheer = 0; // the crowd jumps while this is above 0

// Find where a 3D spot lands on the flat screen, so words can sit above players.
function toScreen(x, y, z) {
  const m = cameraMatrix;
  const deep = m[3] * x + m[7] * y + m[11] * z + m[15];
  return {
    x: 480 + 480 * (m[0] * x + m[4] * y + m[8] * z + m[12]) / deep,
    y: 300 - 300 * (m[1] * x + m[5] * y + m[9] * z + m[13]) / deep,
  };
}

function drawWorld(seconds) {
  // The camera follows the ball, but always keeps you on the screen.
  const me = players[myPlayer] || { x: 0 };
  let wantX = isPlaying() ? me.x * 0.45 + ball.x * 0.55 : 0;
  if (isPlaying()) wantX = keepBetween(wantX, me.x - 6, me.x + 6);
  cameraX += (keepBetween(wantX, -8, 8) - cameraX) * Math.min(1, seconds * 4);
  cheer = Math.max(0, cheer - seconds);

  startFrame([cameraX, 10, 18], [cameraX, 0.8, 0.6], "#141a33");
  drawFloor();
  drawCrowd();
  drawHoop(1);
  drawHoop(-1);
  for (const p of players) drawPlayer(p, seconds);
  if (ball) drawBall3D();
  finishFrame();
}

function floorLine(x, z, wide, deep, turn = 0) {
  save3D();
  move3D(x, 0.03, z);
  turnY(turn);
  shape3D("box", 0, 0, 0, wide, 0.02, deep, "#ffffff", 0.4);
  restore3D();
}
// A curved line made from short straight ones.
function floorCurve(x, size, from, to, pieces) {
  const step = (to - from) / pieces;
  for (let i = 0; i < pieces; i++) {
    const turn = from + step * (i + 0.5);
    floorLine(x + Math.cos(turn) * size, Math.sin(turn) * size, 0.08, Math.abs(step) * size + 0.04, -turn);
  }
}

function drawFloor() {
  shape3D("box", 0, -0.2, 0, 60, 0.2, 40, "#232b4d");
  for (let i = 0; i < 16; i++) { // wooden boards
    shape3D("box", 0, -0.05, -7.5 + i, 30, 0.1, 1, i % 2 ? "#d99a5b" : "#cf8f50");
  }
  for (const side of [-1, 1]) {
    // The painted area is the color of the team that shoots there.
    shape3D("box", side * 11.1, 0.005, 0, 5.8, 0.02, 4.9, teamColors[side === 1 ? 0 : 1]);
    floorLine(side * court.endX, 0, 0.1, 15);
    floorLine(0, side * court.sideZ, 28, 0.1);
    floorLine(side * 8.2, 0, 0.08, 4.9);
    floorLine(side * 11.1, 2.45, 5.8, 0.08);
    floorLine(side * 11.1, -2.45, 5.8, 0.08);
    // The three point line.
    floorCurve(side * hoopX, threePointDistance, Math.PI / 2, side * Math.PI + Math.PI / 2, 24);
    floorLine(side * 13.3, threePointDistance, 1.4, 0.08);
    floorLine(side * 13.3, -threePointDistance, 1.4, 0.08);
  }
  floorLine(0, 0, 0.1, 15);
  floorCurve(0, 1.8, 0, Math.PI * 2, 24);
}

function drawCrowd() {
  for (let row = 0; row < 3; row++) {
    const y = 0.4 + row * 1.0, z = -10.5 - row * 1.4;
    shape3D("box", 0, y - 0.6, z, 40, 1, 1.4, row % 2 ? "#2d3763" : "#364275");
    for (let i = 0; i < 24; i++) {
      const x = -18.4 + i * 1.6 + (row % 2) * 0.7;
      const jump = cheer > 0 ? Math.abs(Math.sin(gameClock * 9 + i * 1.7 + row)) * 0.5 : 0;
      shape3D("ball", x, y + 0.3 + jump, z, 0.38, 0.5, 0.3, crowdColors[(i * 5 + row * 3) % 6]);
      shape3D("ball", x, y + 1 + jump, z, 0.27, 0.29, 0.27, skinColors[(i * 3 + row) % 5]);
    }
  }
}

function drawHoop(side) {
  const x = side * hoopX;
  const color = teamColors[side === 1 ? 0 : 1];
  shape3D("box", side * 14.9, 1.9, 0, 0.3, 3.8, 0.3, "#4a5478");
  shape3D("box", side * 14.2, 3.6, 0, 1.6, 0.18, 0.18, "#4a5478");
  shape3D("box", side * 13.35, 3.65, 0, 0.1, 1.3, 2.1, "#ffffff", 0.2);
  shape3D("box", side * 13.28, 3.5, 0, 0.05, 0.55, 0.75, color, 0.3);
  shape3D("box", side * 13.15, hoopHeight, 0, 0.3, 0.08, 0.2, "#ff6b1a");
  for (let i = 0; i < 14; i++) {
    const turn = i / 14 * Math.PI * 2;
    save3D();
    move3D(x + Math.cos(turn) * 0.45, hoopHeight, Math.sin(turn) * 0.45);
    turnY(-turn);
    shape3D("box", 0, 0, 0, 0.07, 0.07, 0.22, "#ff6b1a", 0.3);
    turnZ(-0.25); // the net gets thinner at the bottom
    shape3D("box", -0.07, -0.35, 0, 0.025, 0.65, 0.025, "#ffffff", 0.5);
    restore3D();
  }
}

// An arm or leg: a stick that swings from the top.
function drawLimb(x, y, long, thick, swing, color, endColor, endSize) {
  save3D();
  move3D(x, y, 0);
  turnX(swing);
  shape3D("ball", 0, -long / 2, 0, thick, long / 2 + 0.05, thick, color);
  shape3D("ball", 0, -long, 0.04, endSize, endSize * 0.8, endSize * 1.3, endColor);
  restore3D();
}

function drawPlayer(p, seconds) {
  // Work out how fast this player is going, to swing the legs.
  const speed = seconds > 0 ? Math.hypot(p.x - (p.lastX ?? p.x), p.z - (p.lastZ ?? p.z)) / seconds : 0;
  p.lastX = p.x; p.lastZ = p.z;
  p.pace = (p.pace || 0) * 0.8 + Math.min(speed, 7) * 0.2;
  p.steps = (p.steps || 0) + p.pace * seconds * 2.4;
  const swing = Math.sin(p.steps) * Math.min(1, p.pace / 4) * 0.8;

  const color = teamColors[p.team], skin = skinColors[(p.i * 2 + p.team) % 5];
  const jump = Math.sin(p.hop / 0.5 * Math.PI) * 0.7;
  const armsUp = p.charging || p.hop > 0.1;
  shape3D("disc", p.x, 0.05, p.z, 0.5, 1, 0.5, "#000000", 0, 0.3);
  if (p.i === myPlayer && isPlaying()) shape3D("disc", p.x, 0.06, p.z, 0.75, 1, 0.75, "#ffe066", 1, 0.6);

  save3D();
  move3D(p.x, jump, p.z);
  turnY(p.face);
  drawLimb(-0.16, 0.85, 0.75, 0.12, swing, skin, "#ffffff", 0.14);
  drawLimb(0.16, 0.85, 0.75, 0.12, -swing, skin, "#ffffff", 0.14);
  shape3D("box", 0, 0.88, 0, 0.56, 0.34, 0.36, color); // shorts
  shape3D("ball", 0, 1.3, 0, 0.36, 0.42, 0.24, color); // shirt
  shape3D("box", 0, 1.3, 0.23, 0.2, 0.22, 0.03, "#ffffff", 0.3); // front patch
  shape3D("box", 0, 1.3, -0.23, 0.2, 0.22, 0.03, "#ffffff", 0.3); // back patch
  const holding = ball.holder === p.i;
  drawLimb(-0.4, 1.55, 0.55, 0.09, armsUp ? -2.8 : -swing, skin, skin, 0.1);
  drawLimb(0.4, 1.55, 0.55, 0.09, armsUp ? -2.8 : holding ? -0.8 : swing, skin, skin, 0.1);
  shape3D("ball", 0, 1.95, 0, 0.25, 0.28, 0.25, skin); // head
  shape3D("ball", 0, 2.06, -0.05, 0.27, 0.22, 0.26, hairColors[(p.i + p.team) % 5]);
  shape3D("ball", -0.09, 1.96, 0.23, 0.035, 0.05, 0.03, "#111111");
  shape3D("ball", 0.09, 1.96, 0.23, 0.035, 0.05, 0.03, "#111111");
  restore3D();
}

function drawBall3D() {
  const { x, y, z } = ball;
  shape3D("disc", x, 0.07, z, 0.25, 1, 0.25, "#000000", 0, 0.4);
  save3D();
  move3D(x, y, z);
  turnX(z * 3);
  turnZ(-x * 3);
  shape3D("ball", 0, 0, 0, ballSize, ballSize, ballSize, "#f07818", 0.15);
  // Black stripes: thin rings that poke out of the ball a tiny bit.
  shape3D("ball", 0, 0, 0, ballSize * 1.02, ballSize * 1.02, 0.025, "#33180a");
  shape3D("ball", 0, 0, 0, 0.025, ballSize * 1.02, ballSize * 1.02, "#33180a");
  restore3D();
}
