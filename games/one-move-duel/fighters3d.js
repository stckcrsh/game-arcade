// ===== THE HERO AND THE MONSTERS =====
// Everybody's front points toward +z, which is toward you.

// Slide from the old square to the new one, with a jump in the middle.
function fighterPlace(who, now) {
  const to = toWorld(who);
  let { x, z } = to, y = 0, squash = 1;
  if (who.from) {
    const part = Math.min(1, (now - who.hopStart) / 290), from = toWorld(who.from);
    x = from.x + (to.x - from.x) * part;
    z = from.z + (to.z - from.z) * part;
    y = Math.sin(part * Math.PI) * (0.9 + Math.hypot(to.x - from.x, to.z - from.z) * 0.12);
    squash = 1 + Math.sin(part * Math.PI) * 0.15; // stretch out in the air
  }
  if (who.shaking) x += Math.sin(now / 18) * 0.13;
  return { x, y, z, squash };
}

// Turn a bit at a time toward something. We never turn all the way around, so you can see faces.
function turnToward(who, other, most) {
  const a = toWorld(who), b = other ? toWorld(other) : { x: a.x, z: a.z + 1 };
  const want = Math.max(-most, Math.min(most, Math.atan2(b.x - a.x, b.z - a.z)));
  who.turn = (who.turn || 0) + (want - (who.turn || 0)) * 0.18;
  return who.turn;
}

const leanBack = -0.24; // everybody leans back a little, so the camera can see their faces

function drawFace(y, z, wide, big, eyeColor, time, angry) {
  const blink = time % 3.7 < 0.13 ? 0.12 : 1;
  for (const side of [-1, 1]) {
    shape3D("ball", side * wide, y, z, big, big * 1.15 * blink, big * 0.5, "#ffffff", 0.3);
    if (blink === 1) {
      shape3D("ball", side * wide * 0.92, y, z + big * 0.36, big * 0.55, big * 0.68, big * 0.25, eyeColor);
      shape3D("ball", side * wide * 0.9, y, z + big * 0.52, big * 0.3, big * 0.4, big * 0.14, "#15131f");
      shape3D("ball", side * wide * 0.9 + big * 0.16, y + big * 0.26, z + big * 0.62, big * 0.14, big * 0.14, big * 0.06, "#ffffff", 1);
    }
    if (angry) {
      save3D();
      move3D(side * wide, y + big * 1.15, z + big * 0.35);
      turnZ(side * 0.45);
      shape3D("box", 0, 0, 0, big * 1.9, big * 0.36, big * 0.4, "#2b2238");
      restore3D();
    }
  }
}

