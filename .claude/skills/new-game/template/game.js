// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300; // how far the player moves in one second
const playerSize = 40;
const playerColor = "orange";
const backgroundColor = "midnightblue";

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const player = { x: canvas.width / 2, y: canvas.height / 2 };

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

function update(seconds) {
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

// ===== DRAW: show things =====
function draw() {
  pen.fillStyle = backgroundColor;
  pen.fillRect(0, 0, canvas.width, canvas.height);

  pen.fillStyle = playerColor;
  pen.fillRect(player.x - playerSize / 2, player.y - playerSize / 2, playerSize, playerSize);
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
