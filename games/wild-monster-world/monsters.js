// ============================================================
//  MONSTERS: 3D models built from simple shapes.
//  shape3D(shape, x, y, z, width, height, length, color)
//  x is sideways, y is up, z is toward the monster's front.
//  A glow of 1 at the end makes a shape shine.
// ============================================================

// The wild ones you can find and catch.
const wildMonsters = {
  puffdandy: { name: "Puffdandy", hp: 100, moves: ["Fluff Puff", "Seed Storm"], model: modelPuffdandy },
  hopstump: { name: "Hopstump", hp: 100, moves: ["Root Kick", "Log Slam"], model: modelHopstump },
  clamuncher: { name: "Clamuncher", hp: 100, moves: ["Snap Snap", "Pearl Blast"], model: modelClamuncher },
  sandwitch: { name: "Sandwitch", hp: 100, moves: ["Sand Toss", "Dune Spell"], model: modelSandwitch },
  toastoad: { name: "Toastoad", hp: 100, moves: ["Crumb Spit", "Burnt Belly Flop"], model: modelToastoad },
  embermoth: { name: "Embermoth", hp: 100, moves: ["Spark Flap", "Fire Dust"], model: modelEmbermoth },
  frostbun: { name: "Frostbun", hp: 100, moves: ["Ear Flick", "Snowball Storm"], model: modelFrostbun },
  sundaemon: { name: "Sundaemon", hp: 100, moves: ["Sprinkle Shot", "Brain Freeze"], model: modelSundaemon },
  puffwhale: { name: "Puffwhale", hp: 100, moves: ["Cloud Puff", "Rain Splash"], model: modelPuffwhale },
  kitewing: { name: "Kitewing", hp: 100, moves: ["String Whip", "Wind Dive"], model: modelKitewing },
};

function eyes3D(y, z, gap, size = 0.17) {
  for (const side of [-1, 1]) {
    shape3D("ball", side * gap, y, z, size, size * 1.15, size, "#ffffff", 0.8);
    shape3D("ball", side * gap, y, z + size * 0.75, size * 0.5, size * 0.6, size * 0.45, "#111111");
    shape3D("ball", side * gap + size * 0.15, y + size * 0.25, z + size * 1.05, size * 0.16, size * 0.16, size * 0.1, "#ffffff", 1); // shine
  }
}

// ----- Starters -----
function modelVoltuft(time) { // a sheep made of storm cloud
  for (const x of [-0.45, 0.45]) {
    for (const z of [-0.5, 0.5]) shape3D("box", x, 0.3, z, 0.22, 0.7, 0.22, "#37305c");
  }
  const puffs = [[0, 1.1, 0], [-0.6, 1.1, 0.4], [0.6, 1.1, 0.4], [-0.6, 1.1, -0.5], [0.6, 1.1, -0.5], [0, 1.55, 0.3], [0, 1.5, -0.4], [0, 1.1, -0.9]];
  for (const [x, y, z] of puffs) shape3D("ball", x, y, z, 0.62, 0.56, 0.62, "#8e7cff");
  shape3D("ball", 0, 1.2, 0.95, 0.45, 0.45, 0.4, "#37305c");
  eyes3D(1.3, 1.28, 0.2, 0.15);
  save3D(); // the lightning bolt bobs up and down
  move3D(0, 2.35 + Math.sin(time * 5) * 0.08, 0.2);
  // Three slanted pieces make a zigzag: x, y, how much it leans, and how long.
  for (const [x, y, lean, long] of [[0.1, 0.75, -0.5, 0.6], [0.02, 0.45, 1.25, 0.6], [-0.06, 0.12, -0.5, 0.7]]) {
    save3D();
    move3D(x, y, 0);
    turnZ(lean);
    shape3D("box", 0, 0, 0, 0.2, long, 0.18, "#eaff5c", 1);
    restore3D();
  }
  restore3D();
}

