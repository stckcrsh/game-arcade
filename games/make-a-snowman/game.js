// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = true;     // 🎄 snow, tree lights and presents! Set to false after Christmas
const playerSpeed = 300;    // how fast the snowball steers left and right
const rollSpeed = 220;      // how fast the hill goes by
const hillLength = 4000;    // how long one roll down the hill is
const hillSteepness = 0.3;  // 0 is flat, 1 is super steep
const startSize = 12;       // how big a new snowball starts
const growPerSecond = 3;    // the ball grows a little just from rolling
const powderGrow = 6;       // extra size from a fresh powder patch
const rockShrink = 10;      // how much size a rock knocks off
const ballsInSnowman = 3;   // bottom, middle and head
const skyColor = christmas ? "#7f9fd0" : "#bcd7f0"; // a darker winter evening at Christmas
const snowColor = "#f4f9ff";
const ballColor = "#ffffff";

// ===== SETUP =====
// There are two canvases: "world" for 3D at the back, "game" for words on top.
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw words with this
setUp3D();

// The game keeps track of things in flat "pixel" spots, like a map.
// pixelsPerStep turns those spots into 3D steps when we draw.
const pixelsPerStep = 40;

// mode is "rolling" (going down the hill), "between" (ball done) or "finished"
let mode = "rolling";
let ball = { x: canvas.width / 2, y: 120, size: startSize, spin: 0 };
let distance = 0;          // how far down the hill we are
let things = [];           // powder patches, rocks and trees on the hill
let snowmanBalls = [];     // sizes of the balls we have made so far
let message = "";
let showTime = 0;          // makes the camera circle around the snowman
let finalScore = null;     // the score of the snowman you just finished
let coinsEarned = 0;

// Put powder patches and rocks all the way down the hill, and trees along the sides.
function makeHill() {
  things = [];
  for (let y = 400; y < hillLength * speedBoost(); y += 70) {
    const isRock = Math.random() < 0.35;
    things.push({
      x: 40 + Math.random() * (canvas.width - 80),
      y: y,
      size: isRock ? 18 : 26,
      kind: isRock ? "rock" : "powder",
      used: false,
    });
  }
  for (let y = 0; y < hillLength * speedBoost() + 2000; y += 120) {
    things.push({ x: -80 - Math.random() * 300, y: y, size: 0, kind: "tree", used: false });
    things.push({ x: canvas.width + 80 + Math.random() * 300, y: y, size: 0, kind: "tree", used: false });
  }
}

function startRoll() {
  ball = { x: canvas.width / 2, y: 120, size: startSize, spin: 0 };
  distance = 0;
  makeHill();
  mode = "rolling";
}

function newSnowman() {
  snowmanBalls = [];
  startRoll();
}

// ===== CONTROLS =====
const keysDown = {};
let touchSpot = null; // where a finger or mouse is pressing

window.addEventListener("keydown", (event) => {
  keysDown[event.key] = true;
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll the page
  if (event.key === " " || event.key === "Enter") nextStep();
  if ((event.key === "s" || event.key === "S") && mode === "finished") toggleShop();
  if ((event.key === "u" || event.key === "U") && mode === "finished") toggleUpgrades();
});
window.addEventListener("keyup", (event) => {
  keysDown[event.key] = false;
});
// If you click away from the game, let go of everything.
window.addEventListener("blur", () => {
  for (const key in keysDown) keysDown[key] = false;
  touchSpot = null;
});

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}
canvas.addEventListener("pointerdown", (event) => {
  // While the shop is open, taps put decorations on the snowman.
  if (shopOpen) {
    decorateTap(findSpot(event));
    return;
  }
  touchSpot = findSpot(event);
  nextStep();
});
canvas.addEventListener("pointermove", (event) => { if (touchSpot) touchSpot = findSpot(event); });
window.addEventListener("pointerup", () => { touchSpot = null; });
window.addEventListener("pointercancel", () => { touchSpot = null; });

