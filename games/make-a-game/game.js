// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 250;   // how fast the runner moves left and right
const jumpPower = 620;     // how hard the runner jumps up
const gravity = 1600;      // how fast the runner falls back down
const playerSize = 30;
const tileSize = 40;       // how big each square of the grid is
const playerColor = "orange";
const skyColor = "#7ec8ff";
const blockColor = "#4caf50";

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const columns = canvas.width / tileSize;
const rows = canvas.height / tileSize;
const saveName = "make-a-game-platformer"; // the name of the save in this browser

let mode = "menu";      // "menu", "edit", "play" or "win"
let tool = "block";     // what you place when you click in the editor
let level = loadLevel() || makeStarterLevel();
let player = {};
let coinsLeft = [];     // coins still waiting to be grabbed while playing
let coinsGrabbed = 0;

// ===== THE LEVEL =====
// A level is a grid. Each square holds "", "block", "spike", "coin" or "flag".
function makeEmptyGrid() {
  const grid = [];
  for (let row = 0; row < rows; row++) grid.push(new Array(columns).fill(""));
  return grid;
}

function makeStarterLevel() {
  const grid = makeEmptyGrid();
  for (let col = 0; col < columns; col++) grid[rows - 1][col] = "block"; // the floor
  grid[rows - 2][8] = "spike";
  grid[rows - 4][12] = "block";
  grid[rows - 4][13] = "block";
  grid[rows - 5][12] = "coin";
  grid[rows - 2][5] = "coin";
  grid[rows - 2][columns - 2] = "flag";
  return { grid: grid, start: { col: 1, row: rows - 2 } };
}

// localStorage keeps your level in this browser, so it's still there next time.
function saveLevel() {
  localStorage.setItem(saveName, JSON.stringify(level));
}

function loadLevel() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveName));
    if (saved && saved.grid && saved.grid.length === rows) return saved;
  } catch (problem) {}
  return null;
}

// ===== SCREENS: menu, editor and play =====
const menu = document.getElementById("menu");
const maker = document.getElementById("maker");
const tools = document.getElementById("tools");
const playButton = document.getElementById("play-button");
const touchButtons = document.getElementById("touch-buttons");
const help = document.getElementById("help");

function showMenu() {
  mode = "menu";
  menu.hidden = false;
  maker.hidden = true;
}

function startEditing() {
  mode = "edit";
  menu.hidden = true;
  maker.hidden = false;
  tools.hidden = false;
  touchButtons.hidden = true;
  playButton.textContent = "▶️ Play";
  help.textContent = "Pick a tool, then click or drag on the grid to build.";
}

function startPlaying() {
  mode = "play";
  tools.hidden = true;
  touchButtons.hidden = false;
  playButton.textContent = "✏️ Edit";
  help.textContent = "Arrow keys or A/D to run. Up, W or Space to jump. Reach the flag!";
  coinsGrabbed = 0;
  coinsLeft = [];
  level.grid.forEach((line, row) => line.forEach((thing, col) => {
    if (thing === "coin") coinsLeft.push(col + "," + row);
  }));
  respawn();
}

function respawn() {
  // Stand the runner on the bottom middle of the start square.
  player = {
    x: level.start.col * tileSize + (tileSize - playerSize) / 2,
    y: level.start.row * tileSize + (tileSize - playerSize),
    speedY: 0,
    onGround: false,
  };
}

document.getElementById("pick-platformer").addEventListener("click", startEditing);
document.getElementById("menu-button").addEventListener("click", showMenu);
playButton.addEventListener("click", () => {
  if (mode === "edit") startPlaying();
  else startEditing();
});
document.getElementById("clear-button").addEventListener("click", () => {
  if (!confirm("Clear the whole level?")) return;
  level = { grid: makeEmptyGrid(), start: level.start };
  saveLevel();
});

