// ===== SETTINGS: change these numbers and see what happens! =====
const pointsToWin = 10;        // first side to this many points wins
const maxSprings = 10;         // most springs (toy money) you can save up
const springsPerSecond = 0.8;  // how fast springs fill up
const startSprings = 5;        // springs at the start of a match
const computerThinkTime = 2.2; // seconds between computer moves (smaller = harder)
const sendsPerSecond = 15;     // how often the host tells the guest what's happening
const fullWindHoldTime = 1.5;  // seconds you hold down to wind a toy all the way
const smallestWind = 0.25;     // a quick tap still gives this much spring (0.25 = a quarter)

// Every kind of toy. cost = springs, speed = steps per second,
// wind = seconds of spring before it falls over, power = damage per second.
const toyKinds = [
  { name: "Zippy Mouse", emoji: "🐭", cost: 1, speed: 130, health: 2,  power: 1, wind: 8 },
  { name: "Shell Shover", emoji: "🐢", cost: 2, speed: 30,  health: 14, power: 1, wind: 30, shove: 35 },
  { name: "Punch Bot",   emoji: "🤖", cost: 3, speed: 55,  health: 6,  power: 5, wind: 18 },
  { name: "Pop Bomb",    emoji: "💣", cost: 4, speed: 70,  health: 1,  power: 0, wind: 12, blast: 10 },
  { name: "Chomp Rex",   emoji: "🦖", cost: 5, speed: 45,  health: 14, power: 4, wind: 20 },
];

// ===== BOARD SIZES =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const laneCount = 5;
const topBarHeight = 60;
const laneHeight = 80;
const trayTop = topBarHeight + laneCount * laneHeight; // where the toy cards start
const toySize = 44;
const edgeX = [30, canvas.width - 30]; // where blue (0) and red (1) toys start
const sideNames = ["Blue", "Red"];
const sideColors = ["#4aa8ff", "#ff5c5c"];

function laneMiddle(lane) {
  return topBarHeight + lane * laneHeight + laneHeight / 2;
}

// ===== THE MATCH =====
// "match" holds everything about the game that both players must agree on.
// Only one computer (the host) changes it. The other one just shows it.
let match = newMatch();
let nextToyId = 1;

function newMatch() {
  return {
    phase: "playing", // "playing" or "over"
    winner: -1,
    score: [0, 0],
    springs: [startSprings, startSprings],
    toys: [],
    pops: [], // little words that float up, like "POW!"
  };
}

// mode is "menu", "computer", "host" or "guest"
let mode = "menu";
let mySide = 0;                     // 0 = Blue on the left, 1 = Red on the right
let chosenKind = 0;                 // which toy card is picked
let chosenLane = 2;                 // lane for the keyboard arrow
let computerTimer = computerThinkTime;

// ===== RULES: only the host (or a computer game) runs these =====
// windAmount is how much you wound it up: from smallestWind up to 1 (all the way).
function launchToy(side, kindIndex, lane, windAmount = 1) {
  const kind = toyKinds[kindIndex];
  if (!kind || match.phase !== "playing") return;
  windAmount = Math.max(smallestWind, Math.min(1, Number(windAmount) || 1));
  if (match.springs[side] < kind.cost) return;
  // Don't stack a new toy right on top of a friendly one at the start.
  const crowded = match.toys.some((toy) =>
    toy.side === side && toy.lane === lane && Math.abs(toy.x - edgeX[side]) < toySize);
  if (crowded) return;

  match.springs[side] -= kind.cost;
  match.toys.push({
    id: nextToyId++, kind: kindIndex, side, lane,
    x: edgeX[side], health: kind.health, wind: kind.wind * windAmount, down: 0,
  });
}

// Find the closest standing toy in front of this one, in the same lane.
function toyInFront(toy) {
  const direction = toy.side === 0 ? 1 : -1;
  let best = null;
  let bestGap = Infinity;
  for (const other of match.toys) {
    if (other === toy || other.lane !== toy.lane || other.down > 0) continue;
    const gap = (other.x - toy.x) * direction;
    if (gap > 0 && gap < bestGap) { best = other; bestGap = gap; }
  }
  return { other: best, gap: bestGap };
}

function addPop(text, x, y) {
  match.pops.push({ id: nextToyId++, text, x, y, age: 0 });
}

