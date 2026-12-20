// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 160;      // how far the player walks in one second
const encounterChance = 0.25; // chance a wild beast jumps out for each grass tile you walk (1 = always)
const catchBonus = 0.15;      // extra chance to catch (bigger = easier)
const starterLevel = 5;
const wildLowestLevel = 2;
const wildHighestLevel = 5;

// ===== POWERS =====
// power = how hard it hits.  hitChance = how often it hits (1 = always, 0.7 = 7 out of 10 times).
const powers = {
  "Tackle":        { type: "normal",   power: 5,  hitChance: 1 },
  "Flame Bite":    { type: "fire",     power: 6,  hitChance: 1 },
  "Inferno Blast": { type: "fire",     power: 11, hitChance: 0.7 },
  "Tidal Crash":   { type: "water",    power: 6,  hitChance: 1 },
  "Hydro Cannon":  { type: "water",    power: 11, hitChance: 0.7 },
  "Vine Slash":    { type: "grass",    power: 6,  hitChance: 1 },
  "Thorn Storm":   { type: "grass",    power: 11, hitChance: 0.7 },
  "Spark":         { type: "electric", power: 6,  hitChance: 1 },
  "Thunder Dive":  { type: "electric", power: 11, hitChance: 0.7 },
  "Rock Smash":    { type: "rock",     power: 6,  hitChance: 1 },
  "Boulder Drop":  { type: "rock",     power: 11, hitChance: 0.7 },
  "Frost Fang":    { type: "ice",      power: 6,  hitChance: 1 },
  "Blizzard":      { type: "ice",      power: 11, hitChance: 0.7 },
  "Dragon Claw":   { type: "dragon",   power: 7,  hitChance: 1 },
  "Dragon Fury":   { type: "dragon",   power: 13, hitChance: 0.65 },
  "Shadow Swipe":  { type: "dark",     power: 6,  hitChance: 1 },
  "Night Terror":  { type: "dark",     power: 11, hitChance: 0.7 },
};

// ===== THE BEASTS =====
// Every beast is made up for this game. Add your own here! Each one gets 3 powers.
const beastKinds = {
  Blazefang:   { emoji: "🐺", type: "fire",     baseHp: 22, powers: ["Flame Bite", "Inferno Blast", "Shadow Swipe"] },
  Tidalon:     { emoji: "🦈", type: "water",    baseHp: 24, powers: ["Tidal Crash", "Hydro Cannon", "Frost Fang"] },
  Thornclaw:   { emoji: "🦖", type: "grass",    baseHp: 23, powers: ["Vine Slash", "Thorn Storm", "Rock Smash"] },
  Voltwing:    { emoji: "🦇", type: "electric", baseHp: 18, powers: ["Spark", "Thunder Dive", "Shadow Swipe"] },
  Boulderhorn: { emoji: "🦏", type: "rock",     baseHp: 28, powers: ["Rock Smash", "Boulder Drop", "Tackle"] },
  Frostail:    { emoji: "🦊", type: "ice",      baseHp: 20, powers: ["Frost Fang", "Blizzard", "Tidal Crash"] },
  Magmaroar:   { emoji: "🦁", type: "fire",     baseHp: 26, powers: ["Flame Bite", "Inferno Blast", "Rock Smash"] },
  Krakenox:    { emoji: "🐙", type: "water",    baseHp: 25, powers: ["Tidal Crash", "Hydro Cannon", "Night Terror"] },
  Stormtalon:  { emoji: "🦅", type: "electric", baseHp: 21, powers: ["Spark", "Thunder Dive", "Tackle"] },
  Glaciamoth:  { emoji: "🦣", type: "ice",      baseHp: 30, powers: ["Frost Fang", "Blizzard", "Boulder Drop"] },
  Shadowpounce:{ emoji: "🐆", type: "dark",     baseHp: 22, powers: ["Shadow Swipe", "Night Terror", "Spark"] },
  Dracoblaze:  { emoji: "🐉", type: "dragon",   baseHp: 27, powers: ["Dragon Claw", "Dragon Fury", "Inferno Blast"] },
};
const starterNames = ["Blazefang", "Tidalon", "Thornclaw"];