function drawHero(now) {
  const time = now / 1000, spot = fighterPlace(hero, now);
  const swing = Math.max(0, 1 - (now - (hero.swingStart || -9999)) / 420); // 1 at the start of a hit, then 0
  const closest = monsters.slice().sort((a, b) => distance(a, hero) - distance(b, hero))[0];
  shape3D("disc", spot.x, 0.05, spot.z, 0.72, 1, 0.62, "#000000", 0, 0.3);
  if (hero.star) for (let i = 0; i < 6; i++) { // stars that circle around you
    const a = time * 3 + i * 1.047;
    shape3D("ball", spot.x + Math.cos(a) * 0.95, spot.y + 0.8 + Math.sin(time * 4 + i) * 0.2, spot.z + Math.sin(a) * 0.95, 0.1, 0.1, 0.1, "#ffe066", 1);
  }
  save3D();
  move3D(spot.x, spot.y, spot.z);
  turnX(leanBack);
  turnY(swing > 0 ? turnToward(hero, hero.lookAt, 3.2) : turnToward(hero, closest, 0.7));
  const breathe = 1 + Math.sin(time * 3) * 0.02;
  stretch3D(2 - spot.squash, spot.squash * breathe, 2 - spot.squash);
  if (phase === "lost") { move3D(0, 0.25, 0); turnZ(1.35); move3D(0, -0.4, 0); }

  for (const side of [-1, 1]) { // boots
    shape3D("ball", side * 0.24, 0.13, 0.08, 0.19, 0.15, 0.27, "#5b4031");
    shape3D("box", side * 0.24, 0.03, 0.08, 0.32, 0.06, 0.48, "#33241b");
    shape3D("ball", side * 0.24, 0.24, 0, 0.17, 0.08, 0.17, "#ffd84d");
  }
  shape3D("ball", 0, 0.52, 0, 0.46, 0.4, 0.4, "#2a6fc4"); // tunic
  shape3D("ball", 0, 0.42, 0, 0.475, 0.09, 0.42, "#6b4428"); // belt
  shape3D("box", 0, 0.42, 0.41, 0.19, 0.16, 0.06, "#ffd84d");
  shape3D("box", 0, 0.42, 0.44, 0.09, 0.07, 0.04, "#6b4428");
  shape3D("ball", 0, 1.08, 0, 0.55, 0.5, 0.49, heroColor); // head
  shape3D("ball", 0, 1.02, 0.2, 0.43, 0.35, 0.33, "#ffe0c2"); // face
  shape3D("ball", 0, 1.3, 0, 0.56, 0.09, 0.51, "#ffffff"); // headband
  shape3D("ball", 0, 1.3, 0.49, 0.12, 0.1, 0.05, "#ef5b6e");
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { // the headband's tails flap
    shape3D("box", side * 0.1 + Math.sin(time * 6 + i) * 0.04 * i, 1.26 - i * 0.08, -0.53 - i * 0.14, 0.13, 0.04, 0.16, "#ffffff");
  }
  drawFace(1.07, 0.47, 0.17, 0.125, "#3f7de0", time, false);
  shape3D("ball", 0, 0.98, 0.54, 0.045, 0.035, 0.04, "#f5bd96"); // nose
  shape3D("ball", 0, 0.87, 0.5, 0.1, phase === "champion" || phase === "won" ? 0.07 : 0.028, 0.03, "#a0433e"); // mouth
  for (const side of [-1, 1]) shape3D("ball", side * 0.29, 0.94, 0.45, 0.07, 0.045, 0.03, "#ff9f9f"); // cheeks

  const wave = phase === "won" || phase === "champion" ? Math.sin(time * 10) * 0.2 + 0.7 : 0;
  shape3D("ball", 0.5, 0.62 + wave * 0.6, 0.1, 0.13, 0.2, 0.13, "#2a6fc4"); // left arm
  shape3D("ball", 0.56, 0.46 + wave, 0.16, 0.12, 0.12, 0.12, "#ffe0c2");
  save3D(); // the arm that holds the weapon
  move3D(-0.52, 0.66, 0.12);
  const shoots = myWeapon().reach > 1;
  turnX(shoots ? -swing * 0.5 : swing > 0 ? 1.7 * Math.sin(swing * Math.PI) : Math.sin(time * 3) * 0.05);
  shape3D("ball", 0.02, 0, 0, 0.13, 0.17, 0.14, "#2a6fc4");
  shape3D("ball", 0, -0.08, 0.16, 0.12, 0.12, 0.13, "#ffe0c2");
  move3D(-0.02, -0.02, 0.24 - (shoots ? swing * 0.2 : 0));
  drawWeapon(saved.weapon);
  restore3D();
  restore3D();
}

// ----- Monsters -----
function drawSlime(enemy, time, king) {
  const color = enemy.kind.color, dark = king ? "#b52f49" : "#3f9a35";
  const wobble = Math.sin(time * 4 + enemy.x) * 0.05;
  stretch3D(1 + wobble, 1 - wobble, 1 + wobble);
  shape3D("ball", 0, 0.14, 0, 0.8, 0.16, 0.72, dark); // puddle
  for (let i = 0; i < 6; i++) shape3D("ball", Math.cos(i * 1.05) * 0.68, 0.12, Math.sin(i * 1.05) * 0.6, 0.2, 0.13, 0.2, color); // drips
  shape3D("ball", 0, 0.62, 0, 0.62, 0.62, 0.56, color, 0.12);
  shape3D("ball", 0, 0.65, 0, 0.72, 0.72, 0.65, color, 0.5, 0.35); // jelly around the outside
  shape3D("ball", -0.28, 1.02, 0.36, 0.13, 0.08, 0.06, "#ffffff", 1, 0.8); // shiny spot
  for (let i = 0; i < 4; i++) { // bubbles floating up inside
    const rise = (time * 0.35 + i * 0.27) % 1;
    shape3D("ball", Math.sin(i * 2.3) * 0.42, 0.25 + rise * 0.8, 0.5 - rise * 0.15, 0.05, 0.05, 0.04, "#ffffff", 0.8, 0.6);
  }
  drawFace(0.78, 0.52, 0.22, king ? 0.16 : 0.18, king ? "#8a1f38" : "#2f7d28", time + enemy.y, true);
  shape3D("ball", 0, 0.46, 0.56, 0.24, 0.12, 0.08, "#3a1626"); // mouth
  shape3D("ball", 0, 0.41, 0.6, 0.12, 0.05, 0.06, "#ff8fa3"); // tongue
  for (const side of [-1, 1]) shape3D("cone", side * 0.13, 0.47, 0.62, 0.05, 0.12, 0.04, "#ffffff", 0.3);
}

