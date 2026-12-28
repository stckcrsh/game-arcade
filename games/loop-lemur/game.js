// ===== SETTINGS: change these numbers and see what happens! =====
const gameName = "Midnight Swing"; // the big title
const suitColor = "#17151f";       // black
const stripeColor = "#ffc933";     // gold
const playerSpeed = 11;    // how fast the hero runs
const jumpPower = 12;      // how high he jumps
const gravity = 24;        // how hard the world pulls him down
const swingPower = 17;     // how hard the arrow keys push a swing
const letGoBoost = 8;      // extra lift when he lets go of a balloon
const topSpeed = 34;       // the fastest he can fly
const climbSpeed = 10;     // how fast he climbs walls
const yoyoReach = 42;      // how far away a balloon can be to hook it
const bonkReach = 8;       // how far the yo-yo flies when he bonks
const startHearts = 5;
const toasterHealth = 2;   // bonks needed to beat one toaster
const toastSpeed = 12;     // how fast the toast flies

// More to play with: cities.js has the cities, characters.js has the heroes.

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw the words with this
const heroHalf = 1.1;     // half of the hero's height
const heroWide = 0.6;     // from his middle to his side
const swingRope = 13;     // the string winds in to this length, to lift him over roofs
const bonkTime = 0.35;

// In 3D every spot has THREE numbers: x (left-right), y (up-down) and z (near-far).
let state = "title"; // title, play, won or lost
let hero, toasters, toasts, crumbs;
let hearts, playTime = 0;
let endedAt = 0;     // when the last round finished
let lookAngle = 0;   // which way the camera points

let heroNumber = 0; // which hero from characters.js

function startGame() {
  const who = heroes[heroNumber];
  const roof = buildings[startBuilding];
  hero = {
    who, // this hero's name, colors and powers
    x: roof.x, y: roof.top + heroHalf, z: roof.z, speedX: 0, speedY: 0, speedZ: 0,
    facing: 0, onGround: true, climbing: false, hook: null, rope: 0, hookWait: 0,
    bonkLeft: 0, bonkHits: [], bonkX: 0, bonkY: 0, bonkZ: 1, safeTime: 0,
  };
  toasters = toasterHomes.map((home, i) => ({
    home, x: home.x, y: home.y, z: home.z, angle: i, facing: 0,
    health: toasterHealth, throwIn: 1.5 + (i % 3) * 0.5, hurtTime: 0,
  }));
  toasts = []; crumbs = [];
  hearts = startHearts + (who.extraHearts || 0);
  newHeroes = [];
  playTime = 0;
  lookAngle = 0;
  state = "play";
}

function chooseCity(number) {
  loadCity(number);
  showTitle();
}
function chooseHero(number) {
  heroNumber = (number + heroes.length) % heroes.length;
  if (isUnlocked(heroes[heroNumber])) {
    progress.hero = heroes[heroNumber].name; // remember for next time
    saveProgress();
  }
  showTitle();
}
function showTitle() {
  startGame(); // put the hero and toasters in place, so they show behind the words
  state = "title";
}
function goOn() { // Space or a tap: from the end to the title, from the title to playing
  if (state !== "title") showTitle();
  else if (isUnlocked(heroes[heroNumber])) startGame();
}
function endRound(how) {
  state = how;
  endedAt = performance.now();
}
// You might still be mashing keys when a round ends, so wait a moment.
function justEnded() {
  return performance.now() - endedAt < 700;
}

// ===== CONTROLS =====
const keyMoves = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "ahead", KeyW: "ahead", ArrowDown: "back", KeyS: "back",
  Space: "swing", KeyX: "bonk", KeyF: "bonk",
};
const holding = { left: false, right: false, ahead: false, back: false, swing: false, bonk: false };
let stick = null; // a finger on the left side: where it started and where it is now
let look = null;  // a finger or mouse that is turning the camera
let lookTilt = 0.14; // how far the camera looks down

function press(move) {
  if (holding[move]) return; // ignore a key repeating while it's held
  holding[move] = true;
  if (state !== "play") {
    if (justEnded()) return;
    if (move === "swing") goOn();
    if (state === "title") {
      if (move === "left") chooseCity(cityNumber - 1);
      if (move === "right") chooseCity(cityNumber + 1);
      if (move === "ahead") chooseHero(heroNumber - 1);
      if (move === "back") chooseHero(heroNumber + 1);
    }
    return;
  }
  if (move === "swing") {
    if (hero.onGround) { // jump first. Keep holding, and he hooks a balloon in the air.
      hero.speedY = jumpPower * (hero.who.jump || 1);
      hero.onGround = false;
      hero.hookWait = 0.25;
    } else {
      hero.hookWait = 0;
      hookBalloon();
    }
  }
  if (move === "bonk" && hero.bonkLeft <= 0) startBonk();
}
function letGo(move) {
  holding[move] = false;
  if (move === "swing" && hero && hero.hook) {
    hero.hook = null;
    if (!hero.onGround) hero.speedY += letGoBoost * (hero.who.fly || 1);
  }
}

