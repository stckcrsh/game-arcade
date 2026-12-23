// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300; // how far the elf moves in one second
const playerSize = 40;
const bakeSeconds = 3; // how long the oven takes to bake a cookie
const cookiePrice = 5; // coins you get for selling one cookie
const backgroundColor = "#5a3a22"; // wooden bakery floor

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

// You are an elf baker.
const player = { x: 400, y: 300, carrying: false };

// The oven bakes cookies. The counter is where customers buy them.
const oven = { x: 120, y: 250, size: 110, bakeTimer: 0, cookieReady: false };
const counter = { x: 680, y: 250, size: 110 };

let coins = 0;
let cookiesSold = 0;

// Little "+5" numbers that float up when you sell something.
const floatingTexts = [];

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

// Is the elf standing close to this thing?
function isNear(thing) {
  const reach = thing.size / 2 + playerSize;
  return Math.abs(player.x - thing.x) < reach && Math.abs(player.y - thing.y) < reach;
}

function moveElf(seconds) {
  const step = playerSpeed * seconds;

  if (keysDown.ArrowLeft) player.x -= step;
  if (keysDown.ArrowRight) player.x += step;
  if (keysDown.ArrowUp) player.y -= step;
  if (keysDown.ArrowDown) player.y += step;

  if (touchSpot) {
    player.x += keepBetween(touchSpot.x - player.x, -step, step);
    player.y += keepBetween(touchSpot.y - player.y, -step, step);
  }

  // Stay inside the bakery (below the sign at the top).
  const half = playerSize / 2;
  player.x = keepBetween(player.x, half, canvas.width - half);
  player.y = keepBetween(player.y, 80 + half, canvas.height - half);
}

function updateOven(seconds) {
  // The oven keeps baking by itself until a cookie is ready.
  if (!oven.cookieReady) {
    oven.bakeTimer += seconds;
    if (oven.bakeTimer >= bakeSeconds) {
      oven.cookieReady = true;
      oven.bakeTimer = 0;
    }
  }

  // Walk to the oven with empty hands to pick up the cookie.
  if (oven.cookieReady && !player.carrying && isNear(oven)) {
    oven.cookieReady = false;
    player.carrying = true;
  }
}

function updateCounter() {
  // Walk to the counter holding a cookie to sell it.
  if (player.carrying && isNear(counter)) {
    player.carrying = false;
    coins += cookiePrice;
    cookiesSold += 1;
    floatingTexts.push({ x: counter.x, y: counter.y - 60, text: "+" + cookiePrice, life: 1 });
  }
}

function updateFloatingTexts(seconds) {
  for (const t of floatingTexts) {
    t.y -= 40 * seconds;
    t.life -= seconds;
  }
  // Throw away the ones that have faded out.
  while (floatingTexts.length > 0 && floatingTexts[0].life <= 0) floatingTexts.shift();
}

function update(seconds) {
  moveElf(seconds);
  updateOven(seconds);
  updateCounter();
  updateFloatingTexts(seconds);
}

// ===== DRAW: show things =====
function drawEmoji(emoji, x, y, size) {
  pen.font = size + "px serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(emoji, x, y);
}

function drawLabel(text, x, y) {
  pen.font = "bold 18px system-ui, sans-serif";
  pen.fillStyle = "white";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, x, y);
}

function drawOven() {
  pen.fillStyle = "#444";
  pen.fillRect(oven.x - oven.size / 2, oven.y - oven.size / 2, oven.size, oven.size);
  // The oven window glows orange while baking.
  pen.fillStyle = oven.cookieReady ? "#ffcc66" : "#ff6a00";
  pen.fillRect(oven.x - 35, oven.y - 20, 70, 45);
  if (oven.cookieReady) {
    drawEmoji("🍪", oven.x, oven.y + 2, 36);
  } else {
    // A bar that fills up as the cookie bakes.
    const done = oven.bakeTimer / bakeSeconds;
    pen.fillStyle = "#222";
    pen.fillRect(oven.x - 45, oven.y + 70, 90, 12);
    pen.fillStyle = "#4cd964";
    pen.fillRect(oven.x - 45, oven.y + 70, 90 * done, 12);
  }
  drawLabel("Oven", oven.x, oven.y - oven.size / 2 - 14);
}

function drawCounter() {
  pen.fillStyle = "#c0392b";
  pen.fillRect(counter.x - counter.size / 2, counter.y - counter.size / 2, counter.size, counter.size);
  pen.fillStyle = "white";
  pen.fillRect(counter.x - counter.size / 2, counter.y - counter.size / 2, counter.size, 16);
  drawEmoji("💰", counter.x, counter.y + 8, 44);
  drawLabel("Sell here", counter.x, counter.y - counter.size / 2 - 14);
  // A customer waiting behind the counter.
  drawEmoji("⛄", counter.x + 80, counter.y, 44);
}

function drawElf() {
  drawEmoji("🧝", player.x, player.y, playerSize);
  if (player.carrying) drawEmoji("🍪", player.x + 18, player.y - 22, 24);
}

function drawTopBar() {
  pen.fillStyle = "#1e5631"; // Christmas green
  pen.fillRect(0, 0, canvas.width, 70);
  pen.fillStyle = "#c0392b"; // red stripe
  pen.fillRect(0, 64, canvas.width, 6);

  pen.font = "bold 28px system-ui, sans-serif";
  pen.fillStyle = "gold";
  pen.textAlign = "left";
  pen.textBaseline = "middle";
  pen.fillText("🪙 " + coins, 20, 34);

  pen.textAlign = "right";
  pen.fillStyle = "white";
  pen.font = "bold 20px system-ui, sans-serif";
  pen.fillText("Cookies sold: " + cookiesSold, canvas.width - 20, 34);
}

function drawFloatingTexts() {
  pen.font = "bold 28px system-ui, sans-serif";
  pen.textAlign = "center";
  for (const t of floatingTexts) {
    pen.globalAlpha = Math.max(t.life, 0);
    pen.fillStyle = "gold";
    pen.fillText(t.text, t.x, t.y);
  }
  pen.globalAlpha = 1;
}

function draw() {
  pen.fillStyle = backgroundColor;
  pen.fillRect(0, 0, canvas.width, canvas.height);

  drawEmoji("🎄", 400, 440, 60); // a tree for decoration
  drawOven();
  drawCounter();
  drawElf();
  drawFloatingTexts();
  drawTopBar();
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
