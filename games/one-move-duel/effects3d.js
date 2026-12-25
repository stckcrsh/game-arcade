// ===== SPARKLES, SMOKE, SHOTS AND ATTACKS =====
let sparkles = [];
let floaters = []; // words that float up, like "-2" and "POOF!"
let cheer = 0;     // the crowd jumps while this is above 0

function addDot(spot, y, speed, color, dotSize, smoke) {
  if (sparkles.length > 300) return; // too many would slow down the game
  const { x, z } = toWorld(spot), a = Math.random() * 6.28;
  sparkles.push({ x, y, z, dx: Math.cos(a) * speed, dy: smoke ? 1 : 2 + Math.random() * 5, dz: Math.sin(a) * speed, life: 1, color, dotSize, smoke });
}
function addSparkles(spot, color, count) {
  for (let i = 0; i < count; i++) addDot(spot, 0.8, 0.5 + Math.random() * 3.5, i % 3 ? color : "#ffffff", 0.06 + Math.random() * 0.1, false);
  cheer = 1.4;
}
function addSmoke(spot) {
  for (let i = 0; i < 14; i++) addDot(spot, 0.6, 0.6 + Math.random() * 1.6, "#ffffff", 0.35, true);
}
function addFloater(spot, text, color) { floaters.push({ x: spot.x, y: spot.y, text, color, life: 1 }); }

function drawSparkles(seconds) {
  cheer = Math.max(0, cheer - seconds);
  sparkles = sparkles.filter((dot) => dot.life > 0);
  for (const dot of sparkles) {
    if (!dot.smoke) dot.dy -= 11 * seconds; // gravity pulls sparkles down, but not smoke
    dot.x += dot.dx * seconds;
    dot.y += dot.dy * seconds;
    dot.z += dot.dz * seconds;
    if (dot.y < 0.06) { dot.y = 0.06; dot.dy *= -0.5; } // bounce
    dot.life -= seconds * 1.2;
    const wide = Math.max(0.01, dot.smoke ? dot.dotSize * (1.6 - dot.life) : dot.dotSize * dot.life);
    shape3D("smallball", dot.x, dot.y, dot.z, wide, wide, wide, dot.color, dot.smoke ? 0.5 : 0.8, dot.smoke ? Math.max(0.02, dot.life * 0.6) : 1);
  }
}

function drawShot(now) {
  if (!shotStart) return;
  const part = Math.min(1, (now - shotStart) / shotTime), from = toWorld(hero);
  for (const enemy of shotTargets) {
    const to = toWorld(enemy);
    for (let i = 3; i >= 0; i--) { // the ammo, then a fading trail behind it
      const p = part - i * 0.09;
      if (p < 0) continue;
      const lift = myWeapon().overRocks ? 1.8 : 0.4; // shots over rocks fly higher
      save3D();
      move3D(from.x + (to.x - from.x) * p, 0.85 + Math.sin(p * Math.PI) * lift, from.z + (to.z - from.z) * p);
      turnY(Math.atan2(to.x - from.x, to.z - from.z));
      if (i === 0) drawAmmo(saved.weapon, now / 1000);
      else shape3D("smallball", 0, 0, 0, 0.17 - i * 0.03, 0.17 - i * 0.03, 0.17 - i * 0.03, saved.weapon === "rainbow" ? rainbowColors[i] : "#fff6c9", 1, 0.5);
      restore3D();
    }
  }
}

// Each kind of attack looks different when it lands.
function drawAttacks(now) {
  const part = (now - boomTime) / boomLength;
  if (part < 0 || part > 1 || phase !== "busy") return;
  const hit = Math.max(0, (part - 0.35) / 0.65), up = Math.sin(hit * Math.PI);
  for (const enemy of monsters) {
    if (!enemy.danger.length) continue;
    const me = toWorld(enemy);
    if (enemy.attack === "bomb" && hit === 0) { // a cartoon bomb falls in the middle
      const middle = enemy.danger.reduce((sum, s) => ({ x: sum.x + s.x / enemy.danger.length, y: sum.y + s.y / enemy.danger.length }), { x: 0, y: 0 });
      const { x, z } = toWorld(middle), y = 0.6 + (1 - part / 0.35) * 7;
      shape3D("ball", x, y, z, 0.6, 0.6, 0.6, "#2b2838");
      shape3D("tube", x, y + 0.5, z, 0.16, 0.2, 0.16, "#5d5870");
      shape3D("ball", x, y + 0.85, z, 0.14, 0.14, 0.14, "#ffd84d", 1);
      shape3D("ball", x - 0.2, y + 0.25, z + 0.45, 0.12, 0.09, 0.06, "#ffffff", 0.8);
    }
    for (const spot of enemy.danger) {
      const { x, z } = toWorld(spot);
      if (enemy.attack === "beam" && part > 0.15) {
        const across = spot.y === enemy.y, thin = 0.2 + up * 0.25;
        shape3D("box", x, 0.7, z, across ? 2 : thin, thin, across ? thin : 2, "#fff6c9", 1);
        shape3D("box", x, 0.7, z, across ? 2 : thin * 2.4, thin * 2.4, across ? thin * 2.4 : 2, "#ff9a3c", 1, 0.35);
      } else if (hit > 0 && enemy.attack === "bomb") {
        const wide = 0.4 + hit * 0.8;
        shape3D("ball", x, 0.4 + hit * 0.6, z, wide, wide, wide, "#ff8c42", 1, (1 - hit) * 0.7 + 0.02);
        shape3D("ball", x, 0.4 + hit * 0.4, z, wide * 0.6, wide * 0.6, wide * 0.6, "#ffe066", 1, (1 - hit) * 0.9 + 0.02);
      } else if (hit > 0 && enemy.attack === "stripes") { // spooky flames
        for (let i = 0; i < 4; i++) shape3D("spike", x + Math.cos(i * 1.6) * 0.45, 0, z + Math.sin(i * 1.6) * 0.45, 0.32, up * (1.5 + (i % 2) * 0.6) + 0.01, 0.32, i % 2 ? "#e0b3ff" : "#9c5cf0", 0.8);
      } else if (hit > 0) { // slam: the ground pops up in chunks
        const away = Math.atan2(z - me.z, x - me.x);
        for (let i = 0; i < 4; i++) shape3D("box", x + Math.cos(i * 1.6 + away) * 0.5, up * (0.5 + i * 0.2), z + Math.sin(i * 1.6 + away) * 0.5, 0.4, 0.4, 0.4, i % 2 ? "#8a6a4a" : "#79bf62");
        shape3D("disc", x, 0.1, z, 0.3 + hit * 0.8, 1, 0.3 + hit * 0.8, "#fff6c9", 1, (1 - hit) * 0.7 + 0.02);
      }
    }
  }
}

