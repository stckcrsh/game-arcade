// ===== PUTTING THE 3D PICTURE TOGETHER =====
// arena3d.js has the building, people3d.js the players, effects3d.js the nets, dust and confetti.
const crowdColors = ["#e63946", "#2a6ff0", "#ffd166", "#06d6a0", "#f78c6b", "#c77dff", "#ffffff", "#4cc9f0"];
let cameraX = 0;
let cameraZ = 0;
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
  // The camera follows you and leans toward the ball.
  const me = players[myPlayer] || { x: 0, z: 0 };
  let wantX = 0, wantZ = 0;
  if (isPlaying()) {
    wantX = keepBetween(me.x * 0.6 + ball.x * 0.4, me.x - 5, me.x + 5);
    wantZ = me.z * 0.3;
  }
  cameraX += (keepBetween(wantX, -9.5, 9.5) - cameraX) * Math.min(1, seconds * 4);
  cameraZ += (wantZ - cameraZ) * Math.min(1, seconds * 4);
  cheer = Math.max(0, cheer - seconds);

  startFrame([cameraX, 8.8, 16.5 + cameraZ], [cameraX, 1, 0.4 + cameraZ], "#141a33");
  drawBaked("arena");
  const time = performance.now() / 1000;
  for (let group = 0; group < 4; group++) {
    // The crowd sways a tiny bit, and jumps when somebody scores.
    const jump = cheer > 0 ? Math.abs(Math.sin(time * 8 + group * 1.3)) * 0.45 : Math.sin(time * 2 + group * 1.6) * 0.025;
    drawBaked("crowd" + group, 0, jump, 0);
  }
  drawWallScore();
  for (const side of [-1, 1]) {
    drawNet(side);
    shape3D("box", side * 13.35, 3.65, 0, 0.04, 1.3, 2.1, "#bfe3ff", 0.4, 0.22); // backboard glass
  }
  for (const p of players) drawPlayer(p, seconds);
  if (ball) { drawBall3D(); drawEffects(seconds); }
  finishFrame();
}

// Two scoreboards on the back wall that show the real score.
function drawWallScore() {
  for (const x of [-10, 10]) {
    shape3D("box", x, 6.4, -18.9, 4.4, 2, 0.2, "#05070f");
    shape3D("box", x, 7.45, -18.85, 4.6, 0.12, 0.3, "#ffd166", 0.5);
    for (const team of [0, 1]) {
      save3D();
      move3D(x + (team ? 1.05 : -1.05), 6.35, -18.75);
      drawNumber(score[team], 1.1, teamColors[team], 1);
      restore3D();
    }
  }
}

function drawBall3D() {
  const { x, y, z } = ball;
  const shadow = Math.max(0.12, 0.27 - y * 0.03);
  shape3D("disc", x, 0.07, z, shadow, 1, shadow, "#000000", 0, 0.4);
  save3D();
  move3D(x, y, z);
  turnX(z * 3 + (ball.state === "shot" ? -gameClock * 9 : 0)); // backspin on a shot
  turnZ(-x * 3);
  const size = ballSize;
  shape3D("ball", 0, 0, 0, size, size, size, "#f07818", 0.12);
  // Black stripes: thin rings that poke out of the ball a tiny bit.
  shape3D("ball", 0, 0, 0, size * 1.02, size * 1.02, 0.02, "#33180a");
  shape3D("ball", 0, 0, 0, 0.02, size * 1.02, size * 1.02, "#33180a");
  for (const side of [-1, 1]) shape3D("ball", 0, side * size * 0.55, 0, size * 0.86, 0.018, size * 0.86, "#33180a");
  restore3D();
}
