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

// Every piece of a hero is drawn with part(). A locked hero is just a dark shadow shape.
let isShadow = false;
function part(name, x, y, z, sx, sy, sz, color, glow = 0) {
  shape3D(name, x, y, z, sx, sy, sz, isShadow ? "#23234a" : color, isShadow ? 0.6 : glow);
}
function tiltedPart(name, x, y, z, tiltX, tiltZ, sx, sy, sz, color, glow = 0) {
  save3D();
  move3D(x, y, z);
  turnZ(tiltZ);
  turnX(tiltX);
  part(name, 0, 0, 0, sx, sy, sz, color, glow);
  restore3D();
}
function heroLimb(from, to) { // an arm or leg, with a band in the middle and a glove or shoe
  const { limb, glove } = isShadow ? { limb: "#23234a", glove: "#23234a" } : hero.who;
  const along = (t) => from.map((n, i) => n + (to[i] - n) * t);
  limb3D(from, to, 0.28, limb);
  limb3D(along(0.4), along(0.55), 0.32, glove, isShadow ? 0 : 0.4);
  part("smallball", to[0], to[1], to[2], 0.21, 0.21, 0.21, glove, 0.4);
}
function eyes(y, z, apart, size, color = "#20202e") {
  for (const side of [-1, 1]) part("ball", side * apart, y, z, size, size * 1.2, size * 0.5, color);
}
function smile(y, z, wide = 0.18, color = "#5a2f22") { part("box", 0, y, z, wide, 0.04, 0.05, color); }

// A scarf, cape or tail is a row of pieces. Each one waves a little later than the last.
function ribbon(start, colors, wide, count, lift, time, glow = 0) {
  let from = start;
  for (let i = 1; i <= count; i++) {
    const to = [start[0] + Math.sin(time * 9 - i) * 0.08 * i, start[1] - i * 0.3 * (1 - lift), start[2] - i * 0.36 * lift - 0.05 * i];
    limb3D(from, to, wide, isShadow ? "#23234a" : colors[i % colors.length], isShadow ? 0 : glow);
    from = to;
  }
}