// Tool buttons: remember which one is picked and light it up.
tools.querySelectorAll("[data-tool]").forEach((button) => {
  button.addEventListener("click", () => {
    tool = button.dataset.tool;
    tools.querySelectorAll("[data-tool]").forEach((b) => b.classList.remove("picked"));
    button.classList.add("picked");
  });
});

// ===== BUILDING: click or drag on the grid =====
let painting = false;

function findSquare(event) {
  // The canvas can be shrunk to fit a phone, so turn screen spots into grid squares.
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * (canvas.width / box.width);
  const y = (event.clientY - box.top) * (canvas.height / box.height);
  return { col: Math.floor(x / tileSize), row: Math.floor(y / tileSize) };
}

function placeThing(event) {
  const { col, row } = findSquare(event);
  if (col < 0 || col >= columns || row < 0 || row >= rows) return;
  if (tool === "start") level.start = { col, row };
  else if (tool === "eraser") level.grid[row][col] = "";
  else level.grid[row][col] = tool;
  saveLevel();
}

canvas.addEventListener("pointerdown", (event) => {
  if (mode !== "edit") return;
  painting = true;
  placeThing(event);
});
canvas.addEventListener("pointermove", (event) => { if (painting) placeThing(event); });
window.addEventListener("pointerup", () => { painting = false; });

// ===== CONTROLS for playing =====
const keysDown = {};
const touchDown = { left: false, right: false, jump: false };

window.addEventListener("keydown", (event) => {
  keysDown[event.key.toLowerCase()] = true;
  if (mode === "play" && (event.key.startsWith("Arrow") || event.key === " ")) event.preventDefault();
});
window.addEventListener("keyup", (event) => { keysDown[event.key.toLowerCase()] = false; });
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
});

// Phone buttons: held down = true, let go = false.
function holdButton(id, name) {
  const button = document.getElementById(id);
  button.addEventListener("pointerdown", (e) => { e.preventDefault(); touchDown[name] = true; });
  button.addEventListener("pointerup", () => { touchDown[name] = false; });
  button.addEventListener("pointerleave", () => { touchDown[name] = false; });
  button.addEventListener("pointercancel", () => { touchDown[name] = false; });
}
holdButton("touch-left", "left");
holdButton("touch-right", "right");
holdButton("touch-jump", "jump");

// ===== UPDATE: move the runner =====
function thingAt(col, row) {
  if (col < 0 || col >= columns) return "block"; // the sides are walls
  if (row < 0 || row >= rows) return "";          // the top and bottom are open
  return level.grid[row][col];
}

// Every grid square the runner's box is touching.
function squaresTouching(box) {
  const squares = [];
  for (let row = Math.floor(box.y / tileSize); row <= Math.floor((box.y + playerSize - 1) / tileSize); row++) {
    for (let col = Math.floor(box.x / tileSize); col <= Math.floor((box.x + playerSize - 1) / tileSize); col++) {
      squares.push({ col, row, thing: thingAt(col, row) });
    }
  }
  return squares;
}

function hitsBlock(box) {
  return squaresTouching(box).some((square) => square.thing === "block");
}

function update(seconds) {
  if (mode !== "play") return;

  const goLeft = keysDown.arrowleft || keysDown.a || touchDown.left;
  const goRight = keysDown.arrowright || keysDown.d || touchDown.right;
  const jump = keysDown.arrowup || keysDown.w || keysDown[" "] || touchDown.jump;

  // Move sideways one step, and step back if we bumped a block.
  let moveX = 0;
  if (goLeft) moveX -= playerSpeed * seconds;
  if (goRight) moveX += playerSpeed * seconds;
  player.x += moveX;
  if (hitsBlock(player)) player.x -= moveX;

  // Jumping only works when you're standing on something.
  if (jump && player.onGround) player.speedY = -jumpPower;

  // Gravity pulls you down a bit more every moment.
  player.speedY += gravity * seconds;
  const moveY = player.speedY * seconds;
  player.y += moveY;
  player.onGround = false;
  if (hitsBlock(player)) {
    player.y -= moveY;
    if (player.speedY > 0) player.onGround = true; // landed on a block
    player.speedY = 0;
  }

  // Fell off the bottom of the screen? Back to the start.
  if (player.y > canvas.height) respawn();

  // Check what we're touching: spikes, coins and flags.
  for (const square of squaresTouching(player)) {
    if (square.thing === "spike") respawn();
    if (square.thing === "flag") winLevel();
    const spot = square.col + "," + square.row;
    if (square.thing === "coin" && coinsLeft.includes(spot)) {
      coinsLeft = coinsLeft.filter((c) => c !== spot);
      coinsGrabbed++;
    }
  }
}

