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
const scorePulse = { coins: [], stars: [], when: [], shown: [] };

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
    // The coin number counts up or down instead of jumping.
    let shown = scorePulse.shown[i] === undefined ? player.coins : scorePulse.shown[i];
    shown += Math.sign(player.coins - shown) * Math.min(0.35, Math.abs(player.coins - shown));
    if (Math.abs(player.coins - shown) > 40) shown = player.coins;
    scorePulse.shown[i] = shown;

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
    pen.fillText("⭐" + player.stars + "  🪙" + Math.round(shown), x + 58, 33);
    pen.font = "12px sans-serif";
    pen.fillStyle = "rgba(255,255,255,0.75)";
    const who = net.room ? (i === net.mySlot ? "👈 you" : "") : pads[i] ? "🎮 controller" : "key " + playerKeys[i].toUpperCase();
    pen.fillText(who, x + 58, 52);
  });
  // The choice cards need this spot for their hint.
  if (state !== "choosing" && state !== "buying") drawRoundPill(now);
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
  pen.fillText("⭐ Land on a star: FREE! Pass a star: buy it for " + starCost + " coins. Most stars wins!", canvas.width / 2, 472);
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
    // The podium rises up: last place first, and the winner at the end.
    const rise = popOut((screenAge(now) - 0.5 - (order.length - 1 - place) * 0.45) * 2);
    const height = Math.max(1, spot.h * rise);
    const baseY = 520, topY = baseY - height;
    if (rise <= 0.02) return;
    roundBox(spot.x - 75, topY, 150, height, 10, ["#ffd700", "#c0c0c0", "#cd7f32", "#7a6a8a"][place], "#2a1d3d", 4);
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
// The cards are in rows. These numbers say where.
const pickCard = { width: 205, height: 132, gap: 14, top: 92, perRow: 4 };
function pickCardSpot(c) {
  const all = pickCard.perRow * (pickCard.width + pickCard.gap) - pickCard.gap;
  return {
    x: (canvas.width - all) / 2 + (c % pickCard.perRow) * (pickCard.width + pickCard.gap),
    y: pickCard.top + Math.floor(c / pickCard.perRow) * (pickCard.height + pickCard.gap),
  };
}
// Which card is at this spot on the screen? -1 means none.
function pickCardAt(x, y) {
  return characters.findIndex((_, c) => {
    const card = pickCardSpot(c);
    return x >= card.x && x <= card.x + pickCard.width && y >= card.y && y <= card.y + pickCard.height;
  });
}

