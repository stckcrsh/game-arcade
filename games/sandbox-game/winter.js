// ===== WINTER: falling snow, reindeer, and Santa's sleigh dropping presents =====
// The settings (snowOn, snowAmount, sleighSpeed, presentEvery, presentCoins) are at the top of game.js.

const snowflakes = [];
const parkDeer = [];      // reindeer standing in the parks, nibbling
const presents = [];      // presents Santa dropped
const sleigh = { x: 0, y: 40, z: 0, facing: 0, angle: 0, middleX: 0, middleZ: 0, dropClock: 5, sayTime: 0 };
const santaLook = { shirt: "#d62828", pants: "#d62828", skin: "#f1c27d", hair: "#ffffff", shoes: "#222222", eyes: "#3a6fd8",
  cap: false, capColor: "#d62828", hairStyle: "short", backpack: null, badge: false, size: 1.1 };
const presentColors = ["#e63946", "#2a9d8f", "#3a86ff", "#ffbe0b", "#9b5de5", "#ffffff"];

function setUpWinter() {
  if (!snowOn) return;
  // Snowflakes live in a big box round the camera. When one falls out of the box, it comes back in at the top.
  for (let n = 0; n < snowAmount; n++) {
    snowflakes.push({ x: Math.random() * 50, y: Math.random() * 30, z: Math.random() * 50, speed: 1.5 + Math.random() * 1.5, wiggle: Math.random() * 6 });
  }
  // Two reindeer in some of the parks, and two in the park where you start.
  const parks = cells.flat().filter((c) => c.park);
  for (const park of parks) {
    const start = park === cells[startCell][startCell];
    if (!start && Math.random() < 0.5) continue;
    const spots = start ? [[9.8, -3], [9.6, 5.5]] : [[-6, -1], [5, -2.5]];
    spots.forEach(([dx, dz], n) => parkDeer.push({ x: park.x + dx, z: park.z + dz, turn: Math.random() * 6, nibble: Math.random() * 6,
      redNose: start && n === 0 })); // the red-nosed reindeer waits in the park where you start
  }
  sleigh.middleX = player.x;
  sleigh.middleZ = player.z;
}

// ----- Santa's sleigh -----
// It flies round and round a spot that slowly follows you, so it never gets too far away.
function updateWinter(seconds) {
  if (!snowOn) return;
  const radius = 38;
  sleigh.middleX += (player.x - sleigh.middleX) * Math.min(1, 0.15 * seconds);
  sleigh.middleZ += (player.z - sleigh.middleZ) * Math.min(1, 0.15 * seconds);
  sleigh.angle += sleighSpeed / radius * seconds;
  const oldX = sleigh.x, oldZ = sleigh.z;
  sleigh.x = sleigh.middleX + Math.cos(sleigh.angle) * radius;
  sleigh.z = sleigh.middleZ + Math.sin(sleigh.angle) * radius;
  const wantY = player.y > skyHeight - 5 ? skyHeight + 28 : 42; // higher up when you're in the sky cities
  sleigh.y += (wantY + Math.sin(sleigh.angle * 3) * 3 - sleigh.y) * Math.min(1, seconds);
  sleigh.facing = Math.atan2(sleigh.x - oldX, sleigh.z - oldZ);
  sleigh.sayTime -= seconds;
  // Every now and then, Santa drops a present near you.
  sleigh.dropClock -= seconds;
  if (sleigh.dropClock <= 0) {
    sleigh.dropClock = presentEvery;
    dropPresent();
  }
  updatePresents(seconds);
  for (const deer of parkDeer) deer.nibble += seconds;
}

function dropPresent() {
  if (presents.length >= 6) presents.shift(); // not too many lying around
  const angle = Math.random() * Math.PI * 2, away = 3 + Math.random() * 5;
  const x = keepBetween(player.x + Math.cos(angle) * away, 2, citySize - 2);
  const z = keepBetween(player.z + Math.sin(angle) * away, 2, citySize - 2);
  const floor = floorUnder(x, z, player.y); // the ground, or a sky city
  presents.push({ x, z, y: floor + 25, floor, landed: false, age: 0, color: pickWith(Math.random, presentColors), ribbon: pickWith(Math.random, ["#ffd23f", "#ffffff", "#e63946"]) });
  sleigh.sayTime = 2.5;
  beep([1319, 1319, 1319, 1319, 1319, 1319, 1319, 1568, 1047, 1175, 1319], 0.09); // jingle!
}

