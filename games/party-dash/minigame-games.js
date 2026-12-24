// ===== THE MINI-GAMES =====
// Each mini-game is a list of small jobs:
//   start  - set things up          press - a player pressed their button
//   tick   - runs every moment      over  - is it finished?
//   finish - last scores            drawMiddle / drawCard / drawTop / scene - pictures
// Scores: bigger is better. -999 or less means you didn't make it (no coins).
// Want a new mini-game? Copy one of these and change it!

const miniGameList = [
  // ----- ⚡ BUTTON MASH -----
  {
    name: "⚡ Button Mash", help: "Press your button as fast as you can!", colors: ["#e0482f", "#5a1010"],
    start() {},
    press(m, i) { m.scores[i]++; m.notes[i] = m.scores[i] + " presses"; },
    over(m) { return m.time >= mashSeconds; },
    finish(m) { m.scores.forEach((s, i) => { if (s === 0) { m.scores[i] = -999; m.notes[i] = "No presses 😴"; } }); },
    drawMiddle(m) { bigText((mashSeconds - m.time).toFixed(1), canvas.width / 2, 160, 70, "#ffffff"); },
    drawCard(m, i, card, now) {
      const height = Math.min(200, Math.max(0, m.scores[i]) * 4);
      const bar = pen.createLinearGradient(0, 480, 0, 280);
      bar.addColorStop(0, playerColors[i]);
      bar.addColorStop(1, "#ffffff");
      roundBox(card.x - 32, 480 - height, 64, Math.max(8, height), 10, bar, "rgba(255,255,255,0.6)", 2);
      if (height > 10 && m.phase === "play") { pen.fillStyle = "white"; pen.font = "22px serif"; pen.fillText("⚡", card.x + Math.sin(now * 20 + i) * 20, 470 - height); }
      drawBuddy(i, card.x, 285, 62, jumpOf(i, now));
    },
    scene(m, now) {
      pen.fillStyle = "white";
      pen.font = "60px serif";
      for (let k = 0; k < 4; k++) {
        pen.globalAlpha = Math.max(0, Math.sin(now * 7 + k * 2)) * 0.6;
        pen.fillText("⚡", [70, 890, 140, 820][k], [120, 150, 190, 80][k]);
      }
      pen.globalAlpha = 1;
    },
  },

  // ----- 🤠 QUICK DRAW -----
  {
    name: "🤠 Quick Draw", help: "Wait for GO! then press first. Too early and you're out!", colors: ["#f2a65a", "#7a3b12"],
    start(m) { m.data.goAt = 1.5 + Math.random() * 3; },
    press(m, i) {
      m.done[i] = true;
      if (m.time < m.data.goAt) { m.scores[i] = -999; m.notes[i] = "Too early! 😬"; return; }
      const wait = m.time - m.data.goAt;
      m.scores[i] = -wait; // faster = higher score
      m.notes[i] = wait.toFixed(2) + " sec";
    },
    over(m) { return m.done.every((d) => d) || m.time > m.data.goAt + 3; },
    finish(m) { m.done.forEach((d, i) => { if (!d) { m.scores[i] = -1000; m.notes[i] = "Too slow! 🐌"; } }); },
    colorsNow(m) {
      if (m.phase !== "play") return this.colors;
      return m.time >= m.data.goAt ? ["#3ee07a", "#0f5a2a"] : ["#c0392b", "#4a0f0f"];
    },
    drawMiddle(m, now) {
      const go = m.time >= m.data.goAt, shake = go ? Math.sin(now * 60) * 4 : 0;
      bigText(go ? "GO!!!" : "Wait...", canvas.width / 2 + shake, 160, go ? 96 : 64, go ? "#ffffff" : "#ffd0d0");
    },
    drawCard(m, i, card, now) {
      // Everyone holds a little water pistol and "draws" when they press.
      const drew = m.done[i];
      drawBuddy(i, card.x, 300, 62, jumpOf(i, now));
      pen.font = "40px serif";
      pen.fillText(drew ? "🔫" : "🤚", card.x + 45, drew ? 300 : 340);
      if (drew && m.scores[i] > -999) { pen.font = "28px serif"; pen.fillText("💦", card.x + 85, 290); }
      pen.font = "36px serif";
      pen.fillText("🌵", card.left + 24, 440);
    },
    scene(m, now) {
      pen.fillStyle = "white";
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
      pen.fillText("🌾", 0, 0); // a tumbleweed rolling by
      pen.restore();
      pen.globalAlpha = 1;
    },
  },

  // ----- ⏱️ STOP AT 5 -----
  {
    name: "⏱️ Stop at " + stopTarget, help: "The timer hides! Press when you think it's " + stopTarget + " seconds.", colors: ["#2f8fb8", "#0c2c45"],
    start() {},
    press(m, i) {
      m.done[i] = true;
      m.scores[i] = -Math.abs(m.time - stopTarget); // closer = higher score
      m.notes[i] = m.time.toFixed(2) + " sec";
    },
    over(m) { return m.done.every((d) => d) || m.time > stopTarget * 2; },
    finish(m) { m.done.forEach((d, i) => { if (!d) { m.scores[i] = -1000; m.notes[i] = "Too slow! 🐌"; } }); },
    drawMiddle(m) { drawStopClock(canvas.width / 2, 160, m.time); },
    drawCard(m, i, card, now) {
      drawBuddy(i, card.x, 300, 62, jumpOf(i, now));
      pen.font = "34px serif";
      pen.fillText(m.done[i] ? "✋" : "🤔", card.x + 50, 260);
      if (m.done[i] && m.phase === "results") {
        const off = Math.abs(m.time >= 0 ? -m.scores[i] : 0);
        pen.fillStyle = "white";
        pen.font = "bold 16px sans-serif";
        if (m.scores[i] > -999) pen.fillText(off.toFixed(2) + "s off", card.x, 470);
      }
    },
    scene(m, now) {
      pen.fillStyle = "white";
      pen.font = "44px serif";
      pen.globalAlpha = 0.35;
      for (let k = 0; k < 4; k++) pen.fillText(["⏰", "⏱️", "⌛", "🕐"][k], [70, 890, 150, 810][k] + Math.sin(now + k) * 10, [110, 130, 190, 200][k]);
      pen.globalAlpha = 1;
    },
  },

  // ----- 🎈 BALLOON POP -----
  {
    name: "🎈 Balloon Pop", help: "Pump your balloon! Each one pops at a secret size. First to POP wins!", colors: ["#ff8fc7", "#6a1b4d"],
    start(m) {
      m.data.popAt = players.map(() => 25 + Math.floor(Math.random() * 20));
      m.data.pumps = players.map(() => 0);
      m.data.popTime = players.map(() => -1);
    },
    press(m, i) {
      m.data.pumps[i]++;
      if (m.data.pumps[i] >= m.data.popAt[i]) {
        m.done[i] = true;
        m.data.popTime[i] = m.time;
        m.scores[i] = 1000 - m.time; // popping sooner is better
        m.notes[i] = "💥 POP! " + m.time.toFixed(1) + "s";
      } else {
        m.scores[i] = m.data.pumps[i]; // not popped: more pumps is better
        m.notes[i] = m.data.pumps[i] + " pumps";
      }
    },
    over(m) { return m.done.every((d) => d) || m.time > balloonSeconds; },
    finish(m) { m.scores.forEach((s, i) => { if (s === 0) { m.scores[i] = -999; m.notes[i] = "No air! 😴"; } }); },
    drawMiddle(m) { bigText((balloonSeconds - m.time).toFixed(1), canvas.width / 2, 160, 64, "#ffffff"); },
    drawCard(m, i, card, now) {
      const pumps = m.data.pumps[i], popped = m.data.popTime[i] >= 0;
      const push = jumpOf(i, now); // the pump handle goes down when you press
      // The pump and its hose.
      const px = card.x + 40;
      roundBox(px - 14, 430, 28, 45, 6, "#555", "#222", 2);
      pen.fillStyle = "#333";
      pen.fillRect(px - 3, 405 + push * 0.6, 6, 30);
      pen.fillRect(px - 18, 402 + push * 0.6, 36, 7);
      pen.strokeStyle = "#333";
      pen.lineWidth = 4;
      pen.beginPath();
      pen.moveTo(px, 470);
      pen.quadraticCurveTo(card.x + 10, 485, card.x, 440);
      pen.stroke();
      drawBuddy(i, card.x - 45, 445, 44, push * 0.3);
      const r = 14 + pumps * 1.9;
      const cy = 430 - r;
      if (!popped) {
        // The balloon wobbles and gets bigger with every pump.
        const wobble = Math.sin(now * 5 + i) * 2;
        pen.strokeStyle = "#ddd";
        pen.lineWidth = 2;
        pen.beginPath();
        pen.moveTo(card.x, cy + r);
        pen.lineTo(card.x, 440);
        pen.stroke();
        pen.fillStyle = playerColors[i];
        pen.beginPath();
        pen.ellipse(card.x + wobble, cy, r * 0.9, r, 0, 0, Math.PI * 2);
        pen.fill();
        pen.strokeStyle = "rgba(0,0,0,0.25)";
        pen.stroke();
        pen.fillStyle = "rgba(255,255,255,0.45)"; // shine
        pen.beginPath();
        pen.ellipse(card.x + wobble - r * 0.35, cy - r * 0.4, r * 0.18, r * 0.28, -0.5, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = playerColors[i];
        pen.beginPath(); // the knot
        pen.moveTo(card.x - 5, cy + r + 6);
        pen.lineTo(card.x + 5, cy + r + 6);
        pen.lineTo(card.x, cy + r - 2);
        pen.fill();
        if (r > 50) { pen.fillStyle = "white"; pen.font = "22px serif"; pen.fillText("😬", card.x + r * 0.6, cy - r * 0.7); }
      } else {
        // POP! Bits fly out and the word gets big.
        const since = (m.phase === "play" ? m.time : 5) - m.data.popTime[i];
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2, d = 20 + Math.min(1, since * 3) * 70;
          pen.fillStyle = k % 2 ? playerColors[i] : "#ffffff";
          pen.fillRect(card.x + Math.cos(a) * d - 4, cy + Math.sin(a) * d - 4, 8, 8);
        }
        bigText("POP!", card.x, cy, 30 + Math.min(1, since * 4) * 20, "#ffd24a");
      }
    },
    scene(m, now) {
      pen.fillStyle = "white";
      pen.font = "40px serif";
      for (let k = 0; k < 6; k++) {
        pen.globalAlpha = 0.5;
        const y = 220 - ((now * 30 + k * 60) % 260);
        pen.fillText("🎈", [60, 900, 120, 840, 30, 930][k], y);
      }
      pen.globalAlpha = 1;
    },
  },

  // ----- 🪢 JUMP ROPE -----
  {
    name: "🪢 Jump Rope", help: "Press to jump over the rope! It gets faster. Last one jumping wins!", colors: ["#5ad1a0", "#0f4a3a"],
    start(m) {
      m.data.jumpAt = players.map(() => -10);
      m.data.outAt = players.map(() => -1);
      m.data.swings = 0;
    },
    // Where the rope is: 0 = over your head, π (half a turn) = on the ground.
    ropeAngle(t) { return Math.PI * 2 * (t / ropeSeconds + (t * t) / 90); },
    press(m, i) { if (m.time - m.data.jumpAt[i] > jumpTime) m.data.jumpAt[i] = m.time; },
    tick(m) {
      // Each time the rope hits the ground, anyone not in the air trips.
      const swings = Math.floor((this.ropeAngle(m.time) - Math.PI) / (Math.PI * 2)) + 1;
      if (swings > m.data.swings) {
        m.data.swings = swings;
        players.forEach((_, i) => {
          if (m.done[i] || m.time - m.data.jumpAt[i] <= jumpTime) return;
          m.done[i] = true;
          m.data.outAt[i] = m.time;
          m.scores[i] = m.time; // lasting longer is better
          m.notes[i] = "Tripped! " + swings + " jumps";
        });
        players.forEach((_, i) => { if (!m.done[i]) m.notes[i] = swings + " jumps"; });
      }
    },
    over(m) { return m.done.filter((d) => !d).length <= 1 || m.time > 25; },
    finish(m) { m.done.forEach((d, i) => { if (!d) { m.scores[i] = 100 + m.time; m.notes[i] = "Last one jumping! 🏆"; } }); },
    drawMiddle(m) {
      bigText(m.data.swings + " jumps", canvas.width / 2, 150, 54, "#ffffff");
      pen.fillStyle = "white";
      pen.font = "bold 16px sans-serif";
      pen.fillText("Speed: " + "🔥".repeat(1 + Math.floor(m.time / 6)), canvas.width / 2, 195);
    },
    drawCard(m, i, card, now) {
      const t = m.phase === "play" ? m.time : 0;
      const angle = this.ropeAngle(t);
      const ground = 470;
      pen.fillStyle = "#3a8a4a";
      pen.fillRect(card.left, ground + 8, card.width, 40); // grass
      const out = m.data.outAt[i] >= 0;
      // The rope: a curve between two poles. In front of you or behind you.
      const front = Math.sin(angle) > 0;
      const drawRope = () => {
        const midY = 360 - Math.cos(angle) * 115;
        pen.strokeStyle = front ? "#ffffff" : "rgba(255,255,255,0.45)";
        pen.lineWidth = front ? 5 : 3;
        pen.beginPath();
        pen.moveTo(card.left + 14, 400);
        pen.quadraticCurveTo(card.x, midY * 2 - 400, card.left + card.width - 14, 400);
        pen.stroke();
      };
      pen.fillStyle = "#8b5a2b";
      pen.fillRect(card.left + 8, 395, 10, ground - 387);
      pen.fillRect(card.left + card.width - 18, 395, 10, ground - 387);
      if (!front) drawRope();
      if (out) {
        // Tripped: lying down, seeing stars.
        pen.save();
        pen.translate(card.x, ground - 10);
        pen.rotate(Math.PI / 2);
        pen.fillStyle = "white";
        pen.font = "54px serif";
        pen.fillText(emojiOf(i), 0, 0);
        pen.restore();
        pen.font = "26px serif";
        pen.fillText("💫", card.x + Math.sin(now * 4) * 12, ground - 55);
      } else {
        const air = (t - m.data.jumpAt[i]) / jumpTime;
        const lift = air >= 0 && air <= 1 ? Math.sin(air * Math.PI) * 75 : 0;
        drawBuddy(i, card.x, ground - 30, 54, lift);
      }
      if (front) drawRope();
    },
  },

  // ----- 💣 HOT POTATO -----
  {
    name: "💣 Hot Potato", help: "Got the bomb? Press to pass it, fast! Don't hold it when it goes BOOM!", colors: ["#ff7b39", "#4a1505"],
    start(m) {
      m.data.holder = Math.floor(Math.random() * players.length);
      m.data.prev = m.data.holder;
      m.data.lastPass = -1;
      m.data.explodeAt = 6 + Math.random() * 7; // secret!
      m.data.boomAt = -1;
      m.data.passes = players.map(() => 0);
    },
    press(m, i) {
      if (i !== m.data.holder || m.data.boomAt >= 0 || m.time - m.data.lastPass < 0.2) return;
      m.data.passes[i]++;
      m.notes[i] = m.data.passes[i] + " passes";
      m.data.prev = i;
      m.data.holder = (i + 1) % players.length; // to the next player
      m.data.lastPass = m.time;
    },
    tick(m) { if (m.time >= m.data.explodeAt && m.data.boomAt < 0) m.data.boomAt = m.time; },
    over(m) { return m.data.boomAt >= 0 && m.time > m.data.boomAt + 1.5; },
    finish(m) {
      players.forEach((_, i) => {
        m.scores[i] = m.data.passes[i]; // more passes is better
        m.notes[i] = m.data.passes[i] + " passes";
      });
      m.scores[m.data.holder] = -999;
      m.notes[m.data.holder] = "💥 KABOOM!";
    },
    drawMiddle(m, now) {
      if (m.data.boomAt >= 0) {
        bigText("💥 BOOM! 💥", canvas.width / 2 + Math.sin(now * 50) * 6, 160, 80, "#ffd24a");
      } else {
        const pulse = 1 + Math.sin(now * (6 + m.time)) * 0.08;
        bigText("Pass it!", canvas.width / 2, 160, 56 * pulse, "#ffffff");
      }
    },
    drawCard(m, i, card, now) {
      const holding = i === m.data.holder;
      const boom = m.data.boomAt >= 0 && holding;
      if (holding && !boom) { // the holder's card flashes red
        pen.fillStyle = "rgba(255,40,40," + (0.2 + Math.abs(Math.sin(now * 8)) * 0.25) + ")";
        pen.fillRect(card.left, card.top, card.width, card.bottom - card.top);
      }
      const shake = holding && !boom ? Math.sin(now * 40) * 3 : 0;
      drawBuddy(i, card.x + shake, 330, 62, jumpOf(i, now));
      if (boom) {
        // Covered in soot, with smoke.
        pen.fillStyle = "rgba(30,30,30,0.6)";
        pen.beginPath();
        pen.arc(card.x, 330, 34, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = "white";
        pen.font = "30px serif";
        for (let k = 0; k < 3; k++) pen.fillText("💨", card.x - 30 + k * 30, 270 - ((now * 40 + k * 15) % 40));
      } else if (holding) {
        pen.font = "26px serif";
        pen.fillText("💦", card.x + 34, 295);
        if (Math.floor(now * 4) % 2 === 0) bigText("PASS!", card.x, 455, 26, "#ff5252");
      }
    },
    // The bomb flies from card to card.
    drawTop(m, now) {
      const width = canvas.width / players.length;
      const fly = Math.min(1, (m.time - m.data.lastPass) / 0.2);
      const fromX = m.data.prev * width + width / 2, toX = m.data.holder * width + width / 2;
      const x = m.data.lastPass < 0 ? toX : fromX + (toX - fromX) * fly;
      const y = 395 - Math.sin(fly * Math.PI) * 120;
      if (m.data.boomAt >= 0) {
        const grow = Math.min(1, (m.time - m.data.boomAt) * 3);
        pen.fillStyle = "white";
        pen.font = Math.round(60 + grow * 80) + "px serif";
        pen.fillText("💥", toX, 340);
        return;
      }
      pen.fillStyle = "white";
      pen.font = "46px serif";
      pen.fillText("💣", x + Math.sin(now * 30) * 2, y);
      pen.font = "20px serif";
      pen.fillText("✨", x + 16, y - 26 + Math.sin(now * 20) * 3); // the burning fuse
    },
  },

  // ----- 🎣 GONE FISHING -----
  {
    name: "🎣 Gone Fishing", help: "Wait for a big tug on your bobber, then press fast! Little nibbles are tricks.", colors: ["#7fd1ff", "#0f3a6a"],
    start(m) {
      m.data.biteAt = players.map(() => 2.5 + Math.random() * 6);
      // Tricky little nibbles before the real bite.
      m.data.nibbles = m.data.biteAt.map((bite) => {
        const list = [];
        for (let k = 0; k < 3; k++) if (Math.random() < 0.6) list.push(0.8 + Math.random() * (bite - 1.6));
        return list;
      });
      m.data.caughtAt = players.map(() => -1);
      m.data.fish = players.map(() => "");
    },
    press(m, i) {
      const bite = m.data.biteAt[i];
      m.done[i] = true;
      if (m.time < bite) { m.scores[i] = -999; m.notes[i] = "Scared it! 🙀"; return; }
      const reaction = m.time - bite;
      // Faster catches get cooler fish!
      const fish = reaction < 0.25 ? "🦈" : reaction < 0.4 ? "🐡" : reaction < 0.6 ? "🐠" : "🐟";
      m.data.caughtAt[i] = m.time;
      m.data.fish[i] = fish;
      m.scores[i] = -reaction;
      m.notes[i] = fish + " " + reaction.toFixed(2) + "s";
    },
    tick(m) {
      players.forEach((_, i) => {
        if (!m.done[i] && m.time > m.data.biteAt[i] + biteWindow) {
          m.done[i] = true;
          m.scores[i] = -1000;
          m.notes[i] = "Got away! 💨";
        }
      });
    },
    over(m) { return m.done.every((d) => d); },
    drawMiddle(m) { bigText("Shhh... 🤫", canvas.width / 2, 160, 52, "#ffffff"); },
    drawCard(m, i, card, now) {
      const t = m.phase === "play" ? m.time : 0;
      const water = 400;
      // Water with little waves.
      pen.fillStyle = "#2f7fc8";
      pen.fillRect(card.left, water, card.width, card.bottom - water);
      pen.strokeStyle = "rgba(255,255,255,0.4)";
      pen.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        pen.beginPath();
        for (let x = card.left; x < card.left + card.width; x += 8) {
          const y = water + 20 + k * 30 + Math.sin(x * 0.08 + now * 2 + k) * 3;
          if (x === card.left) pen.moveTo(x, y); else pen.lineTo(x, y);
        }
        pen.stroke();
      }
      // The dock and you sitting on it.
      pen.fillStyle = "#8b5a2b";
      pen.fillRect(card.left, water - 12, card.width * 0.45, 14);
      pen.fillRect(card.left + 20, water, 8, 40);
      const bx = card.x + card.width * 0.25;
      const sitX = card.left + card.width * 0.22;
      drawBuddy(i, sitX, water - 40, 50, 0);
      // The bobber: it dips a little for a nibble and a lot for a real bite.
      const bite = m.data.biteAt[i];
      const biting = t >= bite && t <= bite + biteWindow && !m.done[i];
      const nibble = m.data.nibbles[i].some((n) => Math.abs(t - n) < 0.2);
      let dip = Math.sin(now * 3 + i) * 2;
      if (nibble && !m.done[i]) dip += 6;
      if (biting) dip += 16 + Math.sin(now * 30) * 3;
      // The rod and the line.
      const tipX = sitX + 50, tipY = water - 110;
      pen.strokeStyle = "#5a3b1e";
      pen.lineWidth = 4;
      pen.beginPath();
      pen.moveTo(sitX + 15, water - 35);
      pen.lineTo(tipX, tipY);
      pen.stroke();
      pen.strokeStyle = "rgba(255,255,255,0.8)";
      pen.lineWidth = 1.5;
      pen.beginPath();
      pen.moveTo(tipX, tipY);
      pen.lineTo(bx, water + dip - 6);
      pen.stroke();
      if (m.data.caughtAt[i] < 0) {
        pen.fillStyle = "#e02020";
        pen.beginPath();
        pen.arc(bx, water + dip - 6, 8, Math.PI, 0);
        pen.fill();
        pen.fillStyle = "#ffffff";
        pen.beginPath();
        pen.arc(bx, water + dip - 6, 8, 0, Math.PI);
        pen.fill();
      }
      if (nibble || biting) { // ripples
        pen.strokeStyle = "rgba(255,255,255,0.7)";
        pen.beginPath();
        pen.ellipse(bx, water + 2, 14 + (now * 40) % 16, 4, 0, 0, Math.PI * 2);
        pen.stroke();
      }
      if (biting) bigText("❗", sitX, water - 100, 34, "#ff3b3b");
      // A caught fish flies up out of the water.
      if (m.data.caughtAt[i] >= 0) {
        const since = Math.min(1, ((m.phase === "play" ? m.time : 9) - m.data.caughtAt[i]) / 0.7);
        pen.fillStyle = "white";
        pen.font = Math.round(30 + since * 20) + "px serif";
        pen.fillText(m.data.fish[i], bx + (sitX - bx) * since, water - Math.sin(since * Math.PI * 0.8) * 150 - since * 30);
      }
      if (m.notes[i].startsWith("Got away") || m.notes[i].startsWith("Scared")) {
        pen.fillStyle = "white";
        pen.font = "30px serif";
        pen.fillText("🐟", bx - 70 + ((now * 50) % 110), water + 50); // swimming away
      }
    },
    scene(m, now) {
      pen.fillStyle = "white";
      pen.font = "50px serif";
      pen.globalAlpha = 0.8;
      pen.fillText("☁️", ((now * 15) % 1100) - 70, 120);
      pen.fillText("☁️", ((now * 10 + 500) % 1100) - 70, 190);
      pen.fillText("🌞", 880, 60);
      pen.globalAlpha = 1;
    },
  },
];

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
    bigText(time.toFixed(1), x + 100, y, 36, "#ffffff");
  } else {
    bigText("?", x, y + 4, 60, "#b05cff");
  }
}