function explode(bomb) {
  const kind = toyKinds[bomb.kind];
  addPop("💥", bomb.x, laneMiddle(bomb.lane));
  for (const toy of match.toys) {
    // The blast hits toys close by, in this lane and the lanes next to it.
    const close = Math.abs(toy.x - bomb.x) < 90 && Math.abs(toy.lane - bomb.lane) <= 1;
    if (close && toy !== bomb) toy.health -= kind.blast;
  }
  bomb.health = 0;
}

function updateToy(toy, seconds) {
  const kind = toyKinds[toy.kind];
  const direction = toy.side === 0 ? 1 : -1;

  // A toy whose spring ran out lies there for a moment, then is cleared away.
  if (toy.down > 0) { toy.down += seconds; return; }

  // The spring unwinds all the time, even while fighting.
  toy.wind -= seconds;
  if (toy.wind <= 0) { toy.down = 0.01; return; }

  const { other, gap } = toyInFront(toy);
  const touching = other && gap < toySize - 4;

  if (touching && other.side !== toy.side) {
    if (kind.blast) { explode(toy); return; }
    other.health -= kind.power * seconds;
    if (kind.shove) other.x += direction * kind.shove * seconds; // push them back
    other.x = Math.max(edgeX[0], Math.min(edgeX[1], other.x)); // but not off the board
  } else if (!(other && gap < toySize + 4 && other.side === toy.side)) {
    toy.x += direction * kind.speed * seconds; // nobody in the way, so walk
  }

  // Made it to the far side? Score!
  const reachedEnd = toy.side === 0 ? toy.x >= canvas.width - 20 : toy.x <= 20;
  if (reachedEnd) {
    match.score[toy.side] += 1;
    addPop("+1", toy.x - direction * 30, laneMiddle(toy.lane));
    toy.scored = true;
  }
}

function updateMatch(seconds) {
  for (const pop of match.pops) pop.age += seconds;
  match.pops = match.pops.filter((pop) => pop.age < 1);
  if (match.phase !== "playing") return;

  for (let side = 0; side < 2; side++) {
    match.springs[side] = Math.min(maxSprings, match.springs[side] + springsPerSecond * seconds);
  }

  for (const toy of match.toys) updateToy(toy, seconds);

  for (const toy of match.toys) {
    if (toy.health <= 0 && !toy.gone) {
      addPop("POW!", toy.x, laneMiddle(toy.lane) - 20);
      toy.gone = true;
    }
  }
  // Keep only toys that are still in play.
  match.toys = match.toys.filter((toy) => !toy.gone && !toy.scored && toy.down < 1.2);

  for (let side = 0; side < 2; side++) {
    if (match.score[side] >= pointsToWin) {
      match.phase = "over";
      match.winner = side;
    }
  }
}

// ===== THE COMPUTER PLAYER =====
function computerMove(seconds) {
  computerTimer -= seconds;
  if (computerTimer > 0) return;
  computerTimer = computerThinkTime * (0.6 + Math.random() * 0.8);

  const side = 1;
  const affordable = toyKinds
    .map((kind, index) => index)
    .filter((index) => toyKinds[index].cost <= match.springs[side]);
  if (affordable.length === 0) return;

  // Defend the lane where a blue toy has walked the farthest. Otherwise pick any lane.
  let lane = Math.floor(Math.random() * laneCount);
  let farthest = canvas.width * 0.4;
  for (const toy of match.toys) {
    if (toy.side === 0 && toy.down === 0 && toy.x > farthest) { farthest = toy.x; lane = toy.lane; }
  }
  const kindIndex = affordable[Math.floor(Math.random() * affordable.length)];
  launchToy(side, kindIndex, lane);
}

// ===== CONTROLS =====
function canLaunchNow() {
  if (mode === "menu" || match.phase !== "playing") return false;
  if (mode === "host" && !net.friendHere) return false; // the game hasn't started yet
  return true;
}

// When you let go, this decides who should handle it.
function tryLaunch(lane, windAmount) {
  if (!canLaunchNow()) return;
  if (mode === "guest") {
    net.sendCommand({ kind: chosenKind, lane, wind: windAmount }); // ask the host to do it
  } else {
    launchToy(mySide, chosenKind, lane, windAmount);
  }
}

// ===== WINDING UP: hold down longer for more spring =====
let winding = null; // while you're holding: { lane, startTime }

function startWinding(lane) {
  if (!canLaunchNow() || winding) return;
  if (match.springs[mySide] < toyKinds[chosenKind].cost) return; // can't afford it yet
  winding = { lane, startTime: performance.now() };
}

