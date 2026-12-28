// ===== EVERYDAY LOOK: how the bakery looks when christmas is false (see the top of game.js) =====
// christmas.js is the twin of this file: it has the snow, wreaths and Santa hats.

// ----- Outside: grass, paths, trees and flowers -----
function drawRoundTree(x, z) {
  shape3D("box", x, 0.7, z, 0.4, 1.4, 0.4, "#6b3e1f");
  shape3D("ball", x, 2.2, z, 1.3, 1.2, 1.3, "#3f9b45");
  shape3D("ball", x + 0.5, 2.9, z + 0.2, 0.8, 0.8, 0.8, "#54b858");
  shape3D("ball", x - 0.6, 2.7, z - 0.1, 0.7, 0.7, 0.7, "#4aa94f");
}

function drawFlower(x, z, color) {
  shape3D("box", x, 0.15, z, 0.06, 0.3, 0.06, "#2f7a35");
  shape3D("ball", x, 0.35, z, 0.2, 0.1, 0.2, color);
  shape3D("ball", x, 0.42, z, 0.08, 0.06, 0.08, "#ffd23b");
}

const flowerColors = ["#ff6b81", "#ffffff", "#b388ff", "#ff9f43"];

function drawEveryday() {
  if (player.floor === 0) drawCakeTable();
  if (!floors[player.floor].ground) return; // no grass upstairs
  for (const counter of sectionsOn(player.floor)) {
    shape3D("box", counter.x, -0.03, roomDepth + 6.5, 3, 0.04, 12.5, "#e3cfa4"); // a sandy path to the door
    drawRoundTree(counter.x - 5.5, roomDepth + 4);
    drawRoundTree(counter.x + 6.5, roomDepth + 3);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1; // flowers on both sides of the path
      drawFlower(counter.x + side * (2 + (i * 7 % 5) * 0.25), roomDepth + 2.5 + i * 0.6, flowerColors[i % 4]);
    }
  }
}

// ----- A table with a big fancy cake (it stands where the Christmas tree goes) -----
function drawCakeTable() {
  const { x, z } = tree;
  shape3D("box", x, 0.45, z, 0.3, 0.9, 0.3, "#6b3e1f");
  shape3D("ball", x, 0.95, z, 1.4, 0.12, 1.4, "#ffffff"); // round table
  // Three layers, each one smaller than the one under it.
  const layers = ["#ffd6e0", "#fff6e0", "#c9f0e8"];
  layers.forEach((color, i) => {
    const size = 1.6 - i * 0.45, y = 1.35 + i * 0.6;
    shape3D("box", x, y, z, size, 0.6, size, color);
    // Blobs of frosting along the front and back edges.
    for (let n = 0; n <= 4; n++) {
      for (const side of [-1, 1]) {
        shape3D("ball", x + (n / 4 - 0.5) * size, y + 0.3, z + side * size / 2, 0.12, 0.1, 0.12, "#ffffff");
      }
    }
  });
  shape3D("ball", x, 2.98, z, 0.16, 0.16, 0.16, "#e01b24", 0.2); // a cherry on top
}

// ----- Bakers: you, your friend and your helpers -----
// hatColor is the band on the chef hat and the scarf, so you can tell helpers apart.
function drawBaker(baker, shirtColor, hatColor) {
  save3D();
  move3D(baker.x, 0, baker.z);
  turnY(baker.facing);
  const swing = Math.sin(baker.walkTime * 12) * 0.25;
  for (const [side, legSwing] of [[-0.2, swing], [0.2, -swing]]) {
    shape3D("box", side, 0.4, legSwing, 0.25, 0.65, 0.25, "#34495e");        // trousers
    shape3D("box", side, 0.1, legSwing + 0.06, 0.27, 0.2, 0.4, "#2d2d35");  // shoes
  }
  shape3D("box", 0, 1.1, 0, 0.8, 0.9, 0.5, shirtColor);
  shape3D("box", 0, 0.95, 0.27, 0.62, 0.85, 0.04, "#ffffff");      // white apron
  shape3D("box", 0, 0.8, 0.3, 0.32, 0.2, 0.02, "#e4e8ec");         // apron pocket
  shape3D("box", 0, 0.9, 0, 0.83, 0.07, 0.53, "#ffffff");          // apron string
  shape3D("ball", 0, 1.52, 0, 0.36, 0.1, 0.3, hatColor);           // little scarf
  shape3D("ball", 0, 1.85, 0, 0.38, 0.38, 0.38, "#f5c9a0");        // head
  shape3D("ball", 0, 1.92, -0.08, 0.39, 0.34, 0.36, "#5a3a22");    // hair at the back
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.38, 1.84, 0.04, 0.07, 0.09, 0.06, "#f5c9a0"); // round ears
    shape3D("ball", side * 0.13, 1.92, 0.34, 0.05, 0.06, 0.05, "#111111"); // eyes
    shape3D("ball", side * 0.22, 1.76, 0.29, 0.07, 0.05, 0.03, "#ff9a9a"); // cheeks
  }
  shape3D("ball", 0, 1.82, 0.38, 0.06, 0.06, 0.06, "#f0a888");     // nose
  shape3D("box", 0, 1.68, 0.36, 0.14, 0.03, 0.02, "#a0522d");      // smile
  // A puffy white chef hat.
  shape3D("box", 0, 2.25, 0, 0.62, 0.25, 0.62, hatColor);
  shape3D("box", 0, 2.45, 0, 0.58, 0.25, 0.58, "#ffffff");
  for (const [px, pz] of [[-0.2, 0.15], [0.2, 0.15], [0, -0.2]]) shape3D("ball", px, 2.68, pz, 0.3, 0.25, 0.3, "#ffffff");
  if (baker.carrying.length > 0) {
    // Arms stick out holding a stack of cookies.
    for (const side of [-0.35, 0.35]) shape3D("box", side, 1.25, 0.4, 0.15, 0.15, 0.6, shirtColor);
    baker.carrying.forEach((kind, i) => drawCookie(kind, 0, 1.4 + i * 0.25, 0.75, 0.5));
  } else {
    for (const [side, armSwing] of [[-0.48, -swing], [0.48, swing]]) {
      shape3D("box", side, 1.15, armSwing * 0.8, 0.15, 0.6, 0.15, shirtColor);
      shape3D("ball", side, 0.82, armSwing * 0.8, 0.1, 0.1, 0.1, "#f5c9a0");
    }
  }
  restore3D();
}