// Which types each type is SUPER STRONG against (double damage).
const strongAgainst = {
  normal: [],
  fire: ["grass", "ice"],
  water: ["fire", "rock"],
  grass: ["water", "rock"],
  electric: ["water"],
  rock: ["fire", "electric", "ice"],
  ice: ["grass", "dragon"],
  dragon: ["dragon"],
  dark: ["electric", "dragon"],
};
const typeColors = {
  normal: "#dddddd", fire: "#ff5a1f", water: "#2f8fff", grass: "#3cc43c",
  electric: "#ffd21f", rock: "#a07a4a", ice: "#8fe8ff", dragon: "#9b5cff", dark: "#5a4a7a",
};
// What flies across the screen when a power is used.
const typeBlasts = {
  normal: "💥", fire: "🔥", water: "💧", grass: "🍃", electric: "⚡",
  rock: "🪨", ice: "❄️", dragon: "✨", dark: "🌑",
};

// ===== THE MAP =====
// # = tree   ~ = water   g = tall grass (wild beasts hide here!)   . = path   H = healing house
const map = [
  "####################",
  "#H.....gggg........#",
  "#......gggg..~~~...#",
  "#..##..gggg..~~~...#",
  "#..##..........gg..#",
  "#.........ggg..gg..#",
  "#ggg......ggg......#",
  "#ggg..##.......###.#",
  "#ggg..##..gggg.....#",
  "#.........gggg..ggg#",
  "#...............ggg#",
  "####################",
];
const tileSize = 40;
const homeSpot = { x: 2.5 * tileSize, y: 1.5 * tileSize }; // where you wake up after losing

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const player = { x: homeSpot.x, y: homeSpot.y, size: 26 };
let mode = "pickStarter"; // "pickStarter", "explore" or "battle"
const team = [];          // the beasts you have
const caught = {};        // which kinds you have caught, for the beast book
let battle = null;
let grassWalked = 0;      // how far you have walked in grass since the last check
let toast = "";           // a short message on the map
let toastTime = 0;

