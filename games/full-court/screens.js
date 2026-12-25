// ===== WORDS AND BUTTONS ON TOP OF THE 3D COURT =====
const pen = screen2D.getContext("2d");
let banner = { text: "", color: "white", time: 0 };

function words(text, x, y, size, color = "white", align = "center") {
  pen.font = "800 " + size + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.lineJoin = "round";
  pen.lineWidth = size / 6;
  pen.strokeStyle = "#0b1024";
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
function panel(color, x, y, wide, tall) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, wide, tall, 14);
  pen.fill();
}

function drawScreen(seconds) {
  pen.clearRect(0, 0, 960, 600);
  banner.time -= seconds;
  if (mode === "title") drawTitle();
  if (mode === "lobby") drawLobby();
  if (isPlaying()) {
    drawNameTags();
    drawScoreboard();
    drawHints();
    drawButtons();
    drawMeter();
    if (banner.time > 0) words(banner.text, 480, 150, 46, banner.color);
  }
  if (mode === "over") { drawScoreboard(); drawGameOver(); }
}

function drawScoreboard() {
  for (const team of [0, 1]) {
    const x = team === 0 ? 290 : 540;
    panel(teamColors[team], x, 10, 130, 56);
    words(teamNames[team], x + (team === 0 ? 12 : 118), 45, 20, "white", team === 0 ? "left" : "right");
    words(score[team], x + (team === 0 ? 100 : 30), 51, 36);
  }
  panel("#0b1024", 426, 10, 108, 56);
  const whole = Math.ceil(timeLeft);
  const clock = Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  words(overtime ? "OT" : clock, 480, 49, 30, whole <= 10 ? "#ff6b6b" : "white");
}

function drawHints() {
  const me = players[myPlayer];
  const right = me.team === 0;
  panel(teamColors[me.team], 370, 72, 220, 28);
  words(right ? "You shoot this way ➡" : "⬅ You shoot this way", 480, 92, 17);
  if (overtime) words("Next basket wins!", 480, 122, 18, "#ffe066");
}

function drawNameTags() {
  for (const p of players) {
    const tag = p.i === myPlayer ? "YOU ▼" : online.tagFor(p.i);
    if (!tag) continue;
    const spot = toScreen(p.x, 2.7 + (p.hop > 0 ? 0.5 : 0), p.z);
    words(tag, spot.x, spot.y, 18, p.i === myPlayer ? "#ffe066" : "white");
  }
}

function drawButtons() {
  const me = players[myPlayer];
  pen.lineWidth = 4;
  const circle = (x, y, size, color) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x, y, size, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = "rgba(255,255,255,0.7)";
    pen.lineWidth = 3;
    pen.stroke();
  };
  circle(joystick.x, joystick.y, joystick.size, "rgba(11,16,36,0.4)");
  circle(joystick.x + joystick.moveX * 45, joystick.y + joystick.moveY * 45, 32, "rgba(255,255,255,0.55)");
  words("RUN", joystick.x, joystick.y + joystick.size + 24, 16);

  const pressed = meter || shootButton.finger !== null;
  const haveBall = ball.holder === myPlayer;
  circle(shootButton.x, shootButton.y, shootButton.size, pressed ? "#ffb703" : haveBall ? "rgba(240,120,24,0.85)" : "rgba(11,16,36,0.4)");
  words("SHOOT", shootButton.x, shootButton.y + 4, 22);
  words("hold S", shootButton.x, shootButton.y + 26, 14);

  // The D button's job changes, so its label does too.
  const holder = players[ball.holder];
  let job = "PASS";
  if (holder && holder.team !== me.team) job = "STEAL";
  else if (holder && !haveBall) job = "CALL";
  circle(passButton.x, passButton.y, passButton.size, passButton.finger !== null ? "#ffb703" : "rgba(42,157,143,0.75)");
  words(job, passButton.x, passButton.y + 4, 18);
  words("D", passButton.x, passButton.y + 24, 14);
}

