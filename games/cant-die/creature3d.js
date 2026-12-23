// ===== THE CREATURE: its whole 3D body =====
// The body is built like a puppet. We move the "hand" (see engine3d.js) to the
// creature's feet and turn it to face where it walks. Then every part is placed
// compared to the feet, so the whole body moves and turns together.
//
// Numbers like (0.22, 0.75, 0) mean: right/left, up, and front/back.
// Front is + (toward the face). The creature is about 2.3 steps tall.

// The colors used right now. They turn black when the creature gets burnt.
let look = {};

// Blend two colors. amount 0 = all of the first color, 1 = all of the second.
function mixColors(first, second, amount) {
  const a = readColor(first), b = readColor(second);
  const part = (i) => Math.round((a[i] + (b[i] - a[i]) * amount) * 255).toString(16).padStart(2, "0");
  return "#" + part(0) + part(1) + part(2);
}

function chooseColors(burnt) {
  const step = Math.round(burnt * 20) / 20; // only 20 shades, so we don't make thousands of colors
  const char = (color) => mixColors(color, "#1a1a1a", step); // charcoal black
  look = {
    body: char(playerColor),
    belly: char(bellyColor),
    horn: char(hornColor),
    paws: char("#7a5bbf"),
    eye: char("#ffffff"),
  };
}

// An arm or leg: it hangs down from a joint, and "swing" tips it forward or back.
// "spread" tips it out to the side. endPart draws the hand or foot at the bottom.
function limb(x, y, z, swing, spread, length, thick, color, endPart) {
  save3D();
  move3D(x, y, z);
  turnZ(spread);
  turnX(swing);
  shape3D("box", 0, -length / 2, 0, thick, length, thick, color);
  move3D(0, -length, 0); // go to the bottom of the limb
  endPart();
  restore3D();
}

// A cone turned to point a different way: forward, back or sideways.
function pointy(x, y, z, tipForward, tipSide, width, tall, color) {
  save3D();
  move3D(x, y, z);
  turnZ(tipSide);
  turnX(tipForward);
  shape3D("cone", 0, 0, 0, width, tall, width, color);
  restore3D();
}

function drawFoot() {
  shape3D("box", 0, -0.05, 0.08, 0.3, 0.14, 0.42, look.paws);
  pointy(-0.08, -0.05, 0.28, Math.PI / 2, 0, 0.04, 0.12, look.horn); // toe claws
  pointy(0.08, -0.05, 0.28, Math.PI / 2, 0, 0.04, 0.12, look.horn);
}

function drawHand() {
  shape3D("ball", 0, -0.05, 0, 0.13, 0.13, 0.13, look.paws);
  pointy(0, -0.15, 0.04, Math.PI, 0, 0.035, 0.1, look.horn); // a little claw
}

function drawHead(eyesClosed) {
  shape3D("ball", 0, 1.95, 0, 0.4, 0.38, 0.38, look.body);

  if (eyesClosed) {
    // Closed eyes: two flat black lines.
    shape3D("box", -0.15, 2.0, 0.35, 0.16, 0.03, 0.04, "#000000");
    shape3D("box", 0.15, 2.0, 0.35, 0.16, 0.03, 0.04, "#000000");
  } else {
    shape3D("ball", -0.15, 2.0, 0.3, 0.11, 0.11, 0.11, look.eye); // eyes
    shape3D("ball", 0.15, 2.0, 0.3, 0.11, 0.11, 0.11, look.eye);
    shape3D("ball", -0.15, 2.0, 0.4, 0.055, 0.055, 0.055, "#000000"); // pupils
    shape3D("ball", 0.15, 2.0, 0.4, 0.055, 0.055, 0.055, "#000000");
  }
  shape3D("box", 0, 1.83, 0.36, 0.18, 0.03, 0.05, "#000000"); // flat, bored mouth
  shape3D("cone", 0.06, 1.83, 0.37, 0.025, -0.07, 0.025, look.eye); // one little fang

  pointy(-0.22, 2.2, 0, 0, 0.4, 0.07, 0.32, look.horn); // horns lean outward
  pointy(0.22, 2.2, 0, 0, -0.4, 0.07, 0.32, look.horn);

  if (christmas) {
    // A Santa hat that sits between the horns, flopped back a little.
    shape3D("ball", 0, 2.27, 0, 0.24, 0.06, 0.24, "#ffffff");
    save3D();
    move3D(0, 2.28, -0.02);
    turnX(-0.35);
    shape3D("cone", 0, 0, 0, 0.21, 0.5, 0.21, "#e02b2b");
    shape3D("ball", 0, 0.5, 0, 0.08, 0.08, 0.08, "#ffffff");
    restore3D();
  }
}

