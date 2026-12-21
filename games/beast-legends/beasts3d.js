// ============================================================
//  BEASTS 3D: a 3D body for every beast, built from simple shapes.
//  shape3D(shape, x, y, z, width, height, length, color, glow, seeThrough)
//  Shapes: box, ball, cone (tip points up), disc, wing, tube.
//  x is sideways, y is UP, z is toward the beast's FRONT.
//  A glow of 1 makes a shape shine. "time" makes things move.
//  save3D / move3D / turnX/Y/Z / restore3D bend parts like arms and tails.
// ============================================================

// Which model draws which beast. A new beast needs a line here too.
const beastModels = {
  Blazefang: modelBlazefang,
  Tidalon: modelTidalon,
  Thornclaw: modelThornclaw,
  Voltwing: modelVoltwing,
  Boulderhorn: modelBoulderhorn,
  Frostail: modelFrostail,
  Magmaroar: modelMagmaroar,
  Krakenox: modelKrakenox,
  Stormtalon: modelStormtalon,
  Glaciamoth: modelGlaciamoth,
  Shadowpounce: modelShadowpounce,
  Dracoblaze: modelDracoblaze,
};

// ===== PARTS USED BY MANY BEASTS =====
function eyes3D(y, z, gap, size, irisColor) {
  for (const side of [-1, 1]) {
    shape3D("ball", side * gap, y, z, size, size * 1.15, size, "#ffffff", 0.8);
    shape3D("ball", side * gap, y, z + size * 0.75, size * 0.55, size * 0.65, size * 0.45, irisColor, 0.5);
    shape3D("ball", side * gap, y, z + size * 0.95, size * 0.25, size * 0.35, size * 0.2, "#111111");
    shape3D("ball", side * gap + size * 0.2, y + size * 0.3, z + size * 1.05, size * 0.15, size * 0.15, size * 0.1, "#ffffff", 1);
  }
}

// Slanted eyebrows make a beast look tough.
function brows3D(y, z, gap, color) {
  for (const side of [-1, 1]) {
    save3D();
    move3D(side * gap, y, z);
    turnZ(side * 0.4);
    shape3D("box", 0, 0, 0, gap * 1.3, 0.05, 0.08, color);
    restore3D();
  }
}

function legs3D(spreadX, frontZ, backZ, height, thick, color) {
  for (const x of [-spreadX, spreadX]) {
    for (const z of [frontZ, backZ]) shape3D("box", x, height / 2, z, thick, height, thick, color);
  }
}

// A flickering flame. "seed" makes each flame flicker at a different moment.
function flame3D(x, y, z, size, time, seed) {
  const flicker = 1 + Math.sin(time * 15 + seed * 2) * 0.2;
  shape3D("cone", x, y, z, size * 0.6, size * 1.7 * flicker, size * 0.6, "#ff6a1a", 1);
  shape3D("ball", x, y + size * 0.2, z, size * 0.45, size * 0.45, size * 0.45, "#ffd23a", 1);
}

// A wing that flaps. side is -1 for left, 1 for right.
function wing3D(side, x, y, z, size, flap, color) {
  save3D();
  move3D(side * x, y, z);
  turnZ(side * flap);
  stretch3D(side * size, size, size);
  shape3D("wing", 0, 0, 0, 1, 1, 1, color);
  restore3D();
}

// A part pointing a different way: tilt forward (+) or back (-), then draw a cone.
function tiltedCone(x, y, z, tilt, width, height, color, glow = 0) {
  save3D();
  move3D(x, y, z);
  turnX(tilt);
  shape3D("cone", 0, 0, 0, width, height, width, color, glow);
  restore3D();
}

