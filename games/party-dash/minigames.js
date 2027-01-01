// ===== MINI-GAMES: everyone plays at once after each round =====
// Each player uses their own button: controller A, their key (Q P Z M),
// or a tap on their part of the screen.
// This file runs every mini-game: the roulette, the countdown, the cards and
// the results. The games themselves are in minigame-games.js and minigame-more.js.

// ===== MINI-GAME SETTINGS =====
const spinSeconds = 2.4;   // how long the mini-game roulette spins
const introSeconds = 3;    // the "get ready" countdown
const mashSeconds = 5;     // Button Mash: how long it lasts
const stopTarget = 5;      // Stop at 5: try to press at exactly this many seconds
const stopHideAt = 2;      // ...and the timer hides after this many seconds
const balloonSeconds = 12; // Balloon Pop: how long you have to pop it
const jumpTime = 0.6;      // Jump Rope: how long a jump stays in the air
const ropeSeconds = 1.5;   // Jump Rope: seconds for one swing at the start (it speeds up)
const biteWindow = 1.0;    // Gone Fishing: seconds you have to reel in after a bite

const raceSteps = 50;      // Red Light: steps to the finish flag
const raceSeconds = 20;    // Red Light: how long before time runs out
const towerBlocks = 10;    // Tower Stack: how many blocks make a finished tower
const drumBeats = 14;      // Drum Beat: how many beats in the song
const flapPower = 190;     // Flappy Dash: how hard one flap pushes you up
const flapGravity = 520;   // Flappy Dash: how fast you fall
const arrowShots = 3;      // Bullseye: arrows for each player
const moleUpTime = 0.8;    // Bonk the Mole: seconds each one stays up

let mini = null;           // the mini-game being played right now
let lastMiniGame = -1;     // so the same one doesn't come twice in a row

function startMiniGame() {
  let pick;
  do { pick = Math.floor(Math.random() * miniGameList.length); } while (pick === lastMiniGame && miniGameList.length > 1);
  lastMiniGame = pick;
  mini = {
    game: miniGameList[pick],
    phase: "spin",                 // spin, intro, play, results
    time: 0,
    scores: players.map(() => 0),  // bigger score = better. -999 or less = didn't make it
    done: players.map(() => false),
    notes: players.map(() => ""),  // what to show under each player
    prizes: players.map(() => 0),
    data: {},                      // each game keeps its own things here
  };
  mini.game.start(mini);
  state = "mini";
}

function updateMiniGame(seconds, presses) {
  mini.time += seconds;
  if (mini.phase === "spin") {
    if (mini.time > spinSeconds + 0.6) { mini.phase = "intro"; mini.time = 0; }
    return;
  }
  if (mini.phase === "intro") {
    if (mini.time > introSeconds) { mini.phase = "play"; mini.time = 0; }
    return;
  }
  if (mini.phase === "results") {
    // Wait a moment first, so people still mashing don't skip it.
    if ((mini.time > 1.5 && pressedA(presses, 0, true)) || mini.time > 7) { mini = null; nextRound(); }
    return;
  }
  players.forEach((_, i) => {
    if (!mini.done[i] && playerPressed(i, presses, true)) mini.game.press(mini, i);
  });
  if (mini.game.tick) mini.game.tick(mini, seconds);
  if (mini.game.over(mini)) finishMiniGame();
}

function finishMiniGame() {
  if (mini.game.finish) mini.game.finish(mini);
  // Your place = 1 + how many players beat you. Ties get the same place.
  players.forEach((player, i) => {
    const place = 1 + mini.scores.filter((s) => s > mini.scores[i]).length;
    const failed = mini.scores[i] <= -999;
    mini.prizes[i] = failed ? 0 : miniPrizes[place - 1];
    if (!failed) mini.notes[i] = ["🥇", "🥈", "🥉", "4️⃣"][place - 1] + " " + mini.notes[i];
    player.coins += mini.prizes[i];
  });
  mini.data.endTime = mini.time; // so the pictures can freeze where they ended
  mini.phase = "results";
  mini.time = 0;
}

// The game clock for pictures: 0 before it starts, frozen after it ends.
function playTime(m) {
  if (m.phase === "play") return m.time;
  return m.phase === "results" ? m.data.endTime : 0;
}

// ===== DRAWING THE MINI-GAME =====
// When a player's note changes, their character does a little jump.
const miniJump = { notes: [], when: [] };
function jumpOf(i, now) {
  if (miniJump.notes[i] !== mini.notes[i]) { miniJump.notes[i] = mini.notes[i]; miniJump.when[i] = now; }
  return Math.max(0, 1 - (now - (miniJump.when[i] || 0)) * 6) * 24;
}