// Space or a tap moves on when a ball is done.
function nextStep() {
  if (shopOpen || upgradesOpen) return; // don't start rolling while you're shopping
  if (mode === "between") startRoll();
  else if (mode === "finished") newSnowman();
}

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function update(seconds) {
  showTime += seconds;
  if (mode !== "rolling") return;

  // Steer left and right.
  const step = playerSpeed * speedBoost() * seconds; // steer faster when you roll faster
  if (keysDown.ArrowLeft) ball.x -= step;
  if (keysDown.ArrowRight) ball.x += step;
  if (touchSpot) ball.x += keepBetween(touchSpot.x - ball.x, -step, step);
  ball.x = keepBetween(ball.x, ball.size, canvas.width - ball.size);

  // Roll down the hill. The ball grows just by rolling.
  const rollStep = rollSpeed * speedBoost() * seconds;
  distance += rollStep;
  ball.spin += rollStep / ball.size;
  ball.size += growPerSecond * seconds;

  checkBumps();

  if (distance >= hillLength * speedBoost()) finishBall();
}

// Did the ball touch a powder patch or a rock?
function checkBumps() {
  for (const thing of things) {
    if (thing.used || thing.kind === "tree") continue;
    const screenY = thing.y - distance;
    const gap = Math.hypot(thing.x - ball.x, screenY - ball.y);
    if (gap < thing.size + ball.size) {
      thing.used = true;
      if (thing.kind === "powder") ball.size += powderGrow;
      else ball.size = Math.max(startSize, ball.size - rockShrink);
    }
  }
}

function finishBall() {
  snowmanBalls.push(Math.round(ball.size));
  showTime = 0;
  if (snowmanBalls.length < ballsInSnowman) {
    mode = "between";
    message = "Nice ball! Size " + Math.round(ball.size) + ". Tap or press Space for the next one.";
  } else {
    mode = "finished";
    finalScore = scoreSnowman();
    coinsEarned = earnCoins(finalScore.points + finalScore.bonus + finalScore.style);
  }
}

// ===== SCORE =====
// Bigger balls = more points. A snowman whose balls get smaller going up
// stands nicely, so it gets a bonus. Toppings from the shop add style points.
function scoreSnowman() {
  let points = 0;
  for (const size of snowmanBalls) points += size;
  let stacksWell = true;
  for (let i = 1; i < snowmanBalls.length; i++) {
    if (snowmanBalls[i] >= snowmanBalls[i - 1]) stacksWell = false;
  }
  return { points: points, bonus: stacksWell ? 50 : 0, style: styleCount() * styleBonus };
}

// ===== DRAW 3D: the hill =====
// The hill tilts down as it goes away from you, so things far ahead sit lower.
function groundHeight(z) {
  return hillSteepness * z;
}

// Stand on the sloped ground at x, z (so flat things lie flat on the hill).
function standOnHill(x, z) {
  move3D(x, groundHeight(z), z);
  turnX(-Math.atan(hillSteepness));
}

function drawTree(x, z) {
  save3D();
  if (mode === "rolling") standOnHill(x, z);
  else move3D(x, 0, z); // the bottom of the hill is flat
  shape3D("box", 0, 0.5, 0, 0.4, 1, 0.4, "#6b4226");
  shape3D("cone", 0, 1, 0, 1.4, 3, 1.4, "#2f6b3a");
  shape3D("cone", 0, 2.6, 0, 1, 2.2, 1, "#3c8248");
  if (christmas) decorateTree(x + z);
  restore3D();
}

function drawRollingBall(x, r) {
  save3D();
  move3D(x, r, 0);
  turnX(-ball.spin); // tip forward, so it looks like it's rolling down
  shape3D("ball", 0, 0, 0, r, r, r, ballColor);
  // A few lumps of snow stuck on it, so you can see it turn.
  shape3D("ball", 0, r * 0.85, 0, r * 0.3, r * 0.3, r * 0.3, "#dbe8f5");
  shape3D("ball", r * 0.6, 0, r * 0.6, r * 0.3, r * 0.3, r * 0.3, "#dbe8f5");
  shape3D("ball", -r * 0.6, -r * 0.5, -r * 0.4, r * 0.3, r * 0.3, r * 0.3, "#dbe8f5");
  restore3D();
}

