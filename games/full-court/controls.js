// ===== YOUR BUTTONS =====
// Arrow keys or the joystick steer. A runs. Hold S to shoot. D passes or steals.
const screen2D = document.getElementById("game");
const joystick = { x: 130, y: 465, size: 75, finger: null, moveX: 0, moveY: 0 };
const shootButton = { x: 850, y: 440, size: 64, finger: null };
const passButton = { x: 728, y: 520, size: 48, finger: null };

const keysDown = {};
let myInput = newInput();
let meter = null;      // the shot meter while you hold S: { power, start, end }
let meterResult = null; // shows how your shot went for a moment

function resetMyInput() {
  myInput = newInput();
  meter = null;
  meterResult = null;
}

// Space or a tap on the title, lobby and game over screens.
let modeAge = 0; // stops you from skipping the last screen by accident
function pressStart() {
  if (online.room) { if (mode === "lobby" || modeAge > 1.5) online.press(); return; }
  if (mode === "title" || (mode === "over" && modeAge > 1.5)) startSolo();
}
function startSolo() {
  startGame();
  myPlayer = 0;
  addHuman(0);
  resetMyInput();
}
function isPlaying() { return mode === "play" || mode === "basket"; }

// ----- Shooting -----
function holdShot() {
  if (mode !== "play" || meter || ball.holder !== myPlayer) return;
  meter = { power: 0, ...greenZone(players[myPlayer]) };
  meterResult = null;
}
function letGoShot() {
  if (!meter) return;
  myInput.good = meter.power >= meter.start && meter.power <= meter.end;
  myInput.shots++;
  let text = "GREEN!";
  if (!myInput.good) text = meter.power < meter.start ? "Too soon!" : "Too late!";
  meterResult = { ...meter, text, good: myInput.good, time: 1 };
  meter = null;
}

// ----- Keyboard -----
function isTyping(event) { return event.target.tagName === "INPUT" || event.target.tagName === "BUTTON"; }
function keyName(event) { return event.key.length === 1 ? event.key.toLowerCase() : event.key; }

window.addEventListener("keydown", (event) => {
  if (isTyping(event) || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = keyName(event);
  if (key.startsWith("Arrow") || key === " ") event.preventDefault(); // don't scroll the page
  if (event.repeat) return;
  keysDown[key] = true;
  if (key === " " && !isPlaying()) pressStart();
  if (key === "s") holdShot();
  if (key === "d" && mode === "play") myInput.passes++;
});
window.addEventListener("keyup", (event) => {
  const key = keyName(event);
  keysDown[key] = false;
  if (key === "s") letGoShot();
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  joystick.finger = shootButton.finger = passButton.finger = null;
  joystick.moveX = joystick.moveY = 0;
  meter = null;
});

// ----- Touch and mouse. Each finger has its own number, so you can steer and shoot together. -----
function findSpot(event) {
  const box = screen2D.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (screen2D.width / box.width),
    y: (event.clientY - box.top) * (screen2D.height / box.height),
  };
}
function isOn(button, spot) { return Math.hypot(spot.x - button.x, spot.y - button.y) < button.size + 14; }
function steer(spot) {
  const x = (spot.x - joystick.x) / joystick.size, y = (spot.y - joystick.y) / joystick.size;
  const length = Math.max(1, Math.hypot(x, y));
  joystick.moveX = x / length;
  joystick.moveY = y / length;
}
screen2D.addEventListener("pointerdown", (event) => {
  if (document.activeElement) document.activeElement.blur(); // stop typing in the code box
  const spot = findSpot(event);
  if (!isPlaying()) { pressStart(); return; }
  if (isOn(shootButton, spot)) { shootButton.finger = event.pointerId; holdShot(); }
  else if (isOn(passButton, spot)) { passButton.finger = event.pointerId; if (mode === "play") myInput.passes++; }
  else if (spot.x < 420 && joystick.finger === null) { joystick.finger = event.pointerId; steer(spot); }
});
window.addEventListener("pointermove", (event) => {
  if (event.pointerId === joystick.finger) steer(findSpot(event));
});
function liftFinger(event) {
  if (event.pointerId === joystick.finger) { joystick.finger = null; joystick.moveX = joystick.moveY = 0; }
  if (event.pointerId === passButton.finger) passButton.finger = null;
  if (event.pointerId === shootButton.finger) { shootButton.finger = null; letGoShot(); }
}
window.addEventListener("pointerup", liftFinger);
window.addEventListener("pointercancel", liftFinger);
screen2D.addEventListener("contextmenu", (event) => event.preventDefault());

// ----- Turn the buttons into moves -----
// Holding only A runs to the smart place: your hoop, or the ball.
function autoRunSpot() {
  const me = players[myPlayer];
  const teamHasBall = ball.state !== "loose" && offense === me.team;
  if (!teamHasBall && mode === "play") return ball;
  const hoop = hoopFor(offense === me.team ? me.team : 1 - me.team);
  return { x: hoop.x - Math.sign(hoop.x) * 1.5, z: 0 };
}

function updateControls(seconds) {
  if (meterResult && (meterResult.time -= seconds) <= 0) meterResult = null;
  if (!isPlaying() || !players[myPlayer]) { meter = null; return; }

  let x = (keysDown.ArrowRight ? 1 : 0) - (keysDown.ArrowLeft ? 1 : 0) + joystick.moveX;
  let z = (keysDown.ArrowDown ? 1 : 0) - (keysDown.ArrowUp ? 1 : 0) + joystick.moveY;
  if (keysDown.a && Math.hypot(x, z) < 0.1) {
    const me = players[myPlayer], spot = autoRunSpot();
    if (distance(me, spot) > 0.4) { x = spot.x - me.x; z = spot.z - me.z; }
  }
  const length = Math.max(1, Math.hypot(x, z));
  myInput.x = x / length;
  myInput.z = z / length;
  myInput.run = Boolean(keysDown.a) || Math.hypot(joystick.moveX, joystick.moveY) > 0.6;

  if (meter) {
    if (ball.holder !== myPlayer || mode !== "play") meter = null; // somebody stole it
    else {
      meter.power += seconds / meterSeconds;
      if (meter.power >= 1) { meter.power = 1; letGoShot(); }
    }
  }
  myInput.hold = Boolean(meter);
}
