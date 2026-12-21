// ===== RACES: race other cars through the glowing gates =====
// Each race goes round the corners of a loop of roads. A corner like [7, 5] means
// "the crossing at road 7 across and road 5 down". Next to each other, corners must
// share a road number, so the race stays on the roads.
// Make your own race: add a line! coins = what 1st place wins.
// time = seconds you get, but only when there are no rival cars (rivalCount = 0 in game.js).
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

// ----- Rival racers: cars that race against you -----
// skill: 1 = drives at rivalSpeed. Lower is slower, higher is faster.
const rivalDrivers = [
  { name: "Zippy", color: "#ff006e", model: "sports", skill: 0.75 },
  { name: "Turbo", color: "#3a86ff", model: "sports", skill: 0.9 },
  { name: "Blaze", color: "#ff9f1c", model: "super", glow: "#ffd23f", skill: 1.05 },
];
const rivals = [];          // the rival cars in the race right now
const prizeShare = [1, 0.5, 0.25, 0.1]; // 1st place wins all the coins, 2nd half, 3rd a quarter...

function startRace(info) {
  race = { info, next: 0, time: 0, countdown: 3.99, lastCount: 4 };
  // The rivals line up next to you and behind you.
  rivals.length = 0;
  const f = info.startFacing;
  const spots = [[3.2, 0], [-3.2, 0], [0, -6.5], [3.2, -6.5], [-3.2, -6.5]]; // [sideways, forward]
  for (let n = 0; n < Math.min(rivalCount, spots.length); n++) {
    const [side, ahead] = spots[n];
    const driver = rivalDrivers[n % rivalDrivers.length];
    rivals.push({
      ...driver, look: { ...randomLook(), size: 1 }, // a person to sit in the driver's seat
      ...driver, facing: f, speed: 0, vx: 0, vz: 0, next: 0, done: false, braking: false,
      // Local sideways (+x is the car's left) and forward, turned into the world.
      x: info.start.x + Math.cos(f) * side + Math.sin(f) * ahead,
      z: info.start.z - Math.sin(f) * side + Math.cos(f) * ahead,
    });
  }
  note(info.name + "! " + (rivals.length ? "Beat " + rivals.length + " other cars" : "Drive through every gate") + " to win " + info.coins + " coins!");
}

function stopRace(words) {
  note(words);
  lastRace = race.info;
  race = null;
  rivals.length = 0;
}

// How far round the race someone is: more gates = further, then closer to the next gate = further.
function progress(x, z, next) {
  const gate = race.info.gates[Math.min(next, race.info.gates.length - 1)];
  return next * 1000 - Math.hypot(gate.x - x, gate.z - z);
}

// Your place: 1 + everyone who is ahead of you.
function myPlace() {
  const mine = progress(myCar.x, myCar.z, race.next);
  return 1 + rivals.filter((r) => r.done || progress(r.x, r.z, r.next) > mine).length;
}

function placeWord(place) { return place + (["st", "nd", "rd"][place - 1] || "th"); }

function finishRace() {
  const info = race.info;
  const place = rivals.length ? 1 + rivals.filter((r) => r.done).length : 1;
  const prize = Math.round(info.coins * (prizeShare[place - 1] || 0.1));
  const newBest = !info.best || race.time < info.best;
  if (newBest) { info.best = race.time; saveBest(info); }
  earn(prize, myCar.x, 3, myCar.z);
  if (place === 1) {
    beep([523, 659, 784, 1047], 0.12);
    for (let n = 0; n < 80; n++) { // confetti!
      addParticle({ x: myCar.x, y: 2, z: myCar.z, vx: wobble(9), vy: 6 + Math.random() * 10, vz: wobble(9), gravity: 0.4,
        size: 0.12, color: pickWith(Math.random, paintColors), glow: 0.6, alpha: 1, life: 1.5 + Math.random() });
    }
  } else {
    beep([523, 440], 0.15);
  }
  const words = place === 1 ? "🏆 You won! 1st place!" : "🏁 You came " + placeWord(place) + "!";
  stopRace(words + " " + race.time.toFixed(1) + " seconds. +" + prize + " coins!" + (newBest ? " New best time!" : ""));
}

