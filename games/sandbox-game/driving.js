// ===== DRIVING: getting in and out of cars, and driving them =====
// The settings (driveTopSpeed, carAcceleration, steerSpeed) are at the top of game.js.

let myCar = null;        // the car you are driving right now, or null when you are walking
const leftCars = [];     // cars you got out of. They stay where you left them.
let honkTime = 0;        // counts down after you honk
let sound = null;        // the web page's sound maker, made the first time you honk
const carBox = { x: 0, z: 0, w: 1.9, d: 4, h: 1.6 }; // a car's size, as if it pointed along z

// Find a car close enough to get into.
function nearestCar() {
  let best = null, bestDistance = 3.2;
  function check(x, z, kind, thing, y = 0) {
    if (Math.abs(player.y - 0.7 - y) > 2.5) return; // too far above or below (like a helicopter up in the sky)
    const distance = Math.hypot(x - player.x, z - player.z);
    if (distance < bestDistance) { bestDistance = distance; best = { kind, thing }; }
  }
  for (const car of leftCars) check(car.x, car.z, "left", car, car.y || 0);
  for (const car of trafficCars) check(car.x, car.z, "traffic", car);
  for (const deer of parkDeer) check(deer.x, deer.z, "deer", deer); // reindeer in the parks (in winter.js)
  for (const solid of solidsNear(player.x, player.z)) {
    if (solid.kind === "car") check(solid.x, solid.z, "parked", solid);
  }
  return best;
}

function getInCar(found) {
  let car;
  if (found.kind === "left") {
    car = found.thing;
    leftCars.splice(leftCars.indexOf(car), 1);
    checkFoundDiamond(car); // the free diamond car? (in carshop.js)
  } else if (found.kind === "deer") { // hop on a reindeer! (no police stars for this)
    const deer = found.thing;
    parkDeer.splice(parkDeer.indexOf(deer), 1);
    car = { x: deer.x, z: deer.z, facing: deer.turn, color: "#8b5a2b", model: deer.redNose ? "rednose" : "reindeer", owned: true };
    note(deer.redNose ? "🦌🔴 You're riding " + redNoseName + ", the fastest reindeer of all!" : "🦌 Giddy up! You're riding a reindeer!");
  } else if (found.kind === "traffic") { // taking a car from its driver is stealing!
    const t = found.thing;
    trafficCars.splice(trafficCars.indexOf(t), 1);
    addWanted(1, "You stole a car!");
    car = { x: t.x, z: t.z, facing: t.facing, color: t.color, model: t.model };
  } else { // a parked car: take its two solids out of the city
    const s = found.thing;
    const cell = cellAt(s.x, s.z);
    addWanted(1, "You stole a car!");
    cell.solids = cell.solids.filter((o) => !((o.kind === "car" || o.kind === "cabin") && o.x === s.x && o.z === s.z));
    car = { x: s.x, z: s.z, facing: s.facing, color: s.color, model: s.model };
  }
  car.speed = 0;
  car.vx = 0;
  car.vz = 0;
  car.braking = false;
  myCar = car;
}

function getOutOfCar() {
  // Climb out of the driver's door, on the car's left side.
  player.x = myCar.x + Math.cos(myCar.facing) * 2.3;
  player.z = myCar.z - Math.sin(myCar.facing) * 2.3;
  player.y = (myCar.y || 0) + 0.7; // a helicopter might be up in the air!
  player.vx = player.vy = player.vz = 0;
  myCar.speed = myCar.vx = myCar.vz = 0;
  myCar.vy = 0;
  myCar.braking = false;
  leftCars.push(myCar);
  myCar = null;
}

// The E key (or the CAR button) gets you in or out.
function useCarButton() {
  if (player.rag) return; // too floppy to drive right now
  if (myCar) { getOutOfCar(); return; }
  const found = nearestCar();
  if (found) getInCar(found);
}

function honk() {
  if (honkTime > 0) return;
  honkTime = 0.6;
  try { // a honk is two buzzy notes played together
    sound = sound || new AudioContext();
    const volume = sound.createGain();
    volume.gain.value = 0.12;
    volume.connect(sound.destination);
    for (const pitch of [392, 494]) {
      const note = sound.createOscillator();
      note.type = "square";
      note.frequency.value = pitch;
      note.connect(volume);
      note.start();
      note.stop(sound.currentTime + 0.35);
    }
  } catch (error) { /* no sound on this computer: that's ok */ }
  for (const w of walkers) {
    if (Math.hypot(w.x - player.x, w.z - player.z) < 12) {
      w.saying = pickWith(Math.random, ["Beep beep!", "Whoa!", "I'm walking here!", "Hi!"]);
      w.sayTime = 1.6;
      if (w.hopHeight === 0) w.hopSpeed = 4;
    }
  }
}

// ----- Car physics -----
// Bump a body against a car that may be turned any way. We turn the body into
// the car's own direction, bump it against a plain box, then turn it back.
// We also take away the car's speed first and add it back after, so a moving
// car shoves things the way real moving things do.
function hitCar(body, car, bounce) {
  const dx = body.x - car.x, dz = body.z - car.z;
  if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return;
  const c = Math.cos(car.facing), s = Math.sin(car.facing);
  const cvx = car.vx || 0, cvz = car.vz || 0;
  const rvx = body.vx - cvx, rvz = body.vz - cvz;
  const local = {
    x: dx * c - dz * s, y: body.y - (car.y || 0), z: dx * s + dz * c, // y: a helicopter can be up high
    vx: rvx * c - rvz * s, vy: body.vy, vz: rvx * s + rvz * c, r: body.r, onGround: false,
  };
  hitSolid(local, carBox, bounce);
  body.x = car.x + local.x * c + local.z * s;
  body.z = car.z - local.x * s + local.z * c;
  body.y = local.y + (car.y || 0);
  body.vy = local.vy;
  body.vx = local.vx * c + local.vz * s + cvx;
  body.vz = -local.vx * s + local.vz * c + cvz;
  if (local.onGround) body.onGround = true;
}