// ===== FIRE =====
function modelBlazefang(time) { // a wolf with a burning mane
  legs3D(0.25, 0.4, -0.4, 0.6, 0.17, "#3d3d48");
  shape3D("ball", 0, 0.85, 0, 0.42, 0.4, 0.72, "#5a5a6a");
  shape3D("ball", 0, 0.78, 0.15, 0.32, 0.3, 0.5, "#c9c9d6"); // light chest
  shape3D("ball", 0, 1.3, 0.72, 0.34, 0.32, 0.36, "#5a5a6a"); // head
  shape3D("ball", 0, 1.2, 1.02, 0.17, 0.13, 0.22, "#c9c9d6"); // snout
  shape3D("ball", 0, 1.25, 1.22, 0.06, 0.05, 0.05, "#111111"); // nose
  for (const side of [-1, 1]) {
    tiltedCone(side * 0.2, 1.5, 0.65, -0.2, 0.11, 0.32, "#3d3d48");
    tiltedCone(side * 0.2, 1.53, 0.68, -0.2, 0.06, 0.22, "#ff6a1a", 1);
  }
  eyes3D(1.38, 0.98, 0.15, 0.08, "#ff6a00");
  brows3D(1.5, 1.03, 0.15, "#222222");
  for (let i = 0; i < 5; i++) flame3D(0, 1.12, 0.5 - i * 0.25, 0.24, time, i); // mane
  save3D(); // the tail wags
  move3D(0, 1.0, -0.65);
  turnZ(Math.sin(time * 6) * 0.3);
  turnX(-0.8);
  shape3D("cone", 0, 0, 0, 0.13, 0.65, 0.13, "#5a5a6a");
  flame3D(0, 0.6, 0, 0.15, time, 9);
  restore3D();
}

function modelMagmaroar(time) { // a lion with a lava mane
  legs3D(0.28, 0.35, -0.5, 0.55, 0.2, "#c46a1f");
  shape3D("ball", 0, 0.85, -0.1, 0.42, 0.4, 0.7, "#e8963a");
  for (let i = 0; i < 12; i++) {
    // A ring of glowing balls around the head is the mane.
    const angle = (i / 12) * Math.PI * 2 + time * 0.5;
    const puff = 0.2 + Math.sin(time * 8 + i) * 0.03;
    const color = i % 2 ? "#ff4a1a" : "#ffb01f";
    shape3D("ball", Math.cos(angle) * 0.42, 1.3 + Math.sin(angle) * 0.42, 0.45, puff, puff, puff, color, 0.7);
  }
  shape3D("ball", 0, 1.3, 0.6, 0.32, 0.3, 0.3, "#e8963a"); // head
  shape3D("ball", 0, 1.18, 0.85, 0.16, 0.12, 0.12, "#f5d0a0"); // snout
  shape3D("ball", 0, 1.25, 0.96, 0.06, 0.04, 0.04, "#3a1a0a"); // nose
  eyes3D(1.38, 0.82, 0.13, 0.075, "#ff3b00");
  brows3D(1.49, 0.87, 0.13, "#7a2a0a");
  save3D(); // the tail swishes
  move3D(0, 1.0, -0.72);
  turnZ(Math.sin(time * 3) * 0.4);
  turnX(-0.6);
  shape3D("box", 0, 0.3, 0, 0.06, 0.6, 0.06, "#e8963a");
  flame3D(0, 0.6, 0, 0.14, time, 3);
  restore3D();
}

