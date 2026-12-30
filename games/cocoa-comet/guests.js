// ===== INSIDE THE STATION: walls, furniture and guests to greet =====
const hall = { x: 0, z: -14.5, halfX: 11, halfZ: 6.5, tall: 5.5 }; // the big room
const floorHigh = 0.5; // the platform is a little step up from the snow
const doorWide = 5;

const onPlatform = (x, z) => Math.abs(x) < 24 && z < -2.5 && z > -26;
const floorAt = (x, z) => (onPlatform(x, z) ? floorHigh : 0);
const insideHall = (x, z) => Math.abs(x - hall.x) < hall.halfX && Math.abs(z - hall.z) < hall.halfZ;
const youAreInHall = () => mode === "walking" && insideHall(explorer.x, explorer.z);

// The front wall is two pieces, with a doorway between them.
const frontWide = (hall.halfX * 2 - doorWide) / 2;
const frontMiddle = doorWide / 2 + frontWide / 2;
const hallWalls = [
  { x: 0, z: hall.z - hall.halfZ, halfX: hall.halfX, halfZ: 0.25, facing: [0, 1] },
  { x: -hall.halfX, z: hall.z, halfX: 0.25, halfZ: hall.halfZ, facing: [1, 0] },
  { x: hall.halfX, z: hall.z, halfX: 0.25, halfZ: hall.halfZ, facing: [-1, 0] },
  { x: -frontMiddle, z: hall.z + hall.halfZ, halfX: frontWide / 2, halfZ: 0.25, facing: [0, -1], windows: true },
  { x: frontMiddle, z: hall.z + hall.halfZ, halfX: frontWide / 2, halfZ: 0.25, facing: [0, -1], windows: true },
].map((wall) => ({ heading: 0, ...wall }));
const furniture = [
  { x: 0, z: -19, halfX: 3, halfZ: 0.6 },      // ticket desk
  { x: -9.6, z: -14.5, halfX: 0.9, halfZ: 1.6 }, // fireplace
  { x: 7.5, z: -12, halfX: 1.6, halfZ: 0.5 },  // benches
  { x: 7.5, z: -17, halfX: 1.6, halfZ: 0.5 },
  { x: -5, z: -11, halfX: 1.2, halfZ: 1.2 },   // cocoa table
].map((box) => ({ heading: 0, ...box }));
// The things you build take up room too, once you own them.
const builtBoxes = {
  tree: { x: -19, z: -13, heading: 0, halfX: 1.2, halfZ: 1.2 },
  clock: { x: 19, z: -13, heading: 0, halfX: 1.4, halfZ: 1.4 },
  fountain: { x: -13, z: -6, heading: 0, halfX: 1.5, halfZ: 1.5 },
  globe: { x: 13, z: -6, heading: 0, halfX: 1.4, halfZ: 1.4 },
};
function stationBoxes() {
  return [...hallWalls, ...furniture, ...saved.built.filter((id) => builtBoxes[id]).map((id) => builtBoxes[id])];
}

function drawHall() {
  const inside = youAreInHall();
  shape3D("box", 0, 0.52, hall.z, hall.halfX * 2, 0.06, hall.halfZ * 2, "#c98d62");   // wooden floor
  shape3D("box", 0, 0.56, -12.5, 3, 0.06, 9.5, "#b8344f");                             // red carpet
  for (const wall of hallWalls) {
    // Like a dollhouse: when you're inside, walls in front of the camera disappear.
    const inFront = (camera.eye[0] - wall.x) * wall.facing[0] + (camera.eye[2] - wall.z) * wall.facing[1] > 0;
    if (inside && !inFront) continue;
    shape3D("box", wall.x, 0.5 + hall.tall / 2, wall.z, wall.halfX * 2 + 0.3, hall.tall, wall.halfZ * 2, "#b8577a");
    if (wall.windows) for (const side of [-2, 2]) {
      shape3D("box", wall.x + side, 3.6, wall.z, 2, 2.4, 0.7, "#ffe9a0", 0.9);
      shape3D("box", wall.x + side, 3.6, wall.z, 0.15, 2.4, 0.8, "#4b3a86");
    }
  }
  if (!inside) { // the roof comes off when you walk in
    shape3D("box", 0, 5.3, hall.z + hall.halfZ, doorWide, 1.5, 0.5, "#b8577a");
    shape3D("box", 0, 6.2, hall.z, 24, 0.5, 15, "#4b3a86");
    shape3D("box", 0, 7.1, hall.z, 18, 1.4, 10.5, "#4b3a86");
    shape3D("box", 0, 7.9, hall.z, 18.4, 0.3, 11, "#ffffff");
    return;
  }
  shape3D("box", 0, 1.2, -19, 6, 1.4, 1.2, "#7a4a2c");                                 // ticket desk
  shape3D("box", 0, 1.95, -19, 6.4, 0.15, 1.5, gold);
  drawMug(1.8, 2, -19, 0.7, "#ff6b6b", "cream");
  shape3D("box", -10, 2, -14.5, 1.4, 3, 3.4, "#8c8296");                               // fireplace
  shape3D("box", -9.25, 1.4, -14.5, 0.1, 1.7, 2, "#2b1a2a");
  for (let i = 0; i < 4; i++) {
    shape3D("cone", -9.05, 0.6, -15.1 + i * 0.4, 0.25, 0.9 + Math.sin(time * 9 + i * 2) * 0.3, 0.25, i % 2 ? "#ff8a2b" : "#ffd23f", 1);
  }
  for (const z of [-12, -17]) {                                                        // benches
    shape3D("box", 7.5, 1.05, z, 3.2, 0.2, 1, "#8a5a36");
    for (const side of [-1.2, 1.2]) shape3D("box", 7.5 + side, 0.75, z, 0.25, 0.5, 0.8, "#5a3d2b");
  }
  shape3D("drum", -5, 0.5, -11, 1.2, 1, 1.2, "#7fd8c8");                               // cocoa table
  drawMug(-5.4, 1.5, -11, 0.6, "#ffd23f");
  drawMug(-4.5, 1.5, -10.7, 0.6, "#ff6b6b", "candycane");
}

