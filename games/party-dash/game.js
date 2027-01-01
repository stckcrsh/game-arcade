// ===== SETTINGS: change these numbers and see what happens! =====
const rounds = 15;        // how many turns everyone gets before the game ends
const diceSides = 6;      // the dice rolls 1 to this number
const startCoins = 10;    // coins everyone starts with
const blueCoins = 6;      // coins you GET on a blue space
const redCoins = 3;       // coins you LOSE on a red space
const starCost = 20;      // coins a star costs when you PASS a star block (landing on it is free!)
const starBlockCount = 8; // how many star blocks are on the map at once
const hopTime = 0.28;     // seconds to hop one space (smaller = faster)
const choiceWait = 0.35;  // seconds before you can choose a card (stops accidents)
const spaceGap = 110;     // how far apart the spaces are on the map
// The characters you can pick from. Each one is built in characters3d.js.
const characters = [
  { emoji: "🐸", name: "Frog" }, { emoji: "🐱", name: "Cat" }, { emoji: "🐵", name: "Monkey" },
  { emoji: "🐧", name: "Penguin" }, { emoji: "🐰", name: "Bunny" }, { emoji: "🐻", name: "Bear" },
  { emoji: "🦊", name: "Fox" }, { emoji: "🐷", name: "Pig" },
];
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
    // Put the way that goes more to the left first, so the left card matches the left arrow.
    spaces[fromIndex].next.sort((a, b) => spaces[a].x - spaces[b].x);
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
  [2790, 1080, 45], [2850, 1240, 40], [3240, 900, 40], [3250, 1260, 45], [2780, 900, 35],
].map(([x, y, size]) => ({ x, y, width: size * 1.6, height: size }))
  .filter((pool) => !nearPath(pool.x, pool.y, pool.width + 40));

const scenery = [];
// Put one scenery thing on the map, unless it would be on the path, in the
// water, in lava, or squished into something else big.
function addScenery(emoji, x, y, size) {
  if (nearPath(x, y, size + 30) || insideOval(lake, x, y, 30) || x < oceanEdge + 30) return;
  if (lavaPools.some((pool) => insideOval(pool, x, y, 20))) return;
  if (size >= 30 && scenery.some((s) => s.size >= 30 && Math.hypot(s.x - x, s.y - y) < (s.size + size) * 0.55)) return;
  scenery.push({ emoji, x, y, size });
}
// Mountains along the top.
for (let x = -250; x < 3300; x += 210) addScenery(x % 420 ? "⛰️" : "🏔️", x, -60 + fixedRandom(x) * 30, 90);
// Lava cave: a volcano, fire, rocks, gems and spikes.
addScenery("🌋", 3260, 1420, 120);
for (let i = 0; i < 40; i++) {
  const x = lavaCave.x + (fixedRandom(i + 300) - 0.5) * 2 * lavaCave.width;
  const y = lavaCave.y + (fixedRandom(i + 800) - 0.5) * 2 * lavaCave.height;
  if (insideOval(lavaCave, x, y, 0)) addScenery(["🪨", "🔥", "spike", "💎", "spike"][i % 5], x, y, 36);
}
// A little village, with a windmill, a well, lamps and a fence.
[[820, 1450], [980, 1390], [1080, 1520], [870, 1290], [700, 1580]].forEach(([x, y], i) =>
  addScenery(["🏠", "🏡", "🏘️", "⛪", "🏠"][i], x, y, 54));
addScenery("windmill", 600, 1350, 60);
addScenery("well", 1170, 1390, 40);
[[760, 1360], [1000, 1300], [930, 1530], [1160, 1600]].forEach(([x, y]) => addScenery("lamp", x, y, 20));
for (let x = 700; x < 1160; x += 60) addScenery("fence", x, 1665, 20);
// Spooky forest: tombstones, friendly pumpkins, stumps, then lots of dark trees.
[[1400, 640], [1660, 840], [1420, 1180], [1680, 1290], [1610, 560], [1440, 1420]].forEach(([x, y], i) =>
  addScenery(i % 3 === 2 ? "pumpkin" : "grave", x, y, 32));
for (let i = 0; i < 90; i++) {
  const x = forest.x + (fixedRandom(i) - 0.5) * 2 * forest.width;
  const y = forest.y + (fixedRandom(i + 500) - 0.5) * 2 * forest.height;
  if (insideOval(forest, x, y, 0)) addScenery(i % 9 ? "🌲" : i % 2 ? "🍄" : "stump", x, y, 44);
}
// Beach stuff.
[[-260, 700], [-250, 1050], [40, 1300], [-20, 420], [60, 650]].forEach(([x, y], i) =>
  addScenery(["🌴", "🦀", "🌴", "🐚", "⛱️"][i], x, y, 40));
