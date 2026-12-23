// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = true; // 🎄 Santa hat, a Christmas tree, lights and snow! Set to false after Christmas
const playerSpeed = 300; // how far the creature moves in one second
const playerSize = 50;
const playerColor = "#9370db"; // purple. 3D colors must be # codes
const bellyColor = "#c9b3f0";
const hornColor = "#eeeeee";
const legSwing = 0.7; // how far the arms and legs swing when walking
const stepsPerSecond = 2; // how fast the legs move when walking
const turnSpeed = 10; // how fast the creature turns to face where it walks
const wallColor = "#6b4f8a";
const skyColor = "#1a1026";
const messageTime = 2; // how many seconds a message stays up
const bounceHeight = 1.5; // how high you hop when you grab a trap
const jumpPower = 8; // how hard you jump. Bigger = higher and farther
const gravity = 22; // how hard you get pulled back down
const jumpsInAir = 2; // 2 = double jump! Try 3 for a triple jump
const sleepTime = 3; // how many seconds you are knocked out before the next level
const skipToEnding = false; // change to true to watch the ending right away (for testing)
const startOnLevel = 1; // which level to start on. Handy for testing a level you are making

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words with this
setUp3D();

// The game keeps track of things in flat pixel spots, like a map seen from above.
// pixelsPerStep turns those spots into 3D steps when we draw.
const pixelsPerStep = 40;

// Where you start, and where the pot is, unless a level says different.
const startSpot = { x: 80, y: 250 };
const potSpot = { x: 140, y: 420 };

// facing is which way the creature looks (0 = toward you).
// walkTime counts up while walking, to swing the legs back and forth.
// up and upSpeed are for jumping (see obby.js).
const player = {
  x: startSpot.x, y: startSpot.y, hop: 0, facing: 0, walkTime: 0, walking: false,
  up: 0, upSpeed: 0, onGround: true, jumpsLeft: jumpsInAir,
};

// The level you are on. Levels live in levels.js.
function currentLevel() {
  return levels[levelNumber];
}
function currentTraps() {
  return currentLevel().traps;
}

// The mixing pot. Bring traps here to combine them.
function currentPot() {
  const spot = currentLevel().pot || potSpot;
  return { x: spot.x, y: spot.y, size: 80 };
}

function putPlayerAtStart() {
  const spot = currentLevel().start || startSpot;
  player.x = spot.x;
  player.y = spot.y;
  player.up = 0;
  player.upSpeed = 0;
  player.onGround = true;
  player.jumpsLeft = jumpsInAir;
}

let levelNumber = startOnLevel - 1; // lists start counting at 0, so level 1 is number 0
let carrying = []; // the traps you picked up
let asleep = 0; // seconds left being knocked out. 0 means awake
let cutsceneTime = skipToEnding ? 0 : null; // seconds into the ending movie. null means it isn't playing
let touchingPot = false;

let tries = 0; // how many times you tried a mix
let message = ""; // the words on screen right now
let messageTimer = 0; // how long until the message goes away
let touchingTrap = null; // so one touch only counts once
let clock = 0; // seconds since the game started, for wiggly animations

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where the steering finger or mouse is pressing
let steeringFinger = null; // which finger is steering, so a second finger can jump

// The JUMP button for phones, in screen spots. Only shown on touch screens.
const jumpButton = { x: 730, y: 420, radius: 55 };
const isTouchScreen = navigator.maxTouchPoints > 0;

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key === " " && wantsToPlayAgain()) playAgain();
  else if (event.key === " " && !event.repeat) jump();
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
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
canvas.addEventListener("pointerdown", (event) => {
  if (wantsToPlayAgain()) {
    playAgain();
    return;
  }
  const spot = findSpot(event);
  const jumpDistance = Math.hypot(spot.x - jumpButton.x, spot.y - jumpButton.y);
  if (isTouchScreen && jumpDistance < jumpButton.radius) {
    jump();
    return;
  }
  touchSpot = spot;
  steeringFinger = event.pointerId;
});
canvas.addEventListener("pointermove", (event) => {
  if (event.pointerId === steeringFinger) touchSpot = findSpot(event);
});
function letGo(event) {
  if (event.pointerId === steeringFinger) {
    touchSpot = null;
    steeringFinger = null;
  }
}
window.addEventListener("pointerup", letGo);
window.addEventListener("pointercancel", letGo);

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function movePlayer(seconds) {
  const step = playerSpeed * seconds;
  const oldX = player.x, oldY = player.y;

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

  updateWalking(player.x - oldX, player.y - oldY, seconds);
}

