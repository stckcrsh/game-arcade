// ===== TRAFFIC: cars that drive around, and the traffic lights =====
// The settings (carCount, carSpeed, greenLightTime) are at the top of game.js.

const trafficCars = [];
const laneOffset = 1; // cars drive this far to the right of the middle of the road

// The lights take turns: first the z roads get green, then the x roads.
function lightFor(axis) {
  const time = (performance.now() / 1000) % (greenLightTime * 2);
  const zTurn = time < greenLightTime;
  const mine = axis === "z" ? zTurn : !zTurn;
  if (!mine) return "red";
  const timeLeft = greenLightTime - (time % greenLightTime);
  return timeLeft < 2 ? "yellow" : "green";
}

// A traffic car remembers which road it is on, which way it goes, and how far along it is.
// axis "z" means the road runs along z. dir is +1 or -1.
function addTrafficCar() {
  const firstRoad = blockSize, lastRoad = citySize - blockSize;
  const roads = cityBlocks - 1;
  const car = {
    axis: Math.random() < 0.5 ? "x" : "z",
    road: (1 + Math.floor(Math.random() * roads)) * blockSize,
    dir: Math.random() < 0.5 ? 1 : -1,
    along: firstRoad + 5 + Math.random() * (lastRoad - firstRoad - 10),
    speed: carSpeed,
    color: pickWith(Math.random, carColors),
    model: randomModel(Math.random),
    braking: false,
  };
  placeCar(car);
  car.facing = car.wantFacing;
  car.drawX = car.x;
  car.drawZ = car.z;
  trafficCars.push(car);
}

function addTraffic() {
  for (let n = 0; n < carCount; n++) addTrafficCar();
}

// Work out where the car is in the world, and which way it should point.
function placeCar(car) {
  if (car.axis === "z") {
    car.x = car.road - car.dir * laneOffset;
    car.z = car.along;
    car.wantFacing = car.dir > 0 ? 0 : Math.PI;
  } else {
    car.x = car.along;
    car.z = car.road + car.dir * laneOffset;
    car.wantFacing = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
}

// How fast the car wants to go, so it doesn't crash into things or run red lights.
function safeSpeed(car, nextCrossing) {
  let want = carSpeed;
  const toCrossing = Math.abs(nextCrossing - car.along);
  if (lightFor(car.axis) !== "green" && toCrossing > 5.8) {
    want = Math.min(want, (toCrossing - 6.5) * 2); // slow down and stop at the line
  }
  for (const other of trafficCars) { // don't bump into the car in front
    if (other === car || other.axis !== car.axis || other.road !== car.road || other.dir !== car.dir) continue;
    const gap = (other.along - car.along) * car.dir;
    if (gap > 0 && gap < 14) want = Math.min(want, (gap - 6) * 1.5);
  }
  // Stop for the player in the road, and for cars the player left in the road.
  const blockers = [player, ...leftCars, ...wrecks, ...rivals, ...police];
  for (const thing of blockers) {
    const ahead = (car.axis === "z" ? thing.z - car.z : thing.x - car.x) * car.dir;
    const sideways = Math.abs(car.axis === "z" ? thing.x - car.x : thing.z - car.z);
    const gap = thing === player && !myCar ? 4 : 6; // stop further back from cars than from people
    if (ahead > 0 && ahead < gap + 6 && sideways < 2.2 && (thing !== player || player.y < 3)) want = Math.min(want, (ahead - gap) * 2);
  }
  return Math.max(0, want);
}

// At a crossing, the car goes straight, turns left, or turns right.
function chooseTurn(car, crossing) {
  const firstRoad = blockSize, lastRoad = citySize - blockSize;
  const choices = [];
  const straightOn = crossing + car.dir * blockSize;
  if (straightOn >= firstRoad && straightOn <= lastRoad) choices.push("straight", "straight");
  if (car.road + blockSize <= lastRoad) choices.push(1);
  if (car.road - blockSize >= firstRoad) choices.push(-1);
  const choice = pickWith(Math.random, choices);
  if (choice === "straight") return;
  // Turning: the crossing road becomes our road.
  car.along = car.road;
  car.road = crossing;
  car.axis = car.axis === "z" ? "x" : "z";
  car.dir = choice;
}

function updateTraffic(seconds) {
  for (const car of trafficCars) {
    const nextCrossing = car.dir > 0
      ? (Math.floor(car.along / blockSize) + 1) * blockSize
      : (Math.ceil(car.along / blockSize) - 1) * blockSize;
    const want = safeSpeed(car, nextCrossing);
    car.braking = want < car.speed - 0.5;
    car.speed += (want - car.speed) * Math.min(1, 3 * seconds);
    car.along += car.dir * car.speed * seconds;
    const passed = car.dir > 0 ? car.along >= nextCrossing : car.along <= nextCrossing;
    if (passed) chooseTurn(car, nextCrossing);
    const oldX = car.x, oldZ = car.z;
    placeCar(car);
    // Remember how fast the car is moving, so it can push balls.
    car.vx = (car.x - oldX) / seconds;
    car.vz = (car.z - oldZ) / seconds;
    if (Math.hypot(car.vx, car.vz) > 40) car.vx = car.vz = 0; // it just turned a corner: that's not real speed
    // The drawn car slides and turns smoothly toward where it really is.
    const smooth = Math.min(1, 6 * seconds);
    car.drawX += (car.x - car.drawX) * smooth;
    car.drawZ += (car.z - car.drawZ) * smooth;
    let turnLeft = car.wantFacing - car.facing;
    while (turnLeft > Math.PI) turnLeft -= Math.PI * 2;  // always turn the short way round
    while (turnLeft < -Math.PI) turnLeft += Math.PI * 2;
    car.facing += turnLeft * smooth;
  }
}

// Moving cars push bodies (you and the balls) out of the way.
// We do the bounce as if the car was standing still, then add the car's speed back,
// which is how real physics handles moving things.
function hitTraffic(body, bounce) {
  for (const car of trafficCars) {
    if (Math.abs(car.x - body.x) > 4 || Math.abs(car.z - body.z) > 4) continue;
    const alongZ = car.axis === "z";
    const box = { x: car.x, z: car.z, w: alongZ ? 1.9 : 4, d: alongZ ? 4 : 1.9, h: 1.7 };
    body.vx -= car.vx; body.vz -= car.vz;
    hitSolid(body, box, bounce);
    body.vx += car.vx; body.vz += car.vz;
  }
}

function drawTraffic(eye, forwardX, forwardZ) {
  for (const car of trafficCars) {
    const dx = car.drawX - eye[0], dz = car.drawZ - eye[2];
    const distance = Math.hypot(dx, dz);
    if (distance > viewDistance || dx * forwardX + dz * forwardZ < -10) continue;
    const shown = { x: car.drawX, z: car.drawZ, facing: car.facing, color: car.color, braking: car.braking, model: car.model };
    if (distance < closeDistance) drawCar(shown);
    else drawFarCar(shown);
  }
}

// Far away cars are just two boxes. You can't see the mirrors from that far anyway!
function drawFarCar(car) {
  save3D();
  move3D(car.x, 0, car.z);
  turnY(car.facing);
  shape3D("box", 0, 0.6, 0, 1.9, 0.8, 4, car.color);
  shape3D("box", 0, 1.3, -0.2, 1.7, 0.7, 2.2, "#2a3644");
  restore3D();
}