function drawHill3D() {
  const r = ball.size / pixelsPerStep;
  const bx = (ball.x - canvas.width / 2) / pixelsPerStep;
  // The camera floats behind and above the ball, looking down the hill.
  startFrame([bx * 0.6, 2.5 + r * 2.5, 5.5 + r * 3], [bx * 0.8, -1.5, -8], skyColor);

  save3D();
  standOnHill(0, 0);
  shape3D("box", 0, -0.1, -40, 80, 0.2, 160, snowColor);
  restore3D();

  for (const thing of things) {
    if (thing.used) continue;
    const ahead = (thing.y - distance - ball.y) / pixelsPerStep;
    if (ahead < -8 || ahead > 75) continue; // too far to see
    const x = (thing.x - canvas.width / 2) / pixelsPerStep;
    const z = -ahead;
    const size = thing.size / pixelsPerStep;
    if (thing.kind === "tree") {
      drawTree(x, z);
    } else if (thing.kind === "rock") {
      save3D();
      standOnHill(x, z);
      shape3D("ball", 0, size * 0.3, 0, size, size * 0.7, size, "#7a7f87");
      restore3D();
    } else {
      save3D();
      standOnHill(x, z);
      shape3D("disc", 0, 0.03, 0, size, 1, size, "#7cc4ff");
      shape3D("ball", 0, 0, 0, size * 0.7, size * 0.35, size * 0.7, "#e6f4ff"); // a fluffy pile
      // Sparkles bob up and down.
      const bob = Math.sin(showTime * 4 + thing.y) * 0.1;
      shape3D("ball", 0, 0.35 + bob, 0, 0.1, 0.1, 0.1, "#ffffff", 1);
      shape3D("ball", size * 0.5, 0.25 - bob, size * 0.3, 0.07, 0.07, 0.07, "#ffffff", 1);
      restore3D();
    }
  }

  drawRollingBall(bx, r);
  finishFrame();
}

// ===== DRAW 3D: the snowman at the bottom =====
function drawSnowman3D() {
  // Work out where each ball goes, stacked from the bottom up.
  const places = [];
  snowmanPlaces = places; // toppings.js needs these to stick decorations on
  let top = 0;
  for (const size of snowmanBalls) {
    const r = size / pixelsPerStep;
    const y = places.length === 0 ? r : top + r * 0.75; // balls squish together a bit
    places.push({ y: y, r: r });
    top = y + r;
  }

  // The camera slowly walks around the snowman.
  const distanceAway = top * 2.2 + 4;
  // It holds still while you decorate, so your taps land in the right spot.
  const angle = shopOpen ? 0 : Math.sin(showTime * 0.5) * 0.7;
  // With the shop open, slide the camera over so the snowman shows on the left.
  const slide = shopOpen || upgradesOpen ? distanceAway * 0.3 : 0;
  startFrame([Math.sin(angle) * distanceAway + slide, top * 0.6 + 1, Math.cos(angle) * distanceAway], [slide, top * 0.62, 0], skyColor);

  shape3D("disc", 0, 0, 0, 30, 1, 30, snowColor);
  for (let i = -2; i <= 2; i++) drawTree(i * 5, -14 - Math.abs(i) * 2);
  if (christmas) drawPresentsAround(Math.max(2.5, (places[0] ? places[0].r : 1) + 1.5));

  for (const place of places) {
    shape3D("ball", 0, place.y, 0, place.r, place.r, place.r, ballColor);
  }

  if (mode === "finished" && places.length > 0) {
    const head = places[places.length - 1];
    const r = head.r;
    shape3D("ball", -r * 0.35, head.y + r * 0.25, r * 0.85, r * 0.1, r * 0.1, r * 0.1, "#111111");
    shape3D("ball", r * 0.35, head.y + r * 0.25, r * 0.85, r * 0.1, r * 0.1, r * 0.1, "#111111");
    // Carrot nose: a cone tipped over to point at you.
    save3D();
    move3D(0, head.y, r * 0.9);
    turnX(Math.PI / 2);
    shape3D("cone", 0, 0, 0, r * 0.15, r * 0.9, r * 0.15, "#ff8c1a");
    restore3D();
    // Coal buttons on the middle ball.
    if (places.length >= 2) {
      const middle = places[places.length - 2];
      for (const up of [-0.35, 0, 0.35]) {
        const bump = Math.sqrt(1 - up * up) * middle.r;
        shape3D("ball", 0, middle.y + up * middle.r, bump, 0.08, 0.08, 0.08, "#111111");
      }
    }
    drawToppings();
    if (christmas) drawChristmasTopHat(head);
  }
  finishFrame();
}

