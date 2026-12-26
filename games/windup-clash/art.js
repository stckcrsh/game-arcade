// ===== ART: how everything looks =====
// Every toy, the floor and the effects are drawn with shapes in code. No pictures!
// game.js has the rules. This file only draws.

// Paint for each team: main color, a lighter shine and a darker shadow.
const teamPaint = [
  { main: "#3d8bfd", light: "#9cc8ff", dark: "#1f4fa3" }, // Blue
  { main: "#f2504b", light: "#ffa49b", dark: "#a3241f" }, // Red
];
const metal = { light: "#f4f6fa", mid: "#c3c9d4", dark: "#7d8596" };
const inkColor = "#2a1d3d"; // the outline around everything
const gold = "#ffd24a";

// ===== LITTLE DRAWING HELPERS =====
function roundBox(x, y, width, height, radius) {
  pen.beginPath();
  if (pen.roundRect) pen.roundRect(x, y, width, height, radius);
  else pen.rect(x, y, width, height); // older browsers: square corners are fine
}

// Fill the current shape, then draw its outline.
function paint(color, lineWidth = 2) {
  pen.fillStyle = color;
  pen.fill();
  pen.lineWidth = lineWidth;
  pen.strokeStyle = inkColor;
  pen.stroke();
}

function circle(x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
}

function oval(x, y, radiusX, radiusY, turn = 0) {
  pen.beginPath();
  pen.ellipse(x, y, radiusX, radiusY, turn, 0, Math.PI * 2);
}

// Big bold words with a dark outline, so they show up on anything.
function outlinedText(text, x, y, size, color, align = "center") {
  pen.font = "900 " + size + "px system-ui, sans-serif";
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.lineWidth = Math.max(3, size / 5);
  pen.strokeStyle = inkColor;
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}

function drawGear(x, y, radius, color) {
  pen.save();
  pen.translate(x, y);
  pen.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.72; // teeth go out, then in
    const angle = (i / 16) * Math.PI * 2;
    pen.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  pen.closePath();
  paint(color, 1.5);
  circle(0, 0, radius * 0.3);
  paint("#2a2148", 1);
  pen.restore();
}

// The wind-up key on a toy's back. It spins around the stem, so from the
// side it looks wide, then thin, then wide again (that's what cos does).
function drawWindKey(x, y, angle) {
  const spin = Math.cos(angle);
  const facing = Math.abs(spin); // 1 = we see the whole key, 0 = edge-on
  // The stem sticks out of the toy's back.
  roundBox(x - 12, y - 2, 13, 4, 2);
  paint(metal.mid, 1.2);
  // The two loops you turn. They're gold, and shiny when they face us.
  for (const up of [-1, 1]) {
    oval(x - 16, y + up * 6 * spin, 5, Math.max(1.2, 6.5 * facing));
    paint(facing > 0.5 ? "#ffe27a" : "#d9a520", 1.5);
  }
  circle(x - 16, y, 2.2);
  paint(metal.mid, 1);
}

// ===== THE TOYS =====
// Each toy is drawn facing right, standing on the ground at y = 18.
// "look" has: step (walking), key (key turn), fight (true when hitting), time.

function drawMouse(team, look) {
  // Wheels with spokes that turn as it rolls.
  for (const wheelX of [-10, 10]) {
    circle(wheelX, 13, 5);
    paint("#3a3550", 1.5);
    pen.strokeStyle = metal.mid;
    pen.lineWidth = 1.5;
    pen.beginPath();
    const turn = look.step * 1.5;
    pen.moveTo(wheelX + Math.cos(turn) * 4, 13 + Math.sin(turn) * 4);
    pen.lineTo(wheelX - Math.cos(turn) * 4, 13 - Math.sin(turn) * 4);
    pen.stroke();
  }
  // Curly wire tail.
  pen.strokeStyle = metal.dark;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(-18, 6);
  pen.quadraticCurveTo(-32, 8, -28, -4);
  pen.quadraticCurveTo(-25, -10, -30, -12);
  pen.stroke();
  drawWindKey(-14, -4, look.key);
  // Body shaped like a teardrop.
  pen.beginPath();
  pen.moveTo(-19, 9);
  pen.quadraticCurveTo(-22, -15, 2, -13);
  pen.quadraticCurveTo(20, -10, 24, 6);
  pen.quadraticCurveTo(12, 12, -19, 9);
  paint(team.main);
  oval(-2, -5, 10, 4, -0.2);
  pen.fillStyle = team.light;
  pen.fill();
  // Ear, eye, nose and whiskers.
  circle(4, -15, 8);
  paint(team.main);
  circle(4, -15, 4);
  pen.fillStyle = "#ffb3c7";
  pen.fill();
  circle(14, -3, 2.6);
  pen.fillStyle = inkColor;
  pen.fill();
  circle(14.8, -3.8, 0.9);
  pen.fillStyle = "white";
  pen.fill();
  circle(24, 5, 3);
  paint("#ff7aa2", 1.5);
  pen.strokeStyle = inkColor;
  pen.lineWidth = 1;
  pen.beginPath();
  pen.moveTo(22, 3); pen.lineTo(31, 0);
  pen.moveTo(22, 6); pen.lineTo(31, 7);
  pen.stroke();
}

function drawTurtle(team, look) {
  // Four stubby feet that take turns stepping.
  for (let i = 0; i < 4; i++) {
    const lift = Math.max(0, Math.sin(look.step + i * Math.PI)) * 3;
    oval(-16 + i * 10.5, 14 - lift, 5, 4);
    paint("#8fca5c", 1.5);
  }
  // Head pokes out more when it's shoving.
  const push = look.fight ? 4 + Math.sin(look.time * 14) * 2 : 0;
  oval(25 + push, 2, 8, 7);
  paint("#8fca5c");
  circle(28 + push, 0, 1.8);
  pen.fillStyle = inkColor;
  pen.fill();
  drawWindKey(-24, -4, look.key);
  // Shell dome.
  pen.beginPath();
  pen.moveTo(-25, 9);
  pen.quadraticCurveTo(-24, -24, 0, -24);
  pen.quadraticCurveTo(24, -24, 25, 9);
  pen.closePath();
  paint(team.main);
  // Shell pattern.
  pen.strokeStyle = team.dark;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(-8, -20); pen.lineTo(-12, -6); pen.lineTo(-4, 4);
  pen.moveTo(8, -20); pen.lineTo(12, -6); pen.lineTo(4, 4);
  pen.moveTo(-12, -6); pen.lineTo(12, -6);
  pen.moveTo(-20, -2); pen.lineTo(-12, -6);
  pen.moveTo(20, -2); pen.lineTo(12, -6);
  pen.stroke();
  oval(-6, -16, 8, 3, -0.3);
  pen.fillStyle = team.light;
  pen.fill();
  // Shiny metal rim.
  roundBox(-27, 6, 54, 7, 3);
  paint(metal.mid);
  pen.fillStyle = metal.light;
  pen.fillRect(-24, 7.5, 48, 2);
}

