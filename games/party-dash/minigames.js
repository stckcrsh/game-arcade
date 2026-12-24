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
function drawMiniGame() {
  const kind = mini.game.kind;
  const playing = mini.phase === "play";
  // Quick Draw turns the screen green when it's GO time.
  let background = mini.game.color;
  if (kind === "quick" && playing) background = mini.time >= mini.goAt ? "#1e9e4a" : "#7a1f1f";
  pen.fillStyle = background;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.textAlign = "center";
  pen.textBaseline = "middle";

  pen.fillStyle = "white";
  pen.font = "bold 46px sans-serif";
  pen.fillText(mini.game.name, canvas.width / 2, 50);
  pen.font = "22px sans-serif";
  pen.fillText(mini.game.help, canvas.width / 2, 95);

  // The big thing in the middle.
  pen.font = "bold 70px sans-serif";
  let middle = "";
  if (mini.phase === "intro") middle = "Get ready... " + Math.ceil(introSeconds - mini.time);
  else if (playing && kind === "mash") middle = (mashSeconds - mini.time).toFixed(1);
  else if (playing && kind === "quick") middle = mini.time >= mini.goAt ? "GO!!!" : "Wait...";
  else if (playing && kind === "stop") middle = mini.time < stopHideAt ? mini.time.toFixed(1) : "???";
  else if (mini.phase === "results") middle = "Results!";
  pen.fillText(middle, canvas.width / 2, 170);

  // One column for each player.
  const width = canvas.width / players.length;
  players.forEach((player, i) => {
    const x = i * width + width / 2;
    pen.fillStyle = "rgba(0,0,0,0.3)";
    pen.fillRect(i * width + 8, 230, width - 16, 340);
    pen.fillStyle = playerColors[i];
    pen.fillRect(i * width + 8, 230, width - 16, 8);

    // Button Mash: a bar that grows with every press.
    if (kind === "mash") {
      const height = Math.min(200, mini.scores[i] * 4);
      pen.fillStyle = playerColors[i];
      pen.fillRect(x - 30, 480 - height, 60, height);
    }
    // Your character jumps a little when you press.
    pen.font = "60px serif";
    pen.fillStyle = "white";
    pen.fillText(playerEmojis[i], x, 290);
    pen.font = "bold 24px sans-serif";
    pen.fillText(mini.notes[i], x, 520);
    if (mini.phase === "results") {
      pen.fillStyle = "gold";
      pen.fillText("+" + mini.prizes[i] + " 🪙", x, 555);
    } else {
      pen.font = "16px sans-serif";
      pen.fillStyle = "rgba(255,255,255,0.8)";
      let hint = (getPads()[i] ? "🎮 A" : "Key " + playerKeys[i].toUpperCase()) + " or tap here";
      if (net.room) hint = i === net.mySlot ? "👈 You! Press A or tap" : ""; // online: one player per device
      pen.fillText(hint, x, 555);
    }
  });
  if (mini.phase === "results") {
    pen.font = "18px sans-serif";
    pen.fillStyle = "white";
    pen.fillText("Press A to keep going", canvas.width / 2, 215);
  }
}
