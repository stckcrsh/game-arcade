// ===== THE ENDING CUTSCENE =====
// A cutscene is a little movie. Nobody controls it; it plays by itself.
// It uses a timer: at each number of seconds, something new happens.

// ----- When things happen (in seconds from the start of the cutscene) -----
const walkStart = 0.5; // the guy starts walking in
const walkEnd = 4.5; // he stops next to the throne
const turnEnd = 5; // he turns to face you
const raiseEnd = 5.8; // he lifts his sword
const tapTime = 6.2; // tap!
const burnEnd = 8; // you're all black now
const crumbleStart = 8.5;
const crumbleEnd = 10.5; // you're a pile of ash
const theEndTime = 11; // the words THE END come up

// ----- Colors and spots -----
const guyShirt = "#3366cc";
const guyPants = "#333355";
const guySkin = "#f0c8a0";
const guyHair = "#553311";
const throneZ = -4.4; // where the throne is (front/back)
const guyX = 2.3; // the guy walks along this line

// How far along something is: 0 before start, 1 after end, in between while it happens.
function progress(time, start, end) {
  return keepBetween((time - start) / (end - start), 0, 1);
}
// Go from a to b. amount 0 = a, 1 = b.
function between(a, b, amount) {
  return a + (b - a) * amount;
}

// ----- The throne room -----
function drawThroneRoom(time) {
  shape3D("box", 0, -0.5, 0, 14, 1, 16, "#555060"); // stone floor
  shape3D("box", 0, 0.02, 1, 1.8, 0.04, 10, "#aa1122"); // red carpet
  shape3D("box", 0, 3, -6, 14, 6, 0.5, "#3d3548"); // back wall
  for (const x of [-5.5, 5.5]) {
    for (const z of [-3, 2]) {
      shape3D("box", x, 2, z, 0.7, 4, 0.7, "#6a6275"); // pillar
      const flicker = 1 + Math.sin(time * 12 + x + z) * 0.15;
      shape3D("ball", x, 3, z + 0.45, 0.15 * flicker, 0.25 * flicker, 0.15 * flicker, "#ffaa33", 1); // torch
    }
  }
  // The throne: gold, with a red cushion.
  const gold = "#d4a017";
  shape3D("box", 0, 0.4, throneZ, 1.6, 0.8, 1.2, gold); // seat
  shape3D("box", 0, 0.86, throneZ, 1.4, 0.12, 1.0, "#cc2233"); // cushion
  shape3D("box", 0, 1.4, throneZ - 0.65, 1.6, 2.8, 0.3, gold); // back
  shape3D("box", -0.85, 1.05, throneZ, 0.25, 0.5, 1.1, gold); // arm rests
  shape3D("box", 0.85, 1.05, throneZ, 0.25, 0.5, 1.1, gold);
  shape3D("ball", -0.7, 2.9, throneZ - 0.65, 0.15, 0.15, 0.15, gold); // gold knobs on top
  shape3D("ball", 0.7, 2.9, throneZ - 0.65, 0.15, 0.15, 0.15, gold);
  shape3D("cone", 0, 2.8, throneZ - 0.65, 0.25, 0.5, 0.25, gold);
}

// ----- The guy with the sword -----
function drawSword() {
  shape3D("ball", 0, -0.05, 0, 0.09, 0.09, 0.09, guySkin); // hand
  shape3D("box", 0, -0.12, 0, 0.05, 0.15, 0.05, "#553311"); // handle
  shape3D("box", 0, -0.2, 0, 0.3, 0.05, 0.08, "#d4a017"); // gold cross guard
  shape3D("box", 0, -0.72, 0, 0.07, 1.0, 0.02, "#dddddd", 0.3); // shiny blade
}
function drawGuyHand() {
  shape3D("ball", 0, -0.05, 0, 0.09, 0.09, 0.09, guySkin);
}
function drawShoe() {
  shape3D("box", 0, -0.04, 0.06, 0.18, 0.1, 0.3, "#111111");
}

// swordArm: how far the sword arm is lifted. walking: legs swing.
function drawGuy(x, z, facing, swing, swordArm) {
  save3D();
  move3D(x, 0, z);
  turnY(facing);
  const leg = swing * 0.6;
  limb(-0.15, 0.9, 0, leg, 0, 0.85, 0.18, guyPants, drawShoe);
  limb(0.15, 0.9, 0, -leg, 0, 0.85, 0.18, guyPants, drawShoe);
  shape3D("box", 0, 1.3, 0, 0.55, 0.75, 0.3, guyShirt); // body
  shape3D("box", 0, 0.95, 0, 0.56, 0.08, 0.31, "#553311"); // belt
  limb(-0.35, 1.6, 0, -leg, -0.1, 0.65, 0.13, guyShirt, drawGuyHand);
  limb(0.35, 1.6, 0, swordArm, 0.05, 0.65, 0.13, guyShirt, drawSword);
  shape3D("box", 0, 1.75, 0, 0.12, 0.12, 0.12, guySkin); // neck
  shape3D("ball", 0, 1.98, 0, 0.25, 0.27, 0.25, guySkin); // head
  shape3D("ball", 0, 2.12, -0.03, 0.27, 0.16, 0.27, guyHair); // hair
  shape3D("ball", -0.09, 2.0, 0.22, 0.035, 0.035, 0.035, "#000000"); // eyes
  shape3D("ball", 0.09, 2.0, 0.22, 0.035, 0.035, 0.035, "#000000");
  shape3D("box", 0, 1.88, 0.23, 0.1, 0.02, 0.02, "#663333"); // mouth
  restore3D();
}