// A character emoji with a shadow under it.
function drawBuddy(i, x, y, size, lift = 0) {
  pen.fillStyle = "rgba(0,0,0,0.3)";
  pen.beginPath();
  const shadow = Math.max(size * 0.15, size * 0.45 - lift / 3); // smaller when you're up high
  pen.ellipse(x, y + size * 0.55, shadow, size * 0.11, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "white"; // emoji take the see-through-ness of the last color, so reset it
  pen.font = size + "px serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  // Sway a little and breathe, so nobody ever stands still.
  const now = performance.now() / 1000;
  pen.save();
  pen.translate(x, y - lift + size * 0.45);
  pen.rotate(Math.sin(now * 3.2 + i * 1.7) * 0.09 * animationPower);
  const tall = 1 + Math.sin(now * 5 + i) * 0.04 * animationPower + lift * 0.004;
  pen.scale(2 - tall, tall);
  pen.fillText(emojiOf(i), 0, -size * 0.45);
  pen.restore();
}

function drawMiniGame() {
  const now = performance.now() / 1000;
  const game = mini.game;
  const playing = mini.phase === "play";
  const colors = game.colorsNow ? game.colorsNow(mini) : game.colors;
  drawPartyBackground(colors[0], colors[1], now);
  if (game.scene) game.scene(mini, now);

  const spinning = mini.phase === "spin";
  bigText(spinning ? "🎰 Mini-game time!" : game.name, canvas.width / 2, 42, 44, "#ffffff");
  pen.fillStyle = "white";
  pen.font = "bold 19px sans-serif";
  pen.fillText(spinning ? "Which one will it be?" : game.help, canvas.width / 2, 84);

  // The big thing in the middle.
  if (spinning) drawRoulette(now);
  else if (mini.phase === "intro") {
    const left = introSeconds - mini.time, beat = 1 - (left % 1); // grows each second
    pen.fillStyle = "rgba(255,255,255,0.2)";
    pen.beginPath();
    pen.arc(canvas.width / 2, 160, 40 + beat * 20, 0, Math.PI * 2);
    pen.fill();
    bigText(String(Math.ceil(left)), canvas.width / 2, 160, 60 + beat * 20, "#ffd24a");
  } else if (playing) game.drawMiddle(mini, now);
  else if (mini.phase === "results") {
    bigText("Results!", canvas.width / 2, 150 + Math.sin(now * 4) * 4, 64, "#ffd24a");
    if (Math.floor(now * 2) % 2 === 0) { pen.font = "bold 16px sans-serif"; pen.fillStyle = "white"; pen.fillText("Press A to keep going", canvas.width / 2, 200); }
  }

  // One card for each player. The game draws what goes inside.
  const width = canvas.width / players.length;
  players.forEach((_, i) => {
    const card = { x: i * width + width / 2, left: i * width + 10, width: width - 20, top: 225, bottom: 575 };
    // At the start the cards jump up from the bottom, one by one.
    const jumpIn = mini.phase === "spin" ? popOut((mini.time - 0.35 - i * 0.12) * 2.5) : 1;
    pen.save();
    pen.translate(0, Math.max(-10, (1 - jumpIn) * 420)); // -10 so they don't cover the roulette
    const won = mini.phase === "results" && mini.prizes[i] === miniPrizes[0];
    if (won) { pen.shadowColor = "#ffd700"; pen.shadowBlur = 20 + Math.sin(now * 6) * 8; }
    roundBox(card.left, card.top, card.width, card.bottom - card.top, 18, "rgba(0,0,0,0.35)", won ? "#ffd700" : playerColors[i], 4);
    pen.shadowBlur = 0;
    pen.save();
    pen.beginPath(); // keep each game's drawing inside its card
    pen.roundRect(card.left, card.top, card.width, card.bottom - card.top, 18);
    pen.clip();
    game.drawCard(mini, i, card, now);
    pen.restore();
    roundBox(card.left, card.top, card.width, 14, 7, playerColors[i], null);
    if (won) { pen.fillStyle = "white"; pen.font = "34px serif"; pen.fillText("👑", card.x, card.top + 28); }

    pen.textAlign = "center";
    pen.textBaseline = "middle";
    bigText(mini.notes[i], card.x, 515, 20, "#ffffff");
    if (mini.phase === "results") {
      bigText("+" + mini.prizes[i] + " 🪙", card.x, 550, 24, "#ffd24a");
    } else {
      pen.font = "15px sans-serif";
      pen.fillStyle = "rgba(255,255,255,0.85)";
      let hint = (getPads()[i] ? "🎮 A" : "Key " + playerKeys[i].toUpperCase()) + " or tap here";
      if (net.room) hint = i === net.mySlot ? "👈 You! Press A or tap" : ""; // online: one player per device
      pen.fillText(hint, card.x, 552);
    }
    pen.restore();
  });
  if (playing && game.drawTop) game.drawTop(mini, now);
  if (mini.phase === "results") drawConfetti2D(now, 50);
}

// The roulette: game names roll by like a slot machine and stop on the chosen one.
function drawRoulette(now) {
  const count = miniGameList.length;
  const chosen = miniGameList.indexOf(mini.game);
  const t = Math.min(1, mini.time / spinSeconds);
  const ease = 1 - Math.pow(1 - t, 3); // fast at first, then slows down
  const position = ease * (count * 3 + chosen);
  const x = canvas.width / 2, y = 160, w = 440, h = 120;
  roundBox(x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 20, "#2a1d3d", "#ffd700", 4);
  pen.save();
  pen.beginPath();
  pen.rect(x - w / 2, y - h / 2, w, h);
  pen.clip();
  for (let k = -2; k <= 2; k++) {
    const index = Math.floor(position) + k;
    const offset = (k - (position - Math.floor(position))) * 48;
    const name = miniGameList[((index % count) + count) % count].name;
    const middle = Math.abs(offset) < 24;
    pen.globalAlpha = Math.max(0.2, 1 - Math.abs(offset) / 70);
    bigText(name, x, y + offset, middle ? 32 : 24, middle && t >= 1 ? "#ffd24a" : "#ffffff");
  }
  pen.globalAlpha = 1;
  pen.restore();
  // Little arrows pointing at the middle.
  bigText("▶", x - w / 2 - 26, y, 28, "#ffd700");
  bigText("◀", x + w / 2 + 26, y, 28, "#ffd700");
  if (t >= 1 && Math.floor(now * 6) % 2 === 0) bigText("✨", x + w / 2 - 24, y - 40, 26, "#ffffff");
}