function modelCindersnail() { // a snail with a lava shell
  shape3D("ball", 0, 0.28, 0.15, 0.55, 0.3, 1.45, "#f2b98a");
  shape3D("ball", 0, 0.85, 1.15, 0.34, 0.75, 0.34, "#f2b98a");
  shape3D("ball", 0, 1.25, -0.2, 0.6, 1.05, 1.05, "#4b2c33");
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.3, 1.25, -0.2, 0.4, 0.78, 0.78, "#ff6b3d", 0.4);
    shape3D("ball", side * 0.48, 1.25, -0.2, 0.3, 0.48, 0.48, "#4b2c33");
    shape3D("ball", side * 0.62, 1.25, -0.2, 0.22, 0.22, 0.22, "#ffc93d", 1);
    shape3D("box", side * 0.2, 1.6, 1.15, 0.08, 0.5, 0.08, "#f2b98a");
  }
  eyes3D(1.9, 1.18, 0.22);
}

function modelBloopaxo(time) { // an axolotl with feathery gills
  shape3D("ball", 0, 0.6, -0.3, 0.6, 0.5, 1, "#2fb5c9");
  save3D(); // the tail swishes
  move3D(0, 0.6, -1);
  turnY(Math.sin(time * 5) * 0.4);
  shape3D("ball", 0, 0.1, -0.6, 0.12, 0.45, 0.9, "#1f8798");
  restore3D();
  shape3D("ball", 0, 1.1, 0.6, 0.95, 0.68, 0.7, "#2fb5c9");
  for (const side of [-1, 1]) {
    for (const i of [-1, 0, 1]) {
      save3D();
      move3D(side * 0.85, 1.15 + i * 0.25, 0.45);
      turnZ(side * (i * 0.5 + Math.sin(time * 4) * 0.12));
      shape3D("ball", side * 0.35, 0, 0, 0.45, 0.1, 0.12, "#ff9ecb", 0.3);
      restore3D();
    }
    for (const z of [-0.7, 0.3]) shape3D("ball", side * 0.5, 0.18, z, 0.2, 0.18, 0.3, "#1f8798");
  }
  eyes3D(1.3, 1.1, 0.48);
  shape3D("box", 0, 0.92, 1.27, 0.45, 0.07, 0.08, "#155e6b");
}

function modelMossquatch(time) { // a tiny shaggy bigfoot made of moss
  shape3D("ball", 0, 1.25, 0, 0.85, 1.1, 0.7, "#5a9e4b");
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.42, 0.15, 0.25, 0.35, 0.2, 0.55, "#76533a");
    save3D(); // swinging arms
    move3D(side * 0.8, 1.6, 0);
    turnX(Math.sin(time * 4) * 0.35 * side);
    shape3D("ball", 0, -0.45, 0, 0.23, 0.7, 0.25, "#477f3a");
    restore3D();
  }
  shape3D("ball", 0, 1.6, 0.45, 0.52, 0.38, 0.32, "#d9b98c");
  eyes3D(1.65, 0.72, 0.2, 0.14);
  shape3D("ball", -0.28, 2.3, 0.1, 0.18, 0.18, 0.18, "#ff7aa8");
  shape3D("ball", 0.15, 2.4, 0, 0.18, 0.18, 0.18, "#ffd166");
}

// ----- Wild monsters -----
function modelPuffdandy(time) { // a fluffy dandelion
  shape3D("tube", 0, 0, 0, 0.12, 1, 0.12, "#4b9650");
  for (const side of [-1, 1]) shape3D("ball", side * 0.35, 0.15, 0, 0.4, 0.08, 0.2, "#4b9650");
  save3D();
  move3D(0, 1.6, 0);
  turnZ(Math.sin(time * 2) * 0.12);
  shape3D("ball", 0, 0, 0, 0.68, 0.68, 0.68, "#fff3c4");
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    shape3D("ball", Math.cos(turn) * 0.78, Math.sin(turn) * 0.78, -0.1, 0.24, 0.24, 0.3, "#ffffff");
  }
  eyes3D(0.05, 0.6, 0.24);
  restore3D();
}

function modelHopstump() { // a tree stump on frog feet
  for (const side of [-1, 1]) shape3D("ball", side * 0.55, 0.15, 0.3, 0.42, 0.18, 0.6, "#6fae3d");
  shape3D("tube", 0, 0.2, 0, 0.75, 1.4, 0.75, "#8a5a3b");
  shape3D("tube", 0, 1.6, 0, 0.65, 0.04, 0.65, "#d9a873");
  shape3D("tube", 0, 1.64, 0, 0.35, 0.03, 0.35, "#b37f50");
  shape3D("ball", 0.75, 1.3, 0, 0.3, 0.12, 0.2, "#6fae3d");
  eyes3D(1.05, 0.72, 0.28, 0.19);
}