window.addEventListener("keydown", (event) => {
  const move = keyMoves[event.code];
  if (!move) return;
  event.preventDefault();
  press(move);
});
window.addEventListener("keyup", (event) => {
  if (keyMoves[event.code]) letGo(keyMoves[event.code]);
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const move in holding) letGo(move);
  stick = look = null;
});

document.querySelectorAll("#buttons button").forEach((button) => {
  const move = button.dataset.move;
  button.addEventListener("pointerdown", (event) => { event.preventDefault(); press(move); });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(name, () => letGo(move));
  }
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});

canvas.addEventListener("pointerdown", (event) => {
  if (state !== "play") {
    if (justEnded()) return;
    const arrow = findArrow(event.clientX, event.clientY);
    if (arrow) arrow.tap();
    else goOn();
    return;
  }
  const spot = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY };
  if (event.pointerType === "touch" && event.clientX < innerWidth / 2) stick = spot;
  else look = spot;
});
window.addEventListener("pointermove", (event) => {
  if (stick && event.pointerId === stick.id) { stick.x = event.clientX; stick.y = event.clientY; }
  if (look && event.pointerId === look.id) {
    lookAngle -= (event.clientX - look.x) * 0.006;
    lookTilt = keepBetween(lookTilt + (event.clientY - look.y) * 0.004, -0.3, 1.1);
    look.x = event.clientX; look.y = event.clientY;
  }
});
for (const name of ["pointerup", "pointercancel"]) {
  window.addEventListener(name, (event) => {
    if (stick && event.pointerId === stick.id) stick = null;
    if (look && event.pointerId === look.id) look = null;
  });
}

