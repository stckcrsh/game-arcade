// ===== SETTINGS: change these numbers and see what happens! =====
const heroHearts = 5;     // how many hits you can take
const heroSteps = 2;      // how many squares you can go before buying longer jumps
const starPower = 2;      // extra power for your next hit after you grab a star
const prizeEvery = 4;     // a heart or star shows up after this many rounds
const wallCount = 5;      // how many rocks are on the board
const heroColor = "#3fa9f5";

// The enemies, in order. Attacks can be "slam", "beam", "bomb" or "stripes".
const enemies = [
  { name: "Gloop",      color: "#6fd15a", hearts: 4, steps: 1, attacks: ["slam", "bomb"] },
  { name: "Boltbot",    color: "#f2a33a", hearts: 5, steps: 1, attacks: ["beam", "bomb"] },
  { name: "Spookums",   color: "#b58cf0", hearts: 6, steps: 2, attacks: ["stripes", "slam", "beam"] },
  { name: "King Grump", color: "#ef5b6e", hearts: 8, steps: 2, attacks: ["stripes", "beam", "bomb", "slam"] },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const columns = 8;
const rows = 6;
const size = 80;      // how wide one square is
const boardTop = 100; // the space above the board is for hearts

const hero = { x: 0, y: 0, hearts: 0, star: false };
const enemy = { x: 0, y: 0, hearts: 1, star: false };
let level = 0;
let round = 1;
let walls = [];
let danger = [];      // the red squares that are about to get hit
let prize = null;
let cursor = { x: 0, y: 0 };
let message = "";
let phase = "title";  // title, choose, busy, won, lost or champion
let boomTime = 0;     // when the last attack landed, for the flash
let sparkles = [];
let winCoins = 0;     // what the last win paid
let shotStart = 0;    // when an arrow or zap started flying (0 means none)
const shotTime = 200; // how long it flies, in milliseconds

// ===== SQUARES: helpers for the board =====
function same(a, b) { return a.x === b.x && a.y === b.y; }
function isIn(list, spot) { return list.some((other) => same(other, spot)); }
function distance(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
// Touching counts corners too, like a king in chess.
function isTouching(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1; }
function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

function allSquares() {
  const list = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) list.push({ x, y });
  return list;
}

// Spread out one step at a time, so you can't walk through rocks or each other.
function squaresInReach(walker, other, steps) {
  const found = [{ x: walker.x, y: walker.y }];
  let edge = found.slice();
  for (let i = 0; i < steps; i++) {
    const nextEdge = [];
    for (const spot of edge) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = { x: spot.x + dx, y: spot.y + dy };
        const onBoard = next.x >= 0 && next.y >= 0 && next.x < columns && next.y < rows;
        if (!onBoard || isIn(walls, next) || same(next, other) || isIn(found, next)) continue;
        found.push(next);
        nextEdge.push(next);
      }
    }
    edge = nextEdge;
  }
  return found;
}
function heroChoices() { return squaresInReach(hero, enemy, jumpDistance()); }

// You can hit in a straight line or a diagonal line, as far as your weapon reaches. Rocks block it.
function canHitFrom(spot) {
  const weapon = myWeapon();
  const across = Math.abs(enemy.x - spot.x);
  const down = Math.abs(enemy.y - spot.y);
  // On a diagonal, you go across and down by the same amount.
  if (across !== 0 && down !== 0 && across !== down) return false;
  const far = Math.max(across, down);
  if (far > weapon.reach) return false;
  if (weapon.overRocks) return true;
  const dx = Math.sign(enemy.x - spot.x);
  const dy = Math.sign(enemy.y - spot.y);
  for (let i = 1; i < far; i++) {
    if (isIn(walls, { x: spot.x + dx * i, y: spot.y + dy * i })) return false;
  }
  return true;
}

// ===== STARTING A FIGHT =====
function startFight(newLevel) {
  level = newLevel;
  round = 1;
  prize = null;
  enemy.gone = false;
  enemy.frozen = false;
  sparkles = [];
  Object.assign(hero, { x: 0, y: 3, hearts: maxHearts(), star: false });
  Object.assign(enemy, { x: 7, y: 2, hearts: enemies[level].hearts });
  placeWalls();
  cursor = { x: hero.x, y: hero.y };
  planAttack();
  message = "Dodge the red squares. Stop on a 🎯 to hit " + enemies[level].name + "!";
  phase = "choose";
}

