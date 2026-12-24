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
const playerColors = ["#32cd32", "#ffa500", "#ff69b4", "#00bfff"]; // green, orange, pink, blue
// No controller? Each player has their own key on the keyboard.
const playerKeys = ["q", "p", "z", "m"];
const miniPrizes = [10, 5, 2, 0]; // coins for 1st, 2nd, 3rd, 4th in a mini-game

// ===== THE MAP =====
// The main road is a big loop. Each [x, y] is a corner of it.
// The map is much bigger than the screen, so the camera follows the player.
const mapCorners = [
  [300, 300], [900, 200], [1500, 350], [2100, 250], [2600, 600],
  [2350, 1100], [2700, 1500], [2150, 1850], [1500, 1650], [1000, 1900],
  [450, 1750], [250, 1250], [650, 950], [350, 650],
];

// Side paths. Each one leaves the main road near "from", goes through the
// "via" spots, and joins the road again near "to".
// pattern is the order of spaces, and it repeats: B = blue, R = red, ? = lucky.
const sidePaths = [
  {
    name: "👻 Spooky Shortcut",
    from: [1500, 350], via: [[1560, 1000]], to: [1500, 1650],
    pattern: "BR", sign: [1720, 620],
  },
  {
    name: "🏖️ Treasure Beach",
    from: [250, 1250], via: [[-150, 1150], [-150, 500]], to: [600, 250],
    pattern: "B", sign: [40, 880],
  },
  {
    name: "🌋 Lava Cave",
    from: [2600, 600], via: [[3000, 800], [3100, 1300]], to: [2700, 1500],
    pattern: "?R?B", sign: [2840, 1130],
  },
];