function drawBot(team, look) {
  // Legs step up and down.
  for (const side of [0, 1]) {
    const lift = Math.max(0, Math.sin(look.step + side * Math.PI)) * 4;
    roundBox(-9 + side * 10, 8 - lift, 7, 10, 2);
    paint(metal.mid, 1.5);
  }
  drawWindKey(-14, -2, look.key);
  // Back arm.
  roundBox(-18, -6, 6, 12, 3);
  paint(team.dark, 1.5);
  // Body with a little dial on the chest.
  roundBox(-14, -12, 28, 22, 5);
  paint(team.main);
  roundBox(-9, -7, 18, 11, 3);
  paint(team.light, 1.5);
  circle(0, -1.5, 3.5);
  paint(metal.light, 1);
  pen.strokeStyle = inkColor;
  pen.lineWidth = 1.2;
  pen.beginPath();
  pen.moveTo(0, -1.5);
  pen.lineTo(Math.cos(look.time * 3) * 3, -1.5 + Math.sin(look.time * 3) * 3);
  pen.stroke();
  // Antenna with a blinking light.
  pen.strokeStyle = inkColor;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(0, -30); pen.lineTo(0, -37);
  pen.stroke();
  circle(0, -38, 3);
  paint(Math.sin(look.time * 6) > 0 ? gold : team.light, 1.5);
  // Head with a glowing visor.
  roundBox(-11, -31, 22, 19, 5);
  paint(metal.light);
  roundBox(-5, -26, 15, 8, 3);
  paint("#2a2148", 1.5);
  circle(5 + Math.sin(look.time * 2) * 2, -22, 2.2);
  pen.fillStyle = "#7dffb0";
  pen.fill();
  // Punching arm: it shoots forward while fighting.
  const punch = look.fight ? Math.max(0, Math.sin(look.time * 18)) * 13 : 0;
  roundBox(10, -6, 8 + punch, 6, 3);
  paint(metal.mid, 1.5);
  circle(21 + punch, -3, 7);
  paint(gold);
  oval(19 + punch, -5, 2.5, 1.5);
  pen.fillStyle = "white";
  pen.fill();
}

function drawBomb(team, look) {
  // Little feet that waddle.
  for (const side of [0, 1]) {
    const lift = Math.max(0, Math.sin(look.step + side * Math.PI)) * 3;
    oval(-6 + side * 12, 15 - lift, 5, 3.5);
    paint("#3a3550", 1.5);
  }
  drawWindKey(-15, 0, look.key);
  // Round metal body with a team-colored belt.
  circle(0, -1, 16);
  paint("#3a3550");
  pen.save();
  circle(0, -1, 15);
  pen.clip(); // only paint inside the ball
  pen.fillStyle = team.main;
  pen.fillRect(-20, 1, 40, 7);
  pen.restore();
  oval(-6, -9, 5, 3, -0.6);
  pen.fillStyle = "rgba(255,255,255,0.45)";
  pen.fill();
  // Cap and fuse.
  roundBox(-5, -21, 10, 6, 2);
  paint(metal.mid, 1.5);
  pen.strokeStyle = "#a07850";
  pen.lineWidth = 2.5;
  pen.beginPath();
  pen.moveTo(0, -21);
  pen.quadraticCurveTo(2, -30, 9, -30);
  pen.stroke();
  // The spark at the end flickers.
  const flicker = 3 + Math.sin(look.time * 40) * 1.5;
  circle(10, -31, flicker + 2);
  pen.fillStyle = "rgba(255,140,40,0.8)";
  pen.fill();
  circle(10, -31, flicker);
  pen.fillStyle = "#fff6a0";
  pen.fill();
  // One grumpy eye.
  oval(7, -4, 5, 5.5);
  paint("white", 1.5);
  circle(8.5, -3, 2.4);
  pen.fillStyle = inkColor;
  pen.fill();
  pen.strokeStyle = inkColor;
  pen.lineWidth = 2.5;
  pen.beginPath();
  pen.moveTo(1, -12); pen.lineTo(12, -9);
  pen.stroke();
}

function drawRex(team, look) {
  // Tail.
  pen.beginPath();
  pen.moveTo(-12, -8);
  pen.quadraticCurveTo(-26, -4, -34, 6);
  pen.quadraticCurveTo(-22, 6, -10, 6);
  pen.closePath();
  paint(team.main);
  // Big stomping legs.
  for (const side of [0, 1]) {
    const lift = Math.max(0, Math.sin(look.step + side * Math.PI)) * 4;
    roundBox(-9 + side * 11, 4 - lift, 9, 14, 3);
    paint(side === 0 ? team.dark : team.main, 1.5);
  }
  drawWindKey(-16, -8, look.key);
  // Spikes down its back.
  for (let i = 0; i < 3; i++) {
    pen.beginPath();
    pen.moveTo(-14 + i * 8, -12 + i * -1);
    pen.lineTo(-10 + i * 8, -22 + i * -1);
    pen.lineTo(-6 + i * 8, -13 + i * -1);
    paint(gold, 1.5);
  }
  // Body.
  oval(-2, -2, 18, 13);
  paint(team.main);
  oval(2, 3, 11, 6);
  pen.fillStyle = team.light;
  pen.fill();
  // Tiny arm.
  roundBox(10, -2, 8, 4, 2);
  paint(team.main, 1.5);
  // Jaw opens and snaps shut while chomping.
  const open = look.fight ? Math.abs(Math.sin(look.time * 12)) * 0.6 : 0.12;
  pen.save();
  pen.translate(10, -14);
  pen.rotate(open);
  roundBox(0, 0, 22, 7, 3);
  paint(team.dark);
  pen.fillStyle = "white";
  for (let i = 0; i < 4; i++) {
    pen.beginPath();
    pen.moveTo(5 + i * 4.5, 0); pen.lineTo(7 + i * 4.5, -3.5); pen.lineTo(9 + i * 4.5, 0);
    pen.fill();
  }
  pen.restore();
  // Head with teeth on top.
  roundBox(6, -30, 28, 17, 7);
  paint(team.main);
  pen.fillStyle = "white";
  for (let i = 0; i < 4; i++) {
    pen.beginPath();
    pen.moveTo(16 + i * 4.5, -13); pen.lineTo(18 + i * 4.5, -9.5); pen.lineTo(20 + i * 4.5, -13);
    pen.fill();
  }
  oval(18, -23, 4.5, 4.5);
  paint("white", 1.5);
  circle(19.5, -23, 2.2);
  pen.fillStyle = inkColor;
  pen.fill();
  circle(30, -25, 1.3);
  pen.fill();
}

// ===== SPRINGWOOD SWARM: the insect toys =====

function drawScoutAnt(team, look) {
  // Three thin scissoring legs on this side.
  pen.strokeStyle = team.dark;
  pen.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const lift = Math.max(0, Math.sin(look.step + i * 2.2)) * 3;
    pen.beginPath();
    pen.moveTo(-12 + i * 8, -2); pen.lineTo(-16 + i * 8, 11 - lift);
    pen.moveTo(-12 + i * 8, -2); pen.lineTo(-8 + i * 8, 11 - lift);
    pen.stroke();
  }
  drawWindKey(-20, -8, look.key);
  // Three round body segments: abdomen, thorax, head.
  circle(-15, -4, 8);
  paint(team.main);
  circle(-1, -6, 6.5);
  paint(team.main);
  circle(12, -8, 6);
  paint(team.main);
  oval(-17, -7, 3, 2, -0.4);
  pen.fillStyle = team.light;
  pen.fill();
  // Antennae and eye.
  pen.strokeStyle = inkColor;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.moveTo(15, -12); pen.quadraticCurveTo(20, -20, 25, -17);
  pen.moveTo(15, -9); pen.quadraticCurveTo(21, -15, 26, -11);
  pen.stroke();
  circle(15, -9, 2);
  pen.fillStyle = inkColor;
  pen.fill();
}

