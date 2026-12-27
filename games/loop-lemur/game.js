// ===== SETTINGS: change these numbers and see what happens! =====
const heroName = "Midnight Swing"; // your hero's name (it's the title too)
const suitColor = "#17151f";     // black
const stripeColor = "#ffc933";   // gold
const playerSpeed = 330;   // how fast the hero runs
const jumpPower = 560;     // how high he jumps
const gravity = 1100;      // how hard the world pulls him down
const swingPower = 750;    // how hard the arrow keys push a swing
const letGoBoost = 280;    // extra lift when he lets go of a balloon
const yoyoReach = 430;     // how far away a balloon can be to hook it
const bonkReach = 130;     // how far the yo-yo flies when he bonks
const startHearts = 5;
const toasterHealth = 2;   // bonks needed to beat one toaster
const toastSpeed = 260;    // how fast the toast flies

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this
document.title = heroName;
document.getElementById("title").textContent = heroName;
const heroHalf = 20;     // half of the hero's height
const swingRope = 190;   // the string winds in to this length, to lift him over roofs
const climbSpeed = 260;

// Each building is [width, how far down the roof is, gap after it, toasters on it]
const cityPlan = [
  [420, 390, 270, 0], [360, 370, 290, 1], [400, 400, 300, 1], [330, 350, 280, 0],
  [460, 390, 310, 2], [340, 360, 300, 0], [420, 410, 290, 1], [380, 370, 320, 1],
  [330, 340, 300, 0], [480, 390, 310, 2], [360, 360, 290, 0], [520, 390, 0, 2],
];
const buildingColors = ["#5b3f78", "#2f6673", "#8a4a62", "#46508c"];

let state = "title"; // title, play, won or lost
let hero, buildings, balloons, toasters, toasts, crumbs;
let hearts, playTime, cameraX = 0;

function buildCity() {
  buildings = []; balloons = []; toasters = [];
  let x = 0;
  cityPlan.forEach(([width, top, gap, toasterCount], number) => {
    const home = { x, width, top, color: buildingColors[number % buildingColors.length] };
    buildings.push(home);
    for (let i = 0; i < toasterCount; i++) {
      toasters.push({
        home, x: x + width * (i + 1) / (toasterCount + 1), y: top - 20,
        direction: i % 2 ? 1 : -1, health: toasterHealth, throwIn: 1.5 + i, hurtTime: 0,
      });
    }
    // One balloon floats over the middle of every gap.
    if (gap) balloons.push({ x: x + width + gap / 2, y: 105 + (number % 3) * 15 });
    x += width + gap;
  });
}

function startGame() {
  buildCity();
  hero = {
    x: 120, y: 300, speedX: 0, speedY: 0, facing: 1, onRoof: false, lastRoof: buildings[0],
    hook: null, rope: 0, bonkTime: 0, bonkHits: [], safeTime: 0,
  };
  toasts = []; crumbs = [];
  hearts = startHearts;
  playTime = 0;
  state = "play";
}

// ===== CONTROLS =====
const keyMoves = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "swing", KeyX: "bonk",
};
const holding = { left: false, right: false, jump: false, swing: false, bonk: false };

function press(move) {
  if (holding[move]) return; // ignore a key repeating while it's held
  holding[move] = true;
  if (state !== "play") {
    if (move === "swing") startGame();
    return;
  }
  if (move === "jump" && hero.onRoof) hero.speedY = -jumpPower;
  if (move === "swing") hookBalloon();
  if (move === "bonk" && hero.bonkTime <= 0) {
    hero.bonkTime = 0.35;
    hero.bonkHits = [];
  }
}
function letGo(move) {
  holding[move] = false;
  if (move === "swing" && hero && hero.hook) {
    hero.hook = null;
    if (!hero.onRoof) hero.speedY -= letGoBoost;
  }
}