// Turn to face where we're going, and swing the legs while moving.
function updateWalking(dx, dy, seconds) {
  player.walking = Math.hypot(dx, dy) > 0.1;
  if (!player.walking) return;
  player.walkTime += seconds;

  // atan2 turns a direction into an angle.
  const target = Math.atan2(dx, dy);
  // Turn the short way around, not the long way.
  let difference = target - player.facing;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  player.facing += difference * Math.min(1, turnSpeed * seconds);
}

// Two things touch when the distance between their middles is small enough.
function isTouching(trap) {
  const distance = Math.hypot(player.x - trap.x, player.y - trap.y);
  return distance < (playerSize + trap.size) / 2;
}

function say(words) {
  message = words;
  messageTimer = messageTime;
}

function checkTraps() {
  const trap = currentTraps().find(isTouching);
  // Only count a NEW touch, not every frame you stand on it.
  if (trap && trap !== touchingTrap && !carrying.includes(trap.kind)) {
    carrying.push(trap.kind);
    say(trap.says);
    player.hop = 1; // start a bounce
  }
  touchingTrap = trap || null;
}

// Is what you carry EXACTLY the recipe? Same count, and every one is in it.
function isRightMix(recipe) {
  return carrying.length === recipe.length && carrying.every((kind) => recipe.includes(kind));
}

function checkPot() {
  const recipe = currentLevel().recipe;
  if (!recipe) return; // this level has no pot
  const nowTouching = isTouching(currentPot());
  if (nowTouching && !touchingPot && carrying.length > 0) {
    tries += 1;
    if (isRightMix(recipe)) {
      asleep = sleepTime;
      say("KNOCKED OUT! Zzz...");
    } else {
      // A hint, so it's a puzzle and not just guessing.
      const right = carrying.filter((kind) => recipe.includes(kind)).length;
      const wrong = carrying.length - right;
      say("Nope! " + right + " right, " + wrong + " wrong.");
    }
    carrying = []; // the pot uses up everything you carried
  }
  touchingPot = nowTouching;
}

// Some obbys have one thing at the end that knocks you out.
function checkGoal() {
  const goal = currentLevel().goal;
  if (goal && isTouching(goal)) {
    asleep = sleepTime;
    say(goal.says);
  }
}

function wakeUpInNextLevel() {
  levelNumber += 1;
  if (levelNumber >= levels.length) {
    // All levels done! Wake up on the throne and start the ending movie.
    levelNumber = levels.length - 1;
    cutsceneTime = 0;
    return;
  }
  putPlayerAtStart();
  carrying = [];
  say("Level " + (levelNumber + 1) + ". You woke up. Ugh, still alive.");
}

// Start over from level 1, after the ending.
function playAgain() {
  levelNumber = 0;
  tries = 0;
  carrying = [];
  cutsceneTime = null;
  putPlayerAtStart();
  player.facing = 0;
  say("Level 1. Here we go again!");
}

// After THE END shows up, Space or a tap plays again.
function wantsToPlayAgain() {
  return cutsceneTime !== null && cutsceneTime > theEndTime;
}

function update(seconds) {
  clock += seconds;
  if (cutsceneTime !== null) {
    cutsceneTime += seconds;
    return;
  }
  messageTimer -= seconds;
  player.hop = Math.max(0, player.hop - seconds * 2);

  // While knocked out you can't move. When the timer runs out, go to the next level.
  if (asleep > 0) {
    asleep -= seconds;
    if (asleep <= 0) wakeUpInNextLevel();
    return;
  }

  rideMovingPlatform(seconds);
  movePlayer(seconds);
  updateJumping(seconds);
  checkTraps();
  checkPot();
  checkGoal();
}