function drawIronBeetle(team, look) {
  // Four stubby feet.
  for (let i = 0; i < 4; i++) {
    const lift = Math.max(0, Math.sin(look.step + i * Math.PI)) * 2.5;
    oval(-15 + i * 10, 13 - lift, 4.5, 3.5);
    paint("#5a5470", 1.5);
  }
  drawWindKey(-22, -6, look.key);
  // Domed shell.
  pen.beginPath();
  pen.moveTo(-22, 8);
  pen.quadraticCurveTo(-22, -22, 2, -22);
  pen.quadraticCurveTo(24, -22, 22, 8);
  pen.closePath();
  paint(team.main);
  pen.strokeStyle = team.dark;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(0, -21); pen.lineTo(0, 7);
  pen.stroke();
  oval(-6, -14, 7, 3, -0.3);
  pen.fillStyle = team.light;
  pen.fill();
  // Head and horn push forward while it fights.
  const push = look.fight ? 3 + Math.sin(look.time * 10) * 2 : 0;
  oval(24 + push, 0, 7, 6);
  paint(team.dark);
  pen.strokeStyle = metal.mid;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(28 + push, -4); pen.lineTo(36 + push, -12);
  pen.stroke();
  circle(27 + push, 1, 1.8);
  pen.fillStyle = inkColor;
  pen.fill();
}

function drawFirebug(team, look) {
  // Little waddling feet.
  for (const side of [0, 1]) {
    const lift = Math.max(0, Math.sin(look.step + side * Math.PI)) * 3;
    oval(-5 + side * 11, 13 - lift, 4, 3);
    paint("#3a3550", 1.5);
  }
  drawWindKey(-14, -2, look.key);
  // Round body.
  circle(0, -2, 13);
  paint(team.main);
  oval(-4, -7, 4, 2.5, -0.5);
  pen.fillStyle = team.light;
  pen.fill();
  // A flickering flame on its back, like a lit fuse.
  const flicker = 2.5 + Math.sin(look.time * 30) * 1;
  circle(-8, -13, flicker + 1.5);
  pen.fillStyle = "rgba(255,140,40,0.75)";
  pen.fill();
  circle(-8, -13, flicker);
  pen.fillStyle = "#fff6a0";
  pen.fill();
  // Eye.
  circle(8, -3, 3);
  paint("white", 1.2);
  circle(9, -3, 1.4);
  pen.fillStyle = inkColor;
  pen.fill();
}

function drawSpringWasp(team, look) {
  // Wings flutter fast — faster while it's flying over something.
  const flutter = Math.sin(look.time * (look.fight ? 40 : 22));
  for (const side of [-1, 1]) {
    pen.save();
    pen.translate(-2, -14);
    pen.rotate(side * (0.3 + flutter * 0.25));
    oval(10 * side, -4, 10, 4);
    pen.fillStyle = "rgba(255,255,255,0.55)";
    pen.fill();
    pen.strokeStyle = inkColor;
    pen.lineWidth = 1;
    pen.stroke();
    pen.restore();
  }
  drawWindKey(-18, -4, look.key);
  // Thin dangling legs.
  pen.strokeStyle = team.dark;
  pen.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    pen.beginPath();
    pen.moveTo(-8 + i * 7, 2);
    pen.lineTo(-10 + i * 7, 11 + Math.sin(look.step + i) * 1.5);
    pen.stroke();
  }
  // Striped, tapered abdomen with a stinger, then the thorax.
  pen.beginPath();
  pen.moveTo(-10, -10);
  pen.quadraticCurveTo(-28, -2, -32, 2);
  pen.quadraticCurveTo(-20, 6, -4, 2);
  pen.closePath();
  paint(team.main);
  pen.strokeStyle = team.dark;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(-14, -6); pen.lineTo(-17, 2);
  pen.moveTo(-20, -4); pen.lineTo(-23, 3);
  pen.stroke();
  circle(-6, -4, 7);
  paint(team.main);
  // Head and face.
  circle(4, -6, 6);
  paint(team.main);
  circle(6, -7, 2);
  pen.fillStyle = inkColor;
  pen.fill();
}

function drawCaterpillar(team, look) {
  // A row of little legs along the body, rippling like a wave.
  pen.strokeStyle = team.dark;
  pen.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    const lift = Math.max(0, Math.sin(look.step + i * 1.1)) * 2.5;
    pen.beginPath();
    pen.moveTo(-24 + i * 8, 4); pen.lineTo(-26 + i * 8, 12 - lift);
    pen.stroke();
  }
  drawWindKey(-26, -10, look.key);
  // A row of round segments, each a little smaller toward the tail.
  for (let i = 5; i >= 0; i--) {
    circle(-24 + i * 8, -2 - i * 0.4, 7 - i * 0.4);
    paint(i % 2 === 0 ? team.main : team.light);
  }
  // Head with pincers.
  circle(22, -4, 6.5);
  paint(team.dark);
  pen.strokeStyle = metal.mid;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(27, -8); pen.lineTo(33, -12);
  pen.moveTo(27, -2); pen.lineTo(33, 2);
  pen.stroke();
  circle(24, -5, 1.8);
  pen.fillStyle = "white";
  pen.fill();
}

// ===== THE OOZE: wobbly wind-up slime toys =====

function drawDroplet(team, look) {
  // Wobbles wide and tall as it oozes along — no legs, it just squishes forward.
  const squish = Math.sin(look.step * 0.3) * 0.18;
  drawWindKey(-13, -10, look.key);
  pen.save();
  pen.scale(1 + squish, 1 - squish);
  oval(0, -4, 15, 13);
  paint(team.main, 2);
  oval(-5, -10, 5, 3, -0.4);
  pen.fillStyle = team.light;
  pen.fill();
  pen.restore();
  for (const side of [-1, 1]) {
    circle(5 * side + 2, -7, 3.5);
    paint("white", 1.2);
    circle(5 * side + 2 + Math.sin(look.time) * 1, -7, 1.7);
    pen.fillStyle = inkColor;
    pen.fill();
  }
}

function drawGelGuardian(team, look) {
  const squish = Math.sin(look.step * 0.2) * 0.1;
  drawWindKey(-24, -10, look.key);
  // A wide, flattened blob — built to block, not to run.
  pen.save();
  pen.scale(1 + squish, 1 - squish);
  oval(0, -2, 24, 18);
  paint(team.main, 2);
  // A crack down the middle hints at how it splits when it finally gives out.
  pen.strokeStyle = team.dark;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(-3, -16); pen.lineTo(3, -4); pen.lineTo(-2, 10);
  pen.stroke();
  oval(-8, -12, 7, 4, -0.3);
  pen.fillStyle = team.light;
  pen.fill();
  pen.restore();
  for (const side of [-1, 1]) {
    circle(9 * side + 3, -8, 4.5);
    paint("white", 1.3);
    circle(9 * side + 3, -8, 2.2);
    pen.fillStyle = inkColor;
    pen.fill();
  }
}