// ===== WATER =====
function modelTidalon(time) { // a shark that swims through the air
  for (let i = 0; i < 3; i++) {
    // Bubbles float up, then start again at the bottom.
    const rise = (time * 0.6 + i / 3) % 1;
    shape3D("ball", Math.sin(i * 2) * 0.6, 0.3 + rise * 1.6, Math.cos(i * 2) * 0.4, 0.07, 0.07, 0.07, "#bfe8ff", 0.5, 0.6);
  }
  save3D();
  move3D(0, 1.0 + Math.sin(time * 2) * 0.1, 0);
  shape3D("ball", 0, 0, 0, 0.45, 0.42, 1.0, "#2f6fd0");
  shape3D("ball", 0, -0.12, 0.1, 0.38, 0.3, 0.85, "#eef6ff"); // white belly
  tiltedCone(0, 0.3, -0.1, -0.5, 0.25, 0.6, "#2456a8"); // top fin
  for (const side of [-1, 1]) {
    save3D(); // side fins
    move3D(side * 0.4, -0.15, 0.25);
    turnZ(-side * 1.3);
    turnX(-0.4);
    shape3D("cone", 0, 0, 0, 0.2, 0.45, 0.08, "#2456a8");
    restore3D();
  }
  save3D(); // the tail swishes side to side
  move3D(0, 0, -0.9);
  turnY(Math.sin(time * 4) * 0.35);
  tiltedCone(0, 0, 0, -0.7, 0.08, 0.6, "#2456a8");
  tiltedCone(0, 0, 0, -2.4, 0.08, 0.45, "#2456a8");
  restore3D();
  shape3D("box", 0, -0.12, 0.88, 0.36, 0.08, 0.12, "#1a1a2a"); // mouth
  shape3D("box", 0, -0.09, 0.92, 0.32, 0.03, 0.06, "#ffffff"); // teeth
  eyes3D(0.15, 0.72, 0.24, 0.1, "#ffffff");
  brows3D(0.29, 0.8, 0.24, "#1a3f80");
  restore3D();
}

function modelKrakenox(time) { // an octopus with eight waving arms
  const bob = Math.sin(time * 2) * 0.08;
  for (let arm = 0; arm < 8; arm++) {
    const angle = (arm / 8) * Math.PI * 2;
    for (let piece = 0; piece < 6; piece++) {
      // Each arm is a line of balls that gets thinner and waves.
      const reach = 0.3 + piece * 0.16;
      const wave = Math.sin(time * 4 + arm + piece * 0.8) * 0.08;
      const size = 0.15 - piece * 0.018;
      shape3D("ball", Math.cos(angle) * reach, 0.75 - piece * 0.12 + wave + bob, Math.sin(angle) * reach, size, size, size, "#a85cf0");
    }
  }
  shape3D("ball", 0, 1.35 + bob, -0.05, 0.55, 0.65, 0.55, "#8a3fd0"); // head
  for (const [x, y, z] of [[0.25, 1.75, 0.3], [-0.3, 1.6, 0.35], [0.05, 1.9, 0.1], [0.4, 1.45, 0.2]]) {
    shape3D("ball", x, y + bob, z, 0.08, 0.08, 0.08, "#c99bff"); // spots
  }
  eyes3D(1.25 + bob, 0.42, 0.2, 0.13, "#ff2a6a");
  brows3D(1.42 + bob, 0.5, 0.2, "#4a1a80");
}

// ===== GRASS =====
function modelThornclaw(time) { // a dino with leaf spikes
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.25, 0.3, 0, 0.2, 0.6, 0.25, "#2f8a3a"); // legs
    shape3D("box", side * 0.25, 0.05, 0.12, 0.22, 0.1, 0.35, "#2f8a3a"); // feet
    shape3D("box", side * 0.33, 1.05, 0.38, 0.08, 0.08, 0.25, "#2f8a3a"); // tiny arms
  }
  shape3D("ball", 0, 0.95, 0, 0.42, 0.5, 0.45, "#3cc43c");
  shape3D("ball", 0, 0.9, 0.2, 0.3, 0.38, 0.3, "#c8f08a"); // belly
  save3D(); // the tail swings
  move3D(0, 0.8, -0.35);
  turnY(Math.sin(time * 3) * 0.3);
  tiltedCone(0, 0, 0, -1.85, 0.25, 1.0, "#3cc43c");
  restore3D();
  for (let i = 0; i < 4; i++) {
    tiltedCone(0, 1.35 - i * 0.22, -0.15 - i * 0.15, -0.6, 0.1, 0.32, "#7dff5a", 0.5); // leaf spikes
  }
  shape3D("ball", 0, 1.55, 0.35, 0.32, 0.28, 0.42, "#3cc43c"); // head
  shape3D("box", 0, 1.43, 0.7, 0.26, 0.04, 0.1, "#1a3a1a"); // mouth
  eyes3D(1.65, 0.6, 0.15, 0.08, "#ffcc00");
  brows3D(1.77, 0.66, 0.15, "#1f5a1f");
}

