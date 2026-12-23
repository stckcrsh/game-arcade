// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = true;       // 🎄 Santa hats, tree lights, presents and a Christmas tree! Set to false after Christmas
const playerSpeed = 300;      // how far the dancer walks in one second
const hairColor = "#5a3214";   // try "gold", "black" or "purple"
const skinColor = "#f1c27d";
const shirtColor = "hotpink";
const pantsColor = "#4b2a8a";
const shoeColor = "white";
const pointsPerKick = 1;      // points you get each time you kick a tree
const moneyPerPoint = 1;      // how many dollars one point sells for at the shelter
const studioPieceCost = 10;   // dollars for each piece of the dance studio
const kickTime = 0.3;         // seconds one kick lasts
const moveTime = 0.7;         // seconds a special move (spin, jump, disco) lasts
const jumpHeight = 90;        // how high the jump move goes

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
const groundY = 420;                 // where the ground starts

// facing: 1 = right, -1 = left
const player = {
  x: 200, facing: 1, kickTimer: 0, walkTime: 0, move: null, moveTimer: 0,
  colors: { hair: hairColor, skin: skinColor, shirt: shirtColor, pants: pantsColor, shoes: shoeColor },
};
let points = 0;
let money = 0;
let level = 1;
let piecesBuilt = 0;     // the studio has 4 pieces: floor, walls, roof, sign
let buildWait = 0;       // a short pause so pieces get built one at a time
let scene = "outside";   // "outside" or "inside" the studio
let discoSpin = 0;       // how far the disco ball lights have turned
let message = "Kick the trees to get points!";
let messageTimer = 4;
const popups = [];       // little floating words like "+1"

const shelter = { x: 170 };
const studio = { x: 710 };
const trees = [{ x: 290, shake: 0 }, { x: 400, shake: 0 }, { x: 500, shake: 0 }];

