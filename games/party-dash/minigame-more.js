// ===== MORE MINI-GAMES =====
// These work just like the ones in minigame-games.js: start, press, tick,
// over, finish, and drawing parts. push() adds them to the same list.

// No points means no coins. Lots of games use this at the end.
function noPointsNoCoins(m, words) {
  m.scores.forEach((s, i) => { if (s <= 0) { m.scores[i] = -999; m.notes[i] = words; } });
}
// One emoji, always solid (emoji copy the see-through-ness of the last color).
function drawEmoji(emoji, x, y, size) {
  pen.fillStyle = "white";
  pen.font = Math.round(size) + "px serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(emoji, x, y);
}

miniGameList.push(
  // ----- 🚦 RED LIGHT -----
  {
    name: "🚦 Red Light", help: "Mash to run on GREEN! Stop on RED, or you get sent back!", colors: ["#4aa3df", "#1d3b2a"],
    start(m) {
      m.data.steps = players.map(() => 0);
      m.data.caughtAt = players.map(() => -9);
      // The lights: a list of [when it ends, color], made before the race starts.
      m.data.lights = [];
      let t = 0;
      while (t < raceSeconds + 1) { // a little extra, so the lights never run out
        t += 1.4 + Math.random() * 1.8; m.data.lights.push([t, "green"]);
        t += 0.5; m.data.lights.push([t, "yellow"]);
        t += 1 + Math.random() * 1.2; m.data.lights.push([t, "red"]);
      }
    },
    lightNow(m) {
      const t = playTime(m), i = m.data.lights.findIndex(([end]) => t < end);
      return { color: m.data.lights[i][1], since: t - (i ? m.data.lights[i - 1][0] : 0) };
    },
    press(m, i) {
      const light = this.lightNow(m);
      if (light.color === "red") {
        if (light.since < 0.3 || m.time - m.data.caughtAt[i] < 0.6) return; // a tiny bit of time to stop
        m.data.steps[i] = Math.max(0, m.data.steps[i] - 6);
        m.data.caughtAt[i] = m.time;
        m.notes[i] = "Caught! 🚨";
      } else {
        m.data.steps[i]++;
        m.notes[i] = m.data.steps[i] + " / " + raceSteps;
      }
      m.scores[i] = m.data.steps[i];
      if (m.data.steps[i] >= raceSteps) {
        m.done[i] = true;
        m.scores[i] = 1000 - m.time; // finishing sooner is better
        m.notes[i] = "🏁 " + m.time.toFixed(1) + "s";
      }
    },
    over(m) { return m.done.every((d) => d) || m.time >= raceSeconds; },
    finish(m) { noPointsNoCoins(m, "Didn't move 😴"); },
    drawMiddle(m) {
      const light = this.lightNow(m).color;
      roundBox(canvas.width / 2 - 115, 118, 230, 84, 26, "#222222", "#555555", 4);
      ["red", "yellow", "green"].forEach((color, k) => {
        pen.fillStyle = color === light ? { red: "#ff2b2b", yellow: "#ffd21f", green: "#2bff5e" }[color] : "#444444";
        if (color === light) { pen.shadowColor = pen.fillStyle; pen.shadowBlur = 25; }
        pen.beginPath();
        pen.arc(canvas.width / 2 + (k - 1) * 70, 160, 28, 0, Math.PI * 2);
        pen.fill();
        pen.shadowBlur = 0;
      });
      bigText({ red: "STOP!", yellow: "Careful...", green: "RUN!" }[light], canvas.width / 2 + 230, 160, 38, "#ffffff");
      bigText(Math.ceil(raceSeconds - m.time) + "s", canvas.width / 2 - 200, 160, 38, "#ffffff");
    },
    drawCard(m, i, card, now) {
      // A road going up to the flag.
      pen.fillStyle = "#6b7280";
      pen.fillRect(card.x - 38, 250, 76, 240);
      pen.fillStyle = "rgba(255,255,255,0.6)";
      for (let y = 262; y < 485; y += 32) pen.fillRect(card.x - 3, y, 6, 16);
      drawEmoji("🏁", card.x + 62, 268, 34);
      const y = 462 - (Math.min(raceSteps, m.data.steps[i]) / raceSteps) * 194;
      const caught = playTime(m) - m.data.caughtAt[i] < 0.6;
      drawBuddy(i, card.x + (caught ? Math.sin(now * 50) * 5 : 0), y, 46, jumpOf(i, now) * 0.4);
      if (caught) drawEmoji("🚨", card.x - 60, y, 30);
    },
  },

  // ----- 🧱 TOWER STACK -----
  {
    name: "🧱 Tower Stack", help: "Press to drop the block! Line it up, or your tower gets skinny.", colors: ["#ffb14a", "#6a2f8c"],
    start(m) {
      m.data.stacks = players.map(() => [[0, 96]]); // each block is [middle, width]
      m.data.since = players.map(() => 0);          // when the sliding block appeared
      m.data.missed = players.map(() => false);
    },
    // The block slides side to side, faster for each block you've stacked.
    slideX(m, i) {
      const speed = 1.8 + m.data.stacks[i].length * 0.22;
      return Math.cos((playTime(m) - m.data.since[i]) * speed) * 58;
    },
    press(m, i) {
      if (m.time - m.data.since[i] < 0.15) return;
      const stack = m.data.stacks[i], [underX, width] = stack[stack.length - 1], x = this.slideX(m, i);
      // Only the part that sits on the block below stays.
      const left = Math.max(x, underX) - width / 2, right = Math.min(x, underX) + width / 2;
      const kept = right - left;
      m.data.since[i] = m.time;
      if (kept < 3) {
        m.data.missed[i] = m.done[i] = true;
        m.notes[i] = "Missed! " + (stack.length - 1) + " blocks";
        return;
      }
      stack.push([(left + right) / 2, kept]);
      const blocks = stack.length - 1;
      m.scores[i] = blocks + kept / 1000; // same number of blocks? the wider tower wins
      m.notes[i] = width - kept < 5 ? "Perfect! ✨" : blocks + " blocks";
      if (blocks >= towerBlocks) { m.done[i] = true; m.notes[i] = "Finished! 🏰"; }
    },
    over(m) { return m.done.every((d) => d) || m.time > 20; },
    finish(m) { noPointsNoCoins(m, "No blocks 😅"); },
    drawMiddle(m) { bigText(Math.ceil(20 - m.time) + "s", canvas.width / 2, 160, 60, "#ffffff"); },
    drawCard(m, i, card, now) {
      const blockY = (k) => 474 - k * 20;
      m.data.stacks[i].forEach(([x, width], k) => {
        roundBox(card.x + x - width / 2, blockY(k), width, 19, 4, k === 0 ? "#777777" : k % 2 ? playerColors[i] : "#ffffff", "#2a1d3d", 2);
      });
      const top = m.data.stacks[i].length, [, width] = m.data.stacks[i][top - 1];
      if (!m.done[i] && m.phase !== "results") {
        roundBox(card.x + this.slideX(m, i) - width / 2, blockY(top) - 6, width, 19, 4, top % 2 ? playerColors[i] : "#ffffff", "#ffd700", 3);
      }
      drawBuddy(i, card.left + 26, 465, 34, jumpOf(i, now));
      if (m.data.missed[i]) drawEmoji("🙈", card.x, blockY(top) - 12, 34);
    },
  },

  // ----- 🥁 DRUM BEAT -----
  {
    name: "🥁 Drum Beat", help: "Press when each note hits the drum! Extra presses lose a point.", colors: ["#b05cff", "#2a0a5a"],
    start(m) {
      m.data.beats = [];
      let t = 1.8;
      for (let k = 0; k < drumBeats; k++) { m.data.beats.push(t); t += [0.45, 0.6, 0.9][Math.floor(Math.random() * 3)]; }
      m.data.hits = players.map(() => m.data.beats.map(() => 0)); // points for each note
      m.data.word = players.map(() => "");
      m.data.wordAt = players.map(() => -9);
    },
    press(m, i) {
      // Find the closest note you haven't hit yet.
      let best = -1;
      m.data.beats.forEach((beat, k) => {
        if (!m.data.hits[i][k] && (best < 0 || Math.abs(beat - m.time) < Math.abs(m.data.beats[best] - m.time))) best = k;
      });
      const off = best < 0 ? 9 : Math.abs(m.data.beats[best] - m.time);
      const points = off < 0.08 ? 3 : off < 0.14 ? 2 : off < 0.21 ? 1 : 0;
      if (points) { m.data.hits[i][best] = points; m.scores[i] += points; }
      else m.scores[i] = Math.max(0, m.scores[i] - 1);
      m.data.word[i] = ["Oops!", "OK", "Good!", "PERFECT!"][points];
      m.data.wordAt[i] = m.time;
      m.notes[i] = m.scores[i] + " points";
    },
    over(m) { return m.time > m.data.beats[drumBeats - 1] + 0.7; },
    finish(m) { noPointsNoCoins(m, "No beats 😴"); },
    drawMiddle(m) {
      const beat = m.data.beats.some((b) => Math.abs(b - m.time) < 0.09);
      bigText("🎵 Feel the beat! 🎵", canvas.width / 2, 160, beat ? 56 : 48, "#ffffff");
    },
    drawCard(m, i, card, now) {
      const t = playTime(m), drumY = 410, colors = ["", "#8ad1ff", "#7dff9a", "#ffd24a"];
      pen.fillStyle = "rgba(255,255,255,0.12)";
      pen.fillRect(card.x - 30, 240, 60, drumY - 240);
      const tapped = t - m.data.wordAt[i] < 0.15;
      drawEmoji("🥁", card.x, drumY + (tapped ? 6 : 0), tapped ? 70 : 62);
      m.data.beats.forEach((beat, k) => {
        const y = drumY - (beat - t) * 170;
        if (m.data.hits[i][k] || y < 245 || y > 480) return;
        pen.globalAlpha = y > drumY + 36 ? 0.3 : 1; // too late, it fades
        pen.fillStyle = playerColors[i];
        pen.beginPath();
        pen.arc(card.x, y, 18, 0, Math.PI * 2);
        pen.fill();
        bigText("♪", card.x, y, 22, "#ffffff");
        pen.globalAlpha = 1;
      });
      drawBuddy(i, card.x - 72, 450, 44, jumpOf(i, now));
      if (t - m.data.wordAt[i] < 0.5) {
        const points = ["Oops!", "OK", "Good!", "PERFECT!"].indexOf(m.data.word[i]);
        bigText(m.data.word[i], card.x, 340, 26, colors[points] || "#ff6b6b");
      }
    },
  },

  // ----- 🐤 FLAPPY DASH -----
  {
    name: "🐤 Flappy Dash", help: "Press to flap! Fly through the gaps. Last one flying wins!", colors: ["#8fe0ff", "#2f7fa8"],
    start(m) {
      m.data.y = players.map(() => 350);
      m.data.speed = players.map(() => 0);
      m.data.flying = players.map(() => false); // you float until your first flap
      m.data.passed = 0;
      // Everyone gets the same gates: [when it reaches you, middle of the gap].
      m.data.gates = [];
      for (let k = 0; k < 20; k++) m.data.gates.push([2.6 + k * 1.5, 305 + Math.random() * 110]);
    },
    gapHalf(k) { return Math.max(42, 62 - k * 2); }, // the gaps get smaller
    press(m, i) { m.data.speed[i] = -flapPower; m.data.flying[i] = true; },
    tick(m, seconds) {
      m.data.passed = m.data.gates.filter(([when]) => m.time > when + 0.25).length;
      const gate = m.data.gates.findIndex(([when]) => Math.abs(when - m.time) < 0.25);
      players.forEach((_, i) => {
        if (m.done[i]) return;
        m.notes[i] = m.data.passed + " gates";
        if (!m.data.flying[i] && m.time < 1.2) return;
        m.data.speed[i] += flapGravity * seconds;
        m.data.y[i] = Math.max(256, m.data.y[i] + m.data.speed[i] * seconds);
        const hitGate = gate >= 0 && Math.abs(m.data.y[i] - m.data.gates[gate][1]) > this.gapHalf(gate) - 13;
        if (m.data.y[i] < 476 && !hitGate) return;
        m.done[i] = true;
        m.scores[i] = m.data.passed ? m.time : -999; // you need at least one gate for coins
        m.notes[i] = "Bonk! " + m.data.passed + " gates";
      });
    },
    over(m) { return m.done.filter((d) => !d).length <= 1 || m.time > 32; },
    finish(m) { m.done.forEach((d, i) => { if (!d) { m.scores[i] = 100; m.notes[i] = "Still flying! 🏆"; } }); },
    drawMiddle(m) { bigText(m.data.passed + " gates", canvas.width / 2, 160, 56, "#ffffff"); },
    drawCard(m, i, card, now) {
      const t = playTime(m), x = card.left + 52;
      pen.fillStyle = "#6fd3f5";
      pen.fillRect(card.left, card.top, card.width, 265);
      drawEmoji("☁️", card.left + card.width - ((now * 12 + i * 60) % (card.width + 60)) + 30, 275, 34);
      m.data.gates.forEach(([when, gap], k) => {
        const gx = x + (when - t) * 110, half = this.gapHalf(k);
        if (gx < card.left - 30 || gx > card.left + card.width + 30) return;
        roundBox(gx - 15, card.top - 10, 30, gap - half - card.top + 10, 6, "#35a853", "#1c5e2e", 3);
        roundBox(gx - 15, gap + half, 30, 490 - gap - half, 6, "#35a853", "#1c5e2e", 3);
      });
      pen.fillStyle = "#c9964f";
      pen.fillRect(card.left, 488, card.width, 90);
      pen.save();
      pen.translate(x, m.data.y[i]);
      pen.rotate(m.done[i] ? Math.PI : Math.max(-0.4, Math.min(0.6, m.data.speed[i] / 400)));
      drawEmoji("🪽", -16, m.data.speed[i] < 0 ? 6 : -4, 22);
      drawEmoji(emojiOf(i), 0, 0, 34);
      pen.restore();
      if (m.done[i]) drawEmoji("💫", x + Math.sin(now * 5) * 10, m.data.y[i] - 28, 24);
    },
  },

  // ----- 🎯 BULLSEYE -----
  {
    name: "🎯 Bullseye", help: "The target moves! Press to shoot. You get " + arrowShots + " arrows.", colors: ["#7ac74f", "#1f4a1a"],
    start(m) {
      m.data.shots = players.map(() => []);     // how far from the middle each arrow hit
      m.data.shotAt = players.map(() => -9);
    },
    targetX(t) { return Math.sin(t * 2.4 + Math.sin(t * 1.3)) * 66; },
    press(m, i) {
      if (m.time - m.data.shotAt[i] < 0.4) return; // time to load another arrow
      const miss = -this.targetX(m.time), off = Math.abs(miss);
      const points = off < 7 ? 10 : off < 17 ? 7 : off < 29 ? 4 : off < 40 ? 2 : 0;
      m.data.shots[i].push(miss);
      m.data.shotAt[i] = m.time;
      m.scores[i] += points;
      m.notes[i] = (points === 10 ? "BULLSEYE! " : "") + m.scores[i] + " points";
      if (m.data.shots[i].length >= arrowShots) m.done[i] = true;
    },
    over(m) { return m.time > 14 || (m.done.every((d) => d) && m.time > Math.max(...m.data.shotAt) + 0.7); },
    finish(m) { noPointsNoCoins(m, "All missed! 🙈"); },
    drawMiddle(m) { bigText(Math.max(0, Math.ceil(14 - m.time)) + "s", canvas.width / 2, 160, 60, "#ffffff"); },
    drawCard(m, i, card, now) {
      const t = playTime(m), x = card.x + this.targetX(t), y = 300;
      [[40, "#ffffff"], [29, "#2f7bff"], [17, "#e63946"], [7, "#ffd700"]].forEach(([r, color]) => {
        pen.fillStyle = color;
        pen.beginPath();
        pen.arc(x, y, r, 0, Math.PI * 2);
        pen.fill();
      });
      const flying = t - m.data.shotAt[i] < 0.12;
      m.data.shots[i].forEach((miss, k) => { // arrows stay stuck in the target
        if (Math.abs(miss) >= 40 || (flying && k === m.data.shots[i].length - 1)) return;
        pen.fillStyle = "#3a2412";
        pen.fillRect(x + miss - 2, y, 4, 24);
        pen.fillStyle = playerColors[i];
        pen.fillRect(x + miss - 5, y + 20, 10, 8);
      });
      if (flying) { pen.fillStyle = "#3a2412"; pen.fillRect(card.x - 2, 400 - ((t - m.data.shotAt[i]) / 0.12) * 100, 4, 30); }
      pen.fillStyle = "rgba(255,255,255,0.35)"; // shows where your arrow will go
      for (let dot = 350; dot < 405; dot += 12) pen.fillRect(card.x - 1.5, dot, 3, 6);
      drawBuddy(i, card.x, 445, 52, jumpOf(i, now) * 0.4);
      pen.save();
      pen.translate(card.x, 410);
      pen.rotate(-Math.PI / 4); // point the bow up
      drawEmoji("🏹", 0, 0, 34);
      pen.restore();
      for (let k = m.data.shots[i].length; k < arrowShots; k++) {
        pen.fillStyle = playerColors[i];
        pen.fillRect(card.left + 16 + k * 12, 455, 5, 28); // arrows you have left
      }
    },
  },

  // ----- 🔨 BONK THE MOLE -----
  {
    name: "🔨 Bonk the Mole", help: "Bonk the 🐹 fast! Don't bonk the 🌵 (you lose 2 points).", colors: ["#c98b4a", "#3f5a1f"],
    start(m) {
      m.data.pops = []; // each one is [when it pops up, is it a mole?]
      let t = 1;
      for (let k = 0; k < 13; k++) { m.data.pops.push([t, k === 0 || Math.random() < 0.6]); t += moleUpTime + 0.15 + Math.random() * 0.5; }
      m.data.bonked = players.map(() => -1);   // the last one you bonked
      m.data.bonkAt = players.map(() => -9);
    },
    popNow(m) { const t = playTime(m); return m.data.pops.findIndex(([when]) => t >= when && t < when + moleUpTime); },
    press(m, i) {
      m.data.bonkAt[i] = m.time;
      const pop = this.popNow(m);
      if (pop < 0 || m.data.bonked[i] === pop) return; // empty hole, or already bonked
      m.data.bonked[i] = pop;
      const [when, isMole] = m.data.pops[pop];
      // A tiny bonus for being fast breaks ties.
      if (isMole) m.scores[i] += 1 + (moleUpTime - (m.time - when)) / 100;
      else m.scores[i] = Math.max(0, m.scores[i] - 2);
      m.notes[i] = (isMole ? "Bonk! " : "Ouch! ") + Math.floor(m.scores[i]) + " points";
    },
    over(m) { return m.time > m.data.pops[m.data.pops.length - 1][0] + moleUpTime + 0.4; },
    finish(m) { noPointsNoCoins(m, "No moles 🐹"); },
    drawMiddle(m) {
      const left = m.data.pops.filter(([when]) => when > m.time).length;
      bigText(left ? left + " more to pop up" : "Last one!", canvas.width / 2, 160, 46, "#ffffff");
    },
    drawCard(m, i, card, now) {
      const t = playTime(m), pop = this.popNow(m), holeY = 425;
      pen.fillStyle = "#4f8f3a";
      pen.fillRect(card.left, 380, card.width, 200);
      pen.fillStyle = "#2b1a0e";
      pen.beginPath();
      pen.ellipse(card.x, holeY, 58, 17, 0, 0, Math.PI * 2);
      pen.fill();
      const bonked = pop >= 0 && m.data.bonked[i] === pop;
      if (pop >= 0) {
        const [when, isMole] = m.data.pops[pop];
        const up = Math.min(1, (t - when) * 9, (when + moleUpTime - t) * 9); // pops up, then ducks down
        pen.save();
        pen.beginPath();
        pen.rect(card.left, card.top, card.width, holeY + 6 - card.top); // hide the part in the hole
        pen.clip();
        drawEmoji(isMole ? "🐹" : "🌵", card.x, holeY + 40 - up * (bonked ? 45 : 72), 66);
        pen.restore();
        if (bonked) drawEmoji(isMole ? "💫" : "💢", card.x + 34, holeY - 62, 32);
      }
      const swing = Math.max(0, 1 - (t - m.data.bonkAt[i]) * 5);
      pen.save();
      pen.translate(card.x + 58, holeY - 70 + swing * 25);
      pen.rotate(0.3 - swing * 1.4);
      drawEmoji("🔨", 0, 0, 46);
      pen.restore();
      drawBuddy(i, card.left + 34, 470, 42, jumpOf(i, now) * 0.5);
    },
  },
);
