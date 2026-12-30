// ===== THE STATION: everything you can build =====
// To add a new thing: put it in this list, then add a drawing for it below.
const thingsToBuild = [
  { id: "lights",   name: "🎄 Rainbow lights",    price: 15 },
  { id: "lamps",    name: "💡 Star lamps",        price: 25 },
  { id: "tree",     name: "🌲 Giant tree",        price: 40 },
  { id: "fountain", name: "☕ Cocoa fountain",    price: 60 },
  { id: "clock",    name: "🕰️ Clock tower",       price: 80 },
  { id: "globe",    name: "🔮 Giant snow globe",  price: 100 },
  { id: "arch",     name: "🌈 Arch of light",     price: 130 },
  { id: "aurora",   name: "🌌 Dancing sky",       price: 170 },
];

function drawPine(x, z, size) {
  save3D();
  move3D(x, 0, z);
  stretch3D(size, size, size);
  shape3D("drum", 0, 0, 0, 0.2, 0.7, 0.2, "#5a3d2b");
  for (let i = 0; i < 3; i++) {
    shape3D("cone", 0, 0.5 + i * 0.8, 0, 1.2 - i * 0.3, 1.4, 1.2 - i * 0.3, "#1f6b52");
    shape3D("cone", 0, 1.3 + i * 0.8, 0, 0.55 - i * 0.14, 0.64, 0.55 - i * 0.14, "#eef6ff");
  }
  restore3D();
}

// One drawing for each thing in the list. "time" makes them move and twinkle.
const stationDrawings = {
  lights(time) {
    for (const x of [-24, -18, -12, -6, 6, 12, 18, 24]) shape3D("drum", x, 0.5, -3, 0.1, 5.6, 0.1, "#6b4b9a");
    for (let i = 0; i <= 96; i++) {
      const x = -24 + i * 0.5;
      const sag = Math.sin((i % 12) / 12 * Math.PI) * 0.9; // the string hangs down in the middle
      shape3D("ball", x, 6 - sag, -3, 0.15, 0.18, 0.15, bulbColors[i % 5], 0.6 + Math.sin(time * 4 + i) * 0.4);
    }
  },
  lamps(time) {
    for (const x of [-21, -8, 8, 21]) {
      shape3D("drum", x, 0.5, -4, 0.12, 4.4, 0.12, "#2b2350");
      shape3D("ball", x, 5.1, -4, 0.8, 0.8, 0.8, "#ffe9a0", 1, 0.18); // a soft glow
      drawStar(x, 5.1, -4, 0.5, time * 0.5);
    }
  },
  tree(time) {
    drawPine(-9, -9, 3);
    for (let i = 0; i < 40; i++) {
      const up = i / 40;
      const around = i * 0.9;
      const out = 3.1 * (1 - up) + 0.35;
      shape3D("ball", -9 + Math.cos(around) * out, 2.3 + up * 7, -9 + Math.sin(around) * out, 0.18, 0.18, 0.18,
              bulbColors[i % 5], 0.6 + Math.sin(time * 3 + i) * 0.4);
    }
    drawStar(-9, 10.2, -9, 1, Math.sin(time) * 0.3);
  },
  fountain(time) {
    shape3D("drum", -6.3, 0.5, -5.5, 1.7, 1.7, 1.7, "#5b4a94"); // a tall step, so the train does not hide it
    save3D();
    move3D(0, 1.7, 0);
    shape3D("drum", -6.3, 0.5, -5.5, 1.5, 1.6, 1.5, "#e9dcff");
    shape3D("drum", -6.3, 2.05, -5.5, 1.35, 0.1, 1.35, "#6b3a1e");
    shape3D("drum", -6.3, 2, -5.5, 0.25, 1.8, 0.25, "#e9dcff");
    shape3D("drum", -6.3, 3.7, -5.5, 0.8, 0.25, 0.8, "#e9dcff");
    for (let i = 0; i < 36; i++) { // drops of cocoa jump up, then fall outwards
      const part = (time * 0.7 + i / 36) % 1;
      const around = i * 2.4;
      const y = 4 + part * 4.4 - part * part * 6.4;
      shape3D("ball", -6.3 + Math.cos(around) * part * 1.1, y, -5.5 + Math.sin(around) * part * 1.1, 0.13, 0.16, 0.13, i % 5 ? "#8a4b26" : "#ffffff", 0.3);
    }
    restore3D();
  },
  clock() {
    shape3D("box", 9, 4.5, -9, 2.6, 8, 2.6, "#7a5cc4");
    shape3D("box", 9, 8.5, -9, 3, 0.3, 3, gold);
    save3D();
    move3D(9, 8.6, -9);
    turnY(Math.PI / 7);
    shape3D("cone", 0, 0, 0, 1.9, 2.4, 1.9, "#3b6fd6");
    restore3D();
    save3D();
    move3D(9, 7.1, -7.7);
    save3D();
    turnX(Math.PI / 2);
    shape3D("drum", 0, 0, 0, 1.1, 0.1, 1.1, gold);
    shape3D("drum", 0, 0.05, 0, 0.95, 0.1, 0.95, "#fff6d8", 1);
    restore3D();
    // The hands show the real time on your computer!
    const now = new Date();
    const minutes = now.getMinutes();
    const hours = now.getHours() + minutes / 60;
    for (const [turn, length] of [[minutes / 60, 0.8], [hours / 12, 0.5]]) {
      save3D();
      turnZ(-turn * Math.PI * 2);
      shape3D("box", 0, length / 2, 0.2, 0.1, length, 0.05, "#2b2350");
      restore3D();
    }
    restore3D();
  },
  globe(time) {
    shape3D("drum", 6.3, 0.5, -5.5, 1.6, 1.7, 1.6, "#5b4a94"); // a tall step, so the train does not hide it
    save3D();
    move3D(0, 1.7, 0);
    shape3D("drum", 6.3, 0.5, -5.5, 1.4, 2, 1.4, "#d64a6a");
    shape3D("drum", 6.3, 2.4, -5.5, 1.5, 0.2, 1.5, gold);
    save3D();
    move3D(6.3, 2.7, -5.5);
    drawPine(0, 0, 0.75);
    restore3D();
    for (let i = 0; i < 24; i++) {
      const fall = 1 - (time * 0.2 + i / 24) % 1;
      const out = Math.sin(fall * Math.PI) * (0.4 + (i % 4) * 0.25);
      shape3D("ball", 6.3 + Math.cos(i * 2 + time * 0.5) * out, 2.7 + fall * 2.8, -5.5 + Math.sin(i * 2 + time * 0.5) * out, 0.06, 0.06, 0.06, "#ffffff", 1);
    }
    shape3D("ball", 6.3, 4.1, -5.5, 1.65, 1.65, 1.65, "#bfe6ff", 0.4, 0.35);
    restore3D();
  },
  arch(time) {
    for (let ring = 0; ring < 4; ring++) {
      for (let i = 0; i <= 64; i++) {
        const around = i / 64 * Math.PI;
        const out = 13 + ring * 0.45;
        const wave = 0.65 + Math.sin(time * 5 - i * 0.4) * 0.35; // the shine runs along the arch
        shape3D("ball", Math.cos(around) * out, 2 + Math.sin(around) * out, -22, 0.24, 0.24, 0.24, bulbColors[ring], wave);
      }
    }
  },
  aurora() {}, // this one is up in the sky, so game.js draws it even on the ride
};

