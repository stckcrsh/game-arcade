// ===== RACES: drive through the glowing gates before the time runs out =====
// Each race goes round the corners of a loop of roads. A corner like [7, 5] means
// "the crossing at road 7 across and road 5 down". Next to each other, corners must
// share a road number, so the race stays on the roads.
// Make your own race: add a line! time = seconds you get, coins = what you win.
const races = [
  { name: "Quick Lap",     corners: [[7, 5], [9, 5], [9, 8], [7, 8]],     time: 35,  coins: 60 },
  { name: "Downtown Dash", corners: [[4, 4], [10, 4], [10, 10], [4, 10]], time: 60,  coins: 150 },
  { name: "Big City Tour", corners: [[2, 2], [12, 2], [12, 12], [2, 12]], time: 110, coins: 400 },
];

let race = null;     // the race you're in right now, or null
let lastRace = null; // the race you just did, so it doesn't start again until you drive away
const gateSize = 7;  // how close you must get to a gate to count it

// Work out where the start is and where all the gates go.
function setUpRaces() {
  for (const info of races) {
    const spots = info.corners.map(([i, j]) => ({ x: i * blockSize, z: j * blockSize }));
    const [first, second] = spots;
    // The start is halfway along the first road, facing the second corner.
    info.start = { x: (first.x + second.x) / 2, z: (first.z + second.z) / 2 };
    info.startFacing = Math.atan2(second.x - first.x, second.z - first.z);
    // Gates at every corner, plus extra gates on long roads, and the finish back at the start.
    info.gates = [];
    const loop = [...spots.slice(1), first, info.start];
    let from = info.start;
    for (const to of loop) {
      const steps = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / (blockSize * 3)));
      for (let n = 1; n <= steps; n++) {
        info.gates.push({ x: from.x + (to.x - from.x) * n / steps, z: from.z + (to.z - from.z) * n / steps,
          facing: Math.atan2(to.x - from.x, to.z - from.z) });
      }
      from = to;
    }
    info.best = loadBest(info);
  }
}

// Best times are saved only in this browser, with localStorage.
function loadBest(info) {
  try { return Number(localStorage.getItem("sandbox-game-race-" + info.name)) || null; } catch (error) { return null; }
}
function saveBest(info) {
  try { localStorage.setItem("sandbox-game-race-" + info.name, info.best); } catch (error) { /* can't save: that's ok */ }
}

function startRace(info) {
  race = { info, next: 0, time: 0, countdown: 3.99, lastCount: 4 };
  note(info.name + "! Win " + info.coins + " coins. Drive through every gate!");
}

function stopRace(words) {
  note(words);
  lastRace = race.info;
  race = null;
}

function winRace() {
  const info = race.info;
  const newBest = !info.best || race.time < info.best;
  if (newBest) { info.best = race.time; saveBest(info); }
  earn(info.coins, myCar.x, 3, myCar.z);
  beep([523, 659, 784, 1047], 0.12);
  for (let n = 0; n < 80; n++) { // confetti!
    addParticle({ x: myCar.x, y: 2, z: myCar.z, vx: wobble(9), vy: 6 + Math.random() * 10, vz: wobble(9), gravity: 0.4,
      size: 0.12, color: pickWith(Math.random, paintColors), glow: 0.6, alpha: 1, life: 1.5 + Math.random() });
  }
  stopRace("🏁 You won! " + race.time.toFixed(1) + " seconds. +" + info.coins + " coins!" + (newBest ? " New best time!" : ""));
}

function updateRaces(seconds) {
  if (!race) {
    if (!myCar) return;
    for (const info of races) {
      const distance = Math.hypot(myCar.x - info.start.x, myCar.z - info.start.z);
      if (info === lastRace) { if (distance > 12) lastRace = null; continue; }
      if (distance < 4) { startRace(info); return; }
    }
    return;
  }
  if (!myCar) { stopRace("You got out of the car, so the race is over."); return; }
  if (race.countdown > 0) {
    // 3... 2... 1... GO! The car waits on the start line.
    race.countdown -= seconds;
    myCar.x = race.info.start.x;
    myCar.z = race.info.start.z;
    myCar.facing = race.info.startFacing;
    myCar.speed = 0;
    player.turn = myCar.facing;
    const count = Math.ceil(race.countdown);
    if (count < race.lastCount) { race.lastCount = count; beep([count > 0 ? 440 : 880], 0.15, "square"); }
    return;
  }
  race.time += seconds;
  const gate = race.info.gates[race.next];
  if (Math.hypot(myCar.x - gate.x, myCar.z - gate.z) < gateSize) {
    race.next++;
    if (race.next >= race.info.gates.length) { winRace(); return; }
    beep([784, 988], 0.06);
  }
  if (race.time > race.info.time) stopRace("Out of time! Drive back to the start to try again.");
}

// A hint for the top of the screen, when you're near a race start.
function raceHint() {
  if (race) return race.countdown > 0 ? "Get ready..." : "Race! Follow the arrow and drive through the glowing gates!";
  for (const info of races) {
    if (Math.hypot(player.x - info.start.x, player.z - info.start.z) < 8) {
      return myCar ? null : "This is the start of a race! Bring a car here to race.";
    }
  }
  return null;
}

