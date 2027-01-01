// ===== DRAWING A SNOWBOARDER IN 3D =====
// This draws you AND the computer riders. Each rider has a "look":
// their colors and the number on their race bib.
// The rider's back faces the camera (+z), and the face looks down the mountain (-z).

function drawRider3D(rider, x, z) {
  const look = rider.look;
  save3D();
  standOnHill(x, z);
  // A shadow on the snow, so you can see how high they are.
  const shadow = 0.7 / (1 + rider.height * 0.3);
  shape3D("disc", 0, 0.02, 0, shadow, 1, shadow * 1.4, "#1d2b4a", 0, 0.25);
  move3D(0, rider.height, 0);
  // Tip over when wiping out, lean when steering.
  if (rider.wipeoutLeft > 0) turnZ(Math.PI / 2.2);
  else turnZ(-rider.lean * 0.35);
  // A spin turns the rider around like a top.
  if (rider.spinning) turnY(rider.spinAngle);
  // A flip spins the rider around their middle (1 step up from the board).
  if (rider.flipping) {
    move3D(0, 1, 0);
    turnX(rider.flipAngle);
    move3D(0, -1, 0);
  }
  drawBoard(look);
  drawLegs(look);
  drawBody(rider, look);
  drawArm(rider, look, -1);
  drawArm(rider, look, 1);
  drawHead(look);
  restore3D();
}

function drawBoard(look) {
  shape3D("box", 0, 0.06, 0, 0.5, 0.08, 1.5, look.board);
  shape3D("ball", 0, 0.1, -0.75, 0.25, 0.08, 0.2, look.board);     // rounded front tip
  shape3D("ball", 0, 0.1, 0.75, 0.25, 0.08, 0.2, look.board);      // rounded back tip
  shape3D("box", 0, 0.11, 0, 0.52, 0.02, 0.18, "#ffffff");         // white stripe across
  shape3D("box", 0, 0.11, 0.45, 0.52, 0.02, 0.08, "#222222");      // black stripe near the back
}

function drawLegs(look) {
  for (const side of [-1, 1]) {
    const x = side * 0.14;
    shape3D("box", x, 0.13, 0, 0.26, 0.08, 0.34, "#222222");       // binding that holds the boot
    shape3D("box", x, 0.22, 0, 0.2, 0.18, 0.3, "#3d3d3d");         // boot
    shape3D("box", x, 0.5, 0, 0.19, 0.45, 0.22, look.pants);       // leg
    shape3D("box", x, 0.52, -0.11, 0.17, 0.12, 0.02, "#ffffff");   // shiny knee patch
  }
}

function drawBody(rider, look) {
  shape3D("box", 0, 0.78, 0, 0.5, 0.12, 0.3, "#222222");           // belt
  shape3D("box", 0, 1.05, 0, 0.6, 0.55, 0.35, look.jacket);        // jacket
  shape3D("box", 0, 1.05, 0.18, 0.4, 0.4, 0.02, "#ffffff");        // race bib on the back
  drawNumber(look.number, 0, 1.05, 0.195);
  // Scarf around the neck, with an end that flaps in the wind.
  shape3D("box", 0, 1.36, 0, 0.42, 0.1, 0.38, look.scarf);
  const flap = Math.sin(performance.now() / 90 + look.number) * 0.25 + rider.speed / 900;
  save3D();
  move3D(0.1, 1.36, 0.19);
  turnX(-(flap + 0.5)); // blow backward, toward the camera
  shape3D("box", 0, -0.18, 0, 0.12, 0.36, 0.03, look.scarf);
  restore3D();
}

// side is -1 for the left arm, 1 for the right arm.
function drawArm(rider, look, side) {
  // Arms point a bit down when riding, and up when flying!
  const flying = rider.height > 0 || rider.upSpeed > 0;
  const tilt = flying ? 0.7 : -0.25;
  save3D();
  move3D(side * 0.3, 1.25, 0); // the shoulder
  turnZ(side * tilt);           // turn at the shoulder, so the arm swings like a real one
  shape3D("box", side * 0.25, 0, 0, 0.5, 0.15, 0.15, look.jacket);
  shape3D("box", side * 0.4, 0, 0, 0.05, 0.16, 0.16, "#ffffff");   // white stripe on the sleeve
  shape3D("ball", side * 0.56, 0, 0, 0.1, 0.1, 0.1, "#222222");    // mitten
  restore3D();
}

function drawHead(look) {
  shape3D("box", 0, 1.43, 0, 0.14, 0.06, 0.14, look.skin);         // neck
  shape3D("ball", 0, 1.6, 0, 0.24, 0.24, 0.24, look.skin);         // head
  shape3D("ball", 0, 1.56, 0.06, 0.25, 0.2, 0.22, look.hair);      // hair poking out the back
  shape3D("ball", -0.24, 1.6, 0, 0.05, 0.07, 0.06, look.skin);     // ears
  shape3D("ball", 0.24, 1.6, 0, 0.05, 0.07, 0.06, look.skin);
  // Goggles: a strap all the way around, and big orange lenses on the front.
  shape3D("ball", 0, 1.64, 0, 0.255, 0.05, 0.255, "#222222");
  shape3D("box", 0, 1.64, -0.21, 0.4, 0.13, 0.06, "#ff9f1c", 0.3);
  if (christmas) {
    // A Santa hat: a red cone with a fluffy white edge and pom-pom.
    shape3D("ball", 0, 1.74, 0, 0.27, 0.12, 0.27, "#e02b2b");
    shape3D("cone", 0, 1.78, 0, 0.25, 0.5, 0.25, "#e02b2b");
    shape3D("ball", 0, 1.72, 0, 0.29, 0.06, 0.29, "#ffffff");
    shape3D("ball", 0, 2.28, 0, 0.09, 0.09, 0.09, "#ffffff");
    return;
  }
  shape3D("ball", 0, 1.74, 0, 0.27, 0.17, 0.27, look.hat);         // hat
  shape3D("ball", 0, 1.69, 0, 0.275, 0.04, 0.275, "#ffffff");      // stripe around the hat
  shape3D("ball", 0, 1.94, 0, 0.09, 0.09, 0.09, "#ffffff");        // pom-pom
}

// Numbers made of 7 little bars, like on a digital clock.
// Each letter is one bar: a top, b top-right, c bottom-right, d bottom,
// e bottom-left, f top-left, g middle.
const digitBars = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];

function drawNumber(number, x, y, z) {
  const w = 0.14, h = 0.24, t = 0.04; // width, height and thickness of the bars
  const bars = {
    a: [0, h / 2, w, t], d: [0, -h / 2, w, t], g: [0, 0, w, t],
    f: [-w / 2, h / 4, t, h / 2], b: [w / 2, h / 4, t, h / 2],
    e: [-w / 2, -h / 4, t, h / 2], c: [w / 2, -h / 4, t, h / 2],
  };
  for (const letter of digitBars[number % 10]) {
    const [bx, by, bw, bh] = bars[letter];
    shape3D("box", x + bx, y + by, z, bw, bh, 0.01, "#111111");
  }
}
