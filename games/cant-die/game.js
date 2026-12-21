// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300; // how far the creature moves in one second
const playerSize = 50;
const playerColor = "#9370db"; // purple. 3D colors must be # codes
const floorColor = "#4a3560";
const wallColor = "#6b4f8a";
const skyColor = "#1a1026";
const messageTime = 1.5; // how many seconds a "nope" message stays up
const bounceHeight = 1.5; // how high you hop when a trap fails

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words with this
setUp3D();

// The game keeps track of things in flat pixel spots, like a map seen from above.
// pixelsPerStep turns those spots into 3D steps when we draw.
const pixelsPerStep = 40;

const player = { x: 80, y: 250, hop: 0 };

// The traps. None of them can hurt you. That's the joke!
// Each one has a spot, a size, a kind, and what it says when it fails.
const traps = [
  { x: 250, y: 120, size: 70, kind: "fire", says: "The fire tickles!" },
  { x: 420, y: 330, size: 90, kind: "volcano", says: "Lava bath. Relaxing." },
  { x: 600, y: 150, size: 60, kind: "bomb", says: "BOOM! ...still here." },
  { x: 650, y: 400, size: 80, kind: "shark", says: "The shark broke its teeth." },
];

let tries = 0; // how many times you tried to die
let message = ""; // the words on screen right now
let messageTimer = 0; // how long until the message goes away
let touchingTrap = null; // so one touch only counts once
let clock = 0; // seconds since the game started, for wiggly animations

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

// Touching the 3D screen is tricky, so we steer toward the finger
// compared to the middle of the screen, like a joystick.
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

  // Finger away from the middle of the screen = walk that way.
  if (touchSpot) {
    const dx = touchSpot.x - canvas.width / 2;
    const dy = touchSpot.y - canvas.height / 2;
    const length = Math.hypot(dx, dy);
    if (length > 20) {
      player.x += (dx / length) * step;
      player.y += (dy / length) * step;
    }
  }

  // Stay inside the room.
  const half = playerSize / 2;
  player.x = keepBetween(player.x, half, 800 - half);
  player.y = keepBetween(player.y, half, 500 - half);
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
    player.hop = 1; // start a bounce
  }
  touchingTrap = trap || null;
}

function update(seconds) {
  clock += seconds;
  movePlayer(seconds);
  checkTraps();
  messageTimer -= seconds;
  player.hop = Math.max(0, player.hop - seconds * 2);
}

// ===== DRAW 3D: show things =====
// Turn a flat map spot into a 3D spot. The middle of the room is 0, 0.
function to3D(thing) {
  return { x: (thing.x - 400) / pixelsPerStep, z: (thing.y - 250) / pixelsPerStep };
}

function drawRoom() {
  shape3D("box", 0, -0.5, 0, 22, 1, 14.5, floorColor);
  shape3D("box", 0, 0.5, -7.5, 22, 1, 0.5, wallColor); // back wall
  shape3D("box", -11, 0.5, 0, 0.5, 1, 15.5, wallColor); // left wall
  shape3D("box", 11, 0.5, 0, 0.5, 1, 15.5, wallColor); // right wall
  shape3D("box", 0, 0.5, 7.5, 22, 1, 0.5, wallColor); // front wall
}

function drawFire(x, z) {
  // Three glowing cones that flicker up and down.
  const flames = [[0, 0, "#ff5500"], [-0.4, 0.3, "#ff9900"], [0.35, 0.25, "#ffdd00"]];
  for (const [dx, dz, color] of flames) {
    const tall = 1.4 + Math.sin(clock * 9 + dx * 5) * 0.3;
    shape3D("cone", x + dx, 0, z + dz, 0.45, tall, 0.45, color, 1);
  }
  shape3D("box", x, 0.1, z, 1.4, 0.2, 0.3, "#5a3010"); // logs
  shape3D("box", x, 0.1, z, 0.3, 0.2, 1.4, "#5a3010");
}

function drawVolcano(x, z) {
  shape3D("cone", x, 0, z, 1.3, 2, 1.3, "#5a3a2a");
  shape3D("disc", x, 1.75, z, 0.45, 1, 0.45, "#ff3300", 1); // lava on top
  // A lava blob that pops up and falls back down.
  const pop = (clock * 1.5) % 1;
  shape3D("ball", x, 2 + pop * 1.5, z, 0.2, 0.2, 0.2, "#ff6600", 1);
}