function placeWalls() {
  // Try again if the rocks shut somebody in: every open square must be reachable.
  do {
    walls = [];
    while (walls.length < wallCount) {
      const spot = pick(allSquares());
      if (distance(spot, hero) > 1 && distance(spot, enemy) > 1 && !isIn(walls, spot)) walls.push(spot);
    }
  } while (squaresInReach(hero, { x: -1, y: -1 }, 99).length < columns * rows - wallCount);
}

// ===== THE ENEMY'S BRAIN =====
function attackSquares(kind) {
  const target = { x: hero.x, y: hero.y };
  const side = pick([0, 1]);
  return allSquares().filter((spot) => {
    if (same(spot, enemy) || isIn(walls, spot)) return false;
    if (kind === "slam") return Math.abs(spot.x - enemy.x) <= 1 && Math.abs(spot.y - enemy.y) <= 1;
    // Beams shoot over the squares right next to the enemy, so close up is safe!
    if (kind === "beam") return (spot.x === enemy.x || spot.y === enemy.y) && distance(spot, enemy) > 1;
    if (kind === "bomb") return Math.abs(spot.x - target.x) <= 1 && Math.abs(spot.y - target.y) <= 1;
    return spot.x % 2 === side; // stripes
  });
}

// The enemy shows its attack BEFORE you move. Only allow attacks you can dodge.
function planAttack() {
  for (let i = 0; i < 20; i++) {
    danger = attackSquares(pick(enemies[level].attacks));
    if (heroChoices().some((spot) => !isIn(danger, spot))) return;
  }
  danger = [];
}

function enemyMoveSpot(wasBonked) {
  if (wasBonked) {
    // Bounce away, so you have to chase it again.
    const far = allSquares().filter((spot) =>
      distance(spot, hero) >= 2 && !isTouching(spot, hero) && distance(spot, hero) <= 4 && !isIn(walls, spot));
    if (far.length) return pick(far);
  }
  const choices = squaresInReach(enemy, hero, enemies[level].steps);
  if (Math.random() < 0.3) return pick(choices);
  return choices.sort((a, b) => distance(a, hero) - distance(b, hero))[0];
}

// ===== ONE ROUND: you move, bonk, the attack lands, the enemy moves =====
async function playRound(spot) {
  phase = "busy";
  message = "";
  enemy.frozen = false; // the ice melts after one round
  await hop(hero, spot);
  grabPrize();

  const bonked = canHitFrom(hero);
  if (bonked) {
    await bonk();
    if (enemy.hearts <= 0) return winFight();
  }

  await landAttack();
  if (hero.hearts <= 0) {
    phase = "lost";
    playSound(150, 0.5);
    return;
  }

  if (!enemy.frozen) await hop(enemy, enemyMoveSpot(bonked));
  if (prize && same(prize, enemy)) prize = null; // the enemy squashed it
  if (round % prizeEvery === 0 && !prize) addPrize();
  round++;
  planAttack();
  cursor = { x: hero.x, y: hero.y };
  phase = "choose";
}

async function bonk() {
  const weapon = myWeapon();
  if (!isTouching(hero, enemy)) {
    shotStart = performance.now();
    await wait(shotTime);
    shotStart = 0;
  }
  enemy.hearts = Math.max(0, enemy.hearts - weapon.power - (hero.star ? starPower : 0));
  const coins = earnCoins(coinsPerBonk * (weapon.coinTimes || 1));
  enemy.frozen = Boolean(weapon.freezes);
  message = (hero.star ? "⭐ SUPER " : "") + weapon.hit + " +" + coins + " coins";
  hero.star = false;
  addSparkles(enemy, "#ffe066", 14);
  playSound(520, 0.12);
  await shake(enemy);
}

