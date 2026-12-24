// ===== MINI-GAMES: everyone plays at once after each round =====
// Each player uses their own button: controller A, their key (Q P Z M),
// or a tap on their part of the screen.

// ===== MINI-GAME SETTINGS =====
const introSeconds = 3;   // the "get ready" countdown
const mashSeconds = 5;    // how long Button Mash lasts
const stopTarget = 5;     // Stop at 5: try to press at exactly this many seconds
const stopHideAt = 2;     // ...and the timer hides after this many seconds

const miniGameList = [
  { kind: "mash", name: "⚡ Button Mash", help: "Press your button as fast as you can!", color: "#c0392b" },
  { kind: "quick", name: "🤠 Quick Draw", help: "Wait for GO! then press first. Too early and you're out!", color: "#8e5a2b" },
  { kind: "stop", name: "⏱️ Stop at " + stopTarget, help: "The timer hides! Press when you think it's " + stopTarget + " seconds.", color: "#1f6f8b" },
];

let mini = null; // the mini-game being played right now

function startMiniGame() {
  const game = miniGameList[Math.floor(Math.random() * miniGameList.length)];
  mini = {
    game,
    phase: "intro",           // intro, play, results
    time: 0,
    scores: players.map(() => 0), // bigger score = better
    done: players.map(() => false),
    notes: players.map(() => ""), // what to show under each player
    prizes: players.map(() => 0),
    goAt: 1.5 + Math.random() * 3, // Quick Draw: when GO! shows up
  };
  state = "mini";
}

function updateMiniGame(seconds, presses) {
  mini.time += seconds;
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
    if (!mini.done[i] && playerPressed(i, presses, true)) miniPress(i);
  });
  if (miniOver()) finishMiniGame();
}

function miniPress(i) {
  const kind = mini.game.kind;
  if (kind === "mash") {
    mini.scores[i]++;
    mini.notes[i] = mini.scores[i] + " presses";
  } else if (kind === "quick") {
    mini.done[i] = true;
    if (mini.time < mini.goAt) {
      mini.scores[i] = -999;
      mini.notes[i] = "Too early! 😬";
    } else {
      const wait = mini.time - mini.goAt;
      mini.scores[i] = -wait; // faster = higher score
      mini.notes[i] = wait.toFixed(2) + " sec";
    }
  } else if (kind === "stop") {
    mini.done[i] = true;
    mini.scores[i] = -Math.abs(mini.time - stopTarget); // closer = higher score
    mini.notes[i] = mini.time.toFixed(2) + " sec";
  }
}

function miniOver() {
  const allDone = mini.done.every((d) => d);
  if (mini.game.kind === "mash") return mini.time >= mashSeconds;
  if (mini.game.kind === "quick") return allDone || mini.time > mini.goAt + 3;
  return allDone || mini.time > stopTarget * 2;
}

function finishMiniGame() {
  players.forEach((_, i) => {
    if (mini.game.kind !== "mash" && !mini.done[i]) {
      mini.scores[i] = -1000;
      mini.notes[i] = "Too slow! 🐌";
    }
  });
  // Your place = 1 + how many players beat you. Ties get the same place.
  players.forEach((player, i) => {
    const place = 1 + mini.scores.filter((s) => s > mini.scores[i]).length;
    const failed = mini.scores[i] <= -999 || (mini.game.kind === "mash" && mini.scores[i] === 0);
    mini.prizes[i] = failed ? 0 : miniPrizes[place - 1];
    if (!failed) mini.notes[i] = ["🥇", "🥈", "🥉", "4️⃣"][place - 1] + " " + mini.notes[i];
    player.coins += mini.prizes[i];
  });
  mini.phase = "results";
  mini.time = 0;
}

// ===== DRAWING THE MINI-GAME =====
// When a player's score or note changes, their character jumps.
const miniJump = { notes: [], when: [] };

