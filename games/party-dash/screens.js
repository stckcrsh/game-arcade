// ===== FLAT SCREENS: menu, scores, mini-map, messages, winner =====
// These are drawn on the see-through canvas on top of the 3D board.

// A box with round corners.
function roundBox(x, y, w, h, r, fill, stroke, strokeWidth = 3) {
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  if (fill) { pen.fillStyle = fill; pen.fill(); }
  if (stroke) { pen.strokeStyle = stroke; pen.lineWidth = strokeWidth; pen.stroke(); }
}

// Big words with a dark outline and a drop shadow, like in a cartoon.
function bigText(text, x, y, size, color, outline = "#2a1d3d") {
  pen.font = "900 " + size + "px sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.lineWidth = size / 5;
  pen.strokeStyle = outline;
  pen.strokeText(text, x, y + size / 12);
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}

// A party background: color, spinning sunbeams and floating party things.
function drawPartyBackground(top, bottom, now) {
  const fade = pen.createLinearGradient(0, 0, 0, canvas.height);
  fade.addColorStop(0, top);
  fade.addColorStop(1, bottom);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  // Sunbeams.
  pen.save();
  pen.translate(canvas.width / 2, canvas.height * 0.35);
  pen.rotate(now * 0.1);
  pen.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 12; i++) {
    pen.rotate(Math.PI / 6);
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(900, -120);
    pen.lineTo(900, 120);
    pen.fill();
  }
  pen.restore();
  // Floating dice, stars and coins drifting up.
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (let i = 0; i < 16; i++) {
    const x = fixedRandom(i + 500) * canvas.width + Math.sin(now + i) * 20;
    const y = canvas.height + 40 - ((now * (20 + i * 3) + fixedRandom(i + 600) * 700) % (canvas.height + 80));
    pen.globalAlpha = 0.25;
    pen.font = (22 + (i % 4) * 8) + "px serif";
    pen.fillText(["🎲", "⭐", "🪙", "🎉"][i % 4], x, y);
  }
  pen.globalAlpha = 1;
}

// Falling confetti, for winning.
function drawConfetti2D(now, count) {
  const colors = ["#ff3b6b", "#ffd700", "#2f7bff", "#22b866", "#b05cff", "#ffffff"];
  for (let i = 0; i < count; i++) {
    const x = fixedRandom(i + 40) * canvas.width + Math.sin(now * 2 + i) * 30;
    const y = ((now * (80 + fixedRandom(i + 41) * 120) + fixedRandom(i + 42) * 700) % (canvas.height + 40)) - 20;
    pen.save();
    pen.translate(x, y);
    pen.rotate(now * 4 + i);
    pen.fillStyle = colors[i % colors.length];
    pen.fillRect(-5, -3, 10, 6);
    pen.restore();
  }
}

// ----- The score cards along the top -----
const scorePulse = { coins: [], stars: [], when: [] };

function drawScores() {
  const now = performance.now() / 1000;
  const pads = getPads();
  const boxWidth = canvas.width / players.length;
  // Places: 1st, 2nd... by stars, then coins.
  const order = players.map((_, i) => i).sort((a, b) =>
    players[b].stars - players[a].stars || players[b].coins - players[a].coins);
  players.forEach((player, i) => {
    // Notice changes so the numbers can pop.
    if (scorePulse.coins[i] !== player.coins || scorePulse.stars[i] !== player.stars) scorePulse.when[i] = now;
    scorePulse.coins[i] = player.coins;
    scorePulse.stars[i] = player.stars;
    const pop = Math.max(0, 1 - (now - (scorePulse.when[i] || 0)) * 3);

    const x = i * boxWidth + 4, w = boxWidth - 8, myTurn = i === turn;
    if (myTurn) { // a glowing outline on whoever's turn it is
      pen.shadowColor = playerColors[i];
      pen.shadowBlur = 14 + Math.sin(now * 5) * 6;
    }
    roundBox(x, 4, w, 58, 12, myTurn ? "rgba(20,12,40,0.85)" : "rgba(20,12,40,0.55)", myTurn ? playerColors[i] : "rgba(255,255,255,0.25)", 3);
    pen.shadowBlur = 0;
    // The character in a colored circle.
    pen.fillStyle = playerColors[i];
    pen.beginPath();
    pen.arc(x + 30, 33, 21, 0, Math.PI * 2);
    pen.fill();
    pen.font = "26px serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(emojiOf(i), x + 30, 35);
    const place = order.indexOf(i);
    pen.font = "bold 13px sans-serif";
    roundBox(x + 8, 44, 26, 16, 6, ["#ffd700", "#c0c0c0", "#cd7f32", "#666"][place], null);
    pen.fillStyle = "#2a1d3d";
    pen.fillText(["1st", "2nd", "3rd", "4th"][place], x + 21, 53);
    if (isLeader(i)) { pen.font = "18px serif"; pen.fillText("👑", x + 30, 8); }
    // Stars and coins, bigger for a moment when they change.
    pen.textAlign = "left";
    pen.font = "bold " + Math.round(20 + pop * 6) + "px sans-serif";
    pen.fillStyle = pop > 0 ? "#fff6a0" : "white";
    pen.fillText("⭐" + player.stars + "  🪙" + player.coins, x + 58, 33);
    pen.font = "12px sans-serif";
    pen.fillStyle = "rgba(255,255,255,0.75)";
    const who = net.room ? (i === net.mySlot ? "👈 you" : "") : pads[i] ? "🎮 controller" : "key " + playerKeys[i].toUpperCase();
    pen.fillText(who, x + 58, 52);
  });
  drawRoundPill(now);
}