function drawKing(enemy, time) {
  save3D();
  stretch3D(1.1, 1.05, 1.1);
  save3D(); // the cape
  move3D(0, 0.6, -0.42);
  turnX(0.2 + Math.sin(time * 2) * 0.05);
  shape3D("box", 0, -0.08, 0, 1.35, 1, 0.08, "#6b2fb0");
  shape3D("box", 0, -0.55, 0, 1.4, 0.12, 0.12, "#ffffff");
  restore3D();
  drawSlime(enemy, time, true);
  for (let i = 0; i < 9; i++) shape3D("ball", Math.cos(i * 0.7) * 0.5, 1.08, Math.sin(i * 0.7) * 0.44, 0.1, 0.08, 0.1, "#ffffff"); // fluffy band
  shape3D("tube", 0, 1.1, 0, 0.44, 0.2, 0.4, "#ffd84d", 0.15); // crown
  for (let i = 0; i < 7; i++) {
    const a = i * 0.898 + 0.45, x = Math.cos(a) * 0.38, z = Math.sin(a) * 0.35;
    shape3D("cone", x, 1.28, z, 0.13, 0.32, 0.13, "#ffd84d", 0.15);
    shape3D("ball", x, 1.62, z, 0.055, 0.055, 0.055, i % 2 ? "#4cc9f0" : "#ff5f6d", 0.6);
  }
  shape3D("ball", 0, 1.2, 0.41, 0.09, 0.08, 0.05, "#6fd15a", 0.6);
  for (const side of [-1, 1]) shape3D("ball", side * 0.16, 0.57, 0.64, 0.17, 0.06, 0.05, "#ffffff"); // mustache
  shape3D("tube", 0.82, 0.05, 0.3, 0.045, 1.2, 0.045, "#ffd84d"); // royal stick
  shape3D("ball", 0.82, 1.32, 0.3, 0.14, 0.14, 0.14, "#8ee6ff", 0.7);
  shape3D("ball", 0.76, 0.6, 0.3, 0.14, 0.13, 0.14, enemy.kind.color);
  restore3D();
}

function drawRobot(enemy, time) {
  const color = enemy.kind.color, steel = "#c9ced9";
  for (const side of [-1, 1]) { // tank treads
    shape3D("box", side * 0.42, 0.18, 0, 0.26, 0.3, 0.85, "#3d4152");
    for (let i = 0; i < 6; i++) shape3D("box", side * 0.42, 0.18, -0.36 + ((i * 0.145 + time * 0.12) % 0.8), 0.29, 0.33, 0.04, "#5d6379");
    for (const z of [-0.24, 0, 0.24]) shape3D("ball", side * 0.56, 0.18, z, 0.03, 0.09, 0.09, steel);
  }
  shape3D("box", 0, 0.6, 0, 0.86, 0.6, 0.66, color);
  shape3D("box", 0, 0.32, 0, 0.92, 0.08, 0.72, "#b86f1a");
  shape3D("box", 0, 0.62, 0.34, 0.52, 0.34, 0.04, "#26304a"); // chest screen
  for (let i = 0; i < 5; i++) shape3D("box", -0.18 + i * 0.09, 0.62, 0.365, 0.05, 0.06 + Math.abs(Math.sin(time * 5 + i)) * 0.18, 0.02, "#6ff2a0", 1);
  for (const x of [-1, 1]) for (const y of [0.38, 0.84]) shape3D("ball", x * 0.36, y, 0.34, 0.035, 0.035, 0.03, steel); // bolts
  shape3D("tube", 0, 0.9, 0, 0.16, 0.1, 0.16, steel);
  shape3D("box", 0, 1.2, 0, 0.74, 0.46, 0.56, "#ffb857"); // head
  shape3D("box", 0, 1.22, 0.28, 0.6, 0.26, 0.04, "#26304a");
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.15, 1.22, 0.31, 0.085, 0.085, 0.04, "#ff5555", 1); // glowing eyes
    save3D(); move3D(side * 0.15, 1.36, 0.33); turnZ(side * 0.4); shape3D("box", 0, 0, 0, 0.24, 0.06, 0.06, "#7a4310"); restore3D();
    shape3D("tube", side * 0.42, 1.12, 0, 0.09, 0.16, 0.09, steel); // ears
    save3D(); // arms with claws
    move3D(side * 0.52, 0.76, 0);
    turnX(-0.9 + Math.sin(time * 3 + side) * 0.2);
    shape3D("ball", 0, 0, 0, 0.13, 0.13, 0.13, steel);
    for (let i = 1; i < 4; i++) shape3D("ball", side * 0.04, -i * 0.12, 0, 0.09, 0.05, 0.09, "#8b91a3");
    shape3D("ball", side * 0.04, -0.48, 0, 0.12, 0.1, 0.12, color);
    for (const claw of [-1, 1]) shape3D("box", side * 0.04 + claw * 0.09, -0.62, 0, 0.05, 0.2, 0.1, steel);
    restore3D();
  }
  for (let i = -2; i <= 2; i++) shape3D("box", i * 0.09, 1.04, 0.29, 0.05, 0.05, 0.03, steel); // teeth
  shape3D("tube", 0, 1.43, 0, 0.03, 0.3, 0.03, steel);
  const blink = Math.sin(time * 6) > 0;
  shape3D("ball", 0, 1.78, 0, 0.09, 0.09, 0.09, blink ? "#ff5555" : "#8a2f2f", blink ? 1 : 0);
  if (blink) shape3D("ball", 0, 1.78, 0, 0.2, 0.2, 0.2, "#ff5555", 1, 0.3);
}