function drawBomb(x, z) {
  const puff = 1 + Math.sin(clock * 6) * 0.05; // it breathes like it's about to go off
  shape3D("ball", x, 0.7, z, 0.7 * puff, 0.7 * puff, 0.7 * puff, "#222222");
  shape3D("box", x, 1.5, z, 0.1, 0.4, 0.1, "#c8a060"); // fuse
  shape3D("ball", x, 1.75, z, 0.15, 0.15, 0.15, "#ffee00", 1); // spark
}

function drawShark(x, z) {
  shape3D("disc", x, 0.02, z, 1.5, 1, 1.5, "#2277dd"); // a little pool
  // The shark swims in a circle.
  const angle = clock * 1.5;
  const sx = x + Math.cos(angle) * 0.7, sz = z + Math.sin(angle) * 0.7;
  shape3D("cone", sx, 0, sz, 0.35, 1.1, 0.2, "#778899"); // fin
}

function drawTraps() {
  for (const trap of traps) {
    const spot = to3D(trap);
    if (trap.kind === "fire") drawFire(spot.x, spot.z);
    if (trap.kind === "volcano") drawVolcano(spot.x, spot.z);
    if (trap.kind === "bomb") drawBomb(spot.x, spot.z);
    if (trap.kind === "shark") drawShark(spot.x, spot.z);
  }
}

// The creature: a purple blob with horns and bored eyes. It always faces the camera.
function drawPlayer() {
  const spot = to3D(player);
  const r = playerSize / pixelsPerStep / 2;
  // A hop goes up and back down, like half a circle.
  const lift = Math.sin(player.hop * Math.PI) * bounceHeight;
  const y = r + lift;
  const x = spot.x, z = spot.z;

  shape3D("disc", x, 0.03, z, r * 0.9, 1, r * 0.9, "#22152e"); // shadow
  shape3D("ball", x, y, z, r, r, r, playerColor);
  shape3D("cone", x - r * 0.5, y + r * 0.7, z, r * 0.2, r * 0.6, r * 0.2, "#eeeeee"); // horns
  shape3D("cone", x + r * 0.5, y + r * 0.7, z, r * 0.2, r * 0.6, r * 0.2, "#eeeeee");
  shape3D("ball", x - r * 0.35, y + r * 0.2, z + r * 0.8, r * 0.25, r * 0.25, r * 0.25, "#ffffff"); // eyes
  shape3D("ball", x + r * 0.35, y + r * 0.2, z + r * 0.8, r * 0.25, r * 0.25, r * 0.25, "#ffffff");
  shape3D("ball", x - r * 0.35, y + r * 0.15, z + r * 1.0, r * 0.12, r * 0.12, r * 0.12, "#000000");
  shape3D("ball", x + r * 0.35, y + r * 0.15, z + r * 1.0, r * 0.12, r * 0.12, r * 0.12, "#000000");
  shape3D("box", x, y - r * 0.35, z + r * 0.9, r * 0.6, r * 0.08, r * 0.1, "#000000"); // flat mouth
}

function draw3D() {
  const spot = to3D(player);
  // The camera floats behind and above the creature and follows it a little.
  startFrame([spot.x * 0.6, 10, spot.z * 0.5 + 13], [spot.x * 0.7, 0, spot.z * 0.6 - 1], skyColor);
  drawRoom();
  drawTraps();
  drawPlayer();
  finishFrame();
}

// ===== DRAW WORDS: on the see-through layer on top =====
function drawWords() {
  pen.clearRect(0, 0, canvas.width, canvas.height); // see-through, so the 3D shows
  pen.fillStyle = "white";
  pen.font = "22px system-ui, sans-serif";
  pen.textAlign = "left";
  pen.textBaseline = "middle";
  pen.fillText("Tries to die: " + tries, 15, 25);

  if (messageTimer > 0) {
    pen.textAlign = "center";
    pen.font = "bold 36px system-ui, sans-serif";
    pen.fillStyle = "gold";
    pen.fillText(message, canvas.width / 2, 70);
  }
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw3D();
  drawWords();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
