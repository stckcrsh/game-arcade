// ===== SETTINGS: change these numbers and see what happens! =====
const rounds = 15;        // how many turns everyone gets before the game ends
const diceSides = 6;      // the dice rolls 1 to this number
const startCoins = 10;    // coins everyone starts with
const blueCoins = 6;      // coins you GET on a blue space
const redCoins = 3;       // coins you LOSE on a red space
const starCost = 20;      // coins a star costs at the star block
const starBlockCount = 8; // how many star blocks are on the map at once
const hopTime = 0.28;     // seconds to hop one space (smaller = faster)
const spaceGap = 110;     // how far apart the spaces are on the map
const playerEmojis = ["🐸", "🐱", "🐵", "🐧"];
const playerColors = ["limegreen", "orange", "hotpink", "deepskyblue"];

// ===== THE MAP =====
// The main road is a big loop. Each [x, y] is a corner of it.
// The map is much bigger than the screen, so the camera follows the player.
const mapCorners = [
  [300, 300], [900, 200], [1500, 350], [2100, 250], [2600, 600],
  [2350, 1100], [2700, 1500], [2150, 1850], [1500, 1650], [1000, 1900],
  [450, 1750], [250, 1250], [650, 950], [350, 650],
];

// Side paths. Each one leaves the main road near "from", goes through the
// "via" spots, and joins the road again near "to". redEvery: 2 means every
// 2nd space is red, 0 means no red spaces at all.
const sidePaths = [
  {
    name: "👻 Spooky Shortcut",
    from: [1500, 350], via: [[1560, 1000]], to: [1500, 1650],
    redEvery: 2, sign: [1720, 620],
  },
  {
    name: "🏖️ Treasure Beach",
    from: [250, 1250], via: [[-150, 1150], [-150, 500]], to: [600, 250],
    redEvery: 0, sign: [40, 880],
  },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

// Walks along a line of points and drops a spot every spaceGap pixels.
function spotsAlong(points, closed) {
  const spots = [];
  let start = 0; // how far into this piece of line the next spot goes
  const pieces = closed ? points.length : points.length - 1;
  for (let i = 0; i < pieces; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length]; // % wraps back to the start
    const length = Math.hypot(x2 - x1, y2 - y1);
    let d = start;
    for (; d < length; d += spaceGap) {
      spots.push({ x: x1 + (x2 - x1) * (d / length), y: y1 + (y2 - y1) * (d / length) });
    }
    start = d - length;
  }
  return spots;
}

function nearestSpace(spaces, [x, y]) {
  let best = 0;
  spaces.forEach((s, i) => {
    if (Math.hypot(s.x - x, s.y - y) < Math.hypot(spaces[best].x - x, spaces[best].y - y)) best = i;
  });
  return best;
}

// Every space knows which spaces come next. Most have one "next",
// but a fork has two, and that's where you choose!
function makeSpaces() {
  const spaces = spotsAlong(mapCorners, true);
  const loopSize = spaces.length;
  spaces.forEach((space, i) => {
    space.type = i % 4 === 2 ? "red" : "blue";
    space.next = [(i + 1) % loopSize];
  });
  spaces[0].type = "start";
  spaces[1].route = "🛣️ Main Road";

  sidePaths.forEach((side) => {
    const fromIndex = nearestSpace(spaces.slice(0, loopSize), side.from);
    const toIndex = nearestSpace(spaces.slice(0, loopSize), side.to);
    const from = spaces[fromIndex], to = spaces[toIndex];
    const line = [[from.x, from.y], ...side.via, [to.x, to.y]];
    // Skip the first spot (that's the fork) and any spot too close to the end.
    const spots = spotsAlong(line, false).slice(1)
      .filter((s) => Math.hypot(s.x - to.x, s.y - to.y) > spaceGap * 0.6);
    spaces[fromIndex].type = "fork";
    spaces[fromIndex].next.push(spaces.length);
    spaces[spaces[fromIndex].next[0]].route = "🛣️ Main Road";
    spots.forEach((spot, i) => {
      spot.type = side.redEvery && i % side.redEvery === 1 ? "red" : "blue";
      spot.next = [i === spots.length - 1 ? toIndex : spaces.length + 1];
      if (i === 0) spot.route = side.name;
      spaces.push(spot);
    });
  });
  return spaces;
}
const spaces = makeSpaces();