// "Round 3 / 15" with a dot for every round.
function drawRoundPill(now) {
  const finalRounds = round > rounds - 3;
  const w = 230, x = canvas.width / 2 - w / 2, y = canvas.height - 38;
  roundBox(x, y, w, 30, 15, finalRounds ? "rgba(140,20,40,0.85)" : "rgba(20,12,40,0.7)", "rgba(255,255,255,0.3)", 2);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "white";
  pen.font = "bold 15px sans-serif";
  pen.fillText((finalRounds ? "🔥 FINAL ROUNDS! " : "Round ") + round + " / " + rounds, canvas.width / 2, y + 11);
  for (let r = 1; r <= rounds; r++) {
    pen.fillStyle = r < round ? "#ffd700" : r === round ? "#ffffff" : "rgba(255,255,255,0.25)";
    pen.beginPath();
    pen.arc(x + 20 + (r - 1) * ((w - 40) / Math.max(1, rounds - 1)), y + 24, r === round ? 3 : 2, 0, Math.PI * 2);
    pen.fill();
  }
}

// A small map of the whole board in the corner, so you can find the stars.
function drawMiniMap() {
  const now = performance.now() / 1000;
  const left = canvas.width - 200, top = 70, scale = 0.052;
  const mapX = (x) => left + (x + 450) * scale;
  const mapY = (y) => top + 14 + y * scale;
  roundBox(left - 8, top, 204, 134, 12, "rgba(20,12,40,0.6)", "rgba(255,255,255,0.3)", 2);
  pen.fillStyle = "rgba(255,255,255,0.6)";
  pen.font = "bold 10px sans-serif";
  pen.textAlign = "left";
  pen.fillText("MAP", left, top + 9);
  pen.strokeStyle = "#ecd59b";
  pen.lineWidth = 3;
  pen.lineCap = "round";
  spaces.forEach((space) => space.next.forEach((n) => {
    pen.beginPath();
    pen.moveTo(mapX(space.x), mapY(space.y));
    pen.lineTo(mapX(spaces[n].x), mapY(spaces[n].y));
    pen.stroke();
  }));
  pen.textAlign = "center";
  pen.font = Math.round(14 + Math.sin(now * 4) * 2) + "px serif";
  starSpaces.forEach((s) => pen.fillText("⭐", mapX(spaces[s].x), mapY(spaces[s].y)));
  players.forEach((player, i) => {
    const px = mapX(spaces[player.space].x), py = mapY(spaces[player.space].y);
    if (i === turn) { // a ring that pulses around whoever's turn it is
      pen.strokeStyle = "white";
      pen.lineWidth = 2;
      pen.beginPath();
      pen.arc(px, py, 7 + (now * 8) % 6, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.fillStyle = playerColors[i];
    pen.beginPath();
    pen.arc(px, py, i === turn ? 6 : 4, 0, Math.PI * 2);
    pen.fill();
  });
}

// The message bar near the bottom. It slides in when the words change.
let bannerText = "", bannerTime = 0;
function drawBanner(text) {
  const now = performance.now() / 1000;
  if (text !== bannerText) { bannerText = text; bannerTime = now; }
  const slide = Math.max(0, 1 - (now - bannerTime) * 5); // 1 = just started, 0 = in place
  pen.font = "bold 28px sans-serif";
  const w = Math.min(canvas.width - 40, pen.measureText(text).width + 70);
  const x = canvas.width / 2 - w / 2 + slide * 300, y = canvas.height - 100;
  pen.globalAlpha = 1 - slide;
  pen.shadowColor = "rgba(0,0,0,0.5)";
  pen.shadowBlur = 12;
  roundBox(x, y, w, 52, 26, "rgba(20,12,40,0.85)", "#ffd700", 3);
  pen.shadowBlur = 0;
  pen.fillStyle = "white";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, x + w / 2, y + 27);
  pen.globalAlpha = 1;
}

// ----- The menu -----
function drawMenu() {
  const now = performance.now() / 1000;
  drawPartyBackground("#3b1c8c", "#160a3a", now);
  // The title bounces a little.
  bigText("🎲 Party Dash ⭐", canvas.width / 2, 105 + Math.sin(now * 2) * 6, 72, "#ffd24a");
  pen.fillStyle = "rgba(255,255,255,0.8)";
  pen.font = "bold 18px sans-serif";
  pen.fillText("The dice party board game!", canvas.width / 2, 165);

  // The characters, hopping in a row on little stands.
  for (let i = 0; i < 4; i++) {
    const x = canvas.width / 2 + (i - 1.5) * 130, playing = i < playerCount;
    const hop = playing ? Math.abs(Math.sin(now * 3 + i * 0.8)) * 22 : 0;
    pen.globalAlpha = playing ? 1 : 0.25;
    pen.fillStyle = "rgba(0,0,0,0.3)";
    pen.beginPath();
    pen.ellipse(x, 322, 36 - hop / 3, 9, 0, 0, Math.PI * 2);
    pen.fill();
    roundBox(x - 42, 318, 84, 14, 7, playerColors[i], null);
    pen.font = "64px serif";
    pen.fillText(emojiOf(i), x, 280 - hop);
    pen.globalAlpha = 1;
  }

  // The player count picker.
  roundBox(canvas.width / 2 - 170, 352, 340, 56, 28, "rgba(255,255,255,0.12)", "rgba(255,255,255,0.4)", 2);
  const nudge = Math.sin(now * 4) * 4;
  bigText("◀", canvas.width / 2 - 140 - nudge, 381, 30, playerCount > 2 ? "#ffffff" : "#777");
  bigText("▶", canvas.width / 2 + 140 + nudge, 381, 30, playerCount < 4 ? "#ffffff" : "#777");
  bigText(playerCount + " players", canvas.width / 2, 381, 34, "#ffffff");

  // How to play.
  roundBox(110, 425, canvas.width - 220, 110, 16, "rgba(0,0,0,0.3)", null);
  pen.fillStyle = "white";
  pen.font = "17px sans-serif";
  const pads = getPads().length;
  pen.fillText("🎮 Controllers found: " + pads + (pads ? "" : "  (press a button on one to wake it up)"), canvas.width / 2, 447);
  pen.fillText("⭐ Land on a star block with " + starCost + " coins to get a star. Most stars wins!", canvas.width / 2, 472);
  pen.fillText("🔵 +" + blueCoins + " coins   🔴 −" + redCoins + " coins   🟢 ❓ something random   🪧 pick a way", canvas.width / 2, 497);
  pen.fillText("⌨️ No controller? Players use the keys " + playerKeys.slice(0, playerCount).join(" ").toUpperCase() + ". 🌐 Online: room code below.", canvas.width / 2, 522);
  // Blinking "press A".
  if (Math.floor(now * 2) % 2 === 0) bigText("Press A, Space or tap to start!", canvas.width / 2, 565, 24, "#7dff9a");
}

// ----- The winner screen, with a podium -----
function drawGameOver() {
  const now = performance.now() / 1000;
  drawPartyBackground("#5a1c8c", "#1a0a3a", now);
  drawConfetti2D(now, 90);
  // Most stars wins. If stars tie, most coins wins.
  const order = players.map((p, i) => i).sort((a, b) =>
    players[b].stars - players[a].stars || players[b].coins - players[a].coins);
  const winner = order[0];
  bigText("🏆 " + emojiOf(winner) + " Player " + (winner + 1) + " wins! 🏆", canvas.width / 2, 80 + Math.sin(now * 3) * 5, 50, "#ffd24a");

  // Podium blocks: 2nd on the left, 1st in the middle, 3rd and 4th on the right.
  const spots = [{ x: 480, h: 190 }, { x: 300, h: 140 }, { x: 660, h: 100 }, { x: 820, h: 60 }];
  order.forEach((i, place) => {
    const spot = spots[place];
    const baseY = 520, topY = baseY - spot.h;
    roundBox(spot.x - 75, topY, 150, spot.h, 10, ["#ffd700", "#c0c0c0", "#cd7f32", "#7a6a8a"][place], "#2a1d3d", 4);
    bigText(String(place + 1), spot.x, topY + 36, 40, "#ffffff");
    const p = players[i];
    pen.font = "bold 18px sans-serif";
    pen.fillStyle = "#2a1d3d";
    pen.fillText("⭐ " + p.stars + "   🪙 " + p.coins, spot.x, topY + 76 > baseY - 14 ? baseY - 14 : topY + 76);
    // The character on top. The winner jumps for joy.
    const jump = place === 0 ? Math.abs(Math.sin(now * 5)) * 25 : Math.abs(Math.sin(now * 2 + place)) * 6;
    pen.font = (place === 0 ? 80 : 60) + "px serif";
    pen.fillText(emojiOf(i), spot.x, topY - 40 - jump);
    if (place === 0) { pen.font = "40px serif"; pen.fillText("👑", spot.x, topY - 100 - jump); }
  });
  if (Math.floor(now * 2) % 2 === 0) bigText("Press A to play again", canvas.width / 2, 565, 24, "#7dff9a");
}

// ----- Picking your character -----
// The cards are in a row. These numbers say where.
const pickCard = { width: 100, height: 150, gap: 12, top: 140 };
function pickCardX(c) {
  const all = characters.length * pickCard.width + (characters.length - 1) * pickCard.gap;
  return (canvas.width - all) / 2 + c * (pickCard.width + pickCard.gap);
}
// Which card is at this spot on the screen? -1 means none.
function pickCardAt(x, y) {
  if (y < pickCard.top || y > pickCard.top + pickCard.height) return -1;
  return characters.findIndex((_, c) => x >= pickCardX(c) && x <= pickCardX(c) + pickCard.width);
}

function drawPicking() {
  const now = performance.now() / 1000;
  drawPartyBackground("#8c1c6a", "#2a0a3a", now);
  bigText("Choose your character!", canvas.width / 2, 60 + Math.sin(now * 2) * 4, 50, "#ffd24a");
  pen.fillStyle = "white";
  pen.font = "bold 16px sans-serif";
  pen.fillText("◀ ▶ to look, A to pick. No controller? Arrows and Space, or tap an animal.", canvas.width / 2, 108);

  characters.forEach((ch, c) => {
    const x = pickCardX(c), y = pickCard.top;
    const owner = players.findIndex((p) => p.locked && p.character === c);
    const lookers = players.map((p, i) => (!p.locked && p.character === c ? i : -1)).filter((i) => i >= 0);
    roundBox(x, y, pickCard.width, pickCard.height, 14,
      owner >= 0 ? playerColors[owner] : "rgba(255,255,255,0.12)",
      lookers.length ? playerColors[lookers[0]] : "rgba(255,255,255,0.3)", lookers.length ? 5 : 2);
    // Players who are looking at this card get a bouncing arrow with their number.
    lookers.forEach((i, k) => {
      const bob = Math.sin(now * 6 + i) * 4;
      roundBox(x + 8 + k * 30, y - 26 + bob, 28, 20, 8, playerColors[i], "#2a1d3d", 2);
      pen.fillStyle = "#2a1d3d";
      pen.font = "bold 13px sans-serif";
      pen.fillText("P" + (i + 1), x + 22 + k * 30, y - 15 + bob);
    });
    const wiggle = lookers.length ? Math.sin(now * 8) * 0.12 : 0;
    pen.save();
    pen.translate(x + pickCard.width / 2, y + 62);
    pen.rotate(wiggle);
    pen.fillStyle = "white";
    pen.font = "58px serif";
    pen.fillText(ch.emoji, 0, 0);
    pen.restore();
    pen.fillStyle = "white";
    pen.font = "bold 16px sans-serif";
    pen.fillText(ch.name, x + pickCard.width / 2, y + 118);
    if (owner >= 0) bigText("P" + (owner + 1) + " ✅", x + pickCard.width / 2, y + 138, 15, "#ffffff");
  });

  // A panel for each player at the bottom.
  const width = canvas.width / players.length;
  players.forEach((p, i) => {
    const x = i * width + width / 2;
    roundBox(i * width + 14, 330, width - 28, 230, 18, "rgba(0,0,0,0.3)", playerColors[i], 4);
    const hop = p.locked ? Math.abs(Math.sin(now * 5 + i)) * 18 : 0;
    pen.fillStyle = "white";
    pen.font = "80px serif";
    pen.fillText(characters[p.character].emoji, x, 420 - hop);
    bigText("Player " + (i + 1), x, 485, 22, playerColors[i]);
    if (p.locked) bigText("Ready! ✅", x, 525, 22, "#7dff9a");
    else {
      pen.fillStyle = "rgba(255,255,255,0.85)";
      pen.font = "15px sans-serif";
      let how = getPads()[i] ? "🎮 ◀ ▶ then A" : "keyboard or tap";
      if (net.room) how = i === net.mySlot ? "👈 You! ◀ ▶ then A" : "picking...";
      pen.fillText(how, x, 525);
    }
  });
  if (players.every((p) => p.locked)) bigText("Let's party! 🎉", canvas.width / 2, 300, 34, "#ffffff");
}