// One drawing for each kind of hero. The feet are at -1.1 and the shoulders at 0.4.
const heroBodies = {
  midnight(time, lift) {
    part("box", 0, 0.1, 0, 0.8, 0.95, 0.46, suitColor);
    for (const y of [0.32, 0.02, -0.26]) tiltedPart("box", 0, y, 0, 0, 0.3, 0.84, 0.1, 0.5, stripeColor, 0.5); // slanted stripes
    part("ball", 0, 0.92, 0, 0.36, 0.38, 0.36, "#c98d62"); // face
    part("ball", 0, 1.06, -0.08, 0.4, 0.32, 0.38, "#4a2c1d"); // messy hair
    for (const [x, z, tilt] of [[-0.22, 0.05, 0.5], [0, 0.12, 0], [0.22, 0.05, -0.5], [0.05, -0.22, -0.2], [-0.12, -0.2, 0.3]]) {
      tiltedPart("cone", x, 1.24, z, 0, tilt, 0.15, 0.38, 0.15, "#4a2c1d");
    }
    part("box", 0, 0.95, 0.27, 0.62, 0.15, 0.2, stripeColor, 0.7); // visor
    smile(0.74, 0.33);
    part("box", 0, 0.58, 0, 0.62, 0.16, 0.56, stripeColor, 0.5);
    ribbon([0, 0.58, -0.2], [stripeColor], 0.17, 4, lift, time, 0.5);
  },
  lemur(time, lift) {
    part("box", 0, 0.1, 0, 0.72, 0.95, 0.46, "#1fa08a"); // teal vest
    part("box", 0, 0.1, 0.02, 0.26, 0.9, 0.46, "#f3efe6");
    part("ball", 0, 0.92, 0, 0.42, 0.38, 0.38, "#8d86a3");
    part("ball", 0, 0.82, 0.2, 0.26, 0.2, 0.24, "#f3efe6");
    part("ball", 0, 0.88, 0.42, 0.07, 0.06, 0.06, "#2b2438");
    for (const side of [-1, 1]) {
      part("ball", side * 0.34, 1.24, -0.02, 0.17, 0.2, 0.1, "#6d6780");
      part("ball", side * 0.17, 1.02, 0.31, 0.14, 0.14, 0.1, "#ffd45e", 0.6); // goggles
      part("ball", side * 0.17, 1.02, 0.4, 0.06, 0.07, 0.04, "#2b2438");
    }
    part("box", 0, 0.55, 0, 0.6, 0.16, 0.54, "#ff8a3d");
    ribbon([0, -0.1, -0.2], ["#f3efe6", "#2b2438"], 0.24, 7, Math.max(lift, 0.6), time); // stripy tail
  },
  toasty(time, lift) {
    part("box", 0, 0.35, 0, 1.15, 1.3, 0.7, "#dfe5ee"); // a good toaster, with a cape!
    part("box", 0, -0.2, 0, 1.19, 0.16, 0.74, "#e0574f");
    part("box", 0, 1.01, 0, 0.95, 0.05, 0.5, "#4b4f66");
    for (const side of [-1, 1]) part("box", side * 0.25, 1.15, 0, 0.36, 0.42, 0.14, "#e8b46c");
    eyes(0.62, 0.36, 0.24, 0.11);
    smile(0.32, 0.37, 0.4, "#20202e");
    for (const side of [-1, 1]) part("box", side * 0.2, 0.36, 0.37, 0.05, 0.1, 0.05, "#20202e"); // happy corners
    for (const x of [-0.28, 0, 0.28]) ribbon([x, 0.85, -0.4], ["#e0574f"], 0.29, 4, lift, time);
  },
  cat(time, lift) {
    part("box", 0, 0.1, 0, 0.7, 0.95, 0.44, "#4b57a8");
    part("ball", 0, 0.25, 0.22, 0.17, 0.17, 0.06, "#fff3a0", 0.9); // a moon badge
    part("ball", 0, 0.92, 0, 0.44, 0.38, 0.38, "#e8e6f5");
    for (const side of [-1, 1]) {
      tiltedPart("cone", side * 0.26, 1.16, 0, 0, side * -0.25, 0.16, 0.36, 0.12, "#e8e6f5");
      tiltedPart("cone", side * 0.26, 1.18, 0.06, 0, side * -0.25, 0.09, 0.24, 0.09, "#ffb3cf");
      part("ball", side * 0.17, 0.97, 0.34, 0.1, 0.12, 0.06, "#6fe0b0", 0.6);
      part("box", side * 0.17, 0.97, 0.4, 0.03, 0.16, 0.03, "#20202e");
      for (const y of [0.76, 0.83]) tiltedPart("box", side * 0.42, y, 0.3, 0, side * (y - 0.79) * 3, 0.34, 0.02, 0.02, "#ffffff", 0.5); // whiskers
    }
    part("ball", 0, 0.83, 0.38, 0.06, 0.05, 0.05, "#ff8fb0");
    ribbon([0, -0.2, -0.2], ["#e8e6f5"], 0.14, 6, 0.8, time);
  },
  coconut(time, lift) {
    part("box", 0, 0.1, 0, 0.72, 0.9, 0.44, "#ff8fa8"); // flowery shirt
    for (const [x, y] of [[-0.2, 0.3], [0.2, 0.1], [-0.15, -0.15]]) part("ball", x, y, 0.22, 0.1, 0.1, 0.03, "#fff3a0", 0.3);
    part("ball", 0, 0.95, 0, 0.5, 0.46, 0.48, "#8a5a38");
    eyes(1, 0.43, 0.17, 0.09);
    smile(0.8, 0.45, 0.24, "#3a2214");
    for (let i = 0; i < 6; i++) { // palm leaf hair
      save3D();
      move3D(0, 1.46, 0);
      turnY(i * Math.PI / 3);
      turnX(0.12);
      part("box", 0, 0, 0.32, 0.2, 0.05, 0.64, i % 2 ? "#3fae62" : "#5cc878");
      restore3D();
    }
    ribbon([0, 0.45, -0.25], ["#5cc878", "#3fae62"], 0.2, 4, lift, time);
  },
  penguin(time, lift) {
    part("ball", 0, 0.05, 0, 0.56, 0.75, 0.46, "#2b4a78");
    part("ball", 0, 0, 0.12, 0.42, 0.62, 0.4, "#ffffff");
    part("ball", 0, 0.92, 0, 0.42, 0.4, 0.4, "#2b4a78");
    part("ball", 0, 0.88, 0.1, 0.33, 0.29, 0.33, "#ffffff");
    eyes(0.97, 0.4, 0.14, 0.07);
    tiltedPart("cone", 0, 0.83, 0.38, Math.PI / 2, 0, 0.12, 0.32, 0.08, "#ffa03d"); // beak
    part("ball", 0, 1.22, 0, 0.36, 0.2, 0.36, "#7fd4f5"); // woolly hat
    part("ball", 0, 1.46, 0, 0.12, 0.12, 0.12, "#ffffff");
    part("box", 0, 0.56, 0, 0.66, 0.16, 0.62, "#7fd4f5");
    ribbon([0.1, 0.56, -0.25], ["#7fd4f5", "#ffffff"], 0.18, 4, lift, time);
  },
  alien(time, lift) {
    part("box", 0, 0.05, 0, 0.6, 0.85, 0.42, "#c77dff");
    part("ball", 0, 0.05, 0.22, 0.13, 0.13, 0.05, "#6ff0e0", 1);
    part("ball", 0, 0.95, 0, 0.52, 0.42, 0.42, "#7fd65c");
    part("ball", 0, 1.02, 0.3, 0.25, 0.25, 0.17, "#ffffff"); // one big eye
    part("ball", 0, 1.02, 0.45, 0.11, 0.13, 0.05, "#5a2fa0");
    smile(0.7, 0.36, 0.24, "#2f6b1e");
    for (const side of [-1, 1]) {
      tiltedPart("box", side * 0.25, 1.45, 0, 0, side * -0.4, 0.05, 0.4, 0.05, "#7fd65c");
      part("ball", side * 0.34, 1.68 + Math.sin(time * 5 + side) * 0.03, 0, 0.1, 0.1, 0.1, "#ff8fe0", 1);
    }
    ribbon([0, 0.4, -0.22], ["#6ff0e0"], 0.16, 4, lift, time, 0.6);
  },
  egg(time, lift) {
    part("ball", 0, 0.3, 0, 0.66, 0.95, 0.6, "#fffaf0");
    part("ball", 0, 0.1, 0.4, 0.32, 0.32, 0.22, "#ffb62e", 0.3); // yolk badge
    part("box", 0, 0.78, 0.36, 0.86, 0.2, 0.42, "#d8483f"); // mask
    for (const side of [-1, 1]) {
      part("ball", side * 0.2, 0.78, 0.57, 0.1, 0.1, 0.05, "#ffffff", 0.5);
      part("ball", side * 0.2, 0.78, 0.61, 0.045, 0.05, 0.03, "#20202e");
    }
    smile(0.5, 0.57, 0.24);
    for (const [x, color] of [[-0.3, "#d8605a"], [-0.1, "#ffd9c4"], [0.1, "#d8605a"], [0.3, "#ffd9c4"]]) { // bacon cape
      ribbon([x, 0.85, -0.45], [color], 0.21, 4, lift, time + x);
    }
  },
};

