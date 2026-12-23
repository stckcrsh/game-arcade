// ===== SETTINGS: change these numbers and words and see what happens! =====
const playerSpeed = 260; // how far you move in one second
const playerSize = 40;
const startCoins = 20;
const coinValue = 5; // how much each gold coin on the ground is worth
const catchReward = 20; // coins you get for catching a monster
const wildSpeed = 70; // how fast wild monsters walk
const levelToughness = 0.005; // how much harder each level makes catching
const weakenBonus = 0.4; // how much easier catching gets when a monster is almost out of HP
const runAwayChance = 0.25; // 0 means never, 1 means always

// Battles. hitChance 1 means it always hits.
const quickMove = { damage: 18, hitChance: 1 };
const bigMove = { damage: 38, hitChance: 0.55 };
const restHeal = 30;
const restTimes = 2; // how many rests you get in one battle
const winLevels = 3; // levels your buddy gains for winning
const winCoins = 30;
const highestLevel = 50;
const teamSize = 7; // how many monsters you can take with you at a time
const christmas = true; // false turns off the snow, lights, presents and Santa hats

// Things in the shop. catchChance 0.5 means it works about half the time.
const shopItems = [
  { name: "Bubble", price: 10, catchChance: 0.5, about: "Catches monsters" },
  { name: "Mega Bubble", price: 30, catchChance: 0.85, about: "Catches much better" },
  { name: "Cookie", price: 15, catchBonus: 0.3, about: "Makes catching easier" },
];

// The monsters you can pick from at the start.
const starters = [
  { name: "Voltuft", type: "Electric", level: 10, hp: 100, color: "#8e7cff", moves: ["Static Boop", "Storm Stampede"], model: modelVoltuft },
  { name: "Cindersnail", type: "Fire", level: 10, hp: 100, color: "#ff6b3d", moves: ["Hot Slime", "Lava Roll"], model: modelCindersnail },
  { name: "Bloopaxo", type: "Water", level: 10, hp: 100, color: "#2fb5c9", moves: ["Tail Splash", "Giant Wave"], model: modelBloopaxo },
  { name: "Mossquatch", type: "Plant", level: 10, hp: 100, color: "#5a9e4b", moves: ["Moss Flick", "Mega Hug"], model: modelMossquatch },
];

