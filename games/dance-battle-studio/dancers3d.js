// ===== 3D DANCER SETTINGS: change these numbers and see what happens! =====
const dancerSpread = 4.2;     // how far apart the two 3D dancers stand in a battle
const dancerTurn = 0.8;       // how much they turn to face each other (0 = face you)
const jumpHeight3D = 1.3;     // how high a 3D jump goes
const cameraSpot = [0, 2.6, 10]; // battle camera: [left/right, up/down, near/far]

// ===== SETUP =====
// Some old browsers can't do 3D. Then the game uses the flat drawings instead.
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

// Where a spot in the 3D world shows up on the flat screen (for words and labels).
function toScreen(x, y, z) {
  const m = cameraMatrix;
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  return { x: (cx / cw * 0.5 + 0.5) * canvas.width, y: (0.5 - cy / cw * 0.5) * canvas.height };
}

// ===== TRICK LOOKS =====
// For every trick: where the legs point, where the arms point, and how the whole body moves.
//   leg(side, p) and arm(side, p) give [forward, out]: forward swings it to the front (negative),
//   out swings it to the side. side is 1 or -1. p goes from 0 to 1 during the trick.
//   body(p) can give: up (lift), drop (go down), spin (turn around), flip (backflip),
//   roll (cartwheel) and back (slide backwards).
const wave = (p, times) => Math.sin(p * Math.PI * 2 * times); // goes up and down "times" times

const trickLooks = {
  kick: {
    leg: (s) => (s === 1 ? [-1.5, 0.1] : [0.15, -0.1]),
    arm: (s) => [0, s * 1.2],
    body: () => ({}),
  },
  spin: {
    leg: () => [0, 0],
    arm: (s) => [0, s * 1.55],
    body: (p) => ({ spin: p * Math.PI * 4 }),
  },
  jump: {
    leg: (s) => [-0.9, s * 0.15],
    arm: (s) => [0, s * 2.8],
    body: (p) => ({ up: Math.sin(p * Math.PI) * jumpHeight3D }),
  },
  disco: {
    leg: (s) => [0, s * 0.35],
    arm: (s) => (s === 1 ? [-0.3, 2.5] : [0.2, -0.6]),
    body: (p) => ({ slide: wave(p, 3) * 0.15 }),
  },
  moonwalk: {
    leg: (s, p) => [s * wave(p, 3) * 0.45, 0],
    arm: (s, p) => [-s * wave(p, 3) * 0.3, s * 0.2],
    body: (p) => ({ back: p * 1.2 }),
  },
  robot: {
    leg: (s) => [0, s * 0.1],
    arm: (s, p) => [(s === 1) === (Math.floor(p * 4) % 2 === 0) ? -1.57 : -0.2, s * 0.15],
    body: (p) => ({ spin: Math.floor(p * 4) % 2 === 0 ? 0.4 : -0.4 }), // stiff, jerky turns
  },
  wave: {
    leg: (s) => [0, s * 0.1],
    arm: (s, p) => [0, s * (1.6 + Math.sin(p * Math.PI * 6 + s) * 0.6)],
    body: (p) => ({ up: Math.abs(wave(p, 3)) * 0.1 }),
  },
  floss: {
    leg: (s) => [0, s * 0.1],
    arm: (s, p) => [s * 0.5, wave(p, 4) * 0.9],
    body: (p) => ({ slide: -wave(p, 4) * 0.15 }),
  },
  split: {
    leg: (s) => [0, s * 1.5],
    arm: (s) => [0, s * 2.6],
    body: (p) => ({ drop: Math.min(1, Math.sin(p * Math.PI) * 1.8) * 0.85 }),
  },
  cartwheel: {
    leg: (s) => [0, s * 0.6],
    arm: (s) => [0, s * 2.9],
    body: (p) => ({ roll: p * Math.PI * 2, up: Math.sin(p * Math.PI) * 0.3 }),
  },
  backflip: {
    leg: () => [-0.9, 0],
    arm: (s) => [0, s * 2.8],
    body: (p) => ({ flip: -p * Math.PI * 2, up: Math.sin(p * Math.PI) * 1.4 }),
  },
  headspin: {
    leg: (s) => [0, s * 0.5],
    arm: (s) => [0, s * 2.6],
    body: (p) => ({ roll: Math.PI, up: -0.15, spin: p * Math.PI * 6 }), // upside down!
  },
};

// Standing or walking: legs step and arms swing with "bob" (-1 to 1).
const standingLook = {
  leg: (s, bob) => [s * bob * 0.25, s * 0.06],
  arm: (s, bob) => [-s * bob * 0.4, s * 0.25],
};