function makeBeast(name, level) {
  const kind = beastKinds[name];
  const maxHp = kind.baseHp + level * 4;
  return { name, level, hp: maxHp, maxHp };
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll the page
  if (event.key === "1") choose(0);
  if (event.key === "2") choose(1);
  if (event.key === "3") choose(2);
  if (event.key === "4") choose(3);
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
canvas.addEventListener("pointerdown", (event) => {
  const spot = findSpot(event);
  if (mode === "explore") { touchSpot = spot; return; }
  // On the other screens, a tap picks a card or a button.
  const boxes = mode === "pickStarter" ? starterCards() : battleButtons();
  boxes.forEach((box, number) => {
    if (spot.x > box.x && spot.x < box.x + box.w && spot.y > box.y && spot.y < box.y + box.h) choose(number);
  });
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

// Pressing 1, 2 or 3, or tapping a card or button, comes here.
function choose(number) {
  if (mode === "pickStarter") pickStarter(starterNames[number]);
  else if (mode === "battle" && !battle.busy) {
    if (battle.menu === "main") {
      if (number === 0) battle.menu = "powers"; // show the powers to pick from
      if (number === 1) throwOrb();
      if (number === 2) runAway();
    } else {
      if (number === 3) battle.menu = "main"; // Back
      else usePower(beastKinds[myBeast().name].powers[number]);
    }
  }
}

// ===== PICKING A STARTER =====
function starterCards() {
  return starterNames.map((name, number) => ({ x: 60 + number * 240, y: 130, w: 200, h: 250 }));
}

function pickStarter(name) {
  team.push(makeBeast(name, starterLevel));
  caught[name] = true;
  mode = "explore";
  showToast("You picked " + name + "! Walk into the tall grass.");
}

// ===== EXPLORING =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function tileAt(x, y) {
  const row = map[Math.floor(y / tileSize)] || "";
  return row[Math.floor(x / tileSize)] || "#";
}

// Trees and water stop you. Check all four corners of the player.
function isBlocked(x, y) {
  const half = player.size / 2;
  const corners = [[x - half, y - half], [x + half, y - half], [x - half, y + half], [x + half, y + half]];
  return corners.some(([cx, cy]) => tileAt(cx, cy) === "#" || tileAt(cx, cy) === "~");
}

function showToast(words) {
  toast = words;
  toastTime = 3;
}

function update(seconds) {
  toastTime -= seconds;
  if (mode !== "explore") return;

  const step = playerSpeed * seconds;
  let moveX = 0;
  let moveY = 0;
  if (keysDown.ArrowLeft) moveX -= step;
  if (keysDown.ArrowRight) moveX += step;
  if (keysDown.ArrowUp) moveY -= step;
  if (keysDown.ArrowDown) moveY += step;
  if (touchSpot) {
    moveX += keepBetween(touchSpot.x - player.x, -step, step);
    moveY += keepBetween(touchSpot.y - player.y, -step, step);
  }

  // Move sideways and up/down separately, so you can slide along a tree.
  if (!isBlocked(player.x + moveX, player.y)) player.x += moveX;
  if (!isBlocked(player.x, player.y + moveY)) player.y += moveY;

  const tile = tileAt(player.x, player.y);
  if (tile === "H") healTeam();

  // Walking in tall grass can wake up a wild beast.
  if (tile === "g" && (moveX || moveY)) {
    grassWalked += Math.abs(moveX) + Math.abs(moveY);
    if (grassWalked > tileSize) {
      grassWalked = 0;
      if (Math.random() < encounterChance) startBattle();
    }
  }
}

function healTeam() {
  const anyHurt = team.some((beast) => beast.hp < beast.maxHp);
  if (!anyHurt) return;
  team.forEach((beast) => { beast.hp = beast.maxHp; });
  showToast("Your beasts are all healed!");
}

// ===== BATTLES =====
function randomWhole(smallest, biggest) {
  return smallest + Math.floor(Math.random() * (biggest - smallest + 1));
}

// The first beast on your team that can still fight.
function myBeast() {
  return team.find((beast) => beast.hp > 0);
}

function startBattle() {
  const names = Object.keys(beastKinds);
  const name = names[randomWhole(0, names.length - 1)];
  battle = {
    wild: makeBeast(name, randomWhole(wildLowestLevel, wildHighestLevel)),
    busy: false,
    menu: "main",    // "main" or "powers"
    animation: null, // what is moving right now
    orbOut: false,   // true while the wild beast is inside the orb
  };
  battle.message = "A wild " + name + " jumped out!";
  mode = "battle";
  touchSpot = null;
}

// Wait a little, then do the next thing, so you have time to read.
function later(seconds, nextThing) {
  battle.busy = true;
  setTimeout(() => { battle.busy = false; nextThing(); }, seconds * 1000);
}

// Start a moving picture. "who" is "mine" or "wild" (the one attacking).
function animate(who, blast, didHit) {
  battle.animation = { who, blast, didHit, startTime: clock };
}

function hit(attacker, defender, powerName, who) {
  const power = powers[powerName];
  const words = attacker.name + " used " + powerName + "!";
  const didHit = Math.random() < power.hitChance;
  animate(who, typeBlasts[power.type], didHit);
  if (!didHit) return words + " It MISSED!";

  let damage = power.power + attacker.level + randomWhole(0, 3);
  const superStrong = strongAgainst[power.type].includes(beastKinds[defender.name].type);
  if (superStrong) damage *= 2;
  defender.hp = Math.max(0, defender.hp - damage);
  return words + (superStrong ? " SUPER STRONG!" : "");
}

function usePower(powerName) {
  const mine = myBeast();
  battle.menu = "main";
  battle.message = hit(mine, battle.wild, powerName, "mine");
  if (battle.wild.hp > 0) { later(1.3, wildTurn); return; }
  later(1.3, () => {
    mine.level += 1;
    mine.maxHp += 4;
    mine.hp += 4;
    battle.message = "The wild " + battle.wild.name + " fainted! " + mine.name + " grew to level " + mine.level + "!";
    later(2, endBattle);
  });
}

function throwOrb() {
  const wild = battle.wild;
  battle.message = "You threw a Beast Orb...";
  animate("mine", "🔮", false);
  // Weaker beasts are easier to catch.
  const chance = (1 - wild.hp / wild.maxHp) * 0.7 + catchBonus;
  setTimeout(() => { battle.orbOut = true; }, 600); // the orb lands and the beast goes inside
  later(2, () => {
    battle.orbOut = false;
    if (Math.random() < chance) {
      battle.caughtIt = true;
      team.push(wild);
      caught[wild.name] = true;
      battle.message = "GOTCHA! " + wild.name + " joined your team!";
      later(2, endBattle);
    } else {
      battle.message = "Oh no! " + wild.name + " broke free!";
      later(1.3, wildTurn);
    }
  });
}

function runAway() {
  battle.message = "You got away safely!";
  later(1, endBattle);
}

function wildTurn() {
  const mine = myBeast();
  const wildPowers = beastKinds[battle.wild.name].powers;
  const powerName = wildPowers[randomWhole(0, wildPowers.length - 1)];
  battle.message = "Wild " + hit(battle.wild, mine, powerName, "wild");
  // Wait for the attack to finish moving before it's your turn.
  later(1.2, () => {
    if (mine.hp > 0) return; // your turn again
    if (myBeast()) {
      battle.message = mine.name + " fainted! Go, " + myBeast().name + "!";
      return;
    }
    battle.message = "All your beasts fainted! You run home to heal...";
    later(2, () => {
      team.forEach((beast) => { beast.hp = beast.maxHp; });
      player.x = homeSpot.x;
      player.y = homeSpot.y;
      endBattle();
    });
  });
}

function endBattle() {
  battle = null;
  mode = "explore";
}

// ===== DRAW: show things =====
function drawBeast(name, x, y, size) {
  const kind = beastKinds[name];
  // A glowing circle in the beast's type color, then the beast on top.
  const glow = pen.createRadialGradient(x, y, size * 0.1, x, y, size * 0.75);
  glow.addColorStop(0, typeColors[kind.type]);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  pen.fillStyle = glow;
  pen.beginPath();
  pen.arc(x, y, size * 0.75, 0, Math.PI * 2);
  pen.fill();
  pen.font = size + "px serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(kind.emoji, x, y);
}

function drawText(words, x, y, size, color, align = "center") {
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.fillText(words, x, y);
}

function drawPickStarter() {
  pen.fillStyle = "#1b1440";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  drawText("Pick your first beast!", 400, 70, 36, "white");
  starterCards().forEach((card, number) => {
    const name = starterNames[number];
    const kind = beastKinds[name];
    pen.fillStyle = "#2c2366";
    pen.fillRect(card.x, card.y, card.w, card.h);
    pen.strokeStyle = typeColors[kind.type];
    pen.lineWidth = 4;
    pen.strokeRect(card.x, card.y, card.w, card.h);
    drawBeast(name, card.x + card.w / 2, card.y + 95, 90);
    drawText(name, card.x + card.w / 2, card.y + 180, 24, "white");
    drawText(kind.type.toUpperCase() + " type", card.x + card.w / 2, card.y + 210, 16, typeColors[kind.type]);
    drawText("Press " + (number + 1), card.x + card.w / 2, card.y + 235, 14, "#aaa");
  });
  drawText("Tap a card, or press 1, 2 or 3", 400, 430, 18, "#ccc");
}

function drawTile(tile, x, y) {
  const groundColor = { ".": "#8fd46a", "g": "#3f9e3a", "#": "#5aa845", "~": "#2f7fe0", "H": "#8fd46a" };
  pen.fillStyle = groundColor[tile];
  pen.fillRect(x, y, tileSize, tileSize);
  if (tile === "g") {
    // Little grass blades.
    pen.strokeStyle = "#2a7a26";
    pen.lineWidth = 3;
    for (let blade = 0; blade < 4; blade++) {
      const bx = x + 6 + blade * 9;
      pen.beginPath();
      pen.moveTo(bx, y + 34);
      pen.lineTo(bx + 3, y + 14);
      pen.stroke();
    }
  }
  if (tile === "#") {
    pen.fillStyle = "#6b4423";
    pen.fillRect(x + 16, y + 24, 8, 14);
    pen.fillStyle = "#1f6b2a";
    pen.beginPath();
    pen.arc(x + 20, y + 18, 16, 0, Math.PI * 2);
    pen.fill();
  }
  if (tile === "H") {
    pen.fillStyle = "white";
    pen.fillRect(x + 6, y + 18, 28, 20);
    pen.fillStyle = "#e02a2a";
    pen.beginPath();
    pen.moveTo(x + 2, y + 20);
    pen.lineTo(x + 20, y + 3);
    pen.lineTo(x + 38, y + 20);
    pen.fill();
    drawText("+", x + 20, y + 28, 18, "#e02a2a");
  }
}

function drawPlayer() {
  const x = player.x;
  const y = player.y;
  pen.fillStyle = "#1f3fbf"; // jacket
  pen.beginPath();
  pen.arc(x, y + 5, 11, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "#ffd2a8"; // face
  pen.beginPath();
  pen.arc(x, y - 6, 8, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "#e02a2a"; // cap
  pen.fillRect(x - 9, y - 15, 18, 6);
  pen.fillRect(x - 2, y - 11, 12, 3);
}

function drawExplore() {
  map.forEach((row, rowNumber) => {
    for (let column = 0; column < row.length; column++) {
      drawTile(row[column], column * tileSize, rowNumber * tileSize);
    }
  });
  drawPlayer();

  // Top bar: team and beast book.
  pen.fillStyle = "rgba(0,0,0,0.6)";
  pen.fillRect(0, 0, canvas.width, 30);
  const caughtCount = Object.keys(caught).length;
  drawText("Beast Book: " + caughtCount + " / " + Object.keys(beastKinds).length, 12, 15, 16, "white", "left");
  const teamEmojis = team.map((beast) => beastKinds[beast.name].emoji).join(" ");
  drawText("Team: " + teamEmojis, canvas.width - 12, 15, 16, "white", "right");

  if (toastTime > 0) {
    pen.fillStyle = "rgba(0,0,0,0.7)";
    pen.fillRect(150, 420, 500, 40);
    drawText(toast, 400, 440, 18, "white");
  }
}

function drawHealthBar(beast, x, y) {
  pen.fillStyle = "rgba(0,0,0,0.6)";
  pen.fillRect(x, y, 240, 56);
  drawText(beast.name + "  Lv " + beast.level, x + 10, y + 16, 18, "white", "left");
  pen.fillStyle = "#333";
  pen.fillRect(x + 10, y + 32, 220, 12);
  const part = beast.hp / beast.maxHp;
  pen.fillStyle = part > 0.5 ? "#3cdc3c" : part > 0.2 ? "#ffc21f" : "#ff3b3b";
  pen.fillRect(x + 10, y + 32, 220 * part, 12);
  drawText(beast.hp + " / " + beast.maxHp, x + 230, y + 16, 14, "#ccc", "right");
}

// 3 buttons on the main menu, 4 when picking a power (3 powers and Back).
function battleButtons() {
  if (battle.menu === "main") {
    return [0, 1, 2].map((number) => ({ x: 20 + number * 260, y: 415, w: 240, h: 55 }));
  }
  return [0, 1, 2, 3].map((number) => ({ x: 15 + number * 195, y: 415, w: 185, h: 55 }));
}

// Where a beast stands, plus its bounce, jump and shake from the animation.
function beastSpot(who) {
  const home = who === "mine" ? { x: 200, y: 240 } : { x: 590, y: 140 };
  const toward = who === "mine" ? 1 : -1; // mine jumps right, the wild one jumps left
  let x = home.x;
  let y = home.y + Math.sin(clock * 3 + (who === "mine" ? 0 : 1.5)) * 5; // gentle bounce

  const move = battle.animation;
  if (move) {
    const time = clock - move.startTime;
    // The attacker jumps forward for a moment.
    if (move.who === who && time < 0.3) x += Math.sin((time / 0.3) * Math.PI) * 40 * toward;
    // The one that gets hit shakes.
    if (move.who !== who && move.didHit && time > 0.65 && time < 1.05) x += Math.sin(time * 60) * 10;
  }
  return { x, y };
}

// The fire, water, lightning (or orb) flying from one beast to the other.
function drawBlast() {
  const move = battle.animation;
  if (!move) return;
  const time = clock - move.startTime;
  const from = beastSpot(move.who);
  const to = beastSpot(move.who === "mine" ? "wild" : "mine");
  if (time > 0.15 && time < 0.65) {
    const part = (time - 0.15) / 0.5; // 0 at the start, 1 when it arrives
    const size = 40 + part * 30;
    pen.font = size + "px serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(move.blast, from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part - Math.sin(part * Math.PI) * 60);
  }
  if (time > 0.65 && time < 1.1 && move.blast !== "🔮") {
    drawText(move.didHit ? "POW!" : "MISS!", to.x, to.y - 80, 34, move.didHit ? "#ff3b3b" : "white");
  }
}

function drawBattle() {
  // Sky and ground.
  pen.fillStyle = "#a8e0ff";
  pen.fillRect(0, 0, canvas.width, 340);
  pen.fillStyle = "#6cc24a";
  pen.fillRect(0, 220, canvas.width, 120);
  // Two round platforms.
  pen.fillStyle = "#4e9a36";
  pen.beginPath();
  pen.ellipse(590, 200, 120, 30, 0, 0, Math.PI * 2);
  pen.ellipse(200, 310, 140, 30, 0, 0, Math.PI * 2);
  pen.fill();

  const mine = myBeast();
  const wildSpot = beastSpot("wild");
  // The wild beast hides while it is in the orb, and is gone once caught or fainted.
  if (battle.orbOut) {
    pen.font = "60px serif";
    pen.textAlign = "center";
    pen.fillText("🔮", 590 + Math.sin(clock * 12) * 8, 160); // the orb wiggles
  } else if (!battle.caughtIt && (battle.wild.hp > 0 || clock - battle.animation.startTime < 1.05)) {
    drawBeast(battle.wild.name, wildSpot.x, wildSpot.y, 110);
  }
  if (mine) {
    const mySpot = beastSpot("mine");
    drawBeast(mine.name, mySpot.x, mySpot.y, 130);
  }
  drawBlast();
  drawHealthBar(battle.wild, 40, 30);
  if (mine) drawHealthBar(mine, 520, 250);

  // Message box and buttons.
  pen.fillStyle = "#222";
  pen.fillRect(0, 340, canvas.width, 140);
  drawText(battle.message, 400, 375, 20, "white");
  if (battle.menu === "main") drawMainButtons();
  else drawPowerButtons(mine);
}

function drawMainButtons() {
  const labels = ["1  Attack", "2  Throw Orb", "3  Run"];
  const colors = ["#e0462a", "#2a7fe0", "#777"];
  battleButtons().forEach((button, number) => {
    pen.fillStyle = battle.busy ? "#444" : colors[number];
    pen.fillRect(button.x, button.y, button.w, button.h);
    drawText(labels[number], button.x + button.w / 2, button.y + button.h / 2, 20, "white");
  });
}

// Each power button shows its name, how hard it hits, and how often it hits.
function drawPowerButtons(mine) {
  const names = beastKinds[mine.name].powers;
  battleButtons().forEach((button, number) => {
    const middle = button.x + button.w / 2;
    if (number === 3) {
      pen.fillStyle = "#777";
      pen.fillRect(button.x, button.y, button.w, button.h);
      drawText("4  Back", middle, button.y + button.h / 2, 18, "white");
      return;
    }
    const power = powers[names[number]];
    pen.fillStyle = typeColors[power.type];
    pen.fillRect(button.x, button.y, button.w, button.h);
    pen.strokeStyle = "white";
    pen.lineWidth = 2;
    pen.strokeRect(button.x, button.y, button.w, button.h);
    drawText((number + 1) + "  " + names[number], middle, button.y + 18, 16, "black");
    const hitWords = Math.round(power.hitChance * 100) + "% hit";
    drawText(typeBlasts[power.type] + " power " + power.power + " · " + hitWords, middle, button.y + 40, 13, "black");
  });
}

function draw() {
  if (mode === "pickStarter") drawPickStarter();
  if (mode === "explore") drawExplore();
  if (mode === "battle") drawBattle();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();
let clock = 0; // seconds since the game started, for animations

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  clock += seconds;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
