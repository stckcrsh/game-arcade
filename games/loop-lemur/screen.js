// ===== THE CAMERA, THE WORDS, AND THE GAME LOOP =====
const cameraFar = 11; // how far behind the hero the camera floats
let cameraNow = cameraFar;
const isTouchScreen = Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
let focus = null;     // the spot the camera looks at. It glides after the hero.

function aimCamera(time, seconds) {
  if (state === "title") { // float in front of the hero you picked
    const a = Math.sin(time * 0.4) * 0.8;
    const far = innerWidth < innerHeight ? 9.5 : 7.5;
    const eye = [hero.x + Math.sin(a) * far, hero.y + 1.6, hero.z + Math.cos(a) * far];
    startFrame(eye, [hero.x, hero.y + 0.1, hero.z], city.horizon);
    focus = null;
    return eye;
  }
  if (!focus) focus = { x: hero.x, y: hero.y, z: hero.z };
  const glide = Math.min(1, seconds * 14);
  for (const axis of ["x", "y", "z"]) focus[axis] += (hero[axis] - focus[axis]) * glide;

  const cos = Math.cos(lookTilt);
  const back = { x: -Math.sin(lookAngle) * cos, y: Math.sin(lookTilt), z: -Math.cos(lookAngle) * cos };
  const eyeAt = (far) => ({ x: focus.x + back.x * far, y: Math.max(0.6, focus.y + 2 + back.y * far), z: focus.z + back.z * far });

  // Tall, thin screens see less, so the camera floats farther back.
  const want = cameraFar * (innerWidth < innerHeight ? 1.5 : 1);
  let room = 2.5; // move back from the hero until a building is in the way
  while (room < want && !insideBuilding(eyeAt(room + 1.2))) room += 0.5;
  cameraNow = room < cameraNow ? room : cameraNow + (room - cameraNow) * Math.min(1, seconds * 4);
  const eye = eyeAt(cameraNow);
  startFrame([eye.x, eye.y, eye.z], [focus.x, focus.y + 2, focus.z], city.horizon);
  return [eye.x, eye.y, eye.z];
}

// ===== WORDS =====
let screenWide = 960, screenTall = 540;
function fitScreen() {
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  const zoom = keepBetween(Math.min(innerWidth / 640, innerHeight / 480), 0.5, 1.5);
  const wide = Math.round(innerWidth * sharp), tall = Math.round(innerHeight * sharp);
  if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
  screenWide = innerWidth / zoom;
  screenTall = innerHeight / zoom;
  pen.setTransform(zoom * sharp, 0, 0, zoom * sharp, 0, 0);
  pen.clearRect(0, 0, screenWide, screenTall);
  return zoom;
}
function write(words, x, y, size, color = "white", align = "center") {
  pen.font = `bold ${size}px system-ui, sans-serif`;
  pen.textAlign = align;
  pen.lineJoin = "round";
  pen.lineWidth = size / 5;
  pen.strokeStyle = "rgba(20, 16, 45, 0.85)"; // a dark edge, so words show up on anything
  pen.strokeText(words, x, y);
  pen.fillStyle = color;
  pen.fillText(words, x, y);
}

// The map turns with you: up on the map is straight ahead.
function drawMap() {
  const size = 62, scale = 0.95;
  pen.save();
  pen.translate(screenWide - size - 14, size + 50);
  pen.beginPath();
  pen.arc(0, 0, size, 0, Math.PI * 2);
  pen.fillStyle = "rgba(29, 33, 80, 0.8)";
  pen.fill();
  pen.clip();
  pen.rotate(lookAngle - Math.PI);
  pen.fillStyle = "#8d87c9";
  for (const b of buildings) {
    pen.fillRect((b.x - b.width / 2 - hero.x) * scale, (b.z - b.deep / 2 - hero.z) * scale, b.width * scale, b.deep * scale);
  }
  for (const toaster of toasters) {
    let x = (toaster.x - hero.x) * scale, y = (toaster.z - hero.z) * scale;
    const far = Math.hypot(x, y), edge = size - 7;
    if (far > edge) { x *= edge / far; y *= edge / far; } // far ones wait at the edge of the map
    pen.beginPath();
    pen.arc(x, y, 5, 0, Math.PI * 2);
    pen.fillStyle = "#ff8a3d";
    pen.fill();
  }
  pen.restore();
  write("▲", screenWide - size - 14, size + 57, 18, stripeColor);
}