// ===== DRAW WORDS: on the top canvas =====
// A see-through white box behind words, so they're easy to read.
function wordBox(y, height) {
  pen.fillStyle = "rgba(255, 255, 255, 0.7)";
  pen.fillRect(0, y, canvas.width, height);
  pen.fillStyle = "#234";
}

// A tiny flat snowman in the corner shows the balls you've made so far.
function drawMiniSnowman() {
  let y = canvas.height - 20;
  for (const size of snowmanBalls) {
    const r = size * 0.5;
    pen.fillStyle = "white";
    pen.strokeStyle = "#89a";
    pen.beginPath();
    pen.arc(canvas.width - 60, y - r, r, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    y -= r * 1.8;
  }
}

function drawWords() {
  pen.clearRect(0, 0, canvas.width, canvas.height);
  if (christmas) drawSnowfall();
  pen.font = "20px system-ui, sans-serif";

  if (mode === "rolling") {
    wordBox(0, 66);
    pen.textAlign = "left";
    pen.fillText("Ball " + (snowmanBalls.length + 1) + " of " + ballsInSnowman + "   Size: " + Math.round(ball.size), 12, 28);
    const left = Math.max(0, Math.ceil((hillLength * speedBoost() - distance) / (rollSpeed * speedBoost())));
    pen.fillText("Bottom of the hill in " + left + "s", 12, 54);
    pen.textAlign = "right";
    pen.fillText("🪙 " + coins, canvas.width - 12, 28);
    drawMiniSnowman();
  }
  pen.textAlign = "center";
  if (mode === "between") {
    wordBox(0, 60);
    pen.fillText(message, canvas.width / 2, 38);
  }
  if (mode === "finished" && !shopOpen && !upgradesOpen) {
    wordBox(0, 132);
    const score = finalScore;
    pen.font = "28px system-ui, sans-serif";
    pen.fillText("Your snowman scored " + (score.points + score.bonus + score.style) + " points!", canvas.width / 2, 36);
    pen.font = "18px system-ui, sans-serif";
    let bonusText = score.bonus > 0 ? "Stacks perfectly! +" + score.bonus + " bonus" : "Tip: make each ball smaller than the one under it for a bonus";
    if (score.style > 0) bonusText += "   Style +" + score.style;
    pen.fillText(bonusText, canvas.width / 2, 64);
    pen.fillText("You earned 🪙 " + coinsEarned + " coins! You have 🪙 " + coins + ".", canvas.width / 2, 90);
    pen.fillText("Tap or press Space to build another. S = shop, U = upgrades.", canvas.width / 2, 116);
  }
}

function draw() {
  if (mode === "rolling") drawHill3D();
  else drawSnowman3D();
  drawWords();
  shopButton.hidden = mode !== "finished"; // the shop opens when your snowman is done
  upgradesButton.hidden = mode !== "finished";
}

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = keepBetween((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
if (christmas) document.querySelector("h1").textContent = "🎄 Make a Snowman 🎅";
newSnowman();
requestAnimationFrame(gameLoop);