// Turn keys or the finger stick into a direction in the city.
// "Ahead" always means away from the camera.
function readPush() {
  let side = (holding.right ? 1 : 0) - (holding.left ? 1 : 0);
  let ahead = (holding.ahead ? 1 : 0) - (holding.back ? 1 : 0);
  if (stick) {
    side = (stick.x - stick.startX) / 50;
    ahead = (stick.startY - stick.y) / 50;
  }
  const size = Math.hypot(side, ahead);
  if (size < 0.15) return { x: 0, z: 0, size: 0 };
  if (size > 1) { side /= size; ahead /= size; }
  const sin = Math.sin(lookAngle), cos = Math.cos(lookAngle);
  return { x: sin * ahead - cos * side, z: cos * ahead + sin * side, size: Math.min(1, size) };
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
function heroSpeed() {
  return Math.hypot(hero.speedX, hero.speedY, hero.speedZ);
}

// Pick the balloon closest to where Midnight Swing wants to go.
function findBalloon() {
  const push = readPush();
  const wantX = hero.x + (push.size ? push.x : Math.sin(hero.facing)) * 14;
  const wantZ = hero.z + (push.size ? push.z : Math.cos(hero.facing)) * 14;
  let best = null, bestScore = Infinity;
  for (const balloon of balloons) {
    if (balloon.y < hero.y + 4 || distance(hero, balloon) > yoyoReach) continue;
    let score = Math.hypot(balloon.x - wantX, balloon.z - wantZ);
    if (score > bestScore) continue;
    if (wallBetween(hero, balloon)) score += 40; // a string can't go through a building
    if (score < bestScore) { best = balloon; bestScore = score; }
  }
  return bestScore < 40 ? best : null;
}
function hookBalloon() {
  hero.hook = findBalloon();
  if (hero.hook) hero.rope = distance(hero, hero.hook);
}

function moveHero(seconds) {
  const push = readPush();
  hero.hookWait -= seconds;
  if (holding.swing && !hero.hook && !hero.onGround && !hero.climbing && hero.hookWait <= 0) hookBalloon();

  const runSpeed = playerSpeed * (hero.who.run || 1);
  if (hero.hook) {
    hero.speedX += push.x * swingPower * seconds;
    hero.speedZ += push.z * swingPower * seconds;
  } else if (hero.onGround) {
    const quick = Math.min(1, seconds * 12); // speed up and stop smoothly
    hero.speedX += (push.x * runSpeed - hero.speedX) * quick;
    hero.speedZ += (push.z * runSpeed - hero.speedZ) * quick;
  } else if (push.size && hero.speedX * push.x + hero.speedZ * push.z < runSpeed) {
    // In the air you can steer, but a fast swing keeps its speed.
    hero.speedX += push.x * 22 * seconds;
    hero.speedZ += push.z * 22 * seconds;
  }
  hero.speedY -= gravity * city.gravity * seconds;
  const tooFast = heroSpeed() / topSpeed;
  if (tooFast > 1) { hero.speedX /= tooFast; hero.speedY /= tooFast; hero.speedZ /= tooFast; }

  const oldFeet = hero.y - heroHalf;
  hero.x += hero.speedX * seconds;
  hero.y += hero.speedY * seconds;
  hero.z += hero.speedZ * seconds;
  if (hero.hook) pullString(seconds);
  hitCity(oldFeet, push);
  turnHero(push, seconds);
}

// The string can't stretch. If the hero is too far away, pull him back
// and remove only the part of his speed that points away from the balloon.
function pullString(seconds) {
  if (hero.rope > swingRope) hero.rope = Math.max(swingRope, hero.rope - 20 * seconds);
  const far = distance(hero, hero.hook);
  if (far <= hero.rope) return;
  const awayX = (hero.x - hero.hook.x) / far;
  const awayY = (hero.y - hero.hook.y) / far;
  const awayZ = (hero.z - hero.hook.z) / far;
  hero.x = hero.hook.x + awayX * hero.rope;
  hero.y = hero.hook.y + awayY * hero.rope;
  hero.z = hero.hook.z + awayZ * hero.rope;
  const awaySpeed = hero.speedX * awayX + hero.speedY * awayY + hero.speedZ * awayZ;
  if (awaySpeed > 0) {
    hero.speedX -= awaySpeed * awayX;
    hero.speedY -= awaySpeed * awayY;
    hero.speedZ -= awaySpeed * awayZ;
  }
}

function landOn(height) {
  hero.y = height + heroHalf;
  hero.speedY = Math.max(0, hero.speedY);
  hero.onGround = true;
}

function hitCity(oldFeet, push) {
  hero.onGround = false;
  hero.climbing = false;
  for (const building of buildings) {
    const wideX = building.width / 2 + heroWide, wideZ = building.deep / 2 + heroWide;
    const fromX = hero.x - building.x, fromZ = hero.z - building.z;
    if (Math.abs(fromX) >= wideX || Math.abs(fromZ) >= wideZ) continue;
    if (hero.y - heroHalf > building.top) continue;
    if (oldFeet >= building.top - 0.6) { landOn(building.top); continue; } // came from above

    // Hit a wall: slide out through the closest side.
    let intoWall;
    if (wideX - Math.abs(fromX) < wideZ - Math.abs(fromZ)) {
      const side = Math.sign(fromX) || 1;
      hero.x = building.x + side * wideX;
      hero.speedX = 0;
      intoWall = -side * push.x;
    } else {
      const side = Math.sign(fromZ) || 1;
      hero.z = building.z + side * wideZ;
      hero.speedZ = 0;
      intoWall = -side * push.z;
    }
    if (intoWall > (hero.hook ? 0.6 : 0.3)) { // keep pushing toward a wall to climb it
      hero.hook = null;
      hero.climbing = true;
      hero.speedY = Math.max(hero.speedY, climbSpeed * (hero.who.climb || 1));
    }
  }
  if (hero.y - heroHalf <= 0) landOn(0);
  hero.x = keepBetween(hero.x, -cityEdge, cityEdge);
  hero.z = keepBetween(hero.z, -cityEdge, cityEdge);
}

function turnHero(push, seconds) {
  if (!push.size) return;
  const want = Math.atan2(push.x, push.z);
  hero.facing += Math.atan2(Math.sin(want - hero.facing), Math.cos(want - hero.facing)) * Math.min(1, seconds * 12);
  // The camera slowly swings around behind him, unless you are turning it yourself.
  if (!look) lookAngle += Math.sin(want - lookAngle) * 1.7 * seconds;
}

function hurtHero(from) {
  if (hero.safeTime > 0) return;
  const far = Math.hypot(hero.x - from.x, hero.z - from.z) || 1;
  hero.hook = null;
  hero.hookWait = 0.5;
  hero.onGround = false;
  hero.speedX = (hero.x - from.x) / far * 9;
  hero.speedZ = (hero.z - from.z) / far * 9;
  hero.speedY = 8;
  hero.safeTime = 1.5; // a moment when nothing can hurt him
  hearts--;
  if (hearts <= 0) endRound("lost");
}

// ===== FIGHTING =====
function closestToaster() {
  let best = null;
  for (const toaster of toasters) {
    if (!best || distance(toaster, hero) < distance(best, hero)) best = toaster;
  }
  return best;
}
function heroReach() { return bonkReach * (hero.who.reach || 1); }
function startBonk() {
  hero.bonkLeft = bonkTime;
  hero.bonkHits = [];
  hero.bonkX = Math.sin(hero.facing); hero.bonkY = 0; hero.bonkZ = Math.cos(hero.facing);
  // Aiming in 3D is tricky, so the yo-yo helps by flying at a close toaster.
  const target = closestToaster();
  const far = target ? distance(target, hero) : Infinity;
  if (far > heroReach() + 1.5) return;
  hero.bonkX = (target.x - hero.x) / far;
  hero.bonkY = (target.y - hero.y) / far;
  hero.bonkZ = (target.z - hero.z) / far;
  hero.facing = Math.atan2(hero.bonkX, hero.bonkZ);
}
function yoyoSpot() { // the yo-yo goes out, then comes back
  const out = heroReach() * Math.sin((1 - hero.bonkLeft / bonkTime) * Math.PI);
  return { x: hero.x + hero.bonkX * out, y: hero.y + 0.3 + hero.bonkY * out, z: hero.z + hero.bonkZ * out };
}

function moveToasters(seconds) {
  for (const toaster of toasters) {
    const far = distance(toaster, hero);
    toaster.hurtTime -= seconds;
    toaster.angle += seconds * 0.5;
    toaster.x = toaster.home.x + Math.cos(toaster.angle) * 3; // march in a circle
    toaster.z = toaster.home.z + Math.sin(toaster.angle) * 3;
    toaster.facing = far < 26 ? Math.atan2(hero.x - toaster.x, hero.z - toaster.z) : -toaster.angle;

    if (far < 26) toaster.throwIn -= seconds;
    if (toaster.throwIn <= 0) {
      toaster.throwIn = 2.4;
      toasts.push({
        x: toaster.x, y: toaster.y + 1, z: toaster.z, life: 2.5,
        speedX: (hero.x - toaster.x) / far * toastSpeed,
        speedY: (hero.y - toaster.y - 1) / far * toastSpeed,
        speedZ: (hero.z - toaster.z) / far * toastSpeed,
      });
    }

    const isYoyoHit = hero.bonkLeft > 0 && !hero.bonkHits.includes(toaster) && distance(yoyoSpot(), toaster) < 2;
    const isSwingKick = !hero.onGround && !hero.climbing && heroSpeed() > 14;
    if (isYoyoHit) {
      hero.bonkHits.push(toaster); // one bonk only counts once
      hitToaster(toaster, hero.who.bonk || 1);
    } else if (far < 2.6 && isSwingKick) {
      hitToaster(toaster, toasterHealth);
    } else if (far < 1.8 && toaster.hurtTime <= 0) {
      hurtHero(toaster);
    }
  }
  toasters = toasters.filter((toaster) => toaster.health > 0);
  if (toasters.length === 0 && state === "play") {
    countCity();
    endRound("won");
  }
}
function hitToaster(toaster, power) {
  toaster.health -= power;
  toaster.hurtTime = 0.4;
  if (toaster.health <= 0) countToaster();
  const count = toaster.health <= 0 ? 24 : 8;
  for (let i = 0; i < count; i++) {
    crumbs.push({
      x: toaster.x, y: toaster.y, z: toaster.z, life: 0.9,
      speedX: Math.random() * 14 - 7, speedY: Math.random() * 11, speedZ: Math.random() * 14 - 7,
    });
  }
}

function moveToast(seconds) {
  for (const toast of toasts) {
    toast.x += toast.speedX * seconds;
    toast.y += toast.speedY * seconds;
    toast.z += toast.speedZ * seconds;
    toast.life -= seconds;
    if (hero.bonkLeft > 0 && distance(yoyoSpot(), toast) < 1.6) toast.life = 0; // bonk it away!
    else if (distance(hero, toast) < 1.2) { toast.life = 0; hurtHero(toast); }
    else if (insideBuilding(toast)) toast.life = 0;
  }
  toasts = toasts.filter((toast) => toast.life > 0);
}

function update(seconds) {
  if (state !== "play") return;
  playTime += seconds;
  hero.bonkLeft -= seconds;
  hero.safeTime -= seconds;
  moveHero(seconds);
  moveToasters(seconds);
  moveToast(seconds);
  for (const crumb of crumbs) {
    crumb.x += crumb.speedX * seconds;
    crumb.y += crumb.speedY * seconds;
    crumb.z += crumb.speedZ * seconds;
    crumb.speedY -= 22 * seconds;
    crumb.life -= seconds;
  }
  crumbs = crumbs.filter((crumb) => crumb.life > 0);
}