// What can happen on a ❓ lucky space. Add your own!
const luckyEvents = [
  { text: "🎁 A present! +10 coins", act: (p) => { p.coins += 10; } },
  { text: "💸 A coin thief! -5 coins", act: (p) => { p.coins = Math.max(0, p.coins - 5); } },
  { text: "🤝 Everyone gives you 2 coins!", act: (p) => {
    players.forEach((other) => {
      const gift = Math.min(2, other.coins);
      if (other !== p) { other.coins -= gift; p.coins += gift; }
    });
  } },
  { text: "🌪️ A tornado blows you far away!", act: (p) => {
    p.space = 1 + Math.floor(Math.random() * (spaces.length - 1));
    p.from = undefined; // no hop, you just appear there
  } },
  { text: "🔄 You swap places with someone!", act: (p) => {
    const others = players.filter((other) => other !== p);
    const other = others[Math.floor(Math.random() * others.length)];
    [p.space, other.space] = [other.space, p.space];
    p.from = other.from = undefined;
  } },
  { text: "🚀 Rocket boots! Zoom 5 more spaces!", zoom: 5 },
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words and scores with this
setUp3D(); // from engine3d.js, for the 3D board behind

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
    space.type = i % 9 === 5 ? "lucky" : i % 4 === 2 ? "red" : "blue";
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
      const letter = side.pattern[i % side.pattern.length];
      spot.type = { B: "blue", R: "red", "?": "lucky" }[letter];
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
const lavaCave = { x: 2980, y: 1050, width: 280, height: 480 };

function insideOval(oval, x, y, extra) {
  const dx = (x - oval.x) / (oval.width + extra), dy = (y - oval.y) / (oval.height + extra);
  return dx * dx + dy * dy < 1;
}
function nearPath(x, y, distance) {
  return spaces.some((s) => Math.hypot(s.x - x, s.y - y) < distance);
}

// Bubbling lava pools in the cave. Any that would cover the path are left out.
const lavaPools = [
  [2860, 1000, 55], [2900, 1340, 45], [3220, 1080, 60], [3170, 720, 45], [2830, 780, 40], [3030, 1060, 35],
].map(([x, y, size]) => ({ x, y, width: size * 1.6, height: size }))
  .filter((pool) => !nearPath(pool.x, pool.y, pool.width + 40));

const scenery = [];
function addScenery(emoji, x, y, size) {
  if (nearPath(x, y, size + 30) || insideOval(lake, x, y, 30) || x < oceanEdge + 30) return;
  if (lavaPools.some((pool) => insideOval(pool, x, y, 20))) return;
  scenery.push({ emoji, x, y, size });
}
// Mountains along the top.
for (let x = -250; x < 3300; x += 210) addScenery(x % 420 ? "⛰️" : "🏔️", x, -60 + fixedRandom(x) * 30, 90);
// Lava cave: a volcano, fire and rocks.
addScenery("🌋", 3260, 1420, 120);
for (let i = 0; i < 26; i++) {
  const x = lavaCave.x + (fixedRandom(i + 300) - 0.5) * 2 * lavaCave.width;
  const y = lavaCave.y + (fixedRandom(i + 800) - 0.5) * 2 * lavaCave.height;
  if (insideOval(lavaCave, x, y, 0)) addScenery(["🪨", "🔥", "🪨", "💎"][i % 4], x, y, 36);
}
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
  if (insideOval(forest, x, y, 60) || insideOval(beach, x, y, 0) || insideOval(lavaCave, x, y, 40)) continue;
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
// Everything pressed this frame. Lists, so two players can press at the same time.
const keysPressed = new Set();
let taps = [];
const padWasDown = [];  // so holding A doesn't count as many presses

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.target.tagName === "INPUT") return; // typing a room code isn't playing
  keysPressed.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  if (event.key === " " || event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
canvas.addEventListener("pointerdown", (event) => {
  const box = canvas.getBoundingClientRect();
  taps.push({
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  });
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

// Did this player press A? On the board, Space, Enter and taps work for
// whoever's turn it is. anyPad = true lets ANY controller press it (for menus).
function pressedA(presses, playerIndex, anyPad) {
  if (keysPressed.has(" ") || keysPressed.has("Enter") || taps.length) return true;
  if (anyPad) return presses.some((p) => p.A);
  return playerPressed(playerIndex, presses, false);
}

// Did THIS player press their own button? Their controller's A, their own key,
// or (in mini-games) a tap on their part of the screen.
function playerPressed(i, presses, useTaps) {
  if (presses[i] && presses[i].A) return true;
  if (keysPressed.has(playerKeys[i])) return true;
  const width = canvas.width / players.length;
  return useTaps && taps.some((tap) => tap.x >= i * width && tap.x < (i + 1) * width);
}

// ===== UPDATE: move things =====
function update(seconds) {
  let presses = padPresses();
  // Online, the host gathers every device's buttons (online.js).
  // A guest doesn't run the rules: it just shows what the host sends.
  if (net.room) presses = onlinePresses(presses, seconds);
  if (!presses) guestSmooth(seconds);
  else runRules(seconds, presses);

  // The camera slides smoothly toward the player whose turn it is.
  if (players.length) {
    const spot = playerSpot(turn);
    camera.x += (spot.x - camera.x) * Math.min(1, seconds * 4);
    camera.y += (spot.y - camera.y) * Math.min(1, seconds * 4);
  }

  keysPressed.clear();
  taps = [];
}

function runRules(seconds, presses) {
  timer += seconds;
  if (state === "menu") updateMenu(presses);
  else if (state === "lobby") {
    if (presses[0] && presses[0].A && net.peers.length > 0) startOnlineGame();
  } else if (state === "rolling") {
    // The dice spins fast until you press A.
    diceNumber = 1 + (Math.floor(timer * 15) % diceSides);
    if (pressedA(presses, turn)) {
      diceNumber = 1 + Math.floor(Math.random() * diceSides);
      stepsLeft = diceNumber;
      message = "";
      state = "showRoll";
      timer = 0;
    }
  } else if (state === "showRoll") {
    if (timer > (message ? 1.5 : 0.7)) hopOrChoose();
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
    if (timer > 2.2 || (timer > 0.4 && pressedA(presses, turn))) nextTurn();
  } else if (state === "mini") {
    updateMiniGame(seconds, presses);
  } else if (state === "gameover") {
    if (timer > 1 && pressedA(presses, 0, true)) state = net.room ? "lobby" : "menu";
  }
}

function updateMenu(presses) {
  const left = keysPressed.has("ArrowLeft") || presses.some((p) => p.left) || taps.some((t) => t.x < 320);
  const right = keysPressed.has("ArrowRight") || presses.some((p) => p.right) || taps.some((t) => t.x > 640);
  if (left) playerCount = Math.max(2, playerCount - 1);
  else if (right) playerCount = Math.min(4, playerCount + 1);
  else if (keysPressed.has("2") || keysPressed.has("3") || keysPressed.has("4")) {
    playerCount = keysPressed.has("2") ? 2 : keysPressed.has("3") ? 3 : 4;
  } else if (pressedA(presses, 0, true)) startGame();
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
  if (keysPressed.has("ArrowLeft") || keysPressed.has("ArrowUp") || pad.left) choice = (choice + options.length - 1) % options.length;
  if (keysPressed.has("ArrowRight") || keysPressed.has("ArrowDown") || pad.right) choice = (choice + 1) % options.length;
  // Tapping right on an arrow picks that way.
  // In 3D we find where each arrow shows up on the flat screen.
  taps.forEach((tap) => {
    options.forEach((option, i) => {
      const spot = arrowSpot(option);
      const onScreen = toScreen(spot.x / unit3D, 0.5, spot.y / unit3D);
      if (onScreen && Math.hypot(onScreen.x - tap.x, onScreen.y - tap.y) < 70) choice = i;
    });
  });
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
  } else if (space.type === "lucky") {
    // Pick a random thing from the luckyEvents list at the top.
    const event = luckyEvents[Math.floor(Math.random() * luckyEvents.length)];
    message = "❓ " + event.text;
    if (event.zoom) {
      // Rocket boots: move again, like a free extra roll.
      stepsLeft = diceNumber = event.zoom;
      state = "showRoll";
      timer = 0;
      return;
    }
    event.act(player);
  } else if (space.type === "fork") {
    message = "🪧 A fork in the road! Pick a way next turn.";
  } else {
    message = "Back at the start!";
  }
  state = "landed";
  timer = 0;
}

// When everyone has had a turn, it's mini-game time!
function nextTurn() {
  turn++;
  if (turn >= players.length) {
    turn = 0;
    startMiniGame();
    return;
  }
  state = "rolling";
  timer = 0;
}

// After the mini-game, start the next round (or end the game).
function nextRound() {
  round++;
  timer = 0;
  state = round > rounds ? "gameover" : "rolling";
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
// The 3D board is drawn on the back canvas (board3d.js). This canvas sits on
// top, see-through, for the scores, mini-map and messages.
function draw() {
  pen.clearRect(0, 0, canvas.width, canvas.height);
  if (state === "menu") return drawMenu();
  if (state === "lobby") return drawLobby(); // that's in online.js
  if (state === "mini") return drawMiniGame(); // that's in minigames.js

  drawBoard3D(); // that's in board3d.js
  drawScores();
  drawMiniMap();
  if (state === "landed" || (state === "showRoll" && message)) drawBanner(message);
  // Online, only the player whose turn it is gets told to press A.
  const myTurn = !net.room || net.mySlot === turn;
  if (state === "rolling") drawBanner(playerEmojis[turn] + " Player " + (turn + 1) + (myTurn ? ": press A to roll!" : " is rolling..."));
  if (state === "choosing") {
    const option = spaces[players[turn].space].next[choice];
    drawBanner("◀ ▶ Pick a way:  " + spaces[option].route + "   (A to go)");
  }
  if (state === "gameover") drawGameOver();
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
    const pad = net.room ? (i === net.mySlot ? " 👈 you" : "") : pads[i] ? " 🎮" : "";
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
  pen.fillText("Land on a star block with " + starCost + " coins to get a ⭐. Most stars wins!", canvas.width / 2, 520);
  pen.fillText("No controller? Players use the keys " + playerKeys.slice(0, playerCount).join(" ").toUpperCase() + ".", canvas.width / 2, 560);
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
// The loop starts at the end of online.js, the last file, so every file is loaded first.
