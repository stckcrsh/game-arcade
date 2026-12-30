// ===== EXPLORING: hop off the train and look for items =====
const explorer = { x: 0, z: 3, facing: 0, steps: 0, jump: 0, jumpSpeed: 0, moving: false };
let walkFrom = "station";   // where to go back to: "station" or "riding"
let thingsInSnow = [];      // items waiting to be picked up, all over the map
let placesSearched = [];    // so each place only has items once per ride
let flyingItems = [];       // items zooming into the backpack
let messageLeft = 0;        // when this runs out, the message goes away

const keysDown = {};
let touchSpot = null;       // where a finger is pressing while you walk

// The same button gets you off the train and back on.
function hopOffOrOn() {
  if (mode === "walking") {
    mode = walkFrom;
    message = "";
    touchSpot = null;
    toot();
    showButtons();
  } else if (mode === "station") {
    startWalking("station");
  } else if (mode === "riding") {
    mode = "stopping"; // the brakes need a moment
    beep(900, 0.7, 0.03, 0, "sawtooth");
    showButtons();
  }
}

function startWalking(from) {
  if (buildOpen) toggleBuild();
  aboard = false;
  walkFrom = from;
  mode = "walking";
  // Hop out next to the train. If it's on a bridge, that's a big jump!
  const spot = trackAt(trainSpot);
  Object.assign(explorer, { x: spot.x + Math.sin(spot.heading) * 3.2, z: spot.z + Math.cos(spot.heading) * 3.2,
                            facing: spot.heading, jump: spot.y, jumpSpeed: 4 });
  if (from === "station") { // step out onto the platform, looking at the doors
    Object.assign(explorer, { x: 0, z: -4.3, facing: Math.PI, jump: floorHigh });
  }
  const place = from === "station" ? "station" : placeOnMap(spot.x, spot.z).id;
  if (placesSearched.includes(place)) {
    message = "Look for the light beams. There are items all over the map!";
  } else {
    placesSearched.push(place);
    hideItems(place);
    message = from === "station" ? "Walk in and greet your guests! The maze is behind the train." : "Find the items! Walk with the arrows, or touch and hold.";
  }
  messageLeft = 6;
  showButtons();
}

function insideBuilding(x, z) {
  return [...buildings, ...Object.values(builtBoxes)].some((box) => Math.hypot(box.x - x, box.z - z) < 8);
}

// Sprinkle items over the whole map, so there is always something to find.
function fillMapWithItems() {
  thingsInSnow = [];
  for (let tries = 0; tries < 2000 && thingsInSnow.length < itemsOnMap; tries++) {
    const x = mapMiddle.x + (Math.random() - 0.5) * mapSize * 2, z = mapMiddle.z + (Math.random() - 0.5) * mapSize * 2;
    if (Math.hypot(x - mapMiddle.x, z - mapMiddle.z) > mapSize - 5) continue;
    if (insideMaze(x, z, 2) || (Math.abs(x) < 26 && z < 0) || insideBuilding(x, z)) continue;
    const place = placeOnMap(x, z).id;
    const nearTrack = trackDistance(x, z);
    if (nearTrack < 4 || (place === "cave" && Math.abs(nearTrack - caveWide) < 4)) continue;
    const kinds = items.filter((item) => item.found === place || (place === "hills" && item.found === "station"));
    thingsInSnow.push({ kind: pickOne(kinds).id, x, z });
  }
  for (const [x, z] of [[-8.5, -9.5], [8.8, -19.5], [-8, -19.8], [9, -9.5]]) thingsInSnow.push({ kind: "mitten", x, z }); // in the hall
}

// Put extra items close to where you hopped off.
function hideItems(place) {
  const kind = items.find((item) => item.found === place).id;
  let hidden = 0;
  for (let tries = 0; tries < 400 && hidden < itemsPerPlace; tries++) {
    const turn = Math.random() * Math.PI * 2, far = 7 + Math.random() * 35;
    const x = explorer.x + Math.sin(turn) * far, z = explorer.z + Math.cos(turn) * far;
    const nearTrack = trackDistance(x, z);
    if (nearTrack < 4 || (place === "cave" && nearTrack > caveWide - 5)) continue;
    if (Math.abs(x) < 26 && z < 4) continue; // not on top of the station
    if (insideBuilding(x, z) || insideMaze(x, z, 2) || thingsInSnow.some((thing) => Math.hypot(thing.x - x, thing.z - z) < 4)) continue;
    thingsInSnow.push({ kind, x, z });
    hidden++;
  }
}

// ----- Bumping into things -----
function trainBoxes() {
  const boxes = [];
  for (const spot of [engineSpot, ...carSpots()]) {
    const { x, y, z, heading } = trackAt(trainSpot + spot);
    if (y < 2.2) boxes.push({ x, z, heading, halfX: 2.5, halfZ: 1.35 }); // you can walk under a high bridge
  }
  return boxes;
}

// If you are inside a box, slide out through its closest side.
function pushOut(box) {
  const c = Math.cos(box.heading), s = Math.sin(box.heading), chubby = 0.55;
  const awayX = explorer.x - box.x, awayZ = explorer.z - box.z;
  let x = awayX * c - awayZ * s, z = awayX * s + awayZ * c; // turn to match the box
  const deepX = box.halfX + chubby - Math.abs(x), deepZ = box.halfZ + chubby - Math.abs(z);
  if (deepX <= 0 || deepZ <= 0) return;
  if (deepX < deepZ) x += x < 0 ? -deepX : deepX;
  else z += z < 0 ? -deepZ : deepZ;
  explorer.x = box.x + x * c + z * s;
  explorer.z = box.z - x * s + z * c;
}

