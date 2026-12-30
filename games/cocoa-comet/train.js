// ===== THE TRAIN: the engine, the cars and the riders =====
// Everything here only draws. The rules of the game live in game.js.

// The 3D kit has no drum shape (like a tin can), so we make our own.
// It is 1 tall and 1 wide from the middle, and stands on its flat end.
function drumCorners(slices) {
  const list = [];
  for (let s = 0; s < slices; s++) {
    const a = 2 * Math.PI * s / slices, b = 2 * Math.PI * (s + 1) / slices;
    const ax = Math.cos(a), az = Math.sin(a), bx = Math.cos(b), bz = Math.sin(b);
    list.push(ax,0,az, bx,0,bz, bx,1,bz, ax,0,az, bx,1,bz, ax,1,az); // the side
    list.push(0,1,0, ax,1,az, bx,1,bz);                              // the lid
    list.push(0,0,0, ax,0,az, bx,0,bz);                              // the bottom
  }
  return list;
}

const gold = "#ffcf4a";
const bulbColors = ["#ff5f5f", "#ffd23f", "#5fd0ff", "#ff8df0", "#8dff9a"];

// A star made of five cones pointing outwards.
function drawStar(x, y, z, size, turn = 0) {
  save3D();
  move3D(x, y, z);
  turnZ(turn);
  for (let i = 0; i < 5; i++) {
    shape3D("cone", 0, 0, 0, size * 0.36, size, size * 0.3, "#fff0a0", 1);
    turnZ(Math.PI * 2 / 5);
  }
  restore3D();
}

function drawMug(x, y, z, size, color, topping = "marshmallow") {
  save3D();
  move3D(x, y, z);
  stretch3D(size, size, size);
  shape3D("drum", 0, 0, 0, 0.5, 1, 0.5, color);
  shape3D("drum", 0, 0.96, 0, 0.42, 0.06, 0.42, "#6b3a1e");                      // the cocoa
  save3D();
  move3D(0, 1, 0);
  drawTopping3D(topping);
  restore3D();
  shape3D("box", 0.68, 0.75, 0, 0.4, 0.14, 0.16, color);                         // the handle
  shape3D("box", 0.68, 0.25, 0, 0.4, 0.14, 0.16, color);
  shape3D("box", 0.82, 0.5, 0, 0.14, 0.6, 0.16, color);
  restore3D();
}

function drawWheel(x, radius, rolled, side = 0.8) {
  save3D();
  move3D(x, radius + 0.1, side);
  turnZ(-rolled / radius); // a bigger wheel turns more slowly
  save3D();
  turnX(Math.PI / 2);      // lay the drum on its side
  shape3D("drum", 0, 0, 0, radius, 0.2, radius, "#2b2350");
  restore3D();
  shape3D("box", 0, 0, 0.22, radius * 1.7, 0.12, 0.06, gold);
  shape3D("box", 0, 0, 0.22, 0.12, radius * 1.7, 0.06, gold);
  restore3D();
}

function drawEngine(x, paint, rolled, time) {
  save3D();
  move3D(x, 0, 0);
  shape3D("box", 0, 0.95, 0, 4.7, 0.35, 1.7, "#2b2350");
  // The long round body, lying on its side.
  save3D();
  move3D(-0.9, 2, 0);
  turnZ(-Math.PI / 2);
  shape3D("drum", 0, 0, 0, 0.92, 2.9, 0.92, paint.main);
  for (const along of [0.7, 1.7, 2.75]) shape3D("drum", 0, along, 0, 0.97, 0.12, 0.97, gold);
  restore3D();
  shape3D("ball", 2, 2, 0, 0.55, 0.88, 0.88, paint.second);
  drawStar(2.75, 2, 0.35, 0.85, Math.sin(time * 2) * 0.2);
  // The driver's cabin.
  shape3D("box", -1.5, 2.25, 0, 1.6, 2.4, 1.9, paint.second);
  shape3D("box", -1.5, 2.6, 0.96, 1, 0.95, 0.06, "#ffe9a0", 1);
  shape3D("box", -1.5, 2.6, 1, 0.08, 0.95, 0.06, gold);
  shape3D("box", -1.5, 3.55, 0, 2.1, 0.22, 2.3, gold);
  shape3D("ball", -1.5, 3.65, 0, 0.95, 0.25, 1, "#ffffff");
  drawMug(0.8, 2.85, 0, 1.35, "#fff3e0"); // the chimney is a giant mug!
  for (const wheel of [-1.5, 0.1, 1.5]) drawWheel(wheel, wheel < -1 ? 0.7 : 0.5, rolled);
  restore3D();
}