function modelClamuncher(time) { // a clam with big teeth
  shape3D("ball", 0, 0.45, 0, 1.1, 0.42, 0.95, "#b56fa8");
  shape3D("ball", 0, 0.65, 0, 0.95, 0.28, 0.82, "#5c2f55");
  save3D(); // the top half opens and shuts
  move3D(0, 0.75, -0.8);
  turnX(-0.3 - Math.abs(Math.sin(time * 3)) * 0.35);
  shape3D("ball", 0, 0.2, 0.8, 1.1, 0.4, 0.95, "#d88fca");
  for (const x of [-0.6, -0.2, 0.2, 0.6]) {
    save3D();
    move3D(x, 0.1, 1.55 - Math.abs(x) * 0.35);
    turnX(Math.PI); // teeth point down
    shape3D("cone", 0, 0, 0, 0.14, 0.4, 0.14, "#ffffff");
    restore3D();
  }
  eyes3D(0.65, 1, 0.35, 0.22);
  restore3D();
}

function modelSandwitch() { // a sandwich who is also a witch
  shape3D("tube", 0, 0.1, 0, 0.95, 0.3, 0.95, "#d9a860");
  shape3D("tube", 0, 0.4, 0, 1.1, 0.13, 1.1, "#7cc04f");
  shape3D("tube", 0, 0.53, 0, 0.98, 0.17, 0.98, "#e4572e");
  shape3D("ball", 0, 0.75, 0, 0.98, 0.55, 0.98, "#e8bd78");
  eyes3D(0.98, 0.82, 0.3);
  shape3D("tube", 0, 1.22, 0, 0.85, 0.08, 0.85, "#49306b");
  shape3D("cone", 0, 1.28, 0, 0.5, 1.2, 0.5, "#49306b");
  shape3D("tube", 0, 1.3, 0, 0.5, 0.14, 0.5, "#ffd166");
}

function modelToastoad() { // a toad with a toast body
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.75, 0.25, 0.1, 0.4, 0.27, 0.6, "#a3632c");
    shape3D("ball", side * 0.42, 1.6, 0.1, 0.32, 0.32, 0.32, "#a3632c");
  }
  shape3D("box", 0, 0.9, 0, 1.6, 1.4, 0.7, "#a3632c");
  shape3D("box", 0, 0.9, 0.34, 1.3, 1.1, 0.08, "#f0c27b");
  eyes3D(1.65, 0.35, 0.42, 0.19);
  shape3D("box", 0, 0.8, 0.4, 0.8, 0.09, 0.05, "#6b3d17");
}

function modelEmbermoth(time) { // a moth with glowing wings
  move3D(0, 0.5 + Math.sin(time * 4) * 0.15, 0); // it floats
  for (const side of [-1, 1]) {
    save3D();
    turnY(side * Math.sin(time * 9) * 0.45); // flap!
    shape3D("ball", side * 0.85, 1.25, -0.1, 0.75, 0.6, 0.08, "#ff8a3d", 0.6);
    shape3D("ball", side * 0.7, 0.45, -0.1, 0.5, 0.42, 0.08, "#ffc93d", 0.6);
    shape3D("ball", side * 0.9, 1.25, 0, 0.24, 0.24, 0.06, "#7a2432");
    restore3D();
    save3D();
    move3D(side * 0.12, 1.6, 0.1);
    turnZ(-side * 0.4);
    shape3D("box", 0, 0.25, 0, 0.05, 0.55, 0.05, "#552633");
    restore3D();
  }
  shape3D("ball", 0, 0.9, 0, 0.3, 0.85, 0.3, "#552633");
  eyes3D(1.4, 0.24, 0.14, 0.13);
}

function modelFrostbun(time) { // a snow bunny with icicle ears
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.4, 0.15, 0.35, 0.28, 0.16, 0.42, "#ffffff");
    save3D();
    move3D(side * 0.28, 1.9, -0.05);
    turnZ(-side * (0.2 + Math.sin(time * 3) * 0.08));
    shape3D("cone", 0, 0, 0, 0.18, 1.2, 0.12, "#a8ecff", 0.3);
    restore3D();
    shape3D("ball", side * 0.36, 1.35, 0.55, 0.13, 0.09, 0.05, "#ffb3c7");
  }
  shape3D("ball", 0, 0.75, 0, 0.75, 0.7, 0.7, "#ffffff");
  shape3D("ball", 0, 0.7, 0.45, 0.42, 0.45, 0.3, "#dff6ff");
  shape3D("ball", 0, 1.5, 0.15, 0.58, 0.52, 0.52, "#ffffff");
  eyes3D(1.6, 0.55, 0.2, 0.15);
  shape3D("ball", 0, 1.45, 0.67, 0.08, 0.06, 0.05, "#ff7aa8");
  shape3D("ball", 0, 0.75, -0.72, 0.25, 0.25, 0.25, "#dff6ff");
}

