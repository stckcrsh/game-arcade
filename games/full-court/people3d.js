// ===== THE PLAYERS =====
// The front of a player points toward +z. Arms and legs have two parts, so knees and elbows bend.
const skinColors = ["#8d5a3b", "#f0c39a", "#5c3a24", "#d99a6c", "#b97a50"];
const hairColors = ["#1b1b1b", "#6b3f1d", "#101010", "#d9b44a", "#3a2415"];
const shoeColors = ["#ffffff", "#ffd166", "#1b1b2f", "#06d6a0", "#ff8fab"];
const darkColors = ["#a01f2c", "#1746a8"]; // the stripes on each team's clothes

function drawLeg(side, hip, knee, skin, p) {
  save3D();
  move3D(side * 0.15, 0.95, 0);
  turnX(hip);
  shape3D("ball", 0, -0.12, 0, 0.165, 0.24, 0.17, teamColors[p.team]); // shorts
  shape3D("box", side * 0.155, -0.14, 0, 0.03, 0.3, 0.09, "#ffffff", 0.2); // stripe
  shape3D("ball", 0, -0.27, 0, 0.105, 0.2, 0.11, skin);
  move3D(0, -0.43, 0);
  turnX(knee);
  shape3D("ball", 0, 0, 0.01, 0.09, 0.09, 0.095, p.spot % 3 === 0 ? darkColors[p.team] : skin); // knee, or a knee pad
  shape3D("ball", 0, -0.18, -0.01, 0.08, 0.22, 0.09, skin);
  shape3D("ball", 0, -0.32, 0, 0.082, 0.11, 0.085, "#ffffff"); // sock
  const shoe = shoeColors[(p.i * 3) % 5];
  shape3D("ball", 0, -0.43, 0.06, 0.1, 0.085, 0.18, shoe);
  shape3D("box", 0, -0.49, 0.06, 0.17, 0.045, 0.33, shoe === "#ffffff" ? darkColors[p.team] : "#ffffff");
  restore3D();
}

function drawArm(side, forward, out, elbow, skin, p) {
  save3D();
  move3D(side * 0.33, 1.6, 0);
  turnZ(side * out);
  turnX(forward);
  shape3D("ball", 0, -0.02, 0, 0.115, 0.115, 0.115, skin); // shoulder
  shape3D("ball", 0, -0.17, 0, 0.075, 0.2, 0.08, skin);
  move3D(0, -0.33, 0);
  turnX(elbow);
  shape3D("ball", 0, -0.14, 0, 0.065, 0.18, 0.068, skin);
  if (p.spot % 2 === 0) shape3D("ball", 0, -0.23, 0, 0.075, 0.045, 0.078, "#ffffff"); // wristband
  shape3D("ball", 0, -0.33, 0, 0.065, 0.09, 0.05, skin); // hand
  shape3D("ball", -side * 0.06, -0.3, 0.02, 0.025, 0.05, 0.025, skin); // thumb
  restore3D();
}

function drawHair(style, color) {
  if (style === 1) { shape3D("ball", 0, 0.12, -0.08, 0.31, 0.28, 0.27, color); return; } // big round hair
  shape3D("ball", 0, 0.08, -0.04, 0.22, 0.2, 0.21, color);
  if (style === 2) shape3D("box", 0, 0.24, -0.02, 0.34, 0.14, 0.32, color); // flat top
  if (style === 3) { // ponytail
    shape3D("ball", 0, 0.12, -0.25, 0.08, 0.08, 0.08, "#ffffff");
    shape3D("ball", 0, -0.02, -0.32, 0.08, 0.2, 0.08, color);
  }
  if (style === 4) for (let i = 0; i < 5; i++) shape3D("ball", -0.16 + i * 0.08, 0.24, -0.02, 0.06, 0.1, 0.12, color); // curls
}

function drawHead(p, skin) {
  shape3D("ball", 0, 1.74, 0, 0.09, 0.12, 0.09, skin); // neck
  save3D();
  move3D(0, 1.97, 0);
  if (p.charging) turnX(-0.3); // look up at the hoop
  shape3D("ball", 0, 0, 0, 0.2, 0.235, 0.205, skin);
  drawHair(p.look, hairColors[(p.i + p.team) % 5]);
  const blink = (gameClock + p.i * 1.3) % 3.4 < 0.12;
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.2, -0.01, 0, 0.035, 0.055, 0.04, skin); // ears
    shape3D("ball", side * 0.075, 0.02, 0.175, 0.045, blink ? 0.008 : 0.045, 0.03, "#ffffff");
    if (!blink) shape3D("ball", side * 0.075, 0.015, 0.2, 0.022, 0.028, 0.015, "#1a120c");
    shape3D("box", side * 0.075, 0.085, 0.19, 0.08, 0.018, 0.03, "#1b1b1b"); // eyebrows
  }
  shape3D("ball", 0, -0.045, 0.205, 0.03, 0.035, 0.035, skin); // nose
  shape3D("box", 0, -0.12, 0.178, 0.09, 0.02, 0.03, "#6e2a26"); // mouth
  if (p.spot % 2 === 1) shape3D("ball", 0, 0.105, 0, 0.225, 0.035, 0.225, "#ffffff"); // headband
  restore3D();
}