// Where the guy is and what he is doing at this moment.
function guyAt(time) {
  const walk = progress(time, walkStart, walkEnd);
  const z = between(6, throneZ - 0.35, walk);
  const walking = walk > 0 && walk < 1;
  const swing = walking ? Math.sin(time * Math.PI * 4) : 0;
  // He walks facing the throne, then turns a quarter turn to face you.
  const facing = between(Math.PI, Math.PI * 1.5, progress(time, walkEnd, turnEnd));
  // Sword arm: held low, lifted high, tapped down, then back low.
  let arm = between(-0.6, -2.0, progress(time, turnEnd, raiseEnd));
  if (time > raiseEnd) arm = between(-2.0, -1.68, progress(time, raiseEnd, tapTime));
  if (time > tapTime) arm = between(-1.68, -0.6, progress(time, tapTime + 0.3, tapTime + 1));
  return { z, facing, swing, arm };
}

// ----- Fire, smoke and ash -----
function drawFlames(time) {
  const sizes = [[-0.4, 0.1, 1.2], [0.4, 0.2, 1.4], [0, -0.2, 1.8], [-0.2, 0.35, 1.1], [0.25, -0.3, 1.3]];
  sizes.forEach(([dx, dz, tall], i) => {
    const flicker = tall + Math.sin(time * 14 + i * 2) * 0.35;
    const color = i % 2 ? "#ff6600" : "#ffcc00";
    shape3D("cone", dx, 0.9, throneZ + dz, 0.35, flicker, 0.35, color, 1);
  });
}

function drawSmoke(time) {
  for (let i = 0; i < 6; i++) {
    const rise = (time * 0.6 + i / 6) % 1; // each puff rises, then starts again at the bottom
    const size = 0.2 + rise * 0.4;
    shape3D("ball", Math.sin(i * 3) * 0.4, 1.5 + rise * 3, throneZ + Math.cos(i * 3) * 0.3,
      size, size, size, "#555555", 0, 0.6 * (1 - rise));
  }
}

function drawAshPile(amount) {
  shape3D("cone", 0, 0.92, throneZ, 0.6 * amount, 0.5 * amount, 0.5 * amount, "#333333");
  // The two horns are all that's left, sitting on top. Ha.
  if (amount > 0.8) {
    shape3D("cone", -0.12, 1.3, throneZ + 0.05, 0.06, 0.25, 0.06, "#888888");
    shape3D("cone", 0.15, 1.28, throneZ - 0.05, 0.06, 0.25, 0.06, "#888888");
  }
}

// ----- Draw one moment of the cutscene -----
function drawCutscene(time) {
  // The camera slowly moves in closer before the tap.
  const zoom = progress(time, walkEnd, tapTime);
  const eye = [between(3.5, 3.2, zoom), between(3.5, 2.8, zoom), between(5, -1.2, zoom)];
  startFrame(eye, [0.6, 1.4, throneZ + 0.5], "#140f1c");
  drawThroneRoom(time);

  const burnt = progress(time, tapTime, burnEnd);
  const crumble = progress(time, crumbleStart, crumbleEnd);
  if (crumble < 1) {
    // Sitting on the throne. 0.29 high puts its bottom on the cushion.
    drawCreature(0, throneZ, 0.29, 1, 0, 0, "sit", burnt, crumble);
  }
  if (crumble > 0) drawAshPile(crumble);
  if (time > tapTime && time < crumbleEnd) drawFlames(time);
  if (time > tapTime + 0.5) drawSmoke(time);

  const guy = guyAt(time);
  drawGuy(guyX, guy.z, guy.facing, guy.swing, guy.arm);
  finishFrame();
}

// ----- The words on top -----
function bigWords(text, y, size, color) {
  pen.textAlign = "center";
  pen.font = "bold " + size + "px system-ui, sans-serif";
  pen.fillStyle = color;
  pen.fillText(text, canvas.width / 2, y);
}

function drawCutsceneWords(time, triesCount) {
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.textBaseline = "middle";
  if (time < walkEnd) bigWords("Finally, a throne. Still alive. So bored...", 50, 28, "white");
  else if (time < tapTime) bigWords("Who's that guy?", 50, 30, "white");
  else if (time < tapTime + 0.8) bigWords("*tap*", 90, 60, "white");
  else if (time < theEndTime) bigWords("BURNT TO A CRISP!", 70, 54, "orange");
  else {
    pen.fillStyle = "rgba(0, 0, 0, 0.5)";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    bigWords("THE END", 170, 80, "gold");
    bigWords("You finally died!", 245, 36, "white");
    bigWords("Mixes tried: " + triesCount, 295, 26, "white");
    bigWords("Press Space or tap to play again", 380, 24, "#cccccc");
  }
}