function drawBodyAndTail(wag) {
  shape3D("ball", 0, 1.2, 0, 0.5, 0.55, 0.42, look.body);
  shape3D("ball", 0, 1.15, 0.33, 0.36, 0.42, 0.12, look.belly); // belly
  // Spikes down the back, tipped backward.
  pointy(0, 1.55, -0.3, -0.9, 0, 0.08, 0.22, look.horn);
  pointy(0, 1.3, -0.38, -1.1, 0, 0.09, 0.25, look.horn);
  pointy(0, 1.05, -0.38, -1.3, 0, 0.08, 0.22, look.horn);
  // The tail points back and wags side to side.
  save3D();
  move3D(0, 0.85, -0.3);
  turnY(wag);
  turnX(-Math.PI / 2 + 0.3);
  shape3D("cone", 0, 0, 0, 0.13, 0.65, 0.13, look.body);
  restore3D();
}

// swing goes from -1 to 1 as the legs step.
// pose is "stand", "sleep" (knocked out) or "sit".
function drawCreatureBody(swing, pose) {
  const legAngle = swing * legSwing;
  let armSpread = 0.25, legSpread = 0, legForward = 0, armForward = 0;
  if (pose === "sleep") { armSpread = 1.3; legSpread = 0.4; } // arms and legs flop out
  if (pose === "sit") { legForward = -Math.PI / 2; armForward = -0.5; armSpread = 0.35; legSpread = 0.1; }

  // Legs swing opposite each other. Arms swing opposite to the legs, like when you walk.
  limb(-0.22, 0.75, 0, legForward + legAngle, -legSpread, 0.62, 0.24, look.body, drawFoot);
  limb(0.22, 0.75, 0, legForward - legAngle, legSpread, 0.62, 0.24, look.body, drawFoot);
  limb(-0.5, 1.5, 0, armForward - legAngle, -armSpread, 0.55, 0.17, look.body, drawHand);
  limb(0.5, 1.5, 0, armForward + legAngle, armSpread, 0.55, 0.17, look.body, drawHand);

  drawBodyAndTail(pose === "stand" ? Math.sin(clock * 4) * 0.4 : 0);
  drawHead(pose === "sleep");
}

// x, z: where the feet are. lift: how high off the ground. size: 1 is normal.
// burnt: 0 is normal, 1 is black. crumble: 0 is normal, 1 is squashed into ash.
// shadow: false when over lava, so there is no shadow floating in the air.
function drawCreature(x, z, lift, size, facing, swing, pose, burnt = 0, crumble = 0, shadow = true) {
  chooseColors(burnt);
  if (pose !== "sit" && shadow) {
    shape3D("disc", x, 0.03, z, 0.6 * size, 1, 0.6 * size, "#000000", 0, 0.35); // shadow
  }

  save3D();
  if (pose === "sleep") {
    // Lying flat on its back: tip the whole body over backward.
    move3D(x, 0.45 * size, z);
    turnY(facing);
    stretch3D(size, size, size);
    turnX(-Math.PI / 2);
    move3D(0, -1.1, 0); // slide so the middle of the body is where it was standing
  } else {
    // A little bounce up and down with each step.
    const bob = Math.abs(swing) * 0.06;
    move3D(x, lift + bob * size, z);
    turnY(facing);
    // Crumbling squashes the body down and out, like a sandcastle falling.
    stretch3D(size * (1 + crumble * 0.4), size * (1 - crumble * 0.97), size * (1 + crumble * 0.4));
  }
  drawCreatureBody(swing, pose);
  restore3D();
}