// Cars you left behind are solid. So is the car you're driving, for balls.
function hitMyCars(body, bounce) {
  for (const car of leftCars) hitCar(body, car, bounce);
  for (const wreck of wrecks) if (wreck.y < 0.3) hitCar(body, wreck, bounce);
  if (myCar && body !== player) hitCar(body, myCar, bounce);
}

// Your car bumps into the world as two balls, one at the front and one at the back.
// If something pushes them, the car gets pushed too.
function carBumpsWorld(car) {
  let crashed = false;
  for (const end of [-1.1, 1.1]) {
    const px = car.x + Math.sin(car.facing) * end, pz = car.z + Math.cos(car.facing) * end;
    const point = makeBody(px, 0.8, pz, 1, 1000);
    point.vx = car.vx;
    point.vz = car.vz;
    if (!isReindeer(car)) checkRam(point, car); // hit another car fast enough and it goes BOOM (reindeer just bump)
    touchTNT(point);
    for (const solid of solidsNear(px, pz)) {
      if (solid.noCollide) continue;
      // Hit a street thing fast enough and it smashes, instead of stopping you.
      if (breakable.includes(solid.kind) && Math.abs(car.speed) > breakSpeed && touching(point, solid)) {
        breakSolid(solid, car.vx, car.vz);
        car.speed *= 0.85;
        continue;
      }
      hitSolid(point, solid, 0);
    }
    hitTraffic(point, 0);
    hitWalkers(point, 0);
    hitCityEdge(point);
    for (const other of leftCars) hitCar(point, other, 0);
    for (const other of rivals) hitCar(point, other, 0); // you can bump into the cars you race
    hitPolice(point, 0);
    const moveX = point.x - px, moveZ = point.z - pz;
    if (Math.hypot(moveX, moveZ) > 0.01) {
      car.x += moveX;
      car.z += moveZ;
      crashed = true;
    }
  }
  return crashed;
}

function driveCar(controls, seconds) {
  const car = myCar;
  if (flies(car)) { flyHeli(controls, seconds); return; } // helicopters and sleighs fly instead (in sky.js)
  car.braking = false;
  if (controls.walk > 0) { // gas
    car.speed += pickupOf(car) * controls.walk * seconds * (car.speed < 0 ? 2 : 1);
  } else if (controls.walk < 0) { // brake, then go backwards
    if (car.speed > 0) { car.speed -= pickupOf(car) * 2 * seconds; car.braking = true; }
    else car.speed -= pickupOf(car) * 0.6 * seconds;
  } else {
    car.speed *= Math.max(0, 1 - 0.8 * seconds); // roll to a stop
  }
  car.speed = keepBetween(car.speed, -8, topSpeedOf(car)); // faster cars have a higher top speed
  // You can only steer while moving. Going backwards, the steering flips, like a real car.
  car.facing += controls.turn * steerSpeed * keepBetween(car.speed / 6, -1, 1) * seconds;

  const oldX = car.x, oldZ = car.z;
  car.vx = Math.sin(car.facing) * car.speed;
  car.vz = Math.cos(car.facing) * car.speed;
  car.x += car.vx * seconds;
  car.z += car.vz * seconds;
  if (carBumpsWorld(car) && Math.abs(car.speed) > 3) car.speed *= -0.25; // crash! bounce back a little

  car.vx = (car.x - oldX) / seconds;
  car.vz = (car.z - oldZ) / seconds;
  if (controls.jump) honk();
  // The diamond car leaves a trail of sparkles when it goes fast.
  if (car.model === "diamond" && Math.abs(car.speed) > 15 && Math.random() < 0.6) {
    addParticle({ x: car.x - Math.sin(car.facing) * 2.4 + wobble(0.8), y: 0.5 + Math.random() * 0.6, z: car.z - Math.cos(car.facing) * 2.4 + wobble(0.8),
      size: 0.1, color: pickWith(Math.random, ["#ffffff", "#b9f2ff", "#e0faff"]), glow: 1, alpha: 1, life: 0.6 });
  }

  // The player rides along inside, so the camera and pigeons know where you are.
  player.x = car.x;
  player.z = car.z;
  player.y = 0.7;
  player.vx = player.vy = player.vz = 0;
  player.turn = car.facing;
}

// ----- Drawing -----
function drawMyCars(eye) {
  for (const car of leftCars) {
    const distance = Math.hypot(car.x - eye[0], car.z - eye[2]);
    if (distance < closeDistance || flies(car)) drawCar(car);
    else if (distance < viewDistance) drawFarCar(car);
  }
  if (!myCar) return;
  drawCar(myCar);
  // You, sitting in the driver's seat.
  save3D();
  move3D(myCar.x, myCar.y || 0, myCar.z);
  turnY(myCar.facing);
  const seat = carModels[myCar.model || "classic"].seat; // low cars have low seats
  move3D(seat[2] === undefined ? 0.45 : seat[2], seat[0], seat[1]); // the third number, if there is one, is how far to the side
  shape3D("box", 0, 1.55, 0, 0.55, 0.3, 0.32, playerLook.shirt);
  drawHead(playerLook, 1, true);
  restore3D();
}
