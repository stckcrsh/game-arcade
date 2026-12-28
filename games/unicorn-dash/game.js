// ===== SETTINGS: change these numbers and see what happens! =====
const runSpeed = 250;     // how fast the clouds slide by, each second
const jumpPower = 650;    // how hard the unicorn jumps up
const jumpsAllowed = 2;   // jumps before you must land again (2 = double jump)
const gravity = 1600;     // how fast the unicorn falls back down
const smallestGap = 60;   // the smallest space between clouds
const biggestGap = 180;   // the biggest space between clouds
const rainbowChance = 0.2;  // how often a rainbow slide appears (0 = never, 1 = always)
const rainbowSpeed = 500;   // how fast you zoom while sliding on a rainbow
const cannonChance = 0.25;  // how often a cloud gets a rainbow cannon
const cannonPower = 1100;   // how high the cannon shoots you
const cannonFlySpeed = 600; // how fast you fly forward after the cannon
const unicornColor = "white";
const hoofColor = "#b48cff";
const hornColor = "gold";
// The mane and tail use all of these colors, like a rainbow.
const maneColors = ["hotpink", "orange", "yellow", "limegreen", "deepskyblue", "mediumpurple"];
// ===== CHRISTMAS! =====
const christmas = false;     // 🎄 true = snowy night, Santa hat, lights and candy cane cannons!
// The ? picks one of two things: the first if christmas is true, the second if it is false.
const skyTop = christmas ? "#0b1d4a" : "#7ec8ff"; // dark winter night, or sunny blue
const skyBottom = christmas ? "#5b3f8f" : "#ffd1f0";
const snowAmount = 120;      // how many snowflakes fall at once
const hatColor = "red";      // the unicorn's Santa hat
const lightColors = ["red", "limegreen", "gold", "deepskyblue", "hotpink"]; // Christmas lights on the clouds
const textColor = christmas ? "white" : "purple";

// ===== PRACTICE RUN: the tutorial! =====
// Your first run starts with these clouds, in order. After that, clouds are random.
// gap = space before the cloud, y = how far down it is, sign = words above it.
const practiceClouds = [
  { gap: 120, y: 380, width: 300, sign: "Big gap! Jump, then tap again in the air to DOUBLE JUMP!" },
  { gap: 280, y: 350, width: 300, sign: "A rainbow! Land on it and slide! 🌈" },
  { gap: 380, y: 360, width: 320, rainbow: true, cannon: true, sign: "Run into the cannon to blast off! 💥" },
  { gap: 60, y: 400, width: 1100, finish: true, sign: "Practice done! Now run as far as you can! ⭐" },
];
let practiceDone = false; // true after you reach the last practice cloud
let practiceLeft = [];    // practice clouds not made yet

// ===== SETUP =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const unicornWidth = 60;
const unicornHeight = 40;
const cloudHeight = 30;

// The colors of a real rainbow, from the top band to the bottom band.
const rainbowColors = ["red", "orange", "yellow", "limegreen", "dodgerblue", "purple"];

let unicorn, clouds, rainbows, score, isOver, sparkles;

// Snowflakes are made once and keep falling forever, even after you fall.
const snowflakes = [];
for (let i = 0; christmas && i < snowAmount; i++) {
  snowflakes.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: 1 + Math.random() * 3,
    fallSpeed: 30 + Math.random() * 50,
  });
}

// Start (or restart) the game.
function startGame() {
  // The unicorn stays in one spot sideways. The clouds move, so it looks like it runs.
  unicorn = {
    x: 150, y: 300, speedY: 0, legTime: 0, jumpsLeft: jumpsAllowed,
    onCloud: false, onRainbow: false,
    isFlying: false, // true after a cannon shot, until you land
  };
  sparkles = [];
  rainbows = [];
  // A long first cloud so you don't fall right away.
  clouds = [{ x: 0, y: 380, width: 500 }];
  // Until you finish the practice run, every run starts with it.
  practiceLeft = practiceDone ? [] : [...practiceClouds];
  if (!practiceDone) clouds[0].sign = "Tap or press Space to jump!";
  score = 0;
  isOver = false;
}
startGame();