// ===== SCENERY: things that make the map pretty =====
// A "random" number that's the same every game, so the map never changes.
function fixedRandom(seed) {
  const n = Math.sin(seed * 999.13) * 10000;
  return n - Math.floor(n);
}

const lake = { x: 1980, y: 1180, width: 230, height: 150 };
const forest = { x: 1540, y: 1000, width: 300, height: 620 };
const beach = { x: -120, y: 850, width: 320, height: 620 };
const oceanEdge = -330; // everything left of this is water

function insideOval(oval, x, y, extra) {
  const dx = (x - oval.x) / (oval.width + extra), dy = (y - oval.y) / (oval.height + extra);
  return dx * dx + dy * dy < 1;
}
function nearPath(x, y, distance) {
  return spaces.some((s) => Math.hypot(s.x - x, s.y - y) < distance);
}

const scenery = [];
function addScenery(emoji, x, y, size) {
  if (nearPath(x, y, size + 30) || insideOval(lake, x, y, 30) || x < oceanEdge + 30) return;
  scenery.push({ emoji, x, y, size });
}
// Mountains along the top.
for (let x = -250; x < 3000; x += 210) addScenery(x % 420 ? "⛰️" : "🏔️", x, 40 + fixedRandom(x) * 30, 90);
// Spooky forest: lots of dark trees.
for (let i = 0; i < 70; i++) {
  const x = forest.x + (fixedRandom(i) - 0.5) * 2 * forest.width;
  const y = forest.y + (fixedRandom(i + 500) - 0.5) * 2 * forest.height;
  if (insideOval(forest, x, y, 0)) addScenery(i % 9 ? "🌲" : "🍄", x, y, 44);
}
// A little village.
[[820, 1450], [980, 1390], [1080, 1520], [870, 1290], [700, 1580]].forEach(([x, y], i) =>
  addScenery(["🏠", "🏡", "🏘️", "⛪", "🏠"][i], x, y, 54));
// Beach stuff.
[[-260, 700], [-250, 1050], [40, 1300], [-20, 420], [60, 650]].forEach(([x, y], i) =>
  addScenery(["🌴", "🦀", "🌴", "🐚", "⛱️"][i], x, y, 40));
// Trees and flowers everywhere else.
for (let i = 0; i < 260; i++) {
  const x = -300 + fixedRandom(i + 1000) * 3200;
  const y = 120 + fixedRandom(i + 2000) * 1950;
  if (insideOval(forest, x, y, 60) || insideOval(beach, x, y, 0)) continue;
  if (i % 3 === 0) addScenery(["🌳", "🌲", "🌳", "🪨"][i % 4], x, y, 42);
  else addScenery(["🌼", "🌷", "🌸", "🌻"][i % 4], x, y, 20);
}
scenery.sort((a, b) => a.y - b.y); // things lower down get drawn on top

// ===== GAME STATE =====
let state = "menu";   // menu, rolling, showRoll, moving, choosing, landed, gameover
let playerCount = 2;
let players = [];
let turn = 0;         // whose turn it is
let round = 1;
let starSpaces = [];  // which spaces have a star block
let diceNumber = 1;
let stepsLeft = 0;
let choice = 0;       // which way is picked at a fork
let timer = 0;        // counts seconds for animations
let message = "";
const camera = { x: 0, y: 0 };

function startGame() {
  players = [];
  for (let i = 0; i < playerCount; i++) {
    players.push({ space: 0, coins: startCoins, stars: 0, hop: 1 });
  }
  turn = 0;
  round = 1;
  starSpaces = [];
  for (let i = 0; i < starBlockCount; i++) starSpaces.push(randomStarSpot());
  state = "rolling";
  camera.x = spaces[0].x;
  camera.y = spaces[0].y;
}

// A random blue space with no star block and nobody standing on it.
function randomStarSpot() {
  let pick;
  do {
    pick = Math.floor(Math.random() * spaces.length);
  } while (spaces[pick].type !== "blue" || starSpaces.includes(pick) || players.some((p) => p.space === pick));
  return pick;
}

// After someone buys a star, that star block jumps somewhere new.
function moveStarBlock(fromSpace) {
  starSpaces[starSpaces.indexOf(fromSpace)] = randomStarSpot();
}