function drawAcidSlime(team, look) {
  const squish = Math.sin(look.step * 0.35) * 0.2;
  drawWindKey(-13, -8, look.key);
  pen.save();
  pen.scale(1 + squish, 1 - squish);
  // A spiky, drippy outline — this one isn't friendly to touch.
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? 15 : 11;
    pen.lineTo(Math.cos(angle) * r, -4 + Math.sin(angle) * r * 0.85);
  }
  pen.closePath();
  paint(team.main, 2);
  pen.restore();
  // Bubbling acid spots that pop in and out.
  for (let i = 0; i < 3; i++) {
    const fizz = Math.max(0, Math.sin(look.time * 6 + i * 2));
    circle(-6 + i * 7, -8 - fizz * 3, 1.5 + fizz * 1.5);
    pen.fillStyle = "rgba(170,255,120,0.8)";
    pen.fill();
  }
  circle(5, -5, 3.5);
  paint("white", 1.2);
  circle(5, -5, 1.7);
  pen.fillStyle = inkColor;
  pen.fill();
}

function drawLeech(team, look) {
  const squish = Math.sin(look.step * 0.3) * 0.15;
  drawWindKey(-18, -8, look.key);
  // A stretched-out blob with a little sucking straw reaching forward.
  pen.save();
  pen.scale(1 + squish, 1 - squish);
  oval(-2, -4, 18, 10);
  paint(team.main, 2);
  oval(-9, -8, 5, 2.5, -0.3);
  pen.fillStyle = team.light;
  pen.fill();
  pen.restore();
  const reach = look.fight ? 6 + Math.sin(look.time * 10) * 2 : 2;
  roundBox(12, -6, 8 + reach, 3, 1.5);
  paint(metal.mid, 1.2);
  circle(15 + reach, -4.5, 3);
  paint(team.dark, 1.2);
  circle(2, -5, 3);
  paint("white", 1.2);
  circle(2, -5, 1.5);
  pen.fillStyle = inkColor;
  pen.fill();
}

function drawFusionCore(team, look) {
  const squish = Math.sin(look.step * 0.3) * 0.15;
  drawWindKey(-13, -10, look.key);
  pen.save();
  pen.scale(1 + squish, 1 - squish);
  oval(0, -4, 14, 12);
  paint(team.main, 2);
  pen.restore();
  // A glowing core that gets bigger and brighter the more Droplets it has absorbed.
  const glow = 4 + look.absorbed * 2.5 + Math.sin(look.time * 5) * 1;
  circle(0, -5, glow + 2);
  pen.fillStyle = "rgba(255,255,255,0.35)";
  pen.fill();
  circle(0, -5, glow);
  pen.fillStyle = gold;
  pen.fill();
  // Tiny orbiting beads, one per Droplet it has already absorbed.
  for (let i = 0; i < look.absorbed; i++) {
    const angle = look.time * 2 + i * Math.PI;
    circle(Math.cos(angle) * 13, -5 + Math.sin(angle) * 10, 2.5);
    paint(team.light, 1);
  }
  for (const side of [-1, 1]) {
    circle(4 * side + 1, -9, 2.5);
    pen.fillStyle = inkColor;
    pen.fill();
  }
}

// Same order as toyKinds: Clockwork Collection's 5, Springwood Swarm's 5, then The Ooze's 5.
const toyPainters = [
  drawMouse, drawTurtle, drawBomb, drawBot, drawRex,
  drawScoutAnt, drawIronBeetle, drawFirebug, drawSpringWasp, drawCaterpillar,
  drawDroplet, drawGelGuardian, drawAcidSlime, drawLeech, drawFusionCore,
];

// Draw one toy at (0, 0). side picks the paint, and red toys face left.
function drawToyArt(kindIndex, side, look) {
  pen.save();
  if (side === 1) pen.scale(-1, 1);
  toyPainters[kindIndex](teamPaint[side], look);
  if (christmas) {
    const [x, y, size] = hatSpots[kindIndex];
    drawSantaHat(x, y, size);
  }
  pen.restore();
}

// ===== CHRISTMAS =====
// Where the Santa hat sits on each toy: x, y and how big. Same order as toyPainters.
const hatSpots = [
  [13, -9, 6], [25, -4, 6], [-6, -15, 6], [0, -30, 9], [20, -29, 8],
  [12, -14, 5], [2, -22, 8], [-8, -10, 5], [4, -12, 5], [22, -10, 5],
  [0, -16, 5], [-3, -18, 6], [0, -18, 5], [-2, -17, 5], [0, -16, 5],
];

// A Santa hat that flops backward (toys face right, so back is to the left).
function drawSantaHat(x, y, size) {
  pen.beginPath();
  pen.moveTo(x - size, y);
  pen.lineTo(x + size, y);
  pen.quadraticCurveTo(x + size * 0.2, y - size * 1.8, x - size * 1.4, y - size * 1.1);
  pen.closePath();
  paint("#e02b2b", 1.5);
  roundBox(x - size * 1.15, y - size * 0.3, size * 2.3, size * 0.6, size * 0.3);
  paint("#ffffff", 1.5);
  circle(x - size * 1.4, y - size * 1.1, size * 0.35);
  paint("#ffffff", 1.5);
}

// A string of blinking Christmas lights along the top and bottom of the lanes.
const lightColors = ["#ff3b3b", "#ffd24a", "#4fb8ff", "#7dff8a", "#ff7de9"];
function drawChristmasLights() {
  const time = performance.now() / 1000;
  for (const y of [topBarHeight + 4, trayTop - 4]) {
    pen.strokeStyle = "#1f5a2c";
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(0, y);
    for (let x = 30; x <= canvas.width; x += 30) pen.quadraticCurveTo(x - 15, y + 6, x, y);
    pen.stroke();
    for (let i = 0; i * 30 + 15 < canvas.width; i++) {
      const on = Math.sin(time * 4 - i) > 0;
      circle(i * 30 + 15, y + 4, 4);
      pen.fillStyle = on ? lightColors[i % 5] : "#555066";
      pen.fill();
    }
  }
}

// Snowflakes drift down over the board. Every computer makes its own, so they aren't sent online.
const flakes = Array.from({ length: 70 }, () => ({
  across: Math.random(), start: Math.random(), speed: 0.04 + Math.random() * 0.06, size: 1.5 + Math.random() * 2.5,
}));
function drawSnowfall() {
  const time = performance.now() / 1000;
  pen.fillStyle = "rgba(255, 255, 255, 0.8)";
  for (const flake of flakes) {
    // % (remainder) wraps a flake back to the top after it falls off the bottom.
    const y = ((flake.start + time * flake.speed) % 1) * (trayTop + 20) - 10;
    const x = flake.across * canvas.width + Math.sin(time + flake.start * 10) * 15;
    circle(x, y, flake.size);
    pen.fill();
  }
}