// Make a new cloud after the last one, with a gap in between.
// Sometimes a rainbow bridges the gap, and sometimes the cloud gets a cannon.
function addCloud() {
  if (practiceLeft.length > 0) return addPracticeCloud(practiceLeft.shift());
  const last = clouds[clouds.length - 1];
  const makeRainbow = Math.random() < rainbowChance;
  let gap = smallestGap + Math.random() * (biggestGap - smallestGap);
  if (makeRainbow) gap = 300 + Math.random() * 150; // rainbows cross big gaps
  // The new cloud can be a bit higher or lower than the last one.
  let y = last.y + (Math.random() * 160 - 80);
  y = keepBetween(y, 220, 440);
  const width = 120 + Math.random() * 160;
  const cloud = { x: last.x + last.width + gap, y: y, width: width, cannon: null };

  if (makeRainbow) {
    // The rainbow starts on the last cloud and ends on the new one.
    rainbows.push({
      startX: last.x + last.width - 20, startY: last.y,
      endX: cloud.x + 20, endY: cloud.y,
      height: 100 + Math.random() * 60, // how tall the arch is
    });
  } else if (Math.random() < cannonChance && width > 180) {
    cloud.cannon = { used: false };
  }
  clouds.push(cloud);
}

// A practice cloud is planned ahead, not random, so every new player gets the same lessons.
function addPracticeCloud(plan) {
  const last = clouds[clouds.length - 1];
  const cloud = {
    x: last.x + last.width + plan.gap, y: plan.y, width: plan.width,
    cannon: plan.cannon ? { used: false } : null, sign: plan.sign, finish: plan.finish,
  };
  if (plan.rainbow) {
    rainbows.push({ startX: last.x + last.width - 20, startY: last.y, endX: cloud.x + 20, endY: cloud.y, height: 130 });
  }
  clouds.push(cloud);
}

// Where is the top of a rainbow at this spot? Gives null if the spot isn't over it.
function rainbowTopAt(rainbow, x) {
  const along = (x - rainbow.startX) / (rainbow.endX - rainbow.startX); // 0 at start, 1 at end
  if (along < 0 || along > 1) return null;
  // A straight line from start to end, lifted up into an arch by Math.sin.
  const straightY = rainbow.startY + (rainbow.endY - rainbow.startY) * along;
  return straightY - rainbow.height * Math.sin(Math.PI * along);
}

// The cannon sits near the right end of its cloud.
function cannonX(cloud) {
  return cloud.x + cloud.width - 50;
}

// ===== CONTROLS =====
// Space, Up arrow, W, a click or a tap all make you jump.
function pressJump() {
  if (isOver) {
    startGame();
    return;
  }
  // You can jump if you still have jumps left. Landing gives them all back.
  if (unicorn.jumpsLeft > 0) {
    // A jump in the air (not from a cloud) makes a puff of sparkles.
    if (!isStanding()) makeSparkles();
    unicorn.speedY = -jumpPower; // minus means up on the screen
    unicorn.onCloud = false;
    unicorn.onRainbow = false;
    unicorn.jumpsLeft -= 1;
  }
}

