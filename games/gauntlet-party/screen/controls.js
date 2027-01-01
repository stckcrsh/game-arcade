// ===== CONTROLS: left thumb walks, right thumb fights =====
// Every finger has its own number, so walking and hitting work at the same time.
const $ = (id) => document.getElementById(id);
const stickZone = $("stickZone"), stickBase = $("stick"), knob = $("knob");
const stickSize = 54, restingThumb = 9; // how far the thumb slides for full speed, and how much it may wobble
const myStick = { finger: null, homeX: 0, homeY: 0, x: 0, y: 0 };
const held = { attack: null, help: null }; // which finger (or "keys") is holding each button
const presses = { attack: 0, special: 0 }; // only ever go up, so a repeated message can't press twice
const keysDown = new Set();
let mouseAttack = false;

function showStick() {
  const zone = stickZone.getBoundingClientRect(), on = myStick.finger !== null;
  stickBase.style.left = (on ? myStick.homeX - zone.left : Math.min(120, zone.width / 2)) + "px";
  stickBase.style.top = (on ? myStick.homeY - zone.top : zone.height - 100) + "px";
  stickBase.classList.toggle("held", on);
  knob.style.transform = `translate(${myStick.x * stickSize}px, ${myStick.y * stickSize}px)`;
}
function steer(event) {
  let x = event.clientX - myStick.homeX, y = event.clientY - myStick.homeY;
  const far = Math.hypot(x, y);
  if (far > stickSize) { // the joystick follows a thumb that slides too far
    myStick.homeX += x * (1 - stickSize / far);
    myStick.homeY += y * (1 - stickSize / far);
    x *= stickSize / far;
    y *= stickSize / far;
  }
  const push = far < restingThumb ? 0 : 1;
  myStick.x = (x / stickSize) * push;
  myStick.y = (y / stickSize) * push;
  showStick();
}
stickZone.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  if (event.pointerType === "mouse") { mouseAttack = true; presses.attack++; return; } // a mouse attacks, because you walk with keys
  if (myStick.finger !== null) return;
  Object.assign(myStick, { finger: event.pointerId, homeX: event.clientX, homeY: event.clientY, x: 0, y: 0 });
  try { stickZone.setPointerCapture(event.pointerId); } catch (error) { /* it already lifted */ }
  showStick();
});
stickZone.addEventListener("pointermove", (event) => { if (event.pointerId === myStick.finger) steer(event); });
function letGoStick() { Object.assign(myStick, { finger: null, x: 0, y: 0 }); showStick(); }
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) stickZone.addEventListener(name, (event) => { if (event.pointerId === myStick.finger) letGoStick(); });
window.addEventListener("pointerup", () => { mouseAttack = false; });

function holdButton(id, what) {
  const button = $(id);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (what === "special") { presses.special++; if (!button.classList.contains("locked")) button.classList.add("pressed"); return; }
    if (held[what] !== null) return;
    held[what] = event.pointerId;
    if (what === "attack") presses.attack++;
    button.classList.add("pressed");
    try { button.setPointerCapture(event.pointerId); } catch (error) { /* it already lifted */ } // the thumb may slide while holding
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture", "pointerleave"]) button.addEventListener(name, (event) => {
    if (what === "special") { button.classList.remove("pressed"); return; }
    if (name === "pointerleave" || held[what] !== event.pointerId) return;
    held[what] = null;
    button.classList.remove("pressed");
  });
}
holdButton("attackButton", "attack");
holdButton("specialButton", "special");
holdButton("helpButton", "help");
$("playing").addEventListener("contextmenu", (event) => event.preventDefault());
// iPhones need this too, or a long press opens the magnifying glass and two fingers zoom.
$("playing").addEventListener("touchstart", (event) => { if (!event.target.closest(".tap")) event.preventDefault(); }, { passive: false });
document.addEventListener("gesturestart", (event) => event.preventDefault());

// ----- Keyboard, for testing on a computer -----
window.addEventListener("keydown", (event) => {
  if ($("playing").hidden || (event.target.matches && event.target.matches("input"))) return;
  if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();
  if (event.repeat) return;
  keysDown.add(event.code);
  if (event.code === "Space") presses.attack++;
  if (event.code === "KeyQ") presses.special++;
});
window.addEventListener("keyup", (event) => keysDown.delete(event.code));

function letGoOfEverything() {
  held.attack = held.help = null;
  mouseAttack = false;
  keysDown.clear();
  letGoStick();
  document.querySelectorAll(".round").forEach((button) => button.classList.remove("pressed"));
}
for (const name of ["blur", "pagehide", "resize"]) window.addEventListener(name, letGoOfEverything);
document.addEventListener("visibilitychange", letGoOfEverything);

function readControls(input) {
  const down = (...codes) => (codes.some((c) => keysDown.has(c)) ? 1 : 0);
  const x = down("ArrowRight", "KeyD") - down("ArrowLeft", "KeyA"), y = down("ArrowDown", "KeyS") - down("ArrowUp", "KeyW"), size = Math.hypot(x, y) || 1;
  input.x = x || y ? x / size : myStick.x;
  input.y = x || y ? y / size : myStick.y;
  input.attack = held.attack !== null || mouseAttack || keysDown.has("Space");
  input.help = held.help !== null || keysDown.has("KeyE");
  input.auto = saved.options.auto;
  input.easy = saved.options.easy;
  input.attacks = presses.attack;
  input.specials = presses.special;
}
