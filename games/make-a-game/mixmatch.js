// ===== MIX AND MATCH: pick the pieces, and the game builds itself =====

// ===== MIX SETTINGS: change these numbers and see what happens! =====
const heroSpeed = 260;      // how fast you move
const enemySpeed = 120;     // how fast enemies move
const enemyCount = 4;       // how many enemies of each kind there are
const starsToWin = 10;      // catch this many stars to win
const surviveSeconds = 30;  // survive this long to win
const startHearts = 3;      // how many hits you can take
const hitSize = 32;         // how close two things must be to touch
const wallPieces = 10;      // how many wall pieces get built
const heroHalf = 14;        // half the hero's width, for bumping into walls

// The five choices, and what you picked. These names match the buttons in index.html.
let mix = loadMix() || {};
mix = Object.assign({ hero: "🐱", goal: "catch", enemy: "ghost", world: "space", walls: "none" }, mix);

const enemyPictures = { ghost: "👻", bee: "🐝", meteor: "☄️" };
const worlds = {
  space: { color: "#0b0b2e", stuff: "✨" },
  forest: { color: "#2e7d32", stuff: "🌲" },
  lava: { color: "#5a1a0a", stuff: "🔥" },
  beach: { color: "#f2d27a", stuff: "🐚" },
  northpole: { color: "#e8f0fa", stuff: "❄️" },
};

// Little decorations scattered around the world. Picked once so they don't jump around.
const decorations = [];
for (let i = 0; i < 18; i++) {
  decorations.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height });
}

let hero = {};
let enemies = [];
let stars = [];
let keys = [];        // keys lying on the ground
let keysHeld = 0;     // keys in your pocket
let bonusHeart = null;
let mixWalls = [];    // a grid like the other games: "", "wall" or "lock"
let hearts = 0;
let starsCaught = 0;
let timeLeft = 0;
let hurtTime = 0; // after a hit you blink and can't be hit again for a moment

// The locked room is on the right side. The flag (or a bonus heart) sits inside it.
const room = { left: 15, top: 3, bottom: 9 };       // grid squares
const doorSpot = { col: 15, row: 6 };
const flagSpot = { x: canvas.width - 50, y: canvas.height / 2 };

// Your picks are saved in this browser with localStorage.
function saveMix() {
  localStorage.setItem("make-a-game-mix", JSON.stringify(mix));
}

function loadMix() {
  try { return JSON.parse(localStorage.getItem("make-a-game-mix")); } catch (problem) { return null; }
}

// ===== THE PICKER SCREEN =====
const mixPicker = document.getElementById("mix-picker");

// Every row of choice buttons: clicking one remembers it and lights it up.
mixPicker.querySelectorAll("[data-pick]").forEach((row) => {
  const choice = row.dataset.pick; // "hero", "goal", "enemy", "walls" or "world"
  row.querySelectorAll("button").forEach((button) => {
    if (button.dataset.value === mix[choice]) button.classList.add("picked");
    button.addEventListener("click", () => {
      mix[choice] = button.dataset.value;
      row.querySelectorAll("button").forEach((b) => b.classList.remove("picked"));
      button.classList.add("picked");
      saveMix();
    });
  });
});

function startMixPicking() {
  mode = "edit";
  menu.hidden = true;
  maker.hidden = false;
  tools.hidden = true;
  mixPicker.hidden = false;
  touchButtons.hidden = true;
  playButton.textContent = "▶️ Play";
  help.textContent = "Pick one thing from each row, then press ▶️ Play.";
}

// ===== STARTING A GAME =====
function startMix() {
  mode = "play";
  mixPicker.hidden = true;
  touchButtons.hidden = false;
  playButton.textContent = "✏️ Edit";
  hearts = startHearts;
  starsCaught = 0;
  timeLeft = surviveSeconds;
  hurtTime = 0;
  keysHeld = 0;

  // For the flag goal, start on the left so the flag is far away.
  if (mix.goal === "flag") hero = { x: 50, y: canvas.height / 2 };
  else hero = { x: canvas.width / 2, y: canvas.height / 2 };

  buildWalls();

  // "All" means every kind of enemy attacks at once!
  enemies = [];
  const kinds = mix.enemy === "all" ? ["ghost", "bee", "meteor"] : [mix.enemy];
  for (const kind of kinds) {
    if (!enemyPictures[kind]) continue; // "none" has no enemies
    for (let i = 0; i < enemyCount; i++) enemies.push(makeEnemy(kind));
  }

  stars = [];
  if (mix.goal === "catch") {
    for (let i = 0; i < 3; i++) stars.push(randomOpenSpot());
  }

  const goalWords = {
    catch: "Catch " + starsToWin + " stars!",
    dodge: "Survive for " + surviveSeconds + " seconds!",
    flag: "Get to the flag!",
  };
  let words = "Arrow keys or WASD to move. " + goalWords[mix.goal];
  if (mix.walls === "locks") words += " Grab the 🔑 to open the 🔒.";
  help.textContent = words;
}

