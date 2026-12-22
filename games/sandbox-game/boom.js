// ===== BOOM: TNT barrels, explosions, smashing things, and wrecked cars =====
// The settings (blastSize, breakSpeed, ramSpeed, tntComesBack) are at the top of game.js.

const particles = [];   // fire, smoke, sparks and water drops
const pieces = [];      // broken bits that tumble and bounce
const wrecks = [];      // burnt cars left after they explode
const spouts = [];      // broken fire hydrants spraying water
const tntBarrels = [];  // every TNT barrel, so they can come back later
const later = [];       // things that happen a moment from now, like a chain of explosions
let shake = 0;          // how much the camera shakes
let boomClock = 0;      // seconds since the game started
const breakable = ["lamp", "hydrant", "trash", "mailbox", "fence", "bench", "busStop", "trafficLight"];
// How many coins you get for smashing each thing. Bigger things give more!
const smashCoins = { trash: 2, fence: 2, hydrant: 3, mailbox: 3, bench: 4, lamp: 5, busStop: 8, trafficLight: 10 };
const tntCoins = 5, carCoins = 20;

function addTNT(cell, x, z) {
  const tnt = { kind: "tnt", x, z, w: 0.8, d: 0.8, h: 1.1, cell, gone: false, goneTime: 0 };
  cell.solids.push(tnt);
  tntBarrels.push(tnt);
}

function soon(delay, run) { later.push({ delay, run }); }

function removeSolid(solid) {
  const cell = cellAt(solid.x, solid.z);
  if (cell) cell.solids = cell.solids.filter((s) => s !== solid);
}

// Is this body touching this box? (The same test hitSolid uses.)
function touching(body, solid, extra = 0) {
  const cx = keepBetween(body.x, solid.x - solid.w / 2, solid.x + solid.w / 2);
  const cy = keepBetween(body.y, solid.y0 || 0, solid.h);
  const cz = keepBetween(body.z, solid.z - solid.d / 2, solid.z + solid.d / 2);
  return Math.hypot(body.x - cx, body.y - cy, body.z - cz) < body.r + extra;
}

// ----- TNT -----
// TNT goes off when you touch it, or a car, a flying person or a fast ball hits it.
function touchTNT(body) {
  if (boomClock < 2) return; // not at the very start, while balls are still dropping
  for (const solid of solidsNear(body.x, body.z)) {
    if (solid.kind !== "tnt" || !touching(body, solid, 0.05)) continue;
    const speed = Math.hypot(body.vx, body.vy, body.vz);
    if (body === player || body.mass > 100 || body.isRagdoll || speed > 3) explodeTNT(solid);
  }
}

function explodeTNT(tnt) {
  if (tnt.gone) return;
  tnt.gone = true;
  tnt.goneTime = 0;
  removeSolid(tnt);
  earn(tntCoins, tnt.x, 1.5, tnt.z);
  addWanted(1, "Kaboom!", tnt.x, tnt.z);
  for (let n = 0; n < 8; n++) addPiece(tnt.x, 0.6, tnt.z, 0.15, 0.9, 0.3, n % 2 ? "#c62828" : "#8b1a1a", 0, 0, 9);
  explosion(tnt.x, 0.6, tnt.z, 1, "tnt");
}

