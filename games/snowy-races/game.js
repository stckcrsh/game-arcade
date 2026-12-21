// ===== SETTINGS: change these numbers and see what happens! =====
const playerSpeed = 300;     // how fast you steer left and right
const startSpeed = 200;      // how fast you go down the mountain at the start
const topSpeed = 600;        // the fastest you can go
const speedUp = 15;          // how much faster you get every second
const treeCount = 18;        // how many trees are on the mountain
const bumpCount = 6;         // how many snow bumps to jump off
const jumpPower = 6;         // how high a bump throws you (going faster throws you higher!)
const gravity = 16;          // how fast you fall back down
const wipeoutTime = 1;       // seconds you stay down after hitting a tree
const playerSize = 40;
const hillSteepness = 0.3;   // 0 is flat, 1 is super steep
const snowColor = "#f4f9ff";
const skyColor = "#9fd0ff";
// Your rider's look: change these to design your own snowboarder!
const boardColor = "#ff8c1a";
const jacketColor = "#d6336c";
const pantsColor = "#2b3a67";
const hatColor = "#ffd166";
const scarfColor = "#3a86ff";
const hairColor = "#6b3e1f";
const skinColor = "#f1c27d";

// ===== SETUP =====
// There are two canvases: "world" for 3D at the back, "game" for words on top.
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words with this
setUp3D();

// The game keeps track of things in flat "pixel" spots, like a map.
// pixelsPerStep turns those spots into 3D steps when we draw.
const pixelsPerStep = 40;
const seeAhead = 2800; // how far down the mountain things can be, in pixels

// height is how high in the air you are (0 means on the snow).
const player = { x: canvas.width / 2, y: 140, lean: 0, height: 0, upSpeed: 0 };
let speed = startSpeed;    // how fast you go downhill right now
let distance = 0;          // how far you have ridden
let wipeoutLeft = 0;       // seconds until you can ride again
let airTime = 0;           // how long this jump has lasted
let bestAirTime = 0;       // your longest jump so far

// Everything on the mountain is a "thing" with a kind:
// tree (crash!), bump (jump!), lump (just snow), or pole (marks the edge).
const things = [];

// Put a thing somewhere down the mountain, ahead of you.
function placeThing(thing, startAnywhere) {
  thing.y = startAnywhere
    ? player.y + 300 + Math.random() * seeAhead
    : player.y + seeAhead + Math.random() * 400;
  thing.x = Math.random() * canvas.width;
  if (thing.kind === "pole") thing.x = Math.random() < 0.5 ? -15 : canvas.width + 15;
  thing.size = 25 + Math.random() * 20;
  thing.used = false; // a bump can only throw you once
}
function addThings(kind, count) {
  for (let i = 0; i < count; i++) {
    const thing = { kind: kind };
    placeThing(thing, true);
    things.push(thing);
  }
}
addThings("tree", treeCount);
addThings("bump", bumpCount);
addThings("lump", 40);
addThings("pole", 14);

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow")) event.preventDefault(); // don't scroll the page
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  touchSpot = null;
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}
canvas.addEventListener("pointerdown", (event) => { touchSpot = findSpot(event); });
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function steer(seconds) {
  const step = playerSpeed * seconds;
  let move = 0;
  if (keysDown.ArrowLeft) move -= step;
  if (keysDown.ArrowRight) move += step;
  // On a phone, the rider slides toward your finger.
  if (touchSpot) move = keepBetween(touchSpot.x - player.x, -step, step);

  player.x = keepBetween(player.x + move, playerSize / 2, canvas.width - playerSize / 2);
  player.lean = move / step || 0; // -1 is leaning left, 1 is leaning right
}

function inTheAir() {
  return player.height > 0 || player.upSpeed > 0;
}

// Gravity pulls you down a little more every moment, so jumps go up then curve down.
function fly(seconds) {
  if (!inTheAir()) return;
  airTime += seconds;
  player.upSpeed -= gravity * seconds;
  player.height += player.upSpeed * seconds;
  if (player.height <= 0) { // landed!
    player.height = 0;
    player.upSpeed = 0;
    bestAirTime = Math.max(bestAirTime, airTime);
  }
}