// ----- Drawing -----
function drawRaces(eye, time) {
  if (!race) {
    for (const info of races) drawStart(info, eye, time);
    return;
  }
  const gates = race.info.gates;
  drawGate(gates[race.next], race.next === gates.length - 1, time, 1);
  if (race.next + 1 < gates.length) drawGate(gates[race.next + 1], race.next + 1 === gates.length - 1, time, 0.35);
}

// The start: a checkered square on the road, with a golden beam of light you can see from far away.
function drawStart(info, eye, time) {
  const distance = Math.hypot(info.start.x - eye[0], info.start.z - eye[2]);
  if (distance > viewDistance) return;
  shape3D("box", info.start.x, 24, info.start.z, 1.2, 30, 1.2, "#ffd23f", 1, 0.25 + Math.sin(time * 3) * 0.08); // starts high up, so the camera never ends up inside it
  if (distance > detailDistance) return;
  save3D();
  move3D(info.start.x, 0.13, info.start.z);
  turnY(info.startFacing);
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      shape3D("box", (a - 1.5) * 1.2, 0, (b - 1.5) * 1.2, 1.2, 0.02, 1.2, (a + b) % 2 ? "#111111" : "#ffffff", 0.3);
    }
  }
  restore3D();
}

// A gate: two glowing posts and a bar across the top. The finish is checkered.
function drawGate(gate, isFinish, time, brightness) {
  const pulse = 0.7 + Math.sin(time * 6) * 0.3;
  const color = isFinish ? "#ffffff" : "#00e5ff";
  save3D();
  move3D(gate.x, 0, gate.z);
  turnY(gate.facing);
  for (const side of [-1, 1]) shape3D("box", side * 5.5, 2.75, 0, 0.4, 5.5, 0.4, color, pulse * brightness);
  shape3D("box", 0, 5.5, 0, 11.4, 0.5, 0.4, color, pulse * brightness);
  if (isFinish) for (let n = 0; n < 10; n++) shape3D("box", -4.95 + n * 1.1, 5.5, 0.01, 0.55, 0.52, 0.42, "#111111");
  shape3D("box", 0, 2.75, 0, 11, 5.5, 0.05, color, 1, 0.12 * brightness); // see-through glow to drive through
  restore3D();
  shape3D("box", gate.x, 29, gate.z, 0.8, 40, 0.8, color, 1, 0.2 * brightness); // a beam high up, to find it from far
}

// The timer, the countdown and the arrow pointing to the next gate.
function drawRaceHud() {
  pen.textAlign = "center";
  pen.strokeStyle = "rgba(0,0,0,0.6)";
  pen.lineWidth = 5;
  if (race) {
    const middle = canvas.width / 2;
    if (race.countdown > 0) {
      const count = Math.ceil(race.countdown);
      pen.font = "bold 90px system-ui";
      pen.fillStyle = "#ffd23f";
      pen.strokeText(count, middle, canvas.height / 2 - 40);
      pen.fillText(count, middle, canvas.height / 2 - 40);
    } else {
      const left = race.info.time - race.time;
      pen.font = "bold 34px system-ui";
      pen.fillStyle = left < 10 ? "#ff8a8a" : "white";
      const words = "⏱ " + left.toFixed(1) + "   Gate " + (race.next + 1) + "/" + race.info.gates.length;
      pen.strokeText(words, middle, 120);
      pen.fillText(words, middle, 120);
      if (race.time < 1) {
        pen.font = "bold 90px system-ui";
        pen.fillStyle = "#06d6a0";
        pen.strokeText("GO!", middle, canvas.height / 2 - 40);
        pen.fillText("GO!", middle, canvas.height / 2 - 40);
      }
      // The arrow: straight up means "keep going forward".
      const gate = race.info.gates[race.next];
      const turn = Math.atan2(gate.x - myCar.x, gate.z - myCar.z) - myCar.facing;
      pen.save();
      pen.translate(middle, 175);
      pen.rotate(-turn);
      pen.fillStyle = "#00e5ff";
      pen.strokeStyle = "#003845";
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(0, -30); pen.lineTo(22, 10); pen.lineTo(8, 4); pen.lineTo(8, 28);
      pen.lineTo(-8, 28); pen.lineTo(-8, 4); pen.lineTo(-22, 10); pen.closePath();
      pen.fill();
      pen.stroke();
      pen.restore();
    }
  } else {
    // A label floating over each race start you can see.
    pen.font = "bold 15px system-ui";
    for (const info of races) {
      if (Math.hypot(info.start.x - player.x, info.start.z - player.z) > 60) continue;
      const spot = toScreen(info.start.x, 4, info.start.z);
      if (!spot) continue;
      const words = "🏁 " + info.name + ": win " + info.coins + " coins" + (info.best ? " (best " + info.best.toFixed(1) + "s)" : "");
      pen.fillStyle = "#ffd23f";
      pen.strokeText(words, spot.x, spot.y);
      pen.fillText(words, spot.x, spot.y);
    }
  }
  pen.textAlign = "left";
}
