// ===== SETTINGS: change these numbers and see what happens! =====
const runSpeed = 250;     // how fast the clouds slide by, each second
const jumpPower = 650;    // how hard the unicorn jumps up
const gravity = 1600;     // how fast the unicorn falls back down
const smallestGap = 60;   // the smallest space between clouds
const biggestGap = 180;   // the biggest space between clouds
const unicornColor = "white";
const maneColor = "hotpink";
const skyTop = "#7ec8ff";
const skyBottom = "#ffd1f0";

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const unicornWidth = 60;
const unicornHeight = 40;
const cloudHeight = 30;

let unicorn, clouds, score, isOver;

// Start (or restart) the game.
function startGame() {
  // The unicorn stays in one spot sideways. The clouds move, so it looks like it runs.
  unicorn = { x: 150, y: 300, speedY: 0, onCloud: false, legTime: 0 };
  // A long first cloud so you don't fall right away.
  clouds = [{ x: 0, y: 380, width: 500 }];
  score = 0;
  isOver = false;
}
startGame();

// Make a new cloud after the last one, with a gap in between.
function addCloud() {
  const last = clouds[clouds.length - 1];
  const gap = smallestGap + Math.random() * (biggestGap - smallestGap);
  // The new cloud can be a bit higher or lower than the last one.
  let y = last.y + (Math.random() * 160 - 80);
  y = keepBetween(y, 220, 440);
  const width = 120 + Math.random() * 160;
  clouds.push({ x: last.x + last.width + gap, y: y, width: width });
}

// ===== CONTROLS =====
// Space, Up arrow, W, a click or a tap all make you jump.
function pressJump() {
  if (isOver) {
    startGame();
    return;
  }
  if (unicorn.onCloud) {
    unicorn.speedY = -jumpPower; // minus means up on the screen
    unicorn.onCloud = false;
  }
}

window.addEventListener("keydown", (event) => {
  if (event.key === " " || event.key === "ArrowUp" || event.key === "w") {
    event.preventDefault(); // don't scroll the page
    if (!event.repeat) pressJump();
  }
});
canvas.addEventListener("pointerdown", pressJump);

// ===== UPDATE: move things =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}

function update(seconds) {
  if (isOver) return;

  // Slide every cloud to the left.
  for (const cloud of clouds) cloud.x -= runSpeed * seconds;
  // Throw away clouds that went off the left side, and add new ones on the right.
  clouds = clouds.filter((cloud) => cloud.x + cloud.width > -50);
  while (clouds[clouds.length - 1].x < canvas.width + 200) addCloud();

  // Gravity pulls the unicorn down a little more every moment.
  const oldFeet = unicorn.y + unicornHeight / 2;
  unicorn.speedY += gravity * seconds;
  unicorn.y += unicorn.speedY * seconds;
  const feet = unicorn.y + unicornHeight / 2;

  // Land on a cloud if your feet just passed its top while falling.
  unicorn.onCloud = false;
  for (const cloud of clouds) {
    const isAbove = unicorn.x + unicornWidth / 3 > cloud.x && unicorn.x - unicornWidth / 3 < cloud.x + cloud.width;
    if (isAbove && unicorn.speedY >= 0 && oldFeet <= cloud.y && feet >= cloud.y) {
      unicorn.y = cloud.y - unicornHeight / 2;
      unicorn.speedY = 0;
      unicorn.onCloud = true;
    }
  }

  if (unicorn.onCloud) unicorn.legTime += seconds;
  score += runSpeed * seconds / 10;

  // Fell off the bottom? Game over.
  if (unicorn.y > canvas.height + 50) isOver = true;
}

// ===== DRAW: show things =====
function drawSky() {
  const sky = pen.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(1, skyBottom);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, canvas.width, canvas.height);
}

function drawCloud(cloud) {
  pen.fillStyle = "white";
  // A cloud is a flat box with round puffs on top.
  pen.beginPath();
  pen.roundRect(cloud.x, cloud.y, cloud.width, cloudHeight, 15);
  pen.fill();
  for (let puffX = cloud.x + 20; puffX < cloud.x + cloud.width - 10; puffX += 35) {
    pen.beginPath();
    pen.arc(puffX, cloud.y + 8, 18, 0, Math.PI * 2);
    pen.fill();
  }
}

function drawUnicorn() {
  const x = unicorn.x;
  const y = unicorn.y;

  // Legs swing back and forth while running.
  const swing = unicorn.onCloud ? Math.sin(unicorn.legTime * 20) * 6 : 4;
  pen.fillStyle = unicornColor;
  pen.fillRect(x - 22 + swing, y + 5, 8, 15);
  pen.fillRect(x + 14 - swing, y + 5, 8, 15);

  // Body
  pen.beginPath();
  pen.ellipse(x, y, 30, 16, 0, 0, Math.PI * 2);
  pen.fill();

  // Head
  pen.beginPath();
  pen.ellipse(x + 30, y - 18, 14, 11, -0.4, 0, Math.PI * 2);
  pen.fill();

  // Golden horn
  pen.fillStyle = "gold";
  pen.beginPath();
  pen.moveTo(x + 32, y - 28);
  pen.lineTo(x + 50, y - 48);
  pen.lineTo(x + 40, y - 26);
  pen.fill();

  // Mane and tail
  pen.fillStyle = maneColor;
  pen.beginPath();
  pen.ellipse(x + 18, y - 22, 6, 12, -0.6, 0, Math.PI * 2);
  pen.fill();
  pen.beginPath();
  pen.ellipse(x - 34, y - 4, 7, 14, 0.5, 0, Math.PI * 2);
  pen.fill();

  // Eye
  pen.fillStyle = "black";
  pen.beginPath();
  pen.arc(x + 34, y - 20, 2.5, 0, Math.PI * 2);
  pen.fill();
}

function drawWords() {
  pen.fillStyle = "purple";
  pen.font = "bold 28px system-ui";
  pen.textAlign = "left";
  pen.fillText("Score: " + Math.floor(score), 20, 40);

  if (isOver) {
    pen.textAlign = "center";
    pen.font = "bold 56px system-ui";
    pen.fillText("Oh no, you fell!", canvas.width / 2, 200);
    pen.font = "bold 26px system-ui";
    pen.fillText("Press Space or tap to run again", canvas.width / 2, 250);
  }
}

function draw() {
  drawSky();
  for (const cloud of clouds) drawCloud(cloud);
  drawUnicorn();
  drawWords();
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
requestAnimationFrame(gameLoop);