// How wound up the toy is right now, from smallestWind to 1.
function windSoFar() {
  if (!winding) return 0;
  const heldSeconds = (performance.now() - winding.startTime) / 1000;
  return Math.min(1, smallestWind + (1 - smallestWind) * (heldSeconds / fullWindHoldTime));
}

function finishWinding() {
  if (!winding) return;
  const amount = windSoFar();
  const lane = winding.lane;
  winding = null;
  tryLaunch(lane, amount);
}

function laneAt(spot) {
  return Math.max(0, Math.min(laneCount - 1, Math.floor((spot.y - topBarHeight) / laneHeight)));
}

window.addEventListener("keydown", (event) => {
  if (event.target.tagName === "INPUT") return; // typing a room code
  const number = Number(event.key);
  if (number >= 1 && number <= toyKinds.length) chosenKind = number - 1;
  if (event.key === "ArrowUp" || event.key === "w") chosenLane = Math.max(0, chosenLane - 1);
  if (event.key === "ArrowDown" || event.key === "s") chosenLane = Math.min(laneCount - 1, chosenLane + 1);
  if (winding) winding.lane = chosenLane; // you can change lanes while winding
  // Holding a key makes the computer "press" it again and again. event.repeat skips those.
  if ((event.key === " " || event.key === "Enter") && !event.repeat) {
    if (match.phase === "over") playAgain();
    else startWinding(chosenLane); // hold Space to wind, let go to launch
  }
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll
});

window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") finishWinding();
});

// If you click away from the game, drop the toy you were winding.
window.addEventListener("blur", () => { winding = null; });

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
  if (match.phase === "over") { playAgain(); return; }
  if (spot.y >= trayTop) {
    const card = Math.floor(spot.x / (canvas.width / toyKinds.length));
    chosenKind = Math.min(toyKinds.length - 1, card);
  } else if (spot.y >= topBarHeight) {
    chosenLane = laneAt(spot);
    startWinding(chosenLane); // hold your finger down to wind it up
  }
});

// Slide your finger up or down while winding to change lanes.
canvas.addEventListener("pointermove", (event) => {
  const spot = findSpot(event);
  if (winding && spot.y >= topBarHeight && spot.y < trayTop) {
    chosenLane = laneAt(spot);
    winding.lane = chosenLane;
  }
});

// Lifting your finger launches the toy.
window.addEventListener("pointerup", finishWinding);
window.addEventListener("pointercancel", () => { winding = null; });

// A long press on a phone can pop up a menu. We use long presses, so stop that.
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

function playAgain() {
  if (mode === "computer" || mode === "host") startMatch();
  else if (mode === "guest") net.askToPlayAgain();
}

function startMatch() {
  match = newMatch();
  computerTimer = computerThinkTime;
}

// ===== DRAW =====
function drawBoard() {
  pen.fillStyle = "#2a2148";
  pen.fillRect(0, 0, canvas.width, canvas.height);

  for (let lane = 0; lane < laneCount; lane++) {
    const y = topBarHeight + lane * laneHeight;
    // Stripes like floor boards.
    pen.fillStyle = lane % 2 === 0 ? "#d9b38c" : "#cfa57c";
    pen.fillRect(0, y, canvas.width, laneHeight);
    // Home zones on each end.
    pen.fillStyle = "rgba(74,168,255,0.35)";
    pen.fillRect(0, y, 20, laneHeight);
    pen.fillStyle = "rgba(255,92,92,0.35)";
    pen.fillRect(canvas.width - 20, y, 20, laneHeight);
  }

  // Arrow showing the keyboard lane on your side.
  if (mode !== "menu") {
    const arrowX = mySide === 0 ? 4 : canvas.width - 4;
    pen.fillStyle = "white";
    pen.font = "22px sans-serif";
    pen.textAlign = mySide === 0 ? "left" : "right";
    pen.textBaseline = "middle";
    pen.fillText(mySide === 0 ? "▶" : "◀", arrowX, laneMiddle(chosenLane));
  }
}