// ===== WALLS, LOCKS AND KEYS =====
function buildWalls() {
  mixWalls = makeEmptyGrid();
  keys = [];
  bonusHeart = null;
  if (mix.walls === "none") return;

  // With locks: build a room around the flag, with a locked door.
  if (mix.walls === "locks") {
    for (let col = room.left; col < columns; col++) {
      mixWalls[room.top][col] = "wall";
      mixWalls[room.bottom][col] = "wall";
    }
    for (let row = room.top; row <= room.bottom; row++) mixWalls[row][room.left] = "wall";
    mixWalls[doorSpot.row][doorSpot.col] = "lock";
    // No flag to find? Then the room hides an extra heart.
    if (mix.goal !== "flag") bonusHeart = { x: flagSpot.x, y: flagSpot.y };
  }

  // Wall pieces in random places: some go sideways, some go up and down.
  for (let i = 0; i < wallPieces; i++) {
    const across = Math.random() < 0.5;
    const length = 2 + Math.floor(Math.random() * 4);
    let col = Math.floor(Math.random() * columns);
    let row = Math.floor(Math.random() * rows);
    for (let step = 0; step < length; step++) {
      if (okForWall(col, row)) mixWalls[row][col] = "wall";
      if (across) col++;
      else row++;
    }
  }

  // The key goes somewhere on the left side, so you have to go get it.
  if (mix.walls === "locks") {
    for (let tries = 0; tries < 200; tries++) {
      const spot = randomOpenSpot();
      if (spot.x < canvas.width / 2) { keys.push(spot); break; }
    }
  }
}

// Keep walls away from where you start and away from the locked room.
function okForWall(col, row) {
  if (col < 0 || col >= columns || row < 0 || row >= rows) return false;
  const nearHero = Math.abs(col * tileSize + tileSize / 2 - hero.x) < tileSize * 2.5 &&
                   Math.abs(row * tileSize + tileSize / 2 - hero.y) < tileSize * 2.5;
  const nearRoom = mix.walls === "locks" && col >= room.left - 2 && row >= room.top - 1 && row <= room.bottom + 1;
  const nearFlag = mix.goal === "flag" && col >= columns - 3 && Math.abs(row - doorSpot.row) <= 1;
  return !nearHero && !nearRoom && !nearFlag;
}

function wallAt(x, y) {
  const col = Math.floor(x / tileSize);
  const row = Math.floor(y / tileSize);
  if (col < 0 || col >= columns || row < 0 || row >= rows) return "";
  return mixWalls[row][col];
}

// Does the hero's box bump a wall? Touching a lock with a key opens it.
function heroHitsWall() {
  const corners = [
    [hero.x - heroHalf, hero.y - heroHalf], [hero.x + heroHalf, hero.y - heroHalf],
    [hero.x - heroHalf, hero.y + heroHalf], [hero.x + heroHalf, hero.y + heroHalf],
  ];
  let bumped = false;
  for (const [x, y] of corners) {
    const thing = wallAt(x, y);
    if (thing === "lock" && keysHeld > 0) {
      keysHeld--;
      mixWalls[Math.floor(y / tileSize)][Math.floor(x / tileSize)] = ""; // the door opens!
      help.textContent = "🔓 Unlocked!";
    } else if (thing === "wall" || thing === "lock") {
      bumped = true;
    }
  }
  return bumped;
}

// A random spot that isn't in a wall, inside the locked room, or right on top of you.
function randomOpenSpot() {
  for (let tries = 0; tries < 300; tries++) {
    const spot = { x: 30 + Math.random() * (canvas.width - 60), y: 30 + Math.random() * (canvas.height - 60) };
    const inRoom = mix.walls === "locks" && spot.x > room.left * tileSize - 20;
    if (wallAt(spot.x, spot.y) || inRoom) continue;
    if (Math.hypot(spot.x - hero.x, spot.y - hero.y) > 200) return spot;
  }
  return { x: 30, y: 30 };
}

