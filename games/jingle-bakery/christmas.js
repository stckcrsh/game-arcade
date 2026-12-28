// ===== CHRISTMAS: snow, decorations and jingly sounds =====
// The on/off switch is christmas, at the top of game.js. The sounds at the bottom play all year.

// Put the Christmas words and colors on the page.
if (christmas) {
  document.documentElement.className = "christmas";
  document.getElementById("titleEmoji").textContent = "🎄";
  document.getElementById("elvesButton").textContent = "🧝 Elves";
  document.getElementById("elvesTitle").textContent = "🧝 Your helper elves";
}

const snowflakeCount = 150; // try 500 for a blizzard!
const snowFallSpeed = 1.5;

// ----- Falling snow outside the front door -----
// Each flake has a spot near the camera. When it lands, it goes back up to the top.
const snowflakes = [];
for (let i = 0; i < snowflakeCount; i++) {
  snowflakes.push({ x: (Math.random() - 0.5) * 40, y: Math.random() * 10, z: roomDepth + 0.5 + Math.random() * 12, drift: Math.random() * 6 });
}

function updateSnow(seconds) {
  for (const flake of snowflakes) {
    flake.y -= snowFallSpeed * seconds;
    if (flake.y < 0) flake.y += 10;
  }
}

function drawSnow() {
  for (const flake of snowflakes) {
    // Flakes sway side to side as they fall, and stay around the camera.
    const x = cameraX + flake.x + Math.sin(clock + flake.drift) * 0.4;
    shape3D("ball", x, flake.y, flake.z, 0.08, 0.08, 0.08, "#ffffff", 1);
  }
}

// ----- Decorations -----
function drawWreath(x, y, z) {
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * Math.PI * 2;
    shape3D("ball", x + Math.cos(angle) * 0.6, y + Math.sin(angle) * 0.6, z, 0.22, 0.22, 0.15, i % 2 ? "#1e7a34" : "#2aa847");
  }
  shape3D("ball", x - 0.2, y - 0.6, z + 0.1, 0.18, 0.12, 0.08, "#e01b24"); // red bow
  shape3D("ball", x + 0.2, y - 0.6, z + 0.1, 0.18, 0.12, 0.08, "#e01b24");
  shape3D("ball", x, y - 0.6, z + 0.15, 0.08, 0.08, 0.08, "#b0141c");
}

// Snowy pine trees out in the snow, between the lines of customers.
function drawSnowyPine(x, z) {
  shape3D("box", x, 0.4, z, 0.4, 0.8, 0.4, "#6b3e1f");
  shape3D("cone", x, 0.6, z, 1.4, 1.8, 1.4, "#1b5e20");
  shape3D("cone", x, 1.5, z, 1.1, 1.5, 1.1, "#1e7a34");
  shape3D("cone", x, 2.4, z, 0.8, 1.3, 0.8, "#ffffff"); // snow on top
}

function drawChristmas() {
  const left = roomLeft(), right = roomRight();
  // A green garland along the top of the back wall, under the lights.
  for (let x = left + 0.3; x < right; x += 0.7) {
    shape3D("ball", x, 6.2, -roomDepth + 0.05, 0.4, 0.28, 0.2, "#1e7a34");
  }
  for (const counter of sectionsOn(player.floor)) {
    // Two wreaths in every section, one on each side of the cookie sign.
    drawWreath(counter.x - 3.2, 5.2, -roomDepth + 0.05);
    drawWreath(counter.x + 3.2, 5.2, -roomDepth + 0.05);
    // Pine trees in the snow on each side of the line.
    if (floors[player.floor].ground) {
      drawSnowyPine(counter.x - 5.5, roomDepth + 4);
      drawSnowyPine(counter.x + 6.5, roomDepth + 3);
    }
  }
  drawSnow();
}

// A Santa hat for an oven to wear.
function drawOvenHat() {
  save3D();
  move3D(-0.6, 2.8, 0.2);
  turnZ(0.35); // a little floppy tilt
  shape3D("box", 0, 0.05, 0, 0.9, 0.18, 0.9, "#ffffff"); // white fluffy brim
  shape3D("cone", 0, 0.1, 0, 0.42, 0.8, 0.42, "#e01b24");
  shape3D("ball", 0, 0.92, 0, 0.13, 0.13, 0.13, "#ffffff"); // pom-pom
  restore3D();
}

// Green garland with red berries along the front of a counter.
function drawCounterGarland(counter) {
  for (let i = 0; i < 9; i++) {
    const x = counter.x - 1.4 + i * 0.35;
    const droop = Math.sin(i / 8 * Math.PI) * 0.25; // hangs down in the middle
    shape3D("ball", x, 1.85 - droop, counter.z + 1.25, 0.2, 0.16, 0.12, "#1e7a34");
    if (i % 2 === 0) shape3D("ball", x, 1.75 - droop, counter.z + 1.35, 0.07, 0.07, 0.07, "#e01b24", 0.3);
  }
}

// ----- Sounds: made by the computer, so no sound files are needed -----
let sound = null; // the browser's sound maker; it can only start after you press something
let soundOn = localStorage.getItem("jingle-bakery-sound") !== "off";

function wakeUpSound() {
  if (!sound) sound = new AudioContext();
  if (sound.state === "suspended") sound.resume();
}
window.addEventListener("keydown", wakeUpSound);
window.addEventListener("pointerdown", wakeUpSound);

// Play one bell note. pitch is how high it is (bigger = higher), wait is seconds from now.
function bell(pitch, wait, loud = 0.15) {
  if (!soundOn || !sound) return;
  const start = sound.currentTime + wait;
  const tone = sound.createOscillator();
  const volume = sound.createGain();
  tone.type = "sine";
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(loud, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + 0.6); // bells fade out
  tone.connect(volume).connect(sound.destination);
  tone.start(start);
  tone.stop(start + 0.6);
}

function playSaleSound() {
  bell(1568, 0, 0.08);
  bell(2093, 0.06, 0.06);
}

function playBuySound() {
  [1047, 1319, 1568, 2093].forEach((pitch, i) => bell(pitch, i * 0.09));
}

function refreshSoundButton() {
  document.getElementById("soundButton").textContent = soundOn ? "🔊" : "🔇";
}
document.getElementById("soundButton").addEventListener("click", (event) => {
  soundOn = !soundOn;
  localStorage.setItem("jingle-bakery-sound", soundOn ? "on" : "off");
  refreshSoundButton();
  event.target.blur();
});
refreshSoundButton();