addScenery("castle", -30, 1420, 45);
addScenery("lighthouse", -270, 300, 50);
[[-200, 1300], [-250, 850], [-40, 980], [-260, 560]].forEach(([x, y]) => addScenery("starfish", x, y, 15));
[[-230, 1180], [30, 520]].forEach(([x, y]) => addScenery("🌴", x, y, 40));
// Trees, bushes, flowers and grass everywhere else.
for (let i = 0; i < 420; i++) {
  const x = -300 + fixedRandom(i + 1000) * 3200;
  const y = 120 + fixedRandom(i + 2000) * 1950;
  if (insideOval(forest, x, y, 60) || insideOval(beach, x, y, 0) || insideOval(lavaCave, x, y, 40)) continue;
  if (i % 4 === 0) addScenery(["🌳", "🌲", "🌳", "🪨"][(i / 4) % 4], x, y, 42);
  else if (i % 4 === 1) addScenery("bush", x, y, 30);
  else if (i % 4 === 2) addScenery(["🌼", "🌷", "🌸", "🌻"][i % 4], x, y, 20);
  else addScenery("tuft", x, y, 10);
}
scenery.sort((a, b) => a.y - b.y); // things lower down get drawn on top

// ===== GAME STATE =====
let state = "menu";   // menu, lobby, pick, rolling, showRoll, moving, choosing, buying, landed, mini, gameover
let playerCount = 2;
let players = [];
let turn = 0;         // whose turn it is
let round = 1;
let starSpaces = [];  // which spaces have a star block
let diceNumber = 1;
let stepsLeft = 0;
let choice = 0;       // which card is lit up: 0 = left, 1 = right (paths, and buying a star)
let timer = 0;        // counts seconds for animations
let message = "";
const camera = { x: 0, y: 0 };

function startGame() {
  players = [];
  for (let i = 0; i < playerCount; i++) {
    // Everyone starts on a different animal, and hasn't locked it in yet.
    players.push({ space: 0, coins: startCoins, stars: 0, hop: 1, character: i, locked: false });
  }
  turn = 0;
  round = 1;
  starSpaces = [];
  for (let i = 0; i < starBlockCount; i++) starSpaces.push(randomStarSpot());
  state = "pick"; // first everyone picks a character
  timer = 0;
  camera.x = spaces[0].x;
  camera.y = spaces[0].y;
}

// The animal emoji for a player. Before there are players, player 1 is the frog, and so on.
function emojiOf(i) {
  const p = players[i];
  return characters[p && p.character !== undefined ? p.character : i].emoji;
}

// Is this character already locked in by someone else?
function takenBy(character, me) {
  return players.some((p, i) => i !== me && p.locked && p.character === character);
}

// Move a player's choice left or right, skipping animals other players locked in.
function nudgeChoice(i, step) {
  const p = players[i];
  for (let tries = 0; tries < characters.length; tries++) {
    p.character = (p.character + step + characters.length) % characters.length;
    if (!takenBy(p.character, i)) return;
  }
}

// Everyone picks at the same time with their own controller. The keyboard
// arrows, Space and taps help whoever hasn't picked yet, one at a time.
function updatePicking(presses) {
  const helped = players.findIndex((p) => !p.locked);
  players.forEach((p, i) => {
    const pad = presses[i] || {};
    const helping = i === helped;
    const pointed = pointedAt(i, presses, helping); // tapped a card, or pressed 1 to 8
    // Changed your mind? Moving or tapping another animal unlocks you.
    if (p.locked && (pad.left || pad.right || (pointed >= 0 && !takenBy(pointed, i)))) p.locked = false;
    if (p.locked) return;
    if (pointed >= 0) {
      if (!takenBy(pointed, i)) { p.character = pointed; p.locked = true; }
      return;
    }
    if (pad.left || (helping && keysPressed.has("ArrowLeft"))) nudgeChoice(i, -1);
    if (pad.right || (helping && keysPressed.has("ArrowRight"))) nudgeChoice(i, 1);
    const pressed = pad.A || keysPressed.has(playerKeys[i]) || (helping && (keysPressed.has(" ") || keysPressed.has("Enter")));
    if (pressed && !takenBy(p.character, i)) p.locked = true;
  });
  // If someone just took the animal you're looking at, slide to a free one.
  players.forEach((p, i) => { if (!p.locked && takenBy(p.character, i)) nudgeChoice(i, 1); });
  if (!players.every((p) => p.locked)) { pickDoneAt = 0; return; }
  if (!pickDoneAt) pickDoneAt = timer;
  if (timer - pickDoneAt > 1.2) { state = "rolling"; timer = 0; pickDoneAt = 0; }
}
let pickDoneAt = 0;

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