// ----- Everyday customers (customers.js picks which one comes) -----
// Kids and grown-ups are drawn the same way. size makes grown-ups taller.
function drawPersonCustomer(customer, size, pants, hair, skin) {
  save3D();
  stretch3D(size, size, size);
  const swing = Math.sin(customer.walkTime * 12) * 0.25;
  for (const [side, legSwing] of [[-0.18, swing], [0.18, -swing]]) {
    shape3D("box", side, 0.4, legSwing, 0.24, 0.7, 0.24, pants);
    shape3D("box", side, 0.08, legSwing + 0.05, 0.26, 0.16, 0.38, "#ffffff"); // sneakers
  }
  shape3D("box", 0, 1.1, 0, 0.72, 0.85, 0.45, customer.coat);      // T-shirt
  for (const [side, armSwing] of [[-0.44, -swing], [0.44, swing]]) {
    shape3D("box", side, 1.35, armSwing * 0.4, 0.17, 0.3, 0.2, customer.coat); // short sleeve
    shape3D("box", side, 1.02, armSwing * 0.8, 0.13, 0.45, 0.13, skin);
  }
  shape3D("ball", 0, 1.88, 0, 0.36, 0.36, 0.36, skin);
  shape3D("ball", 0, 2.0, -0.07, 0.39, 0.32, 0.37, hair);
  for (const side of [-1, 1]) shape3D("ball", side * 0.12, 1.9, 0.33, 0.05, 0.06, 0.05, "#111111"); // eyes
  shape3D("box", 0, 1.72, 0.34, 0.14, 0.03, 0.02, "#a0522d");      // smile
  restore3D();
}

function drawCatCustomer(customer) {
  const swing = Math.sin(customer.walkTime * 12) * 0.15;
  const fur = "#f0a04b", light = "#fff0d8";
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.22, 0.15, 0.1 + side * swing, 0.18, 0.15, 0.26, light);  // paws
    shape3D("ball", side * 0.48, 1.05, 0.15 - side * swing, 0.13, 0.32, 0.14, fur);   // arms
    shape3D("cone", side * 0.24, 2.05, 0, 0.15, 0.35, 0.1, fur);                      // pointy ears
    shape3D("ball", side * 0.15, 1.87, 0.37, 0.06, 0.08, 0.05, "#2d6a4f");            // green eyes
    for (const y of [1.68, 1.76]) shape3D("box", side * 0.38, y, 0.34, 0.3, 0.02, 0.02, "#ffffff"); // whiskers
  }
  shape3D("ball", 0, 0.85, 0, 0.5, 0.7, 0.42, fur);
  shape3D("ball", 0, 0.8, 0.16, 0.34, 0.52, 0.3, light);           // tummy
  shape3D("ball", 0, 1.8, 0, 0.46, 0.4, 0.4, fur);                 // head
  shape3D("ball", 0, 1.7, 0.33, 0.17, 0.12, 0.1, light);
  shape3D("ball", 0, 1.77, 0.42, 0.05, 0.04, 0.04, "#ff7a90");     // pink nose
  shape3D("box", 0, 1.4, 0, 0.56, 0.1, 0.5, customer.coat);        // collar
  shape3D("ball", 0, 1.32, 0.28, 0.08, 0.08, 0.06, "#ffd700", 0.3); // name tag
  // A tail that curls up and sways.
  for (let i = 0; i < 5; i++) shape3D("ball", Math.sin(clock * 3 + i * 0.4) * 0.12, 0.5 + i * 0.2, -0.45 - Math.sin(i / 4 * Math.PI) * 0.2, 0.1, 0.14, 0.1, fur);
}

