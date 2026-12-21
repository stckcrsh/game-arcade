// ============================================================
//  CONTROLS, SCORE BARS AND SCREENS
// ============================================================

const keysDown = {};
const buttons = { breath: false };
const stick = { finger: null, startX: 0, startY: 0, x: 0, y: 0 };
let breathFinger = null;
const stickReach = 55; // how far you slide your thumb for full speed
const find = (id) => document.getElementById(id);

// Gives back x (left -1, right 1) and y (up -1, down 1).
function readMoveControls() {
  const key = (...names) => (names.some((name) => keysDown[name]) ? 1 : 0);
  let x = stick.x + key("ArrowRight", "KeyD") - key("ArrowLeft", "KeyA");
  let y = stick.y + key("ArrowDown", "KeyS") - key("ArrowUp", "KeyW");
  // Going diagonally should not be faster.
  const length = Math.hypot(x, y);
  if (length > 1) { x /= length; y /= length; }
  return { x, y };
}

function letGoOfEverything() {
  for (const key in keysDown) keysDown[key] = false;
  breathFinger = null;
  buttons.breath = false;
  dropStick();
}
function dropStick() {
  stick.finger = null;
  stick.x = 0;
  stick.y = 0;
  find("stick").hidden = true;
}
function updateBreathButton() {
  buttons.breath = breathFinger !== null || Boolean(keysDown.Space);
}

function setUpControls() {
  setUpKeyboard();
  setUpTouch();
  find("startButton").addEventListener("click", startGame);
  find("againButton").addEventListener("click", startGame);
  find("titleShopButton").addEventListener("click", openShop);
  find("overShopButton").addEventListener("click", openShop);
  find("backButton").addEventListener("click", closeShop);
  find("shopPlayButton").addEventListener("click", playFromShop);
  find("pauseButton").addEventListener("click", pauseGame);
  find("resumeButton").addEventListener("click", resumeGame);
  find("pauseShopButton").addEventListener("click", openShop);
  find("nameForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveScore(find("nameBox").value.trim() || "Dragon");
    openShop();
  });
}

function setUpKeyboard() {
  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape" && !event.repeat) escapeKey();
    if (mode !== "playing") return; // so you can type your dragon name
    if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();
    if (event.repeat) return;
    keysDown[event.code] = true;
    if (event.code === "KeyE") tailWhip();
    if (event.code === "KeyQ") flyOrLand();
    if (event.code === "KeyR") swapBreath();
    updateBreathButton();
  });
  window.addEventListener("keyup", (event) => {
    keysDown[event.code] = false;
    updateBreathButton();
  });
  window.addEventListener("blur", letGoOfEverything);
}

function setUpTouch() {
  // The stick appears wherever your thumb lands.
  view3D.addEventListener("pointerdown", (event) => {
    if (mode !== "playing" || stick.finger !== null) return;
    stick.finger = event.pointerId;
    stick.startX = event.clientX;
    stick.startY = event.clientY;
    find("stick").hidden = false;
    find("stick").style.left = event.clientX + "px";
    find("stick").style.top = event.clientY + "px";
    find("knob").style.transform = "";
  });
  window.addEventListener("pointermove", (event) => {
    if (event.pointerId !== stick.finger) return;
    const x = (event.clientX - stick.startX) / stickReach;
    const y = (event.clientY - stick.startY) / stickReach;
    const length = Math.max(1, Math.hypot(x, y));
    stick.x = x / length;
    stick.y = y / length;
    find("knob").style.transform = `translate(${stick.x * stickReach}px, ${stick.y * stickReach}px)`;
  });
  const fingerUp = (event) => {
    if (event.pointerId === stick.finger) dropStick();
    if (event.pointerId === breathFinger) breathFinger = null;
    updateBreathButton();
  };
  window.addEventListener("pointerup", fingerUp);
  window.addEventListener("pointercancel", fingerUp);

  find("breathButton").addEventListener("pointerdown", (event) => {
    breathFinger = event.pointerId;
    updateBreathButton();
  });
  find("tailButton").addEventListener("pointerdown", tailWhip);
  find("landButton").addEventListener("pointerdown", flyOrLand);
  find("swapButton").addEventListener("pointerdown", swapBreath);
  // Holding a finger down should not open a menu.
  window.addEventListener("contextmenu", (event) => event.preventDefault());
}