// ----- Choosing things: paths, stars and characters -----
// Did this player point right at a choice? A tap on a card or a number key
// does that. Gives back 0 for the first choice, 1 for the second... or -1 for none.
// useKeyboard = this player may use the shared keyboard and screen right now.
function pointedAt(i, presses, useKeyboard) {
  if (presses[i] && presses[i].pick) return presses[i].pick - 1; // sent from another device
  return useKeyboard ? localPick() : -1;
}
function localPick() {
  for (const tap of taps) {
    const found = state === "pick" ? pickCardAt(tap.x, tap.y) : choiceAt(tap.x, tap.y); // screens.js
    if (found >= 0) return found;
  }
  for (let n = 1; n <= characters.length; n++) if (keysPressed.has(String(n))) return n - 1;
  return -1;
}

// Picking between cards. Left and right light one up, A takes it.
// Gives back the card you took, or -1 if you're still thinking.
function updateChoice(presses, count) {
  if (timer < choiceWait) return -1; // so a leftover press doesn't choose for you
  const pointed = pointedAt(turn, presses, true);
  if (pointed >= 0 && pointed < count) { choice = pointed; return choice; }
  const pad = presses[turn] || {};
  if (keysPressed.has("ArrowLeft") || keysPressed.has("ArrowUp") || pad.left) choice = Math.max(0, choice - 1);
  if (keysPressed.has("ArrowRight") || keysPressed.has("ArrowDown") || pad.right) choice = Math.min(count - 1, choice + 1);
  // Taps that miss the cards don't count, so you can't choose by accident.
  const confirmed = keysPressed.has(" ") || keysPressed.has("Enter") || playerPressed(turn, presses, false);
  return confirmed ? choice : -1;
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
  else if (state === "pick") updatePicking(presses);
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
      if (stepsLeft > 0) passSpace();
      else land();
    }
  } else if (state === "choosing") {
    const options = spaces[players[turn].space].next;
    const picked = updateChoice(presses, options.length);
    if (picked >= 0) startHop(options[picked]);
  } else if (state === "buying") {
    const picked = updateChoice(presses, 2);
    if (picked === 0) buyStar();
    else if (picked === 1) hopOrChoose();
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
    timer = 0;
  } else {
    startHop(here.next[0]);
  }
}

// You hopped onto this space but you still have steps left.
// If there's a star here, you can pay for it as you go by.
function passSpace() {
  const player = players[turn];
  if (!starSpaces.includes(player.space)) return hopOrChoose();
  timer = 0;
  if (player.coins >= starCost) {
    state = "buying";
    choice = 0;
  } else {
    pauseWith("⭐ You passed a star! It costs " + starCost + " coins.");
  }
}

function buyStar() {
  const player = players[turn];
  player.coins -= starCost;
  player.stars++;
  moveStarBlock(player.space);
  pauseWith("⭐ You bought a STAR! Keep going...");
}

// Show some words for a moment, then use up the rest of the steps.
function pauseWith(words) {
  message = words;
  state = "showRoll";
  timer = 0;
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
    // Landing right on it means the star is FREE.
    player.stars++;
    message = "🎯 Perfect landing! FREE STAR! ⭐";
    moveStarBlock(player.space);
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
  const now = performance.now() / 1000;
  watchScreens(now); // the animation helpers are in animate.js
  pen.clearRect(0, 0, canvas.width, canvas.height);
  drawScreen(now);
  drawWipe(now);
}

function drawScreen(now) {
  if (state === "menu") return drawMenu();
  if (state === "lobby") return drawLobby(); // that's in online.js
  if (state === "pick") return drawPicking(); // that's in screens.js
  if (state === "mini") return drawMiniGame(); // that's in minigames.js

  drawBoard3D(); // that's in board3d.js
  drawScores();
  drawMiniMap();
  if (state === "landed" || (state === "showRoll" && message)) drawBanner(message);
  // Online, only the player whose turn it is gets told to press A.
  const myTurn = !net.room || net.mySlot === turn;
  if (state === "rolling") drawBanner(emojiOf(turn) + " Player " + (turn + 1) + (myTurn ? ": press A to roll!" : " is rolling..."));
  if (state === "choosing" || state === "buying") drawChoiceCards(myTurn); // in screens.js
  drawTurnSplash(now);
  drawFlyers(now);
  if (state === "gameover") drawGameOver();
}

// The score cards, mini-map, menu and winner screen are in screens.js.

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