// Ribbons of light in a big circle around the camera, so you see them everywhere.
function drawAurora(time) {
  const ribbonColors = ["#5dffb0", "#6bd5ff", "#c58bff"];
  for (let ribbon = 0; ribbon < 3; ribbon++) {
    for (let i = 0; i < 72; i++) {
      const turn = i / 72 * Math.PI * 2;
      const x = camera.eye[0] + Math.sin(turn) * 400, z = camera.eye[2] + Math.cos(turn) * 400;
      if (!canSee(x, z, 20, 700)) continue;
      const wave = Math.sin(turn * 9 + time * 0.6 + ribbon * 2);
      save3D();
      move3D(x, 78 + ribbon * 18 + wave * 9, z);
      turnY(turn);
      shape3D("box", 0, 0, 0, 35, 32 + wave * 8, 1, ribbonColors[ribbon], 1, 0.28);
      restore3D();
    }
  }
}

// popping goes from 0 to 1 while a brand new thing grows out of the ground.
// The first numbers in stationSpots move a thing sideways and back, to its place on the big platform.
const stationSpots = { tree: [-10, -4], clock: [10, -4], fountain: [-6.7, -0.5], globe: [6.7, -0.5] };

function drawStation(built, newest, popping, time) {
  shape3D("box", 0, 0.25, -14.25, 48, 0.5, 23.5, "#8b7bb0");  // the platform
  shape3D("box", 0, 0.52, -2.7, 48, 0.08, 0.4, gold);         // stay behind the gold line!
  drawHall();
  for (const thing of thingsToBuild) {
    if (!built.includes(thing.id)) continue;
    const [side, back] = stationSpots[thing.id] || [0, 0];
    save3D();
    move3D(side, 0, back);
    if (thing.id === newest) stretch3D(1, Math.max(0.02, popping), 1);
    stationDrawings[thing.id](time);
    restore3D();
  }
}