// ===== PAUSING =====
function pauseGame() {
  if (mode !== "playing") return;
  mode = "paused";
  dragon.breathing = false;
  showScreen("paused");
}
function resumeGame() {
  mode = "playing";
  showScreen(null);
}
// Esc opens the menu, and pressing it again goes back.
function escapeKey() {
  if (!find("shop").hidden) closeShop();
  else if (mode === "paused") resumeGame();
  else pauseGame();
}

// ===== BARS AND MESSAGES =====
function updateHud() {
  find("healthFill").style.width = dragon.health / maxHealth() * 100 + "%";
  const breath = currentBreath();
  find("breathFill").style.width = dragon.breath * 100 + "%";
  find("breathFill").style.background = dragon.tired ? "#888888" : breath.colors[1];
  find("breathText").textContent = breath.name.toUpperCase();
  find("breathButton").textContent = breath.emoji + " " + breath.name.toUpperCase();
  find("swapButton").hidden = ownedBreaths().length < 2;
  find("coinText").textContent = "🪙 " + treasure.coins;
  find("scoreText").textContent = score;
  find("waveText").textContent = "Wave " + wave + " - " + (enemies.length + waitingEnemies.length) + " left";
  find("landButton").textContent = dragon.flying ? "⬇️ LAND" : "⬆️ FLY";
  find("hurtGlow").style.opacity = dragon.hurtFlash > 0 ? 1 : 0;
}

function showBanner(words) {
  const banner = find("banner");
  banner.textContent = words;
  banner.classList.remove("pop");
  void banner.offsetWidth; // this makes the animation start over
  banner.classList.add("pop");
}

// Show "title", "shop", "paused", "over", or null for no screen (while playing).
function showScreen(name) {
  letGoOfEverything();
  find("shop").hidden = name !== "shop";
  find("paused").hidden = name !== "paused";
  find("title").hidden = name !== "title";
  find("over").hidden = name !== "over";
  find("playing").hidden = name !== null;
  if (document.activeElement) document.activeElement.blur();
}
function showProblem(words) {
  find("problem").textContent = words;
  find("problem").hidden = false;
  find("title").hidden = true;
}

// ===== HIGH SCORES: saved only in this browser =====
const scoreSpot = "dragon-simulator-ex-scores";
const scoresToKeep = 5;

function readScores() {
  try {
    const saved = JSON.parse(localStorage.getItem(scoreSpot));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveScore(name) {
  const mine = { name, score, wave };
  const scores = [...readScores(), mine].sort((a, b) => b.score - a.score).slice(0, scoresToKeep);
  try {
    localStorage.setItem(scoreSpot, JSON.stringify(scores));
  } catch {
    // Some browsers block saving. The game still works.
  }
  find("nameForm").hidden = true;
  showScores(scores, mine);
}
function showScores(scores, mine) {
  const list = find("scoreList");
  list.textContent = "";
  for (const entry of scores) {
    const row = document.createElement("li");
    row.textContent = `${entry.name}: ${entry.score} (wave ${entry.wave})`;
    if (entry === mine) row.className = "mine";
    list.append(row);
  }
}
function gameOver() {
  mode = "over";
  collectAllCoins();
  const scores = readScores();
  const madeTheList = score > 0 && (scores.length < scoresToKeep || score > scores[scoresToKeep - 1].score);
  const stars = earnStars();
  find("finalScore").textContent = `You got ${score} points and reached wave ${wave}! You earned ⭐ ${stars} for upgrades.`;
  find("nameForm").hidden = !madeTheList;
  showScores(scores, null);
  // Type your name first if you made the list. Then the shop opens.
  if (madeTheList) showScreen("over");
  else openShop();
}