// ===== ELECTRIC =====
function modelVoltwing(time) { // a bat crackling with lightning
  const flap = Math.sin(time * 10) * 0.6;
  save3D();
  move3D(0, 1.1 + Math.sin(time * 3) * 0.1, 0);
  for (const side of [-1, 1]) wing3D(side, 0.22, 0.1, 0, 0.35, flap, "#5a3f8a");
  shape3D("ball", 0, 0, 0, 0.3, 0.36, 0.28, "#3a2f5a");
  shape3D("ball", 0, 0.38, 0.05, 0.24, 0.22, 0.22, "#3a2f5a");
  for (const side of [-1, 1]) {
    shape3D("cone", side * 0.13, 0.5, 0, 0.08, 0.3, 0.08, "#ffd21f", 1); // glowing ears
    shape3D("cone", side * 0.06, 0.28, 0.2, 0.025, -0.08, 0.025, "#ffffff"); // fangs
  }
  eyes3D(0.4, 0.2, 0.09, 0.07, "#ffd21f");
  brows3D(0.5, 0.25, 0.09, "#1a1430");
  // Sparks pop in and out.
  for (let i = 0; i < 3; i++) {
    if (Math.sin(time * 17 + i * 2) > 0.4) {
      shape3D("box", Math.sin(i * 3) * 0.5, Math.cos(i * 2) * 0.4, 0.1, 0.05, 0.25, 0.05, "#fff35c", 1);
    }
  }
  restore3D();
}

function modelStormtalon(time) { // an eagle with lightning feathers
  const flap = Math.sin(time * 6) * 0.5;
  for (const side of [-1, 1]) {
    shape3D("box", side * 0.12, 0.25, 0, 0.06, 0.5, 0.06, "#ffcc33"); // legs
    shape3D("box", side * 0.12, 0.03, 0.08, 0.15, 0.06, 0.2, "#ffcc33"); // claws
    wing3D(side, 0.3, 1.15, -0.05, 0.4, 0.3 + flap, "#5a3418");
    shape3D("ball", side * (0.3 + Math.cos(0.3 + flap) * 1.3), 1.15 + Math.sin(0.3 + flap) * 1.3, 0.1, 0.08, 0.08, 0.08, "#ffe14d", 1); // glowing wing tips
  }
  shape3D("ball", 0, 0.9, 0, 0.35, 0.45, 0.38, "#7a4a26");
  shape3D("ball", 0, 0.85, 0.15, 0.25, 0.33, 0.25, "#c9935a"); // chest
  shape3D("box", 0, 0.72, -0.42, 0.3, 0.05, 0.35, "#5a3418"); // tail feathers
  shape3D("ball", 0, 1.45, 0.12, 0.26, 0.25, 0.26, "#ffffff"); // head
  tiltedCone(0, 1.4, 0.32, 1.7, 0.08, 0.22, "#ffcc33"); // beak
  tiltedCone(0, 1.62, 0.05, -0.9, 0.06, 0.3, "#ffe14d", 1); // lightning crest
  tiltedCone(0, 1.58, -0.05, -1.2, 0.05, 0.25, "#ffe14d", 1);
  eyes3D(1.52, 0.3, 0.12, 0.06, "#ffcc00");
  brows3D(1.6, 0.34, 0.12, "#555555");
}

