// ===== POLICE: steal a car or blow things up, and the police come after you! =====
// Wanted stars go up when you cause trouble. More stars = more police cars, and faster ones.
// Get far away (or hide in a shop) and the stars go down one at a time.
// The settings (policeOn, policeSpeed, maxPolice, escapeTime, bustFine) are at the top of game.js.

let stars = 0;          // how wanted you are, from 0 to 5
let hiddenTime = 0;     // how long the police haven't been able to see you
let bustTime = 0;       // how long a police car has been right next to you while you're slow
let starFlash = 0;      // the stars flash when you get a new one
const police = [];      // the police cars chasing you
let siren = null;       // the siren sound, while police are near

// Trouble! x and z are where it happened. Police only notice trouble near you.
function addWanted(amount, why, x = player.x, z = player.z) {
  if (!policeOn || faintTime > 0) return;
  if (inSky()) return; // the police can't reach Sky City!
  if (Math.hypot(x - player.x, z - player.z) > 60) return;
  const before = stars;
  stars = Math.min(5, stars + amount);
  hiddenTime = 0;
  if (stars > before) {
    starFlash = 1.5;
    note("🚨 " + why + " The police are after you!");
  }
}

function clearWanted() {
  stars = 0;
  hiddenTime = 0;
  bustTime = 0;
  police.length = 0;
}

// ----- Police cars -----
// A new police car starts at a road crossing, a fair way from you.
function addPoliceCar() {
  for (let tries = 0; tries < 20; tries++) {
    const i = 1 + Math.floor(Math.random() * (cityBlocks - 1)), j = 1 + Math.floor(Math.random() * (cityBlocks - 1));
    const x = i * blockSize, z = j * blockSize;
    const distance = Math.hypot(x - player.x, z - player.z);
    if (distance < 45 || distance > 100) continue;
    police.push({ x, z, facing: Math.atan2(player.x - x, player.z - z), speed: 0, vx: 0, vz: 0,
      waypoint: { x, z }, dizzy: 0, model: "police", braking: false });
    return;
  }
}

// Which crossing next? The one next to this crossing that is closest to you.
function nextCrossing(cop) {
  const i = Math.round(cop.waypoint.x / blockSize), j = Math.round(cop.waypoint.z / blockSize);
  let best = null, bestDistance = Infinity;
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const ni = i + di, nj = j + dj;
    if (ni < 1 || nj < 1 || ni > cityBlocks - 1 || nj > cityBlocks - 1) continue;
    const spot = { x: ni * blockSize, z: nj * blockSize };
    const distance = Math.hypot(spot.x - player.x, spot.z - player.z);
    if (distance < bestDistance) { best = spot; bestDistance = distance; }
  }
  return best;
}

function insideSomewhere() {
  return !myCar && player.y < roomHeight && roomAround(player.x, player.z) !== null;
}

function updateCop(cop, seconds) {
  if (cop.dizzy > 0) { // knocked around by an explosion: spin, then carry on
    cop.dizzy -= seconds;
    cop.facing += 6 * seconds;
    cop.speed *= Math.max(0, 1 - 3 * seconds);
  } else {
    // Close by (and not hiding)? Drive straight at you. Otherwise follow the roads.
    const distance = Math.hypot(player.x - cop.x, player.z - cop.z);
    const chaseYou = distance < 20 && !insideSomewhere();
    if (!chaseYou && Math.hypot(cop.waypoint.x - cop.x, cop.waypoint.z - cop.z) < 4) cop.waypoint = nextCrossing(cop);
    const target = chaseYou ? player : cop.waypoint;
    let turn = Math.atan2(target.x - cop.x, target.z - cop.z) - cop.facing;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    cop.facing += keepBetween(turn, -2.8 * seconds, 2.8 * seconds);
    // Faster with more stars. Slow down to turn, and to stop right next to you.
    let want = policeSpeed * (0.8 + stars * 0.1);
    if (Math.abs(turn) > 0.5) want *= 0.4;
    if (chaseYou && distance < 6) want = Math.min(want, distance * 1.5);
    cop.braking = cop.speed > want + 1;
    cop.speed += keepBetween(want - cop.speed, -20 * seconds, 10 * seconds);
  }
  cop.vx = Math.sin(cop.facing) * cop.speed;
  cop.vz = Math.cos(cop.facing) * cop.speed;
  cop.x += cop.vx * seconds;
  cop.z += cop.vz * seconds;
}

function updatePolice(seconds) {
  starFlash -= seconds;
  if (stars > 0 && inSky()) { clearWanted(); note("☁️ The police can't reach Sky City! You got away!"); }
  if (stars === 0) { police.length = 0; updateSiren(); return; }
  // More stars, more police.
  const wanted = Math.min(stars, maxPolice);
  if (police.length < wanted && Math.random() < seconds) addPoliceCar();
  for (const cop of police) updateCop(cop, seconds);

  // Can they see you? If you're far away or hiding, the stars slowly go away.
  const nearest = Math.min(...police.map((cop) => Math.hypot(cop.x - player.x, cop.z - player.z)), Infinity);
  if (nearest > 45 || insideSomewhere()) hiddenTime += seconds;
  else hiddenTime = Math.max(0, hiddenTime - seconds);
  if (hiddenTime > escapeTime) {
    stars--;
    hiddenTime = 0;
    note(stars > 0 ? "You're getting away! " + stars + " stars left." : "You got away! The police gave up.");
    if (stars === 0) clearWanted();
  }

  // Caught! A police car right next to you while you're going slow.
  const yourSpeed = myCar ? Math.abs(myCar.speed) : Math.hypot(player.vx, player.vz);
  if (nearest < 4 && yourSpeed < 4 && player.y < 5 && !insideSomewhere()) bustTime += seconds;
  else bustTime = Math.max(0, bustTime - seconds);
  if (bustTime > 1.5) busted();
  updateSiren(nearest);
}

