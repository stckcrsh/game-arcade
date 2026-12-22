// ===== MIX AND MATCH: pick the pieces, and the game builds itself =====

// ===== MIX SETTINGS: change these numbers and see what happens! =====
const heroSpeed = 260;      // how fast you move
const enemySpeed = 120;     // how fast enemies move
const enemyCount = 4;       // how many enemies there are
const starsToWin = 10;      // catch this many stars to win
const surviveSeconds = 30;  // survive this long to win
const startHearts = 3;      // how many hits you can take
const hitSize = 32;         // how close two things must be to touch

// The four choices, and what you picked. These names match the buttons in index.html.
let mix = loadMix() || { hero: "🐱", goal: "catch", enemy: "ghost", world: "space" };

const enemyPictures = { ghost: "👻", bee: "🐝", meteor: "☄️", none: "" };
const worlds = {
  space: { color: "#0b0b2e", stuff: "✨" },
  forest: { color: "#2e7d32", stuff: "🌲" },
  lava: { color: "#5a1a0a", stuff: "🔥" },
  beach: { color: "#f2d27a", stuff: "🐚" },
};

// Little decorations scattered around the world. Picked once so they don't jump around.
const decorations = [];
for (let i = 0; i < 18; i++) {
  decorations.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height });
}

let hero = {};
let enemies = [];
let stars = [];
let hearts = 0;
let starsCaught = 0;
let timeLeft = 0;
let hurtTime = 0; // after a hit you blink and can't be hit again for a moment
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
  const choice = row.dataset.pick; // "hero", "goal", "enemy" or "world"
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

  // For the flag goal, start on the left so the flag is far away.
  if (mix.goal === "flag") hero = { x: 50, y: canvas.height / 2 };
  else hero = { x: canvas.width / 2, y: canvas.height / 2 };

  enemies = [];
  if (mix.enemy !== "none") {
    for (let i = 0; i < enemyCount; i++) enemies.push(makeEnemy());
  }

  stars = [];
  if (mix.goal === "catch") {
    for (let i = 0; i < 3; i++) stars.push(randomSpotAwayFromHero());
  }

  const goalWords = {
    catch: "Catch " + starsToWin + " stars!",
    dodge: "Survive for " + surviveSeconds + " seconds!",
    flag: "Get to the flag!",
  };
  help.textContent = "Arrow keys or WASD to move. " + goalWords[mix.goal];
}

// A random spot that isn't right on top of you, so nothing starts touching you.
function randomSpotAwayFromHero() {
  for (let tries = 0; tries < 100; tries++) {
    const spot = { x: 30 + Math.random() * (canvas.width - 60), y: 30 + Math.random() * (canvas.height - 60) };
    if (Math.hypot(spot.x - hero.x, spot.y - hero.y) > 200) return spot;
  }
  return { x: canvas.width - 30, y: 30 };
}

function makeEnemy() {
  const enemy = randomSpotAwayFromHero();
  if (mix.enemy === "bee") {
    // Bees fly in a random direction and bounce off the edges.
    const direction = Math.random() * Math.PI * 2;
    enemy.speedX = Math.cos(direction) * enemySpeed * 1.4;
    enemy.speedY = Math.sin(direction) * enemySpeed * 1.4;
  } else if (mix.enemy === "meteor") {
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

  // Check the goal you picked.
  if (mix.goal === "catch") {
    stars.forEach((star, i) => {
      if (!touching(star, hero)) return;
      starsCaught++;
      stars[i] = randomSpotAwayFromHero(); // a new star pops up somewhere else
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
  if (keysDown.arrowleft || keysDown.a || touchDown.left) hero.x -= step;
  if (keysDown.arrowright || keysDown.d || touchDown.right) hero.x += step;
  if (keysDown.arrowup || keysDown.w || touchDown.up) hero.y -= step;
  if (keysDown.arrowdown || keysDown.s || touchDown.down) hero.y += step;
  // Stay on the screen.
  hero.x = Math.max(20, Math.min(canvas.width - 20, hero.x));
  hero.y = Math.max(20, Math.min(canvas.height - 20, hero.y));
}

function moveEnemy(enemy, seconds) {
  if (mix.enemy === "ghost") {
    // Ghosts float slowly straight toward you.
    const dx = hero.x - enemy.x;
    const dy = hero.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.x += (dx / distance) * enemySpeed * 0.8 * seconds;
    enemy.y += (dy / distance) * enemySpeed * 0.8 * seconds;
  } else if (mix.enemy === "bee") {
    enemy.x += enemy.speedX * seconds;
    enemy.y += enemy.speedY * seconds;
    // Bounce: hitting an edge flips the direction.
    if (enemy.x < 20 || enemy.x > canvas.width - 20) enemy.speedX = -enemy.speedX;
    if (enemy.y < 20 || enemy.y > canvas.height - 20) enemy.speedY = -enemy.speedY;
  } else if (mix.enemy === "meteor") {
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

function drawMix() {
  drawMixWorld();

  // On the picker screen, show a preview of the game you're mixing.
  if (mode === "edit") {
    drawEmoji(mix.hero, canvas.width / 2, canvas.height / 2, 80);
    const enemy = enemyPictures[mix.enemy];
    if (enemy) {
      drawEmoji(enemy, 150, 120, 50);
      drawEmoji(enemy, 650, 360, 50);
    }
    const goalPicture = { catch: "⭐", dodge: "⏱️", flag: "🚩" }[mix.goal];
    drawEmoji(goalPicture, 650, 120, 50);
    return;
  }

  if (mix.goal === "flag") drawEmoji("🚩", flagSpot.x, flagSpot.y, 44);
  for (const star of stars) drawEmoji("⭐", star.x, star.y, 32);
  for (const enemy of enemies) drawEmoji(enemyPictures[mix.enemy], enemy.x, enemy.y, 36);

  // Blink after getting hit: skip drawing the hero every other little moment.
  const blinkOff = hurtTime > 0 && Math.floor(hurtTime * 10) % 2 === 0;
  if (!blinkOff) drawEmoji(mix.hero, hero.x, hero.y, 40);

  // Hearts and goal on the top.
  pen.font = "24px system-ui";
  pen.textAlign = "left";
  pen.fillStyle = "white";
  pen.fillText("❤️".repeat(Math.max(0, hearts)), 12, 32);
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