// ----- Explosions -----
function explosion(x, y, z, power, source) {
  const fromYou = Math.hypot(x - player.x, z - player.z);
  shake = Math.max(shake, power * 1.4 * Math.max(0, 1 - fromYou / 60));
  playBoom(fromYou);

  // What you see: a flash, fire, smoke, sparks and a ring on the ground.
  addParticle({ x, y: y + 0.5, z, size: 1, grow: 14 * power, color: "#fff3b0", glow: 1, alpha: 0.9, life: 0.25 });
  addParticle({ x, y: 0.15, z, size: 0.5, grow: 25 * power, color: "#ffffff", glow: 1, alpha: 0.5, life: 0.4, flat: true });
  for (let n = 0; n < 16; n++) {
    addParticle({ x, y: y + 0.5, z, vx: wobble(8), vy: 2 + Math.random() * 8, vz: wobble(8), drag: 3,
      size: 0.6 + Math.random() * 0.8, grow: 1.5, color: pickWith(Math.random, ["#ff9f1c", "#ff5400", "#ffd23f"]), glow: 1, alpha: 0.9, life: 0.5 + Math.random() * 0.4 });
  }
  for (let n = 0; n < 14; n++) {
    addParticle({ x: x + wobble(1.5), y: y + 1, z: z + wobble(1.5), vx: wobble(3), vy: 2 + Math.random() * 4, vz: wobble(3), drag: 1.5,
      size: 0.8 + Math.random(), grow: 1.2, color: pickWith(Math.random, ["#555555", "#777777", "#3a3a3a"]), glow: 0, alpha: 0.6, life: 2 + Math.random() * 1.5 });
  }
  for (let n = 0; n < 18; n++) {
    addParticle({ x, y: y + 0.5, z, vx: wobble(20), vy: 5 + Math.random() * 12, vz: wobble(20), gravity: 1,
      size: 0.08, grow: 0, color: "#ffe066", glow: 1, alpha: 1, life: 0.8 + Math.random() * 0.6 });
  }

  // What it does: push everything away from the middle.
  const reach = 9 * power * blastSize;
  for (const body of balls) blastBody(body, x, y, z, reach, 20 * power, false);
  if (!myCar) blastBody(player, x, y, z, reach, 16 * power, true);
  blastPolice(x, z, reach); // police cars spin round, dizzy
  for (const w of walkers) {
    const distance = Math.hypot(w.x - x, w.z - z);
    if (distance > reach) continue;
    const push = 16 * power * (1 - distance / reach);
    const along = Math.max(distance, 0.5);
    startRagdoll(w, (w.x - x) / along * push, 4 + push * 0.6, (w.z - z) / along * push);
  }
  for (const p of pigeons) {
    if (p.state === "pecking" && Math.hypot(p.x - x, p.z - z) < 25) {
      p.state = "flying"; p.timer = 0; p.vy = 6;
      p.turn = Math.atan2(p.x - x, p.z - z); p.vx = Math.sin(p.turn) * 7; p.vz = Math.cos(p.turn) * 7;
    }
  }
  for (const wreck of wrecks) { // wrecks get tossed again
    if (Math.hypot(wreck.x - x, wreck.z - z) < 5) { wreck.vy = 7; wreck.flipSpeed = wobble(8); }
  }

  // Chain reactions! Nearby TNT and cars go off a moment later.
  for (const tnt of tntBarrels) {
    if (!tnt.gone && Math.hypot(tnt.x - x, tnt.z - z) < 6 * blastSize) soon(0.15, () => explodeTNT(tnt));
  }
  for (const car of trafficCars) {
    if (Math.hypot(car.x - x, car.z - z) < 4.5 * blastSize) soon(0.2, () => explodeTrafficCar(car));
  }
  for (const car of leftCars) {
    if (car.owned) continue; // cars you bought are extra tough: they never blow up
    if (Math.hypot(car.x - x, car.z - z) < 4.5 * blastSize) soon(0.2, () => explodeLeftCar(car));
  }
  for (const solid of solidsNear(x, z)) {
    const distance = Math.hypot(solid.x - x, solid.z - z);
    if (solid.kind === "car" && distance < 4.5 * blastSize) soon(0.2, () => explodeParkedCar(solid));
    if (breakable.includes(solid.kind) && distance < 4 * blastSize) {
      breakSolid(solid, (solid.x - x) / Math.max(distance, 0.5) * 8, (solid.z - z) / Math.max(distance, 0.5) * 8);
    }
  }
  // Your own car only blows up if the TNT was right next to it.
  if (myCar && !myCar.owned && source === "tnt" && Math.hypot(myCar.x - x, myCar.z - z) < 3.5) soon(0.05, explodeMyCar);
}

function wobble(size) { return (Math.random() - 0.5) * 2 * size; }