// ===== DRAW 3D: show things =====
// Turn a flat map spot into a 3D spot. The middle of the room is 0, 0.
function to3D(thing) {
  return { x: (thing.x - 400) / pixelsPerStep, z: (thing.y - 250) / pixelsPerStep };
}

function drawRoom() {
  shape3D("box", 0, -0.5, 0, 22, 1, 14.5, levels[levelNumber].floor); // each level has its own floor color
  shape3D("box", 0, 0.5, -7.5, 22, 1, 0.5, wallColor); // back wall
  shape3D("box", -11, 0.5, 0, 0.5, 1, 15.5, wallColor); // left wall
  shape3D("box", 11, 0.5, 0, 0.5, 1, 15.5, wallColor); // right wall
  shape3D("box", 0, 0.5, 7.5, 22, 1, 0.5, wallColor); // front wall
  if (christmas) {
    drawWallLights();
    drawChristmasTree(-9.6, -6.1);
  }
}

// ===== CHRISTMAS =====
const lightColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];

// A string of lights along the top of the back wall. They blink one after another.
function drawWallLights() {
  for (let i = 0; i < 22; i++) {
    const blink = Math.sin(clock * 4 - i) > 0 ? 1 : 0.3;
    shape3D("ball", -10.5 + i, 1.08, -7.5, 0.14, 0.14, 0.14, lightColors[i % 5], blink);
  }
}

// A Christmas tree in the back corner with presents under it. It's just for looks.
function drawChristmasTree(x, z) {
  shape3D("box", x, 0.3, z, 0.3, 0.6, 0.3, "#6b4226");
  shape3D("cone", x, 0.5, z, 1, 2, 1, "#2f6b3a");
  shape3D("cone", x, 1.6, z, 0.7, 1.5, 0.7, "#3c8248");
  for (let i = 0; i < 6; i++) {
    const up = 0.8 + (i % 3) * 0.55;
    const out = 0.85 - (i % 3) * 0.25;
    const twinkle = 0.6 + Math.sin(clock * 3 + i) * 0.4;
    shape3D("ball", x + Math.sin(i * 2.4) * out, up, z + Math.cos(i * 2.4) * out, 0.11, 0.11, 0.11, lightColors[i % 5], twinkle);
  }
  shape3D("ball", x, 3.15, z, 0.2, 0.2, 0.2, "#ffe066", 1); // the star
  const presents = [["#e02b2b", 1.1, 0.2], ["#4fb8ff", 0.4, 1.0], ["#2e9e4f", 1.2, 0.9]];
  for (const [color, dx, dz] of presents) {
    shape3D("box", x + dx, 0.2, z + dz, 0.4, 0.4, 0.4, color);
    shape3D("box", x + dx, 0.2, z + dz, 0.1, 0.42, 0.42, "#ffd23f");
    shape3D("box", x + dx, 0.2, z + dz, 0.42, 0.42, 0.1, "#ffd23f");
  }
}

