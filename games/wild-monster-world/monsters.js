// ===== WILD MONSTERS: the ones you can find and catch =====
// Each one is drawn around the spot 0, 0, using the helpers in game.js.
const wildMonsters = {
  puffdandy: { name: "Puffdandy", draw: drawPuffdandy },
  hopstump: { name: "Hopstump", draw: drawHopstump },
  clamuncher: { name: "Clamuncher", draw: drawClamuncher },
  sandwitch: { name: "Sandwitch", draw: drawSandwitch },
  toastoad: { name: "Toastoad", draw: drawToastoad },
  embermoth: { name: "Embermoth", draw: drawEmbermoth },
};

function drawPuffdandy() { // a fluffy dandelion
  pen.fillStyle = "#4b9650";
  pen.fillRect(-3, 10, 6, 26);
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    circle(Math.cos(turn) * 24, Math.sin(turn) * 24 - 6, 7, "white");
  }
  circle(0, -6, 21, "#fff3c4");
  eyes(0, -8, 8);
}
function drawHopstump() { // a tree stump on frog feet
  for (const side of [-1, 1]) oval(side * 16, 31, 14, 6, "#6fae3d");
  pen.fillStyle = "#8a5a3b";
  pen.fillRect(-20, -14, 40, 44);
  oval(0, -14, 20, 8, "#d9a873");
  oval(0, -14, 11, 4, "#b37f50");
  eyes(0, 6, 9);
}
function drawClamuncher() { // a clam with big teeth
  oval(0, 16, 34, 16, "#b56fa8");
  oval(0, 4, 30, 10, "#5c2f55");
  for (let x = -20; x <= 20; x += 10) shape([[x - 5, 0], [x + 5, 0], [x, 11]], "white");
  oval(0, -10, 34, 13, "#d88fca");
  eyes(0, -22, 12);
}
function drawSandwitch() { // a sandwich who is also a witch
  oval(0, 22, 32, 9, "#d9a860");
  oval(0, 13, 35, 6, "#7cc04f");
  oval(0, 7, 32, 5, "#e4572e");
  oval(0, -4, 32, 13, "#e8bd78");
  eyes(0, -3, 10);
  oval(0, -16, 27, 5, "#49306b");
  shape([[-15, -17], [15, -17], [9, -46]], "#49306b");
}
function drawToastoad() { // a toad with a toast body
  for (const side of [-1, 1]) oval(side * 24, 24, 13, 8, "#a3632c");
  pen.fillStyle = "#a3632c";
  pen.fillRect(-25, -16, 50, 44);
  pen.fillStyle = "#f0c27b";
  pen.fillRect(-19, -10, 38, 32);
  for (const side of [-1, 1]) circle(side * 14, -18, 10, "#a3632c");
  eyes(0, -19, 14);
  oval(0, 5, 13, 3, "#6b3d17");
}
function drawEmbermoth() { // a moth with glowing wings
  for (const side of [-1, 1]) {
    oval(side * 23, -8, 19, 16, "#ff8a3d");
    oval(side * 19, 15, 13, 11, "#ffc93d");
    circle(side * 24, -8, 6, "#7a2432");
  }
  oval(0, 4, 9, 25, "#552633");
  eyes(0, -10, 5);
}