// ===== MARKS ON THE BOARD =====
function drawMarks(time) {
  const danger = dangerSquares(), choices = phase === "choose" ? heroChoices() : [];
  const pulse = 0.5 + Math.sin(time * 5) * 0.5;
  for (const spot of allSquares()) {
    const { x, z } = toWorld(spot);
    if (isIn(danger, spot)) {
      shape3D("box", x, 0.02, z, 1.86, 0.06, 1.86, "#d92f3a", 0.35 + pulse * 0.3);
      for (const side of [-1, 1]) shape3D("box", x + side * 0.42, 0.055, z, 0.16, 0.02, 1.6, "#ff6b6b", 0.6); // warning stripes
      const y = 0.32 + pulse * 0.08; // a floating "!" in the back corner
      shape3D("box", x + 0.68, y + 0.32, z - 0.55, 0.2, 0.4, 0.14, "#ffffff", 0.8);
      shape3D("ball", x + 0.68, y, z - 0.55, 0.12, 0.12, 0.12, "#ffffff", 0.8);
    }
    if (isIn(choices, spot)) {
      for (const side of [-1, 1]) {
        shape3D("box", x + side * 0.88, 0.08, z, 0.1, 0.1, 1.86, "#fff07a", 0.6 + pulse * 0.4);
        shape3D("box", x, 0.08, z + side * 0.88, 1.86, 0.1, 0.1, "#fff07a", 0.6 + pulse * 0.4);
      }
      if (findTarget(spot)) { // a bullseye: you can hit somebody from here
        [["#ffffff", 0.52], ["#ff3b4e", 0.42], ["#ffffff", 0.3], ["#ff3b4e", 0.17]].forEach(([color, wide], i) => shape3D("disc", x, 0.09 + i * 0.015, z, wide, 1, wide, color, 0.7));
      }
    }
  }
  if (phase === "choose") { // a bouncing arrow over the square you are pointing at
    const { x, z } = toWorld(cursor), y = 2.3 + Math.abs(Math.sin(time * 4)) * 0.3;
    const color = isIn(choices, cursor) ? "#ffffff" : "#a5a1b4";
    save3D();
    move3D(x, y, z);
    turnX(Math.PI);
    shape3D("spike", 0, 0, 0, 0.32, 0.5, 0.32, color, 0.5);
    restore3D();
    shape3D("tube", x, y, z, 0.13, 0.35, 0.13, color, 0.5);
  }
}

function drawPrize(time) {
  if (!prize) return;
  const { x, z } = toWorld(prize);
  shape3D("disc", x, 0.07, z, 0.5, 1, 0.5, "#fff6c9", 1, 0.5);
  save3D();
  move3D(x, 0.85 + Math.sin(time * 3) * 0.12, z);
  turnY(Math.sin(time * 2) * 0.7);
  if (prize.kind === "star") {
    for (let i = 0; i < 5; i++) { save3D(); turnZ(i * 1.257); shape3D("cone", 0, 0.12, 0, 0.23, 0.48, 0.14, "#ffd84d", 0.45); restore3D(); }
    shape3D("ball", 0, 0, 0, 0.27, 0.27, 0.16, "#ffe98a", 0.5);
  } else {
    for (const side of [-1, 1]) {
      shape3D("ball", side * 0.18, 0.14, 0, 0.25, 0.25, 0.17, "#ff4d6d", 0.3);
      save3D(); move3D(side * 0.1, -0.1, 0); turnZ(side * 0.75); shape3D("ball", side * 0.02, 0, 0, 0.21, 0.36, 0.155, "#ff4d6d", 0.3); restore3D();
    }
    shape3D("ball", -0.22, 0.24, 0.15, 0.07, 0.05, 0.03, "#ffffff", 1);
  }
  restore3D();
}