let cheered = 0, cheerUntil = 0; // for the "new hero" message
function drawWords(zoom) {
  if (state === "play") {
    write("❤️".repeat(Math.max(0, hearts)), 14, 34, 22, "white", "left");
    write(`Toasters left: ${toasters.length}`, screenWide - 14, 34, 20, "white", "right");
    drawMap();
    if (playTime < 9) {
      write((isTouchScreen ? "Hold Swing" : "Hold Space") + " to jump and hook a balloon. Let go to fly!", screenWide / 2, screenTall - (isTouchScreen ? 150 : 28), 18, stripeColor);
    }
    if (newHeroes.length !== cheered) { cheered = newHeroes.length; cheerUntil = playTime + 4; }
    if (cheered && playTime < cheerUntil) {
      write("🎉 New hero: " + newHeroes[newHeroes.length - 1] + "!", screenWide / 2, 90, 24, "#7fe0c3");
    }
    if (stick) {
      pen.fillStyle = "rgba(255, 255, 255, 0.25)";
      for (const [x, y, size] of [[stick.startX, stick.startY, 50], [stick.x, stick.y, 24]]) {
        pen.beginPath();
        pen.arc(x / zoom, y / zoom, size / zoom, 0, Math.PI * 2);
        pen.fill();
      }
    }
    return;
  }
  if (state === "title") drawTitle(zoom);
  else drawEnding();
}

// ===== THE TITLE SCREEN =====
let arrows = []; // where the picking arrows are, so you can tap them

function drawPicker(words, y, size, zoom, back, next) {
  const half = screenWide / 2;
  write(words, half, y, size);
  for (const [sign, side, tap] of [["◀", -1, back], ["▶", 1, next]]) {
    const x = half + side * 190;
    write(sign, x, y + 2, 34, stripeColor);
    arrows.push({ x: x * zoom, y: (y - 10) * zoom, size: 40 * zoom, tap });
  }
}
function findArrow(x, y) {
  if (state !== "title") return null;
  return arrows.find((arrow) => Math.abs(x - arrow.x) < arrow.size && Math.abs(y - arrow.y) < arrow.size);
}
function drawTitle(zoom) {
  const half = screenWide / 2, low = screenTall, who = heroes[heroNumber];
  arrows = [];
  pen.fillStyle = "rgba(20, 16, 45, 0.5)";
  pen.fillRect(0, 0, screenWide, 124);
  pen.fillRect(0, low - 164, screenWide, 164);
  write(gameName.toUpperCase(), half, 52, 42, stripeColor);
  const star = progress.saved.includes(city.name) ? " ⭐" : "";
  drawPicker(city.name + star, 100, 26, zoom, () => chooseCity(cityNumber - 1), () => chooseCity(cityNumber + 1));

  const open = isUnlocked(who);
  drawPicker((open ? "" : "🔒 ") + who.name, low - 130, 26, zoom, () => chooseHero(heroNumber - 1), () => chooseHero(heroNumber + 1));
  write(open ? who.power : "To unlock: " + howToUnlock(who), half, low - 100, 18, open ? "#7fe0c3" : "#ffb0a0");
  if (open) write(isTouchScreen ? "Tap to start" : "Press Space to start", half, low - 66, 22, stripeColor);
  if (isTouchScreen) {
    write("Drag on the left: run.  Drag on the right: look.", half, low - 38, 15);
    write("Hold Swing to jump and swing. Push into walls to climb.", half, low - 16, 15);
  } else {
    write("← → city    ↑ ↓ hero", half, low - 40, 16);
    write("Arrows: run   Hold Space: swing   X: bonk   Push into walls: climb   Drag: look", half, low - 16, 15);
  }
}
function drawEnding() {
  const middle = screenTall / 2, half = screenWide / 2;
  pen.fillStyle = "rgba(20, 16, 45, 0.5)";
  pen.fillRect(0, 0, screenWide, screenTall);
  write(state === "won" ? "CITY SAVED!" : "TOASTED!", half, middle - 70, 52, stripeColor);
  write(state === "won" ? `You saved ${city.name} in ${Math.round(playTime)} seconds`
    : `${toasters.length} toasters are still out there`, half, middle - 25, 22);
  if (newHeroes.length) write("🎉 New hero: " + newHeroes.join(", ") + "!", half, middle + 25, 24, "#7fe0c3");
  write(isTouchScreen ? "Tap to go on" : "Press Space to go on", half, middle + 80, 22, stripeColor);
}

// ===== DRAW =====
function draw(time, seconds) {
  const eye = aimCamera(time, seconds);
  drawCity(eye, time);
  for (const toaster of toasters) {
    if (Math.hypot(toaster.x - eye[0], toaster.z - eye[2]) < 115) drawToaster(toaster, time);
  }
  drawToastAndCrumbs(time);
  drawHero(time);
  finishFrame();
  drawWords(fitScreen());
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();
function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.033);
  lastTime = now;
  update(seconds);
  draw(now / 1000, seconds);
  requestAnimationFrame(gameLoop);
}

document.title = gameName;
if (gl) {
  setUp3D();
  // Keep the 3D picture solid, or see-through things would show the page behind it.
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  loadProgress();
  heroNumber = heroes.findIndex((who) => who.name === progress.hero);
  loadCity(0);
  showTitle();
  requestAnimationFrame(gameLoop);
} else {
  fitScreen();
  write("This game needs 3D (WebGL 2). Try another browser.", screenWide / 2, screenTall / 2, 20);
}