async function landAttack() {
  boomTime = performance.now();
  playSound(110, 0.2);
  if (isIn(danger, hero)) {
    hero.hearts--;
    message = "Ouch! You lost a heart.";
    addSparkles(hero, "#ffffff", 10);
    await shake(hero);
  } else {
    if (!message) message = "Dodged!";
    await wait(300);
  }
  danger = [];
}

function winFight() {
  danger = [];
  enemy.gone = true;
  winCoins = earnCoins(coinsPerWin * (level + 1));
  addSparkles(enemy, enemies[level].color, 40);
  playSound(660, 0.15);
  setTimeout(() => playSound(880, 0.3), 150);
  phase = level === enemies.length - 1 ? "champion" : "won";
}

function addPrize() {
  const open = allSquares().filter((spot) =>
    !isIn(walls, spot) && !same(spot, enemy) && distance(spot, hero) >= 2);
  prize = { ...pick(open), kind: pick(["heart", "star"]) };
}

function grabPrize() {
  if (!prize || !same(prize, hero)) return;
  if (prize.kind === "star") hero.star = true;
  else hero.hearts = Math.min(maxHearts(), hero.hearts + 1);
  message = prize.kind === "star" ? "Your next bonk is super strong!" : "You got a heart back!";
  prize = null;
  playSound(780, 0.15);
}

// ===== MOVING PICTURES AND SOUND =====
function wait(milliseconds) { return new Promise((done) => setTimeout(done, milliseconds)); }

async function hop(who, spot) {
  if (same(who, spot)) return;
  who.from = { x: who.x, y: who.y };
  who.hopStart = performance.now();
  who.x = spot.x;
  who.y = spot.y;
  await wait(300);
  who.from = null;
}

async function shake(who) {
  who.shaking = true;
  await wait(400);
  who.shaking = false;
}

function addSparkles(spot, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 200;
    sparkles.push({
      x: (spot.x + 0.5) * size, y: boardTop + (spot.y + 0.5) * size,
      dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, life: 1, color,
    });
  }
}

let speaker = null;
function playSound(pitch, seconds) {
  try {
    speaker = speaker || new (window.AudioContext || window.webkitAudioContext)();
    const note = speaker.createOscillator();
    const volume = speaker.createGain();
    note.type = "triangle";
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(0.15, speaker.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, speaker.currentTime + seconds);
    note.connect(volume).connect(speaker.destination);
    note.start();
    note.stop(speaker.currentTime + seconds);
  } catch (error) { /* no sound is okay, the game still works */ }
}

// ===== CONTROLS =====
function choose(spot) {
  if (phase === "busy" || phase === "shop") return;
  if (phase === "choose") {
    if (isIn(heroChoices(), spot)) playRound(spot);
    else message = "Too far! Pick a glowing square.";
    return;
  }
  // A brand new player goes straight to the fight. Everyone else visits the shop.
  if (phase === "title" && saved.coins === 0 && saved.owned.length === 1 && saved.jumps === 0 && saved.income === 0 && saved.rebirths === 0) return startFight(0);
  const next = nextLevel();
  phase = "shop";
  shopLevel = next;
  openShop(() => startFight(shopLevel));
}

let shopLevel = 0; // who you fight when you leave the shop
function nextLevel() {
  if (phase === "shop") return shopLevel;
  if (phase === "won") return level + 1;
  if (phase === "lost") return level;
  return 0;
}

canvas.addEventListener("pointerdown", (event) => {
  // The canvas can shrink to fit a phone, so turn screen spots into squares.
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * (canvas.width / box.width);
  const y = (event.clientY - box.top) * (canvas.height / box.height);
  choose({ x: Math.floor(x / size), y: Math.floor((y - boardTop) / size) });
});

const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
window.addEventListener("keydown", (event) => {
  if (phase === "shop") return; // the shop has its own buttons
  if (arrows[event.key]) {
    event.preventDefault(); // don't scroll the page
    if (phase !== "choose") return;
    const [dx, dy] = arrows[event.key];
    cursor.x = Math.max(0, Math.min(columns - 1, cursor.x + dx));
    cursor.y = Math.max(0, Math.min(rows - 1, cursor.y + dy));
  }
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (!event.repeat) choose({ x: cursor.x, y: cursor.y });
  }
});