// ----- Guests -----
const guestSpots = [
  [-7, -17.5], [4.2, -11], [7.5, -14.5], [-3.6, -15], [3, -17],          // inside
  [-8, -5.5], [7, -5], [17.5, -7], [-17.5, -7], [0.5, -22 - 1.5],        // on the platform, and one hiding behind!
];
const greetings = ["Hi there!", "I love trains!", "Happy snow day!", "So cozy here!", "Is that cocoa?", "Nice hat!", "All aboard soon?", "Best station ever!"];
let guests = [];

function newGuests() {
  guests = guestSpots.map(([x, z], i) => ({
    x, z, seat: i, facing: Math.random() * 6,
    look: makeLook(), standing: true,
    kind: Math.floor(Math.random() * riderKinds.length),
    scarf: pickOne(["#ff4f6d", "#ffd23f", "#4fc3ff", "#8dff9a", "#ff9a3c"]),
    mood: "resting", warmth: 1, given: pickOne(toppings).id, greeted: false, wordsLeft: 0, words: "",
  }));
}

function updateGuests(seconds) {
  for (const guest of guests) {
    guest.wordsLeft = Math.max(0, guest.wordsLeft - seconds);
    if (guest.wordsLeft === 0) guest.mood = "resting";
    if (mode !== "walking") continue;
    const gap = Math.hypot(explorer.x - guest.x, explorer.z - guest.z);
    if (gap < 5) guest.facing += turnBetween(guest.facing, Math.atan2(explorer.x - guest.x, explorer.z - guest.z)) * Math.min(1, seconds * 6);
    if (gap < 2 && !guest.greeted) greet(guest);
  }
}

// Walk up to a guest to say hello. You also hand them a cocoa!
function greet(guest) {
  guest.greeted = true;
  guest.mood = "happy";
  guest.words = pickOne(greetings);
  guest.wordsLeft = 3;
  saved.coins += greetCoins;
  const count = guests.filter((one) => one.greeted).length;
  message = "You greeted a guest! +" + greetCoins + " coins (" + count + " of " + guests.length + ")";
  if (count % 3 === 0) { // every third guest has a present for you
    const gift = pickOne(items);
    const spot = flatSpot(guest.x, 2, guest.z);
    flyingItems.push({ icon: gift.icon, x: spot.x, y: spot.y, part: 0 });
    putInBackpack(gift.id);
    message = "A present! You got: " + gift.name;
  }
  if (count === guests.length) {
    saved.coins += allGuestsCoins;
    message = "You greeted EVERYONE! +" + allGuestsCoins + " bonus coins!";
  }
  messageLeft = 4;
  beep(660, 0.12); beep(880, 0.2, 0.08, 0.1);
  saveGame();
}

function drawGuests() {
  for (const guest of guests) {
    // From outside, the walls hide the guests in the hall, so don't draw them.
    if (insideHall(guest.x, guest.z) && !youAreInHall()) continue;
    save3D();
    move3D(guest.x, floorHigh - 1.15, guest.z);
    turnY(guest.facing);
    drawRider(guest, 0, time);
    restore3D();
  }
}

function drawGuestWords() {
  if (mode !== "walking" || !onPlatform(explorer.x, explorer.z)) return;
  for (const guest of guests) {
    if (insideHall(guest.x, guest.z) !== youAreInHall()) continue;
    const spot = flatSpot(guest.x, 3.4, guest.z);
    if (spot.deep < 1) continue;
    if (guest.wordsLeft > 0) write(guest.words, spot.x, spot.y, 17, "#fff3c4");
    else if (!guest.greeted) write("👋", spot.x, spot.y + Math.sin(time * 5 + guest.seat) * 4, 22);
  }
}
