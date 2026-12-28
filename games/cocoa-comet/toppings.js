// ===== TOPPINGS: what riders want on their hot chocolate =====
const toppings = [
  { id: "marshmallow", name: "Marshmallow" },
  { id: "candycane",   name: "Candy cane" },
  { id: "cream",       name: "Cream" },
];

// The 3D topping on top of a mug. 0, 0, 0 is the middle of the cocoa.
function drawTopping3D(id) {
  if (id === "candycane") {
    for (let i = 0; i < 5; i++) shape3D("drum", 0.1, i * 0.16, 0, 0.1, 0.17, 0.1, i % 2 ? "#ffffff" : "#ff3b4f", 0.2);
    shape3D("ball", -0.02, 0.84, 0, 0.16, 0.1, 0.1, "#ffffff", 0.2);
    shape3D("ball", -0.18, 0.74, 0, 0.1, 0.14, 0.1, "#ff3b4f", 0.2);
  } else if (id === "cream") {
    for (let i = 0; i < 3; i++) shape3D("ball", 0, 0.08 + i * 0.2, 0, 0.42 - i * 0.12, 0.16, 0.42 - i * 0.12, "#fffaf0", 0.3);
  } else {
    for (const [x, z] of [[0.15, 0.1], [-0.15, 0.12], [0, -0.18]]) shape3D("ball", x, 0.06, z, 0.14, 0.1, 0.14, "#ffffff", 0.3);
  }
}

// The flat picture of a topping, for bubbles and buttons.
function drawToppingPicture(brush, id, x, y, size) {
  brush.save();
  brush.translate(x, y);
  brush.scale(size / 24, size / 24);
  brush.lineCap = "round";
  if (id === "marshmallow") {
    for (const [mx, my, color] of [[-10, -1, "#ffffff"], [0, -8, "#ffc2dc"], [1, 3, "#ffffff"]]) {
      brush.fillStyle = color;
      brush.strokeStyle = "#a58a9c";
      brush.lineWidth = 1.5;
      brush.beginPath();
      brush.rect(mx, my, 9, 8);
      brush.fill();
      brush.stroke();
    }
  }
  if (id === "candycane") {
    // Draw the whole cane in red, then white dashes on top make the stripes.
    for (const [color, dashes] of [["#e8304a", []], ["#ffffff", [3, 5]]]) {
      brush.strokeStyle = color;
      brush.lineWidth = 5;
      brush.lineCap = dashes.length ? "butt" : "round";
      brush.setLineDash(dashes);
      brush.beginPath();
      brush.moveTo(5, 11);
      brush.lineTo(5, -4);
      brush.arc(0, -4, 5, 0, Math.PI, true);
      brush.stroke();
    }
  }
  if (id === "cream") {
    brush.fillStyle = "#fff3d6";
    brush.strokeStyle = "#b08a5a";
    brush.lineWidth = 1.5;
    for (const [cy, w] of [[7, 11], [1, 8], [-5, 5]]) {
      brush.beginPath();
      brush.ellipse(0, cy, w, 4.5, 0, 0, Math.PI * 2);
      brush.fill();
      brush.stroke();
    }
    brush.fillStyle = "#ff3b4f";
    brush.beginPath();
    brush.arc(0, -10, 2.6, 0, Math.PI * 2);
    brush.fill();
  }
  brush.restore();
}