// Throw a body away from the middle of an explosion. Heavy things move less.
function blastBody(body, x, y, z, reach, strength, isPlayer) {
  const dx = body.x - x, dy = body.y - y, dz = body.z - z;
  const distance = Math.hypot(dx, dy, dz);
  if (distance > reach) return;
  const push = strength * (1 - distance / reach) / Math.sqrt(Math.max(body.mass, 0.3));
  const along = Math.max(distance, 0.5);
  const vx = body.vx + dx / along * push, vz = body.vz + dz / along * push;
  const vy = body.vy + Math.max(dy / along, 0.4) * push + 3;
  if (isPlayer) startRagdoll(player, vx, vy, vz);
  else { body.vx = vx; body.vy = vy; body.vz = vz; }
}

// ----- Cars blowing up -----
function makeWreck(car, reward = carCoins) {
  if (reward > 0) earn(reward, car.x, 2, car.z);
  if (reward > 0) addWanted(1, "Kaboom!", car.x, car.z);
  wrecks.push({ x: car.x, z: car.z, facing: car.facing, y: 0, vy: 9, flip: 0, flipSpeed: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 3),
    time: 0, puff: 0, vx: 0, vz: 0 });
  for (let n = 0; n < 6; n++) { // doors, wheels and bits fly off
    const wheel = n < 3;
    addPiece(car.x, 1, car.z, wheel ? 0.3 : 1, wheel ? 0.7 : 0.6, wheel ? 0.7 : 0.08, wheel ? "#1a1a1a" : car.color, 0, 0, 12);
  }
  explosion(car.x, 1, car.z, 1.3, "car");
}

function explodeTrafficCar(car) {
  const index = trafficCars.indexOf(car);
  if (index < 0) return; // already gone
  trafficCars.splice(index, 1);
  makeWreck(car);
  soon(5, addTrafficCar); // a new car comes into the city to take its place
}

function explodeLeftCar(car) {
  const index = leftCars.indexOf(car);
  if (index < 0) return;
  leftCars.splice(index, 1);
  makeWreck(car);
}

function explodeParkedCar(solid) {
  const cell = cellAt(solid.x, solid.z);
  if (!cell || !cell.solids.includes(solid)) return;
  cell.solids = cell.solids.filter((o) => !((o.kind === "car" || o.kind === "cabin") && o.x === solid.x && o.z === solid.z));
  makeWreck(solid);
}

function explodeMyCar() {
  if (!myCar) return;
  const car = myCar;
  getOutOfCar();        // you get thrown out...
  leftCars.pop();       // ...and the car doesn't stay behind, it becomes a wreck
  makeWreck(car, 0); // no coins for blowing up your own car!
}

// Did your car ram another car hard enough to blow it up?
function checkRam(point, car) {
  if (Math.abs(car.speed) < ramSpeed) return false;
  for (const other of trafficCars) {
    const alongZ = other.axis === "z";
    const box = { x: other.x, z: other.z, w: alongZ ? 1.9 : 4, d: alongZ ? 4 : 1.9, h: 1.7 };
    if (touching(point, box)) { soon(0, () => explodeTrafficCar(other)); return true; }
  }
  for (const solid of solidsNear(point.x, point.z)) {
    if (solid.kind === "car" && touching(point, solid)) { soon(0, () => explodeParkedCar(solid)); return true; }
  }
  for (const other of leftCars) {
    if (other.owned) continue;
    if (Math.hypot(other.x - point.x, other.z - point.z) < 3.2) { soon(0, () => explodeLeftCar(other)); return true; }
  }
  return false;
}

