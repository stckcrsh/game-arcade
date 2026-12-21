// ===== 3D BATTLE SETTINGS: change these numbers and see what happens! =====
const dancerSpread = 4.2;     // how far apart the two 3D dancers stand
const dancerTurn = 0.8;       // how much they turn to face each other (0 = face you)
const jumpHeight3D = 1.3;     // how high a 3D jump goes
const cameraSpot = [0, 2.6, 10]; // where the camera is: [left/right, up/down, near/far]

// ===== SETUP =====
// Some old browsers can't do 3D. Then battles use the flat dancers instead.
const has3D = gl !== null;
if (has3D) setUp3D();

function show3D(on) {
  view3D.style.display = on && has3D ? "block" : "none";
}

// The 3D kit only understands colors like "#ff69b4", so turn names like "hotpink" into that.
const hexCache = {};
function hexColor(name) {
  if (!hexCache[name]) {
    pen.fillStyle = "#000000";
    pen.fillStyle = name; // the browser turns the name into "#rrggbb" for us
    hexCache[name] = pen.fillStyle;
  }
  return hexCache[name];
}

// ===== BODY PARTS =====
// An arm or leg: a box hanging down from a joint, with a ball (hand or shoe) on the end.
// "forward" swings it to the front (negative) or back, "out" swings it out to the side.
function limb3D(x, y, forward, out, length, thickness, color, endColor, endSize) {
  save3D();
  move3D(x, y, 0);
  turnZ(out);
  turnX(forward);
  shape3D("box", 0, -length / 2, 0, thickness, length, thickness, color);
  shape3D("ball", 0, -length, 0, endSize, endSize, endSize, endColor);
  restore3D();
}

// Where each leg and arm points for each move. side is 1 or -1 (front or back).
function legAngles(legs, kicking, side, beatBob) {
  if (kicking) return side === 1 ? { forward: -1.5, out: 0.1 } : { forward: 0.15, out: -0.1 };
  if (legs === "jump") return { forward: -0.9, out: side * 0.15 };
  if (legs === "spin") return { forward: 0, out: 0 };
  if (legs === "disco") return { forward: 0, out: side * 0.35 };
  return { forward: side * beatBob * 0.25, out: side * 0.06 }; // stepping to the beat
}

function armAngles(arms, kicking, side, beatBob) {
  if (arms === "jump") return { forward: 0, out: side * 2.8 };     // both arms up high
  if (arms === "spin") return { forward: 0, out: side * 1.55 };    // straight out
  if (arms === "disco") return side === 1 ? { forward: -0.3, out: 2.5 } : { forward: 0.2, out: -0.6 };
  if (kicking) return { forward: 0, out: side * 1.2 };             // out for balance
  return { forward: -side * beatBob * 0.4, out: side * 0.25 };     // swinging to the beat
}

