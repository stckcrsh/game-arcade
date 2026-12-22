// ===== EFFECTS: snow spray, falling snowflakes, speed lines and camera shake =====
let particles = [];  // bits of snow spraying off the boards
let snowflakes = []; // flakes falling in front of the camera
let shake = 0;       // how much the camera shakes (it calms down over time)

function makeSnowflakes() {
  snowflakes = [];
  for (let i = 0; i < snowflakeCount; i++) {
    snowflakes.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: 1 + Math.random() * 2.5,
      fall: 30 + Math.random() * 50,
    });
  }
}

// Throw some snow up from behind a rider's board. power 1 is normal, bigger is a big splash.
function spray(rider, count, power) {
  for (let i = 0; i < count && particles.length < 250; i++) {
    particles.push({
      x: rider.x + (Math.random() - 0.5) * 24,
      dist: rider.dist - 10,
      h: 0.1,
      sideSpeed: -rider.lean * 140 + (Math.random() - 0.5) * 120 * power,
      downSpeed: rider.speed * (0.5 + Math.random() * 0.3), // slower than the rider, so it falls behind
      upSpeed: (1 + Math.random() * 2.5) * power,
      life: 0.5 + Math.random() * 0.4,
      size: 0.05 + Math.random() * 0.08,
    });
  }
}

function updateEffects(seconds) {
  for (const p of particles) {
    p.life -= seconds;
    p.x += p.sideSpeed * seconds;
    p.dist += p.downSpeed * seconds;
    p.upSpeed -= 9 * seconds; // gravity pulls the snow back down too
    p.h = Math.max(0, p.h + p.upSpeed * seconds);
  }
  particles = particles.filter((p) => p.life > 0);

  // Snowflakes drift the other way when you steer, so it feels like you move through them.
  for (const flake of snowflakes) {
    flake.y += flake.fall * seconds * (1 + player.speed / 400);
    flake.x -= player.lean * 120 * seconds;
    if (flake.y > canvas.height) { flake.y = -5; flake.x = Math.random() * canvas.width; }
    if (flake.x < 0) flake.x += canvas.width;
    if (flake.x > canvas.width) flake.x -= canvas.width;
  }
  shake = Math.max(0, shake - seconds);
}

function drawParticles3D() {
  for (const p of particles) {
    const z = -(p.dist - player.dist) / pixelsPerStep;
    if (z < -60 || z > 8) continue;
    save3D();
    standOnHill((p.x - canvas.width / 2) / pixelsPerStep, z);
    shape3D("ball", 0, p.h, 0, p.size, p.size, p.size, "#ffffff", 0.6, Math.min(0.9, p.life * 1.5));
    restore3D();
  }
}

function drawSnowflakes2D() {
  pen.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (const flake of snowflakes) {
    pen.beginPath();
    pen.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

// White streaks shooting out from the middle when you go super fast.
function drawSpeedLines2D() {
  let amount = keepBetween((player.speed - 450) / 250, 0, 1);
  if (player.boostLeft > 0) amount = 1;
  if (amount <= 0 || player.wipeoutLeft > 0) return;
  pen.strokeStyle = "rgba(255, 255, 255, " + (0.35 + amount * 0.35) + ")";
  pen.lineWidth = 2;
  for (let i = 0; i < amount * 16; i++) {
    const angle = Math.random() * Math.PI * 2;
    const start = 260 + Math.random() * 120;
    const length = 40 + Math.random() * 80;
    const cx = canvas.width / 2, cy = canvas.height / 2;
    pen.beginPath();
    pen.moveTo(cx + Math.cos(angle) * start, cy + Math.sin(angle) * start * 0.7);
    pen.lineTo(cx + Math.cos(angle) * (start + length), cy + Math.sin(angle) * (start + length) * 0.7);
    pen.stroke();
  }
}