function drawPlayer(p, seconds) {
  // Work out how fast this player is really going, to swing the legs.
  const speed = seconds > 0 ? Math.hypot(p.x - (p.lastX ?? p.x), p.z - (p.lastZ ?? p.z)) / seconds : 0;
  p.lastX = p.x; p.lastZ = p.z;
  p.pace = (p.pace || 0) * 0.85 + Math.min(speed, 9) * 0.15;
  p.steps = (p.steps || 0) + p.pace * seconds * 2.1;
  p.look = (p.i * 2 + p.team) % 5;
  const running = Math.min(1, p.pace / 5);
  const swing = Math.sin(p.steps) * running;
  const skin = skinColors[(p.i * 2 + p.team) % 5];
  const jump = Math.sin(p.hop / 0.5 * Math.PI) * 0.75;
  const holding = ball.holder === p.i;
  const holder = players[ball.holder];
  const guarding = holder && holder.team !== p.team && distance(p, holder) < 3;
  const armsUp = p.charging || p.hop > 0.05;

  shape3D("disc", p.x, 0.05, p.z, 0.5 - jump * 0.2, 1, 0.42 - jump * 0.2, "#000000", 0, 0.35);
  if (p.i === myPlayer && isPlaying()) {
    const pulse = 0.8 + Math.sin(gameClock * 5) * 0.06;
    shape3D("disc", p.x, 0.045, p.z, pulse, 1, pulse, "#ffe066", 1, 0.55);
  }

  // Knees bend more when getting ready to shoot or guarding.
  const crouch = p.charging ? 0.35 : guarding ? 0.4 : 0.08;
  const bounce = Math.abs(Math.cos(p.steps)) * 0.06 * running;
  const kick = p.hop > 0.05 ? 0.5 : 0;
  save3D();
  move3D(p.x, jump + bounce - (1 - Math.cos(crouch)) * 0.9, p.z);
  turnY(p.face);
  drawLeg(-1, swing * 0.85 - crouch, Math.max(0, -swing) * 1.3 + crouch * 2 + kick, skin, p);
  drawLeg(1, -swing * 0.85 - crouch, Math.max(0, swing) * 1.3 + crouch * 2 + kick, skin, p);

  // The top half leans into a run.
  move3D(0, 0.95, 0);
  turnX(running * 0.16 + (guarding ? 0.2 : 0));
  turnY(swing * 0.12);
  move3D(0, -0.95, 0);
  drawShirt(p);

  const breathe = Math.sin(gameClock * 2.5 + p.i) * 0.04;
  if (armsUp) {
    drawArm(-1, -2.55, 0.05, -0.55, skin, p);
    drawArm(1, -2.75, -0.05, p.charging ? -0.7 : -0.15, skin, p);
  } else if (guarding) { // hands out to block the way
    drawArm(-1, -0.5 + breathe, 1.15, -0.5, skin, p);
    drawArm(1, -0.5 - breathe, 1.15, -0.5, skin, p);
  } else {
    drawArm(-1, -swing * 0.9 + breathe, 0.12, -0.35 - running * 0.9, skin, p);
    // The dribbling hand goes up and down with the ball.
    if (holding) drawArm(1, -0.55 - ball.y * 0.25, 0.1, -0.5 - ball.y * 0.4, skin, p);
    else drawArm(1, swing * 0.9 - breathe, 0.12, -0.35 - running * 0.9, skin, p);
  }
  drawHead(p, skin);
  restore3D();
}

function drawShirt(p) {
  const color = teamColors[p.team];
  shape3D("ball", 0, 0.99, 0, 0.27, 0.17, 0.2, color); // top of the shorts
  shape3D("ball", 0, 1.07, 0, 0.262, 0.05, 0.195, "#ffffff"); // waistband
  shape3D("ball", 0, 1.34, 0, 0.3, 0.37, 0.2, color); // shirt
  shape3D("ball", 0, 1.61, 0, 0.13, 0.07, 0.12, "#ffffff"); // collar
  for (const side of [-1, 1]) shape3D("ball", side * 0.24, 1.33, 0, 0.07, 0.26, 0.13, darkColors[p.team]); // side stripes
  for (const turn of [0, Math.PI]) { // a number on the front and the back
    save3D();
    turnY(turn);
    move3D(0, 1.38, 0.2);
    drawNumber(p.i + 1, 0.22, "#ffffff");
    restore3D();
  }
}