function drawToy(toy) {
  const kind = toyKinds[toy.kind];
  const y = laneMiddle(toy.lane);
  pen.save();
  pen.translate(toy.x, y);

  // Team-colored base.
  pen.fillStyle = sideColors[toy.side];
  pen.beginPath();
  pen.ellipse(0, 16, 22, 7, 0, 0, Math.PI * 2);
  pen.fill();

  // Fallen-over toys lie on their side. Standing ones wobble as they walk.
  const wobble = toy.down > 0 ? Math.PI / 2 : Math.sin(performance.now() / 90 + toy.id) * 0.12;
  pen.rotate(wobble);
  if (toy.side === 0) pen.scale(-1, 1); // most emoji face left, so flip blue's to face right
  pen.font = "36px sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(kind.emoji, 0, 0);
  pen.restore();

  if (toy.down > 0) return;
  // Health bar (green) and spring bar (yellow) above the toy.
  const healthPart = Math.max(0, toy.health / kind.health);
  const windPart = Math.max(0, toy.wind / kind.wind);
  pen.fillStyle = "rgba(0,0,0,0.4)";
  pen.fillRect(toy.x - 20, y - 32, 40, 8);
  pen.fillStyle = "#4cd964";
  pen.fillRect(toy.x - 20, y - 32, 40 * healthPart, 4);
  pen.fillStyle = "#ffcc33";
  pen.fillRect(toy.x - 20, y - 28, 40 * windPart, 4);
}

function drawTopBar() {
  pen.textBaseline = "middle";
  for (let side = 0; side < 2; side++) {
    const left = side === 0;
    pen.textAlign = left ? "left" : "right";
    pen.fillStyle = sideColors[side];
    pen.font = "bold 22px sans-serif";
    const you = mode !== "menu" && side === mySide ? " (you)" : "";
    const label = sideNames[side] + you + ": " + match.score[side];
    pen.fillText(label, left ? 14 : canvas.width - 14, 20);
    pen.font = "18px sans-serif";
    pen.fillStyle = "#ffcc33";
    const springs = "⚙️ " + Math.floor(match.springs[side]) + " / " + maxSprings;
    pen.fillText(springs, left ? 14 : canvas.width - 14, 45);
  }
  pen.textAlign = "center";
  pen.fillStyle = "#ccc";
  pen.font = "16px sans-serif";
  pen.fillText("First to " + pointsToWin, canvas.width / 2, 16);
}

function drawTray() {
  const cardWidth = canvas.width / toyKinds.length;
  const mySprings = match.springs[mySide];
  toyKinds.forEach((kind, index) => {
    const x = index * cardWidth;
    const picked = index === chosenKind;
    pen.fillStyle = picked ? "#ffcc33" : "#3b3166";
    pen.fillRect(x + 4, trayTop + 6, cardWidth - 8, canvas.height - trayTop - 12);
    pen.globalAlpha = kind.cost <= mySprings ? 1 : 0.45; // dim toys you can't afford yet
    pen.fillStyle = picked ? "#1b1630" : "white";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = "30px sans-serif";
    pen.fillText(kind.emoji, x + 34, trayTop + 40);
    pen.textAlign = "left";
    pen.font = "bold 15px sans-serif";
    pen.fillText((index + 1) + ". " + kind.name, x + 58, trayTop + 30);
    pen.font = "14px sans-serif";
    pen.fillText("⚙️ " + kind.cost, x + 58, trayTop + 52);
    pen.globalAlpha = 1;
  });
}

function drawPops() {
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = "bold 24px sans-serif";
  for (const pop of match.pops) {
    pen.globalAlpha = 1 - pop.age;
    pen.fillStyle = "white";
    pen.fillText(pop.text, pop.x, pop.y - pop.age * 30);
  }
  pen.globalAlpha = 1;
}

function drawMiddleMessage() {
  let message = "";
  if (mode === "host" && !net.friendHere) message = "Waiting for a friend to join room " + net.roomCode + "…";
  if (match.phase === "over") {
    message = (match.winner === mySide ? "You win! 🏆" : sideNames[match.winner] + " wins!") +
      "  Tap or press Space to play again";
  }
  if (!message) return;
  pen.fillStyle = "rgba(0,0,0,0.6)";
  pen.fillRect(0, topBarHeight + laneHeight * 2, canvas.width, laneHeight);
  pen.fillStyle = "white";
  pen.font = "bold 24px sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(message, canvas.width / 2, laneMiddle(2));
}