function drawHero(time) {
  isShadow = !isUnlocked(hero.who);
  const ground = groundUnder(hero);
  shape3D("disc", hero.x, ground + 0.06, hero.z, 0.9, 1, 0.9, "#10102a", 1, 0.5); // shadow shows where he'll land
  if (hero.safeTime > 0 && Math.floor(hero.safeTime * 12) % 2) return; // blink when hurt

  const shoulder = [hero.x, hero.y + 0.35, hero.z];
  if (hero.hook) {
    const far = distance(hero, hero.hook);
    const hand2 = ["x", "y", "z"].map((axis, i) => shoulder[i] + (hero.hook[axis] - hero[axis]) / far * 1.1);
    limb3D(hand2, [hero.hook.x, hero.hook.y, hero.hook.z], 0.09, "#fff3a0", 1);
    heroLimb(shoulder, hand2);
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

  heroLimb([-0.2, -0.3, 0], [-0.22, -0.95, step]);
  heroLimb([0.2, -0.3, 0], [0.22, -0.95, -step]);
  heroBodies[hero.who.body](time, keepBetween(speed / 25, 0.1, 0.8));
  if (!hero.hook) heroLimb([-0.5, 0.42, 0], hero.climbing ? [-0.5, 1 + step, 0.4] : [-0.75, -0.15, -step]);
  if (hero.bonkLeft <= 0) heroLimb([0.5, 0.42, 0], hero.climbing ? [0.5, 1 - step, 0.4] : [0.75, -0.15, step]);
  else heroLimb([0.5, 0.42, 0], [0.4, 0.4, 0.8]);
  restore3D();
}

function drawToaster(toaster, time) {
  if (toaster.home.y > 0) { // a beam of light, so you can find toasters from far away
    shape3D("box", toaster.x, toaster.y + 26, toaster.z, 0.5, 48, 0.5, "#ff9d5c", 1, 0.3);
  }
  const body = toaster.hurtTime > 0 ? "#ffffff" : city.toasterColor;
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