// ----- Smashing things -----
// Break a street thing into pieces that fly the way you hit it.
function breakSolid(solid, vx, vz) {
  removeSolid(solid);
  const { x, z } = solid;
  earn(smashCoins[solid.kind] || 1, x, 1.5, z);
  const add = (w, h, d, color, y = 0.5) => addPiece(x, y, z, w, h, d, color, vx, vz, 6);
  if (solid.kind === "lamp") { add(0.25, 4, 0.25, "#3c4048", 2); add(1.3, 0.15, 0.15, "#3c4048", 5); add(0.7, 0.18, 0.45, "#3c4048", 5); add(0.5, 0.5, 0.5, "#2c2f35"); }
  else if (solid.kind === "hydrant") { add(0.4, 0.4, 0.4, "#d62828"); add(0.3, 0.3, 0.3, "#d62828", 0.8); add(0.6, 0.12, 0.12, "#b01e1e"); spouts.push({ x, z, time: 0 }); }
  else if (solid.kind === "trash") {
    add(0.7, 0.9, 0.7, "#2f6b3a"); add(0.8, 0.08, 0.8, "#244f2c", 1);
    for (const color of ["#ffffff", "#ffe14d", "#f5f5f5", "#a0522d", "#ffffff"]) add(0.25, 0.04, 0.3, color, 0.8); // trash flies out!
  } else if (solid.kind === "mailbox") {
    add(0.55, 0.6, 0.55, "#1d4fbf", 1); add(0.12, 0.7, 0.12, "#1d3f8f");
    for (let n = 0; n < 6; n++) add(0.3, 0.02, 0.2, "#ffffff", 1); // letters everywhere
  } else if (solid.kind === "fence") {
    const alongX = solid.w > solid.d;
    for (let n = 0; n < 4; n++) add(0.12, 0.76, 0.12, "#ffffff");
    for (let n = 0; n < 2; n++) add(alongX ? 3 : 0.06, 0.08, alongX ? 0.06 : 3, "#f5f5f5");
  } else if (solid.kind === "bench") {
    for (let n = 0; n < 3; n++) add(solid.w, 0.07, 0.16, "#a0522d");
    add(0.08, 0.6, 0.7, "#333333"); add(0.08, 0.6, 0.7, "#333333");
  } else if (solid.kind === "busStop") {
    add(3.3, 0.12, 1.2, "#2f6fb0", 2.4); add(3, 1.8, 0.05, "#bfe3f5", 1.3); add(0.1, 2.4, 0.1, "#555555", 1.2); add(0.1, 2.4, 0.1, "#555555", 1.2);
  } else if (solid.kind === "trafficLight") {
    add(0.25, 5.5, 0.25, "#3c4048", 2.7); add(3.2, 0.15, 0.15, "#3c4048", 5.5); add(0.45, 1.3, 0.6, "#222222", 4.8);
  }
}

// ----- Pieces (broken bits) -----
function addPiece(x, y, z, w, h, d, color, vx, vz, power) {
  if (pieces.length > 250) pieces.shift(); // too many: the oldest one disappears
  pieces.push({
    x, y, z, w, h, d, color,
    vx: vx * 0.7 + wobble(power * 0.4), vy: 3 + Math.random() * power * 0.6, vz: vz * 0.7 + wobble(power * 0.4),
    turnX: 0, turnZ: 0, spinX: wobble(10), spinZ: wobble(10), life: 9,
  });
}

function updatePieces(seconds) {
  for (const p of pieces) {
    p.life -= seconds;
    p.vy -= gravity * seconds;
    p.x += p.vx * seconds; p.y += p.vy * seconds; p.z += p.vz * seconds;
    const rest = Math.min(p.w, p.h, p.d) / 2 + 0.05; // lie flat on the ground
    if (p.y < rest) {
      p.y = rest;
      p.vy = Math.abs(p.vy) > 2 ? -p.vy * 0.35 : 0;
      p.vx *= 0.8; p.vz *= 0.8;
      p.spinX *= 0.7; p.spinZ *= 0.7;
      // When it stops, tip it over so it lies down instead of standing on a corner.
      if (p.vy === 0) { p.turnX = Math.round(p.turnX / (Math.PI / 2)) * Math.PI / 2; p.turnZ = Math.round(p.turnZ / (Math.PI / 2)) * Math.PI / 2; }
    }
    p.turnX += p.spinX * seconds;
    p.turnZ += p.spinZ * seconds;
  }
  for (let n = pieces.length - 1; n >= 0; n--) if (pieces[n].life <= 0) pieces.splice(n, 1);
}