// ===== BODY PARTS =====
// An arm or leg: a box hanging down from a joint, with a ball (hand or shoe) on the end.
function limb3D(x, y, angles, length, thickness, color, endColor, endSize) {
  save3D();
  move3D(x, y, 0);
  turnZ(angles[1]);
  turnX(angles[0]);
  shape3D("box", 0, -length / 2, 0, thickness, length, thickness, color);
  shape3D("ball", 0, -length, 0, endSize, endSize, endSize, endColor);
  restore3D();
}

// ===== ONE 3D DANCER =====
// x and z: where she stands. turn: which way she faces. bobPhase: makes her step and bounce.
// size: 1 for grown-ups, smaller for the kids.
function drawDancer3D(d, x, turn, bobPhase, z = 0, size = 1) {
  let { combo, legs, arms, progress } = readPose(d);
  if (d.kickTimer > 0 && !legs) { // a kick on its own
    legs = arms = "kick";
    progress = 1 - d.kickTimer / kickTime;
  }
  const bob = Math.sin(bobPhase * Math.PI);
  const legLook = trickLooks[legs];
  const armLook = trickLooks[arms];

  // How the whole body moves. A combo uses its lift and spin.
  let body = {};
  if (combo) {
    body = {
      up: combo.lift ? Math.sin(progress * Math.PI) * jumpHeight3D : 0,
      spin: combo.spin ? progress * Math.PI * 6 : 0,
    };
  } else if (legLook) {
    body = legLook.body(progress);
  }

  save3D();
  const y = Math.abs(bob) * 0.06 + (body.up || 0) - (body.drop || 0);
  move3D(x + (body.slide || 0), y, z);
  stretch3D(size, size, size);
  turnY(turn + (body.spin || 0));
  if (body.back) move3D(0, 0, -body.back);
  if (body.roll || body.flip) {
    // Turn around her middle, not her feet.
    move3D(0, 1.1, 0);
    turnZ(body.roll || 0);
    turnX(body.flip || 0);
    move3D(0, -1.1, 0);
  }
  const c = d.colors;

  // Legs and shoes.
  for (const side of [1, -1]) {
    const angles = legLook ? legLook.leg(side, progress) : standingLook.leg(side, bob);
    limb3D(side * 0.15, 0.95, angles, 0.85, 0.2, hexColor(c.pants), hexColor(c.shoes), 0.13);
  }

  // Body: a shirt with a gold star.
  shape3D("box", 0, 1.32, 0, 0.5, 0.75, 0.3, hexColor(c.shirt));
  shape3D("ball", 0, 1.42, 0.16, 0.08, 0.08, 0.03, "#ffd700", 0.6);

  // Arms and hands.
  for (const side of [1, -1]) {
    const angles = armLook ? armLook.arm(side, progress) : standingLook.arm(side, bob);
    limb3D(side * 0.33, 1.62, angles, 0.62, 0.13, hexColor(c.skin), hexColor(c.skin), 0.09);
  }

  // Head, face and hair.
  shape3D("ball", 0, 2.0, 0, 0.3, 0.3, 0.3, hexColor(c.skin));
  shape3D("ball", 0.1, 2.04, 0.27, 0.045, 0.045, 0.03, "#222222");   // eyes
  shape3D("ball", -0.1, 2.04, 0.27, 0.045, 0.045, 0.03, "#222222");
  shape3D("box", 0, 1.9, 0.28, 0.12, 0.03, 0.02, "#a0303a");          // smile
  shape3D("ball", 0.17, 1.94, 0.24, 0.05, 0.035, 0.02, "#ff9bb5");    // rosy cheeks
  shape3D("ball", -0.17, 1.94, 0.24, 0.05, 0.035, 0.02, "#ff9bb5");
  shape3D("ball", 0, 2.1, -0.07, 0.32, 0.26, 0.3, hexColor(c.hair));  // hair on top
  shape3D("ball", 0.26, 1.96, -0.04, 0.09, 0.2, 0.14, hexColor(c.hair));  // hair on the sides
  shape3D("ball", -0.26, 1.96, -0.04, 0.09, 0.2, 0.14, hexColor(c.hair));
  shape3D("ball", bob * 0.06, 1.95, -0.42, 0.14, 0.28, 0.14, hexColor(c.hair)); // ponytail
  shape3D("ball", 0, 2.24, -0.3, 0.09, 0.07, 0.07, "#ff69b4");        // hair bow

  restore3D();
}

// ===== THE BATTLE STAGE =====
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

  drawDiscoBall3D(0, 4.3, -3);
}

// A disco ball with little colored lights going around it.
function drawDiscoBall3D(x, y, z) {
  shape3D("ball", x, y, z, 0.45, 0.45, 0.45, "#d8d8e8", 0.3);
  for (let i = 0; i < 6; i++) {
    const angle = discoSpin * 1.5 + (i * Math.PI) / 3;
    shape3D("ball", x + Math.cos(angle) * 6, y - 1.3 + Math.sin(angle * 2) * 0.5, z - 1.3, 0.25, 0.25, 0.05,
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
