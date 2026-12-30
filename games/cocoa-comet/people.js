// ===== PEOPLE: riders, guests and your explorer =====
// Every person is made up by picking from these lists, so no two look quite the same.
const skinColors = ["#f3c9a5", "#e3ab80", "#c98d62", "#a56b43", "#7d4c2f", "#5b3522"];
const hairColors = ["#2a1b14", "#4a2e1d", "#7a4a26", "#b5793a", "#d9b066", "#8f3b1f"];
const coatColors = ["#2f5d8a", "#8a3344", "#3f6b4f", "#5d4a86", "#b0632f", "#37474f", "#a8842c", "#4a7f8c"];
const pantsColors = ["#2b3245", "#4a3b32", "#3a4a3a", "#50505c"];
const hairStyles = ["short", "long", "bun", "curly", "ponytail", "beanie", "beanie"];

function makeLook() {
  const age = pickOne(["kid", "kid", "grown-up", "grown-up", "grandparent"]);
  const old = age === "grandparent";
  return {
    skin: pickOne(skinColors),
    hair: old ? pickOne(["#d8d8dc", "#b9b9c2"]) : pickOne(hairColors),
    style: pickOne(hairStyles),
    coat: pickOne(coatColors),
    hat: pickOne(coatColors),
    pants: pickOne(pantsColors),
    glasses: Math.random() < (old ? 0.7 : 0.2),
    beard: age !== "kid" && Math.random() < 0.3,
    size: age === "kid" ? 0.84 : old ? 1 : 1.06,
    blink: Math.random() * 4, // so they don't all blink together
  };
}
const explorerLook = { skin: "#c98d62", hair: "#2a1b14", style: "beanie", coat: "#f0a52c", hat: "#1fa598", pants: "#3b2f6b", glasses: false, beard: false, size: 0.95, blink: 1 };

// Mix two colors. part 0 is all the first one, and 1 is all the second one.
function mixColors(first, second, part) {
  const a = readColor(first), b = readColor(second);
  return "#" + a.map((n, i) => Math.round((n + (b[i] - n) * part) * 255).toString(16).padStart(2, "0")).join("");
}

// Draw an arm or leg piece from one spot to another, with a round end like an elbow or knee.
function drawLimb(from, to, thick, color) {
  const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2];
  const long = Math.hypot(x, y, z);
  save3D();
  move3D(...from);
  turnY(Math.atan2(x, z));
  turnX(Math.acos(y / long));
  shape3D("limb", 0, 0, 0, thick, long, thick, color);
  restore3D();
  shape3D("ball", ...to, thick, thick, thick, color);
}

function drawHead(look, skin) {
  shape3D("round", 0, 0.14, 0, 0.2, 0.25, 0.22, skin);
  shape3D("round", 0, 0.01, 0.035, 0.15, 0.15, 0.165, skin);             // jaw and chin
  shape3D("round", 0, 0.1, 0.225, 0.032, 0.05, 0.045, mixColors(skin, "#c0503c", 0.15)); // nose
  const blinking = (time + look.blink) % 4 < 0.13;
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.2, 0.11, 0, 0.03, 0.06, 0.04, skin);       // ears
    if (!blinking) {
      shape3D("round", side * 0.078, 0.16, 0.192, 0.042, 0.027, 0.022, "#ffffff");
      shape3D("round", side * 0.078, 0.16, 0.207, 0.021, 0.023, 0.012, "#3a2618");
    }
    shape3D("box", side * 0.08, 0.222, 0.2, 0.08, 0.014, 0.025, mixColors(look.hair, "#1a1210", 0.3)); // eyebrows
    shape3D("round", side * 0.105, 0.05, 0.15, 0.045, 0.035, 0.03, mixColors(skin, "#e0604c", 0.13)); // rosy cheeks
  }
  // A smile: the middle is low and the corners go up.
  shape3D("round", 0, -0.02, 0.19, 0.045, 0.014, 0.02, "#a8483f");
  for (const side of [-1, 1]) {
    save3D();
    move3D(side * 0.052, -0.008, 0.18);
    turnZ(side * 0.6);
    shape3D("round", 0, 0, 0, 0.03, 0.011, 0.02, "#a8483f");
    restore3D();
  }
  if (look.beard) {
    shape3D("round", 0, -0.06, 0.07, 0.155, 0.11, 0.125, look.hair);
    shape3D("round", 0, 0.035, 0.195, 0.07, 0.016, 0.025, look.hair);
  }
  if (look.glasses) {
    for (const side of [-1, 1]) {
      shape3D("box", side * 0.08, 0.192, 0.225, 0.11, 0.01, 0.01, "#1d1d24");
      shape3D("box", side * 0.08, 0.128, 0.225, 0.11, 0.01, 0.01, "#1d1d24");
      shape3D("box", side * 0.028, 0.16, 0.225, 0.01, 0.07, 0.01, "#1d1d24");
      shape3D("box", side * 0.134, 0.16, 0.225, 0.01, 0.07, 0.01, "#1d1d24");
      shape3D("box", side * 0.18, 0.18, 0.11, 0.01, 0.012, 0.23, "#1d1d24");
    }
  }
  drawHair(look);
}