function isTouching(thing, reach) {
  return Math.abs(thing.x - player.x) < reach && Math.abs(thing.y - player.y) < reach;
}

function update(seconds) {
  if (wipeoutLeft > 0) {
    wipeoutLeft -= seconds;
    return; // you are lying in the snow, so nothing moves
  }

  steer(seconds);
  fly(seconds);
  speed = Math.min(topSpeed, speed + speedUp * seconds);
  distance += speed * seconds;

  // You stay still. Everything moves toward you, so it looks like you go down.
  for (const thing of things) {
    thing.y -= speed * seconds;
    if (thing.y < player.y - 300) placeThing(thing, false); // behind you, so reuse it

    // Going faster throws you higher.
    if (thing.kind === "bump" && !thing.used && !inTheAir() && isTouching(thing, 55)) {
      thing.used = true;
      airTime = 0;
      player.upSpeed = jumpPower * Math.sqrt(speed / startSpeed);
    }
    // High in the air, you fly right over the trees!
    const reach = thing.size / 2 + playerSize / 3;
    if (thing.kind === "tree" && player.height < 1.5 && isTouching(thing, reach)) {
      wipeoutLeft = wipeoutTime;
      speed = startSpeed; // crashing makes you start slow again
      player.height = 0;
      player.upSpeed = 0;
      placeThing(thing, false);
    }
  }
}

// ===== DRAW 3D: the mountain =====
// The mountain tilts down as it goes away from you, so things far ahead sit lower.
function groundHeight(z) {
  return hillSteepness * z;
}

// Stand on the sloped ground at x, z (so things stand up straight on the hill).
function standOnHill(x, z) {
  move3D(x, groundHeight(z), z);
  turnX(-Math.atan(hillSteepness));
}

// Turn a flat map spot into a 3D spot. Down the mountain is "into the screen".
function spotIn3D(thing) {
  return {
    x: (thing.x - canvas.width / 2) / pixelsPerStep,
    z: -(thing.y - player.y) / pixelsPerStep,
  };
}

function drawTree(s) {
  shape3D("box", 0, 0.5, 0, 0.4, 1, 0.4, "#6b4226");
  shape3D("cone", 0, 1, 0, 0.9 * s, 3 * s, 0.9 * s, "#2f6b3a");
  shape3D("cone", 0, 1 + 1.6 * s, 0, 0.65 * s, 2.2 * s, 0.65 * s, "#3c8248");
  shape3D("cone", 0, 1 + 3.2 * s, 0, 0.3 * s, 0.7 * s, 0.3 * s, "#ffffff"); // snow on top
  shape3D("disc", 0, 0.03, 0, 1.1 * s, 1, 1.1 * s, "#dde8f3");          // shady snow under it
}

function drawBump() {
  shape3D("ball", 0, 0, 0, 1.6, 0.7, 1.3, "#e3f0ff");
  shape3D("ball", 0, 0.45, 0.2, 1.0, 0.35, 0.7, "#ffffff"); // fresh snow on top
  // Blue flags so you can see the bump coming.
  shape3D("box", -1.7, 0.6, 0, 0.06, 1.2, 0.06, "#555555");
  shape3D("box", -1.5, 1.05, 0, 0.35, 0.25, 0.04, "#3a86ff");
  shape3D("box", 1.7, 0.6, 0, 0.06, 1.2, 0.06, "#555555");
  shape3D("box", 1.9, 1.05, 0, 0.35, 0.25, 0.04, "#3a86ff");
}

function drawThing3D(thing) {
  const spot = spotIn3D(thing);
  if (spot.z < -75 || spot.z > 8) return; // too far to see
  save3D();
  standOnHill(spot.x, spot.z);
  if (thing.kind === "tree") drawTree(thing.size / 35);
  if (thing.kind === "bump") drawBump();
  if (thing.kind === "lump") {
    const s = thing.size / 120;
    shape3D("ball", 0, 0, 0, s * 1.4, s * 0.6, s, "#e6eef8");
  }
  if (thing.kind === "pole") {
    shape3D("box", 0, 0.8, 0, 0.12, 1.6, 0.12, "#ff4d4d");
    shape3D("box", 0, 1.7, 0, 0.14, 0.2, 0.14, "#ffffff");
  }
  restore3D();
}