// While you hold down, show the toy at your edge with a key ring that fills up.
function drawWinding() {
  if (!winding) return;
  const amount = windSoFar();
  const x = edgeX[mySide] + (mySide === 0 ? 20 : -20);
  const y = laneMiddle(winding.lane);
  const wobble = Math.sin(performance.now() / 40) * 0.15 * amount; // shakes more as it winds

  pen.save();
  pen.translate(x, y);
  pen.rotate(wobble);
  if (mySide === 0) pen.scale(-1, 1);
  pen.globalAlpha = 0.85;
  pen.font = "36px sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(toyKinds[chosenKind].emoji, 0, 0);
  pen.restore();

  // The ring: grey track, then yellow for how much spring so far.
  pen.lineWidth = 6;
  pen.strokeStyle = "rgba(0,0,0,0.35)";
  pen.beginPath();
  pen.arc(x, y, 32, 0, Math.PI * 2);
  pen.stroke();
  pen.strokeStyle = amount >= 1 ? "#4cd964" : "#ffcc33"; // green when fully wound
  pen.beginPath();
  pen.arc(x, y, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * amount);
  pen.stroke();

  pen.font = "bold 16px sans-serif";
  pen.fillStyle = "#1b1630";
  pen.textAlign = "center";
  pen.fillText("🔑 " + Math.round(amount * 100) + "%", x + (mySide === 0 ? 30 : -30), y - 40);
}

function draw() {
  drawBoard();
  for (const toy of match.toys) drawToy(toy);
  drawWinding();
  drawPops();
  drawTopBar();
  drawTray();
  drawMiddleMessage();
}

// ===== ONLINE PLAY with Trystero =====
// The host runs the real game and sends a "snapshot" (a picture in numbers)
// to the guest many times a second. The guest only sends "launch this toy".
const net = {
  room: null,
  roomCode: "",
  myPeerId: "",
  friendPeerId: "",
  friendHere: false,
  ping: "-",
  snapshotsThisSecond: 0,
  snapshotsPerSecond: 0,
  sendSnapshot: null,
  sendCommandAction: null,
  sendAgain: null,

  async join(code, password) {
    this.roomCode = code;
    // identity "none" gives every tab its own player, so two tabs on one computer can play.
    const settings = { appId: "game-workshop/windup-clash", identity: "none", maxUsers: 2 };
    // A password scrambles the "where are you?" messages, so only players
    // who know it can find this room. Blank means no password.
    if (password) settings.password = password;
    this.locked = Boolean(password);
    this.room = window.joinRoom(settings, "room-" + code);
    const self = await this.room.getSelf();
    this.myPeerId = self.peerId;

    const snapshot = this.room.makeAction("snap");
    const command = this.room.makeAction("cmd");
    const again = this.room.makeAction("again");
    this.sendSnapshot = snapshot.send;
    this.sendCommandAction = command.send;
    this.sendAgain = again.send;

    snapshot.onMessage((data) => this.receiveSnapshot(data));
    command.onMessage((data) => {
      if (mode === "host") launchToy(1, data.kind, data.lane, data.wind);
    });
    again.onMessage(() => { if (mode === "host" && match.phase === "over") startMatch(); });

    this.room.onPeerJoin(({ peerId }) => this.friendJoined(peerId));
    this.room.onPeerLeave(() => this.friendLeft());
    this.room.onError((error) => {
      if (error.code === "room-full") showMenu("That room already has two players. Try another code.");
    });

    // Until a friend shows up, wait as the host on the blue side.
    mode = "host";
    mySide = 0;
    startMatch();
  },

  friendJoined(peerId) {
    this.friendPeerId = peerId;
    this.friendHere = true;
    // Both computers do the same comparison, so they always agree who is host.
    if (this.myPeerId < peerId) {
      mode = "host"; mySide = 0;
    } else {
      mode = "guest"; mySide = 1;
    }
    startMatch();
  },

  friendLeft() {
    this.friendHere = false;
    this.friendPeerId = "";
    mode = "host"; mySide = 0; // go back to waiting
    startMatch();
  },

  sendCommand(command) {
    if (this.sendCommandAction) this.sendCommandAction(command);
  },

  askToPlayAgain() {
    if (this.sendAgain) this.sendAgain(1);
  },

  // Squash the match into small arrays so each message is tiny.
  makeSnapshot() {
    return {
      p: match.phase === "over" ? 1 : 0,
      w: match.winner,
      sc: match.score,
      sp: match.springs.map((n) => Math.round(n * 10) / 10),
      t: match.toys.map((t) => [t.id, t.kind, t.side, t.lane, Math.round(t.x),
        Math.round(t.health * 10) / 10, Math.round(t.wind * 10) / 10, Math.round(t.down * 10) / 10]),
      po: match.pops.map((p) => [p.id, p.text, Math.round(p.x), Math.round(p.y), Math.round(p.age * 100) / 100]),
    };
  },

  receiveSnapshot(data) {
    if (mode !== "guest") return;
    this.snapshotsThisSecond += 1;
    // Remember where each toy was drawn, so it can glide instead of jump.
    const oldX = {};
    for (const toy of match.toys) oldX[toy.id] = toy.x;
    match.phase = data.p ? "over" : "playing";
    match.winner = data.w;
    match.score = data.sc;
    match.springs = data.sp;
    match.toys = data.t.map(([id, kind, side, lane, x, health, wind, down]) => ({
      id, kind, side, lane, targetX: x, x: id in oldX ? oldX[id] : x, health, wind, down,
    }));
    match.pops = data.po.map(([id, text, x, y, age]) => ({ id, text, x, y, age }));
  },

  // The guest slides each toy toward where the host says it is.
  smoothToys(seconds) {
    const blend = Math.min(1, seconds * 12);
    for (const toy of match.toys) toy.x += (toy.targetX - toy.x) * blend;
    for (const pop of match.pops) pop.age += seconds;
  },
};