// ===== ROCK =====
function modelBoulderhorn(time) { // a rhino covered in rocks
  legs3D(0.33, 0.4, -0.45, 0.5, 0.26, "#6e6250");
  shape3D("ball", 0, 0.85, 0, 0.6, 0.5, 0.85, "#8a7a62");
  for (const [x, y, z] of [[0.22, 1.25, 0.1], [-0.2, 1.25, -0.3], [0, 1.32, -0.05], [-0.3, 1.1, 0.3], [0.3, 1.1, -0.45]]) {
    shape3D("ball", x, y, z, 0.24, 0.18, 0.28, "#5e5244"); // rock plates
  }
  shape3D("ball", 0, 0.85, 0.85, 0.38, 0.34, 0.4, "#8a7a62"); // head
  tiltedCone(0, 1.0, 1.15, 1.1, 0.13, 0.55, "#f0e6d0"); // big horn
  tiltedCone(0, 1.12, 0.95, 0.7, 0.08, 0.28, "#f0e6d0"); // small horn
  for (const side of [-1, 1]) tiltedCone(side * 0.3, 1.1, 0.75, -0.3, 0.07, 0.18, "#6e6250"); // ears
  eyes3D(1.0, 1.1, 0.2, 0.07, "#ff8a00");
  brows3D(1.1, 1.13, 0.2, "#3a3228");
}

// ===== ICE =====
function modelFrostail(time) { // a fox with an icy tail
  legs3D(0.18, 0.35, -0.35, 0.5, 0.14, "#cfe8f8");
  shape3D("ball", 0, 0.75, 0, 0.34, 0.32, 0.6, "#dff4ff");
  shape3D("ball", 0, 1.15, 0.6, 0.3, 0.27, 0.3, "#dff4ff"); // head
  shape3D("ball", 0, 1.07, 0.87, 0.12, 0.1, 0.18, "#ffffff"); // snout
  shape3D("ball", 0, 1.1, 1.04, 0.05, 0.04, 0.04, "#111111"); // nose
  for (const side of [-1, 1]) tiltedCone(side * 0.16, 1.32, 0.55, -0.1, 0.1, 0.35, "#8fe8ff", 0.4); // ears
  eyes3D(1.2, 0.82, 0.12, 0.075, "#2fb5ff");
  brows3D(1.31, 0.86, 0.12, "#5a8aaa");
  for (const [x, z] of [[0.1, 0.1], [-0.12, -0.15], [0.05, -0.35]]) {
    shape3D("cone", x, 0.95, z, 0.07, 0.3, 0.07, "#aef4ff", 0.8); // ice crystals
  }
  save3D(); // the big fluffy tail sways
  move3D(0, 0.9, -0.5);
  turnZ(Math.sin(time * 3) * 0.3);
  turnX(-0.8 + Math.sin(time * 2) * 0.15);
  shape3D("ball", 0, 0.4, 0, 0.24, 0.5, 0.24, "#dff4ff");
  shape3D("ball", 0, 0.85, 0, 0.17, 0.2, 0.17, "#8fe8ff", 0.6);
  restore3D();
}

function modelGlaciamoth(time) { // a woolly mammoth with ice spikes
  legs3D(0.38, 0.4, -0.4, 0.6, 0.3, "#8aaac8");
  shape3D("ball", 0, 1.1, 0, 0.65, 0.6, 0.85, "#a8c8e8");
  shape3D("ball", 0, 1.25, 0.8, 0.42, 0.42, 0.38, "#a8c8e8"); // head
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.42, 1.3, 0.7, 0.08, 0.32, 0.26, "#8aaac8"); // ears
    tiltedCone(side * 0.2, 1.0, 1.05, 1.2, 0.06, 0.5, "#ffffff"); // tusks
  }
  for (let piece = 0; piece < 5; piece++) {
    // The trunk swings gently.
    shape3D("ball", Math.sin(time * 2) * 0.05 * piece, 1.05 - piece * 0.17, 1.12 + piece * 0.04, 0.12, 0.12, 0.12, "#a8c8e8");
  }
  for (const z of [0.25, -0.1, -0.45]) tiltedCone(0, 1.55, z, -0.3, 0.12, 0.42, "#d8fbff", 0.7); // ice spikes
  eyes3D(1.38, 1.1, 0.2, 0.07, "#2f8fff");
  brows3D(1.48, 1.14, 0.2, "#5a7a9a");
}