// Snowflakes fall on the flat word layer, in front of everything.
const flakes = Array.from({ length: 60 }, () => ({
  across: Math.random(), start: Math.random(), speed: 0.05 + Math.random() * 0.07, size: 1.5 + Math.random() * 2.5,
}));
function drawSnowfall() {
  pen.fillStyle = "rgba(255, 255, 255, 0.8)";
  for (const flake of flakes) {
    // % (remainder) wraps a flake back to the top after it falls off the bottom.
    const y = ((flake.start + clock * flake.speed) % 1) * (canvas.height + 20) - 10;
    const x = flake.across * canvas.width + Math.sin(clock + flake.start * 10) * 15;
    pen.beginPath();
    pen.arc(x, y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

// The creature. Its body is drawn in creature3d.js.
function drawPlayer() {
  const spot = to3D(player);
  const size = playerSize / 50; // 50 is normal size
  // A hop goes up and back down, like half a circle.
  const lift = Math.sin(player.hop * Math.PI) * bounceHeight + player.up;
  // sin goes smoothly from -1 to 1 and back, like legs stepping.
  const stepping = player.walking && player.onGround && asleep <= 0;
  const swing = stepping ? Math.sin(player.walkTime * stepsPerSecond * Math.PI * 2) : 0;
  const pose = asleep > 0 ? "sleep" : "stand";
  drawCreature(spot.x, spot.z, lift, size, player.facing, swing, pose, 0, 0, hasGround());
  if (asleep <= 0) drawCarried(spot.x, lift + 1.4 * size, spot.z, size);
}

// The traps you carry float in a circle around you, like little moons.
function drawCarried(x, y, z, size) {
  carrying.forEach((kind, i) => {
    const trap = currentTraps().find((t) => t.kind === kind);
    const angle = clock * 2 + (i * Math.PI * 2) / carrying.length;
    const cx = x + Math.cos(angle) * 1.1 * size;
    const cz = z + Math.sin(angle) * 1.1 * size;
    shape3D("ball", cx, y, cz, 0.22, 0.22, 0.22, trap.color, kind === "bomb" ? 0 : 1);
  });
}

// The mixing pot: a fat black pot with bubbling green goo on top.
function drawPot() {
  const spot = to3D(currentPot());
  shape3D("ball", spot.x, 0.6, spot.z, 0.95, 0.7, 0.95, "#333333");
  shape3D("disc", spot.x, 1.15, spot.z, 0.75, 1, 0.75, "#44ff66", 1);
  const bubble = (clock * 1.2) % 1;
  shape3D("ball", spot.x + 0.2, 1.2 + bubble * 0.8, spot.z, 0.12, 0.12, 0.12, "#88ff99", 1, 1 - bubble);
}

function draw3D() {
  if (cutsceneTime !== null) {
    drawCutscene(cutsceneTime); // the ending movie is in cutscene3d.js
    return;
  }
  const spot = to3D(player);
  // The camera floats behind and above the creature and follows it a little.
  startFrame([spot.x * 0.6, 10, spot.z * 0.5 + 13], [spot.x * 0.7, 0, spot.z * 0.6 - 1], skyColor);
  const level = currentLevel();
  if (level.obby) drawLavaAndPlatforms(level);
  else drawRoom();
  drawTraps(currentTraps());
  if (level.recipe) drawPot();
  if (level.goal) drawGoal(level.goal);
  drawPlayer();
  finishFrame();
}

// ===== DRAW WORDS: on the see-through layer on top =====
// The tip at the bottom of the screen, different for each kind of level.
function levelHint() {
  const level = currentLevel();
  if (level.obby && level.goal) return "OBBY! Jump with Space. Get to the end. Lava can't hurt you, sadly.";
  if (level.obby) return "OBBY! Jump with Space. Grab traps and find the mix that knocks you out!";
  return "Grab traps, then walk into the pot. Find the mix that knocks you out!";
}

function drawJumpButton() {
  pen.fillStyle = "rgba(255, 255, 255, 0.25)";
  pen.beginPath();
  pen.arc(jumpButton.x, jumpButton.y, jumpButton.radius, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "white";
  pen.textAlign = "center";
  pen.font = "bold 22px system-ui, sans-serif";
  pen.fillText("JUMP", jumpButton.x, jumpButton.y);
  pen.textAlign = "left";
}

function drawWords() {
  if (cutsceneTime !== null) {
    drawCutsceneWords(cutsceneTime, tries);
    return;
  }
  pen.clearRect(0, 0, canvas.width, canvas.height); // see-through, so the 3D shows
  if (christmas) drawSnowfall();
  pen.fillStyle = "white";
  pen.font = "22px system-ui, sans-serif";
  pen.textAlign = "left";
  pen.textBaseline = "middle";
  pen.fillText("Level " + (levelNumber + 1) + " of " + levels.length + "   Mixes tried: " + tries, 15, 25);
  pen.font = "17px system-ui, sans-serif";
  pen.fillText(levelHint(), 15, 482);
  if (isTouchScreen) drawJumpButton();

  if (asleep > 0) {
    // Big Zzz letters that float up.
    pen.textAlign = "center";
    pen.font = "bold 60px system-ui, sans-serif";
    pen.fillStyle = "white";
    pen.fillText("Z z z", canvas.width / 2, 250 - (sleepTime - asleep) * 30);
  }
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
putPlayerAtStart(); // stand on the first level's start spot
requestAnimationFrame(gameLoop);