function updatePresents(seconds) {
  for (let n = presents.length - 1; n >= 0; n--) {
    const gift = presents[n];
    gift.age += seconds;
    if (!gift.landed) { // floating down on a little parachute
      gift.y -= 5 * seconds;
      if (gift.y <= gift.floor) { gift.y = gift.floor; gift.landed = true; }
    }
    if (gift.age > 60) { presents.splice(n, 1); continue; } // nobody took it
    const reach = myCar ? 2.6 : 1.5;
    if (Math.hypot(gift.x - player.x, gift.z - player.z) < reach && Math.abs(player.y - 0.7 - gift.y) < 2) {
      presents.splice(n, 1);
      earn(presentCoins, gift.x, gift.y + 1, gift.z); // and double in the sky!
      note("🎁 A present from Santa! Coins inside!");
      beep([784, 988, 1175, 1568], 0.08);
    }
  }
}

// ----- Drawing -----
function drawWinter(eye, time, inside) {
  if (!snowOn) return;
  if (!inside) drawSnow(eye, time);
  for (const deer of parkDeer) {
    if (Math.hypot(deer.x - eye[0], deer.z - eye[2]) > detailDistance) continue;
    save3D();
    move3D(deer.x, 0, deer.z);
    turnY(deer.turn);
    drawReindeer(0, deer.nibble, false, deer.redNose);
    restore3D();
  }
  for (const gift of presents) drawPresent(gift, time);
  if (Math.hypot(sleigh.x - eye[0], sleigh.z - eye[2]) < viewDistance) drawSleigh(time);
}

function drawSnow(eye, time) {
  for (const flake of snowflakes) {
    // Each flake falls, and its spot in the box wraps round so there is always snow round the camera.
    const fall = time * flake.speed;
    const x = eye[0] - 25 + ((flake.x - eye[0]) % 50 + 50) % 50 + Math.sin(time + flake.wiggle) * 0.3;
    const z = eye[2] - 25 + ((flake.z - eye[2]) % 50 + 50) % 50;
    const y = eye[1] - 12 + ((flake.y - fall - eye[1]) % 30 + 30) % 30;
    shape3D("box", x, y, z, 0.09, 0.09, 0.09, "#ffffff", 1);
  }
}

// A reindeer. Like the cars, +z is the front. run is how fast its legs gallop (0 = standing still).
function drawReindeer(run, time, harness, redNose) {
  const brown = "#8b5a2b", gallop = Math.sin(time * 12) * 0.6 * run;
  const nibble = run ? 0 : Math.max(0, Math.sin(time * 0.8)) * 0.7; // standing reindeer put their heads down to nibble
  shape3D("ball", 0, 1.3, 0, 0.32, 0.34, 0.8, brown);                    // body
  shape3D("ball", 0, 1.16, 0.1, 0.26, 0.22, 0.55, "#c49a6c");               // lighter tummy
  shape3D("ball", 0, 1.42, -0.78, 0.11, 0.11, 0.09, "#ffffff");           // fluffy white tail
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {        // four legs
    save3D();
    move3D(sx * 0.2, 1.05, sz * 0.55);
    turnX(gallop * sx * sz);
    shape3D("box", 0, -0.48, 0, 0.12, 0.95, 0.12, brown);
    shape3D("box", 0, -0.97, 0, 0.14, 0.08, 0.16, "#3b2412");             // hoof
    restore3D();
  }
  save3D(); // neck and head, which bob down to nibble
  move3D(0, 1.5, 0.7);
  turnX(nibble);
  shape3D("box", 0, 0.25, 0.12, 0.3, 0.6, 0.3, brown);                   // neck
  shape3D("ball", 0, 0.6, 0.35, 0.2, 0.19, 0.3, brown);                  // head
  if (redNose) { // a shiny red nose that glows, to light the way in the snow
    const shine = 0.7 + Math.sin(time * 5) * 0.3;
    shape3D("ball", 0, 0.54, 0.66, 0.11, 0.1, 0.09, "#ff2020", shine);
    shape3D("ball", 0, 0.54, 0.66, 0.2, 0.2, 0.2, "#ff4040", 1, 0.25 * shine);
  } else shape3D("ball", 0, 0.54, 0.64, 0.09, 0.08, 0.07, "#2a1a0e");            // nose
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.12, 0.68, 0.5, 0.035, 0.035, 0.02, "#111111"); // eyes
    shape3D("ball", side * 0.2, 0.76, 0.25, 0.04, 0.1, 0.025, brown);      // ears
    // Antlers: a tall branch with two little branches.
    shape3D("box", side * 0.14, 1.05, 0.3, 0.06, 0.5, 0.06, "#e0c9a6");
    shape3D("box", side * 0.26, 1.3, 0.3, 0.3, 0.05, 0.05, "#e0c9a6");
    shape3D("box", side * 0.2, 1.15, 0.42, 0.05, 0.05, 0.25, "#e0c9a6");
  }
  restore3D();
  if (harness) { // a red harness with a golden bell
    shape3D("box", 0, 1.4, 0.55, 0.68, 0.12, 0.12, "#c1121f");
    shape3D("ball", 0, 1.25, 0.65, 0.08, 0.08, 0.08, "#ffd23f", 0.8);
  }
}