function drawMeter() {
  const show = meter || meterResult;
  const me = players[myPlayer];
  if (!show) return;
  const spot = toScreen(me.x, 3.1, me.z);
  const wide = 230, x = keepBetween(spot.x - wide / 2, 10, 950 - wide), y = keepBetween(spot.y - 40, 160, 520);
  panel("#0b1024", x - 6, y - 6, wide + 12, 38);
  pen.fillStyle = "#e02b3c";
  pen.fillRect(x, y, wide, 26);
  pen.fillStyle = "#2bdc5a";
  pen.fillRect(x + show.start * wide, y, (show.end - show.start) * wide, 26);
  pen.fillStyle = "white";
  pen.fillRect(x + show.power * wide - 3, y - 8, 6, 42);
  if (meterResult) words(meterResult.text, x + wide / 2, y - 16, 28, meterResult.good ? "#2bdc5a" : "#ff6b6b");
}

function drawTitle() {
  panel("rgba(11,16,36,0.85)", 130, 70, 700, 460);
  words("🏀 FULL COURT", 480, 150, 60, "#ffb703");
  words(playersPerTeam + " against " + playersPerTeam + ". Most points wins!", 480, 200, 24);
  words("Arrows = move anywhere      A = run", 480, 260, 24);
  words("Hold S = shoot. Let go in the GREEN!", 480, 300, 24, "#2bdc5a");
  words("D = pass, steal, or call for the ball", 480, 340, 24);
  words("On a phone: joystick and buttons", 480, 380, 20, "#b8c4ee");
  words("Tap or press Space to play the computer", 480, 446, 28, "#ffe066");
  words("Playing with friends? Look under the game!", 480, 490, 20);
}

function drawGameOver() {
  const winner = score[0] > score[1] ? 0 : 1;
  const iWon = players[myPlayer] && players[myPlayer].team === winner;
  panel("rgba(11,16,36,0.88)", 190, 160, 580, 290);
  words(iWon ? "YOU WIN! 🏆" : teamNames[winner] + " WINS!", 480, 245, 58, teamColors[winner]);
  words(score[0] + " to " + score[1], 480, 315, 44);
  let text = "Tap or press Space to play again";
  if (online.room) text = online.isHost ? "Tap or press Space for the lobby" : "Waiting for the host...";
  if (online.hostLeft) text = "The host left. Tap or press Space";
  if (modeAge > 1.5) words(text, 480, 405, 25, "#ffe066");
}

function drawLobby() {
  panel("rgba(11,16,36,0.92)", 90, 40, 780, 520);
  words("ROOM CODE", 480, 80, 20);
  words(online.code + (online.locked ? " 🔒" : ""), 480, 132, 52, "#ffe066");
  if (!online.slots.length) {
    words("Looking for the host" + ".".repeat(1 + Math.floor(performance.now() / 500) % 3), 480, 280, 30);
    words("Check that the code is right. If there is a", 480, 340, 20);
    words("password, everybody has to type the same one.", 480, 368, 20);
    return;
  }
  for (const team of [0, 1]) {
    const x = team === 0 ? 290 : 670;
    words(teamNames[team] + " TEAM", x, 185, 26, teamColors[team]);
    for (let spot = 0; spot < playersPerTeam; spot++) {
      const i = team * playersPerTeam + spot, id = online.slots[i];
      panel(id ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.06)", x - 150, 202 + spot * 56, 300, 48);
      const label = id === online.myId && id ? "YOU" : id ? "Friend" : "🤖 computer";
      words((id ? online.animalFor(i) + " " : "") + label, x, 234 + spot * 56, 22, id ? "white" : "#8894c4");
    }
  }
  let text = "Waiting for the host to start...";
  if (online.hostLeft) text = "The host left. Tap or press Space to go back";
  else if (online.isHost) text = "Tap or press Space to START!";
  words(text, 480, 530, 26, "#80ffdb");
}

// ===== NEWS: make words and sounds when something happens =====
let seenNews = 0;
function watchNews() {
  if (news.count === seenNews) return;
  seenNews = news.count;
  if (newsSounds[news.kind]) newsSounds[news.kind]();
  startEffects(news.kind, news.team);
  const color = teamColors[news.team];
  if (news.kind === "start") banner = { text: "GET THE BALL!", color: "#ffe066", time: 1.5 };
  if (news.kind === "steal") banner = { text: "STEAL!", color, time: 0.9 };
  if (news.kind === "overtime") banner = { text: "OVERTIME!", color: "#ffe066", time: 2 };
  if (news.kind === "basket") {
    banner = { text: teamNames[news.team] + " +" + news.points + (news.points === 3 ? " FOR THREE!" : "!"), color, time: 1.8 };
    cheer = 2.5;
  }
}
