// ===== EXPLORING: hop off the train and look for items =====
const explorer = { x: 0, z: 3, facing: 0, steps: 0, jump: 0, jumpSpeed: 0 };
let walkFrom = "station";   // where to go back to: "station" or "riding"
let thingsInSnow = [];      // items waiting to be picked up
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
  walkFrom = from;
  mode = "walking";
  Object.assign(explorer, { x: 0, z: 3, facing: 0, jump: 0, jumpSpeed: 4 });
  thingsInSnow = [];
  const place = from === "station" ? "station" : placeAt(0).id;
  if (placesSearched.includes(place)) {
    message = "You already found everything here. Try the next place!";
  } else {
    placesSearched.push(place);
    hideItems(place);
    message = "Find the items! Walk with the arrows, or touch and hold. Space jumps.";
  }
  messageLeft = 6;
  showButtons();
}

function hideItems(place) {
  const kind = items.find((item) => item.found === place).id;
  for (let i = 0; i < itemsPerPlace; i++) {
    // Spread them out from left to right, with a little luck mixed in.
    const across = -10 + 20 * (i + 0.2 + Math.random() * 0.6) / itemsPerPlace;
    thingsInSnow.push({ kind, x: across, z: 3 + Math.random() * 4 });
  }
}

function jump() {
  if (explorer.jump === 0) { explorer.jumpSpeed = 6; beep(440, 0.15, 0.05); }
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
  if (far > 0) {
    // Dividing by "far" makes slanted walking the same speed as straight walking.
    explorer.x += goX / far * walkSpeed * seconds;
    explorer.z += goZ / far * walkSpeed * seconds;
    explorer.facing = Math.atan2(goX, goZ);
    explorer.steps += seconds * 12;
  }
  explorer.x = Math.max(-11.5, Math.min(11.5, explorer.x));
  explorer.z = Math.max(2.4, Math.min(8, explorer.z)); // stay in the snow, off the track

  explorer.jumpSpeed -= 16 * seconds; // gravity pulls you back down
  explorer.jump = Math.max(0, explorer.jump + explorer.jumpSpeed * seconds);

  for (const thing of thingsInSnow) {
    if (Math.hypot(thing.x - explorer.x, thing.z - explorer.z) < 1) pickUp(thing);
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
  const swing = Math.sin(explorer.steps) * 0.35;
  shape3D("disc", explorer.x, 0.06, explorer.z, 0.6, 1, 0.6, "#8fa3cf", 0, 0.5); // shadow
  save3D();
  move3D(explorer.x, explorer.jump, explorer.z);
  turnY(explorer.facing);
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.2, 0.18, side * swing, 0.18, 0.18, 0.26, "#3b2f6b");            // boots
    shape3D("ball", side * 0.52, 0.85, -side * swing * 0.8, 0.17, 0.3, 0.17, "#ffb52e");     // arms
    shape3D("ball", side * 0.16, 1.55, 0.39, 0.06, 0.08, 0.05, "#1a1a2e");                   // eyes
  }
  shape3D("ball", 0, 0.8, 0, 0.5, 0.55, 0.44, "#ffb52e");     // puffy coat
  shape3D("box", 0, 0.9, -0.5, 0.62, 0.7, 0.34, "#e2405a");   // backpack
  shape3D("box", 0, 0.76, -0.7, 0.4, 0.3, 0.12, "#ff7f92");
  shape3D("ball", 0, 1.5, 0, 0.42, 0.4, 0.4, "#c98d62");      // head
  shape3D("ball", 0, 1.72, -0.04, 0.46, 0.32, 0.44, "#1fb5a8"); // hat
  shape3D("ball", 0, 2.1, -0.04, 0.16, 0.16, 0.16, "#ffffff");  // pompom
  restore3D();
}

function drawThingsInSnow() {
  thingsInSnow.forEach((thing, i) => {
    shape3D("disc", thing.x, 0.07, thing.z, 0.75, 1, 0.75, "#ffd23f", 1, 0.45); // a golden ring shows where to walk
    save3D();
    move3D(thing.x, 0.9 + Math.sin(time * 3 + i) * 0.15, thing.z);
    turnY(time * 1.5 + i);
    itemDrawings[thing.kind]();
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