// ===== DARK =====
function modelShadowpounce(time) { // a shadow panther with glowing eyes
  for (let i = 0; i < 4; i++) {
    // Purple shadow wisps drift up.
    const rise = (time * 0.5 + i / 4) % 1;
    shape3D("ball", Math.sin(i * 2.3) * 0.5, 0.3 + rise * 1.2, Math.cos(i * 1.7) * 0.6, 0.12 * (1 - rise), 0.12 * (1 - rise), 0.12 * (1 - rise), "#9b5cff", 0.8, 0.5);
  }
  legs3D(0.2, 0.4, -0.4, 0.55, 0.15, "#1a1426");
  shape3D("ball", 0, 0.8, 0, 0.36, 0.32, 0.75, "#241c36");
  shape3D("ball", 0, 1.1, 0.72, 0.28, 0.25, 0.28, "#241c36"); // head
  for (const side of [-1, 1]) {
    tiltedCone(side * 0.15, 1.28, 0.68, -0.1, 0.08, 0.18, "#241c36"); // ears
    shape3D("ball", side * 0.12, 1.15, 0.95, 0.075, 0.04, 0.04, "#c56bff", 1); // glowing eyes
  }
  for (let piece = 0; piece < 7; piece++) {
    // The long tail curls and sways.
    shape3D("ball", Math.sin(time * 3 + piece * 0.5) * 0.05 * piece, 0.9 + piece * 0.08, -0.7 - piece * 0.1, 0.07, 0.07, 0.07, "#241c36");
  }
}

// ===== DRAGON =====
function modelDracoblaze(time) { // a purple dragon with flapping wings
  const flap = Math.sin(time * 5) * 0.4;
  legs3D(0.3, 0.4, -0.4, 0.5, 0.2, "#5a2fa0");
  for (const side of [-1, 1]) wing3D(side, 0.3, 1.3, -0.1, 0.5, 0.5 + flap, "#a46bff");
  shape3D("ball", 0, 0.95, 0, 0.48, 0.45, 0.75, "#7b3fe0");
  shape3D("ball", 0, 0.85, 0.15, 0.36, 0.33, 0.6, "#ffcf6b"); // belly
  for (let piece = 0; piece < 6; piece++) {
    // The tail, with a flame on the end.
    const sway = Math.sin(time * 3 + piece * 0.6) * 0.05 * piece;
    shape3D("ball", sway, 0.8 - piece * 0.07, -0.7 - piece * 0.2, 0.16 - piece * 0.015, 0.16 - piece * 0.015, 0.16, "#7b3fe0");
    if (piece === 5) flame3D(sway, 0.5, -1.75, 0.15, time, 7);
  }
  for (let i = 0; i < 4; i++) tiltedCone(0, 1.3 - i * 0.05, 0.25 - i * 0.25, -0.5, 0.08, 0.22, "#ffcf6b"); // back spikes
  shape3D("ball", 0, 1.35, 0.55, 0.2, 0.35, 0.2, "#7b3fe0"); // neck
  shape3D("ball", 0, 1.7, 0.75, 0.3, 0.26, 0.36, "#7b3fe0"); // head
  shape3D("ball", 0, 1.62, 1.05, 0.18, 0.14, 0.18, "#7b3fe0"); // snout
  for (const side of [-1, 1]) {
    tiltedCone(side * 0.15, 1.9, 0.62, -0.6, 0.06, 0.35, "#ffe9a8"); // horns
    shape3D("ball", side * 0.06, 1.66, 1.21, 0.03, 0.03, 0.03, "#ff7a1f", 1); // glowing nostrils
  }
  // A fireball grows in its mouth, then starts again.
  const ember = (time * 0.7) % 1;
  shape3D("ball", 0, 1.55, 1.25 + ember * 0.2, 0.1 * ember, 0.1 * ember, 0.1 * ember, "#ff7a1f", 1);
  eyes3D(1.78, 0.98, 0.13, 0.07, "#ffcc00");
  brows3D(1.88, 1.02, 0.13, "#3a1a6a");
}