function drawGhost(enemy, time) {
  const color = enemy.kind.color;
  move3D(0, 0.22 + Math.sin(time * 2.4 + enemy.x) * 0.1, 0); // floating
  shape3D("ball", 0, 0.8, 0, 0.58, 0.62, 0.52, color, 0.15);
  shape3D("ball", 0, 0.82, 0, 0.72, 0.78, 0.66, "#d9c2ff", 0.8, 0.22); // spooky glow
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9; i++) { // wavy bottom
    const a = i * 0.698 + ring * 0.35, far = 0.44 + ring * 0.05;
    shape3D("ball", Math.cos(a) * far, 0.42 - ring * 0.17 + Math.sin(time * 5 + i * 1.4) * 0.05, Math.sin(a) * far * 0.9, 0.18 - ring * 0.04, 0.2, 0.18 - ring * 0.04, ring ? "#9c70de" : color, 0.15);
  }
  for (const side of [-1, 1]) { // spooky arms
    save3D();
    move3D(side * 0.52, 0.8, 0.16);
    turnX(Math.sin(time * 3 + side) * 0.3);
    shape3D("ball", side * 0.08, 0, 0.12, 0.13, 0.12, 0.26, color, 0.15);
    for (let i = -1; i <= 1; i++) shape3D("ball", side * 0.08 + i * 0.08, -0.03, 0.38, 0.045, 0.045, 0.09, "#d9c2ff", 0.3);
    restore3D();
  }
  drawFace(0.92, 0.46, 0.2, 0.17, "#ff9a3c", time + 1.5, true);
  shape3D("ball", 0, 0.62, 0.5, 0.15, 0.13 + Math.sin(time * 4) * 0.03, 0.07, "#341a55"); // "oooo" mouth
  for (const side of [-1, 1]) shape3D("cone", side * 0.07, 0.68, 0.57, 0.035, -0.09, 0.03, "#ffffff", 0.4);
  // A bent little witch hat
  shape3D("tube", 0, 1.3, 0, 0.46, 0.06, 0.42, "#3b2a63");
  shape3D("tube", 0, 1.35, 0, 0.29, 0.1, 0.27, "#ff9a3c");
  shape3D("spike", 0, 1.4, 0, 0.28, 0.42, 0.26, "#3b2a63");
  shape3D("ball", 0.05, 1.8, -0.03, 0.08, 0.1, 0.08, "#4d3980");
  shape3D("box", 0, 1.4, 0.27, 0.13, 0.12, 0.05, "#ffe066", 0.4);
}

function drawMonster(enemy, now) {
  const time = now / 1000, spot = fighterPlace(enemy, now);
  shape3D("disc", spot.x, 0.05, spot.z, 0.82, 1, 0.72, "#000000", 0, 0.3);
  save3D();
  move3D(spot.x, spot.y, spot.z);
  turnX(leanBack);
  turnY(turnToward(enemy, hero, 0.7));
  if (enemy.danger.length && phase === "choose" && !enemy.frozen) { // puffing up to attack
    const puff = 1 + Math.abs(Math.sin(time * 5)) * 0.07;
    stretch3D(puff, puff, puff);
  }
  stretch3D(2 - spot.squash, spot.squash, 2 - spot.squash);
  save3D();
  const still = enemy.frozen ? 1 : time; // frozen monsters don't wiggle
  if (enemy.id === "boltbot") drawRobot(enemy, still);
  else if (enemy.id === "spookums") drawGhost(enemy, still);
  else if (enemy.id === "king") drawKing(enemy, still);
  else drawSlime(enemy, still, false);
  restore3D();
  if (enemy.frozen) {
    shape3D("box", 0, 0.88, 0, 1.6, 1.76, 1.5, "#a8e8ff", 0.4, 0.45);
    for (let i = 0; i < 5; i++) shape3D("cone", -0.6 + i * 0.3, 1.74, 0.5 - (i % 2) * 0.8, 0.12, 0.3 + (i % 3) * 0.12, 0.12, "#e3f8ff", 0.4);
  }
  restore3D();
}
