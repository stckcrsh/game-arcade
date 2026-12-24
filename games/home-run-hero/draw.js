// Everything that paints the picture. The rules of the game are in game.js.

// ===== COLORS: change these to make it your team! =====
const teamColor = "#e63946";
const teamHatColor = "#1d3557";
const otherTeamColor = "#457b9d";
const skinColor = "#e0a878";

const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

// Where the bases are on the screen: home, first, second, third, home.
const baseSpots = [
  { x: 400, y: 435 }, { x: 620, y: 290 }, { x: 400, y: 222 }, { x: 180, y: 290 }, { x: 400, y: 435 },
];

function box(color, x, y, width, height) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}
function circle(color, x, y, size) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
}
function shape(color, points) {
  pen.fillStyle = color;
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.fill();
}
function line(color, width, points) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.stroke();
}
function words(text, x, y, size, color = "white", align = "center") {
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.lineJoin = "round";
  pen.lineWidth = size / 6;
  pen.strokeStyle = "#0b1d38"; // a dark edge keeps words easy to read
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}

function draw() {
  drawStadium();
  drawField();
  drawFielders();
  for (const runner of runners) drawRunner(runner);
  drawPitcher();
  // A hit ball flies away behind the batter; a pitched ball comes in front.
  if (mode === "hit") drawBall();
  drawHitCircle();
  if (!batterIsRunning) drawBatter();
  if (mode === "pitch") drawBall();
  for (const spark of sparks) circle(spark.color, spark.x, spark.y, 3);
  drawScoreboard();
  drawMessages();
}

// ===== THE BALLPARK =====
function drawStadium() {
  box("#7cc6fe", 0, 0, 800, 60);
  box("#5c677d", 0, 50, 800, 90);
  const crowdColors = ["#ffd166", "#ef476f", "#06d6a0", "#f8f9fa", "#118ab2"];
  const jumping = message === "HOME RUN!" && mode === "hit";
  for (let row = 0; row < 4; row++) {
    for (let seat = 0; seat < 45; seat++) {
      const number = row * 7 + seat * 3;
      const hop = jumping ? Math.abs(Math.sin(modeTime * 9 + number)) * 7 : 0;
      circle(crowdColors[number % 5], seat * 18 + (row % 2) * 9, 64 + row * 19 - hop, 6);
    }
  }
  box("#1b4332", 0, 134, 800, 34);
  box("#ffd166", 0, 132, 800, 4);
}

function drawField() {
  box("#40a35a", 0, 168, 800, 332);
  for (let i = 0; i < 4; i++) box("#4ab366", 0, 180 + i * i * 22 + i * 18, 800, 14 + i * 10); // mowed stripes
  shape("#c98d5b", [[400, 480], [690, 290], [400, 203], [110, 290]]);
  shape("#4ab366", [[400, 385], [555, 290], [400, 236], [245, 290]]);
  line("white", 3, [[0, 172], [400, 435], [800, 172]]);
  pen.fillStyle = "#c98d5b";
  pen.beginPath();
  pen.ellipse(400, 440, 190, 50, 0, 0, Math.PI * 2);
  pen.ellipse(400, 258, 42, 11, 0, 0, Math.PI * 2);
  pen.fill();
  for (const base of baseSpots.slice(1, 4)) {
    shape("white", [[base.x - 11, base.y], [base.x, base.y - 5], [base.x + 11, base.y], [base.x, base.y + 5]]);
  }
  shape("white", [[378, 428], [422, 428], [422, 438], [400, 450], [378, 438]]);
}

// ===== PEOPLE =====
// One small person, used for runners, fielders and the pitcher. x, y is at the feet.
function drawPerson(x, y, size, shirt, hat, step = 0) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  const stride = Math.sin(step) * 7;
  line("#f1f3f5", 6, [[-stride - 3, 0], [0, -20], [stride + 3, 0]]);
  line(skinColor, 5, [[-10 + stride, -24], [0, -38], [10 + stride, -24]]);
  box(shirt, -8, -42, 16, 24);
  circle(skinColor, 0, -50, 8);
  pen.fillStyle = hat;
  pen.beginPath();
  pen.arc(0, -52, 8.5, Math.PI, 0);
  pen.fill();
  box(hat, -10, -53, 20, 3);
  pen.restore();
}

function drawRunner(runner) {
  const base = Math.min(3, Math.floor(runner.spot));
  const from = baseSpots[base], to = baseSpots[base + 1];
  const part = runner.spot - base;
  const x = from.x + (to.x - from.x) * part;
  const y = from.y + (to.y - from.y) * part;
  const running = runner.spot < runner.goal;
  drawPerson(x, y, y / 330, teamColor, teamHatColor, running ? modeTime * 16 : 0);
}

function drawFielders() {
  const homes = [{ x: 190, y: 205 }, { x: 400, y: 192 }, { x: 610, y: 205 }];
  const chasing = mode === "hit" && batterIsRunning;
  // The fielder closest to where the ball lands runs after it.
  let closest = null;
  if (chasing) {
    const gap = (home) => Math.abs(home.x - flight.landX);
    closest = homes.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  }
  for (const home of homes) {
    const part = home === closest ? Math.min(1, modeTime / (flight.seconds + 0.5)) : 0;
    const goalY = chasing ? Math.max(180, flight.landY) : home.y;
    const x = part ? home.x + (flight.landX - home.x) * part : home.x;
    const y = home.y + (goalY - home.y) * part;
    drawPerson(x, y, 0.55, otherTeamColor, "#222", part > 0 && part < 1 ? modeTime * 16 : 0);
  }
}