window.addEventListener("keydown", (event) => {
  const move = keyMoves[event.code];
  if (!move) return;
  event.preventDefault(); // don't scroll the page
  press(move);
});
window.addEventListener("keyup", (event) => {
  if (keyMoves[event.code]) letGo(keyMoves[event.code]);
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => { for (const move in holding) letGo(move); });

document.querySelectorAll("#buttons button").forEach((button) => {
  const move = button.dataset.move;
  button.addEventListener("pointerdown", (event) => { event.preventDefault(); press(move); });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(name, () => letGo(move));
  }
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});
canvas.addEventListener("pointerdown", () => { if (state !== "play") startGame(); });

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Pick the closest balloon, but like the ones in front of the hero best.
function findBalloon() {
  let best = null, bestScore = Infinity;
  for (const balloon of balloons) {
    const far = distance(hero, balloon);
    if (far > yoyoReach || balloon.y > hero.y - 30) continue;
    const isBehind = (balloon.x - hero.x) * hero.facing < 0;
    const score = far + (isBehind ? 300 : 0);
    if (score < bestScore) { best = balloon; bestScore = score; }
  }
  return best;
}
function hookBalloon() {
  hero.hook = findBalloon();
  if (hero.hook) hero.rope = distance(hero, hero.hook);
}

function moveHero(seconds) {
  const push = (holding.right ? 1 : 0) - (holding.left ? 1 : 0);
  if (push) hero.facing = push;

  if (hero.hook) {
    hero.speedX += push * swingPower * seconds;
  } else if (hero.onRoof) {
    hero.speedX = push * playerSpeed;
  } else if (push && hero.speedX * push < playerSpeed) {
    // In the air you can steer, but a fast swing keeps its speed.
    hero.speedX += push * 900 * seconds;
  }
  hero.speedX = keepBetween(hero.speedX, -720, 720);
  hero.speedY = Math.min(hero.speedY + gravity * seconds, 900);

  const old = { x: hero.x, y: hero.y };
  hero.x += hero.speedX * seconds;
  hero.y += hero.speedY * seconds;
  if (hero.hook) pullString(seconds);
  hitBuildings(old, push);

  const last = buildings[buildings.length - 1];
  hero.x = keepBetween(hero.x, 20, last.x + last.width - 20);
  if (hero.y < 30) { hero.y = 30; hero.speedY = Math.max(0, hero.speedY); }
  if (hero.y > canvas.height + 60) fallDown();
}

// The string can't stretch. If the hero is too far away, pull him back
// and remove only the part of his speed that points away from the balloon.
function pullString(seconds) {
  if (hero.rope > swingRope) hero.rope = Math.max(swingRope, hero.rope - 300 * seconds);
  const far = distance(hero, hero.hook);
  if (far <= hero.rope) return;
  const awayX = (hero.x - hero.hook.x) / far;
  const awayY = (hero.y - hero.hook.y) / far;
  hero.x = hero.hook.x + awayX * hero.rope;
  hero.y = hero.hook.y + awayY * hero.rope;
  const awaySpeed = hero.speedX * awayX + hero.speedY * awayY;
  if (awaySpeed > 0) {
    hero.speedX -= awaySpeed * awayX;
    hero.speedY -= awaySpeed * awayY;
  }
}

function hitBuildings(old, push) {
  hero.onRoof = false;
  for (const building of buildings) {
    const right = building.x + building.width;
    if (hero.x + 14 < building.x || hero.x - 14 > right) continue;
    if (hero.y + heroHalf < building.top) continue;

    if (old.y + heroHalf <= building.top + 12) { // came from above: land
      hero.y = building.top - heroHalf;
      hero.speedY = Math.min(0, hero.speedY);
      hero.onRoof = true;
      hero.lastRoof = building;
    } else { // hit the side: our hero can climb!
      const wallSide = old.x < building.x + building.width / 2 ? 1 : -1;
      hero.x = wallSide === 1 ? building.x - 14.5 : right + 14.5;
      hero.speedX = 0;
      if (push === wallSide) {
        hero.x += wallSide; // stay touching the wall
        hero.speedY = -climbSpeed;
      }
    }
  }
}

