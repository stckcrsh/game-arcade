// ===== CONTROLS: left thumb moves, right thumb does ACTION, DASH and POWER =====
// Every finger has its own number, so moving and hitting work at the same time.
const stickZone = document.getElementById("stickZone"), stick = document.getElementById("stick"), knob = document.getElementById("knob");
const stickSize = 56; // how far your thumb slides for full speed
const myStick = { finger: null, homeX: 0, homeY: 0, x: 0, y: 0 };
const keysDown = new Set();
// main.js fills these in
let onPress = () => {}; // onPress("action"), "dash" or "power"
let onLetGo = () => {}; // you let go of ACTION. onLetGo(true) means by accident, so nothing should fire.
let actionHeldBy = null; // the finger (or "keys") holding ACTION. Only one press at a time.
function startAction(who) { if (actionHeldBy !== null) return; actionHeldBy = who; onPress("action"); }
function endAction(who, byAccident = false) { if (actionHeldBy === null || actionHeldBy !== who) return; actionHeldBy = null; onLetGo(byAccident); }

function showStick() {
  const zone = stickZone.getBoundingClientRect();
  const held = myStick.finger !== null;
  const x = held ? myStick.homeX - zone.left : Math.min(125, zone.width / 2), y = held ? myStick.homeY - zone.top : zone.height - 105;
  stick.style.left = x + "px";
  stick.style.top = y + "px";
  stick.classList.toggle("held", held);
  knob.style.transform = `translate(${myStick.x * stickSize}px, ${myStick.y * stickSize}px)`;
}
function steer(event) {
  let x = event.clientX - myStick.homeX, y = event.clientY - myStick.homeY;
  const far = Math.hypot(x, y);
  if (far > stickSize) { // the stick follows a thumb that slides too far
    myStick.homeX += x * (1 - stickSize / far);
    myStick.homeY += y * (1 - stickSize / far);
    x *= stickSize / far;
    y *= stickSize / far;
  }
  myStick.x = x / stickSize;
  myStick.y = y / stickSize;
  if (far < 8) myStick.x = myStick.y = 0; // a resting thumb shouldn't creep
  showStick();
}
stickZone.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  if (myStick.finger !== null) return;
  Object.assign(myStick, { finger: event.pointerId, homeX: event.clientX, homeY: event.clientY, x: 0, y: 0 });
  try { stickZone.setPointerCapture(event.pointerId); } catch (error) { /* it already lifted */ }
  showStick();
});
stickZone.addEventListener("pointermove", (event) => { if (event.pointerId === myStick.finger) steer(event); });
function letGoStick() {
  Object.assign(myStick, { finger: null, x: 0, y: 0 });
  showStick();
}
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
  stickZone.addEventListener(name, (event) => { if (event.pointerId === myStick.finger) letGoStick(); });
}

for (const [id, what] of [["actionButton", "action"], ["dashButton", "dash"], ["powerButton", "power"]]) {
  const button = document.getElementById(id);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.classList.add("pressed");
    if (what !== "action") { onPress(what); return; } // once per press, right when your thumb lands
    startAction(event.pointerId);
    try { button.setPointerCapture(event.pointerId); } catch (error) { /* it already lifted */ } // your thumb may slide while holding
  });
  if (what === "action") {
    button.addEventListener("pointerup", (event) => endAction(event.pointerId));
    for (const name of ["pointercancel", "lostpointercapture"]) button.addEventListener(name, (event) => endAction(event.pointerId, true));
  }
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) button.addEventListener(name, () => button.classList.remove("pressed"));
}
document.getElementById("playing").addEventListener("contextmenu", (event) => event.preventDefault());
// iPhones need this too, or a long press opens the magnifying glass.
document.getElementById("playing").addEventListener("touchstart", (event) => { if (!event.target.closest("#top")) event.preventDefault(); }, { passive: false });

// ----- Keyboard: arrows or WASD, Space or J for action (hold it too), Shift or K for dash, E or L for power -----
const actionKeys = ["Space", "KeyJ"], dashKeys = ["ShiftLeft", "ShiftRight", "KeyK"], powerKeys = ["KeyE", "KeyL"];
window.addEventListener("keydown", (event) => {
  if (event.target.matches && event.target.matches("input, button, summary")) return;
  if (document.getElementById("playing").hidden) return;
  if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();
  if (event.repeat) return;
  keysDown.add(event.code);
  if (actionKeys.includes(event.code)) startAction("keys");
  if (dashKeys.includes(event.code)) onPress("dash");
  if (powerKeys.includes(event.code)) onPress("power");
});
window.addEventListener("keyup", (event) => {
  keysDown.delete(event.code);
  if (actionKeys.includes(event.code)) endAction("keys");
});

function letGoOfEverything() {
  if (actionHeldBy !== null) endAction(actionHeldBy, true);
  keysDown.clear();
  letGoStick();
  document.querySelectorAll(".round").forEach((button) => button.classList.remove("pressed"));
}
window.addEventListener("blur", letGoOfEverything);
window.addEventListener("pagehide", letGoOfEverything);
window.addEventListener("resize", letGoOfEverything);
document.addEventListener("visibilitychange", letGoOfEverything);

function readMove() {
  const down = (...codes) => (codes.some((c) => keysDown.has(c)) ? 1 : 0);
  let x = down("ArrowRight", "KeyD") - down("ArrowLeft", "KeyA"), y = down("ArrowDown", "KeyS") - down("ArrowUp", "KeyW");
  if (!x && !y) return { x: myStick.x, y: myStick.y };
  const size = Math.hypot(x, y);
  return { x: x / size, y: y / size };
}