function makeEnemy(kind) {
  const enemy = randomOpenSpot();
  enemy.kind = kind;
  if (kind === "bee") {
    // Bees fly in a random direction and bounce off edges and walls.
    const direction = Math.random() * Math.PI * 2;
    enemy.speedX = Math.cos(direction) * enemySpeed * 1.4;
    enemy.speedY = Math.sin(direction) * enemySpeed * 1.4;
  } else if (kind === "meteor") {
    // Meteors start above the screen and fall down.
    enemy.y = -Math.random() * canvas.height;
    enemy.speedY = enemySpeed * (1.5 + Math.random());
  }
  return enemy;
}

// ===== UPDATE: move everything =====
function updateMix(seconds) {
  moveHero(seconds);
  hurtTime = Math.max(0, hurtTime - seconds);

  for (const enemy of enemies) {
    moveEnemy(enemy, seconds);
    if (touching(enemy, hero) && hurtTime === 0) getHurt();
  }

  // Pick up keys and the bonus heart.
  keys = keys.filter((key) => {
    if (!touching(key, hero)) return true;
    keysHeld++;
    help.textContent = "🔑 Got a key! Now find the 🔒.";
    return false; // picked up, so take it off the ground
  });
  if (bonusHeart && touching(bonusHeart, hero)) {
    hearts++;
    bonusHeart = null;
    help.textContent = "💖 Extra heart!";
  }

  // Check the goal you picked.
  if (mix.goal === "catch") {
    stars.forEach((star, i) => {
      if (!touching(star, hero)) return;
      starsCaught++;
      stars[i] = randomOpenSpot(); // a new star pops up somewhere else
    });
    if (starsCaught >= starsToWin) winLevel();
  } else if (mix.goal === "dodge") {
    timeLeft -= seconds;
    if (timeLeft <= 0) winLevel();
  } else if (mix.goal === "flag") {
    if (touching(flagSpot, hero)) winLevel();
  }
}

function moveHero(seconds) {
  const step = heroSpeed * seconds;
  let moveX = 0;
  let moveY = 0;
  if (keysDown.arrowleft || keysDown.a || touchDown.left) moveX -= step;
  if (keysDown.arrowright || keysDown.d || touchDown.right) moveX += step;
  if (keysDown.arrowup || keysDown.w || touchDown.up) moveY -= step;
  if (keysDown.arrowdown || keysDown.s || touchDown.down) moveY += step;

  // Move one way at a time, and step back if we bumped a wall.
  hero.x += moveX;
  if (heroHitsWall()) hero.x -= moveX;
  hero.y += moveY;
  if (heroHitsWall()) hero.y -= moveY;

  // Stay on the screen.
  hero.x = Math.max(20, Math.min(canvas.width - 20, hero.x));
  hero.y = Math.max(20, Math.min(canvas.height - 20, hero.y));
}

function moveEnemy(enemy, seconds) {
  if (enemy.kind === "ghost") {
    // Ghosts float slowly straight toward you, right through walls!
    const dx = hero.x - enemy.x;
    const dy = hero.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.x += (dx / distance) * enemySpeed * 0.8 * seconds;
    enemy.y += (dy / distance) * enemySpeed * 0.8 * seconds;
  } else if (enemy.kind === "bee") {
    // Bounce: hitting an edge or a wall flips the direction.
    enemy.x += enemy.speedX * seconds;
    if (enemy.x < 20 || enemy.x > canvas.width - 20 || wallAt(enemy.x, enemy.y)) {
      enemy.x -= enemy.speedX * seconds;
      enemy.speedX = -enemy.speedX;
    }
    enemy.y += enemy.speedY * seconds;
    if (enemy.y < 20 || enemy.y > canvas.height - 20 || wallAt(enemy.x, enemy.y)) {
      enemy.y -= enemy.speedY * seconds;
      enemy.speedY = -enemy.speedY;
    }
  } else if (enemy.kind === "meteor") {
    // Meteors fly high over the walls.
    enemy.y += enemy.speedY * seconds;
    // Fell off the bottom? Start again at the top somewhere new.
    if (enemy.y > canvas.height + 40) {
      enemy.y = -40;
      enemy.x = Math.random() * canvas.width;
    }
  }
}