function makeSparkles() {
  for (let i = 0; i < 12; i++) {
    sparkles.push({
      x: unicorn.x,
      y: unicorn.y + 15,
      speedX: Math.random() * 300 - 150,
      speedY: Math.random() * 200,
      life: 0.6, // seconds until it fades away
      color: maneColors[i % maneColors.length],
    });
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

function isStanding() {
  return unicorn.onCloud || unicorn.onRainbow;
}

// How fast the world slides by right now. Rainbows and cannons make you zoom.
function currentSpeed() {
  if (unicorn.onRainbow) return rainbowSpeed;
  if (unicorn.isFlying) return cannonFlySpeed;
  return runSpeed;
}

function update(seconds) {
  if (isOver) return;
  const speed = currentSpeed();

  // Slide every cloud and rainbow to the left.
  for (const cloud of clouds) cloud.x -= speed * seconds;
  for (const rainbow of rainbows) {
    rainbow.startX -= speed * seconds;
    rainbow.endX -= speed * seconds;
  }
  // Throw away things that went off the left side, and add new clouds on the right.
  clouds = clouds.filter((cloud) => cloud.x + cloud.width > -50);
  rainbows = rainbows.filter((rainbow) => rainbow.endX > -50);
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
      unicorn.jumpsLeft = jumpsAllowed;
      if (cloud.finish) practiceDone = true;
    }
  }

  // Get on a rainbow if your feet are close to its top. The +25 lets you
  // run straight onto it from a cloud, even though it curves up.
  // Once you're on, you stick to it until you jump or reach the end.
  const wasOnRainbow = unicorn.onRainbow;
  unicorn.onRainbow = false;
  for (const rainbow of rainbows) {
    const top = rainbowTopAt(rainbow, unicorn.x);
    const landing = oldFeet <= top + 25 && feet >= top;
    if (top !== null && unicorn.speedY >= 0 && (landing || wasOnRainbow)) {
      unicorn.y = top - unicornHeight / 2;
      unicorn.speedY = 0;
      unicorn.onRainbow = true;
      unicorn.onCloud = false;
      unicorn.jumpsLeft = jumpsAllowed;
    }
  }

  if (isStanding()) unicorn.isFlying = false;

  // Touch a cannon and BOOM, it shoots you up into the sky. Each cannon works once.
  for (const cloud of clouds) {
    if (cloud.cannon && !cloud.cannon.used && unicorn.onCloud && Math.abs(cannonX(cloud) - unicorn.x) < 20) {
      cloud.cannon.used = true;
      unicorn.speedY = -cannonPower;
      unicorn.onCloud = false;
      unicorn.isFlying = true;
      unicorn.jumpsLeft = jumpsAllowed; // you can still double jump after
      makeSparkles();
      makeSparkles();
    }
  }

  // If you run off the edge of a cloud, you lose the jump you didn't use from it.
  if (!isStanding() && unicorn.jumpsLeft === jumpsAllowed && unicorn.speedY > 100) {
    unicorn.jumpsLeft = jumpsAllowed - 1;
  }

  // Move the sparkles and remove old ones.
  for (const sparkle of sparkles) {
    sparkle.x += (sparkle.speedX - speed) * seconds;
    sparkle.y += sparkle.speedY * seconds;
    sparkle.life -= seconds;
  }
  sparkles = sparkles.filter((sparkle) => sparkle.life > 0);

  if (isStanding()) unicorn.legTime += seconds;
  score += speed * seconds / 10; // going faster scores faster

  // Fell off the bottom? Game over.
  if (unicorn.y > canvas.height + 50) isOver = true;
}

// Snow falls down and drifts left with the world. Flakes that leave the screen come back on the other side.
function updateSnow(seconds) {
  const speed = isOver ? 0 : currentSpeed();
  for (const flake of snowflakes) {
    flake.y += flake.fallSpeed * seconds;
    flake.x -= speed * 0.3 * seconds; // far away snow moves slower
    if (flake.y > canvas.height) flake.y = -5;
    if (flake.x < 0) flake.x += canvas.width;
  }
}