// ===== DRAW: show things =====
function circle(x, y, radius, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
}
function box(x, y, width, height, color) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}
function words(text, x, y, fontSize, color = "white", align = "center") {
  pen.fillStyle = color;
  pen.font = "bold " + fontSize + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.fillText(text, x, y);
}

function drawBoard(now) {
  const choices = phase === "choose" ? heroChoices() : [];
  const glow = 0.5 + Math.sin(now / 250) * 0.2;
  const boom = now - boomTime < 300 && phase === "busy";
  for (const spot of allSquares()) {
    const x = spot.x * size;
    const y = boardTop + spot.y * size;
    box(x, y, size, size, (spot.x + spot.y) % 2 ? "#4a7c59" : "#558b65");
    if (isIn(danger, spot)) {
      box(x + 3, y + 3, size - 6, size - 6, boom ? "#fff3b0" : "rgba(235, 60, 60, 0.75)");
      if (!boom) words("!", x + size - 14, y + 17, 22);
    }
    if (isIn(choices, spot)) {
      pen.strokeStyle = "rgba(255, 255, 160, " + (glow + 0.3) + ")";
      pen.lineWidth = 5;
      pen.strokeRect(x + 6, y + 6, size - 12, size - 12);
    }
    if (isIn(choices, spot) && canHitFrom(spot)) words("🎯", x + 19, y + size - 18, 20);
    if (isIn(walls, spot)) {
      circle(x + 40, y + 46, 29, "#6d6a7c");
      circle(x + 33, y + 38, 16, "#8d8a9c");
    }
  }
  if (prize) {
    words(prize.kind === "star" ? "⭐" : "❤️", prize.x * size + 40, boardTop + prize.y * size + 42 + Math.sin(now / 200) * 4, 38);
  }
  if (phase === "choose") {
    pen.strokeStyle = "white";
    pen.lineWidth = 3;
    pen.setLineDash([10, 7]);
    pen.strokeRect(cursor.x * size + 12, boardTop + cursor.y * size + 12, size - 24, size - 24);
    pen.setLineDash([]);
  }
}

// Slide from the old square to the new one, with a little jump in the middle.
function screenSpot(who, now) {
  let { x, y } = who;
  let jump = 0;
  if (who.from) {
    const part = Math.min(1, (now - who.hopStart) / 280);
    x = who.from.x + (who.x - who.from.x) * part;
    y = who.from.y + (who.y - who.from.y) * part;
    jump = Math.sin(part * Math.PI) * 35;
  }
  const wiggle = who.shaking ? Math.sin(now / 20) * 6 : 0;
  return { x: x * size + 40 + wiggle, y: boardTop + y * size + 40, jump };
}

function drawEyes(x, y, angry) {
  for (const side of [-1, 1]) {
    circle(x + side * 9, y, 7, "white");
    circle(x + side * 9, y + 1, 3, "#222");
    if (angry) {
      pen.strokeStyle = "#222";
      pen.lineWidth = 4;
      pen.beginPath();
      pen.moveTo(x + side * 17, y - 12);
      pen.lineTo(x + side * 4, y - 6);
      pen.stroke();
    }
  }
}

function drawHero(now) {
  const spot = screenSpot(hero, now);
  const x = spot.x;
  const y = spot.y - spot.jump;
  circle(spot.x, spot.y + 24, 20, "rgba(0, 0, 0, 0.25)");
  if (hero.star) circle(x, y, 35, "rgba(255, 224, 102, 0.6)");
  circle(x, y + 4, 23, heroColor);
  box(x - 23, y - 14, 46, 8, "#ffffff"); // headband
  drawEyes(x, y + 3, false);
  pen.strokeStyle = "#222";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(x, y + 12, 6, 0.2, Math.PI - 0.2);
  pen.stroke();
  words(myWeapon().icon, x + 25, y - 4, 28);
}

