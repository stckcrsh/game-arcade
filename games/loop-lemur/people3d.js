// ===== THE HERO AND THE TOASTERS, MADE OF 3D SHAPES =====

// A box stretched from one spot to another. Good for arms, legs and strings.
function limb3D(from, to, thick, color, glow = 0) {
  const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2];
  const long = Math.hypot(x, y, z) || 0.01;
  save3D();
  move3D((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  turnY(Math.atan2(x, z));
  turnX(-Math.asin(y / long));
  shape3D("box", 0, 0, 0, thick, thick, long, color, glow);
  restore3D();
}
function suitLimb(from, to) { // black, with a gold band in the middle and a gold end
  const between2 = (t) => from.map((n, i) => n + (to[i] - n) * t);
  limb3D(from, to, 0.28, suitColor);
  limb3D(between2(0.4), between2(0.55), 0.32, stripeColor, 0.5);
  shape3D("smallball", to[0], to[1], to[2], 0.21, 0.21, 0.21, stripeColor, 0.5);
}

function drawHero(time) {
  const ground = groundUnder(hero);
  shape3D("disc", hero.x, ground + 0.06, hero.z, 0.9, 1, 0.9, "#10102a", 1, 0.5); // shadow shows where he'll land
  if (hero.safeTime > 0 && Math.floor(hero.safeTime * 12) % 2) return; // blink when hurt

  const shoulder = [hero.x, hero.y + 0.35, hero.z];
  if (hero.hook) {
    const far = distance(hero, hero.hook);
    const hand2 = ["x", "y", "z"].map((axis, i) => shoulder[i] + (hero.hook[axis] - hero[axis]) / far * 1.1);
    limb3D(hand2, [hero.hook.x, hero.hook.y, hero.hook.z], 0.09, "#fff3a0", 1);
    suitLimb(shoulder, hand2);
  }
  if (hero.bonkLeft > 0) {
    const yoyo = yoyoSpot();
    limb3D(shoulder, [yoyo.x, yoyo.y, yoyo.z], 0.06, "#fff3a0", 1);
    shape3D("ball", yoyo.x, yoyo.y, yoyo.z, 0.5, 0.5, 0.5, "#ff8a3d", 0.8);
    shape3D("ball", yoyo.x, yoyo.y, yoyo.z, 0.6, 0.2, 0.6, "#fff3a0", 1);
  }

  save3D();
  move3D(hero.x, hero.y, hero.z);
  turnY(hero.facing);
  const speed = Math.hypot(hero.speedX, hero.speedZ);
  if (!hero.onGround && !hero.climbing) turnX(keepBetween(speed / 40, 0, 0.6)); // lean into the wind
  const isRunning = (hero.onGround && speed > 1) || hero.climbing;
  const step = isRunning ? Math.sin(time * 14) * 0.45 : hero.onGround ? 0 : 0.3;

  suitLimb([-0.2, -0.3, 0], [-0.22, -0.95, step]);
  suitLimb([0.2, -0.3, 0], [0.22, -0.95, -step]);
  shape3D("box", 0, 0.1, 0, 0.8, 0.95, 0.46, suitColor);
  for (const y of [0.32, 0.02, -0.26]) { // slanted gold stripes, all the way around
    save3D();
    move3D(0, y, 0);
    turnZ(0.3);
    shape3D("box", 0, 0, 0, 0.84, 0.1, 0.5, stripeColor, 0.5);
    restore3D();
  }
  if (!hero.hook) suitLimb([-0.5, 0.42, 0], hero.climbing ? [-0.5, 1 + step, 0.4] : [-0.6, -0.15, -step]);
  if (hero.bonkLeft <= 0) suitLimb([0.5, 0.42, 0], hero.climbing ? [0.5, 1 - step, 0.4] : [0.6, -0.15, step]);
  else suitLimb([0.5, 0.42, 0], [0.4, 0.4, 0.8]);

  shape3D("ball", 0, 0.92, 0, 0.36, 0.38, 0.36, "#c98d62"); // face
  shape3D("ball", 0, 1.06, -0.08, 0.4, 0.32, 0.38, "#4a2c1d"); // messy hair
  for (const [x, z, tilt] of [[-0.22, 0.05, 0.5], [0, 0.12, 0], [0.22, 0.05, -0.5], [0.05, -0.22, -0.2], [-0.12, -0.2, 0.3]]) {
    save3D();
    move3D(x, 1.24, z);
    turnZ(tilt);
    shape3D("cone", 0, 0, 0, 0.15, 0.38, 0.15, "#4a2c1d");
    restore3D();
  }
  shape3D("box", 0, 0.95, 0.27, 0.62, 0.15, 0.2, stripeColor, 0.7); // visor
  shape3D("box", 0, 0.74, 0.33, 0.18, 0.04, 0.05, "#5a2f22"); // smile

  // The scarf is a row of pieces. Each one waves a little later than the last.
  const lift = keepBetween(speed / 25, 0.1, 0.8);
  let from = [0, 0.58, -0.2];
  shape3D("box", 0, 0.58, 0, 0.62, 0.16, 0.56, stripeColor, 0.5);
  for (let i = 1; i <= 4; i++) {
    const to = [Math.sin(time * 9 - i) * 0.1 * i, 0.58 - i * 0.3 * (1 - lift), -0.2 - i * 0.36 * lift - 0.05 * i];
    limb3D(from, to, 0.17, stripeColor, 0.5);
    from = to;
  }
  restore3D();
}

function drawToaster(toaster, time) {
  if (toaster.home.y > 0) { // a beam of light, so you can find toasters from far away
    shape3D("box", toaster.x, toaster.y + 26, toaster.z, 0.5, 48, 0.5, "#ff9d5c", 1, 0.3);
  }
  const body = toaster.hurtTime > 0 ? "#ffffff" : "#c4ccd8";
  save3D();
  move3D(toaster.x, toaster.y + Math.abs(Math.sin(time * 7 + toaster.home.x)) * 0.15, toaster.z);
  turnY(toaster.facing);
  shape3D("box", 0, 0, 0, 2.2, 1.5, 1.2, body);
  shape3D("box", 0, 0.76, 0, 1.8, 0.06, 0.8, "#4b4f66");
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.45, 0.95, 0, 0.7, 0.7, 0.2, "#d99a52"); // toast
    shape3D("box", side * 0.6, -0.85, 0, 0.4, 0.3, 0.7, "#3a3d52"); // feet
    shape3D("ball", side * 0.45, 0.15, 0.6, 0.2, 0.24, 0.1, "#20202e"); // eyes
    save3D();
    move3D(side * 0.45, 0.48, 0.63);
    turnZ(side * 0.4); // grumpy eyebrows
    shape3D("box", 0, 0, 0, 0.6, 0.12, 0.1, "#20202e");
    restore3D();
  }
  shape3D("box", 0, -0.35, 0.62, 0.7, 0.1, 0.06, "#20202e");
  shape3D("box", 1.2, 0.1, 0, 0.25, 0.2, 0.4, "#e0574f"); // the lever
  restore3D();
}

function drawToastAndCrumbs(time) {
  for (const toast of toasts) {
    save3D();
    move3D(toast.x, toast.y, toast.z);
    turnY(time * 6);
    turnX(time * 5);
    shape3D("box", 0, 0, 0, 0.9, 0.9, 0.22, "#a86b33");
    shape3D("box", 0, 0, 0, 0.7, 0.7, 0.26, "#f0c078", 0.4);
    restore3D();
  }
  for (const crumb of crumbs) shape3D("box", crumb.x, crumb.y, crumb.z, 0.22, 0.22, 0.22, "#f0c078", 0.4);
}