// ===== DRAW: show things =====
function drawSky() {
  const sky = pen.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(1, skyBottom);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, canvas.width, canvas.height);

  pen.fillStyle = "white";
  for (const flake of snowflakes) {
    pen.beginPath();
    pen.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

// A string of Christmas lights hangs under each cloud. They twinkle on and off.
function drawLights(cloud) {
  const wireY = cloud.y + cloudHeight - 2;
  pen.strokeStyle = "darkgreen";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(cloud.x + 10, wireY);
  pen.lineTo(cloud.x + cloud.width - 10, wireY);
  pen.stroke();

  const time = performance.now() / 1000;
  let bulb = 0;
  for (let x = cloud.x + 18; x < cloud.x + cloud.width - 10; x += 22) {
    // Each bulb blinks at a slightly different moment.
    pen.globalAlpha = Math.sin(time * 4 + bulb) > -0.3 ? 1 : 0.35;
    pen.fillStyle = lightColors[bulb % lightColors.length];
    pen.beginPath();
    pen.ellipse(x, wireY + 6, 4, 6, 0, 0, Math.PI * 2);
    pen.fill();
    bulb += 1;
  }
  pen.globalAlpha = 1;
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

// A practice sign floats above its cloud: a white box with words in it.
function drawSign(cloud) {
  pen.font = "bold 18px system-ui";
  pen.textAlign = "center";
  const wide = pen.measureText(cloud.sign).width + 24;
  const x = cloud.x + Math.max(wide / 2, cloud.width / 2); // keeps a long sign on its cloud
  const y = cloud.y - 110;
  pen.fillStyle = "rgba(255, 255, 255, 0.9)";
  pen.beginPath();
  pen.roundRect(x - wide / 2, y - 20, wide, 34, 10);
  pen.fill();
  pen.fillStyle = "purple";
  pen.fillText(cloud.sign, x, y + 3);
}

// A rainbow is 6 colored lines that follow the same arch, one under the other.
function drawRainbow(rainbow) {
  pen.lineWidth = 6;
  rainbowColors.forEach((color, band) => {
    pen.strokeStyle = color;
    pen.beginPath();
    for (let x = rainbow.startX; x <= rainbow.endX; x += 8) {
      const y = rainbowTopAt(rainbow, x) + 3 + band * 6;
      if (x === rainbow.startX) pen.moveTo(x, y);
      else pen.lineTo(x, y);
    }
    pen.stroke();
  });
}

// A cannon on wheels, with a rainbow barrel (or candy cane at Christmas) pointing up into the sky.
function drawCannon(cloud) {
  const x = cannonX(cloud);
  const y = cloud.y;
  if (cloud.cannon.used) pen.globalAlpha = 0.4; // used cannons fade

  pen.save();
  pen.translate(x, y - 14);
  pen.rotate(-Math.PI / 4); // tip the barrel up at an angle
  for (let i = 0; i < 6; i++) {
    const candyCane = i % 2 === 0 ? "red" : "white"; // even stripes red, odd stripes white
    pen.fillStyle = christmas ? candyCane : rainbowColors[i];
    pen.fillRect(i * 8 - 6, -10, 8, 20);
  }
  pen.restore();

  // Wheel
  pen.fillStyle = christmas ? "darkgreen" : "#5a3d8a";
  pen.beginPath();
  pen.arc(x, y - 10, 11, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "gold";
  pen.beginPath();
  pen.arc(x, y - 10, 4, 0, Math.PI * 2);
  pen.fill();

  pen.globalAlpha = 1;
}

// Draw one leg: a white leg with a colored hoof at the bottom.
function drawLeg(x, y, swing) {
  pen.fillStyle = unicornColor;
  pen.fillRect(x + swing, y, 8, 14);
  pen.fillStyle = hoofColor;
  pen.fillRect(x + swing - 1, y + 14, 10, 5);
}

// Draw a rainbow of stripes, like a mane or tail.
function drawRainbowStrands(x, y, angle, length) {
  maneColors.forEach((color, i) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.ellipse(x + i * 3, y + i * 3, 4, length, angle, 0, Math.PI * 2);
    pen.fill();
  });
}

function drawUnicorn() {
  const x = unicorn.x;
  const y = unicorn.y;

  // Legs swing back and forth while running. In the air they tuck in.
  const swing = unicorn.onCloud ? Math.sin(unicorn.legTime * 20) * 6 : 4;
  drawLeg(x - 24, y + 4, swing);   // back legs
  drawLeg(x - 14, y + 4, -swing);
  drawLeg(x + 8, y + 4, -swing);   // front legs
  drawLeg(x + 18, y + 4, swing);

  // Rainbow tail, waving a little
  const wave = Math.sin(unicorn.legTime * 10) * 0.2;
  drawRainbowStrands(x - 40, y - 10, 0.6 + wave, 14);

  // Body and neck
  pen.fillStyle = unicornColor;
  pen.beginPath();
  pen.ellipse(x, y, 30, 16, 0, 0, Math.PI * 2);
  pen.fill();
  pen.beginPath();
  pen.ellipse(x + 22, y - 10, 10, 15, 0.6, 0, Math.PI * 2);
  pen.fill();

  // Head and snout
  pen.beginPath();
  pen.ellipse(x + 32, y - 22, 14, 11, -0.4, 0, Math.PI * 2);
  pen.fill();
  pen.beginPath();
  pen.ellipse(x + 43, y - 16, 8, 7, 0, 0, Math.PI * 2);
  pen.fill();

  // Ear
  pen.beginPath();
  pen.moveTo(x + 24, y - 30);
  pen.lineTo(x + 26, y - 42);
  pen.lineTo(x + 31, y - 31);
  pen.fill();

  // Rainbow mane down the neck
  drawRainbowStrands(x + 12, y - 30, -0.6, 10);

  if (christmas) drawSantaHat(x, y);

  // Golden horn with stripes, poking out through the hat
  pen.fillStyle = hornColor;
  pen.beginPath();
  pen.moveTo(x + 33, y - 31);
  pen.lineTo(x + 50, y - 54);
  pen.lineTo(x + 41, y - 29);
  pen.fill();
  pen.strokeStyle = "darkgoldenrod";
  pen.lineWidth = 1.5;
  for (let i = 1; i <= 3; i++) {
    const hx = x + 37 + i * 3;
    const hy = y - 30 - i * 6;
    pen.beginPath();
    pen.moveTo(hx - 4, hy + 1);
    pen.lineTo(hx + 2, hy - 2);
    pen.stroke();
  }

  // Eye with a shiny dot, eyelash, pink cheek and nostril
  pen.fillStyle = "black";
  pen.beginPath();
  pen.arc(x + 35, y - 23, 3, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "white";
  pen.beginPath();
  pen.arc(x + 36, y - 24, 1, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = "black";
  pen.beginPath();
  pen.moveTo(x + 34, y - 26);
  pen.lineTo(x + 32, y - 30);
  pen.stroke();
  pen.fillStyle = "pink";
  pen.beginPath();
  pen.arc(x + 37, y - 16, 4, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "#999";
  pen.beginPath();
  pen.arc(x + 47, y - 17, 1.5, 0, Math.PI * 2);
  pen.fill();
}

// A floppy Santa hat on the unicorn's head. It bounces a little while running.
function drawSantaHat(x, y) {
  const flop = isStanding() ? Math.sin(unicorn.legTime * 20) * 2 : 4;
  pen.fillStyle = hatColor;
  pen.beginPath();
  pen.moveTo(x + 20, y - 30);       // back of the brim
  pen.lineTo(x + 42, y - 32);       // front of the brim
  pen.lineTo(x + 14, y - 50 + flop); // the tip flops backward
  pen.fill();

  // Fluffy white trim and pom-pom
  pen.fillStyle = "white";
  pen.beginPath();
  pen.roundRect(x + 18, y - 35, 26, 7, 4);
  pen.fill();
  pen.beginPath();
  pen.arc(x + 13, y - 50 + flop, 5, 0, Math.PI * 2);
  pen.fill();
}

function drawSparkles() {
  for (const sparkle of sparkles) {
    pen.globalAlpha = sparkle.life / 0.6; // fade out as it gets old
    pen.fillStyle = sparkle.color;
    pen.beginPath();
    pen.arc(sparkle.x, sparkle.y, 4, 0, Math.PI * 2);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

function drawWords() {
  pen.fillStyle = textColor;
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
  for (const rainbow of rainbows) drawRainbow(rainbow);
  for (const cloud of clouds) drawCloud(cloud);
  for (const cloud of clouds) {
    if (christmas) drawLights(cloud);
    if (cloud.cannon) drawCannon(cloud);
    if (cloud.sign) drawSign(cloud);
  }
  drawSparkles();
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
  updateSnow(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