// ----- Particles (fire, smoke, sparks, water) -----
function addParticle(p) {
  if (particles.length > 450) return;
  particles.push({ vx: 0, vy: 0, vz: 0, drag: 0, gravity: 0, grow: 0, glow: 0, ...p, maxLife: p.life });
}

function updateParticles(seconds) {
  for (const p of particles) {
    p.life -= seconds;
    const slow = Math.max(0, 1 - p.drag * seconds);
    p.vx *= slow; p.vy *= slow; p.vz *= slow;
    p.vy -= p.gravity * gravity * seconds;
    if (!p.gravity && p.drag) p.vy += 1.5 * seconds; // smoke and fire float up
    p.x += p.vx * seconds; p.y += p.vy * seconds; p.z += p.vz * seconds;
    p.size += p.grow * seconds;
    if (p.gravity && p.y < 0.05) p.life = 0; // water and sparks vanish when they land
  }
  for (let n = particles.length - 1; n >= 0; n--) if (particles[n].life <= 0) particles.splice(n, 1);
}

// ----- Wrecks and water spouts -----
function updateWrecks(seconds) {
  for (const wreck of wrecks) {
    wreck.time += seconds;
    wreck.vy -= gravity * seconds;
    wreck.y += wreck.vy * seconds;
    if (wreck.y > 0) wreck.flip += wreck.flipSpeed * seconds;
    else {
      wreck.y = 0;
      wreck.vy = Math.abs(wreck.vy) > 3 ? -wreck.vy * 0.3 : 0;
      // Land on its wheels or on its roof, whichever is closer.
      const landing = Math.round(wreck.flip / Math.PI) * Math.PI;
      wreck.flip += (landing - wreck.flip) * Math.min(1, 10 * seconds);
    }
    wreck.puff -= seconds;
    if (wreck.time < 15 && wreck.puff <= 0) { // smoke keeps rising for a while
      wreck.puff = 0.15;
      addParticle({ x: wreck.x + wobble(0.6), y: wreck.y + 1.4, z: wreck.z + wobble(0.6), vx: wobble(0.5), vy: 2, vz: wobble(0.5), drag: 0.5,
        size: 0.4, grow: 0.9, color: "#4a4a4a", alpha: 0.5, life: 2.5 });
      if (wreck.time < 5) addParticle({ x: wreck.x + wobble(0.8), y: wreck.y + 1, z: wreck.z + wobble(0.8), vy: 1.5, drag: 1,
        size: 0.35, grow: -0.3, color: "#ff7b00", glow: 1, alpha: 0.9, life: 0.6 });
    }
  }
  for (let n = wrecks.length - 1; n >= 0; n--) if (wrecks[n].time > 45) wrecks.splice(n, 1);

  for (const spout of spouts) {
    spout.time += seconds;
    for (let n = 0; n < 3; n++) {
      addParticle({ x: spout.x + wobble(0.15), y: 0.6, z: spout.z + wobble(0.15), vx: wobble(1), vy: 10 + Math.random() * 3, vz: wobble(1),
        gravity: 1, size: 0.12, color: "#7fc8ff", glow: 0.3, alpha: 0.7, life: 1.6 });
    }
    // Stand on the spout and the water shoots you up into the air!
    for (const body of [player, ...balls]) {
      if (Math.hypot(body.x - spout.x, body.z - spout.z) < 0.9 && body.y < 4 && !(body === player && myCar)) body.vy = Math.max(body.vy, 12);
    }
  }
  for (let n = spouts.length - 1; n >= 0; n--) if (spouts[n].time > 15) spouts.splice(n, 1);
}

