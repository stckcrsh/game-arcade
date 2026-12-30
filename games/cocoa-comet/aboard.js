// ===== WALKING THROUGH THE TRAIN, even while it is moving =====
// Out in the snow, a spot needs x and z. In the train you only go forward and back,
// so one number is enough: "far" says how far along the train you are.
let aboard = false;
const inside = { far: 0, facing: 0, up: 0, upSpeed: 0, moving: false };
const aisle = 0.55;        // the walkway is on this side of the seats
const trainFloor = 1.12;
let touchStart = 0;        // when a finger went down, to tell a tap from a hold

function walkAboard() {
  if (backpackOpen) toggleBackpack();
  if (mode === "walking") hopOffOrOn(); // climb back on first
  if (buildOpen) toggleBuild();
  aboard = !aboard;
  if (aboard) {
    Object.assign(inside, { far: firstCarSpot, facing: -Math.PI / 2, up: 0, upSpeed: 0 });
    message = "Walk with ← → or touch and hold. Go through the doors to the next car!";
    messageLeft = 5;
  }
  beep(aboard ? 620 : 420, 0.12);
  touchSpot = null;
  showButtons();
}

// Which car are you in? Find the one with the closest middle.
function carYouAreIn() {
  return carSpots().reduce((best, car) => (Math.abs(car - inside.far) < Math.abs(best - inside.far) ? car : best));
}
function insideSpot(up) {
  const car = carYouAreIn();
  return onTrain(car, inside.far - car, up, aisle);
}
function closeTo(rider) { return aboard && Math.abs(rider.x - inside.far) < 1.7; }

function updateAboard(seconds) {
  let goX = (keysDown.arrowright ? 1 : 0) - (keysDown.arrowleft ? 1 : 0);
  let goZ = (keysDown.arrowdown ? 1 : 0) - (keysDown.arrowup ? 1 : 0);
  if (touchSpot && time - touchStart > 0.2) { // holding, not tapping
    const spot = insideSpot(2);
    const here = flatSpot(spot.x, spot.y, spot.z);
    goX = Math.abs(touchSpot.x - here.x) > 14 ? touchSpot.x - here.x : 0;
    goZ = Math.abs(touchSpot.y - here.y) > 40 ? touchSpot.y - here.y : 0;
  }
  // Turn "right on the screen" into "forward on the train", whichever way the camera points.
  const turn = camera.yaw - trackAt(trainSpot + inside.far).heading;
  const forward = goX * Math.cos(turn) + goZ * Math.sin(turn);
  inside.moving = Math.abs(forward) > 0.3;
  if (inside.moving) {
    const way = Math.sign(forward);
    inside.far += way * aboardSpeed * seconds;
    inside.facing = way * Math.PI / 2;
    explorer.steps += seconds * 12;
  }
  const cars = carSpots();
  inside.far = Math.max(cars[cars.length - 1] - 1.7, Math.min(firstCarSpot + 1.7, inside.far));

  inside.upSpeed -= 16 * seconds;
  inside.up = Math.max(0, inside.up + inside.upSpeed * seconds);

  // The arrow points at the closest rider. Riders say hello as you walk past.
  const gaps = riders.map((rider) => Math.abs(rider.x - inside.far));
  const closest = gaps.indexOf(Math.min(...gaps));
  chosen = closest;
  for (const rider of riders) rider.quiet = Math.max(0, (rider.quiet || 0) - seconds);
  const rider = riders[closest];
  if (gaps[closest] < 0.8 && rider.quiet === 0 && rider.mood !== "wants") {
    rider.words = pickOne(rideWords);
    rider.quiet = 12; // wait a while before talking again
  }
}

const rideWords = ["Hello!", "What a view!", "Choo choo!", "So cozy!", "Are we there yet?", "I love this seat!", "Nice backpack!", "Wheee!"];

// Space gives cocoa to the rider next to you. If they don't want any, it's a little hop.
function spaceAboard() {
  const rider = riders[chosen];
  if (closeTo(rider) && rider.mood === "wants") giveCocoa(chosen);
  else if (inside.up === 0) { inside.upSpeed = 4.5; beep(440, 0.12, 0.05); }
}

// This is drawn on the car's own bit of track, so 0 is the middle of the car.
function drawAboard(car) {
  save3D();
  move3D(inside.far - car, trainFloor + inside.up, aisle);
  turnY(inside.facing);
  stretch3D(0.82, 0.82, 0.82); // duck a little, the roof is low!
  drawExplorerBody();
  restore3D();
}

function drawAboardWords() {
  for (const rider of riders) {
    if (!(rider.quiet > 9)) continue; // the words show for 3 seconds
    const place = riderSpot(rider, 3.7);
    const spot = flatSpot(place.x, place.y, place.z);
    if (spot.deep > 1 && rider.mood !== "wants") write(rider.words, spot.x, spot.y, 18, "#fff3c4");
  }
}
