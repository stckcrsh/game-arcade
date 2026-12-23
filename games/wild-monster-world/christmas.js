// ===== CHRISTMAS: snow, lights, presents and Santa hats =====
// Turn it all on or off with the christmas setting at the top of game.js.
const ornamentColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];

// Shiny balls on the tree and a star on top. They twinkle on and off.
function decorateTree(x, z, size) {
  for (let i = 0; i < 7; i++) {
    const up = 0.1 + (i % 3) * 0.2; // how far up the bottom cone, 0 to 1
    const out = 1.5 * size * (1 - up); // just outside the cone, which gets thinner near the top
    const turn = i * 2.4 + x;
    const twinkle = 0.6 + Math.sin(worldTime * 3 + i + x) * 0.4;
    const color = ornamentColors[i % ornamentColors.length];
    shape3D("ball", x + Math.sin(turn) * out, size + up * 2.3 * size, z + Math.cos(turn) * out, 0.22 * size, 0.22 * size, 0.22 * size, color, twinkle);
  }
  shape3D("ball", x, 4.25 * size, z, 0.4 * size, 0.4 * size, 0.4 * size, "#ffe066", 1); // the star
}

// A red hat with a white fuzzy edge and a pom-pom.
function drawSantaHat() {
  shape3D("tube", 0, 2.1, 0, 0.66, 0.14, 0.66, "#ffffff");
  shape3D("cone", 0, 2.22, 0, 0.42, 0.9, 0.42, "#e02b2b");
  shape3D("ball", 0, 3.12, 0, 0.2, 0.2, 0.2, "#ffffff");
}

// Coins on the ground look like presents at Christmas.
function drawPresent(x, z, number) {
  const colors = ["#e02b2b", "#2e9e4f", "#4fb8ff", "#b46bff"];
  save3D();
  move3D(x, 0.4 + Math.abs(Math.sin(worldTime * 3 + number)) * 0.15, z);
  turnY(worldTime + number);
  shape3D("box", 0, 0, 0, 0.7, 0.6, 0.7, colors[number % colors.length]);
  shape3D("box", 0, 0, 0, 0.16, 0.62, 0.72, "#ffd23f"); // ribbons
  shape3D("box", 0, 0, 0, 0.72, 0.62, 0.16, "#ffd23f");
  shape3D("ball", 0, 0.35, 0, 0.3, 0.18, 0.3, "#ffd23f"); // bow
  restore3D();
}

function drawSnowfall() {
  for (let i = 0; i < 60; i++) {
    const fall = (worldTime * 0.12 + i * 0.37) % 1;
    const x = ((i * 137) % 400) / 10 - 20 + Math.sin(worldTime + i) * 0.5;
    shape3D("ball", x, 12 - fall * 12, ((i * 59) % 260) / 10 - 13, 0.12, 0.12, 0.12, "#ffffff", 1);
  }
}

// The giant tree in Breezy Meadow, with presents underneath.
function drawBigTree() {
  drawTree(-10, -3, 2);
  for (let i = 0; i < 5; i++) {
    save3D();
    move3D(-10 + (i - 2) * 1.1, 0.35, -1.2 + (i % 2) * 0.6);
    turnY(i);
    shape3D("box", 0, 0, 0, 0.8, 0.7, 0.8, ["#e02b2b", "#2e9e4f", "#4fb8ff", "#b46bff", "#ffd23f"][i]);
    shape3D("box", 0, 0, 0, 0.18, 0.72, 0.82, i === 4 ? "#e02b2b" : "#ffd23f");
    restore3D();
  }
}

function drawChristmas() {
  if (areaNumber !== 3) drawSnowfall(); // Frosty Peaks already has snow
  if (areaNumber === 0) drawBigTree();
}