function touching(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y) < hitSize;
}

function getHurt() {
  hearts--;
  hurtTime = 1.5;
  if (hearts <= 0) {
    mode = "lose";
    help.textContent = "Game over! Press ✏️ Edit to mix a new game, then ▶️ Play.";
  }
}

// ===== DRAW: show everything =====
function drawEmoji(picture, x, y, size) {
  pen.font = size + "px system-ui";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(picture, x, y);
  pen.textBaseline = "alphabetic";
}

function drawMixWorld() {
  const world = worlds[mix.world];
  pen.fillStyle = world.color;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.globalAlpha = 0.35; // faint, so they don't look like enemies
  for (const spot of decorations) drawEmoji(world.stuff, spot.x, spot.y, 26);
  pen.globalAlpha = 1;
}

function drawMixWalls() {
  mixWalls.forEach((line, row) => line.forEach((thing, col) => {
    const x = col * tileSize;
    const y = row * tileSize;
    if (thing === "wall") {
      pen.fillStyle = "#8a8a99";
      pen.fillRect(x, y, tileSize, tileSize);
      pen.strokeStyle = "rgba(0,0,0,0.35)";
      pen.strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
    } else if (thing === "lock") {
      pen.fillStyle = "#b07a2a";
      pen.fillRect(x, y, tileSize, tileSize);
      drawEmoji("🔒", x + tileSize / 2, y + tileSize / 2, 28);
    }
  }));
}

function drawMix() {
  drawMixWorld();

  // On the picker screen, show a preview of the game you're mixing.
  if (mode === "edit") {
    drawEmoji(mix.hero, canvas.width / 2, canvas.height / 2, 80);
    const kinds = mix.enemy === "all" ? ["ghost", "bee", "meteor"] : [mix.enemy];
    kinds.forEach((kind, i) => {
      if (!enemyPictures[kind]) return;
      drawEmoji(enemyPictures[kind], 150 + i * 70, 120, 50);
      drawEmoji(enemyPictures[kind], 650 - i * 70, 360, 50);
    });
    const goalPicture = { catch: "⭐", dodge: "⏱️", flag: "🚩" }[mix.goal];
    drawEmoji(goalPicture, 650, 120, 50);
    if (mix.walls === "walls") drawEmoji("🧱", 150, 360, 50);
    if (mix.walls === "locks") drawEmoji("🔒🔑", 150, 360, 50);
    return;
  }

  drawMixWalls();
  if (mix.goal === "flag") drawEmoji("🚩", flagSpot.x, flagSpot.y, 44);
  if (bonusHeart) drawEmoji("💖", bonusHeart.x, bonusHeart.y, 34);
  for (const key of keys) drawEmoji("🔑", key.x, key.y, 32);
  for (const star of stars) drawEmoji("⭐", star.x, star.y, 32);
  for (const enemy of enemies) drawEmoji(enemyPictures[enemy.kind], enemy.x, enemy.y, 36);

  // Blink after getting hit: skip drawing the hero every other little moment.
  const blinkOff = hurtTime > 0 && Math.floor(hurtTime * 10) % 2 === 0;
  if (!blinkOff) drawEmoji(mix.hero, hero.x, hero.y, 40);

  // Hearts, keys and goal on the top.
  pen.font = "24px system-ui";
  pen.textAlign = "left";
  // Light worlds need dark words, or you can't read them.
  pen.fillStyle = mix.world === "northpole" || mix.world === "beach" ? "#1b1035" : "white";
  pen.fillText("❤️".repeat(Math.max(0, hearts)) + "  " + "🔑".repeat(keysHeld), 12, 32);
  pen.textAlign = "right";
  if (mix.goal === "catch") pen.fillText("⭐ " + starsCaught + " / " + starsToWin, canvas.width - 12, 32);
  if (mix.goal === "dodge") pen.fillText("⏱️ " + Math.ceil(Math.max(0, timeLeft)), canvas.width - 12, 32);

  if (mode === "lose") {
    pen.fillStyle = "rgba(0,0,0,0.6)";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = "white";
    pen.textAlign = "center";
    pen.font = "bold 60px system-ui";
    pen.fillText("💀 Game over", canvas.width / 2, canvas.height / 2);
  }
}