function drawCar(x, paint, rolled, time, hideRoof = false) {
  save3D();
  move3D(x, 0, 0);
  shape3D("box", 2.5, 0.95, 0.55, 0.9, 0.3, 1.2, "#8a5a36"); // a little bridge to the next car
  shape3D("box", 0, 0.95, 0, 4.4, 0.3, 2.6, "#2b2350");
  shape3D("box", 0, 1.1, 0.55, 4.4, 0.04, 1.2, "#b8344f");   // the carpet you walk on
  shape3D("box", 0, 1.3, -0.75, 4.1, 0.4, 0.9, "#8a5a36");   // the bench
  shape3D("box", 0, 1.4, 1.28, 4.4, 0.7, 0.12, paint.main);
  shape3D("box", 0, 1.8, 1.3, 4.5, 0.12, 0.16, gold);
  shape3D("box", 0, 1.7, -1.28, 4.4, 1.3, 0.12, paint.second);
  for (const side of [-2.15, 2.15]) {
    shape3D("box", side, 1.4, -0.68, 0.12, 0.7, 1.2, paint.main); // the wall stops here to leave a doorway
    for (const z of [-1.25, -0.08, 1.25]) shape3D("box", side, 2.6, z, 0.12, 2.9, 0.12, gold);
  }
  if (!hideRoof) {
    shape3D("box", 0, 4.05, 0, 4.7, 0.16, 2.9, paint.second);
    shape3D("box", 0, 4.18, 0, 4.4, 0.14, 2.6, "#ffffff"); // snow on the roof
  }
  for (let i = 0; i < 9; i++) {                            // twinkling bulbs along the roof
    const glow = 0.65 + Math.sin(time * 4 + i * 2) * 0.35;
    shape3D("ball", -2 + i * 0.5, 3.9 - Math.sin((i % 4) / 4 * Math.PI) * 0.14, 1.45, 0.1, 0.12, 0.1, bulbColors[i % 5], glow);
  }
  for (const wheel of [-1.4, 1.4]) drawWheel(wheel, 0.42, rolled, 1.1);
  restore3D();
}

// ----- The riders -----
const riderKinds = [
  { name: "bunny",   fur: "#f3e3e8", face: "#ffffff", ears: "long" },
  { name: "bear",    fur: "#a06a42", face: "#d9b08c", ears: "round" },
  { name: "fox",     fur: "#f08a3c", face: "#fff1e0", ears: "pointy" },
  { name: "penguin", fur: "#39406b", face: "#ffffff", ears: "none" },
  { name: "cat",     fur: "#8f95a8", face: "#e6e8f0", ears: "pointy" },
];

function drawRider(rider, x, time) {
  if (!animalRiders) { drawPersonRider(rider, x); return; }
  const kind = riderKinds[rider.kind];
  const cold = rider.mood === "wants" && rider.warmth <= 0;
  const shiver = cold ? Math.sin(time * 45) * 0.05 : 0;
  const jump = rider.mood === "happy" || cheerTime > 0 ? Math.abs(Math.sin(time * 6 + rider.seat)) * 0.18 : 0;
  const fur = cold ? "#9ccdf5" : kind.fur; // chilly riders turn icy blue
  save3D();
  move3D(x + shiver, 1.75 + jump, 0.1);
  shape3D("ball", 0, 0, 0, 0.5, 0.6, 0.42, fur);
  shape3D("drum", 0, 0.42, 0, 0.36, 0.2, 0.36, rider.scarf);
  shape3D("box", 0.2, 0.2, 0.4, 0.18, 0.5, 0.08, rider.scarf);
  shape3D("ball", 0, 0.95, 0, 0.5, 0.46, 0.45, fur);
  shape3D("ball", 0, 0.84, 0.26, 0.3, 0.24, 0.24, kind.face);
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.18, 1.05, 0.4, 0.065, 0.085, 0.05, "#1a1a2e");
    if (kind.ears === "round") shape3D("ball", side * 0.36, 1.33, 0, 0.17, 0.17, 0.1, fur);
    if (kind.ears === "pointy") shape3D("cone", side * 0.3, 1.25, 0, 0.18, 0.4, 0.12, fur);
    if (kind.ears === "long") shape3D("ball", side * 0.18, 1.6, 0, 0.11, 0.38, 0.09, fur);
  }
  shape3D("ball", 0, 0.9, 0.5, 0.075, 0.055, 0.06, kind.ears === "none" ? "#ffa930" : "#40283a");
  if (rider.mood === "happy") drawMug(-0.25, 0.05, 0.5, 0.42, "#ff6b6b", rider.given);
  restore3D();
}
