// ===== YOUR BUTTONS =====
// Arrow keys or the joystick steer. A runs. Hold S to shoot. D passes or steals.
const screen2D = document.getElementById("game");
const joystickHome = { x: 130, y: 465 };
const joystick = { ...joystickHome, size: 75, finger: null, moveX: 0, moveY: 0 };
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
  if (mode === "join") { if (key === "Backspace") event.preventDefault(); typeCode(key); return; }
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
  shootButton.finger = passButton.finger = null;
  letGoJoystick();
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
  if (!isPlaying()) {
    // On the first screens you have to tap a button. On the others you can tap anywhere.
    if (!tapMenu(spot) && mode !== "title" && mode !== "join") pressStart();
    return;
  }
  if (isOn(shootButton, spot)) { shootButton.finger = event.pointerId; holdShot(); }
  else if (isOn(passButton, spot)) { passButton.finger = event.pointerId; if (mode === "play") myInput.passes++; }
  else if (spot.x < 480 && spot.y > 130 && joystick.finger === null) {
    // The joystick jumps to your thumb, so you can start anywhere on the left side.
    joystick.finger = event.pointerId;
    joystick.x = keepBetween(spot.x, 90, 400);
    joystick.y = keepBetween(spot.y, 200, 490);
    steer(spot);
  }
});
window.addEventListener("pointermove", (event) => {
  if (event.pointerId === joystick.finger) steer(findSpot(event));
});
function letGoJoystick() {
  Object.assign(joystick, joystickHome, { finger: null, moveX: 0, moveY: 0 });
}
function liftFinger(event) {
  if (event.pointerId === joystick.finger) letGoJoystick();
  if (event.pointerId === passButton.finger) passButton.finger = null;
  if (event.pointerId === shootButton.finger) { shootButton.finger = null; letGoShot(); }
}
window.addEventListener("pointerup", liftFinger);
window.addEventListener("pointercancel", liftFinger);
screen2D.addEventListener("contextmenu", (event) => event.preventDefault());

// ----- Turn the buttons into moves -----
function updateControls(seconds) {
  if (meterResult && (meterResult.time -= seconds) <= 0) meterResult = null;
  if (!isPlaying() || !players[myPlayer]) { meter = null; return; }

  let x = (keysDown.ArrowRight ? 1 : 0) - (keysDown.ArrowLeft ? 1 : 0) + joystick.moveX;
  let z = (keysDown.ArrowDown ? 1 : 0) - (keysDown.ArrowUp ? 1 : 0) + joystick.moveY;
  if (keysDown.a && Math.hypot(x, z) < 0.1) {
    // Only A: keep running the way you are facing. You are always the one steering.
    x = Math.sin(players[myPlayer].face);
    z = Math.cos(players[myPlayer].face);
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
