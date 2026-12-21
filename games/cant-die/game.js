// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300; // how far the creature moves in one second
const playerSize = 50;
const playerColor = "mediumpurple";
const backgroundColor = "#2b1d3a";
const messageTime = 1.5; // how many seconds a "nope" message stays up

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const player = { x: 80, y: canvas.height / 2 };

// The traps. None of them can hurt you. That's the joke!
// Each one has a spot, a size, an emoji, and what it says when it fails.
const traps = [
  { x: 250, y: 120, size: 70, emoji: "🔥", says: "The fire tickles!" },
  { x: 420, y: 330, size: 70, emoji: "🌋", says: "Lava bath. Relaxing." },
  { x: 600, y: 150, size: 70, emoji: "💣", says: "BOOM! ...still here." },
  { x: 650, y: 400, size: 70, emoji: "🦈", says: "The shark broke its teeth." },
];

let tries = 0; // how many times you tried to die
let message = ""; // the words on screen right now
let messageTimer = 0; // how long until the message goes away
let touchingTrap = null; // so one touch only counts once

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll the page
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
});
// If you click away from the game, let go of everything.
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
canvas.addEventListener("pointerdown", (event) => { touchSpot = findSpot(event); });
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function movePlayer(seconds) {
  const step = playerSpeed * seconds;

  if (keysDown.ArrowLeft) player.x -= step;
  if (keysDown.ArrowRight) player.x += step;
  if (keysDown.ArrowUp) player.y -= step;
  if (keysDown.ArrowDown) player.y += step;

  if (touchSpot) {
    player.x += keepBetween(touchSpot.x - player.x, -step, step);
    player.y += keepBetween(touchSpot.y - player.y, -step, step);
  }

  // Stay on the screen.
  const half = playerSize / 2;
  player.x = keepBetween(player.x, half, canvas.width - half);
  player.y = keepBetween(player.y, half, canvas.height - half);
}

// Two things touch when the distance between their middles is small enough.
function isTouching(trap) {
  const distance = Math.hypot(player.x - trap.x, player.y - trap.y);
  return distance < (playerSize + trap.size) / 2;
}

function checkTraps() {
  const trap = traps.find(isTouching);
  // Only count a NEW touch, not every frame you stand on it.
  if (trap && trap !== touchingTrap) {
    tries += 1;
    message = trap.says;
    messageTimer = messageTime;
  }
  touchingTrap = trap || null;
}

function update(seconds) {
  movePlayer(seconds);
  checkTraps();
  messageTimer -= seconds;
}

// ===== DRAW: show things =====
function drawTraps() {
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (const trap of traps) {
    pen.font = trap.size + "px serif";
    pen.fillText(trap.emoji, trap.x, trap.y);
  }
}

// The creature: a purple blob with two angry-but-bored eyes.
function drawPlayer() {
  const r = playerSize / 2;
  pen.fillStyle = playerColor;
  pen.beginPath();
  pen.arc(player.x, player.y, r, 0, Math.PI * 2);
  pen.fill();

  // eyes
  pen.fillStyle = "white";
  pen.beginPath();
  pen.arc(player.x - r * 0.35, player.y - r * 0.2, r * 0.25, 0, Math.PI * 2);
  pen.arc(player.x + r * 0.35, player.y - r * 0.2, r * 0.25, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "black";
  pen.beginPath();
  pen.arc(player.x - r * 0.35, player.y - r * 0.15, r * 0.12, 0, Math.PI * 2);
  pen.arc(player.x + r * 0.35, player.y - r * 0.15, r * 0.12, 0, Math.PI * 2);
  pen.fill();

  // a flat, unimpressed mouth
  pen.strokeStyle = "black";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(player.x - r * 0.3, player.y + r * 0.4);
  pen.lineTo(player.x + r * 0.3, player.y + r * 0.4);
  pen.stroke();
}

function drawWords() {
  pen.fillStyle = "white";
  pen.font = "22px system-ui, sans-serif";
  pen.textAlign = "left";
  pen.fillText("Tries to die: " + tries, 15, 25);

  if (messageTimer > 0) {
    pen.textAlign = "center";
    pen.font = "bold 36px system-ui, sans-serif";
    pen.fillStyle = "gold";
    pen.fillText(message, canvas.width / 2, 60);
  }
}

function draw() {
  pen.fillStyle = backgroundColor;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  drawTraps();
  drawPlayer();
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
