// ===== CHRISTMAS: snow, tree lights, a star and presents =====
// Turn it all on or off with the christmas setting at the top of game.js.
const ornamentColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];
const presentColors = ["#e02b2b", "#2e9e4f", "#4fb8ff", "#b46bff"];

// Shiny balls on a pine tree and a star on top. glow makes them twinkle.
// This is drawn inside drawTree, so 0, 0, 0 is the bottom of the tree.
function decorateTree(seed) {
  for (let i = 0; i < 6; i++) {
    const up = 1.3 + (i % 3) * 0.6;   // how high on the tree
    const out = 1.25 - (i % 3) * 0.3;  // the tree gets thinner near the top
    const turn = i * 2.1 + seed;
    const twinkle = 0.6 + Math.sin(showTime * 3 + i + seed) * 0.4;
    shape3D("ball", Math.sin(turn) * out, up, Math.cos(turn) * out, 0.16, 0.16, 0.16, ornamentColors[i % 5], twinkle);
  }
  shape3D("ball", 0, 4.85, 0, 0.28, 0.28, 0.28, "#ffe066", 1); // the star
}

// One present with ribbons and a bow.
function drawPresent(x, z, size, number) {
  save3D();
  move3D(x, size / 2, z);
  turnY(number * 0.9);
  shape3D("box", 0, 0, 0, size, size, size, presentColors[number % presentColors.length]);
  shape3D("box", 0, 0, 0, size * 0.22, size * 1.02, size * 1.02, "#ffd23f");
  shape3D("box", 0, 0, 0, size * 1.02, size * 1.02, size * 0.22, "#ffd23f");
  shape3D("ball", 0, size * 0.55, 0, size * 0.3, size * 0.18, size * 0.3, "#ffd23f");
  restore3D();
}

// A ring of presents around the finished snowman.
function drawPresentsAround(radius) {
  for (let i = 0; i < 6; i++) {
    const turn = i * 1.05 + 0.4;
    drawPresent(Math.sin(turn) * radius, Math.cos(turn) * radius, 0.6 + (i % 3) * 0.2, i);
  }
}

// A free top hat for Christmas, with a sprig of holly on the band.
// If you already put your own top hat or crown on, it stays out of the way.
function drawChristmasTopHat(head) {
  if (placed.some((deco) => deco.id === "tophat" || deco.id === "crown")) return;
  const s = head.r;
  save3D();
  move3D(0, head.y + s, 0);
  toppingDrawers.tophat(s);
  // Holly: two green leaves and three red berries on the front of the band.
  shape3D("ball", -s * 0.15, -0.08 * s, s * 0.53, s * 0.16, s * 0.08, s * 0.04, "#2e9e4f");
  shape3D("ball", s * 0.15, -0.08 * s, s * 0.53, s * 0.16, s * 0.08, s * 0.04, "#2e9e4f");
  for (const x of [-0.06, 0, 0.06]) shape3D("ball", x * s, -0.02 * s, s * 0.56, s * 0.06, s * 0.06, s * 0.06, "#ff1a1a", 0.3);
  restore3D();
}

// Snowflakes fall on the flat words canvas, in front of everything.
const flakes = Array.from({ length: 70 }, () => ({
  across: Math.random(), start: Math.random(), speed: 0.05 + Math.random() * 0.07, size: 1.5 + Math.random() * 2.5,
}));
function drawSnowfall() {
  pen.fillStyle = "rgba(255, 255, 255, 0.9)";
  for (const flake of flakes) {
    // % (remainder) wraps a flake back to the top after it falls off the bottom.
    const y = ((flake.start + showTime * flake.speed) % 1) * (canvas.height + 20) - 10;
    const x = flake.across * canvas.width + Math.sin(showTime + flake.start * 10) * 15;
    pen.beginPath();
    pen.arc(x, y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}