function drawHair(look) {
  const hair = look.hair;
  if (look.style === "beanie") {
    shape3D("round", 0, 0.12, -0.06, 0.205, 0.2, 0.19, hair);            // hair showing at the back
    shape3D("round", 0, 0.29, -0.02, 0.222, 0.2, 0.24, look.hat);
    shape3D("limb", 0, 0.235, -0.015, 0.226, 0.075, 0.242, mixColors(look.hat, "#ffffff", 0.25)); // folded brim
    shape3D("round", 0, 0.5, -0.03, 0.07, 0.07, 0.07, "#f4f4f8");
    return;
  }
  shape3D("round", 0, 0.225, -0.045, 0.217, 0.2, 0.232, hair);
  shape3D("round", 0, 0.1, -0.09, 0.2, 0.2, 0.16, hair);
  if (look.style === "long") {
    shape3D("round", 0, -0.1, -0.13, 0.2, 0.3, 0.11, hair);
    for (const side of [-1, 1]) shape3D("round", side * 0.185, -0.03, -0.02, 0.05, 0.24, 0.09, hair);
  }
  if (look.style === "bun") shape3D("round", 0, 0.42, -0.14, 0.1, 0.095, 0.1, hair);
  if (look.style === "ponytail") {
    shape3D("round", 0, 0.24, -0.29, 0.075, 0.075, 0.075, hair);
    shape3D("round", 0, 0.02, -0.33, 0.07, 0.22, 0.07, hair);
  }
  if (look.style === "curly") {
    for (let i = 0; i < 11; i++) {
      const around = i * 2.4, up = 0.2 + (i % 4) * 0.075;
      const out = 0.2 - (i % 4) * 0.035;
      if (Math.cos(around) > 0.4 && up < 0.3) continue; // keep curls off the face
      shape3D("round", Math.sin(around) * out, up, Math.cos(around) * out - 0.04, 0.085, 0.085, 0.085, hair);
    }
  }
}

// Where the elbows and hands go for each pose. Numbers are for the left side (1), and get flipped for the other.
function armSpots(pose, side) {
  const wiggle = Math.sin(time * 9) * 0.1;
  if (pose === "cheer") return [[side * 0.46, 0.88, 0.08], [side * 0.42 + wiggle, 1.28, 0.12]];
  if (pose === "wave" && side === 1) return [[0.5, 0.8, 0.12], [0.5 + wiggle, 1.2, 0.18]];
  if (pose === "drink" && side === -1) return [[-0.42, 0.42, 0.18], [-0.13, 0.64, 0.42]];
  if (pose === "cold") return [[side * 0.42, 0.42, 0.18], [side * -0.1, 0.52 + side * 0.04, 0.32]]; // hugging themselves
  if (pose === "stand" || pose === "walk") {
    const swing = pose === "walk" ? Math.sin(explorer.steps) * side * -0.28 : 0;
    return [[side * 0.4, 0.38, swing * 0.5 - 0.03], [side * 0.38, 0.08, swing + 0.08]];
  }
  return [[side * 0.41, 0.4, 0.1], [side * 0.15, 0.2, 0.4]]; // hands in their lap
}