// ===== SEASON: whatever season it is in real life, it is in the game =====
function findSeason() {
  const month = new Date().getMonth(); // 0 = January, 11 = December
  if (month === 11 || month <= 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "fall";
}
const seasonLooks = {
  winter: { sky: "#9fb8d8", ground: "#f4f8ff", leaves: "#e8f2ff", falling: "white" },
  spring: { sky: "#bfe3ff", ground: "#7ccf6b", leaves: "#ffb7d5", falling: "#ffc8de" },
  summer: { sky: "#6ec6ff", ground: "#4caf50", leaves: "#2e8b3a", falling: null },
  fall:   { sky: "#f5c58a", ground: "#9c7a3c", leaves: "#e8792b", falling: "#d9541e" },
};
const season = findSeason();
const look = seasonLooks[season];
// At Christmas the trees turn green, like Christmas trees, even with snow on the ground.
if (christmas) look.leaves = "#2f7a3e";

// Snowflakes, petals or leaves drifting down.
const flakes = [];
for (let i = 0; i < 40; i++) {
  flakes.push({ x: Math.random() * canvas.width, y: Math.random() * groundY });
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing
let lastTapTime = 0;

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll the page
  if (event.repeat) return; // holding a key down only does a move once
  if (menuOpen()) { menuKey(event.key); return; } // see tricks.js
  if (scene !== "battle" && (event.key === "b" || event.key === "i")) { openMenu("bag"); return; }
  // In a battle, the arrow keys work too: left, down, up, right = the 4 buttons.
  const lane = ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"].indexOf(event.key);
  if (scene === "battle" && lane >= 0) doMove(danceMoves[lane].name);
  // Each dance move has its own key.
  for (const move of danceMoves) {
    const key = event.key.toLowerCase();
    if (key === move.key || key === move.altKey) { doMove(move.name); event.preventDefault(); }
  }
});
window.addEventListener("keyup", (event) => { keysDown[event.key] = false; });
window.addEventListener("blur", () => {
  fingersDown = 0;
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
// ===== DANCE MOVES =====
// The 4 buttons. Each has a key (or 1-4) and shows one trick from your bag (see tricks.js).
const danceMoves = [
  { name: "kick",  key: " ", altKey: "1", button: "🦵", x: 520, battleX: 300 },
  { name: "spin",  key: "s", altKey: "2", button: "🌀", x: 590, battleX: 367 },
  { name: "jump",  key: "j", altKey: "3", button: "⬆️", x: 660, battleX: 433 },
  { name: "disco", key: "d", altKey: "4", button: "🕺", x: 730, battleX: 500 },
];
const buttonY = 472;
const buttonSize = 24;

function busyDancing() {
  return player.kickTimer > 0 || player.moveTimer > 0;
}

function doMove(name) {
  if (scene === "battle") { battleMove(name); return; } // see battle.js
  if (scene === "inside") teachMove(name); // see teach.js
  const combo = checkCombo(name); // two moves at the same time? see combos.js
  if (combo) { doCombo(combo); return; }
  if (name === "kick") { kick(); return; }
  if (busyDancing()) return;
  player.move = name;
  player.moveTimer = moveTime;
  player.moveLength = moveTime;
  addPopup(name.toUpperCase() + "!", player.x, groundY - 150, "white");
}

// Which move button (if any) is at this spot?
function buttonAt(spot) {
  for (const move of danceMoves) {
    if (Math.hypot(spot.x - buttonX(move), spot.y - buttonY) < buttonSize + 6) return move;
  }
  return null;
}

// In a battle, the buttons move to the middle, under the falling notes.
function buttonX(move) {
  return scene === "battle" ? move.battleX : move.x;
}

let fingersDown = 0; // how many fingers are touching the screen right now

canvas.addEventListener("pointerdown", (event) => {
  fingersDown += 1;
  const spot = findSpot(event);
  if (menuOpen()) { menuTap(spot); return; } // see tricks.js
  if (scene !== "battle" && isInside(spot, bagButton)) { openMenu("bag"); return; }
  if (scene === "outside" && Math.abs(spot.x - trickShop.x) < 50 && spot.y > groundY - 140 && spot.y < groundY) {
    openMenu("shop");
    return;
  }
  const button = buttonAt(spot);
  if (button) { doMove(button.name); return; }

  if (scene === "battle") { battleTap(); return; } // no walking in a battle
  if (scene === "inside" && tapKid(spot)) return; // see teach.js

  // Her phone idea: two fingers at the same time does a move.
  if (fingersDown === 2) { doMove("spin"); touchSpot = null; return; }

  // Tapping the rival starts a battle.
  if (scene === "outside" && Math.abs(spot.x - rival.x) < 40 && spot.y > groundY - 130 && spot.y < groundY) {
    startBattle();
    return;
  }

  // Tapping twice really fast is a kick (her phone idea!).
  const now = performance.now();
  if (now - lastTapTime < 300) {
    kick();
    touchSpot = null;
  } else {
    touchSpot = findSpot(event);
    // Tapping the finished studio walks you inside.
    if (scene === "outside" && studioDone() && Math.abs(touchSpot.x - studio.x) < 80 && touchSpot.y > groundY - 160) {
      enterStudio();
      touchSpot = null;
    }
  }
  lastTapTime = now;
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
function fingerUp() {
  fingersDown = Math.max(0, fingersDown - 1);
  touchSpot = null;
}
window.addEventListener("pointerup", fingerUp);
window.addEventListener("pointercancel", fingerUp);

// ===== ACTIONS =====
function say(text) {
  message = text;
  messageTimer = 2.5;
}

// size is how big the words are. color "rainbow" makes them change color.
function addPopup(text, x, y, color, size = 22) {
  popups.push({ text, x, y, color, size, life: size > 22 ? 1.6 : 1 });
}

function kick() {
  if (busyDancing()) return; // still finishing the last move
  player.kickTimer = kickTime;
  if (scene !== "outside") return; // no trees inside the studio
  for (const tree of trees) {
    if (Math.abs(tree.x - player.x) < 70) {
      tree.shake = 0.3;
      points += pointsPerKick;
      addPopup("+" + pointsPerKick, tree.x, groundY - 150, "gold");
    }
  }
}

// Stand in the shelter to sell all your points for money.
function sellPoints() {
  if (points === 0) return;
  const earned = points * moneyPerPoint;
  money += earned;
  points = 0;
  addPopup("Sold! +$" + earned, shelter.x, groundY - 120, "lime");
}

// Stand on the studio lot to spend money, one piece at a time.
function buildStudio() {
  if (buildWait > 0) return;
  if (money < studioPieceCost) {
    if (messageTimer <= 0) say("Each piece costs $" + studioPieceCost);
    return;
  }
  money -= studioPieceCost;
  piecesBuilt += 1;
  buildWait = 0.6;
  addPopup("-$" + studioPieceCost, studio.x, groundY - 160, "tomato");
  if (studioDone()) {
    level += 1;
    say("Studio done! Level " + level + "! Press ↑ or tap it to go in.");
  }
}

function studioDone() {
  return piecesBuilt === 4;
}

function enterStudio() {
  scene = "inside";
  player.x = 110; // just inside the door
  say("Teach the kids to earn money!");
}

function leaveStudio() {
  scene = "outside";
  player.x = studio.x - 80; // just outside, so you don't walk right back in
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function updatePopups(seconds) {
  for (const popup of popups) { popup.y -= 40 * seconds; popup.life -= seconds; }
  // Remove the ones that have faded away (going backwards, so removing doesn't skip any).
  for (let i = popups.length - 1; i >= 0; i--) {
    if (popups[i].life <= 0) popups.splice(i, 1);
  }
}

function update(seconds) {
  messageTimer -= seconds;
  updatePopups(seconds);
  if (menuOpen()) return; // the world waits while the shop or bag is open
  if (scene === "battle") { updateBattle(seconds); return; } // see battle.js

  const step = playerSpeed * seconds;
  let move = 0;
  if (keysDown.ArrowLeft) move -= step;
  if (keysDown.ArrowRight) move += step;
  if (touchSpot) move += keepBetween(touchSpot.x - player.x, -step, step);
  if (move !== 0) { player.facing = Math.sign(move); player.walkTime += seconds; }
  player.x = keepBetween(player.x + move, 30, canvas.width - 30);

  player.kickTimer -= seconds;
  player.moveTimer -= seconds;
  updateRivalOutside(seconds); // see battle.js
  for (const tree of trees) tree.shake -= seconds;

  buildWait -= seconds;
  discoSpin += seconds;

  if (scene === "outside") {
    if (Math.abs(player.x - shelter.x) < 50) sellPoints();
    const atStudio = Math.abs(player.x - studio.x) < 60;
    if (atStudio && !studioDone()) buildStudio();
    if (atStudio && studioDone() && keysDown.ArrowUp) enterStudio();
    if (Math.abs(player.x - rival.x) < 35 && keysDown.ArrowUp) startBattle();
    if (Math.abs(player.x - trickShop.x) < 40 && keysDown.ArrowUp) { keysDown.ArrowUp = false; openMenu("shop"); }
  } else {
    updateKids(seconds); // see teach.js
    // Walk out the door on the left to leave.
    if (player.x <= 40) leaveStudio();
  }

  for (const flake of flakes) {
    flake.y += 40 * seconds;
    flake.x += Math.sin(flake.y / 30) * 0.5;
    if (flake.y > groundY) { flake.y = 0; flake.x = Math.random() * canvas.width; }
  }
}

// ===== DRAW: show things =====
function drawTree(tree) {
  const wiggle = tree.shake > 0 ? Math.sin(tree.shake * 60) * 6 : 0;
  pen.fillStyle = "#6b4226";
  pen.fillRect(tree.x - 10, groundY - 90, 20, 90);
  pen.fillStyle = look.leaves;
  pen.beginPath();
  pen.arc(tree.x + wiggle, groundY - 120, 50, 0, Math.PI * 2);
  pen.fill();
}

function drawTrickShopFlat() {
  const x = trickShop.x;
  pen.fillStyle = "#ff8fc8";
  pen.fillRect(x - 40, groundY - 90, 80, 90);
  pen.fillStyle = "#9b30ff";
  pen.fillRect(x - 45, groundY - 100, 90, 14);
  pen.fillStyle = "white";
  pen.font = "bold 12px system-ui";
  pen.textAlign = "center";
  pen.fillText("TRICK SHOP", x, groundY - 60);
}

function drawShelter() {
  const x = shelter.x;
  pen.fillStyle = "#8d5a3b";
  pen.fillRect(x - 50, groundY - 80, 100, 80);
  pen.fillStyle = "#5a3522";
  pen.beginPath();
  pen.moveTo(x - 60, groundY - 80);
  pen.lineTo(x, groundY - 130);
  pen.lineTo(x + 60, groundY - 80);
  pen.fill();
  pen.fillStyle = "#3b2416";
  pen.fillRect(x - 15, groundY - 45, 30, 45); // door
  pen.fillStyle = "white";
  pen.font = "bold 14px system-ui";
  pen.textAlign = "center";
  pen.fillText("SHELTER", x, groundY - 58);
}

function drawStudio() {
  const x = studio.x;
  if (piecesBuilt === 0) {
    // An empty lot with a sign.
    pen.strokeStyle = "#555";
    pen.setLineDash([8, 6]);
    pen.strokeRect(x - 70, groundY - 110, 140, 110);
    pen.setLineDash([]);
  }
  if (piecesBuilt >= 1) { pen.fillStyle = "#c9a26b"; pen.fillRect(x - 75, groundY - 12, 150, 12); } // floor
  if (piecesBuilt >= 2) { pen.fillStyle = "#b388ff"; pen.fillRect(x - 70, groundY - 110, 140, 98); } // walls
  if (piecesBuilt >= 3) { // roof
    pen.fillStyle = "#6a1b9a";
    pen.beginPath();
    pen.moveTo(x - 85, groundY - 110);
    pen.lineTo(x, groundY - 160);
    pen.lineTo(x + 85, groundY - 110);
    pen.fill();
  }
  if (piecesBuilt >= 4) { // sign
    pen.fillStyle = "gold";
    pen.fillRect(x - 60, groundY - 95, 120, 26);
    pen.fillStyle = "#6a1b9a";
    pen.font = "bold 14px system-ui";
    pen.textAlign = "center";
    pen.fillText("DANCE STUDIO", x, groundY - 77);
    pen.fillStyle = "#3b2416";
    pen.fillRect(x - 15, groundY - 55, 30, 55); // door
  }
  pen.fillStyle = "#222";
  pen.font = "13px system-ui";
  pen.textAlign = "center";
  const label = studioDone() ? "Press ↑ or tap to go in" : "Studio " + piecesBuilt + "/4  ($" + studioPieceCost + " each)";
  pen.fillText(label, x, groundY + 22);
}

// Draws one limb (arm or leg) as a thick rounded line.
function drawLimb(fromX, fromY, toX, toY, color, width) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.beginPath();
  pen.moveTo(fromX, fromY);
  pen.lineTo(toX, toY);
  pen.stroke();
}

function drawStar(x, y, size, color) {
  pen.fillStyle = color;
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? size : size / 2.3;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    pen.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  pen.fill();
}

// Works out what a dancer's body is doing right now. Used by the flat and the 3D dancers.
// A combo (see combos.js) mixes two moves: the legs from one and the arms from the other.
function readPose(d) {
  const pose = d.moveTimer > 0 ? d.move : null;
  const combo = pose !== null && typeof pose === "object" ? pose : null;
  return {
    pose,
    combo,
    legs: combo ? combo.legs : pose,
    arms: combo ? combo.arms : pose,
    lifting: pose === "jump" || (combo !== null && combo.lift === true),
    spinning: pose === "spin" || (combo !== null && combo.spin === true),
    progress: pose ? 1 - d.moveTimer / (d.moveLength || moveTime) : 0, // 0 at the start, 1 at the end
  };
}

// Draws any dancer: you, or the rival in a battle.
function drawDancer(d) {
  // Which special move is she doing, and how far through it is she (0 to 1)?
  const { pose, combo, legs, arms, lifting, spinning, progress } = readPose(d);
  const sway = arms === "disco" ? Math.sin(progress * Math.PI * 6) * 6 : 0; // hips wiggle
  const x = d.x + sway;
  const f = d.facing;

  pen.save(); // remember the normal drawing, so the moves below can be undone at the end
  if (lifting) pen.translate(0, -Math.sin(progress * Math.PI) * jumpHeight);
  if (spinning) {
    // Squishing her sideways, then flipping her, looks like she is turning around.
    pen.translate(x, 0);
    pen.scale(Math.cos(progress * Math.PI * 4) || 0.01, 1);
    pen.translate(-x, 0);
  }
  const bounce = Math.abs(Math.sin(d.walkTime * 10)) * 3; // little hop while walking
  const swing = Math.sin(d.walkTime * 10) * 14;           // legs and arms swing
  const hips = groundY - 46 - bounce;
  const shoulders = hips - 44;
  const kicking = d.kickTimer > 0 || legs === "kick";

  // Legs (pants) and shoes. The back leg is drawn first so it looks behind.
  let frontFoot, backFoot;
  if (kicking) {
    frontFoot = { x: x + f * 50, y: hips - 14 };
    backFoot = { x: x - f * 8, y: groundY - 6 };
  } else if (legs === "jump") { // knees tucked up
    frontFoot = { x: x + f * 16, y: hips + 16 };
    backFoot = { x: x - f * 10, y: hips + 20 };
  } else if (legs === "spin") { // feet together
    frontFoot = { x: x + 4, y: groundY - 6 };
    backFoot = { x: x - 4, y: groundY - 6 };
  } else if (legs === "disco") { // wide stance
    frontFoot = { x: x + f * 18, y: groundY - 6 };
    backFoot = { x: x - f * 12, y: groundY - 6 };
  } else {
    frontFoot = { x: x + swing, y: groundY - 6 };
    backFoot = { x: x - swing, y: groundY - 6 };
  }
  drawLimb(x, hips, backFoot.x, backFoot.y, d.colors.pants, 11);
  drawLimb(x, hips, frontFoot.x, frontFoot.y, d.colors.pants, 11);
  pen.fillStyle = d.colors.shoes;
  for (const foot of [backFoot, frontFoot]) {
    pen.beginPath();
    pen.ellipse(foot.x + f * 5, foot.y + 2, 10, 6, 0, 0, Math.PI * 2);
    pen.fill();
  }

  // Back arm, then body, then front arm.
  let backHand = { x: x - f * 14 + swing, y: hips - 2 };
  let frontHand = { x: x + f * 16 - swing, y: hips - 2 };
  if (kicking && combo === null) { // in a combo, the arms come from the other move
    backHand = { x: x - f * 30, y: shoulders - 18 };
    frontHand = { x: x + f * 30, y: shoulders - 22 };
  } else if (arms === "jump") { // both arms up high
    backHand = { x: x - f * 14, y: shoulders - 36 };
    frontHand = { x: x + f * 18, y: shoulders - 36 };
  } else if (arms === "spin") { // arms straight out
    backHand = { x: x - 36, y: shoulders + 4 };
    frontHand = { x: x + 36, y: shoulders + 4 };
  } else if (arms === "disco") { // point up to the sky, other hand points down
    frontHand = { x: x + f * 32, y: shoulders - 40 };
    backHand = { x: x - f * 30, y: hips + 8 };
  }
  drawLimb(x, shoulders + 6, backHand.x, backHand.y, d.colors.skin, 8);

  // Shirt with a star on it.
  pen.fillStyle = d.colors.shirt;
  pen.beginPath();
  pen.roundRect(x - 15, shoulders, 30, hips - shoulders + 4, 8);
  pen.fill();
  drawStar(x, shoulders + 20, 8, "gold");

  drawLimb(x, shoulders + 6, frontHand.x, frontHand.y, d.colors.skin, 8);
  pen.fillStyle = d.colors.skin;
  for (const hand of [backHand, frontHand]) {
    pen.beginPath();
    pen.arc(hand.x, hand.y, 5, 0, Math.PI * 2);
    pen.fill();
  }

  // Head.
  const headY = shoulders - 18;
  pen.fillStyle = d.colors.skin;
  pen.beginPath();
  pen.arc(x, headY, 16, 0, Math.PI * 2);
  pen.fill();

  // Hair on top and a ponytail that swings behind.
  pen.fillStyle = d.colors.hair;
  pen.beginPath();
  pen.arc(x, headY - 3, 17, Math.PI, Math.PI * 2);
  pen.fill();
  pen.beginPath();
  pen.ellipse(x - f * 20, headY + 2 + swing / 4, 7, 15, -f * 0.5, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "hotpink"; // hair bow
  pen.beginPath();
  pen.arc(x - f * 15, headY - 10, 5, 0, Math.PI * 2);
  pen.fill();

  // Face: eye, smile, blush. It looks the way she is facing.
  pen.fillStyle = "#222";
  pen.beginPath();
  pen.arc(x + f * 7, headY, 2.5, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = "#222";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(x + f * 6, headY + 5, 5, 0.2, Math.PI - 0.2);
  pen.stroke();
  pen.fillStyle = "rgba(255, 100, 150, 0.5)";
  pen.beginPath();
  pen.arc(x + f * 11, headY + 5, 3, 0, Math.PI * 2);
  pen.fill();

  // Sparkles when kicking.
  if (kicking) {
    drawStar(frontFoot.x + f * 12, frontFoot.y - 10, 7, "white");
    drawStar(frontFoot.x + f * 4, frontFoot.y + 12, 5, "gold");
  }
  if (arms === "disco") drawStar(frontHand.x + f * 6, frontHand.y - 8, 7, "gold");
  pen.restore(); // undo the jump lift and the spin squish

  // Sparkles around her during spin and jump. Combos get a big rainbow ring of stars.
  if (spinning || lifting || combo) {
    const lift = lifting ? Math.sin(progress * Math.PI) * jumpHeight : 0;
    const starCount = combo ? 8 : 4;
    const ringSize = combo ? 60 : 45;
    const rainbow = ["red", "orange", "gold", "lime", "deepskyblue", "violet", "white", "hotpink"];
    for (let i = 0; i < starCount; i++) {
      const angle = progress * 8 + (i * Math.PI * 2) / starCount;
      const color = combo ? rainbow[i] : (i % 2 ? "white" : "gold");
      drawStar(x + Math.cos(angle) * ringSize, hips - 30 - lift + Math.sin(angle) * ringSize, combo ? 7 : 5, color);
    }
  }
}

// Round buttons on the ground: tap them to dance on a phone or iPad.
function drawMoveButtons() {
  pen.textAlign = "center";
  pen.font = "24px system-ui";
  for (const move of danceMoves) {
    const inCombo = player.move !== null && typeof player.move === "object" && player.move.moves.includes(move.name);
    const pressed = player.moveTimer > 0 && (move.name === player.move || inCombo) || move.name === "kick" && player.kickTimer > 0;
    pen.fillStyle = pressed ? "gold" : "rgba(255, 255, 255, 0.85)";
    pen.strokeStyle = "#6a1b9a";
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(buttonX(move), buttonY, buttonSize, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    pen.fillText(move.button, buttonX(move), buttonY + 9);
  }
}

// Dark words outside, light words on the dark studio wall and battle stage.
function textColor() {
  return scene === "outside" ? "#222" : "white";
}

function drawWords() {
  pen.textAlign = "left";
  pen.fillStyle = textColor();
  pen.font = "bold 20px system-ui";
  pen.fillText("Points: " + points + "    Money: $" + money + "    Level: " + level, 16, 32);
  pen.textAlign = "right";
  pen.fillText(christmas ? "🎄 MERRY CHRISTMAS" : season.toUpperCase(), canvas.width - 16, 32);
  drawPopupsAndMessage();
}

// Floating words like "+1", and the message near the top.
function drawPopupsAndMessage() {
  pen.textAlign = "center";
  for (const popup of popups) {
    pen.globalAlpha = Math.min(1, Math.max(0, popup.life));
    // Rainbow words change color all the time.
    const hue = Math.floor(performance.now() / 3) % 360;
    pen.fillStyle = popup.color === "rainbow" ? "hsl(" + hue + ", 100%, 60%)" : popup.color;
    pen.font = "bold " + popup.size + "px system-ui";
    // Keep long words from going off the edge of the screen.
    const half = pen.measureText(popup.text).width / 2;
    const x = keepBetween(popup.x, half + 8, canvas.width - half - 8);
    if (popup.color === "rainbow") {
      pen.strokeStyle = "#222";
      pen.lineWidth = 5;
      pen.strokeText(popup.text, x, popup.y);
    }
    pen.fillText(popup.text, x, popup.y);
  }
  pen.globalAlpha = 1;

  if (messageTimer > 0) {
    pen.fillStyle = textColor();
    pen.font = "bold 24px system-ui";
    pen.fillText(message, canvas.width / 2, 80);
  }
}

// ===== INSIDE THE STUDIO =====
const floorColors = ["#ff4fa3", "#4fc3ff", "#ffe04f", "#7dff6a", "#c77dff"];

function drawInside() {
  // Back wall.
  pen.fillStyle = "#3a1a5e";
  pen.fillRect(0, 0, canvas.width, groundY);

  // Big mirror, like a real dance studio.
  pen.fillStyle = "#cfe8ff";
  pen.fillRect(220, 140, 520, 200);
  pen.fillStyle = "rgba(255, 255, 255, 0.5)";
  pen.fillRect(260, 150, 30, 180);
  pen.strokeStyle = "silver";
  pen.lineWidth = 6;
  pen.strokeRect(220, 140, 520, 200);
  pen.fillStyle = "#8b5a2b"; // ballet bar
  pen.fillRect(220, 360, 520, 8);

  // Light-up dance floor. The tile you stand on glows brighter.
  const tileSize = 80;
  for (let col = 0; col * tileSize < canvas.width; col++) {
    const color = floorColors[(col + Math.floor(discoSpin * 2)) % floorColors.length];
    const under = Math.floor(player.x / tileSize) === col;
    pen.fillStyle = color;
    pen.globalAlpha = under || busyDancing() ? 1 : 0.55;
    pen.fillRect(col * tileSize, groundY, tileSize - 3, canvas.height - groundY);
  }
  pen.globalAlpha = 1;

  // Exit door on the left.
  pen.fillStyle = "#6b4226";
  pen.fillRect(10, groundY - 110, 60, 110);
  pen.fillStyle = "white";
  pen.font = "bold 14px system-ui";
  pen.textAlign = "center";
  pen.fillText("EXIT", 40, groundY - 118);

  // Spinning disco ball with colored light beams.
  const ballX = 680; // off to the side so it does not cover messages
  const ballY = 70;
  pen.strokeStyle = "#ccc";
  pen.lineWidth = 2;
  pen.beginPath(); pen.moveTo(ballX, 0); pen.lineTo(ballX, ballY - 22); pen.stroke();
  pen.globalAlpha = 0.25;
  for (let i = 0; i < 6; i++) {
    const angle = discoSpin + (i * Math.PI) / 3;
    pen.strokeStyle = floorColors[i % floorColors.length];
    pen.lineWidth = 14;
    pen.beginPath();
    pen.moveTo(ballX, ballY);
    pen.lineTo(ballX + Math.cos(angle) * 500, ballY + Math.abs(Math.sin(angle)) * 400);
    pen.stroke();
  }
  pen.globalAlpha = 1;
  pen.fillStyle = "silver";
  pen.beginPath(); pen.arc(ballX, ballY, 22, 0, Math.PI * 2); pen.fill();
  drawStar(ballX - 8 + Math.sin(discoSpin * 3) * 6, ballY - 6, 5, "white");

  pen.fillStyle = "gold";
  pen.font = "bold 26px system-ui";
  pen.fillText("MY DANCE STUDIO", canvas.width / 2, 125);
}

function draw() {
  show3D(true); // use the 3D layer if this browser can (see dancers3d.js)
  if (scene === "battle") drawBattle();   // see battle.js
  else if (has3D) drawWorldWith3D();      // see world3d.js
  else drawWorldFlat();                   // old flat drawings, for browsers without 3D
  if (menuOpen()) drawMenu();             // the shop or the bag (see tricks.js)
}

function drawWorldFlat() {
  if (scene === "inside") {
    drawInside();
    drawKids(); // see teach.js
    drawDancer(player);
    drawMoveButtons();
    drawBagButton();
    drawWords();
    return;
  }
  pen.fillStyle = look.sky;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = look.ground;
  pen.fillRect(0, groundY, canvas.width, canvas.height - groundY);

  drawTrickShopFlat();
  drawShelter();
  drawStudio();
  for (const tree of trees) drawTree(tree);
  drawRivalOutside(); // see battle.js
  drawDancer(player);
  drawMoveButtons();

  if (look.falling) {
    pen.fillStyle = look.falling;
    for (const flake of flakes) pen.fillRect(flake.x, flake.y, 4, 4);
  }
  drawBagButton();
  drawWords();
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
// Wait until every file (battle.js, teach.js...) has loaded before starting.
window.addEventListener("load", () => requestAnimationFrame(gameLoop));