function drawRider3D() {
  const spot = spotIn3D(player);
  save3D();
  standOnHill(spot.x, 0);
  // A shadow on the snow, so you can see how high you are.
  const shadow = 0.7 / (1 + player.height * 0.3);
  shape3D("disc", 0, 0.02, 0, shadow, 1, shadow * 1.4, "#1d2b4a", 0, 0.25);
  move3D(0, player.height, 0);
  // Tip over when you wipe out, lean when you steer.
  if (wipeoutLeft > 0) turnZ(Math.PI / 2.2);
  else turnZ(-player.lean * 0.35);
  drawBoard();
  drawLegs();
  drawBody();
  drawArm(-1);
  drawArm(1);
  drawHead();
  restore3D();
}

// The rider's back faces the camera (+z), and the face looks down the mountain (-z).
function drawBoard() {
  shape3D("box", 0, 0.06, 0, 0.5, 0.08, 1.5, boardColor);
  shape3D("ball", 0, 0.1, -0.75, 0.25, 0.08, 0.2, boardColor);     // rounded front tip, bent up
  shape3D("ball", 0, 0.1, 0.75, 0.25, 0.08, 0.2, boardColor);      // rounded back tip
  shape3D("box", 0, 0.11, 0, 0.52, 0.02, 0.18, "#ffffff");         // white stripe across
  shape3D("box", 0, 0.11, 0.45, 0.52, 0.02, 0.08, "#222222");      // black stripe near the back
}

function drawLegs() {
  for (const side of [-1, 1]) {
    const x = side * 0.14;
    shape3D("box", x, 0.13, 0, 0.26, 0.08, 0.34, "#222222");       // binding that holds your boot
    shape3D("box", x, 0.22, 0, 0.2, 0.18, 0.3, "#3d3d3d");         // boot
    shape3D("box", x, 0.5, 0, 0.19, 0.45, 0.22, pantsColor);       // leg
    shape3D("box", x, 0.52, -0.11, 0.17, 0.12, 0.02, "#ffffff");   // shiny knee patch
  }
}

function drawBody() {
  shape3D("box", 0, 0.78, 0, 0.5, 0.12, 0.3, "#222222");           // belt
  shape3D("box", 0, 1.05, 0, 0.6, 0.55, 0.35, jacketColor);        // jacket
  // Race bib on your back, with a big number 1.
  shape3D("box", 0, 1.05, 0.18, 0.4, 0.4, 0.02, "#ffffff");
  shape3D("box", 0.02, 1.05, 0.195, 0.06, 0.26, 0.01, "#111111");  // the 1
  shape3D("box", -0.02, 1.15, 0.195, 0.06, 0.06, 0.01, "#111111"); // the little flag on the 1
  // Scarf around your neck, with an end that flaps in the wind.
  shape3D("box", 0, 1.36, 0, 0.42, 0.1, 0.38, scarfColor);
  const flap = Math.sin(performance.now() / 90) * 0.25 + speed / 900;
  save3D();
  move3D(0.1, 1.36, 0.19);
  turnX(-(flap + 0.5)); // blow backward, toward the camera
  shape3D("box", 0, -0.18, 0, 0.12, 0.36, 0.03, scarfColor);
  restore3D();
}

// side is -1 for the left arm, 1 for the right arm.
function drawArm(side) {
  // Arms point a bit down when riding, and up when you fly!
  const tilt = inTheAir() ? 0.7 : -0.25;
  save3D();
  move3D(side * 0.3, 1.25, 0); // the shoulder
  turnZ(side * tilt);           // turn at the shoulder, so the arm swings like a real one
  shape3D("box", side * 0.25, 0, 0, 0.5, 0.15, 0.15, jacketColor);
  shape3D("box", side * 0.4, 0, 0, 0.05, 0.16, 0.16, "#ffffff");   // white stripe on the sleeve
  shape3D("ball", side * 0.56, 0, 0, 0.1, 0.1, 0.1, "#222222");    // mitten
  restore3D();
}