function busted() {
  const fine = Math.min(coins, bustFine * stars);
  coins -= fine;
  if (myCar) getOutOfCar();
  clearWanted();
  beep([392, 330, 262], 0.25, "square");
  note("🚓 BUSTED! You paid a " + fine + " coin fine. Be good now!");
}

// Explosions make police cars spin round, dizzy (they don't blow up).
function blastPolice(x, z, reach) {
  for (const cop of police) {
    if (Math.hypot(cop.x - x, cop.z - z) < reach) { cop.dizzy = 2.5; cop.speed = 0; }
  }
}

// Bumping into police cars, on foot or in a car.
function hitPolice(body, bounce) {
  for (const cop of police) hitCar(body, cop, bounce);
}

// ----- The siren: two notes going up and down, louder when the police are close -----
function updateSiren(nearest = Infinity) {
  const loud = police.length > 0 ? Math.max(0, 1 - nearest / 70) * 0.06 : 0;
  try {
    if (loud > 0 && !siren && sound) {
      const tone = sound.createOscillator();
      const volume = sound.createGain();
      tone.type = "triangle";
      tone.connect(volume);
      volume.connect(sound.destination);
      tone.start();
      siren = { tone, volume };
    }
    if (!siren) return;
    siren.volume.gain.value = loud;
    siren.tone.frequency.value = Math.sin(performance.now() / 1000 * 5) > 0 ? 880 : 660; // wee-woo!
  } catch (error) { /* no sound on this computer: that's ok */ }
}

// ----- Drawing -----
function drawPolice(eye, time) {
  for (const cop of police) {
    if (Math.hypot(cop.x - eye[0], cop.z - eye[2]) > viewDistance) continue;
    save3D();
    move3D(cop.x, 0, cop.z);
    turnY(cop.facing);
    drawPoliceCar(cop, time);
    restore3D();
  }
}

// A black and white police car with flashing red and blue lights on the roof.
function drawPoliceCar(cop, time) {
  const flash = Math.sin(time * 14) > 0;
  shape3D("box", 0, 0.65, 0, 1.9, 0.7, 4, "#f5f5f5");                 // white body
  shape3D("box", 0, 0.5, 0, 1.92, 0.4, 2.2, "#111111");               // black doors
  shape3D("box", 0, 1.35, -0.2, 1.7, 0.7, 2.2, "#f5f5f5");            // cabin
  shape3D("box", 0, 1.33, -0.2, 1.72, 0.45, 1.8, "#2a3644");          // windows
  shape3D("box", 0, 1.33, -0.2, 1.45, 0.45, 2.22, "#2a3644");
  shape3D("box", 0, 1.75, -0.2, 1.2, 0.12, 0.4, "#333333");           // light bar
  shape3D("box", 0.35, 1.86, -0.2, 0.5, 0.16, 0.35, flash ? "#ff2020" : "#661010", flash ? 1 : 0.2);
  shape3D("box", -0.35, 1.86, -0.2, 0.5, 0.16, 0.35, flash ? "#10106a" : "#2050ff", flash ? 0.2 : 1);
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.97, 0.55, 0, 0.02, 0.16, 0.16, "#ffd23f", 0.6);  // a gold star badge on each door
    shape3D("box", side * 0.6, 0.75, 2.01, 0.4, 0.18, 0.04, "#fff6c0", 0.9);  // headlights
    shape3D("box", side * 0.65, 0.75, -2.01, 0.35, 0.18, 0.04, cop.braking ? "#ff3030" : "#a01010", cop.braking ? 1 : 0.4);
  }
  for (const end of [-1, 1]) shape3D("box", 0, 0.4, end * 2.04, 1.95, 0.2, 0.1, "#333333"); // bumpers
  drawWheels(0.87, 1.3, 0.7, "#c0c0c0");
  if (cop.dizzy > 0) { // little stars spinning over a dizzy police car
    for (let n = 0; n < 3; n++) {
      const a = time * 5 + n * 2.1;
      shape3D("ball", Math.cos(a) * 0.8, 2.3, Math.sin(a) * 0.8 - 0.2, 0.1, 0.1, 0.1, "#ffd23f", 1);
    }
  }
}

// Wanted stars in the top right corner.
function drawWantedHud() {
  if (stars === 0) return;
  const flashing = starFlash > 0 && Math.sin(performance.now() / 80) > 0;
  pen.textAlign = "right";
  pen.font = "28px system-ui";
  let words = "";
  for (let n = 0; n < 5; n++) words += n < stars ? "★" : "☆";
  pen.strokeStyle = "rgba(0,0,0,0.7)";
  pen.lineWidth = 4;
  pen.strokeText(words, canvas.width - 16, 40);
  pen.fillStyle = flashing ? "#ffffff" : "#ffd23f";
  pen.fillText(words, canvas.width - 16, 40);
  if (bustTime > 0.2) {
    pen.font = "bold 18px system-ui";
    pen.fillStyle = "#ff8a8a";
    pen.strokeText("Get away, quick!", canvas.width - 16, 66);
    pen.fillText("Get away, quick!", canvas.width - 16, 66);
  }
  pen.textAlign = "left";
}