// ----- Toys for the Gift Shop -----
function drawTeddy(x, y, z, s) {
  const fur = "#b5793f", light = "#ecc998";
  shape3D("ball", x, y - s * 0.25, z, s * 0.5, s * 0.55, s * 0.4, fur);
  shape3D("ball", x, y - s * 0.25, z + s * 0.2, s * 0.32, s * 0.38, s * 0.25, light);
  shape3D("ball", x, y + s * 0.5, z, s * 0.42, s * 0.4, s * 0.38, fur);
  shape3D("ball", x, y + s * 0.4, z + s * 0.32, s * 0.18, s * 0.14, s * 0.12, light);
  shape3D("ball", x, y + s * 0.45, z + s * 0.44, s * 0.06, s * 0.05, s * 0.04, "#111111");
  for (const side of [-1, 1]) {
    shape3D("ball", x + side * s * 0.32, y + s * 0.85, z, s * 0.16, s * 0.16, s * 0.1, fur);              // ears
    shape3D("ball", x + side * s * 0.15, y + s * 0.6, z + s * 0.35, s * 0.05, s * 0.06, s * 0.04, "#111111"); // eyes
    shape3D("ball", x + side * s * 0.5, y - s * 0.05, z + s * 0.1, s * 0.17, s * 0.3, s * 0.17, fur);     // arms
    shape3D("ball", x + side * s * 0.3, y - s * 0.75, z + s * 0.2, s * 0.2, s * 0.18, s * 0.28, fur);     // legs
  }
}

// y is where the robot's feet are.
function drawRobot(x, y, z, s) {
  shape3D("box", x, y + s * 0.85, z, s * 0.75, s * 0.75, s * 0.5, "#6fb7d6");              // body
  shape3D("box", x, y + s * 0.9, z + s * 0.26, s * 0.45, s * 0.35, s * 0.03, "#2d3436");    // screen
  shape3D("box", x, y + s * 1.5, z, s * 0.6, s * 0.45, s * 0.45, "#a9d8ea");               // head
  shape3D("box", x, y + s * 1.38, z + s * 0.23, s * 0.3, s * 0.06, s * 0.02, "#2d3436");    // mouth
  shape3D("box", x, y + s * 1.85, z, s * 0.05, s * 0.3, s * 0.05, "#808890");              // antenna
  shape3D("ball", x, y + s * 2.03, z, s * 0.1, s * 0.1, s * 0.1, "#ff9f43", 0.8);
  for (const side of [-1, 1]) {
    shape3D("box", x + side * s * 0.2, y + s * 0.24, z, s * 0.22, s * 0.48, s * 0.3, "#808890"); // legs
    shape3D("box", x + side * s * 0.47, y + s * 0.85, z, s * 0.16, s * 0.6, s * 0.2, "#808890"); // arms
    shape3D("ball", x + side * s * 0.14, y + s * 1.56, z + s * 0.23, s * 0.08, s * 0.08, s * 0.03, "#ffe066", 1); // glowing eyes
    shape3D("ball", x + side * s * 0.12, y + s * 0.9, z + s * 0.29, s * 0.05, s * 0.05, s * 0.02, side < 0 ? "#ff6b81" : "#4cd964", 1);
  }
}

function drawLollipop(x, y, z, s) {
  shape3D("box", x, y - s * 0.4, z, s * 0.12, s * 1.2, s * 0.12, "#ffffff"); // stick
  shape3D("ball", x, y + s * 0.5, z, s * 0.6, s * 0.6, s * 0.15, "#ff6b9d");
  for (let i = 0; i < 12; i++) { // dots in a swirl: each one is further round and further out
    const turn = i * 0.8, out = s * 0.045 * i;
    shape3D("ball", x + Math.cos(turn) * out, y + s * 0.5 + Math.sin(turn) * out, z + s * 0.12, s * 0.09, s * 0.09, s * 0.06, "#ffffff");
  }
}

// ----- Decorations for the front of the bakery -----
const balloonColors = ["#ff6b81", "#ffd23b", "#54c7ec", "#7bd88f", "#b388ff"];

function drawBalloonArch() {
  const z = roomDepth + 0.8, r = 2;
  for (let i = 0; i <= 16; i++) {
    const a = i / 16 * Math.PI;
    shape3D("ball", Math.cos(a) * r, 2.6 + Math.sin(a) * r, z, 0.32, 0.36, 0.32, balloonColors[i % 5]);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) shape3D("ball", side * r, 0.35 + i * 0.5, z, 0.32, 0.36, 0.32, balloonColors[(i + 2) % 5]);
  }
}

// A giant donut on the left wall. It faces into the room, so it is a ring in y and z.
function drawGiantDonut(x, y, z) {
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2;
    const dy = Math.sin(a) * 0.75, dz = Math.cos(a) * 0.75;
    shape3D("ball", x, y + dy, z + dz, 0.35, 0.42, 0.42, "#d9a05b");
    shape3D("ball", x + 0.14, y + dy, z + dz, 0.3, 0.36, 0.36, "#ff8fb8"); // pink icing
    shape3D("box", x + 0.44, y + dy * (i % 2 ? 1.2 : 0.8), z + dz * (i % 2 ? 1.2 : 0.8), 0.05, 0.14, 0.06, balloonColors[i % 5]); // sprinkles
  }
}