function loseHeart() {
  hearts--;
  hero.safeTime = 1.5; // a moment when nothing can hurt him
  if (hearts <= 0) state = "lost";
}
function fallDown() {
  const roof = hero.lastRoof;
  Object.assign(hero, { x: roof.x + roof.width / 2, y: roof.top - 120, speedX: 0, speedY: 0, hook: null });
  loseHeart();
}
function hurtHero(fromX) {
  if (hero.safeTime > 0) return;
  hero.hook = null;
  hero.speedX = hero.x < fromX ? -260 : 260;
  hero.speedY = -260;
  loseHeart();
}

function yoyoSpot() {
  // The yo-yo goes out, then comes back.
  const out = Math.sin((1 - hero.bonkTime / 0.35) * Math.PI);
  return { x: hero.x + hero.facing * bonkReach * out, y: hero.y };
}

function moveToasters(seconds) {
  for (const toaster of toasters) {
    toaster.hurtTime -= seconds;
    toaster.x += toaster.direction * 60 * seconds;
    const left = toaster.home.x + 40, right = toaster.home.x + toaster.home.width - 40;
    if (toaster.x < left) toaster.direction = 1;
    if (toaster.x > right) toaster.direction = -1;
    toaster.x = keepBetween(toaster.x, left, right);

    const far = distance(toaster, hero);
    if (far < 420) toaster.throwIn -= seconds;
    if (toaster.throwIn <= 0) {
      toaster.throwIn = 2.2;
      toasts.push({
        x: toaster.x, y: toaster.y - 20, life: 3,
        speedX: (hero.x - toaster.x) / far * toastSpeed,
        speedY: (hero.y - toaster.y) / far * toastSpeed,
      });
    }

    const isSwingKick = hero.hook && Math.hypot(hero.speedX, hero.speedY) > 250;
    const isYoyoHit = hero.bonkTime > 0 && !hero.bonkHits.includes(toaster) && distance(yoyoSpot(), toaster) < 42;
    if (isYoyoHit) {
      hero.bonkHits.push(toaster); // one bonk only counts once
      hitToaster(toaster, 1);
    } else if (far < 40 && isSwingKick) {
      hitToaster(toaster, toasterHealth);
    } else if (far < 34 && toaster.hurtTime <= 0) {
      hurtHero(toaster.x);
    }
  }
  toasters = toasters.filter((toaster) => toaster.health > 0);
  if (toasters.length === 0 && state === "play") state = "won";
}
function hitToaster(toaster, power) {
  toaster.health -= power;
  toaster.hurtTime = 0.4;
  toaster.x += hero.facing * 25;
  const count = toaster.health <= 0 ? 22 : 7;
  for (let i = 0; i < count; i++) {
    crumbs.push({
      x: toaster.x, y: toaster.y, life: 0.8,
      speedX: Math.random() * 400 - 200, speedY: Math.random() * -350,
    });
  }
}

function moveToast(seconds) {
  for (const toast of toasts) {
    toast.x += toast.speedX * seconds;
    toast.y += toast.speedY * seconds;
    toast.life -= seconds;
    if (hero.bonkTime > 0 && distance(yoyoSpot(), toast) < 32) toast.life = 0; // bonk it away!
    else if (distance(hero, toast) < 26) { toast.life = 0; hurtHero(toast.x); }
  }
  toasts = toasts.filter((toast) => toast.life > 0);
}

function update(seconds) {
  if (state !== "play") return;
  playTime += seconds;
  hero.bonkTime -= seconds;
  hero.safeTime -= seconds;
  moveHero(seconds);
  moveToasters(seconds);
  moveToast(seconds);
  for (const crumb of crumbs) {
    crumb.x += crumb.speedX * seconds;
    crumb.y += crumb.speedY * seconds;
    crumb.speedY += 900 * seconds;
    crumb.life -= seconds;
  }
  crumbs = crumbs.filter((crumb) => crumb.life > 0);

  const last = buildings[buildings.length - 1];
  const goal = keepBetween(hero.x - 380, 0, last.x + last.width - canvas.width);
  cameraX += (goal - cameraX) * Math.min(1, seconds * 7); // glide, don't jump
}

// ===== DRAW: show things =====
function circle(x, y, size, color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
}
function box(x, y, width, height, color) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}
function line(points, width, color) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
}