// lowLevel and highLevel are how strong the wild monsters are there.
// The areas, from left to right. Walk off the side of one to reach the next.
const areas = [
  { name: "Breezy Meadow", ground: "#86c96b", sky: "#9fdcf5", picture: "🌼", lowLevel: 1, highLevel: 10, wild: [wildMonsters.puffdandy, wildMonsters.hopstump] },
  { name: "Shell Beach", ground: "#ecd69a", sky: "#9fdcf5", picture: "🐚", lowLevel: 10, highLevel: 20, wild: [wildMonsters.clamuncher, wildMonsters.sandwitch] },
  { name: "Ember Volcano", ground: "#b5705f", sky: "#e59a6f", picture: "🌋", lowLevel: 20, highLevel: 30, wild: [wildMonsters.toastoad, wildMonsters.embermoth] },
  { name: "Frosty Peaks", ground: "#eef4fa", sky: "#bcd7ef", picture: "❄️", lowLevel: 30, highLevel: 40, wild: [wildMonsters.frostbun, wildMonsters.sundaemon] },
  { name: "Sky Islands", ground: "#ece4fa", sky: "#7fb8f0", picture: "☁️", lowLevel: 40, highLevel: 50, wild: [wildMonsters.puffwhale, wildMonsters.kitewing] },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const saveName = "wild-monster-world"; // the old name, so nobody loses their saved game

// facing is which way they look. 0 means toward the camera.
const player = { x: 400, y: 280, facing: 0, walking: false };
const buddy = { x: 340, y: 290, facing: 0, walking: false }; // your monster, walking behind you
let screen = "choose"; // "story", "choose", "walk", "map", "shop", "team", "meet", "ask" or "battle"
let areaNumber = 0; // lists count from 0, so 0 is the first area
let unlocked = areas.map((area, i) => i === 0); // true or false for each area
let message = "";
let messageTime = 0;

// ===== SAVING: remembered only in this browser =====
function saveGame() {
  const data = { unlocked, areaNumber, coins, bag, caught, tutorialStep, storySeen, myMonsters, team };
  // Some browsers block saving. The game should still work then.
  try { localStorage.setItem(saveName, JSON.stringify(data)); } catch (error) {}
}

function loadGame() {
  try {
    const data = JSON.parse(localStorage.getItem(saveName));
    if (!data || !areas[data.areaNumber]) return;
    // "??" means: if there is nothing saved, use this instead.
    const mine = data.myMonsters ?? oldSaveMonsters(data);
    const myTeam = data.team ?? mine.slice(0, teamSize).map((one, i) => i);
    const allGood = mine.every((one) => findKind(one.name)) && myTeam.length > 0 && myTeam.every((i) => mine[i]);
    if (!allGood) return;
    myMonsters = mine;
    team = myTeam;
    updateLeader();
    areaNumber = data.areaNumber;
    unlocked = areas.map((area, i) => i === 0 || data.unlocked[i] === true);
    coins = data.coins ?? startCoins;
    bag = data.bag ?? [0, 0, 0];
    caught = data.caught ?? [];
    tutorialStep = data.tutorialStep ?? 0;
    storySeen = data.storySeen ?? false;
    screen = "walk";
  } catch (error) {}
}

// Saves from before the team menu only had a starter and a list of names.
function oldSaveMonsters(data) {
  const first = starters[data.starter];
  if (!first) return [];
  const others = (data.caught ?? []).map((name) => ({ name, level: 10 }));
  return [{ name: first.name, level: data.buddyLevel ?? first.level }, ...others];
}

function startOver() {
  myMonsters = [];
  team = [];
  leader = null;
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
  myMonsters = [{ name: starters[number].name, level: starters[number].level }];
  team = [0];
  updateLeader();
  screen = "walk";
  showMessage(leader.name + " is your buddy!");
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
  if (event.key.toLowerCase() === "t") toggleTeam();
  else if (screen === "team") teamKey(event.key);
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
  const howMany = { choose: starters.length, map: areas.length, shop: shopItems.length, meet: 5, ask: 2, battle: 3 };
  if (screen === "story") nextScene();
  else if (screen === "walk") touchSpot = spot;
  else if (screen === "team") teamTap(spot);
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
document.getElementById("teamButton").addEventListener("click", (event) => {
  toggleTeam();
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
  worldTime += seconds;
  messageTime = Math.max(0, messageTime - seconds);
  sceneTime += seconds;
  if (screen === "meet") updateMeet(seconds);
  if (screen === "battle") updateBattle(seconds);
  if (screen !== "walk") return;
  const step = playerSpeed * seconds;

  // Which way do you want to go? Each key adds or takes away 1.
  let goX = (keysDown.ArrowRight ? 1 : 0) - (keysDown.ArrowLeft ? 1 : 0);
  let goY = (keysDown.ArrowDown ? 1 : 0) - (keysDown.ArrowUp ? 1 : 0);
  if (touchSpot) {
    // Walk from where you are on the screen toward the finger.
    const me = toScreen(to3DX(player.x), 1, to3DZ(player.y));
    goX = touchSpot.x - me.x;
    goY = touchSpot.y - me.y;
    if (Math.hypot(goX, goY) < 20) goX = goY = 0;
  }
  const far = Math.hypot(goX, goY);
  player.walking = far > 0;
  if (player.walking) {
    // Dividing by far keeps diagonal walking the same speed.
    player.x += (goX / far) * step;
    player.y += (goY / far) * step;
    player.facing = Math.atan2(goX, goY);
    finishStep("walk");
  }

  const half = playerSize / 2;
  player.x = keepBetween(player.x, half, canvas.width - half);
  player.y = keepBetween(player.y, 20, 540);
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
  buddy.walking = far >= 65;
  if (!buddy.walking) return; // close enough, so wait
  buddy.facing = Math.atan2(player.x - buddy.x, player.y - buddy.y);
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
function words(text, x, y, size, color) {
  pen.fillStyle = color;
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.fillText(text, x, y);
}

function drawCard(box, color) {
  pen.fillStyle = color;
  pen.fillRect(box.x, box.y, box.width, box.height);
}

function drawChoose() {
  startFrame([0, 4.3, 16], [0, 0.7, 0], "#5d86a8");
  shape3D("box", 0, -0.6, 0, 400, 1, 400, "#6fae62");
  starters.forEach((monster, i) => {
    const box = cardBox(i, starters.length);
    const x = (box.x + box.width / 2 - 400) / 36;
    shape3D("tube", x, -0.1, 0, 1.6, 0.15, 1.6, "#f5efe0");
    drawMonster3D(monster, x, 0, Math.sin(worldTime + i) * 0.6, 1.1, 0.06);
  });
  finishFrame();

  words("Pick your first monster!", 400, 65, 34, "white");
  starters.forEach((monster, i) => {
    const box = cardBox(i, starters.length);
    const middle = box.x + box.width / 2;
    drawCard({ x: box.x, y: 300, width: box.width, height: 115 }, "#f5efe0");
    words(monster.name, middle, 326, 23, "#222");
    words(monster.type, middle, 353, 20, "#555");
    words("Level " + monster.level, middle, 379, 18, "#222");
    words(monster.hp + " HP", middle, 403, 18, "#222");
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
    words(unlocked[i] ? area.picture : "🔒", middle, 240, 60, "white");
    words(unlocked[i] ? area.name : "???", middle, 320, 18, unlocked[i] ? "#222" : "white");
    if (i === areaNumber) words("You are here", middle, 360, 16, "#222");
    if (unlocked[i]) words("Lv " + area.lowLevel + "-" + area.highLevel, middle, 390, 16, "#222");
  });
  words("Tap an area, or press 1 to " + areas.length, 400, 455, 22, "white");
}

function drawMessage() {
  if (messageTime <= 0) return;
  pen.fillStyle = "#10181f";
  pen.fillRect(150, 20, 500, 54);
  words(message, 400, 56, 25, "white");
}

// A little name tag that floats over something in the 3D world.
function nameTag(text, x, y, height) {
  const spot = toScreen(to3DX(x), height, to3DZ(y));
  pen.fillStyle = "rgba(16,24,31,0.75)";
  pen.fillRect(spot.x - text.length * 5.5 - 6, spot.y - 17, text.length * 11 + 12, 24);
  words(text, spot.x, spot.y + 1, 17, "white");
}

function draw() {
  pen.clearRect(0, 0, canvas.width, canvas.height); // wipe off the old words
  if (screen === "story") return drawStory();
  if (screen === "choose") return drawChoose();
  if (screen === "meet") return drawMeet();
  if (screen === "ask") return drawAsk();
  if (screen === "battle") return drawBattle();
  if (screen === "team") {
    drawTeam();
  } else if (screen === "map") {
    drawMap();
  } else if (screen === "shop") {
    drawShop();
  } else {
    drawWalk3D();
    if (wild) nameTag("Lv " + wild.level, wild.x, wild.y, 3);
    nameTag("Battle?", battlerSpot.x, battlerSpot.y, 3.6);
    drawTutorial();
    const total = Object.keys(wildMonsters).length;
    pen.fillStyle = "#10181f";
    pen.fillRect(0, 466, canvas.width, 34);
    words(leader.name + " Lv " + leader.level + "   |   Coins " + coins + "   |   Bubbles " + (bag[0] + bag[1]) + "   |   Found " + caught.length + " of " + total, 400, 490, 19, "white");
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
  if (!gl) {
    document.getElementById("help").textContent = "This game needs a browser that can show 3D. Try a newer one!";
    return;
  }
  setUpWorld();
  loadGame();
  fillArea();
  if (!storySeen) startStory();
  if (christmas) {
    document.querySelector("h1").textContent = "🎄 Monster Bash 🎄";
    showMessage("Merry Christmas! Grab the presents!");
  }
  requestAnimationFrame(gameLoop);
});