// Is this toy touching an enemy right now? (Used to make it punch or chomp.)
function isFighting(toy) {
  const { other, gap } = toyInFront(toy);
  return Boolean(other && other.side !== toy.side && gap < toySize - 2);
}

function drawToy(toy) {
  const kind = toyKinds[toy.kind];
  const groundY = laneMiddle(toy.lane) + 14;
  const time = performance.now() / 1000;
  // maxWind/maxHealth (not kind.wind/kind.health) because a Fusion Core's caps grow
  // as it absorbs Droplets, so its bars have to be measured against its own caps.
  // Capped at 0-1 just to be safe against any rounding at the very top or bottom.
  const windLeft = Math.min(1, Math.max(0, toy.wind / toy.maxWind));
  const fallen = Math.min(1, toy.down * 4); // 0 = standing, 1 = flat on its back

  // Soft shadow on the floor.
  oval(toy.x, groundY + 4, 22, 5);
  pen.fillStyle = "rgba(60,30,10,0.25)";
  pen.fill();

  const look = {
    step: Math.abs(toy.x - edgeX[toy.side]) / 5,            // legs move as it walks
    key: fallen ? 0 : time * (3 + 9 * windLeft) + toy.id,    // more spring = faster key
    fight: fallen === 0 && isFighting(toy),
    time: time + toy.id,
    absorbed: toy.absorbed || 0, // Fusion Core: how many Droplets it has eaten so far
  };
  const bounce = fallen ? 0 : Math.abs(Math.sin(look.step * 0.5)) * 2;

  pen.save();
  pen.translate(toy.x, groundY - 14 - bounce);
  // Falls over backwards when its spring runs out.
  const backwards = toy.side === 0 ? -1 : 1;
  pen.translate(0, 14);
  pen.rotate(backwards * fallen * Math.PI / 2);
  pen.translate(0, -14);
  if (look.fight) pen.translate((Math.random() - 0.5) * 1.5, 0); // jiggles while fighting
  pen.scale(toy.visualScale, toy.visualScale); // a grown Fusion Core is drawn a bit bigger
  drawToyArt(toy.kind, toy.side, look);
  pen.restore();

  if (fallen) return;
  // Spring bar (yellow) always, health bar (green) only after it gets hurt.
  const barY = groundY - 58;
  roundBox(toy.x - 18, barY, 36, 5, 2.5);
  pen.fillStyle = "rgba(42,29,61,0.6)";
  pen.fill();
  roundBox(toy.x - 18, barY, 36 * windLeft, 5, 2.5);
  pen.fillStyle = windLeft < 0.25 ? "#ff9a3d" : gold;
  pen.fill();
  const healthLeft = Math.max(0, toy.health / toy.maxHealth);
  if (healthLeft < 0.999) {
    roundBox(toy.x - 18, barY - 7, 36, 5, 2.5);
    pen.fillStyle = "rgba(42,29,61,0.6)";
    pen.fill();
    roundBox(toy.x - 18, barY - 7, 36 * healthLeft, 5, 2.5);
    pen.fillStyle = "#4cd964";
    pen.fill();
  }

  // Stored Overdrive charges: a small lightning bolt above the toy for each one.
  if (toy.overdriveCharges > 0) {
    for (let i = 0; i < toy.overdriveCharges; i++) {
      outlinedText("⚡", toy.x - 10 + i * 12, barY - 15, 14, "#7df9ff");
    }
  }
}

// ===== THE FLOOR =====
// The floor never changes, so we paint it once onto a hidden canvas and copy it each frame.
// That's much faster than drawing every plank 60 times a second.
let floorPicture = null;

function makeFloorPicture() {
  const picture = document.createElement("canvas");
  picture.width = canvas.width;
  picture.height = canvas.height;
  const floorPen = picture.getContext("2d");

  // A "seeded" random: the same numbers every time, so the wood grain doesn't change.
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const top = topBarHeight;
  for (let lane = 0; lane < laneCount; lane++) {
    const y = top + lane * laneHeight;
    // Each lane is a row of wooden planks.
    let x = -random() * 200;
    while (x < canvas.width) {
      const plankWidth = 180 + random() * 140;
      const shade = 0.92 + random() * 0.12;
      floorPen.fillStyle = "rgb(" + Math.round(222 * shade) + "," + Math.round(178 * shade) + "," + Math.round(130 * shade) + ")";
      floorPen.fillRect(x, y, plankWidth, laneHeight);
      // Wood grain: wavy lines.
      floorPen.strokeStyle = "rgba(120,70,30,0.13)";
      floorPen.lineWidth = 1.2;
      for (let g = 0; g < 6; g++) {
        const grainY = y + 8 + random() * (laneHeight - 16);
        floorPen.beginPath();
        floorPen.moveTo(x, grainY);
        for (let gx = 0; gx <= plankWidth; gx += 20) {
          floorPen.lineTo(x + gx, grainY + Math.sin(gx / 30 + g) * 2.5);
        }
        floorPen.stroke();
      }
      // A knot in the wood sometimes.
      if (random() < 0.35) {
        floorPen.fillStyle = "rgba(120,70,30,0.18)";
        floorPen.beginPath();
        floorPen.ellipse(x + 30 + random() * (plankWidth - 60), y + 15 + random() * 50, 7, 4, 0, 0, Math.PI * 2);
        floorPen.fill();
      }
      // Gap between planks.
      floorPen.fillStyle = "rgba(90,50,20,0.35)";
      floorPen.fillRect(x + plankWidth - 1.5, y, 1.5, laneHeight);
      x += plankWidth;
    }
    // Line between lanes: dark crack, light edge.
    floorPen.fillStyle = "rgba(90,50,20,0.45)";
    floorPen.fillRect(0, y, canvas.width, 2);
    floorPen.fillStyle = "rgba(255,240,210,0.35)";
    floorPen.fillRect(0, y + 2, canvas.width, 1.5);
  }

  // Chalk line in the middle.
  floorPen.strokeStyle = "rgba(255,255,255,0.35)";
  floorPen.lineWidth = 3;
  floorPen.setLineDash([12, 12]);
  floorPen.beginPath();
  floorPen.moveTo(canvas.width / 2, top);
  floorPen.lineTo(canvas.width / 2, trayTop);
  floorPen.stroke();
  floorPen.setLineDash([]);

  // Painted start zones at each end, with stripes.
  for (let side = 0; side < 2; side++) {
    const zoneX = side === 0 ? 0 : canvas.width - 22;
    floorPen.fillStyle = teamPaint[side].main;
    floorPen.globalAlpha = 0.75;
    floorPen.fillRect(zoneX, top, 22, trayTop - top);
    floorPen.globalAlpha = 0.35;
    floorPen.fillStyle = "white";
    for (let y = top; y < trayTop; y += 20) floorPen.fillRect(zoneX, y, 22, 8);
    floorPen.globalAlpha = 1;
  }

  // Darker corners make the middle feel lit up.
  const glow = floorPen.createRadialGradient(canvas.width / 2, 260, 150, canvas.width / 2, 260, 560);
  glow.addColorStop(0, "rgba(0,0,0,0)");
  glow.addColorStop(1, "rgba(40,20,40,0.35)");
  floorPen.fillStyle = glow;
  floorPen.fillRect(0, top, canvas.width, trayTop - top);
  return picture;
}