function drawSky() {
  const sky = pen.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#3a2a6b");
  sky.addColorStop(0.6, "#e0708a");
  sky.addColorStop(1, "#ffc27a");
  box(0, 0, canvas.width, canvas.height, sky);
  circle(720, 330, 60, "#ffe7a8");
  // Far buildings move slower than near ones, so the city looks deep.
  for (let i = 0; i < 40; i++) {
    const x = i * 110 - cameraX * 0.3;
    const tall = 130 + (i * 67) % 120;
    box(x, canvas.height - tall, 90, tall, "rgba(70, 40, 100, 0.45)");
  }
}

function drawBuilding(building) {
  box(building.x, building.top, building.width, canvas.height, building.color);
  box(building.x - 6, building.top, building.width + 12, 12, "#ffd9a0");
  for (let x = building.x + 26; x < building.x + building.width - 36; x += 52) {
    for (let y = building.top + 34; y < canvas.height; y += 50) {
      const isLit = Math.floor(x * 7 + y * 3) % 3 !== 0;
      box(x, y, 24, 28, isLit ? "#ffe28a" : "rgba(0, 0, 0, 0.25)");
    }
  }
}

function drawBalloon(balloon, isNext) {
  if (isNext) circle(balloon.x, balloon.y - 30, 42, "rgba(255, 255, 255, 0.35)");
  circle(balloon.x, balloon.y - 30, 30, "#7fe0c3");
  pen.fillStyle = "#ffd45e";
  pen.beginPath();
  pen.ellipse(balloon.x, balloon.y - 30, 12, 30, 0, 0, Math.PI * 2);
  pen.fill();
  line([[balloon.x - 12, balloon.y - 4], [balloon.x, balloon.y + 6], [balloon.x + 12, balloon.y - 4]], 3, "#5a3a22");
  circle(balloon.x, balloon.y + 4, 6, "#5a3a22");
}

function drawToaster(toaster) {
  const { x, y } = toaster;
  box(x - 14, y - 32, 11, 16, "#d99a52");
  box(x + 3, y - 32, 11, 16, "#d99a52");
  box(x - 24, y - 20, 48, 34, toaster.hurtTime > 0 ? "white" : "#b9c4d0");
  box(x - 18, y + 14, 8, 6, "#444");
  box(x + 10, y + 14, 8, 6, "#444");
  circle(x - 9, y - 4, 5, "#222");
  circle(x + 9, y - 4, 5, "#222");
  line([[x - 17, y - 14], [x - 4, y - 9]], 3, "#222"); // grumpy eyebrows
  line([[x + 17, y - 14], [x + 4, y - 9]], 3, "#222");
  line([[x - 7, y + 8], [x, y + 5], [x + 7, y + 8]], 3, "#222");
}

// An arm or leg: black with a pale edge and a gold stripe down the middle.
function drawLimb(from, to) {
  line([from, to], 8, "#fff1c4");
  line([from, to], 6, suitColor);
  line([from, to], 1.5, stripeColor);
}

