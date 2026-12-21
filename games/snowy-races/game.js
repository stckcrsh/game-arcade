// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300;     // how fast you steer left and right
const startSpeed = 200;      // how fast you go down the mountain at the start
const topSpeed = 600;        // the fastest you can go
const speedUp = 15;          // how much faster you get every second
const treeCount = 12;        // how many trees are on the screen
const wipeoutTime = 1;       // seconds you stay down after hitting a tree
const playerSize = 40;
const snowColor = "white";
const boardColor = "orange";

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const player = { x: canvas.width / 2, y: 140, lean: 0 };
let speed = startSpeed;    // how fast you go downhill right now
let distance = 0;          // how far you have ridden
let wipeoutLeft = 0;       // seconds until you can ride again
const trees = [];

// Put a tree somewhere below the screen, so it scrolls up into view.
function placeTree(tree, startAnywhere) {
  tree.x = Math.random() * canvas.width;
  tree.y = startAnywhere
    ? 300 + Math.random() * canvas.height
    : canvas.height + Math.random() * canvas.height;
  tree.size = 25 + Math.random() * 20;
}
for (let i = 0; i < treeCount; i++) {
  const tree = {};
  placeTree(tree, true);
  trees.push(tree);
}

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

function steer(seconds) {
  const step = playerSpeed * seconds;
  let move = 0;
  if (keysDown.ArrowLeft) move -= step;
  if (keysDown.ArrowRight) move += step;
  // On a phone, the rider slides toward your finger.
  if (touchSpot) move = keepBetween(touchSpot.x - player.x, -step, step);

  player.x = keepBetween(player.x + move, playerSize / 2, canvas.width - playerSize / 2);
  player.lean = move / step || 0; // -1 is leaning left, 1 is leaning right
}

function hitsTree(tree) {
  const closeX = Math.abs(tree.x - player.x) < tree.size / 2 + playerSize / 3;
  const closeY = Math.abs(tree.y - player.y) < tree.size / 2 + playerSize / 3;
  return closeX && closeY;
}

function update(seconds) {
  if (wipeoutLeft > 0) {
    wipeoutLeft -= seconds;
    return; // you are lying in the snow, so nothing moves
  }

  steer(seconds);
  speed = Math.min(topSpeed, speed + speedUp * seconds);
  distance += speed * seconds;

  // You stay still on the screen. The trees move up, so it looks like you go down.
  for (const tree of trees) {
    tree.y -= speed * seconds;
    if (tree.y < -50) placeTree(tree, false);
    if (hitsTree(tree)) {
      wipeoutLeft = wipeoutTime;
      speed = startSpeed; // crashing makes you start slow again
      placeTree(tree, false);
    }
  }
}

// ===== DRAW: show things =====
function drawTree(tree) {
  pen.fillStyle = "saddlebrown";
  pen.fillRect(tree.x - 4, tree.y + tree.size / 2 - 6, 8, 12);
  pen.fillStyle = "forestgreen";
  pen.beginPath();
  pen.moveTo(tree.x, tree.y - tree.size / 2);
  pen.lineTo(tree.x - tree.size / 2, tree.y + tree.size / 2);
  pen.lineTo(tree.x + tree.size / 2, tree.y + tree.size / 2);
  pen.fill();
}

function drawPlayer() {
  pen.save();
  pen.translate(player.x, player.y);
  // Tip over when you wipe out, lean when you steer.
  pen.rotate(wipeoutLeft > 0 ? Math.PI / 2 : player.lean * 0.4);
  pen.fillStyle = boardColor;
  pen.fillRect(-playerSize / 2, playerSize / 4, playerSize, 8); // the board
  pen.font = playerSize + "px sans-serif";
  pen.textAlign = "center";
  pen.fillText("🏂", 0, playerSize / 4);
  pen.restore();
}

function drawWords() {
  pen.fillStyle = "navy";
  pen.font = "bold 22px sans-serif";
  pen.textAlign = "left";
  pen.fillText("Distance: " + Math.floor(distance / 10) + " m", 12, 30);
  pen.fillText("Speed: " + Math.floor(speed / 10), 12, 58);
  if (wipeoutLeft > 0) {
    pen.fillStyle = "crimson";
    pen.font = "bold 48px sans-serif";
    pen.textAlign = "center";
    pen.fillText("WIPEOUT!", canvas.width / 2, canvas.height / 2);
  }
}

function draw() {
  pen.fillStyle = snowColor;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  for (const tree of trees) drawTree(tree);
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