// Rivals steer towards the next gate, and slow down before sharp corners.
function updateRival(r, seconds) {
  const gates = race.info.gates;
  if (r.done) { r.speed *= Math.max(0, 1 - 1.5 * seconds); } // finished: roll to a stop
  else {
    const gate = gates[r.next];
    const distance = Math.hypot(gate.x - r.x, gate.z - r.z);
    if (distance < gateSize - 1) {
      r.next++;
      if (r.next >= gates.length) r.done = true;
    }
    let turn = Math.atan2(gate.x - r.x, gate.z - r.z) - r.facing;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // the short way round
    r.facing += keepBetween(turn, -3 * seconds, 3 * seconds);
    // Is a corner coming? Look at the gate after this one.
    const after = gates[r.next + 1];
    const corner = after && distance < 18 && Math.abs(Math.atan2(Math.sin(after.facing - gate.facing), Math.cos(after.facing - gate.facing))) > 0.5;
    const want = rivalSpeed * r.skill * (corner || Math.abs(turn) > 0.5 ? 0.45 : 1);
    r.braking = r.speed > want + 1;
    r.speed += keepBetween(want - r.speed, -20 * seconds, 9 * seconds);
  }
  r.vx = Math.sin(r.facing) * r.speed;
  r.vz = Math.cos(r.facing) * r.speed;
  r.x += r.vx * seconds;
  r.z += r.vz * seconds;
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
  for (const r of rivals) updateRival(r, seconds);
  const gate = race.info.gates[race.next];
  if (Math.hypot(myCar.x - gate.x, myCar.z - gate.z) < gateSize) {
    race.next++;
    if (race.next >= race.info.gates.length) { finishRace(); return; }
    beep([784, 988], 0.06);
  }
  // With no rivals, you race the clock instead.
  if (rivals.length === 0 && race.time > race.info.time) stopRace("Out of time! Drive back to the start to try again.");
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
  for (const r of rivals) {
    drawCar(r);
    save3D(); // the rival driver
    move3D(r.x, 0, r.z);
    turnY(r.facing);
    const seat = carModels[r.model].seat;
    move3D(0.45, seat[0], seat[1]);
    shape3D("box", 0, 1.55, 0, 0.55, 0.3, 0.32, r.look.shirt);
    drawHead(r.look, 1, false);
    restore3D();
  }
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
      pen.fillStyle = !rivals.length && left < 10 ? "#ff8a8a" : "white";
      const gateWords = "Gate " + (race.next + 1) + "/" + race.info.gates.length;
      const words = rivals.length
        ? placeWord(myPlace()) + " of " + (rivals.length + 1) + "   " + gateWords + "   ⏱ " + race.time.toFixed(1)
        : "⏱ " + left.toFixed(1) + "   " + gateWords;
      pen.strokeText(words, middle, 120);
      pen.fillText(words, middle, 120);
      if (race.time < 1) {
        pen.font = "bold 90px system-ui";
        pen.fillStyle = "#06d6a0";
        pen.strokeText("GO!", middle, canvas.height / 2 - 40);
        pen.fillText("GO!", middle, canvas.height / 2 - 40);
      }
      // Names over the rival cars.
      pen.font = "bold 14px system-ui";
      pen.lineWidth = 4;
      for (const r of rivals) {
        if (Math.hypot(r.x - myCar.x, r.z - myCar.z) > 60) continue;
        const spot = toScreen(r.x, 2.4, r.z);
        if (!spot) continue;
        pen.fillStyle = r.color;
        pen.strokeText(r.name, spot.x, spot.y);
        pen.fillText(r.name, spot.x, spot.y);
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