function drawHead() {
  shape3D("box", 0, 1.43, 0, 0.14, 0.06, 0.14, skinColor);         // neck
  shape3D("ball", 0, 1.6, 0, 0.24, 0.24, 0.24, skinColor);         // head
  shape3D("ball", 0, 1.56, 0.06, 0.25, 0.2, 0.22, hairColor);      // hair poking out the back
  shape3D("ball", -0.24, 1.6, 0, 0.05, 0.07, 0.06, skinColor);     // ears
  shape3D("ball", 0.24, 1.6, 0, 0.05, 0.07, 0.06, skinColor);
  // Goggles: a strap all the way around, and big orange lenses on the front.
  shape3D("ball", 0, 1.64, 0, 0.255, 0.05, 0.255, "#222222");
  shape3D("box", 0, 1.64, -0.21, 0.4, 0.13, 0.06, "#ff9f1c", 0.3);
  shape3D("ball", 0, 1.74, 0, 0.27, 0.17, 0.27, hatColor);         // hat
  shape3D("ball", 0, 1.69, 0, 0.275, 0.04, 0.275, "#ffffff");      // stripe around the hat
  shape3D("ball", 0, 1.94, 0, 0.09, 0.09, 0.09, "#ffffff");        // pom-pom
}

// Big mountains far away. They don't move, because they are so far off.
function drawFarMountains() {
  for (let i = -3; i <= 3; i++) {
    const x = i * 22 + (i % 2) * 6;
    const tall = 30 + (i * i) % 4 * 4;
    shape3D("cone", x, -30, -80, 16, tall, 16, "#6f84a3");
    shape3D("cone", x, -30 + tall * 0.7, -80, 16 * 0.3, tall * 0.3, 16 * 0.3, "#ffffff");
  }
}

function drawMountain3D() {
  const riderX = spotIn3D(player).x;
  // The camera floats behind and above the rider, looking down the mountain.
  const lift = player.height * 0.5; // the camera rises a bit when you jump
  startFrame([riderX * 0.6, 3.2 + lift, 6], [riderX * 0.8, -1.5 + lift, -8], skyColor);

  drawFarMountains();
  save3D();
  standOnHill(0, 0);
  shape3D("box", 0, -0.1, -40, 120, 0.2, 160, snowColor);
  restore3D();

  for (const thing of things) drawThing3D(thing);
  drawRider3D();
  finishFrame();
}

// ===== DRAW WORDS: on the flat canvas on top =====
function drawWords() {
  pen.clearRect(0, 0, canvas.width, canvas.height); // see-through, so the 3D shows
  pen.fillStyle = "rgba(20, 33, 61, 0.6)";
  pen.fillRect(0, 0, 250, 100);
  pen.fillStyle = "white";
  pen.font = "bold 22px sans-serif";
  pen.textAlign = "left";
  pen.fillText("Distance: " + Math.floor(distance / 10) + " m", 12, 30);
  pen.fillText("Speed: " + Math.floor(speed / 10), 12, 58);
  pen.fillText("Best air: " + bestAirTime.toFixed(1) + " s", 12, 86);
  pen.textAlign = "center";
  if (inTheAir()) {
    pen.fillStyle = "#3a86ff";
    pen.font = "bold 44px sans-serif";
    pen.fillText("AIR TIME! " + airTime.toFixed(1) + " s", canvas.width / 2, 80);
  }
  if (wipeoutLeft > 0) {
    pen.fillStyle = "crimson";
    pen.font = "bold 56px sans-serif";
    pen.fillText("WIPEOUT!", canvas.width / 2, canvas.height / 2);
  }
}

function draw() {
  drawMountain3D();
  drawWords();
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