// 0, 0, 0 is the middle of the hips. "seated" bends the knees.
function drawPerson(look, pose, seated, scarf, cold = false, topping = null) {
  const skin = cold ? mixColors(look.skin, "#7fb4ff", 0.35) : look.skin;
  const lightCoat = mixColors(look.coat, "#ffffff", 0.22);
  save3D();
  stretch3D(look.size, look.size, look.size);
  for (const side of [-1, 1]) {
    const step = pose === "walk" ? Math.sin(explorer.steps) * side : 0;
    const knee = seated ? [side * 0.15, 0.04, 0.46] : [side * 0.13, -0.4, Math.max(0, step) * 0.3];
    const foot = seated ? [side * 0.15, -0.38, 0.5] : [side * 0.13, -0.76 + Math.max(0, -step) * 0.1, step * 0.32];
    drawLimb([side * 0.13, 0.02, 0], knee, 0.115, look.pants);
    drawLimb(knee, foot, 0.095, look.pants);
    shape3D("limb", foot[0], foot[1] - 0.02, foot[2], 0.115, 0.17, 0.115, "#3a2a22");      // boots
    shape3D("round", foot[0], foot[1] - 0.02, foot[2] + 0.07, 0.105, 0.075, 0.18, "#3a2a22");
  }
  // The coat, with a collar, a zipper and pockets.
  shape3D("round", 0, 0.1, 0, 0.265, 0.24, 0.2, look.coat);
  shape3D("round", 0, 0.45, 0, 0.31, 0.42, 0.2, look.coat);
  shape3D("box", 0, 0.42, 0.193, 0.02, 0.4, 0.025, "#d8d8e0");
  for (const side of [-1, 1]) shape3D("box", side * 0.15, 0.2, 0.165, 0.11, 0.025, 0.05, lightCoat);
  for (const side of [-1, 1]) {
    const [elbow, hand] = armSpots(pose, side);
    shape3D("ball", side * 0.29, 0.68, 0, 0.125, 0.125, 0.125, look.coat);
    drawLimb([side * 0.3, 0.68, 0], elbow, 0.1, look.coat);
    drawLimb(elbow, hand, 0.082, look.coat);
    shape3D("round", ...hand, 0.09, 0.09, 0.09, lightCoat);                                // cuff
    const reach = hand.map((n, i) => n + (n - elbow[i]) * 0.2);
    shape3D("round", ...reach, 0.065, 0.075, 0.065, skin);
  }
  shape3D("limb", 0, 0.76, 0, 0.085, 0.16, 0.085, skin);                                   // neck
  shape3D("round", 0, 0.82, 0, 0.17, 0.075, 0.165, scarf);
  shape3D("box", 0.09, 0.62, 0.195, 0.1, 0.36, 0.04, scarf);
  save3D();
  move3D(0, 0.99, 0.01);
  stretch3D(1.18, 1.18, 1.18);
  turnY(Math.sin(time * 0.7 + look.blink * 3) * 0.25); // they look around a little
  drawHead(look, skin);
  restore3D();
  if (pose === "drink" && topping) drawMug(-0.1, 0.6, 0.52, 0.25, "#c8443f", topping);
  restore3D();
}

function drawPersonRider(rider, x) {
  const cold = rider.mood === "wants" && rider.warmth <= 0;
  const pose = cheerTime > 0 ? "cheer" : rider.mood === "happy" ? "drink" : cold ? "cold" : rider.mood === "wants" || (rider.standing && !rider.greeted) ? "wave" : rider.standing ? "stand" : "sit";
  const shiver = cold ? Math.sin(time * 45) * 0.015 : 0;
  const bounce = cheerTime > 0 ? Math.abs(Math.sin(time * 6 + rider.seat)) * 0.12 : 0;
  save3D();
  // Standing people need their boots on the floor. Sitting people need to be on the bench.
  move3D(x + shiver, (rider.standing ? 1.15 + 0.84 * rider.look.size : 1.52) + bounce, 0);
  drawPerson(rider.look, pose, !rider.standing, rider.scarf, cold, rider.given);
  restore3D();
}
