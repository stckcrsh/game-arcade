// ===== SETTINGS: change these numbers and see what happens! =====
const rounds = 10;        // how many turns everyone gets before the game ends
const diceSides = 6;      // the dice rolls 1 to this number
const startCoins = 10;    // coins everyone starts with
const blueCoins = 3;      // coins you GET on a blue space
const redCoins = 3;       // coins you LOSE on a red space
const starCost = 20;      // coins a star costs at the star block
const hopTime = 0.28;     // seconds to hop one space (smaller = faster)
const spaceGap = 110;     // how far apart the spaces are on the map
const playerEmojis = ["🐸", "🐱", "🐵", "🐧"];
const playerColors = ["limegreen", "orange", "hotpink", "deepskyblue"];

// The path the board follows. Each [x, y] is a corner of the big loop.
// The map is much bigger than the screen, so the camera follows the player.
const mapCorners = [
  [300, 300], [900, 200], [1500, 350], [2100, 250], [2600, 600],
  [2350, 1100], [2700, 1500], [2150, 1850], [1500, 1650], [1000, 1900],
  [450, 1750], [250, 1250], [650, 950], [350, 650],
];

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

// Walk along the corners and drop a space every spaceGap pixels.
function makeSpaces() {
  const spaces = [];
  let leftover = 0; // distance already walked since the last space
  for (let i = 0; i < mapCorners.length; i++) {
    const [x1, y1] = mapCorners[i];
    const [x2, y2] = mapCorners[(i + 1) % mapCorners.length]; // % wraps back to the start
    const length = Math.hypot(x2 - x1, y2 - y1);
    for (let d = leftover; d < length; d += spaceGap) {
      spaces.push({ x: x1 + (x2 - x1) * (d / length), y: y1 + (y2 - y1) * (d / length) });
    }
    leftover = (leftover - length) % spaceGap;
    if (leftover < 0) leftover += spaceGap;
  }
  // Every 4th space is red, the rest are blue.
  spaces.forEach((space, i) => { space.type = i % 4 === 2 ? "red" : "blue"; });
  spaces[0].type = "start";
  return spaces;
}
const spaces = makeSpaces();

// Trees to make the map pretty. Same spots every game.
const trees = [];
for (let i = 0; i < 90; i++) {
  const x = (i * 397) % 2900, y = (i * 613) % 2100;
  const tooClose = spaces.some((s) => Math.hypot(s.x - x, s.y - y) < 80);
  if (!tooClose) trees.push({ x, y, emoji: ["🌳", "🌲", "🌴", "🍄"][i % 4] });
}

let state = "menu";   // menu, rolling, showRoll, moving, landed, gameover
let playerCount = 2;
let players = [];
let turn = 0;         // whose turn it is
let round = 1;
let starSpace = 0;    // which space has the star block
let diceNumber = 1;
let stepsLeft = 0;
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
  moveStarBlock();
  state = "rolling";
  const p = spaces[0];
  camera.x = p.x;
  camera.y = p.y;
}

// Put the star block on a random blue space that's not where anyone is standing.
function moveStarBlock() {
  let pick;
  do {
    pick = Math.floor(Math.random() * spaces.length);
  } while (spaces[pick].type !== "blue" || pick === starSpace || players.some((p) => p.space === pick));
  starSpace = pick;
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

// Returns which buttons were JUST pressed on a controller: "A", "left" or "right".
function padPresses() {
  const presses = getPads().map(() => ({}));
  getPads().forEach((pad, i) => {
    const down = {
      A: pad.buttons[0] && pad.buttons[0].pressed,
      left: (pad.buttons[14] && pad.buttons[14].pressed) || pad.axes[0] < -0.6,
      right: (pad.buttons[15] && pad.buttons[15].pressed) || pad.axes[0] > 0.6,
    };
    const before = padWasDown[i] || {};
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
    if (timer > 0.7) startHop();
  } else if (state === "moving") {
    const player = players[turn];
    player.hop = Math.min(1, timer / hopTime);
    if (player.hop >= 1) {
      stepsLeft--;
      if (stepsLeft > 0) startHop();
      else land();
    }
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

function startHop() {
  const player = players[turn];
  player.from = player.space;
  player.space = (player.space + 1) % spaces.length; // % wraps around the loop
  player.hop = 0;
  state = "moving";
  timer = 0;
}

// What happens on the space you stop on.
function land() {
  const player = players[turn];
  const space = spaces[player.space];
  if (player.space === starSpace) {
    if (player.coins >= starCost) {
      player.coins -= starCost;
      player.stars++;
      message = "⭐ You got a STAR! The star block moves...";
      moveStarBlock();
    } else {
      message = "⭐ Star block! You need " + starCost + " coins.";
    }
  } else if (space.type === "blue") {
    player.coins += blueCoins;
    message = "+" + blueCoins + " coins!";
  } else if (space.type === "red") {
    player.coins = Math.max(0, player.coins - redCoins);
    message = "Oh no! -" + redCoins + " coins";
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
  if (player.hop >= 1 || player.from === undefined) return { x: to.x + shiftX, y: to.y - 10 };
  const from = spaces[player.from];
  const t = player.hop;
  return {
    x: from.x + (to.x - from.x) * t + shiftX,
    y: from.y + (to.y - from.y) * t - 10 - Math.sin(t * Math.PI) * 40, // the jump
  };
}

// ===== DRAW: show things =====
function draw() {
  if (state === "menu") return drawMenu();

  pen.fillStyle = "#4caf50";
  pen.fillRect(0, 0, canvas.width, canvas.height);

  // Move the whole world so the camera spot is in the middle of the screen.
  pen.save();
  pen.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);
  drawBoard();
  players.forEach((_, i) => { if (i !== turn) drawPlayer(i); });
  drawPlayer(turn); // the player whose turn it is goes on top
  if (state === "rolling" || state === "showRoll" || state === "moving") drawDice();
  pen.restore();

  drawScores();
  if (state === "landed") drawBanner(message);
  if (state === "rolling") drawBanner(playerEmojis[turn] + " Player " + (turn + 1) + ": press A to roll!");
  if (state === "gameover") drawGameOver();
}

function drawBoard() {
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = "40px serif";
  trees.forEach((tree) => pen.fillText(tree.emoji, tree.x, tree.y));

  // The sandy path that connects the spaces.
  pen.strokeStyle = "#e8d29a";
  pen.lineWidth = 34;
  pen.lineJoin = "round";
  pen.beginPath();
  spaces.forEach((s, i) => (i === 0 ? pen.moveTo(s.x, s.y) : pen.lineTo(s.x, s.y)));
  pen.closePath();
  pen.stroke();

  const colors = { blue: "#2f7bff", red: "#ff3b3b", start: "white" };
  spaces.forEach((space, i) => {
    pen.fillStyle = colors[space.type];
    pen.beginPath();
    pen.arc(space.x, space.y, 26, 0, Math.PI * 2);
    pen.fill();
    pen.lineWidth = 4;
    pen.strokeStyle = "white";
    pen.stroke();
    if (space.type === "start") {
      pen.fillStyle = "black";
      pen.font = "bold 14px sans-serif";
      pen.fillText("START", space.x, space.y);
    }
    if (i === starSpace) drawStarBlock(space);
  });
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

function drawPlayer(i) {
  const spot = playerSpot(i);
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
  const number = state === "moving" ? stepsLeft : diceNumber;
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