// Every so often: send snapshots, measure ping, update the status line.
setInterval(() => {
  if (mode === "host" && net.friendHere) net.sendSnapshot(net.makeSnapshot());
}, 1000 / sendsPerSecond);

setInterval(async () => {
  net.snapshotsPerSecond = net.snapshotsThisSecond;
  net.snapshotsThisSecond = 0;
  if (net.room && net.friendPeerId) {
    try { net.ping = Math.round(await net.room.ping(net.friendPeerId)) + " ms"; } catch { net.ping = "?"; }
  }
  showNetStatus();
}, 1000);

function showNetStatus() {
  const line = document.getElementById("net");
  if (window.trysteroStatus === "failed") { line.textContent = "Online: couldn't load Trystero (no internet?)"; return; }
  if (!window.trysteroStatus) { line.textContent = "Online: loading…"; return; }
  if (!net.room) { line.textContent = "Online: ready"; return; }
  const who = mode === "guest" ? "guest (Red)" : "host (Blue)";
  const friend = net.friendHere ? "friend connected" : "waiting for friend";
  const snaps = mode === "guest" ? " · updates/sec: " + net.snapshotsPerSecond : "";
  const lock = net.locked ? " 🔒" : "";
  line.textContent = "Room " + net.roomCode + lock + " · " + friend + " · you are " + who + " · ping: " + net.ping + snaps;
}

// ===== MENU =====
const menu = document.getElementById("menu");
const roomInput = document.getElementById("roomCode");

function randomRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

// A link like index.html?room=ABCD fills in the code for your friend.
roomInput.value = new URLSearchParams(location.search).get("room") || randomRoomCode();

function showMenu(message) {
  menu.classList.remove("hidden");
  document.getElementById("menuMessage").textContent = message || "";
}

// Fill the whole phone screen and turn sideways. Browsers only allow this
// right after a tap, so the Play buttons call it. iPhones can't do it, and that's OK:
// the page is already sized to fill the screen.
function goFullScreen() {
  const page = document.documentElement;
  if (document.fullscreenElement || !page.requestFullscreen) return;
  page.requestFullscreen()
    .then(() => { if (screen.orientation && screen.orientation.lock) return screen.orientation.lock("landscape"); })
    .catch(() => {}); // if the phone says no, just keep playing
}

document.getElementById("computerButton").addEventListener("click", () => {
  goFullScreen();
  mode = "computer";
  mySide = 0;
  startMatch();
  menu.classList.add("hidden");
});

document.getElementById("onlineButton").addEventListener("click", async () => {
  const code = roomInput.value.trim().toUpperCase();
  if (!code) { showMenu("Type a room code first."); return; }
  if (window.trysteroStatus !== "ready") {
    showMenu(window.trysteroStatus === "failed" ? "Online play needs the internet." : "Still loading, try again in a second.");
    return;
  }
  if (net.room) { showMenu("Already in room " + net.roomCode + ". Refresh to change rooms."); return; }
  goFullScreen();
  menu.classList.add("hidden");
  await net.join(code, document.getElementById("roomPassword").value);
});

window.addEventListener("trystero-loaded", showNetStatus);

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (mode === "computer") { computerMove(seconds); updateMatch(seconds); }
  if (mode === "host" && net.friendHere) updateMatch(seconds);
  if (mode === "guest") net.smoothToys(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