function jump() {
  if (explorer.jump <= floorAt(explorer.x, explorer.z)) { explorer.jumpSpeed = 6; beep(440, 0.15, 0.05); }
}

function updateWalking(seconds) {
  let goX = (keysDown.arrowright ? 1 : 0) - (keysDown.arrowleft ? 1 : 0);
  let goZ = (keysDown.arrowdown ? 1 : 0) - (keysDown.arrowup ? 1 : 0);
  if (touchSpot) { // walk towards the finger
    const here = flatSpot(explorer.x, 0.8, explorer.z);
    const gapX = touchSpot.x - here.x, gapY = touchSpot.y - here.y;
    if (Math.hypot(gapX, gapY) > 14) { goX = gapX; goZ = gapY; }
  }
  const far = Math.hypot(goX, goZ);
  explorer.moving = far > 0;
  if (far > 0) {
    // "Up" means away from the camera, so turn the direction to match the camera.
    // Dividing by "far" makes slanted walking the same speed as straight walking.
    const c = Math.cos(camera.yaw), s = Math.sin(camera.yaw);
    const walkX = (goX * c + goZ * s) / far, walkZ = (goZ * c - goX * s) / far;
    explorer.x += walkX * walkSpeed * seconds;
    explorer.z += walkZ * walkSpeed * seconds;
    explorer.facing = Math.atan2(walkX, walkZ);
    explorer.steps += seconds * 14;
  }
  for (const box of [...mazeWalls, ...caveWalls, ...stationBoxes(), ...buildingBoxes, ...trainBoxes()]) pushOut(box);
  // Stay on the map.
  const fromMiddle = Math.hypot(explorer.x - mapMiddle.x, explorer.z - mapMiddle.z);
  if (fromMiddle > mapSize) {
    explorer.x = mapMiddle.x + (explorer.x - mapMiddle.x) * mapSize / fromMiddle;
    explorer.z = mapMiddle.z + (explorer.z - mapMiddle.z) * mapSize / fromMiddle;
  }
  checkChest();

  explorer.jumpSpeed -= 16 * seconds; // gravity pulls you back down
  explorer.jump = Math.max(floorAt(explorer.x, explorer.z), explorer.jump + explorer.jumpSpeed * seconds);

  for (const thing of thingsInSnow) {
    if (Math.hypot(thing.x - explorer.x, thing.z - explorer.z) < 1.3) pickUp(thing);
  }
  thingsInSnow = thingsInSnow.filter((thing) => !thing.taken);
}

function pickUp(thing) {
  thing.taken = true;
  const item = items.find((one) => one.id === thing.kind);
  const spot = flatSpot(thing.x, 1, thing.z);
  flyingItems.push({ icon: item.icon, x: spot.x, y: spot.y, part: 0 });
  putInBackpack(item.id);
  beep(700, 0.12); beep(1050, 0.2, 0.08, 0.08);
  message = "You found: " + item.name + "! Tap the backpack to see it.";
  messageLeft = 4;
}

// Items keep flying even after you hop back on the train.
function updateFlyingItems(seconds) {
  for (const flying of flyingItems) {
    flying.part += seconds * 1.6;
    if (flying.part >= 1) { bounceBackpack(); beep(300, 0.1); }
  }
  flyingItems = flyingItems.filter((flying) => flying.part < 1);
}

// ----- Drawing -----
function drawExplorer() {
  shape3D("disc", explorer.x, floorAt(explorer.x, explorer.z) + 0.12, explorer.z, 0.6, 1, 0.6, "#8fa3cf", 0, 0.5); // shadow
  save3D();
  move3D(explorer.x, explorer.jump, explorer.z);
  turnY(explorer.facing);
  drawExplorerBody();
  restore3D();
}

function drawExplorerBody() {
  const walking = aboard ? inside.moving : explorer.moving;
  save3D();
  move3D(0, 0.84 * explorerLook.size, 0); // hips are above the ground
  drawPerson(explorerLook, cheerTime > 0 ? "cheer" : walking ? "walk" : "stand", false, "#d8405a");
  shape3D("round", 0, 0.42, -0.3, 0.24, 0.32, 0.16, "#c23a50");  // backpack
  shape3D("round", 0, 0.28, -0.42, 0.17, 0.14, 0.08, "#e0697b");
  for (const side of [-1, 1]) shape3D("box", side * 0.17, 0.48, 0.2, 0.05, 0.4, 0.04, "#8f2a3c"); // straps
  restore3D();
}

function drawThingsInSnow() {
  thingsInSnow.forEach((thing, i) => {
    if (!canSee(thing.x, thing.z, 3, 130)) return;
    if (Math.hypot(thing.x - camera.eye[0], thing.z - camera.eye[2]) < 12) return; // too close: it would block the camera
    if (insideHall(thing.x, thing.z) && !youAreInHall()) return;
    save3D();
    move3D(0, floorAt(thing.x, thing.z), 0);
    shape3D("disc", thing.x, 0.1, thing.z, 0.75, 1, 0.75, "#ffd23f", 1, 0.45); // a golden ring shows where to walk
    shape3D("drum", thing.x, 1.6, thing.z, 0.12, 9, 0.12, "#ffe79a", 1, 0.35); // a light beam you can see from far away
    save3D();
    move3D(thing.x, 0.9 + Math.sin(time * 3 + i) * 0.15, thing.z);
    turnY(time * 1.5 + i);
    itemDrawings[thing.kind]();
    restore3D();
    restore3D();
  });
}

function drawFlyingItems() {
  for (const flying of flyingItems) {
    const x = flying.x + (backpackSpot.x - flying.x) * flying.part;
    const y = flying.y + (backpackSpot.y - flying.y) * flying.part - Math.sin(flying.part * Math.PI) * 90;
    write(flying.icon, x, y, 34);
  }
}