function drawPicking() {
  const now = performance.now() / 1000;
  drawPartyBackground("#8c1c6a", "#2a0a3a", now);
  // Say whose go it is. Online, that's always you until you're ready.
  const next = net.room ? net.mySlot : players.findIndex((p) => !p.locked);
  const picking = next >= 0 && !players[next].locked;
  const title = picking ? "Player " + (next + 1) + ": tap your animal!" : players.every((p) => p.locked) ? "Let's party! 🎉" : "Waiting for friends...";
  bigText(title, canvas.width / 2, 36, 40, picking ? playerColors[next] : "#ffd24a");
  pen.fillStyle = "white";
  pen.font = "bold 16px sans-serif";
  pen.fillText("Or press its number.  Or ◀ ▶ then A (Space on a keyboard).", canvas.width / 2, 74);

  characters.forEach((ch, c) => {
    const { x, y } = pickCardSpot(c);
    // Cards pop in one after another, growing from their middle.
    const grow = Math.max(0.01, popOut((screenAge(now) - 0.25 - c * 0.06) * 3));
    pen.save();
    pen.translate(x + pickCard.width / 2, y + pickCard.height / 2);
    pen.scale(grow, grow);
    pen.translate(-x - pickCard.width / 2, -y - pickCard.height / 2);
    const owner = players.findIndex((p) => p.locked && p.character === c);
    const lookers = players.map((p, i) => (!p.locked && p.character === c ? i : -1)).filter((i) => i >= 0);
    roundBox(x, y, pickCard.width, pickCard.height, 16,
      owner >= 0 ? playerColors[owner] : "rgba(255,255,255,0.16)",
      lookers.length ? playerColors[lookers[0]] : "rgba(255,255,255,0.4)", lookers.length ? 6 : 2);
    pen.save();
    // Animals you look at jump. The others just sway.
    pen.translate(x + pickCard.width / 2, y + 56 - (lookers.length ? Math.abs(Math.sin(now * 6)) * 12 : 0));
    pen.rotate(Math.sin(now * (lookers.length ? 8 : 2) + c) * (lookers.length ? 0.14 : 0.05) * animationPower);
    pen.fillStyle = "white";
    pen.font = "72px serif";
    pen.fillText(ch.emoji, 0, 0);
    pen.restore();
    bigText(owner >= 0 ? "P" + (owner + 1) + " ✅" : ch.name, x + pickCard.width / 2, y + 113, 20, "#ffffff");
    pen.fillStyle = "rgba(255,255,255,0.8)";
    pen.font = "bold 16px sans-serif";
    pen.fillText(String(c + 1), x + pickCard.width - 16, y + 18);
    // A tag for each player who is looking at this card.
    lookers.forEach((i, k) => {
      roundBox(x + 8 + k * 32, y + 8, 30, 22, 8, playerColors[i], "#2a1d3d", 2);
      pen.fillStyle = "#2a1d3d";
      pen.font = "bold 14px sans-serif";
      pen.fillText("P" + (i + 1), x + 23 + k * 32, y + 20);
    });
    pen.restore();
  });

  // A panel for each player at the bottom.
  const width = canvas.width / players.length;
  players.forEach((p, i) => {
    const x = i * width + width / 2;
    roundBox(i * width + 14, 388, width - 28, 196, 18, "rgba(0,0,0,0.3)", playerColors[i], i === next && picking ? 7 : 3);
    const hop = p.locked ? Math.abs(Math.sin(now * 5 + i)) * 14 : 0;
    pen.fillStyle = "white";
    pen.font = "70px serif";
    pen.fillText(characters[p.character].emoji, x, 455 - hop);
    bigText("Player " + (i + 1), x, 515, 22, playerColors[i]);
    if (p.locked) bigText("Ready! ✅", x, 552, 22, "#7dff9a");
    else {
      pen.fillStyle = "rgba(255,255,255,0.85)";
      pen.font = "15px sans-serif";
      let how = getPads()[i] ? "🎮 ◀ ▶ then A" : i === next ? "👆 your go!" : "you're next...";
      if (net.room) how = i === net.mySlot ? "👈 You!" : "picking...";
      pen.fillText(how, x, 552);
    }
  });
}

// ----- Big choice cards: which path, and buy a star? -----
const choiceColors = ["#3fa9ff", "#ff9f43"]; // left card, right card (the arrows match)
const choiceCard = { width: 424, height: 146, gap: 20, top: 404 };
function choiceCardX(i) {
  return canvas.width / 2 + (i === 0 ? -choiceCard.width - choiceCard.gap / 2 : choiceCard.gap / 2);
}

// Which choice is at this spot on the screen? You can tap a card, or an arrow on the board.
function choiceAt(x, y) {
  if (state !== "choosing" && state !== "buying") return -1;
  for (let i = 0; i < 2; i++) {
    const left = choiceCardX(i);
    if (x >= left && x <= left + choiceCard.width && y >= choiceCard.top && y <= choiceCard.top + choiceCard.height) return i;
  }
  if (state === "buying") return -1;
  // In 3D we find where each arrow shows up on the flat screen.
  return spaces[players[turn].space].next.findIndex((option) => {
    const spot = arrowSpot(option);
    const onScreen = toScreen(spot.x / unit3D, 0.5, spot.y / unit3D);
    return onScreen && Math.hypot(onScreen.x - x, onScreen.y - y) < 60;
  });
}