// Santa's sleigh, pulled by six reindeer.
function drawSleigh(time) {
  save3D();
  move3D(sleigh.x, sleigh.y, sleigh.z);
  turnY(sleigh.facing);
  drawSleighModel(time, true, true);
  restore3D();
  // Sparkly magic dust behind the sleigh.
  if (Math.random() < 0.5) {
    addParticle({ x: sleigh.x - Math.sin(sleigh.facing) * 2, y: sleigh.y + 0.5, z: sleigh.z - Math.cos(sleigh.facing) * 2, vx: wobble(0.5), vy: -1, vz: wobble(0.5),
      size: 0.15, color: pickWith(Math.random, ["#ffd23f", "#ffffff", "#b9f2ff"]), glow: 1, alpha: 1, life: 1.2 });
  }
}

// A sleigh with its reindeer, pointing along +z. santa: draw Santa in it. galloping: are the reindeer running?
// The red-nosed reindeer goes in front to light the way.
function drawSleighModel(time, santa, galloping) {
  // The sleigh: red with gold trim, curly at the front, on golden runners.
  shape3D("box", 0, 0.9, 0, 1.8, 0.9, 2.8, "#c1121f");
  shape3D("box", 0, 1.45, -1.1, 1.8, 0.6, 0.6, "#c1121f");                 // tall back
  shape3D("ball", 0, 1.1, 1.45, 0.9, 0.45, 0.35, "#c1121f");                 // curly front
  shape3D("box", 0, 1.36, 0, 1.85, 0.08, 2.85, "#ffd23f", 0.6);            // gold trim
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.75, 0.15, 0.2, 0.12, 0.1, 3.4, "#ffd23f", 0.6); // runners
    shape3D("ball", side * 0.75, 0.35, 1.9, 0.07, 0.22, 0.15, "#ffd23f", 0.6);
    for (const z of [-0.8, 0.8]) shape3D("box", side * 0.75, 0.35, z, 0.08, 0.4, 0.08, "#ffd23f", 0.6);
  }
  shape3D("ball", 0, 1.75, -0.6, 0.65, 0.6, 0.55, "#8b5e3c");                // the sack of presents
  shape3D("box", 0.3, 2.35, -0.6, 0.4, 0.35, 0.4, "#3a86ff");               // presents poking out
  shape3D("box", -0.3, 2.3, -0.5, 0.35, 0.3, 0.35, "#2a9d8f");
  if (santa) drawSanta(time);
  drawTeam(time, galloping);
}

// Santa, sitting in front of the sack, with a white beard and a pointy hat.
function drawSanta(time) {
  drawPerson(santaLook, { x: 0, feet: 0.2, floor: 0.2, z: 0.35, turn: 0, walk: 0, run: 0, onGround: true, time, blinkOffset: 1, closeUp: true });
  const s = santaLook.size;
  shape3D("ball", 0, 1.9 * s + 0.2, 0.35 + 0.14 * s, 0.15 * s, 0.16 * s, 0.09 * s, "#ffffff");   // beard
  shape3D("box", 0, 1.5 * s + 0.2, 0.35, 0.5 * s, 0.08 * s, 0.32 * s, "#222222");               // belt
  shape3D("cone", 0, 2.25 * s + 0.2, 0.35, 0.28 * s, 0.4 * s, 0.28 * s, "#d62828");             // hat
  shape3D("ball", 0, 2.46 * s + 0.2, 0.35, 0.06, 0.06, 0.06, "#ffffff");                            // pompom
  shape3D("box", 0, 2.1 * s + 0.2, 0.35, 0.3 * s, 0.06 * s, 0.3 * s, "#ffffff");                // white hat edge
}

// The reindeer, two by two, with the red-nosed reindeer in front, and reins back to the sleigh.
function drawTeam(time, galloping) {
  const run = galloping ? 1 : 0;
  for (let row = 0; row < 3; row++) {
    for (const side of [-1, 1]) {
      save3D();
      move3D(side * 0.75, run * (0.3 + Math.sin(time * 6 + row) * 0.15), 3.6 + row * 2.3);
      drawReindeer(run, time + row * 0.3 + side, true);
      restore3D();
    }
  }
  save3D();
  move3D(0, run * (0.3 + Math.sin(time * 6 + 3) * 0.15), 3.6 + 3 * 2.3);
  drawReindeer(run, time + 1, true, true);
  restore3D();
  for (const side of [-1, 1]) shape3D("box", side * 0.75, 1.5, 5.3, 0.04, 0.04, 9.4, "#ffd23f", 0.6);
}