function winLevel() {
  mode = "win";
  help.textContent = "You won! Press ✏️ Edit to change your level.";
}

// ===== DRAW: show things =====
function drawThing(thing, col, row) {
  const x = col * tileSize;
  const y = row * tileSize;
  if (thing === "block") {
    pen.fillStyle = "#8d5a2b";
    pen.fillRect(x, y, tileSize, tileSize);
    pen.fillStyle = blockColor;
    pen.fillRect(x, y, tileSize, tileSize / 4); // grass on top
  } else if (thing === "spike") {
    pen.fillStyle = "#666";
    pen.beginPath();
    pen.moveTo(x, y + tileSize);
    pen.lineTo(x + tileSize / 2, y + 4);
    pen.lineTo(x + tileSize, y + tileSize);
    pen.fill();
  } else if (thing === "coin") {
    // While playing, a grabbed coin is gone.
    if (mode !== "edit" && !coinsLeft.includes(col + "," + row)) return;
    pen.fillStyle = "gold";
    pen.beginPath();
    pen.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 4, 0, Math.PI * 2);
    pen.fill();
  } else if (thing === "flag") {
    pen.fillStyle = "white";
    pen.fillRect(x + 8, y + 2, 4, tileSize - 2);
    pen.fillStyle = "red";
    pen.fillRect(x + 12, y + 2, 22, 14);
  }
}

function drawPlayer(x, y) {
  pen.fillStyle = playerColor;
  pen.fillRect(x, y, playerSize, playerSize);
  pen.fillStyle = "black"; // two eyes
  pen.fillRect(x + 7, y + 8, 5, 5);
  pen.fillRect(x + 18, y + 8, 5, 5);
}

function draw() {
  pen.fillStyle = skyColor;
  pen.fillRect(0, 0, canvas.width, canvas.height);

  level.grid.forEach((line, row) => line.forEach((thing, col) => drawThing(thing, col, row)));

  if (mode === "edit") {
    // Grid lines help you see where things go.
    pen.strokeStyle = "rgba(255,255,255,0.25)";
    for (let col = 0; col <= columns; col++) pen.strokeRect(col * tileSize, 0, 0, canvas.height);
    for (let row = 0; row <= rows; row++) pen.strokeRect(0, row * tileSize, canvas.width, 0);
    // A see-through runner shows where you start.
    pen.globalAlpha = 0.6;
    drawPlayer(level.start.col * tileSize + 5, level.start.row * tileSize + 10);
    pen.globalAlpha = 1;
  } else {
    drawPlayer(player.x, player.y);
    pen.fillStyle = "black";
    pen.font = "22px system-ui";
    pen.textAlign = "left";
    pen.fillText("🪙 " + coinsGrabbed, 12, 30);
  }

  if (mode === "win") {
    pen.fillStyle = "rgba(0,0,0,0.5)";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = "white";
    pen.font = "bold 60px system-ui";
    pen.textAlign = "center";
    pen.fillText("🎉 You won! 🎉", canvas.width / 2, canvas.height / 2);
    pen.font = "28px system-ui";
    pen.fillText("Coins: " + coinsGrabbed, canvas.width / 2, canvas.height / 2 + 50);
  }
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