// The next few spaces down a path. It stops at another fork.
function spacesAhead(first, count) {
  const list = [first];
  while (list.length < count && spaces[list[list.length - 1]].next.length === 1) list.push(spaces[list[list.length - 1]].next[0]);
  return list;
}

function drawChoiceCards(myTurn) {
  const now = performance.now() / 1000;
  const buying = state === "buying";
  const who = emojiOf(turn) + " Player " + (turn + 1);
  let title = buying ? who + ": buy this star?" : who + ": pick a way!";
  if (!myTurn) title = who + " is choosing...";
  bigText(title, canvas.width / 2, choiceCard.top - 28, 32, "#ffffff");

  for (let i = 0; i < 2; i++) {
    // The cards jump up from the bottom, and the lit one bobs.
    pen.save();
    pen.translate(0, (1 - popOut((stateAge(now) - i * 0.08) * 3.5)) * 260 + (i === choice ? Math.sin(now * 5) * 3 : 0));
    const x = choiceCardX(i), y = choiceCard.top, middle = x + choiceCard.width / 2, picked = i === choice;
    if (picked) { pen.shadowColor = "#ffffff"; pen.shadowBlur = 16 + Math.sin(now * 6) * 8; }
    roundBox(x, y, choiceCard.width, choiceCard.height, 20, "rgba(20,12,40,0.9)", picked ? "#ffffff" : choiceColors[i], picked ? 7 : 4);
    pen.shadowBlur = 0;
    roundBox(x + 12, y + 12, 34, 34, 10, choiceColors[i], null);
    bigText(String(i + 1), x + 29, y + 29, 22, "#ffffff");
    if (buying) {
      bigText(i === 0 ? "⭐ YES! Buy it!" : "👋 No thanks", middle, y + 50, 32, "#ffffff");
      const coins = players[turn].coins;
      pen.font = "bold 19px sans-serif";
      pen.fillStyle = "white";
      pen.fillText(i === 0 ? "🪙 " + coins + "  ➜  🪙 " + (coins - starCost) : "Keep my 🪙 " + coins, middle, y + 98);
    } else {
      drawPathCard(spaces[players[turn].space].next[i], x, y, middle);
    }
    pen.restore();
  }
  if (myTurn) {
    bigText("👆 Tap a card.  Or ◀ ▶ then A or Space.", canvas.width / 2, choiceCard.top + choiceCard.height + 28, 18, "#ffffff");
  }
}

// One path: its name, and a peek at its next spaces. The ring shows where you'll stop.
function drawPathCard(first, x, y, middle) {
  bigText(spaces[first].route, middle + 16, y + 30, 26, "#ffffff");
  const ahead = spacesAhead(first, 7);
  const looks = { blue: ["#2f7bff", "+"], red: ["#e63946", "−"], lucky: ["#22b866", "?"], fork: ["#8e44ad", "Y"], start: ["#ffffff", ""] };
  ahead.forEach((s, k) => {
    const dotX = middle + (k - (ahead.length - 1) / 2) * 54, dotY = y + 78, star = starSpaces.includes(s);
    const [color, sign] = looks[spaces[s].type];
    pen.fillStyle = star ? "#ffd700" : color;
    pen.beginPath();
    pen.arc(dotX, dotY, 19, 0, Math.PI * 2);
    pen.fill();
    bigText(star ? "⭐" : sign, dotX, dotY, 20, "#ffffff");
    if (k === stepsLeft - 1) {
      pen.strokeStyle = "#ffffff";
      pen.lineWidth = 4;
      pen.beginPath();
      pen.arc(dotX, dotY, 24, 0, Math.PI * 2);
      pen.stroke();
      pen.font = "bold 14px sans-serif";
      pen.fillStyle = "white";
      pen.fillText(star ? "FREE star!" : "you stop here", dotX, y + 120);
    }
  });
}
