// ===== SETTINGS: change these numbers and words and see what happens! =====
const playerSpeed = 260; // how far you move in one second
const playerSize = 40;
const startCoins = 20;
const coinValue = 5; // how much each gold coin on the ground is worth
const catchReward = 20; // coins you get for catching a monster
const wildSpeed = 70; // how fast wild monsters walk
const levelToughness = 0.005; // how much harder each level makes catching
const runAwayChance = 0.25; // 0 means never, 1 means always

// Battles. hitChance 1 means it always hits.
const quickMove = { damage: 18, hitChance: 1 };
const bigMove = { damage: 38, hitChance: 0.55 };
const restHeal = 30;
const restTimes = 2; // how many rests you get in one battle
const winLevels = 3; // levels your buddy gains for winning
const winCoins = 30;
const highestLevel = 50;

// Things in the shop. catchChance 0.5 means it works about half the time.
const shopItems = [
  { name: "Bubble", price: 10, catchChance: 0.5, about: "Catches monsters" },
  { name: "Mega Bubble", price: 30, catchChance: 0.85, about: "Catches much better" },
  { name: "Cookie", price: 15, catchBonus: 0.3, about: "Makes catching easier" },
];

// The monsters you can pick from at the start.
const starters = [
  { name: "Voltuft", type: "Electric", level: 10, hp: 100, color: "#8e7cff", moves: ["Static Boop", "Storm Stampede"], draw: drawVoltuft },
  { name: "Cindersnail", type: "Fire", level: 10, hp: 100, color: "#ff6b3d", moves: ["Hot Slime", "Lava Roll"], draw: drawCindersnail },
  { name: "Bloopaxo", type: "Water", level: 10, hp: 100, color: "#2fb5c9", moves: ["Tail Splash", "Giant Wave"], draw: drawBloopaxo },
  { name: "Mossquatch", type: "Plant", level: 10, hp: 100, color: "#5a9e4b", moves: ["Moss Flick", "Mega Hug"], draw: drawMossquatch },
];

// lowLevel and highLevel are how strong the wild monsters are there.
// The areas, from left to right. Walk off the side of one to reach the next.
const areas = [
  { name: "Breezy Meadow", ground: "#86c96b", picture: "🌼", lowLevel: 1, highLevel: 10, wild: [wildMonsters.puffdandy, wildMonsters.hopstump] },
  { name: "Shell Beach", ground: "#ecd69a", picture: "🐚", lowLevel: 10, highLevel: 25, wild: [wildMonsters.clamuncher, wildMonsters.sandwitch] },
  { name: "Ember Volcano", ground: "#b5705f", picture: "🌋", lowLevel: 25, highLevel: 50, wild: [wildMonsters.toastoad, wildMonsters.embermoth] },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const saveName = "wild-monster-world";

const player = { x: 400, y: 280 };
const buddy = { x: 340, y: 290 }; // your monster, walking behind you
let screen = "choose"; // "story", "choose", "walk", "map", "shop", "meet", "ask" or "battle"
let areaNumber = 0; // lists count from 0, so 0 is the first area
let unlocked = [true, false, false]; // one true or false for each area
let starter = null;
let message = "";
let messageTime = 0;

// ===== SAVING: remembered only in this browser =====
function saveGame() {
  const data = { unlocked, areaNumber, starter: starters.indexOf(starter), coins, bag, caught, tutorialStep, storySeen, buddyLevel };
  // Some browsers block saving. The game should still work then.
  try { localStorage.setItem(saveName, JSON.stringify(data)); } catch (error) {}
}

function loadGame() {
  try {
    const data = JSON.parse(localStorage.getItem(saveName));
    if (!data || !starters[data.starter] || !areas[data.areaNumber]) return;
    starter = starters[data.starter];
    areaNumber = data.areaNumber;
    unlocked = areas.map((area, i) => i === 0 || data.unlocked[i] === true);
    // "??" means: if there is nothing saved, use this instead.
    buddyLevel = data.buddyLevel ?? starter.level;
    coins = data.coins ?? startCoins;
    bag = data.bag ?? [0, 0, 0];
    caught = data.caught ?? [];
    tutorialStep = data.tutorialStep ?? 0;
    storySeen = data.storySeen ?? false;
    screen = "walk";
  } catch (error) {}
}

function startOver() {
  starter = null;
  unlocked = areas.map((area, i) => i === 0);
  areaNumber = 0;
  placePlayer(400);
  message = "";
  messageTime = 0;
  coins = startCoins;
  bag = [0, 0, 0];
  caught = [];
  tutorialStep = 0;
  storySeen = false;
  meet = null;
  battle = null;
  fillArea();
  startStory();
  try { localStorage.removeItem(saveName); } catch (error) {}
}

// ===== THINGS YOU CAN DO =====
function showMessage(words) {
  message = words;
  messageTime = 2.5; // seconds
}

function placePlayer(x) {
  player.x = x;
  player.y = 280;
  buddy.x = x < 400 ? x + 60 : x - 60; // beside you, not on your feet
  buddy.y = 290;
  touchSpot = null; // so an old touch doesn't keep you walking
}

function chooseStarter(number) {
  if (!starters[number]) return;
  starter = starters[number];
  buddyLevel = starter.level;
  screen = "walk";
  showMessage(starter.name + " is your buddy!");
  saveGame();
}

function enterArea(number, x) {
  areaNumber = number;
  placePlayer(x);
  fillArea();
  finishStep("area");
  if (unlocked[number]) {
    showMessage(areas[number].name);
  } else {
    unlocked[number] = true;
    showMessage("You unlocked " + areas[number].name + "!");
  }
  saveGame();
}

// This is the map rule: you only teleport if the area is unlocked.
function teleport(number) {
  if (!areas[number]) return;
  if (unlocked[number]) {
    screen = "walk";
    enterArea(number, 400);
    finishStep("teleport");
  } else {
    showMessage("Locked! Walk there first.");
  }
}

function toggleMap() {
  if (screen === "walk") screen = "map";
  else if (screen === "map") screen = "walk";
  messageTime = 0; // so old messages do not cover the map
  touchSpot = null;
}

function toggleShop() {
  if (screen === "walk") screen = "shop";
  else if (screen === "shop") screen = "walk";
  messageTime = 0;
  touchSpot = null;
}

// A number key or a tapped card does a different thing on each screen.
function pickCard(number) {
  if (screen === "choose") chooseStarter(number);
  else if (screen === "map") teleport(number);
  else if (screen === "shop") buy(number);
  else if (screen === "meet") meetChoice(number);
  else if (screen === "ask") answerBattler(number);
  else if (screen === "battle") battleMove(number);
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if (event.repeat) return;
  if (event.key.toLowerCase() === "m") toggleMap();
  if (event.key.toLowerCase() === "s") toggleShop();
  if (event.key === "Escape" && screen === "map") toggleMap();
  if (event.key === "Escape" && screen === "shop") toggleShop();
  if (screen === "ask" && event.key.toLowerCase() === "y") answerBattler(0);
  else if (screen === "ask" && event.key.toLowerCase() === "n") answerBattler(1);
  if (screen === "story" && (event.key === " " || event.key === "Enter")) nextScene();
  if (event.key >= "1" && event.key <= "9") pickCard(Number(event.key) - 1); // key 1 means card 0
});
window.addEventListener("keyup", (event) => { keysDown[event.key] = false; });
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