function drawHero() {
  if (hero.safeTime > 0 && Math.floor(hero.safeTime * 12) % 2) return; // blink when hurt
  if (hero.hook) { // his arm reaches along the string, toward the balloon
    const far = distance(hero, hero.hook);
    const handX = hero.x + (hero.hook.x - hero.x) / far * 34;
    const handY = hero.y + (hero.hook.y - hero.y) / far * 34;
    line([[handX, handY], [hero.hook.x, hero.hook.y + 4]], 3, "#fff3a0");
    drawLimb([hero.x, hero.y - 3], [handX, handY]);
    circle(handX, handY, 4, stripeColor);
  }
  if (hero.bonkTime > 0) {
    const yoyo = yoyoSpot();
    line([[hero.x, hero.y], [yoyo.x, yoyo.y]], 2, "#fff3a0");
    circle(yoyo.x, yoyo.y, 13, "#ff8a3d");
    circle(yoyo.x, yoyo.y, 5, "#fff3a0");
  }
  pen.save();
  pen.translate(hero.x, hero.y);
  pen.scale(hero.facing, 1);
  if (hero.hook) pen.rotate(keepBetween(hero.speedX * hero.facing / 1200, -0.5, 0.5));

  const step = hero.onRoof && Math.abs(hero.speedX) > 10 ? Math.sin(playTime * 18) * 7 : 0;
  const flap = Math.sin(playTime * 12) * 4;
  line([[-4, -5], [-15, -6 + flap], [-27, -3 - flap]], 6, stripeColor); // scarf
  drawLimb([-4, 9], [-6 + step, 18]); // legs
  drawLimb([4, 9], [6 - step, 18]);
  box(-10, -7, 20, 19, "#fff1c4"); // a pale edge, so black shows up on a dark sky
  box(-9, -6, 18, 17, suitColor);
  line([[-7, 0], [7, -4]], 3, stripeColor); // slanted stripes
  line([[-7, 7], [7, 3]], 3, stripeColor);
  if (!hero.hook) {
    const hand = hero.bonkTime > 0 ? [18, 0] : [11, 7];
    drawLimb([3, -3], hand);
    circle(hand[0], hand[1], 3.5, stripeColor); // glove
  }
  circle(1, -16, 10, "#c98d62"); // face
  pen.fillStyle = "#4a2c1d"; // messy hair
  pen.beginPath();
  [[-10, -14], [-12, -24], [-6, -23], [-4, -31], [2, -26], [9, -30], [9, -23], [13, -21], [4, -19]]
    .forEach(([x, y]) => pen.lineTo(x, y));
  pen.fill();
  box(-1, -19, 13, 5, stripeColor); // visor
  line([[3, -11], [6, -9], [9, -11]], 1.5, "#5a2f22"); // smile
  pen.restore();
}

function write(words, x, y, size, color = "white", align = "center") {
  pen.font = `bold ${size}px system-ui, sans-serif`;
  pen.textAlign = align;
  pen.fillStyle = color;
  pen.fillText(words, x, y);
}

function drawScore() {
  write("❤️".repeat(Math.max(0, hearts)), 20, 38, 24, "white", "left");
  write(`Toasters left: ${toasters.length}`, 940, 38, 22, "white", "right");
  // Point to the closest toaster when it's off the screen.
  const closest = [...toasters].sort((a, b) => distance(a, hero) - distance(b, hero))[0];
  if (closest && closest.x < cameraX) write("⬅", 40, 290, 40, "#ffd45e");
  if (closest && closest.x > cameraX + canvas.width) write("➡", 920, 290, 40, "#ffd45e");
}

function drawMessage(title, words, startWords) {
  box(0, 0, canvas.width, canvas.height, "rgba(29, 20, 48, 0.72)");
  write(title, 480, 210, 60, "#ffd45e");
  write(words, 480, 270, 24);
  write(startWords, 480, 330, 24, "#7fe0c3");
}

function draw() {
  drawSky();
  pen.save();
  pen.translate(-cameraX, 0);
  buildings.forEach(drawBuilding);
  const next = hero.hook || findBalloon();
  balloons.forEach((balloon) => drawBalloon(balloon, balloon === next));
  toasters.forEach(drawToaster);
  for (const toast of toasts) {
    box(toast.x - 10, toast.y - 10, 20, 20, "#9c6530");
    box(toast.x - 7, toast.y - 7, 14, 14, "#e8b46c");
  }
  for (const crumb of crumbs) box(crumb.x, crumb.y, 6, 6, "#e8b46c");
  drawHero();
  pen.restore();
  drawScore();

  const again = "Press Space or tap to play again";
  if (state === "title") drawMessage(heroName.toUpperCase(), "Swing across the city and bonk the grumpy toasters!", "Press Space or tap to start");
  if (state === "won") drawMessage("CITY SAVED!", `You did it in ${Math.round(playTime)} seconds`, again);
  if (state === "lost") drawMessage("TOASTED!", `${toasters.length} toasters are still out there`, again);
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.033);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
startGame();      // set up the city so it shows behind the title
state = "title";
requestAnimationFrame(gameLoop);