function drawPitcher() {
  drawPerson(400, 258, 0.95, otherTeamColor, "#222");
  let hand = [410, 226];
  // Just before the throw, the pitcher winds the arm up.
  if (mode === "windup" && modeTime > windupSeconds - 0.6) hand = [420, 196 + Math.sin(modeTime * 12) * 3];
  if (mode === "pitch" && modeTime < 0.25) hand = [418, 208 + modeTime * 60];
  line(skinColor, 5, [[406, 222], hand]);
  if (mode === "windup") circle("white", hand[0], hand[1], 4);
}

// You, seen from behind.
function drawBatter() {
  const x = 285;
  pen.fillStyle = "rgba(0, 0, 0, 0.2)";
  pen.beginPath();
  pen.ellipse(x, 448, 55, 10, 0, 0, Math.PI * 2);
  pen.fill();
  line("#f1f3f5", 22, [[x - 24, 440], [x - 12, 375], [x + 12, 375], [x + 26, 440]]);
  line("#222", 12, [[x - 28, 446], [x - 18, 446]]);
  line("#222", 12, [[x + 22, 446], [x + 34, 446]]);
  shape(teamColor, [[x - 30, 295], [x + 30, 295], [x + 24, 382], [x - 24, 382]]);
  box("#222", x - 24, 376, 48, 7);
  words("7", x, 353, 38);
  circle(skinColor, x, 268, 21);
  circle(teamHatColor, x, 262, 24);
  box(teamHatColor, x, 262, 32, 7);
  drawArmsAndBat(x);
}

function drawArmsAndBat(x) {
  const ready = -1.9, across = 0.05; // bat angles: pointing up, and pointing over the plate
  let turn = 0; // 0 = ready, 1 = swung
  if (swingTime !== null) {
    if (swingTime < 0.07) turn = swingTime / 0.07;
    else if (swingTime < 0.35) turn = 1;
    else turn = Math.max(0, 1 - (swingTime - 0.35) / 0.3);
  }
  const angle = ready + (across - ready) * turn;
  const handX = x + 34 + 12 * turn, handY = 308 + 24 * turn;
  line(teamColor, 15, [[x - 24, 303], [handX - 8, handY + 6]]);
  line(teamColor, 15, [[x + 24, 303], [handX, handY]]);
  pen.save();
  pen.translate(handX, handY);
  pen.rotate(angle);
  line("#a86b32", 7, [[-6, 0], [45, 0]]);
  line("#c68642", 14, [[52, 0], [100, 0]]);
  pen.restore();
  circle(skinColor, handX, handY, 9);
}

// ===== THE BALL =====
function drawBall() {
  if (!ball) return;
  circle("white", ball.x, ball.y, ball.size);
  pen.strokeStyle = "#d62828";
  pen.lineWidth = Math.max(1, ball.size / 9);
  for (const side of [-1, 1]) {
    pen.beginPath();
    const middle = side === 1 ? 0 : Math.PI;
    pen.arc(ball.x - side * ball.size * 1.2, ball.y, ball.size, middle - 0.6, middle + 0.6);
    pen.stroke();
  }
}

// The yellow circle shows the perfect spot. A perfect ball fills it exactly.
function drawHitCircle() {
  if (mode !== "windup" && mode !== "pitch") return;
  pen.strokeStyle = "#ffe066";
  pen.lineWidth = 4;
  pen.beginPath();
  pen.arc(400, 335, 24, 0, Math.PI * 2);
  pen.stroke();
}

// ===== WORDS =====
function drawScoreboard() {
  box("rgba(11, 29, 56, 0.85)", 0, 0, 800, 42);
  words("Runs: " + score, 20, 29, 22, "#ffe066", "left");
  words("Best: " + best, 780, 29, 22, "white", "right");
  drawLights("Strikes", 235, strikes, strikesForOut, "#ffd166");
  drawLights("Outs", 450, outs, outsForGameOver, "#ff5d5d");
}
function drawLights(name, x, lit, total, color) {
  words(name, x, 28, 18, "white", "left");
  for (let i = 0; i < total; i++) circle(i < lit ? color : "#3d4f6e", x + 85 + i * 24, 21, 8);
}

function drawMessages() {
  if (mode === "title") {
    box("rgba(11, 29, 56, 0.75)", 100, 110, 600, 280);
    words("⚾ HOME RUN HERO ⚾", 400, 170, 44, "#ffe066");
    words("Swing when the ball fills the yellow circle!", 400, 220, 24);
    words("Perfect timing = HOME RUN", 400, 262, 24, "#ffd166");
    words("3 strikes is an out. 3 outs and the game is over.", 400, 302, 21);
    words("Press Space or tap to play", 400, 358, 28, "#80ffdb");
  } else if (mode === "over") {
    box("rgba(11, 29, 56, 0.85)", 150, 90, 500, 330);
    words("GAME OVER", 400, 145, 44, "#ffe066");
    words("You scored " + score + (score === 1 ? " run!" : " runs!"), 400, 190, 28);
    words("Home runs: " + hitCounts["HOME RUN"], 400, 235, 23);
    words("Triples: " + hitCounts.TRIPLE, 400, 265, 23);
    words("Doubles: " + hitCounts.DOUBLE, 400, 295, 23);
    words("Singles: " + hitCounts.SINGLE, 400, 325, 23);
    words("Press Space or tap to play again", 400, 385, 25, "#80ffdb");
  } else if (message) {
    words(message, 400, 120, message === "HOME RUN!" ? 72 : 54, "#ffe066");
    words(smallMessage + (smallMessage ? "  •  " : "") + pitch.name, 400, 158, 22);
  }
}