// ===== ONE 3D DANCER =====
function drawDancer3D(d, x, turn, beatPhase) {
  const { combo, legs, arms, lifting, spinning, progress } = readPose(d);
  const kicking = d.kickTimer > 0 || legs === "kick";
  const beatBob = Math.sin(beatPhase * Math.PI); // goes -1 to 1 and back on every 2 beats
  const c = d.colors;

  save3D();
  let y = Math.abs(beatBob) * 0.06;                          // a little bounce on the beat
  if (lifting) y += Math.sin(progress * Math.PI) * jumpHeight3D;
  const sway = arms === "disco" ? Math.sin(progress * Math.PI * 6) * 0.15 : 0;
  move3D(x + sway, y, 0);
  turnY(turn);
  if (spinning) turnY(progress * Math.PI * 2 * (combo ? 3 : 2)); // two full turns (three in a combo)

  // Legs and shoes.
  for (const side of [1, -1]) {
    const leg = legAngles(legs, kicking, side, beatBob);
    limb3D(side * 0.15, 0.95, leg.forward, leg.out, 0.85, 0.2, hexColor(c.pants), hexColor(c.shoes), 0.13);
  }

  // Body: a shirt with a gold star.
  shape3D("box", 0, 1.32, 0, 0.5, 0.75, 0.3, hexColor(c.shirt));
  shape3D("ball", 0, 1.42, 0.16, 0.08, 0.08, 0.03, "#ffd700", 0.6);

  // Arms and hands.
  for (const side of [1, -1]) {
    const arm = armAngles(arms, kicking, side, beatBob);
    limb3D(side * 0.33, 1.62, arm.forward, arm.out, 0.62, 0.13, hexColor(c.skin), hexColor(c.skin), 0.09);
  }

  // Head, face and hair.
  shape3D("ball", 0, 2.0, 0, 0.3, 0.3, 0.3, hexColor(c.skin));
  shape3D("ball", 0.1, 2.04, 0.27, 0.045, 0.045, 0.03, "#222222");   // eyes
  shape3D("ball", -0.1, 2.04, 0.27, 0.045, 0.045, 0.03, "#222222");
  shape3D("box", 0, 1.9, 0.28, 0.12, 0.03, 0.02, "#a0303a");          // smile
  shape3D("ball", 0.17, 1.94, 0.24, 0.05, 0.035, 0.02, "#ff9bb5");    // rosy cheeks
  shape3D("ball", -0.17, 1.94, 0.24, 0.05, 0.035, 0.02, "#ff9bb5");
  shape3D("ball", 0, 2.1, -0.07, 0.32, 0.26, 0.3, hexColor(c.hair));  // hair on top
  const ponytailSwing = Math.sin(beatPhase * Math.PI) * 0.06;
  shape3D("ball", 0.26, 1.96, -0.04, 0.09, 0.2, 0.14, hexColor(c.hair));  // hair on the sides
  shape3D("ball", -0.26, 1.96, -0.04, 0.09, 0.2, 0.14, hexColor(c.hair));
  shape3D("ball", ponytailSwing, 1.95, -0.42, 0.14, 0.28, 0.14, hexColor(c.hair)); // ponytail
  shape3D("ball", 0, 2.24, -0.3, 0.09, 0.07, 0.07, "#ff69b4");        // hair bow

  restore3D();
}

// ===== THE STAGE =====
function drawStage3D(beatPhase) {
  shape3D("box", 0, -0.05, 0, 24, 0.1, 10, "#3b2416");   // wooden floor
  shape3D("box", 0, 4, -4.5, 24, 9, 0.2, "#2a1145");     // back wall

  // A row of floor lights that flash on every beat.
  const flash = 1 - (beatPhase % 1);
  for (let i = 0; i < 9; i++) {
    const color = laneColors[(i + Math.floor(beatPhase)) % laneColors.length];
    shape3D("box", -8 + i * 2, 0.02, 2.5, 1.8, 0.05, 1.2, color, flash * 0.8);
  }

  // Spotlights on each dancer: see-through cones, pink for you and turquoise for the rival.
  shape3D("cone", -dancerSpread, 0, 0, 1.4, 7, 1.4, "#ff69b4", 1, 0.13);
  shape3D("cone", dancerSpread, 0, 0, 1.4, 7, 1.4, "#40e0d0", 1, 0.13);

  // A disco ball with little colored lights going around it.
  shape3D("ball", 0, 4.3, -3, 0.45, 0.45, 0.45, "#d8d8e8", 0.3);
  for (let i = 0; i < 6; i++) {
    const angle = discoSpin * 1.5 + (i * Math.PI) / 3;
    shape3D("ball", Math.cos(angle) * 6, 3 + Math.sin(angle * 2) * 0.5, -4.3, 0.25, 0.25, 0.05,
      laneColors[i % laneColors.length], 1);
  }
}

// ===== DRAW THE WHOLE 3D BATTLE =====
function drawBattle3D() {
  const beatPhase = Math.max(0, battle.time / battle.secondsPerBeat);
  startFrame(cameraSpot, [0, 1.5, 0], "#1a0b2e");
  drawStage3D(beatPhase);
  drawDancer3D(player, -dancerSpread, dancerTurn, beatPhase);
  drawDancer3D(rival, dancerSpread, -dancerTurn, beatPhase);
  finishFrame();
}
