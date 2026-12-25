// ===== CONFETTI, DUST, THE NETS AND THE BALL'S TRAIL =====
let bits = [];         // every little flying piece
let ballTrail = [];
let netSwing = [0, 0]; // how much each net is moving: [left, right]
let rimShake = [0, 0];

function addBit(x, y, z, speed, up, size, color, life, fall = 6) {
  if (bits.length > 160) return; // not too many, so phones stay fast
  const turn = Math.random() * Math.PI * 2;
  bits.push({ x, y, z, speedX: Math.cos(turn) * speed, speedZ: Math.sin(turn) * speed, speedY: up, size, color, life, full: life, fall, spin: Math.random() * 6 });
}

// Called from watchNews in screens.js.
function startEffects(kind, team) {
  if (kind === "rim") rimShake[ball.x > 0 ? 1 : 0] = 1;
  if (kind === "basket") {
    const hoop = hoopFor(team);
    netSwing[hoop.x > 0 ? 1 : 0] = 1;
    for (let i = 0; i < 70; i++) {
      const color = [teamColors[team], "#ffd166", "#ffffff"][i % 3];
      addBit(hoop.x, hoopHeight + 0.3, 0, 1 + Math.random() * 4, 2 + Math.random() * 5, 0.13, color, 1.6 + Math.random());
    }
  }
  if (kind === "steal") for (let i = 0; i < 14; i++) addBit(ball.x, 1.2, ball.z, 3, 2, 0.1, "#ffe066", 0.5);
}

function drawEffects(seconds) {
  // Little puffs of dust behind fast runners.
  for (const p of players) {
    if (isPlaying() && p.pace > 5.8 && Math.random() < seconds * 9) addBit(p.x, 0.12, p.z, 0.4, 0.5, 0.12, "#f3dcc0", 0.45, 0);
  }
  for (const bit of bits) {
    bit.life -= seconds;
    bit.speedY -= bit.fall * seconds;
    bit.x += bit.speedX * seconds;
    bit.y = Math.max(0.06, bit.y + bit.speedY * seconds);
    bit.z += bit.speedZ * seconds;
    const fade = keepBetween(bit.life / bit.full * 1.5, 0.01, 0.95);
    if (bit.fall === 0) { // dust
      shape3D("smallball", bit.x, bit.y, bit.z, bit.size, bit.size, bit.size, bit.color, 0.3, fade * 0.4);
      continue;
    }
    save3D();
    move3D(bit.x, bit.y, bit.z);
    turnX(bit.spin + bit.life * 7);
    turnY(bit.spin + bit.life * 4);
    shape3D("box", 0, 0, 0, bit.size, 0.02, bit.size * 0.7, bit.color, 0.4, fade);
    restore3D();
  }
  bits = bits.filter((bit) => bit.life > 0);

  // A glowing trail behind passes and shots.
  if (ball.state === "shot" || ball.state === "pass") ballTrail.push({ x: ball.x, y: ball.y, z: ball.z, life: 0.3 });
  for (const spot of ballTrail) {
    spot.life -= seconds;
    const size = Math.max(0.01, spot.life / 0.3) * 0.2;
    shape3D("smallball", spot.x, spot.y, spot.z, size, size, size, "#ffb347", 1, 0.28);
  }
  ballTrail = ballTrail.filter((spot) => spot.life > 0);
  for (const end of [0, 1]) {
    netSwing[end] = Math.max(0, netSwing[end] - seconds);
    rimShake[end] = Math.max(0, rimShake[end] - seconds * 2.5);
  }
}

// The nets move, so they are drawn fresh every frame: a zigzag of thin strings.
function drawNet(side) {
  const end = side > 0 ? 1 : 0;
  const swish = Math.sin(netSwing[end] * 14) * netSwing[end];
  const shake = Math.sin(rimShake[end] * 25) * rimShake[end] * 0.06;
  // Each ring of the net: how wide it is, and how far down.
  const rings = [[0.44, 0], [0.33 - swish * 0.05, -0.24], [0.25 + swish * 0.1, -0.46], [0.22 + swish * 0.16, -0.66 + Math.abs(swish) * 0.25]];
  const spot = (ring, i) => {
    const turn = (i + ring * 0.5) / 10 * Math.PI * 2;
    return [side * hoopX + shake + Math.cos(turn) * rings[ring][0], hoopHeight + rings[ring][1], Math.sin(turn) * rings[ring][0]];
  };
  for (let ring = 0; ring < 3; ring++) {
    for (let i = 0; i < 10; i++) {
      drawString(spot(ring, i), spot(ring + 1, i));
      drawString(spot(ring, i), spot(ring + 1, i - 1));
    }
  }
}
// A thin stick from one spot to another.
function drawString(a, b) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
  const long = Math.hypot(x, y, z);
  save3D();
  move3D((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  turnY(Math.atan2(x, z));
  turnX(-Math.asin(y / long));
  shape3D("box", 0, 0, 0, 0.022, 0.022, long, "#ffffff", 0.5);
  restore3D();
}