function modelSundaemon(time) { // an ice cream sundae with little horns
  save3D();
  move3D(0, 1, 0);
  turnX(Math.PI); // the cone points down
  shape3D("cone", 0, 0, 0, 0.55, 1, 0.55, "#d9a05b");
  restore3D();
  shape3D("ball", 0, 1.15, 0, 0.75, 0.45, 0.75, "#ffb3d1");
  shape3D("ball", 0, 1.55, 0, 0.6, 0.45, 0.6, "#9be8c8");
  for (let i = 0; i < 6; i++) { // sprinkles
    const turn = (i / 6) * Math.PI * 2;
    shape3D("box", Math.cos(turn) * 0.5, 1.6, Math.sin(turn) * 0.5, 0.12, 0.04, 0.04, ["#ff5e5e", "#ffd166", "#6ecdff"][i % 3], 0.5);
  }
  eyes3D(1.6, 0.48, 0.2, 0.14);
  for (const side of [-1, 1]) {
    save3D();
    move3D(side * 0.3, 1.9, 0);
    turnZ(-side * 0.35);
    shape3D("cone", 0, 0, 0, 0.1, 0.35, 0.1, "#c9304f");
    restore3D();
  }
  shape3D("ball", 0, 2.1 + Math.abs(Math.sin(time * 4)) * 0.1, 0, 0.18, 0.18, 0.18, "#e4112e"); // cherry
}

function modelPuffwhale(time) { // a whale that swims through the sky
  move3D(0, 1.1 + Math.sin(time * 2) * 0.15, 0); // it floats
  shape3D("ball", 0, 0, 0, 0.95, 0.75, 1.3, "#6c9fe0");
  shape3D("ball", 0, -0.25, 0.25, 0.72, 0.48, 1, "#dce9fb");
  save3D();
  move3D(0, 0.1, -1.1);
  turnY(Math.sin(time * 3) * 0.3);
  for (const side of [-1, 1]) shape3D("ball", side * 0.35, 0, -0.3, 0.45, 0.08, 0.25, "#4f82c6");
  restore3D();
  for (const side of [-1, 1]) shape3D("ball", side * 0.95, -0.25, 0.2, 0.4, 0.07, 0.2, "#4f82c6");
  eyes3D(0.25, 0.98, 0.42, 0.15);
  for (let i = 0; i < 4; i++) { // the spout on top
    const rise = (time * 1.5 + i / 4) % 1;
    shape3D("ball", Math.sin(i * 2) * 0.2 * rise, 0.8 + rise * 0.9, 0, 0.16, 0.16, 0.16, "#e9faff", 0.6, 1 - rise);
  }
}

function modelKitewing(time) { // a kite that came alive
  move3D(0, 1.3 + Math.sin(time * 3) * 0.2, 0); // it floats
  turnZ(Math.sin(time * 2) * 0.15);
  save3D();
  turnZ(Math.PI / 4);
  shape3D("box", 0, 0, 0, 1.2, 1.2, 0.08, "#ff9b3d");
  shape3D("box", 0.3, 0.3, 0.02, 0.6, 0.6, 0.08, "#ffd166");
  shape3D("box", -0.3, -0.3, 0.02, 0.6, 0.6, 0.08, "#c9304f");
  restore3D();
  eyes3D(0.1, 0.08, 0.22, 0.14);
  for (let i = 0; i < 5; i++) { // the tail wiggles
    const x = Math.sin(time * 5 - i) * 0.15 * i;
    shape3D("ball", x, -0.95 - i * 0.3, 0, 0.12, 0.08, 0.05, "#5e8bff");
    shape3D("ball", x, -1.08 - i * 0.3, 0, 0.03, 0.12, 0.03, "#ffffff");
  }
}