// ===== CONTROLS =====
// "A" means: the A button on your controller, Space or Enter, or a tap.
let keyPressed = null;  // the last key pressed this frame
let tapSpot = null;     // where a tap happened this frame
const padWasDown = [];  // so holding A doesn't count as many presses

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  keyPressed = event.key;
  if (event.key === " " || event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
canvas.addEventListener("pointerdown", (event) => {
  const box = canvas.getBoundingClientRect();
  tapSpot = {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
});

// Connected controllers, in order. Player 1 gets the first one, and so on.
function getPads() {
  return [...navigator.getGamepads()].filter((pad) => pad && pad.connected);
}

// Returns which buttons were JUST pressed on each controller: A, left or right.
function padPresses() {
  const presses = [];
  getPads().forEach((pad, i) => {
    const down = {
      A: pad.buttons[0] && pad.buttons[0].pressed,
      left: (pad.buttons[14] && pad.buttons[14].pressed) || pad.axes[0] < -0.6,
      right: (pad.buttons[15] && pad.buttons[15].pressed) || pad.axes[0] > 0.6,
    };
    const before = padWasDown[i] || {};
    presses[i] = {};
    for (const name in down) if (down[name] && !before[name]) presses[i][name] = true;
    padWasDown[i] = down;
  });
  return presses;
}

// Did this player press A? Keyboard and touch work for whoever's turn it is.
// anyPad = true lets ANY controller press it (used on menus).
function pressedA(presses, playerIndex, anyPad) {
  if (keyPressed === " " || keyPressed === "Enter" || tapSpot) return true;
  if (anyPad) return presses.some((p) => p.A);
  return presses[playerIndex] && presses[playerIndex].A;
}

// ===== UPDATE: move things =====
function update(seconds) {
  const presses = padPresses();
  timer += seconds;

  if (state === "menu") updateMenu(presses);
  else if (state === "rolling") {
    // The dice spins fast until you press A.
    diceNumber = 1 + (Math.floor(timer * 15) % diceSides);
    if (pressedA(presses, turn)) {
      diceNumber = 1 + Math.floor(Math.random() * diceSides);
      stepsLeft = diceNumber;
      state = "showRoll";
      timer = 0;
    }
  } else if (state === "showRoll") {
    if (timer > 0.7) hopOrChoose();
  } else if (state === "moving") {
    const player = players[turn];
    player.hop = Math.min(1, timer / hopTime);
    if (player.hop >= 1) {
      stepsLeft--;
      if (stepsLeft > 0) hopOrChoose();
      else land();
    }
  } else if (state === "choosing") {
    updateChoosing(presses);
  } else if (state === "landed") {
    if (timer > 1.8 || (timer > 0.4 && pressedA(presses, turn))) nextTurn();
  } else if (state === "gameover") {
    if (timer > 1 && pressedA(presses, 0, true)) state = "menu";
  }

  // The camera slides smoothly toward the player whose turn it is.
  if (players.length) {
    const spot = playerSpot(turn);
    camera.x += (spot.x - camera.x) * Math.min(1, seconds * 4);
    camera.y += (spot.y - camera.y) * Math.min(1, seconds * 4);
  }

  keyPressed = null;
  tapSpot = null;
}

function updateMenu(presses) {
  const left = keyPressed === "ArrowLeft" || presses.some((p) => p.left) || (tapSpot && tapSpot.x < 320);
  const right = keyPressed === "ArrowRight" || presses.some((p) => p.right) || (tapSpot && tapSpot.x > 640);
  if (left) playerCount = Math.max(2, playerCount - 1);
  else if (right) playerCount = Math.min(4, playerCount + 1);
  else if (keyPressed >= "2" && keyPressed <= "4") playerCount = Number(keyPressed);
  else if (pressedA(presses, 0, true)) startGame();
}

// At a fork, stop and let the player pick. Otherwise just hop.
function hopOrChoose() {
  const here = spaces[players[turn].space];
  if (here.next.length > 1) {
    state = "choosing";
    choice = 0;
  } else {
    startHop(here.next[0]);
  }
}

function updateChoosing(presses) {
  const options = spaces[players[turn].space].next;
  const pad = presses[turn] || {};
  if (keyPressed === "ArrowLeft" || keyPressed === "ArrowUp" || pad.left) choice = (choice + options.length - 1) % options.length;
  if (keyPressed === "ArrowRight" || keyPressed === "ArrowDown" || pad.right) choice = (choice + 1) % options.length;
  // Tapping right on an arrow picks that way.
  if (tapSpot) {
    const world = { x: tapSpot.x - canvas.width / 2 + camera.x, y: tapSpot.y - canvas.height / 2 + camera.y };
    options.forEach((option, i) => {
      if (Math.hypot(arrowSpot(option).x - world.x, arrowSpot(option).y - world.y) < 60) choice = i;
    });
  }
  if (pressedA(presses, turn)) startHop(options[choice]);
}

function startHop(nextSpace) {
  const player = players[turn];
  player.from = player.space;
  player.space = nextSpace;
  player.hop = 0;
  state = "moving";
  timer = 0;
}

// What happens on the space you stop on.
function land() {
  const player = players[turn];
  const space = spaces[player.space];
  if (starSpaces.includes(player.space)) {
    if (player.coins >= starCost) {
      player.coins -= starCost;
      player.stars++;
      message = "⭐ You got a STAR! The star block moves...";
      moveStarBlock(player.space);
    } else {
      message = "⭐ Star block! You need " + starCost + " coins.";
    }
  } else if (space.type === "blue") {
    player.coins += blueCoins;
    message = "+" + blueCoins + " coins!";
  } else if (space.type === "red") {
    player.coins = Math.max(0, player.coins - redCoins);
    message = "Oh no! -" + redCoins + " coins";
  } else if (space.type === "fork") {
    message = "🪧 A fork in the road! Pick a way next turn.";
  } else {
    message = "Back at the start!";
  }
  state = "landed";
  timer = 0;
}

function nextTurn() {
  turn++;
  if (turn >= players.length) {
    turn = 0;
    round++;
    if (round > rounds) {
      state = "gameover";
      timer = 0;
      return;
    }
  }
  state = "rolling";
  timer = 0;
}

// Where to draw a player. While hopping, they move in an arc between spaces.
function playerSpot(i) {
  const player = players[i];
  const to = spaces[player.space];
  // Players on the same space stand a little apart.
  const shiftX = (i - (players.length - 1) / 2) * 22;
  if (player.hop >= 1 || player.from === undefined) return { x: to.x + shiftX, y: to.y - 10, height: 0 };
  const from = spaces[player.from];
  const t = player.hop;
  const height = Math.sin(t * Math.PI) * 40; // the jump
  return {
    x: from.x + (to.x - from.x) * t + shiftX,
    y: from.y + (to.y - from.y) * t - 10 - height,
    height,
  };
}

// Where to draw the arrow that points toward a next space at a fork.
function arrowSpot(option) {
  const here = spaces[players[turn].space], there = spaces[option];
  const length = Math.hypot(there.x - here.x, there.y - here.y);
  return { x: here.x + ((there.x - here.x) / length) * 80, y: here.y + ((there.y - here.y) / length) * 80 };
}

// ===== DRAW: show things =====
function draw() {
  if (state === "menu") return drawMenu();

  // Move the whole world so the camera spot is in the middle of the screen.
  pen.save();
  pen.translate(Math.round(canvas.width / 2 - camera.x), Math.round(canvas.height / 2 - camera.y));
  drawGround();
  drawPaths();
  drawSpaces();
  drawSceneryAndSigns();
  if (state === "choosing") drawArrows();
  players.forEach((_, i) => { if (i !== turn) drawPlayer(i); });
  drawPlayer(turn); // the player whose turn it is goes on top
  if (state === "rolling" || state === "showRoll" || state === "moving" || state === "choosing") drawDice();
  pen.restore();

  drawScores();
  drawMiniMap();
  if (state === "landed") drawBanner(message);
  if (state === "rolling") drawBanner(playerEmojis[turn] + " Player " + (turn + 1) + ": press A to roll!");
  if (state === "choosing") {
    const option = spaces[players[turn].space].next[choice];
    drawBanner("◀ ▶ Pick a way:  " + spaces[option].route + "   (A to go)");
  }
  if (state === "gameover") drawGameOver();
}

function drawOval(oval, extra) {
  pen.beginPath();
  pen.ellipse(oval.x, oval.y, oval.width + extra, oval.height + extra, 0, 0, Math.PI * 2);
  pen.fill();
}

function drawGround() {
  const now = performance.now() / 1000;
  // Grass that covers everything the camera can see.
  pen.fillStyle = "#58b84f";
  pen.fillRect(camera.x - 600, camera.y - 400, 1200, 800);
  // Light and dark grass patches.
  for (let i = 0; i < 60; i++) {
    pen.fillStyle = i % 2 ? "#63c45a" : "#4fa847";
    pen.beginPath();
    pen.ellipse(-300 + fixedRandom(i + 7) * 3200, fixedRandom(i + 77) * 2100, 90, 50, 0, 0, Math.PI * 2);
    pen.fill();
  }
  // Spooky forest floor.
  pen.fillStyle = "#2f6b34";
  drawOval(forest, 40);
  pen.fillStyle = "#24572a";
  drawOval(forest, 0);
  // Beach sand, then the ocean with moving waves.
  pen.fillStyle = "#f3dd9a";
  drawOval(beach, 0);
  pen.fillRect(oceanEdge - 60, -400, 200, 3000);
  pen.fillStyle = "#2a8fd6";
  pen.fillRect(oceanEdge - 3000, -400, 3000, 3000);
  pen.strokeStyle = "rgba(255,255,255,0.6)";
  pen.lineWidth = 4;
  for (let y = -300; y < 2400; y += 70) {
    const wiggle = Math.sin(now * 2 + y) * 12;
    pen.beginPath();
    pen.moveTo(oceanEdge + wiggle, y);
    pen.quadraticCurveTo(oceanEdge - 30 + wiggle, y + 35, oceanEdge + wiggle, y + 70);
    pen.stroke();
  }
  // The lake, with ducks swimming around in circles.
  pen.fillStyle = "#3a7d3a";
  drawOval(lake, 16);
  pen.fillStyle = "#3fa3e8";
  drawOval(lake, 0);
  pen.fillStyle = "#7cc8f5";
  drawOval({ x: lake.x - 50, y: lake.y - 40, width: 90, height: 40 }, 0);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = "34px serif";
  for (let i = 0; i < 3; i++) {
    const angle = now * 0.4 + i * 2.1;
    pen.fillText(i === 2 ? "🐟" : "🦆", lake.x + Math.cos(angle) * 130, lake.y + Math.sin(angle) * 80);
  }
}

// The sandy road between spaces, with a darker edge.
function drawPaths() {
  pen.lineCap = "round";
  [["#b9925a", 44], ["#ecd59b", 32]].forEach(([color, width]) => {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    spaces.forEach((space) => {
      space.next.forEach((n) => {
        pen.beginPath();
        pen.moveTo(space.x, space.y);
        pen.lineTo(spaces[n].x, spaces[n].y);
        pen.stroke();
      });
    });
  });
}

function drawSpaces() {
  const colors = { blue: "#2f7bff", red: "#ff3b3b", start: "white", fork: "#9b59ff" };
  const symbols = { blue: "+", red: "−", start: "GO", fork: "🪧" };
  spaces.forEach((space) => {
    // Shadow, then the space, then a shiny spot on top.
    pen.fillStyle = "rgba(0,0,0,0.25)";
    pen.beginPath();
    pen.ellipse(space.x + 3, space.y + 6, 27, 22, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = colors[space.type];
    pen.beginPath();
    pen.arc(space.x, space.y, 26, 0, Math.PI * 2);
    pen.fill();
    pen.lineWidth = 4;
    pen.strokeStyle = "white";
    pen.stroke();
    pen.fillStyle = "rgba(255,255,255,0.35)";
    pen.beginPath();
    pen.ellipse(space.x - 7, space.y - 9, 10, 6, -0.5, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = space.type === "start" ? "black" : "white";
    pen.font = space.type === "fork" ? "24px serif" : "bold 24px sans-serif";
    pen.fillText(symbols[space.type], space.x, space.y + 1);
  });
}

function drawSceneryAndSigns() {
  const now = performance.now() / 1000;
  scenery.forEach((thing) => {
    pen.font = thing.size + "px serif";
    pen.fillText(thing.emoji, thing.x, thing.y);
  });
  // Ghosts float in the spooky forest. (Cartoon ghosts, they just say boo.)
  pen.font = "40px serif";
  [[1340, 700], [1740, 960], [1350, 1290]].forEach(([x, y], i) => {
    pen.globalAlpha = 0.6 + Math.sin(now * 2 + i) * 0.3;
    pen.fillText(i === 1 ? "🦇" : "👻", x, y + Math.sin(now * 1.5 + i) * 20);
  });
  pen.globalAlpha = 1;
  // Wooden signs that name the side paths.
  sidePaths.forEach((side) => {
    const [x, y] = side.sign;
    pen.font = "bold 20px sans-serif";
    const width = pen.measureText(side.name).width + 24;
    pen.fillStyle = "#6b4423";
    pen.fillRect(x - 4, y, 8, 40);
    pen.fillStyle = "#a0703f";
    pen.fillRect(x - width / 2, y - 22, width, 40);
    pen.strokeStyle = "#5a3a1c";
    pen.lineWidth = 3;
    pen.strokeRect(x - width / 2, y - 22, width, 40);
    pen.fillStyle = "white";
    pen.fillText(side.name, x, y - 1);
  });
  // The star block goes after scenery so trees never hide it.
  starSpaces.forEach((s) => drawStarBlock(spaces[s]));
}

// A golden block that bobs up and down above its space.
function drawStarBlock(space) {
  const bob = Math.sin(performance.now() / 300) * 5;
  pen.fillStyle = "gold";
  pen.strokeStyle = "darkorange";
  pen.lineWidth = 4;
  pen.fillRect(space.x - 28, space.y - 90 + bob, 56, 56);
  pen.strokeRect(space.x - 28, space.y - 90 + bob, 56, 56);
  pen.font = "34px serif";
  pen.fillText("⭐", space.x, space.y - 62 + bob);
}

// Big arrows at a fork. The picked one is gold and bounces.
function drawArrows() {
  const here = spaces[players[turn].space];
  here.next.forEach((option, i) => {
    const spot = arrowSpot(option);
    const angle = Math.atan2(spaces[option].y - here.y, spaces[option].x - here.x);
    const bounce = i === choice ? Math.sin(performance.now() / 120) * 6 : 0;
    pen.save();
    pen.translate(spot.x, spot.y);
    pen.rotate(angle);
    pen.translate(bounce, 0);
    pen.fillStyle = i === choice ? "gold" : "white";
    pen.strokeStyle = "black";
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(30, 0);
    pen.lineTo(-10, -26);
    pen.lineTo(-10, -11);
    pen.lineTo(-30, -11);
    pen.lineTo(-30, 11);
    pen.lineTo(-10, 11);
    pen.lineTo(-10, 26);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.restore();
  });
}

function drawPlayer(i) {
  const spot = playerSpot(i);
  // The shadow stays on the ground and shrinks when you jump.
  pen.fillStyle = "rgba(0,0,0,0.3)";
  pen.beginPath();
  pen.ellipse(spot.x, spot.y + spot.height + 20, 20 - spot.height / 5, 7, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = playerColors[i];
  pen.beginPath();
  pen.arc(spot.x, spot.y, 22, 0, Math.PI * 2);
  pen.fill();
  pen.lineWidth = 3;
  pen.strokeStyle = "black";
  pen.stroke();
  pen.font = "28px serif";
  pen.fillText(playerEmojis[i], spot.x, spot.y + 2);
}

// The dice floats above the player's head.
function drawDice() {
  const spot = playerSpot(turn);
  const number = state === "moving" || state === "choosing" ? stepsLeft : diceNumber;
  pen.fillStyle = "white";
  pen.strokeStyle = "black";
  pen.lineWidth = 4;
  pen.fillRect(spot.x - 30, spot.y - 110, 60, 60);
  pen.strokeRect(spot.x - 30, spot.y - 110, 60, 60);
  pen.fillStyle = "black";
  pen.font = "bold 38px sans-serif";
  pen.fillText(number, spot.x, spot.y - 78);
}

function drawScores() {
  const pads = getPads();
  const boxWidth = canvas.width / players.length;
  players.forEach((player, i) => {
    pen.fillStyle = i === turn ? "rgba(0,0,0,0.75)" : "rgba(0,0,0,0.45)";
    pen.fillRect(i * boxWidth + 4, 4, boxWidth - 8, 56);
    pen.fillStyle = playerColors[i];
    pen.fillRect(i * boxWidth + 4, 56, boxWidth - 8, 4);
    pen.fillStyle = "white";
    pen.textAlign = "left";
    pen.font = "bold 20px sans-serif";
    const pad = pads[i] ? " 🎮" : "";
    pen.fillText(playerEmojis[i] + " ⭐" + player.stars + "  🪙" + player.coins + pad, i * boxWidth + 14, 32);
  });
  pen.textAlign = "center";
  pen.font = "bold 18px sans-serif";
  pen.fillStyle = "white";
  pen.fillText("Round " + round + " / " + rounds, canvas.width / 2, canvas.height - 18);
}

// A small map of the whole board in the corner, so you can find the star.
function drawMiniMap() {
  const left = canvas.width - 200, top = 70, scale = 0.052;
  const mapX = (x) => left + (x + 450) * scale;
  const mapY = (y) => top + 10 + y * scale;
  pen.fillStyle = "rgba(0,0,0,0.55)";
  pen.fillRect(left - 6, top, 200, 126);
  pen.strokeStyle = "#ecd59b";
  pen.lineWidth = 3;
  spaces.forEach((space) => space.next.forEach((n) => {
    pen.beginPath();
    pen.moveTo(mapX(space.x), mapY(space.y));
    pen.lineTo(mapX(spaces[n].x), mapY(spaces[n].y));
    pen.stroke();
  }));
  pen.font = "16px serif";
  starSpaces.forEach((s) => pen.fillText("⭐", mapX(spaces[s].x), mapY(spaces[s].y)));
  players.forEach((player, i) => {
    pen.fillStyle = playerColors[i];
    pen.beginPath();
    pen.arc(mapX(spaces[player.space].x), mapY(spaces[player.space].y), i === turn ? 6 : 4, 0, Math.PI * 2);
    pen.fill();
  });
}

function drawBanner(text) {
  pen.fillStyle = "rgba(0,0,0,0.7)";
  pen.fillRect(0, canvas.height - 110, canvas.width, 60);
  pen.fillStyle = "white";
  pen.textAlign = "center";
  pen.font = "bold 28px sans-serif";
  pen.fillText(text, canvas.width / 2, canvas.height - 80);
}

function drawMenu() {
  pen.fillStyle = "#2a1660";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "gold";
  pen.font = "bold 72px sans-serif";
  pen.fillText("🎲 Party Dash ⭐", canvas.width / 2, 130);

  pen.fillStyle = "white";
  pen.font = "bold 40px sans-serif";
  pen.fillText("◀    " + playerCount + " players    ▶", canvas.width / 2, 280);
  pen.font = "50px serif";
  pen.fillText(playerEmojis.slice(0, playerCount).join(" "), canvas.width / 2, 350);

  pen.font = "22px sans-serif";
  const pads = getPads().length;
  pen.fillText("🎮 Controllers found: " + pads + (pads ? "" : "  (press a button on one to wake it up)"), canvas.width / 2, 440);
  pen.fillText("Left / right to pick players. Press A, Space or tap the middle to start!", canvas.width / 2, 480);
  pen.fillText("Land on the star block with " + starCost + " coins to get a ⭐. Most stars wins!", canvas.width / 2, 520);
}

function drawGameOver() {
  // Most stars wins. If stars tie, most coins wins.
  const order = players.map((p, i) => i).sort((a, b) =>
    players[b].stars - players[a].stars || players[b].coins - players[a].coins);
  const winner = order[0];
  pen.fillStyle = "rgba(20,10,50,0.9)";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.textAlign = "center";
  pen.fillStyle = "gold";
  pen.font = "bold 56px sans-serif";
  pen.fillText(playerEmojis[winner] + " Player " + (winner + 1) + " wins! 🏆", canvas.width / 2, 150);
  pen.fillStyle = "white";
  pen.font = "bold 30px sans-serif";
  order.forEach((i, place) => {
    const p = players[i];
    pen.fillText((place + 1) + ". " + playerEmojis[i] + "  ⭐ " + p.stars + "   🪙 " + p.coins, canvas.width / 2, 260 + place * 55);
  });
  pen.font = "22px sans-serif";
  pen.fillText("Press A to play again", canvas.width / 2, 530);
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
