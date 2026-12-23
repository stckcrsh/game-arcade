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
// Ghost copies (in combos) are see-through and all one color. These say how to draw the next part.
let partAlpha = 1;      // 1 = solid, 0.3 = mostly see-through
let partColor = null;   // null = normal colors, or one color for the whole ghost

function part(name, x, y, z, sx, sy, sz, color, glow = 0) {
  if (partColor) shape3D(name, x, y, z, sx, sy, sz, partColor, 0.8, partAlpha);
  else shape3D(name, x, y, z, sx, sy, sz, color, glow, partAlpha);
}

// An arm or leg: a box hanging down from a joint, with a ball (hand or shoe) on the end.
function limb3D(x, y, angles, length, thickness, color, endColor, endSize) {
  save3D();
  move3D(x, y, 0);
  turnZ(angles[1]);
  turnX(angles[0]);
  part("box", 0, -length / 2, 0, thickness, length, thickness, color);
  part("ball", 0, -length, 0, endSize, endSize, endSize, endColor);
  restore3D();
}

// A combo moves the body like BOTH tricks at once: jumps go up, and spins and flips add together.
function mixBodies(a, b) {
  return {
    up: Math.max(a.up || 0, b.up || 0),
    drop: Math.max(a.drop || 0, b.drop || 0),
    spin: (a.spin || 0) + (b.spin || 0),
    flip: (a.flip || 0) + (b.flip || 0),
    roll: (a.roll || 0) + (b.roll || 0),
    back: (a.back || 0) + (b.back || 0),
    slide: (a.slide || 0) + (b.slide || 0),
  };
}

// ===== ONE 3D DANCER =====
// x and z: where she stands. turn: which way she faces. bobPhase: makes her step and bounce.
// size: 1 for grown-ups, smaller for the kids.
// ghost: for the see-through copies that follow a combo: { back, color, alpha }.
function drawDancer3D(d, x, turn, bobPhase, z = 0, size = 1, ghost = null) {
  let { combo, legs, arms, progress } = readPose(d);
  if (d.kickTimer > 0 && !legs) { // a kick on its own
    legs = arms = "kick";
    progress = 1 - d.kickTimer / kickTime;
  }
  if (ghost) progress = Math.max(0, progress - ghost.back); // ghosts are a moment behind
  const bob = Math.sin(bobPhase * Math.PI);
  const legLook = trickLooks[legs];
  const armLook = trickLooks[arms];

  // How the whole body moves.
  let body = {};
  if (combo) {
    const lookA = trickLooks[combo.moves[0]];
    const lookB = trickLooks[combo.moves[1]];
    body = mixBodies(lookA ? lookA.body(progress) : {}, lookB ? lookB.body(progress) : {});
  } else if (legLook) {
    body = legLook.body(progress);
  }

  partAlpha = ghost ? ghost.alpha : 1;
  partColor = ghost ? ghost.color : null;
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
  part("box", 0, 1.32, 0, 0.5, 0.75, 0.3, hexColor(c.shirt));
  part("ball", 0, 1.42, 0.16, 0.08, 0.08, 0.03, "#ffd700", 0.6);

  // Arms and hands.
  for (const side of [1, -1]) {
    const angles = armLook ? armLook.arm(side, progress) : standingLook.arm(side, bob);
    limb3D(side * 0.33, 1.62, angles, 0.62, 0.13, hexColor(c.skin), hexColor(c.skin), 0.09);
  }

  // Head, face and hair.
  part("ball", 0, 2.0, 0, 0.3, 0.3, 0.3, hexColor(c.skin));
  if (!ghost) {
    part("ball", 0.1, 2.04, 0.27, 0.045, 0.045, 0.03, "#222222");   // eyes
    part("ball", -0.1, 2.04, 0.27, 0.045, 0.045, 0.03, "#222222");
    part("box", 0, 1.9, 0.28, 0.12, 0.03, 0.02, "#a0303a");          // smile
    part("ball", 0.17, 1.94, 0.24, 0.05, 0.035, 0.02, "#ff9bb5");    // rosy cheeks
    part("ball", -0.17, 1.94, 0.24, 0.05, 0.035, 0.02, "#ff9bb5");
  }
  part("ball", 0, 2.1, -0.07, 0.32, 0.26, 0.3, hexColor(c.hair));  // hair on top
  part("ball", 0.26, 1.96, -0.04, 0.09, 0.2, 0.14, hexColor(c.hair));  // hair on the sides
  part("ball", -0.26, 1.96, -0.04, 0.09, 0.2, 0.14, hexColor(c.hair));
  part("ball", bob * 0.06, 1.95, -0.42, 0.14, 0.28, 0.14, hexColor(c.hair)); // ponytail
  part("ball", 0, 2.24, -0.3, 0.09, 0.07, 0.07, "#ff69b4");        // hair bow
  if (christmas) {
    // A Santa hat, tipped back a little so you can still see the face.
    part("ball", 0, 2.27, -0.04, 0.33, 0.07, 0.31, "#ffffff");       // fluffy edge
    save3D();
    move3D(0, 2.28, -0.06);
    turnX(-0.45);
    part("cone", 0, 0, 0, 0.29, 0.55, 0.29, "#e02b2b");
    part("ball", 0, 0.55, 0, 0.09, 0.09, 0.09, "#ffffff");          // pom-pom
    restore3D();
  }

  restore3D();
  partAlpha = 1;
  partColor = null;
}

// ===== COMBO EFFECTS: what makes combos look cool! =====
const rainbow = ["#ff3b3b", "#ff9f1a", "#ffe23b", "#4cff6a", "#3bc8ff", "#7a5cff", "#ff5cd6"];

function drawComboEffects3D(d, x, turn, z) {
  const { combo, progress } = readPose(d);
  if (!combo) return;
  const fade = 1 - progress;

  // Three see-through rainbow ghosts that follow just behind her.
  ["#ff4fa3", "#c77dff", "#4fc3ff"].forEach((color, i) => {
    drawDancer3D(d, x, turn, 0, z, 1, { back: 0.07 * (i + 1), color, alpha: 0.4 - i * 0.1 });
  });

  // A beam of light from the sky.
  shape3D("cone", x, 0, z, 1.1, 10, 1.1, "#fff3a0", 1, 0.2 * fade);

  // A shockwave ring on the floor that grows bigger.
  const ringSize = 0.4 + progress * 4;
  shape3D("disc", x, 0.03, z, ringSize, 1, ringSize, "#ffffff", 1, 0.45 * fade);

  // A ring of rainbow lights spinning around her and rising up.
  for (let i = 0; i < 10; i++) {
    const angle = progress * 12 + (i * Math.PI * 2) / 10;
    shape3D("ball", x + Math.cos(angle) * 1.3, 0.3 + progress * 2.2, z + Math.sin(angle) * 1.3,
      0.13, 0.13, 0.13, rainbow[i % rainbow.length], 1);
  }

  // A burst of stars flying out at the start.
  if (progress < 0.5) {
    for (let i = 0; i < 16; i++) {
      const around = i * 2.4;                  // spread them all around
      const upDown = Math.sin(i * 1.7) * 0.8;
      const far = progress * 7;
      shape3D("ball", x + Math.cos(around) * far, 1.3 + upDown * far, z + Math.sin(around) * far * 0.5,
        0.1, 0.1, 0.1, i % 2 ? "#ffffff" : "#ffd700", 1, 1 - progress * 2);
    }
  }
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