function drawBoard() {
  pen.fillStyle = "#1b1630";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  if (!floorPicture) floorPicture = makeFloorPicture();
  pen.drawImage(floorPicture, 0, 0);

  // A soft glow on your side shows which lane the keyboard will use.
  if (mode !== "menu" && match.phase === "playing") {
    const y = topBarHeight + chosenLane * laneHeight;
    const fromX = mySide === 0 ? 0 : canvas.width;
    const shine = pen.createLinearGradient(fromX, 0, canvas.width / 2, 0);
    shine.addColorStop(0, "rgba(255,255,255,0.28)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = shine;
    pen.fillRect(0, y, canvas.width, laneHeight);
  }
}

// ===== EFFECTS: sparks, dust, confetti =====
// These are only for looks, so each computer makes its own. They aren't sent online.
let effects = [];
let shake = 0; // how much the screen is shaking (from bombs)

function burst(x, y, count, colors, speed, options = {}) {
  for (let i = 0; i < count; i++) {
    const angle = options.upward ? -Math.PI / 2 + (Math.random() - 0.5) * 2.2 : Math.random() * Math.PI * 2;
    const power = speed * (0.4 + Math.random() * 0.8);
    effects.push({
      type: options.type || "bit",
      x, y,
      moveX: Math.cos(angle) * power,
      moveY: Math.sin(angle) * power,
      spin: Math.random() * 6,
      size: (options.size || 4) * (0.6 + Math.random() * 0.8),
      color: colors[Math.floor(Math.random() * colors.length)],
      age: 0,
      life: (options.life || 0.7) * (0.7 + Math.random() * 0.6),
      gravity: options.gravity === undefined ? 500 : options.gravity,
    });
  }
}

function dustPuff(x, y) {
  for (let i = 0; i < 6; i++) {
    effects.push({ type: "puff", x: x + (Math.random() - 0.5) * 20, y, moveX: (Math.random() - 0.5) * 40,
      moveY: -10 - Math.random() * 20, size: 6 + Math.random() * 6, age: 0, life: 0.5, gravity: 0, color: "#fff3dd" });
  }
}

function shockwave(x, y) {
  effects.push({ type: "ring", x, y, moveX: 0, moveY: 0, size: 10, age: 0, life: 0.45, gravity: 0, color: "#fff6a0" });
}

function updateEffects(seconds) {
  for (const bit of effects) {
    bit.age += seconds;
    bit.moveY += bit.gravity * seconds;
    bit.x += bit.moveX * seconds;
    bit.y += bit.moveY * seconds;
    bit.spin += seconds * 8;
  }
  effects = effects.filter((bit) => bit.age < bit.life);
  shake = Math.max(0, shake - seconds * 30);
}

function drawEffects() {
  for (const bit of effects) {
    const fade = 1 - bit.age / bit.life;
    pen.globalAlpha = Math.max(0, fade);
    pen.save();
    pen.translate(bit.x, bit.y);
    if (bit.type === "puff") {
      circle(0, 0, bit.size * (1 + bit.age * 2));
      pen.fillStyle = bit.color;
      pen.fill();
    } else if (bit.type === "ring") {
      circle(0, 0, 10 + (bit.age / bit.life) * 90);
      pen.lineWidth = 8 * fade;
      pen.strokeStyle = bit.color;
      pen.stroke();
    } else if (bit.type === "bolt") {
      pen.rotate(bit.spin);
      roundBox(-bit.size, -bit.size / 2, bit.size * 2, bit.size, 1.5);
      paint(bit.color, 1);
    } else if (bit.type === "spring") {
      pen.rotate(bit.spin);
      pen.strokeStyle = bit.color;
      pen.lineWidth = 2;
      pen.beginPath();
      for (let i = 0; i <= 12; i++) pen.lineTo(i - 6, Math.sin(i * 1.6) * 4);
      pen.stroke();
    } else {
      pen.rotate(bit.spin);
      pen.fillStyle = bit.color;
      pen.fillRect(-bit.size / 2, -bit.size / 4, bit.size, bit.size / 2);
    }
    pen.restore();
  }
  pen.globalAlpha = 1;
}

// ===== NOTICING WHAT HAPPENED =====
// Both computers look at the match each frame and notice new things
// (a new toy, a POW, a point) to make effects and sounds. That way the guest
// gets the same show as the host without the host sending any extra messages.
let seenToys = new Set();
let seenDown = new Set();
let seenPops = new Set();
let lastPhase = "playing";
let clankTimer = 0;

function noticeWhatHappened(seconds) {
  const quiet = mode === "menu"; // the demo behind the menu makes no sound

  for (const toy of match.toys) {
    if (!seenToys.has(toy.id)) {
      seenToys.add(toy.id);
      if (Math.abs(toy.x - edgeX[toy.side]) < 40) {
        dustPuff(toy.x, laneMiddle(toy.lane) + 18);
        if (!quiet) sounds.launch(toy.side === mySide);
      }
    }
    if (toy.down > 0 && !seenDown.has(toy.id)) {
      seenDown.add(toy.id);
      if (!quiet) sounds.windDown();
    }
  }

  for (const pop of match.pops) {
    if (seenPops.has(pop.id)) continue;
    seenPops.add(pop.id);
    if (pop.text === "POW!") {
      burst(pop.x, pop.y + 20, 8, [metal.mid, metal.light, gold], 220, { type: "bolt", size: 4 });
      burst(pop.x, pop.y + 20, 3, [metal.dark], 180, { type: "spring", size: 4 });
      if (!quiet) sounds.knockOut();
    } else if (pop.text === "💥") {
      shockwave(pop.x, pop.y);
      burst(pop.x, pop.y, 26, ["#ffcf3d", "#ff8a2a", "#ff4d2a", "#fff6a0"], 320, { size: 6, life: 0.6 });
      burst(pop.x, pop.y, 6, ["#5a5470"], 140, { type: "puff", size: 10, gravity: -40 });
      shake = 10;
      if (!quiet) sounds.boom();
    } else if (pop.text.startsWith("+") && !isNaN(Number(pop.text.slice(1)))) {
      const scorer = pop.x > canvas.width / 2 ? 0 : 1;
      burst(pop.x, pop.y, 30, [teamPaint[scorer].main, teamPaint[scorer].light, gold, "white"], 300,
        { upward: true, size: 7, life: 1.1, gravity: 420 });
      if (!quiet) sounds.score(scorer === mySide);
    }
  }

  // Sparks and clanks where enemy toys are pushing against each other.
  clankTimer -= seconds;
  for (const toy of match.toys) {
    if (toy.down > 0 || toy.side !== 0 || !isFighting(toy)) continue;
    const hitX = toy.x + toySize / 2 - 4;
    if (Math.random() < seconds * 10) {
      burst(hitX, laneMiddle(toy.lane) - 4, 2, [gold, "white", "#ffb347"], 160, { size: 3, life: 0.3 });
    }
    if (clankTimer <= 0 && !quiet) { sounds.clank(); clankTimer = 0.18 + Math.random() * 0.15; }
  }

  if (match.phase !== lastPhase) {
    if (match.phase === "over") {
      for (let i = 0; i < 4; i++) {
        burst(150 + i * 200, trayTop, 30, [gold, "white", teamPaint[match.winner].main, teamPaint[match.winner].light],
          480, { upward: true, size: 8, life: 1.6, gravity: 380 });
      }
      if (!quiet) sounds.gameOver(match.winner === mySide);
    }
    lastPhase = match.phase;
  }

  // Forget old ids now and then so these lists don't grow forever.
  if (seenToys.size > 400) {
    const stillHere = new Set(match.toys.map((toy) => toy.id));
    seenToys = new Set([...seenToys].filter((id) => stillHere.has(id)));
    seenDown = new Set([...seenDown].filter((id) => stillHere.has(id)));
  }
  if (seenPops.size > 400) seenPops = new Set(match.pops.map((pop) => pop.id));
}

// ===== TOP BAR =====
const soundButton = { x: 316, y: 30, radius: 15 };
const homeButton = { x: 584, y: 30, radius: 15 }; // back to the menu (mirrors soundButton)

function drawTopBar() {
  const shine = pen.createLinearGradient(0, 0, 0, topBarHeight);
  shine.addColorStop(0, "#3b3166");
  shine.addColorStop(1, "#241c45");
  pen.fillStyle = shine;
  pen.fillRect(0, 0, canvas.width, topBarHeight);
  pen.fillStyle = inkColor;
  pen.fillRect(0, topBarHeight - 3, canvas.width, 3);

  for (let side = 0; side < 2; side++) {
    const left = side === 0;
    const edge = left ? 14 : canvas.width - 14;
    const toward = left ? 1 : -1; // which way to keep drawing from the edge
    const you = mode !== "menu" && side === mySide ? " (you)" : "";

    // Name, then a row of dots: one lights up for each point.
    outlinedText(sideNames[side].toUpperCase() + you, edge, 17, 17, teamPaint[side].light, left ? "left" : "right");
    pen.font = "900 17px system-ui, sans-serif";
    const nameWidth = pen.measureText(sideNames[side].toUpperCase() + you).width;
    for (let i = 0; i < pointsToWin; i++) {
      const dotX = edge + toward * (nameWidth + 16 + i * 13);
      circle(dotX, 17, 5);
      paint(i < match.score[side] ? gold : "rgba(255,255,255,0.12)", 1.5);
    }

    // Army point meter: a gear (ringed with regen progress), then boxes that fill up.
    const armyPoints = match.armyPoints[side];
    const gearX = edge + toward * 9;
    if (armyPoints < maxArmyPoints) {
      const regenProgress = match.armyRegen[side] / armyPointRegenSeconds;
      circle(gearX, 43, 13);
      pen.lineWidth = 3;
      pen.strokeStyle = "rgba(255,255,255,0.18)";
      pen.stroke();
      pen.beginPath();
      pen.arc(gearX, 43, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * regenProgress);
      pen.lineWidth = 3;
      pen.lineCap = "round";
      pen.strokeStyle = gold;
      pen.stroke();
      pen.lineCap = "butt";
    }
    drawGear(gearX, 43, 9, gold);
    for (let i = 0; i < maxArmyPoints; i++) {
      const boxX = left ? edge + 24 + i * 15 : edge - 24 - (i + 1) * 15 + 3;
      roundBox(boxX, 37, 12, 12, 3);
      pen.fillStyle = "rgba(0,0,0,0.35)";
      pen.fill();
      const fill = Math.max(0, Math.min(1, armyPoints - i));
      if (fill > 0) {
        // Fill from the bottom up, cut to the box's rounded shape.
        pen.save();
        roundBox(boxX, 37, 12, 12, 3);
        pen.clip();
        pen.fillStyle = fill >= 1 ? gold : "#b8902e";
        pen.fillRect(boxX, 37 + 12 * (1 - fill), 12, 12 * fill);
        pen.restore();
      }
    }
    outlinedText(String(Math.floor(armyPoints)), left ? edge + 24 + maxArmyPoints * 15 + 8 : edge - 24 - maxArmyPoints * 15 - 8,
      43, 15, "white", left ? "left" : "right");
  }

  pen.fillStyle = "#cfc8ee";
  pen.font = "bold 14px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText("FIRST TO " + pointsToWin, canvas.width / 2, 16);

  // Sound on/off button.
  circle(soundButton.x, soundButton.y, soundButton.radius);
  paint("#4a3f80", 2);
  pen.font = "15px sans-serif";
  pen.fillText(sounds.on ? "🔊" : "🔇", soundButton.x, soundButton.y + 1);

  // Home button: back to the menu (only really clickable mid-match — the menu
  // overlay sits on top and catches clicks whenever it's showing).
  circle(homeButton.x, homeButton.y, homeButton.radius);
  paint("#4a3f80", 2);
  pen.font = "15px sans-serif";
  pen.fillText("🏠", homeButton.x, homeButton.y + 1);
}

// ===== TOY CARDS =====
function drawTray() {
  pen.fillStyle = "#241c45";
  pen.fillRect(0, trayTop, canvas.width, canvas.height - trayTop);
  const cardWidth = canvas.width / toysPerFaction;
  const myArmyPoints = match.armyPoints[mySide];
  const myRegenProgress = match.armyRegen[mySide] / armyPointRegenSeconds;
  const time = performance.now() / 1000;
  const start = myFaction * toysPerFaction;

  toyKinds.slice(start, start + toysPerFaction).forEach((kind, i) => {
    const index = start + i; // the real index into toyKinds, for art/cost/picked checks
    const picked = index === chosenKind;
    const canAfford = kind.cost <= myArmyPoints;
    const lift = picked ? 4 : 0;
    const x = i * cardWidth + 5;
    const y = trayTop + 8 - lift;
    const width = cardWidth - 10;
    const height = canvas.height - trayTop - 16;

    // The card.
    roundBox(x, y + 3, width, height, 12);
    pen.fillStyle = inkColor;
    pen.fill();
    roundBox(x, y, width, height, 12);
    const cardShine = pen.createLinearGradient(0, y, 0, y + height);
    cardShine.addColorStop(0, picked ? "#fff1b0" : "#544a8a");
    cardShine.addColorStop(1, picked ? "#ffc93d" : "#3b3166");
    pen.fillStyle = cardShine;
    pen.fill();
    pen.lineWidth = picked ? 3 : 2;
    pen.strokeStyle = picked ? "white" : inkColor;
    pen.stroke();

    // A little picture of the toy, walking in place if it's picked.
    pen.save();
    pen.translate(x + 38, y + 46);
    pen.scale(0.85, 0.85);
    // Painted in your team's color, but always facing right so it fits the card.
    toyPainters[index](teamPaint[mySide], { step: picked ? time * 8 : 0, key: time * 4, fight: false, time });
    pen.restore();

    // Name, cost (gear icon) and victory points (star icon) it's worth if it scores.
    const textColor = picked ? inkColor : "white";
    pen.fillStyle = textColor;
    pen.font = "900 14px system-ui, sans-serif";
    pen.textAlign = "left";
    pen.textBaseline = "middle";
    pen.fillText(kind.name, x + 72, y + 26);
    drawGear(x + 81, y + 50, 8, gold);
    pen.fillStyle = textColor;
    pen.font = "900 17px system-ui, sans-serif";
    pen.fillText(String(kind.cost), x + 94, y + 51);
    const vp = kind.fusionCore ? kind.victoryPointsByStage[0] : kind.victoryPoints;
    outlinedText("⭐", x + 115, y + 51, 13, gold);
    pen.fillStyle = textColor;
    pen.font = "900 14px system-ui, sans-serif";
    pen.textAlign = "left";
    pen.fillText(String(vp), x + 126, y + 51);
    // A tiny lightning tag on the four toys with an Overdrive ability.
    if (kind.canOverwind) {
      outlinedText("⚡OD", x + width - 10, y + 26, 10, "#7df9ff", "right");
    }
    pen.font = "bold 11px system-ui, sans-serif";
    pen.globalAlpha = 0.6;
    pen.textAlign = "right";
    pen.fillText(String(i + 1), x + width - 10, y + 14);
    pen.globalAlpha = 1;

    // Can't afford it yet? Darken the card and show a bar filling up.
    if (!canAfford) {
      roundBox(x, y, width, height, 12);
      pen.fillStyle = "rgba(20,14,40,0.55)";
      pen.fill();
      roundBox(x + 12, y + height - 14, width - 24, 6, 3);
      pen.fillStyle = "rgba(0,0,0,0.5)";
      pen.fill();
      roundBox(x + 12, y + height - 14, (width - 24) * myRegenProgress, 6, 3);
      pen.fillStyle = gold;
      pen.fill();
    }
  });
}

// ===== WORDS THAT POP UP =====
function drawPops() {
  for (const pop of match.pops) {
    if (pop.text === "💥") continue; // the shockwave shows this one
    const scored = pop.text.startsWith("+") && !isNaN(Number(pop.text.slice(1)));
    const grow = Math.min(1, pop.age * 8); // pops in big, fast
    const size = (scored ? 30 : 22) * (0.6 + 0.6 * grow - 0.2 * pop.age);
    pen.globalAlpha = Math.max(0, 1 - pop.age);
    const color = scored ? gold : "white";
    outlinedText(pop.text, pop.x, pop.y - pop.age * 34, size, color);
  }
  pen.globalAlpha = 1;
}

// A banner across the middle for "waiting" and "you win".
function drawMiddleMessage() {
  let big = "";
  let small = "";
  if (mode === "host" && !net.friendHere) {
    big = "Waiting for a friend…";
    small = "Room code: " + net.roomCode + (net.locked ? "  🔒" : "");
  }
  if (match.phase === "over" && mode !== "menu") {
    big = match.winner === mySide ? "YOU WIN! 🏆" : sideNames[match.winner].toUpperCase() + " WINS!";
    small = "Tap or press Space to play again";
  }
  if (!big) return;
  const y = laneMiddle(2);
  roundBox(150, y - 52, canvas.width - 300, 104, 20);
  pen.fillStyle = "rgba(36,28,69,0.92)";
  pen.fill();
  pen.lineWidth = 4;
  pen.strokeStyle = gold;
  pen.stroke();
  const bob = Math.sin(performance.now() / 300) * 3;
  outlinedText(big, canvas.width / 2, y - 14 + bob, 36, match.phase === "over" ? gold : "white");
  pen.fillStyle = "#cfc8ee";
  pen.font = "bold 17px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.fillText(small, canvas.width / 2, y + 28);
}

// ===== WINDING UP =====
// While you hold down: your toy shakes at your edge, its key spins fast,
// and a ring fills up. The ratchet clicks speed up too.
let tickTimer = 0;

function drawWinding(seconds) {
  if (!winding) return;
  const state = windingState();
  const x = edgeX[mySide] + (mySide === 0 ? 22 : -22);
  const groundY = laneMiddle(winding.lane) + 14;
  const time = performance.now() / 1000;
  const shake = Math.min(1, state.windProgress);

  tickTimer -= seconds;
  if (tickTimer <= 0 && state.windProgress < 1) { sounds.tick(state.windProgress); tickTimer = 0.11 - state.windProgress * 0.05; }

  oval(x, groundY + 4, 22, 5);
  pen.fillStyle = "rgba(60,30,10,0.25)";
  pen.fill();
  pen.save();
  pen.translate(x + (Math.random() - 0.5) * 2 * shake, groundY - 14);
  pen.globalAlpha = 0.9;
  drawToyArt(winding.kind, mySide, { step: 0, key: time * 25, fight: false, time });
  pen.restore();
  pen.globalAlpha = 1;

  // The ring: fills gold 0–100% (normal spring), then — only for Overdrive-capable
  // toys — a second electric-blue ring fills 100–150% (charging Overdrive).
  const ringY = groundY - 14;
  const normalAmount = Math.min(1, state.windProgress);
  const ringColor = state.overwound ? "#7df9ff" : normalAmount >= 1 ? "#4cd964" : gold;
  circle(x, ringY, 36);
  pen.lineWidth = 7;
  pen.strokeStyle = "rgba(42,29,61,0.45)";
  pen.stroke();
  pen.beginPath();
  pen.arc(x, ringY, 36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * normalAmount);
  pen.lineCap = "round";
  pen.strokeStyle = normalAmount >= 1 ? "#4cd964" : gold;
  pen.stroke();
  if (state.canOverwind && state.overdriveProgress > 0) {
    circle(x, ringY, 44);
    pen.lineWidth = 5;
    pen.strokeStyle = "rgba(42,29,61,0.45)";
    pen.stroke();
    pen.beginPath();
    pen.arc(x, ringY, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.overdriveProgress);
    pen.strokeStyle = "#7df9ff";
    pen.stroke();
  }
  pen.lineCap = "butt";
  const label = state.overwound ? "OVERDRIVE!" : normalAmount >= 1 ? "FULL!" : Math.round(normalAmount * 100) + "%";
  outlinedText(label, x + (mySide === 0 ? 14 : -14), ringY - 56, 16, ringColor);
  outlinedText(state.stamina.toFixed(1) + "s", x + (mySide === 0 ? 14 : -14), ringY - 38, 12, "white");
}

// ===== DRAW EVERYTHING =====
let lastDrawTime = performance.now();

function draw() {
  const now = performance.now();
  const seconds = Math.min(0.05, (now - lastDrawTime) / 1000);
  lastDrawTime = now;
  noticeWhatHappened(seconds);
  updateEffects(seconds);

  pen.save();
  if (shake > 0) pen.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawBoard();
  // Draw toys from top lane to bottom, so lower toys overlap the ones behind them.
  const inOrder = [...match.toys].sort((a, b) => a.lane - b.lane);
  for (const toy of inOrder) drawToy(toy);
  drawWinding(seconds);
  drawEffects();
  drawPops();
  if (christmas) {
    drawChristmasLights();
    drawSnowfall();
  }
  pen.restore();

  drawTopBar();
  drawTray();
  drawMiddleMessage();
}