function updateBoom(seconds) {
  boomClock += seconds;
  shake = Math.max(0, shake - seconds * 2.5);
  for (let n = later.length - 1; n >= 0; n--) { // run the things whose time has come
    later[n].delay -= seconds;
    if (later[n].delay <= 0) { const job = later.splice(n, 1)[0]; job.run(); }
  }
  updatePieces(seconds);
  updateParticles(seconds);
  updateWrecks(seconds);
  for (const tnt of tntBarrels) { // TNT comes back after a while, when you're not right next to it
    if (!tnt.gone) continue;
    tnt.goneTime += seconds;
    if (tnt.goneTime > tntComesBack && Math.hypot(tnt.x - player.x, tnt.z - player.z) > 12) {
      tnt.gone = false;
      tnt.cell.solids.push(tnt);
    }
  }
}

// ----- Sound -----
// A boom is made of random noise that fades out, played through a filter that makes it deep.
function playBoom(distance) {
  try {
    sound = sound || new AudioContext();
    const length = sound.sampleRate * 1.2;
    const noise = sound.createBuffer(1, length, sound.sampleRate);
    const data = noise.getChannelData(0);
    for (let n = 0; n < length; n++) data[n] = (Math.random() * 2 - 1) * Math.pow(1 - n / length, 3);
    const boomSound = sound.createBufferSource();
    boomSound.buffer = noise;
    const deep = sound.createBiquadFilter();
    deep.type = "lowpass";
    deep.frequency.value = 600;
    const volume = sound.createGain();
    volume.gain.value = 0.6 * Math.max(0.05, 1 - distance / 80);
    boomSound.connect(deep);
    deep.connect(volume);
    volume.connect(sound.destination);
    boomSound.start();
  } catch (error) { /* no sound on this computer: that's ok */ }
}

// ----- Drawing -----
function drawTNT(tnt, time) {
  const { x, z } = tnt;
  shape3D("ball", x, 0.55, z, 0.42, 0.58, 0.42, "#c62828");          // round barrel
  shape3D("box", x, 0.55, z, 0.7, 1.05, 0.7, "#c62828");
  for (const y of [0.15, 0.95]) shape3D("box", x, y, z, 0.74, 0.08, 0.74, "#5a1010"); // metal bands
  shape3D("box", x, 0.55, z, 0.72, 0.3, 0.72, "#ffffff");            // label
  for (const dx of [-0.18, 0, 0.18]) shape3D("box", x + dx, 0.55, z - 0.37, 0.1, 0.2, 0.02, "#111111"); // "TNT" on the label
  shape3D("box", x, 1.15, z, 0.05, 0.2, 0.05, "#333333");            // fuse
  if (Math.sin(time * 20) > 0) shape3D("ball", x, 1.27, z, 0.06, 0.06, 0.06, "#ffd23f", 1); // fizzing spark
}

function drawWrecks(eye) {
  for (const wreck of wrecks) {
    if (Math.hypot(wreck.x - eye[0], wreck.z - eye[2]) > viewDistance) continue;
    save3D();
    move3D(wreck.x, wreck.y + 0.85, wreck.z);
    turnY(wreck.facing);
    turnZ(wreck.flip); // flip over the long way, around the middle of the car
    move3D(0, -0.85, 0);
    drawCar({ x: 0, z: 0, facing: 0, color: "#2b2b2b", braking: false });
    restore3D();
  }
}

function drawBoom(eye) {
  const time = performance.now() / 1000;
  for (const p of pieces) {
    if (Math.abs(p.x - eye[0]) > detailDistance || Math.abs(p.z - eye[2]) > detailDistance) continue;
    save3D();
    move3D(p.x, p.y, p.z);
    turnX(p.turnX);
    turnZ(p.turnZ);
    const shrink = Math.min(1, p.life); // shrink away in the last second
    shape3D("box", 0, 0, 0, p.w * shrink, p.h * shrink, p.d * shrink, p.color);
    restore3D();
  }
  for (const p of particles) {
    const fade = p.alpha * Math.max(0, p.life / p.maxLife);
    if (p.flat) shape3D("disc", p.x, p.y, p.z, p.size, 1, p.size, p.color, p.glow, fade);
    else shape3D("ball", p.x, p.y, p.z, p.size, p.size, p.size, p.color, p.glow, fade);
  }
  drawWrecks(eye);
  return time;
}