canvas.addEventListener("pointerdown", (event) => {
  const spot = findSpot(event);
  const howMany = { choose: starters.length, map: areas.length, shop: shopItems.length, meet: 4, ask: 2, battle: 3 };
  if (screen === "story") nextScene();
  else if (screen === "walk") touchSpot = spot;
  else pickCard(findCard(spot, howMany[screen]));
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

document.getElementById("mapButton").addEventListener("click", (event) => {
  toggleMap();
  event.target.blur(); // so the keyboard goes back to the game
});
document.getElementById("shopButton").addEventListener("click", (event) => {
  toggleShop();
  event.target.blur();
});
document.getElementById("startOver").addEventListener("click", (event) => {
  if (confirm("Start over? You will lose your monsters, coins and areas.")) startOver();
  event.target.blur();
});

// ===== CARDS: used for picking a monster and for the map =====
function cardBox(number, howMany) {
  const gap = 16;
  const width = (canvas.width - gap * (howMany + 1)) / howMany;
  // On these screens the cards are short so you can see the monsters.
  if (["meet", "ask", "battle"].includes(screen)) return { x: gap + number * (width + gap), y: 330, width, height: 150 };
  return { x: gap + number * (width + gap), y: 110, width, height: 300 };
}

// Which card is this spot on? -1 means none of them.
function findCard(spot, howMany) {
  for (let i = 0; i < howMany; i++) {
    const box = cardBox(i, howMany);
    const insideX = spot.x >= box.x && spot.x <= box.x + box.width;
    const insideY = spot.y >= box.y && spot.y <= box.y + box.height;
    if (insideX && insideY) return i;
  }
  return -1;
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function update(seconds) {
  messageTime = Math.max(0, messageTime - seconds);
  sceneTime += seconds;
  if (screen === "meet") updateMeet(seconds);
  if (screen === "battle") updateBattle(seconds);
  if (screen !== "walk") return;
  const oldX = player.x;
  const oldY = player.y;
  const step = playerSpeed * seconds;

  if (keysDown.ArrowLeft) player.x -= step;
  if (keysDown.ArrowRight) player.x += step;
  if (keysDown.ArrowUp) player.y -= step;
  if (keysDown.ArrowDown) player.y += step;
  if (touchSpot) {
    player.x += keepBetween(touchSpot.x - player.x, -step, step);
    player.y += keepBetween(touchSpot.y - player.y, -step, step);
  }

  const half = playerSize / 2;
  player.x = keepBetween(player.x, half, canvas.width - half);
  player.y = keepBetween(player.y, 150, 440);

  if (player.x !== oldX || player.y !== oldY) finishStep("walk");
  moveBuddy(seconds);

  // Near the side? Go to the next area, if there is one.
  const edge = 35;
  if (player.x > canvas.width - edge && areas[areaNumber + 1]) enterArea(areaNumber + 1, 80);
  else if (player.x < edge && areas[areaNumber - 1]) enterArea(areaNumber - 1, canvas.width - 80);
  else updateArea(seconds);
  if (screen === "walk") checkBattler();
}

function moveBuddy(seconds) {
  const far = Math.hypot(player.x - buddy.x, player.y - buddy.y);
  if (far < 65) return; // close enough, so wait
  const part = Math.min(1, seconds * 4);
  buddy.x += (player.x - buddy.x) * part;
  buddy.y += (player.y - buddy.y) * part;
}

// ===== DRAW: show things =====
function circle(x, y, size, color) {
  oval(x, y, size, size, color);
}
function oval(x, y, wide, tall, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fill();
}
function shape(points, color) {
  pen.fillStyle = color;
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.fill();
}
function words(text, x, y, size, color) {
  pen.fillStyle = color;
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.fillText(text, x, y);
}
function eyes(x, y, gap) {
  for (const side of [-1, 1]) {
    circle(x + side * gap, y, 5, "white");
    circle(x + side * gap, y + 1, 2.5, "#222");
  }
}

// Each monster is drawn around the spot 0, 0.
function drawVoltuft() { // a sheep made of storm cloud
  for (const x of [-16, 12]) { pen.fillStyle = "#37305c"; pen.fillRect(x, 14, 6, 18); }
  for (const [x, y] of [[-20, 0], [-8, -14], [10, -14], [22, 0], [10, 11], [-8, 11], [0, 0]]) circle(x, y, 15, "#8e7cff");
  shape([[-4, -44], [10, -44], [4, -33], [12, -33], [-5, -17], [0, -29], [-9, -29]], "#eaff5c");
  oval(0, 2, 14, 12, "#37305c");
  eyes(0, 0, 6);
}
function drawCindersnail() { // a snail with a lava shell
  oval(2, 24, 36, 9, "#f2b98a");
  oval(27, 8, 9, 20, "#f2b98a");
  circle(-6, 2, 25, "#4b2c33");
  circle(-6, 2, 18, "#ff6b3d");
  circle(-6, 2, 11, "#4b2c33");
  circle(-6, 2, 5, "#ffc93d");
  eyes(27, -9, 6);
}
function drawBloopaxo() { // an axolotl with feathery gills
  shape([[0, 12], [42, 4], [36, 26]], "#1f8798");
  oval(6, 18, 24, 13, "#2fb5c9");
  for (const side of [-1, 1]) for (const y of [-18, -8, 2]) oval(side * 27, y, 10, 3.5, "#ff9ecb");
  oval(0, -6, 24, 18, "#2fb5c9");
  eyes(0, -8, 12);
  oval(0, 3, 7, 2, "#155e6b");
}
function drawMossquatch() { // a tiny shaggy bigfoot made of moss
  for (const side of [-1, 1]) {
    oval(side * 13, 30, 12, 6, "#76533a");
    oval(side * 25, 6, 7, 18, "#477f3a");
  }
  oval(0, 2, 24, 30, "#5a9e4b");
  oval(0, -8, 16, 11, "#d9b98c");
  eyes(0, -9, 7);
  circle(-8, -29, 5, "#ff7aa8");
  circle(4, -32, 5, "#ffd166");
}

function drawMonster(monster, x, y, scale) {
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  monster.draw();
  pen.restore();
}

function drawPlayer() {
  oval(player.x, player.y + 22, 16, 5, "rgba(0,0,0,0.25)");
  pen.fillStyle = "#34495e";
  pen.fillRect(player.x - 10, player.y + 8, 8, 14);
  pen.fillRect(player.x + 2, player.y + 8, 8, 14);
  oval(player.x, player.y, 14, 16, "#e4572e");
  circle(player.x, player.y - 20, 13, "#e8b98d");
  oval(player.x, player.y - 28, 17, 6, "#2d6a6a"); // explorer hat
  oval(player.x, player.y - 33, 10, 7, "#2d6a6a");
  circle(player.x - 5, player.y - 18, 2, "#222");
  circle(player.x + 5, player.y - 18, 2, "#222");
}

function drawArea() {
  pen.fillStyle = areas[areaNumber].ground;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = areaNumber === 2 ? "#e59a6f" : "#9fdcf5"; // sky
  pen.fillRect(0, 0, canvas.width, 120);

  if (areaNumber === 0) {
    for (let x = 40; x < 800; x += 120) { circle(x, 110, 34, "#4b9650"); circle(x + 45, 115, 26, "#5fae5c"); }
    for (let i = 0; i < 22; i++) circle((i * 137) % 780 + 10, 170 + (i * 83) % 310, 5, i % 2 ? "white" : "#ffd166");
  } else if (areaNumber === 1) {
    pen.fillStyle = "#3aa7cf";
    pen.fillRect(0, 70, canvas.width, 65);
    for (let x = 30; x < 800; x += 90) oval(x, 135, 50, 7, "#d9f5fa");
    for (let i = 0; i < 12; i++) oval((i * 173) % 760 + 20, 180 + (i * 97) % 290, 9, 6, i % 2 ? "#f7a8a0" : "white");
  } else {
    shape([[230, 125], [360, 25], [440, 25], [570, 125]], "#4a3234");
    shape([[365, 25], [435, 25], [415, 125], [385, 80]], "#ff6b3d");
    for (let i = 0; i < 9; i++) oval((i * 191) % 740 + 30, 190 + (i * 89) % 280, 26, 9, "#ff8a3d");
  }

  if (areas[areaNumber + 1]) words("➜", 775, 290, 34, "white");
  if (areas[areaNumber - 1]) words("⬅", 25, 290, 34, "white");
}

function drawCard(box, color) {
  pen.fillStyle = color;
  pen.fillRect(box.x, box.y, box.width, box.height);
}

function drawChoose() {
  pen.fillStyle = "#263645";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  words("Pick your first monster!", 400, 65, 34, "white");
  starters.forEach((monster, i) => {
    const box = cardBox(i, starters.length);
    const middle = box.x + box.width / 2;
    drawCard(box, "#f5efe0");
    drawMonster(monster, middle, 210, 1.6);
    words(monster.name, middle, 310, 23, "#222");
    words(monster.type, middle, 340, 20, monster.color);
    words("Level " + monster.level, middle, 368, 18, "#222");
    words(monster.hp + " HP", middle, 394, 18, "#222");
  });
  words("Tap one, or press 1, 2, 3 or 4", 400, 455, 22, "white");
}

function drawMap() {
  pen.fillStyle = "#263645";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  words("Map: where do you want to go?", 400, 65, 32, "white");
  areas.forEach((area, i) => {
    const box = cardBox(i, areas.length);
    const middle = box.x + box.width / 2;
    drawCard(box, unlocked[i] ? area.ground : "#55606b");
    words(unlocked[i] ? area.picture : "🔒", middle, 250, 80, "white");
    words(unlocked[i] ? area.name : "???", middle, 330, 25, unlocked[i] ? "#222" : "white");
    if (i === areaNumber) words("You are here", middle, 375, 20, "#222");
  });
  words("Tap an area, or press 1, 2 or 3", 400, 455, 22, "white");
}

function drawMessage() {
  if (messageTime <= 0) return;
  pen.fillStyle = "#10181f";
  pen.fillRect(150, 20, 500, 54);
  words(message, 400, 56, 25, "white");
}

function draw() {
  if (screen === "story") return drawStory();
  if (screen === "choose") return drawChoose();
  if (screen === "meet") return drawMeet();
  if (screen === "ask") return drawAsk();
  if (screen === "battle") return drawBattle();
  if (screen === "map") {
    drawMap();
  } else if (screen === "shop") {
    drawShop();
  } else {
    drawArea();
    drawAreaThings();
    drawBattler(battlerSpot.x, battlerSpot.y);
    words("Battle?", battlerSpot.x, battlerSpot.y - 54, 17, "#222");
    drawMonster(starter, buddy.x, buddy.y, 0.8);
    drawPlayer();
    drawTutorial();
    const total = Object.keys(wildMonsters).length;
    pen.fillStyle = "#10181f";
    pen.fillRect(0, 466, canvas.width, 34);
    words(starter.name + " Lv " + buddyLevel + "   |   Coins " + coins + "   |   Bubbles " + (bag[0] + bag[1]) + "   |   Found " + caught.length + " of " + total, 400, 490, 19, "white");
  }
  drawMessage();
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
// Wait until all the game files are loaded, then start.
window.addEventListener("load", () => {
  loadGame();
  fillArea();
  if (!storySeen) startStory();
  requestAnimationFrame(gameLoop);
});