function drawMiniGame() {
  const now = performance.now() / 1000;
  const kind = mini.game.kind;
  const playing = mini.phase === "play";
  const goTime = kind === "quick" && playing && mini.time >= mini.goAt;
  // Each mini-game has its own colors. Quick Draw flashes green at GO!
  const colors = { mash: ["#e0482f", "#5a1010"], quick: ["#f2a65a", "#7a3b12"], stop: ["#2f8fb8", "#0c2c45"] }[kind];
  if (kind === "quick" && playing) colors[0] = goTime ? "#3ee07a" : "#c0392b";
  drawPartyBackground(colors[0], colors[1], now);
  drawMiniScene(kind, now, goTime);

  bigText(mini.game.name, canvas.width / 2, 42, 44, "#ffffff");
  pen.fillStyle = "white";
  pen.font = "bold 19px sans-serif";
  pen.fillText(mini.game.help, canvas.width / 2, 84);

  // The big thing in the middle.
  if (mini.phase === "intro") {
    const left = introSeconds - mini.time, beat = 1 - (left % 1); // grows each second
    pen.fillStyle = "rgba(255,255,255,0.2)";
    pen.beginPath();
    pen.arc(canvas.width / 2, 160, 40 + beat * 20, 0, Math.PI * 2);
    pen.fill();
    bigText(String(Math.ceil(left)), canvas.width / 2, 160, 60 + beat * 20, "#ffd24a");
  } else if (playing && kind === "mash") {
    bigText((mashSeconds - mini.time).toFixed(1), canvas.width / 2, 160, 70, "#ffffff");
  } else if (playing && kind === "quick") {
    const shake = goTime ? Math.sin(now * 60) * 4 : 0;
    bigText(goTime ? "GO!!!" : "Wait...", canvas.width / 2 + shake, 160, goTime ? 96 : 64, goTime ? "#ffffff" : "#ffd0d0");
  } else if (playing && kind === "stop") {
    drawStopClock(canvas.width / 2, 160, mini.time);
  } else if (mini.phase === "results") {
    bigText("Results!", canvas.width / 2, 150 + Math.sin(now * 4) * 4, 64, "#ffd24a");
    if (Math.floor(now * 2) % 2 === 0) { pen.font = "bold 16px sans-serif"; pen.fillStyle = "white"; pen.fillText("Press A to keep going", canvas.width / 2, 200); }
  }

  // One card for each player.
  const width = canvas.width / players.length;
  players.forEach((player, i) => {
    const x = i * width + width / 2;
    if (miniJump.notes[i] !== mini.notes[i]) { miniJump.notes[i] = mini.notes[i]; miniJump.when[i] = now; }
    const jump = Math.max(0, 1 - (now - (miniJump.when[i] || 0)) * 6) * 24;
    const won = mini.phase === "results" && mini.prizes[i] === miniPrizes[0];
    if (won) { pen.shadowColor = "#ffd700"; pen.shadowBlur = 20 + Math.sin(now * 6) * 8; }
    roundBox(i * width + 10, 225, width - 20, 350, 18, "rgba(0,0,0,0.35)", won ? "#ffd700" : playerColors[i], 4);
    pen.shadowBlur = 0;
    roundBox(i * width + 10, 225, width - 20, 14, 7, playerColors[i], null);

    // Button Mash: a bar that fills up, with sparks at the top.
    if (kind === "mash") {
      const height = Math.min(200, mini.scores[i] * 4);
      const bar = pen.createLinearGradient(0, 480, 0, 280);
      bar.addColorStop(0, playerColors[i]);
      bar.addColorStop(1, "#ffffff");
      roundBox(x - 32, 480 - height, 64, Math.max(8, height), 10, bar, "rgba(255,255,255,0.6)", 2);
      if (height > 10 && playing) { pen.font = "22px serif"; pen.fillText("⚡", x + Math.sin(now * 20 + i) * 20, 470 - height); }
    }
    // The character, with a little shadow. It jumps when you press.
    pen.fillStyle = "rgba(0,0,0,0.3)";
    pen.beginPath();
    pen.ellipse(x, 322, 30 - jump / 2, 7, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "white"; // emoji take the see-through-ness of the last color, so reset it
    pen.font = "62px serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(playerEmojis[i], x, 285 - jump);
    if (won) { pen.font = "34px serif"; pen.fillText("👑", x, 238 - jump); }

    pen.fillStyle = "white";
    pen.font = "bold 22px sans-serif";
    pen.fillText(mini.notes[i], x, 515);
    if (mini.phase === "results") {
      bigText("+" + mini.prizes[i] + " 🪙", x, 550, 24, "#ffd24a");
    } else {
      pen.font = "15px sans-serif";
      pen.fillStyle = "rgba(255,255,255,0.8)";
      let hint = (getPads()[i] ? "🎮 A" : "Key " + playerKeys[i].toUpperCase()) + " or tap here";
      if (net.room) hint = i === net.mySlot ? "👈 You! Press A or tap" : ""; // online: one player per device
      pen.fillText(hint, x, 552);
    }
  });
  if (mini.phase === "results") drawConfetti2D(now, 50);
}

// A stopwatch. The hand is easy to see at first, then it hides behind a "?".
function drawStopClock(x, y, time) {
  pen.fillStyle = "#ffffff";
  pen.beginPath();
  pen.arc(x, y, 52, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = "#2a1d3d";
  pen.lineWidth = 5;
  pen.stroke();
  pen.fillStyle = "#2a1d3d";
  pen.fillRect(x - 8, y - 66, 16, 12); // the button on top
  for (let k = 0; k < 10; k++) { // tick marks, one per second
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    pen.fillRect(x + Math.cos(a) * 42 - 2, y + Math.sin(a) * 42 - 2, 4, 4);
  }
  if (time < stopHideAt) {
    const a = (time / 10) * Math.PI * 2 - Math.PI / 2;
    pen.strokeStyle = "#e02020";
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40);
    pen.stroke();
    bigText(time.toFixed(1), x, y + 75, 22, "#ffffff");
  } else {
    bigText("?", x, y + 4, 60, "#b05cff");
  }
}

// A picture behind each mini-game.
function drawMiniScene(kind, now, goTime) {
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  if (kind === "quick") {
    // A desert: sun, cactuses and a tumbleweed rolling by.
    pen.globalAlpha = 0.9;
    pen.font = "70px serif";
    pen.fillText("☀️", 860, 70);
    pen.font = "90px serif";
    pen.fillText("🌵", 60, 160);
    pen.fillText("🌵", 900, 190);
    pen.save();
    pen.translate(((now * 120) % (canvas.width + 200)) - 100, 200);
    pen.rotate(now * 4);
    pen.font = "40px serif";
    pen.fillText("🌾", 0, 0);
    pen.restore();
    pen.globalAlpha = 1;
  } else if (kind === "mash") {
    // Lightning flashes.
    pen.font = "60px serif";
    for (let k = 0; k < 4; k++) {
      pen.globalAlpha = Math.max(0, Math.sin(now * 7 + k * 2)) * 0.6;
      pen.fillText("⚡", [70, 890, 140, 820][k], [120, 150, 190, 80][k]);
    }
    pen.globalAlpha = 1;
  } else {
    // Clocks floating around.
    pen.font = "44px serif";
    for (let k = 0; k < 4; k++) {
      pen.globalAlpha = 0.35;
      pen.fillText(["⏰", "⏱️", "⌛", "🕐"][k], [70, 890, 150, 810][k] + Math.sin(now + k) * 10, [110, 130, 190, 200][k]);
    }
    pen.globalAlpha = 1;
  }
}