function drawEnemy(now) {
  if (enemy.gone) return;
  const spot = screenSpot(enemy, now);
  const x = spot.x;
  const y = spot.y - spot.jump + Math.sin(now / 300) * 2;
  const color = enemies[level].color;
  circle(spot.x, spot.y + 26, 23, "rgba(0, 0, 0, 0.25)");
  if (level === 1) { // robot: square, with an antenna
    box(x - 2, y - 36, 4, 14, "#ddd");
    circle(x, y - 36, 5, "#ff5555");
    box(x - 25, y - 23, 50, 48, color);
  } else if (level === 2) { // ghost: round top and wavy bottom
    circle(x, y - 3, 25, color);
    box(x - 25, y - 3, 50, 20, color);
    for (const side of [-17, 0, 17]) circle(x + side, y + 17, 8, color);
  } else { // slime, and the king who is a slime with a crown
    circle(x, y + 2, 27, color);
    box(x - 27, y + 2, 54, 23, color);
  }
  if (level === 3) {
    pen.fillStyle = "#ffd84d";
    pen.beginPath();
    for (const [dx, dy] of [[-20, -18], [-22, -38], [-10, -28], [0, -40], [10, -28], [22, -38], [20, -18]]) pen.lineTo(x + dx, y + dy);
    pen.fill();
  }
  drawEyes(x, y, true);
  box(x - 8, y + 14, 16, 4, "#222");
  if (enemy.frozen) box(x - 33, y - 34, 66, 66, "rgba(150, 225, 255, 0.55)"); // ice block
}

function drawShot(now) {
  if (!shotStart) return;
  const part = Math.min(1, (now - shotStart) / shotTime);
  const x = (hero.x + (enemy.x - hero.x) * part) * size + 40;
  const y = boardTop + (hero.y + (enemy.y - hero.y) * part) * size + 40;
  circle(x, y, 14, "rgba(255, 224, 102, 0.6)");
  circle(x, y, 8, "white");
}

function drawTop() {
  box(0, 0, canvas.width, boardTop, "#2a2547");
  words("You", 14, 20, 20, heroColor, "left");
  words("❤️".repeat(hero.hearts), 14, 47, 21, "white", "left");
  words(enemies[level].name, 626, 20, 20, enemies[level].color, "right");
  words("💜".repeat(enemy.hearts), 626, 47, 21, "white", "right");
  words("Round " + round, 320, 18, 18, "#c9c3ee");
  words("🪙 " + saved.coins, 320, 46, 20, "#ffe066");
  words(message, 320, 80, 19, "#ffe066");
}

function drawSparkles(seconds) {
  sparkles = sparkles.filter((dot) => dot.life > 0);
  for (const dot of sparkles) {
    dot.x += dot.dx * seconds;
    dot.y += dot.dy * seconds;
    dot.life -= seconds * 1.3;
    circle(dot.x, dot.y, Math.max(0, dot.life * 8), dot.color);
  }
}

function drawPopup() {
  const screens = {
    title: ["Monster Fights", "You get ONE move each round.", "Red squares get hit next. Don't stop there!", "Stop on a 🎯 square to hit the enemy."],
    won: ["You beat " + enemies[level].name + "!", "POOF! +" + winCoins + " coins", "Next up: " + (enemies[level + 1] || {}).name],
    lost: ["You got knocked out!", enemies[level].name + " wins this time.", "You keep your 🪙 " + saved.coins + ". Go spend them!"],
    champion: ["YOU ARE THE CHAMPION!", "Every enemy went POOF! +" + winCoins + " coins", "👑"],
  };
  const lines = screens[phase];
  if (!lines) return;
  box(0, 0, canvas.width, canvas.height, "rgba(20, 16, 45, 0.72)");
  words(lines[0], 320, 210, 42, "#ffe066");
  lines.slice(1).forEach((line, i) => words(line, 320, 275 + i * 38, 24));
  words("Tap or press Space", 320, 430, 26, "#8ee6ff");
}

// ===== GAME LOOP: draw, over and over =====
let lastTime = performance.now();
function gameLoop(now) {
  const seconds = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;
  drawBoard(now);
  drawEnemy(now);
  drawHero(now);
  drawShot(now);
  drawTop();
  drawPopup();
  drawSparkles(seconds);
  requestAnimationFrame(gameLoop);
}

startFight(0);
phase = "title"; // set up the board, but show the title first
requestAnimationFrame(gameLoop);