// A wrapped present with a ribbon and a bow, on a parachute while it falls.
function drawPresent(gift, time) {
  const bob = gift.landed ? 0 : Math.sin(time * 3) * 0.1;
  save3D();
  move3D(gift.x, gift.y + bob, gift.z);
  turnY(gift.landed ? 0.3 : time);
  shape3D("box", 0, 0.3, 0, 0.6, 0.6, 0.6, gift.color, 0.3);
  shape3D("box", 0, 0.3, 0, 0.62, 0.62, 0.14, gift.ribbon, 0.4);
  shape3D("box", 0, 0.3, 0, 0.14, 0.62, 0.62, gift.ribbon, 0.4);
  for (const side of [-1, 1]) shape3D("ball", side * 0.1, 0.66, 0, 0.1, 0.07, 0.05, gift.ribbon, 0.4); // the bow
  if (!gift.landed) { // the parachute
    shape3D("ball", 0, 2.4, 0, 1, 0.45, 1, "#ffffff", 0.3, 0.9);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shape3D("box", sx * 0.45, 1.5, sz * 0.45, 0.02, 1.7, 0.02, "#dddddd");
  }
  if (gift.landed) shape3D("ball", 0, 1.2 + Math.sin(time * 4) * 0.15, 0, 0.12, 0.12, 0.12, "#fff6c2", 1); // a sparkle so you can spot it
  restore3D();
}

// "Ho ho ho!" over the sleigh when Santa drops a present.
function drawWinterLabels() {
  if (!snowOn) return;
  // The red-nosed reindeer's name, when you're close.
  const red = parkDeer.find((d) => d.redNose);
  if (red && Math.hypot(red.x - player.x, red.z - player.z) < 14) {
    const tag = toScreen(red.x, 3.4, red.z);
    if (tag) {
      pen.textAlign = "center";
      pen.font = "bold 15px system-ui";
      pen.strokeStyle = "rgba(0,0,0,0.6)";
      pen.lineWidth = 4;
      pen.strokeText("🔴 " + redNoseName, tag.x, tag.y);
      pen.fillStyle = "#ffd6d6";
      pen.fillText("🔴 " + redNoseName, tag.x, tag.y);
      pen.textAlign = "left";
    }
  }
  if (sleigh.sayTime <= 0) return;
  const spot = toScreen(sleigh.x, sleigh.y + 4, sleigh.z);
  if (!spot) return;
  pen.textAlign = "center";
  pen.font = "bold 18px system-ui";
  pen.strokeStyle = "rgba(0,0,0,0.6)";
  pen.lineWidth = 4;
  pen.strokeText("🎅 Ho ho ho!", spot.x, spot.y);
  pen.fillStyle = "white";
  pen.fillText("🎅 Ho ho ho!", spot.x, spot.y);
  pen.textAlign = "left";
}

// ----- Reindeer you can ride -----
// Riding a reindeer works just like driving a car (see driving.js). This draws it, with a saddle.
function drawRideDeer(car) {
  const time = performance.now() / 1000;
  const run = keepBetween(Math.abs(car.speed || 0) / 10, 0, 1);
  const bounce = run * Math.abs(Math.sin(time * 6)) * 0.15;
  save3D();
  move3D(0, bounce, 0);
  drawReindeer(run, run ? time * (0.6 + run * 0.6) : time, false, car.model === "rednose");
  shape3D("box", 0, 1.63, 0.05, 0.7, 0.08, 0.7, "#c1121f");          // a red saddle blanket
  shape3D("box", 0, 1.645, 0.05, 0.72, 0.06, 0.1, "#ffd23f", 0.6);  // with a gold stripe
  if (car === myCar) { // your legs, one on each side
    for (const side of [-1, 1]) {
      shape3D("box", side * 0.36, 1.35, 0.15, 0.16, 0.6, 0.16, playerLook.pants);
      shape3D("box", side * 0.36, 1.03, 0.22, 0.17, 0.12, 0.26, playerLook.shoes);
    }
  }
  restore3D();
}

// A flying sleigh you bought. The reindeer only gallop while you fly.
function drawFlyingSleigh(car) {
  drawSleighModel(performance.now() / 1000, false, car.flying);
  if (car === myCar && car.flying && Math.abs(car.speed) > 3 && Math.random() < 0.6) { // magic sparkles behind you
    addParticle({ x: car.x - Math.sin(car.facing) * 2, y: (car.y || 0) + 0.5, z: car.z - Math.cos(car.facing) * 2, vx: wobble(0.5), vy: -1, vz: wobble(0.5),
      size: 0.15, color: pickWith(Math.random, ["#ffd23f", "#ffffff", "#b9f2ff"]), glow: 1, alpha: 1, life: 1.2 });
  }
}

function isReindeer(car) { return car.model === "reindeer" || car.model === "rednose"; }
