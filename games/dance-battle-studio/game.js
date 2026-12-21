// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300;      // how far the dancer walks in one second
const playerColor = "hotpink";
const pointsPerKick = 1;      // points you get each time you kick a tree
const moneyPerPoint = 1;      // how many dollars one point sells for at the shelter
const studioPieceCost = 10;   // dollars for each piece of the dance studio
const kickTime = 0.3;         // seconds one kick lasts

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const groundY = 420;                 // where the ground starts

const player = { x: 200, facing: 1, kickTimer: 0 }; // facing: 1 = right, -1 = left
let points = 0;
let money = 0;
let level = 1;
let piecesBuilt = 0;     // the studio has 4 pieces: floor, walls, roof, sign
let buildWait = 0;       // a short pause so pieces get built one at a time
let message = "Kick the trees to get points!";
let messageTimer = 4;
const popups = [];       // little floating words like "+1"

const shelter = { x: 80 };
const studio = { x: 690 };
const trees = [{ x: 260, shake: 0 }, { x: 400, shake: 0 }, { x: 540, shake: 0 }];

// ===== SEASON: whatever season it is in real life, it is in the game =====
function findSeason() {
  const month = new Date().getMonth(); // 0 = January, 11 = December
  if (month === 11 || month <= 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "fall";
}
const seasonLooks = {
  winter: { sky: "#9fb8d8", ground: "#f4f8ff", leaves: "#e8f2ff", falling: "white" },
  spring: { sky: "#bfe3ff", ground: "#7ccf6b", leaves: "#ffb7d5", falling: "#ffc8de" },
  summer: { sky: "#6ec6ff", ground: "#4caf50", leaves: "#2e8b3a", falling: null },
  fall:   { sky: "#f5c58a", ground: "#9c7a3c", leaves: "#e8792b", falling: "#d9541e" },
};
const season = findSeason();
const look = seasonLooks[season];

// Snowflakes, petals or leaves drifting down.
const flakes = [];
for (let i = 0; i < 40; i++) {
  flakes.push({ x: Math.random() * canvas.width, y: Math.random() * groundY });
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing
let lastTapTime = 0;

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key === " ") { kick(); event.preventDefault(); }
  if (event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll the page
});
window.addEventListener("keyup", (event) => { keysDown[event.key] = false; });
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  touchSpot = null;
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}
canvas.addEventListener("pointerdown", (event) => {
  // Tapping twice really fast is a kick (her phone idea!).
  const now = performance.now();
  if (now - lastTapTime < 300) {
    kick();
    touchSpot = null;
  } else {
    touchSpot = findSpot(event);
  }
  lastTapTime = now;
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

// ===== ACTIONS =====
function say(text) {
  message = text;
  messageTimer = 2.5;
}

function addPopup(text, x, y, color) {
  popups.push({ text, x, y, color, life: 1 });
}

function kick() {
  if (player.kickTimer > 0) return; // still finishing the last kick
  player.kickTimer = kickTime;
  for (const tree of trees) {
    if (Math.abs(tree.x - player.x) < 70) {
      tree.shake = 0.3;
      points += pointsPerKick;
      addPopup("+" + pointsPerKick, tree.x, groundY - 150, "gold");
    }
  }
}

// Stand in the shelter to sell all your points for money.
function sellPoints() {
  if (points === 0) return;
  const earned = points * moneyPerPoint;
  money += earned;
  points = 0;
  addPopup("Sold! +$" + earned, shelter.x, groundY - 120, "lime");
}

// Stand on the studio lot to spend money, one piece at a time.
function buildStudio() {
  if (buildWait > 0) return;
  if (money < studioPieceCost) {
    if (messageTimer <= 0) say("Each piece costs $" + studioPieceCost);
    return;
  }
  money -= studioPieceCost;
  piecesBuilt += 1;
  buildWait = 0.6;
  addPopup("-$" + studioPieceCost, studio.x, groundY - 160, "tomato");
  if (piecesBuilt === 4) {
    say("Your dance studio is done! Level " + (level + 1) + "!");
    buildWait = 2.5; // let her see the finished studio before the next level
  }
}

function nextLevel() {
  level += 1;
  piecesBuilt = 0;
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function update(seconds) {
  const step = playerSpeed * seconds;
  let move = 0;
  if (keysDown.ArrowLeft) move -= step;
  if (keysDown.ArrowRight) move += step;
  if (touchSpot) move += keepBetween(touchSpot.x - player.x, -step, step);
  if (move !== 0) player.facing = Math.sign(move);
  player.x = keepBetween(player.x + move, 30, canvas.width - 30);

  player.kickTimer -= seconds;
  messageTimer -= seconds;
  for (const tree of trees) tree.shake -= seconds;

  // Studio pause: when the studio is finished and the pause ends, go to the next level.
  if (buildWait > 0) {
    buildWait -= seconds;
    if (buildWait <= 0 && piecesBuilt === 4) nextLevel();
  }

  if (Math.abs(player.x - shelter.x) < 50) sellPoints();
  if (Math.abs(player.x - studio.x) < 60 && piecesBuilt < 4) buildStudio();

  for (const popup of popups) { popup.y -= 40 * seconds; popup.life -= seconds; }
  while (popups.length > 0 && popups[0].life <= 0) popups.shift();

  for (const flake of flakes) {
    flake.y += 40 * seconds;
    flake.x += Math.sin(flake.y / 30) * 0.5;
    if (flake.y > groundY) { flake.y = 0; flake.x = Math.random() * canvas.width; }
  }
}

// ===== DRAW: show things =====
function drawTree(tree) {
  const wiggle = tree.shake > 0 ? Math.sin(tree.shake * 60) * 6 : 0;
  pen.fillStyle = "#6b4226";
  pen.fillRect(tree.x - 10, groundY - 90, 20, 90);
  pen.fillStyle = look.leaves;
  pen.beginPath();
  pen.arc(tree.x + wiggle, groundY - 120, 50, 0, Math.PI * 2);
  pen.fill();
}

function drawShelter() {
  const x = shelter.x;
  pen.fillStyle = "#8d5a3b";
  pen.fillRect(x - 50, groundY - 80, 100, 80);
  pen.fillStyle = "#5a3522";
  pen.beginPath();
  pen.moveTo(x - 60, groundY - 80);
  pen.lineTo(x, groundY - 130);
  pen.lineTo(x + 60, groundY - 80);
  pen.fill();
  pen.fillStyle = "#3b2416";
  pen.fillRect(x - 15, groundY - 45, 30, 45); // door
  pen.fillStyle = "white";
  pen.font = "bold 14px system-ui";
  pen.textAlign = "center";
  pen.fillText("SHELTER", x, groundY - 58);
}

function drawStudio() {
  const x = studio.x;
  if (piecesBuilt === 0) {
    // An empty lot with a sign.
    pen.strokeStyle = "#555";
    pen.setLineDash([8, 6]);
    pen.strokeRect(x - 70, groundY - 110, 140, 110);
    pen.setLineDash([]);
  }
  if (piecesBuilt >= 1) { pen.fillStyle = "#c9a26b"; pen.fillRect(x - 75, groundY - 12, 150, 12); } // floor
  if (piecesBuilt >= 2) { pen.fillStyle = "#b388ff"; pen.fillRect(x - 70, groundY - 110, 140, 98); } // walls
  if (piecesBuilt >= 3) { // roof
    pen.fillStyle = "#6a1b9a";
    pen.beginPath();
    pen.moveTo(x - 85, groundY - 110);
    pen.lineTo(x, groundY - 160);
    pen.lineTo(x + 85, groundY - 110);
    pen.fill();
  }
  if (piecesBuilt >= 4) { // sign
    pen.fillStyle = "gold";
    pen.fillRect(x - 60, groundY - 95, 120, 26);
    pen.fillStyle = "#6a1b9a";
    pen.font = "bold 14px system-ui";
    pen.textAlign = "center";
    pen.fillText("DANCE STUDIO", x, groundY - 77);
  }
  pen.fillStyle = "#222";
  pen.font = "13px system-ui";
  pen.textAlign = "center";
  pen.fillText("Studio " + piecesBuilt + "/4  ($" + studioPieceCost + " each)", x, groundY + 22);
}

function drawDancer() {
  const x = player.x;
  const hips = groundY - 40;
  pen.strokeStyle = playerColor;
  pen.lineWidth = 6;
  pen.lineCap = "round";
  pen.beginPath();
  pen.moveTo(x, hips); pen.lineTo(x, hips - 40);                         // body
  pen.moveTo(x - 22, hips - 45); pen.lineTo(x + 22, hips - 45);           // arms
  if (player.kickTimer > 0) {
    pen.moveTo(x, hips); pen.lineTo(x + player.facing * 45, hips - 10);  // kicking leg
    pen.moveTo(x, hips); pen.lineTo(x - player.facing * 8, groundY);     // standing leg
  } else {
    pen.moveTo(x, hips); pen.lineTo(x - 12, groundY);
    pen.moveTo(x, hips); pen.lineTo(x + 12, groundY);
  }
  pen.stroke();
  pen.fillStyle = playerColor;
  pen.beginPath();
  pen.arc(x, hips - 55, 13, 0, Math.PI * 2); // head
  pen.fill();
}

function drawWords() {
  pen.textAlign = "left";
  pen.fillStyle = "#222";
  pen.font = "bold 20px system-ui";
  pen.fillText("Points: " + points + "    Money: $" + money + "    Level: " + level, 16, 32);
  pen.textAlign = "right";
  pen.fillText(season.toUpperCase(), canvas.width - 16, 32);

  pen.textAlign = "center";
  for (const popup of popups) {
    pen.globalAlpha = Math.max(0, popup.life);
    pen.fillStyle = popup.color;
    pen.font = "bold 22px system-ui";
    pen.fillText(popup.text, popup.x, popup.y);
  }
  pen.globalAlpha = 1;

  if (messageTimer > 0) {
    pen.fillStyle = "#222";
    pen.font = "bold 24px system-ui";
    pen.fillText(message, canvas.width / 2, 80);
  }
}

function draw() {
  pen.fillStyle = look.sky;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = look.ground;
  pen.fillRect(0, groundY, canvas.width, canvas.height - groundY);

  drawShelter();
  drawStudio();
  for (const tree of trees) drawTree(tree);
  drawDancer();

  if (look.falling) {
    pen.fillStyle = look.falling;
    for (const flake of flakes) pen.fillRect(flake.x, flake.y, 4, 4);
  }
  drawWords();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
