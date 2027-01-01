// ===== 3D SCENERY =====
// game.js makes a list of scenery things, each with a name like "🌳" or "windmill".
// drawThing3D builds each one out of shapes. drawLiveScenery3D draws the things
// that move around on their own: ghosts, fireflies, butterflies, birds, a boat...

function drawThing3D(thing, now) {
  const x = to3D(thing.x), z = to3D(thing.y);
  const big = thing.size / 42; // so a bigger emoji makes a bigger 3D thing
  const sway = Math.sin(now * 1.2 + x * 0.7) * 0.09 * animationPower; // trees sway in the wind
  switch (thing.emoji) {
    case "🌳":
      shape3D("disc", x + 0.3, 0.06, z + 0.3, 0.9, 1, 0.7, "#000000", 0, 0.18);
      shape3D("box", x, 0.5, z, 0.25, 1, 0.25, "#7a4a24");
      shape3D("ball", x + sway, 1.4, z, 0.8, 0.75, 0.8, "#2e9e3e");
      shape3D("ball", x + 0.3 + sway, 1.75, z + 0.2, 0.45, 0.45, 0.45, "#3cb44b");
      shape3D("ball", x - 0.35 + sway, 1.6, z + 0.1, 0.4, 0.4, 0.4, "#279134");
      if (fixedRandom(x) < 0.4) { // some trees have red apples
        shape3D("ball", x + 0.5, 1.3, z + 0.5, 0.1, 0.1, 0.1, "#e8352f");
        shape3D("ball", x - 0.3, 1.1, z + 0.6, 0.1, 0.1, 0.1, "#e8352f");
      }
      break;
    case "🌲": {
      const dark = insideOval(forest, thing.x, thing.y, 0);
      shape3D("disc", x + 0.25, 0.06, z + 0.25, 0.75, 1, 0.6, "#000000", 0, 0.18);
      shape3D("box", x, 0.3, z, 0.22, 0.6, 0.22, "#6b3e1e");
      shape3D("cone", x, 0.5, z, 0.8, 1.2, 0.8, dark ? "#173f20" : "#1f6f35");
      shape3D("cone", x + sway, 1.1, z, 0.62, 1.1, 0.62, dark ? "#1a4d26" : "#227a3a");
      shape3D("cone", x + sway * 1.5, 1.7, z, 0.42, 0.9, 0.42, dark ? "#1f5c2d" : "#2b8f45");
      break;
    }
    case "🍄":
      shape3D("box", x, 0.3, z, 0.2, 0.6, 0.2, "#f5ecd7");
      shape3D("ball", x, 0.65, z, 0.45, 0.28, 0.45, "#e8352f");
      shape3D("ball", x + 0.2, 0.85, z + 0.15, 0.08, 0.08, 0.08, "#ffffff");
      shape3D("ball", x - 0.15, 0.88, z - 0.1, 0.07, 0.07, 0.07, "#ffffff");
      shape3D("ball", x - 0.05, 0.9, z + 0.25, 0.06, 0.06, 0.06, "#ffffff");
      break;
    case "🪨":
      shape3D("ball", x, 0.2, z, 0.55 * big, 0.38 * big, 0.45 * big, "#8a8f96");
      shape3D("ball", x + 0.35 * big, 0.12, z + 0.2, 0.25 * big, 0.2 * big, 0.22 * big, "#9ca1a8");
      shape3D("ball", x - 0.1, 0.38 * big, z + 0.1, 0.2 * big, 0.06, 0.15 * big, "#5f9e4a"); // moss on top
      break;
    case "🌼": case "🌷": case "🌸": case "🌻": {
      const petal = { "🌼": "#ffe14d", "🌷": "#ff4d6d", "🌸": "#ffb3d1", "🌻": "#ffa31a" }[thing.emoji];
      for (let k = 0; k < 3; k++) { // a little bunch of three
        const fx = x + (k - 1) * 0.18, fz = z + (k % 2) * 0.15, tall = 0.3 + k * 0.06;
        shape3D("box", fx, tall / 2, fz, 0.035, tall, 0.035, "#2e8b3a");
        shape3D("ball", fx + sway, tall + 0.02, fz, 0.13, 0.07, 0.13, petal);
        shape3D("ball", fx + sway, tall + 0.06, fz, 0.05, 0.04, 0.05, "#ffcf33");
      }
      break;
    }
    case "⛰️": case "🏔️":
      shape3D("cone", x, 0, z, 3.2, 3.6, 3.2, "#7d6b5d");
      shape3D("cone", x + 0.6, 0, z + 0.5, 2.2, 2.4, 2.2, "#8f7c6b");
      shape3D("cone", x - 1.4, 0, z + 0.9, 1.4, 1.5, 1.4, "#6e5e52");
      shape3D("cone", x, 2.4, z, 1.07, 1.2, 1.07, "#ffffff"); // snow on top
      if (thing.emoji === "🏔️") shape3D("cone", x + 0.6, 1.6, z + 0.5, 0.75, 0.8, 0.75, "#ffffff");
      for (let k = 0; k < 3; k++) { // little pine trees at the bottom
        const tx = x - 2 + k * 2, tz = z + 2.6 + (k % 2) * 0.4;
        shape3D("cone", tx, 0, tz, 0.4, 1, 0.4, "#1f6f35");
      }
      break;
    case "🏠": case "🏡": case "🏘️": {
      const roof = { "🏠": "#c0392b", "🏡": "#2e86de", "🏘️": "#8e44ad" }[thing.emoji];
      shape3D("disc", x + 0.3, 0.06, z + 0.4, 1.2, 1, 1.0, "#000000", 0, 0.2);
      shape3D("box", x, 0.6, z, 1.4, 1.2, 1.2, "#f6e7c8");
      shape3D("cone", x, 1.2, z, 1.15, 0.9, 1.0, roof);
      shape3D("box", x + 0.4, 1.7, z - 0.2, 0.22, 0.6, 0.22, "#8b5a2b"); // chimney
      shape3D("box", x, 0.4, z + 0.61, 0.35, 0.8, 0.02, "#7a4a24"); // door
      shape3D("ball", x + 0.1, 0.4, z + 0.63, 0.03, 0.03, 0.02, "#ffd700"); // doorknob
      shape3D("box", x + 0.45, 0.75, z + 0.61, 0.3, 0.3, 0.02, "#ffe9a3", 0.6); // glowing windows
      shape3D("box", x - 0.45, 0.75, z + 0.61, 0.3, 0.3, 0.02, "#ffe9a3", 0.6);
      shape3D("box", x, 0.03, z + 0.9, 0.4, 0.03, 0.5, "#c9b27c"); // little path to the door
      // Chimney smoke.
      for (let k = 0; k < 3; k++) {
        const rise = (now * 0.3 + k / 3 + x) % 1, r = 0.15 + rise * 0.3;
        shape3D("ball", x + 0.4 + rise * 0.4, 2.1 + rise * 2, z - 0.2, r, r, r, "#e0e0e0", 0, 0.6 * (1 - rise));
      }
      break;
    }
    case "⛪":
      shape3D("box", x, 0.9, z, 1.3, 1.8, 1.3, "#ffffff");
      shape3D("cone", x, 1.8, z, 1.0, 1.8, 1.0, "#5d6d7e");
      shape3D("box", x, 4.0, z, 0.08, 0.6, 0.08, "#f1c40f");
      shape3D("box", x, 4.1, z, 0.35, 0.08, 0.08, "#f1c40f");
      shape3D("box", x, 0.5, z + 0.66, 0.45, 1.0, 0.02, "#7a4a24");
      shape3D("box", x, 1.4, z + 0.66, 0.3, 0.3, 0.02, "#7fd1ff", 0.6);
      break;
    case "🌴":
      shape3D("disc", x + 0.3, 0.06, z + 0.3, 0.9, 1, 0.6, "#000000", 0, 0.15);
      for (let i = 0; i < 5; i++) shape3D("box", x + i * 0.06, 0.25 + i * 0.5, z, 0.22, 0.5, 0.22, i % 2 ? "#a47148" : "#8b5a2b");
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + sway;
        shape3D("ball", x + 0.3 + Math.cos(a) * 0.65, 2.5, z + Math.sin(a) * 0.65, 0.65, 0.1, 0.35, i % 2 ? "#2ecc71" : "#27ae60");
      }
      shape3D("ball", x + 0.2, 2.4, z + 0.15, 0.12, 0.12, 0.12, "#7a4a24"); // coconuts
      shape3D("ball", x + 0.4, 2.38, z + 0.1, 0.12, 0.12, 0.12, "#7a4a24");
      break;
    case "🦀": {
      const walk = Math.sin(now * 2 + x) * 0.3; // crabs walk sideways!
      shape3D("ball", x + walk, 0.18, z, 0.35, 0.18, 0.25, "#e74c3c");
      for (const side of [-1, 1]) {
        shape3D("ball", x + walk + side * 0.38, 0.25, z + 0.15, 0.12, 0.12, 0.12, "#c0392b");
        shape3D("box", x + walk + side * 0.1, 0.38, z + 0.15, 0.03, 0.15, 0.03, "#c0392b");
        shape3D("ball", x + walk + side * 0.1, 0.47, z + 0.15, 0.05, 0.05, 0.05, "#111111");
      }
      break;
    }
    case "🐚":
      shape3D("cone", x, 0, z, 0.22, 0.4, 0.22, "#ffc0cb");
      shape3D("cone", x, 0.25, z, 0.12, 0.2, 0.12, "#ffd7e0");
      break;
    case "⛱️":
      shape3D("box", x, 0.8, z, 0.06, 1.6, 0.06, "#ffffff");
      shape3D("cone", x, 1.4, z, 1.0, 0.45, 1.0, "#ff6b6b");
      shape3D("cone", x, 1.42, z, 0.55, 0.42, 0.55, "#ffffff");
      shape3D("box", x + 0.9, 0.08, z + 0.3, 1.0, 0.04, 0.5, "#4fc3f7"); // a beach towel
      break;
    case "🌋": {
      shape3D("cone", x, 0, z, 3.4, 4.2, 3.4, "#5a3b2e");
      shape3D("cone", x + 1, 0, z + 1, 2, 2.2, 2, "#4a2f25");
      shape3D("disc", x, 3.4, z, 0.7, 1, 0.7, "#ff6a00", 1); // the glowing top
      for (let k = 0; k < 3; k++) { // lava dripping down the side
        shape3D("box", x - 0.3 + k * 0.3, 2.6, z + 0.9 + k * 0.1, 0.15, 1.6, 0.05, "#ff5a00", 1);
      }
      for (let i = 0; i < 4; i++) { // smoke puffs rising
        const rise = (now * 0.4 + i / 4) % 1;
        const r = 0.5 + rise * 1.2;
        shape3D("ball", x + rise, 3.6 + rise * 4, z, r, r, r, "#777777", 0, 0.7 * (1 - rise));
      }
      break;
    }
    case "🔥": {
      const flicker = 1 + Math.sin(now * 9 + x * 3) * 0.15;
      shape3D("cone", x, 0, z, 0.35, 0.8 * flicker, 0.35, "#ff5a00", 1);
      shape3D("cone", x, 0, z, 0.2, 0.55 * flicker, 0.2, "#ffd000", 1);
      shape3D("ball", x, 0.05, z, 0.4, 0.06, 0.4, "#5a3b2e"); // the burnt ground under it
      break;
    }
    case "💎":
      shape3D("cone", x, 0.35, z, 0.3, 0.4, 0.3, "#5ee7ff", 0.4);
      shape3D("cone", x, 0.35, z, 0.3, -0.35, 0.3, "#3cc9e6", 0.4);
      shape3D("cone", x + 0.35, 0.2, z + 0.1, 0.15, 0.25, 0.15, "#c58cff", 0.4);
      break;
    case "spike": // pointy dark rocks in the lava cave
      shape3D("cone", x, 0, z, 0.35, 1.3, 0.35, "#2b2222");
      shape3D("cone", x + 0.3, 0, z + 0.2, 0.25, 0.8, 0.25, "#3a2d2d");
      break;
    case "bush":
      shape3D("ball", x, 0.3, z, 0.5, 0.38, 0.45, "#2f8f3a");
      shape3D("ball", x + 0.35, 0.25, z + 0.1, 0.35, 0.3, 0.35, "#38a345");
      if (fixedRandom(x + 1) < 0.5) shape3D("ball", x + 0.1, 0.6, z + 0.35, 0.07, 0.07, 0.07, "#ff4d8d"); // berries
      break;
    case "tuft": // a little clump of grass
      for (let k = -1; k <= 1; k++) {
        save3D(); move3D(x + k * 0.08, 0.15, z); turnZ(k * 0.4 + sway * 3);
        shape3D("box", 0, 0, 0, 0.04, 0.3, 0.04, "#3d9e3a");
        restore3D();
      }
      break;
    case "fence":
      shape3D("box", x, 0.35, z, 0.1, 0.7, 0.1, "#8b5a2b");
      shape3D("box", x + 0.75, 0.5, z, 1.5, 0.08, 0.05, "#a0703f");
      shape3D("box", x + 0.75, 0.25, z, 1.5, 0.08, 0.05, "#a0703f");
      break;
    case "windmill": {
      shape3D("cone", x, 0, z, 0.9, 3.4, 0.9, "#e8dcc0");
      shape3D("box", x, 0.4, z + 0.62, 0.35, 0.8, 0.05, "#7a4a24");
      shape3D("cone", x, 2.7, z, 0.55, 0.9, 0.55, "#c0392b");
      save3D();
      move3D(x, 2.6, z + 0.6);
      turnZ(now * 1.2); // the blades turn in the wind
      for (let k = 0; k < 4; k++) {
        turnZ(Math.PI / 2);
        shape3D("box", 0, 0.9, 0, 0.35, 1.8, 0.04, "#f6e7c8");
      }
      restore3D();
      shape3D("ball", x, 2.6, z + 0.65, 0.12, 0.12, 0.12, "#5a3b2e");
      break;
    }
    case "well":
      shape3D("ball", x, 0.3, z, 0.55, 0.3, 0.55, "#9ca1a8");
      shape3D("disc", x, 0.45, z, 0.4, 1, 0.4, "#1d3557");
      shape3D("box", x - 0.5, 0.9, z, 0.08, 1.1, 0.08, "#6b4423");
      shape3D("box", x + 0.5, 0.9, z, 0.08, 1.1, 0.08, "#6b4423");
      shape3D("cone", x, 1.4, z, 0.8, 0.5, 0.6, "#c0392b");
      shape3D("box", x, 0.9, z, 0.18, 0.2, 0.18, "#8b5a2b"); // the bucket
      break;
    case "lamp": {
      shape3D("box", x, 0.9, z, 0.08, 1.8, 0.08, "#333333");
      shape3D("box", x, 1.85, z, 0.25, 0.3, 0.25, "#222222");
      shape3D("ball", x, 1.85, z, 0.13, 0.13, 0.13, "#fff2a8", 1);
      shape3D("disc", x, 0.06, z, 0.8, 1, 0.8, "#fff2a8", 1, 0.12); // a pool of light
      break;
    }
    case "grave": // a cartoon tombstone in the spooky forest
      shape3D("box", x, 0.35, z, 0.5, 0.7, 0.15, "#8a8f96");
      shape3D("ball", x, 0.7, z, 0.25, 0.2, 0.075, "#8a8f96");
      shape3D("box", x, 0.45, z + 0.08, 0.25, 0.04, 0.01, "#5f646b");
      shape3D("box", x, 0.03, z + 0.35, 0.45, 0.04, 0.45, "#3b2a1a");
      break;
    case "pumpkin": { // a friendly jack-o-lantern with a glowing face
      shape3D("ball", x, 0.28, z, 0.38, 0.3, 0.35, "#ff8c1a");
      shape3D("ball", x - 0.18, 0.28, z, 0.2, 0.28, 0.3, "#f57c00");
      shape3D("ball", x + 0.18, 0.28, z, 0.2, 0.28, 0.3, "#f57c00");
      shape3D("box", x, 0.62, z, 0.06, 0.14, 0.06, "#4a7a2b");
      const glow = 0.7 + Math.sin(now * 6 + x) * 0.3;
      shape3D("cone", x - 0.12, 0.33, z + 0.34, 0.05, 0.08, 0.02, "#ffe14d", glow);
      shape3D("cone", x + 0.12, 0.33, z + 0.34, 0.05, 0.08, 0.02, "#ffe14d", glow);
      shape3D("box", x, 0.18, z + 0.34, 0.22, 0.04, 0.02, "#ffe14d", glow);
      break;
    }
    case "castle": // a sandcastle with a little flag
      shape3D("box", x, 0.25, z, 1.2, 0.5, 0.9, "#e8cf8a");
      for (const [dx, dz] of [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.4], [0.55, 0.4]]) {
        shape3D("box", x + dx, 0.45, z + dz, 0.3, 0.9, 0.3, "#e0c47a");
        shape3D("cone", x + dx, 0.9, z + dz, 0.2, 0.3, 0.2, "#d9ba6c");
      }
      shape3D("box", x, 0.65, z, 0.5, 0.8, 0.5, "#e0c47a");
      shape3D("box", x, 1.3, z, 0.03, 0.5, 0.03, "#ffffff");
      shape3D("box", x + 0.12, 1.45, z, 0.22, 0.14, 0.02, "#ff3b3b");
      break;
    case "starfish":
      for (let k = 0; k < 5; k++) {
        save3D(); move3D(x, 0.06, z); turnY((k / 5) * Math.PI * 2);
        shape3D("ball", 0.15, 0, 0, 0.18, 0.04, 0.06, "#ff7b54");
        restore3D();
      }
      break;
    case "lighthouse": {
      for (let k = 0; k < 6; k++) shape3D("box", x, 0.35 + k * 0.6, z, 0.8 - k * 0.05, 0.6, 0.8 - k * 0.05, k % 2 ? "#ffffff" : "#e74c3c");
      shape3D("box", x, 3.9, z, 0.7, 0.5, 0.7, "#fff7c2", 1);
      shape3D("cone", x, 4.15, z, 0.55, 0.6, 0.55, "#333333");
      // A light beam sweeping around.
      save3D(); move3D(x, 3.9, z); turnY(now * 1.5);
      shape3D("box", 2.5, 0, 0, 5, 0.3, 0.6, "#fff7c2", 1, 0.25);
      restore3D();
      break;
    }
    case "stump":
      shape3D("box", x, 0.2, z, 0.5, 0.4, 0.5, "#7a4a24");
      shape3D("disc", x, 0.41, z, 0.24, 1, 0.24, "#d9b382");
      break;
  }
}

// Things that move around by themselves.
function drawLiveScenery3D(now) {
  drawSpooky3D(now);
  drawButterflies3D(now);
  drawBirds3D(now);
  drawSea3D(now);
}

// Cartoon ghosts, a bat, glowing eyes, fireflies and fog in the spooky forest.
function drawSpooky3D(now) {
  if (!onCamera(forest.x, forest.y, 700)) return;
  [[1340, 700], [1740, 960], [1350, 1290], [1720, 1400]].forEach(([px, py], i) => {
    const x = to3D(px) + Math.sin(now * 0.5 + i) * 0.8, z = to3D(py), y = 1.8 + Math.sin(now * 1.5 + i) * 0.4;
    if (i === 1) {
      const flap = Math.sin(now * 12) * 0.5;
      shape3D("ball", x, y, z, 0.25, 0.22, 0.2, "#2b2b2b");
      shape3D("cone", x - 0.12, y + 0.18, z, 0.06, 0.15, 0.05, "#2b2b2b");
      shape3D("cone", x + 0.12, y + 0.18, z, 0.06, 0.15, 0.05, "#2b2b2b");
      shape3D("ball", x - 0.08, y + 0.05, z + 0.18, 0.04, 0.04, 0.02, "#ff3b3b", 1);
      shape3D("ball", x + 0.08, y + 0.05, z + 0.18, 0.04, 0.04, 0.02, "#ff3b3b", 1);
      save3D(); move3D(x - 0.2, y, z); turnZ(flap); shape3D("box", -0.35, 0, 0, 0.7, 0.05, 0.35, "#3a3a3a"); restore3D();
      save3D(); move3D(x + 0.2, y, z); turnZ(-flap); shape3D("box", 0.35, 0, 0, 0.7, 0.05, 0.35, "#3a3a3a"); restore3D();
    } else {
      // A ghost with a wavy bottom and little arms.
      shape3D("ball", x, y, z, 0.5, 0.65, 0.5, "#ffffff", 0.35, 0.8);
      shape3D("ball", x, y - 0.35, z, 0.48, 0.4, 0.48, "#ffffff", 0.35, 0.8);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + now * 2;
        shape3D("cone", x + Math.cos(a) * 0.3, y - 0.45, z + Math.sin(a) * 0.3, 0.2, -0.4, 0.2, "#ffffff", 0.35, 0.8);
      }
      shape3D("ball", x - 0.55, y, z, 0.12, 0.2, 0.12, "#ffffff", 0.35, 0.8);
      shape3D("ball", x + 0.55, y + Math.sin(now * 4) * 0.1, z, 0.12, 0.2, 0.12, "#ffffff", 0.35, 0.8);
      shape3D("ball", x - 0.17, y + 0.15, z + 0.45, 0.08, 0.12, 0.05, "#222222");
      shape3D("ball", x + 0.17, y + 0.15, z + 0.45, 0.08, 0.12, 0.05, "#222222");
      shape3D("ball", x, y - 0.1, z + 0.47, 0.08, 0.1, 0.04, "#222222"); // "boo!" mouth
    }
  });
  // Glowing eyes peeking out from the dark. They blink.
  [[1330, 520], [1770, 760], [1290, 1080], [1800, 1180], [1450, 1500]].forEach(([px, py], i) => {
    if ((now + i * 0.7) % 4 < 0.2) return;
    const x = to3D(px), z = to3D(py);
    shape3D("ball", x - 0.12, 0.9, z, 0.07, 0.05, 0.03, "#ffe14d", 1);
    shape3D("ball", x + 0.12, 0.9, z, 0.07, 0.05, 0.03, "#ffe14d", 1);
  });
  // Fireflies.
  for (let i = 0; i < 14; i++) {
    const px = forest.x + (fixedRandom(i + 70) - 0.5) * 500, py = forest.y + (fixedRandom(i + 71) - 0.5) * 1100;
    const r = 0.05 + Math.max(0, Math.sin(now * 3 + i)) * 0.04;
    shape3D("ball", to3D(px) + Math.sin(now * 0.7 + i) * 0.8, 0.8 + Math.sin(now + i * 2) * 0.5, to3D(py) + Math.cos(now * 0.6 + i) * 0.8, r, r, r, "#d4ff5e", 1);
  }
  // Low fog drifting over the forest floor.
  for (let i = 0; i < 6; i++) {
    const px = forest.x + Math.sin(now * 0.1 + i * 2) * 200, py = forest.y - 500 + i * 200;
    shape3D("disc", to3D(px), 0.4 + i * 0.05, to3D(py), 2.5, 1, 1.4, "#c8d8c8", 0, 0.12);
  }
}

// Butterflies flutter around the flowers.
function drawButterflies3D(now) {
  for (let i = 0; i < 12; i++) {
    const baseX = -200 + fixedRandom(i + 300) * 3000, baseY = 200 + fixedRandom(i + 301) * 1800;
    if (insideOval(forest, baseX, baseY, 0) || insideOval(lavaCave, baseX, baseY, 0) || !onCamera(baseX, baseY, 100)) continue;
    const x = to3D(baseX) + Math.sin(now * 0.6 + i) * 1.5, z = to3D(baseY) + Math.cos(now * 0.4 + i * 2) * 1.5;
    const y = 0.9 + Math.sin(now * 2 + i) * 0.3;
    const flap = Math.sin(now * 18 + i) * 0.9;
    const color = ["#ff9ff3", "#feca57", "#48dbfb", "#ff6b6b"][i % 4];
    save3D(); move3D(x, y, z); turnY(now * 0.5 + i);
    shape3D("box", 0, 0, 0, 0.03, 0.03, 0.18, "#333333");
    save3D(); turnZ(flap); shape3D("box", -0.13, 0, 0, 0.26, 0.01, 0.2, color); restore3D();
    save3D(); turnZ(-flap); shape3D("box", 0.13, 0, 0, 0.26, 0.01, 0.2, color); restore3D();
    restore3D();
  }
}

// Birds flying in big circles over the land.
function drawBirds3D(now) {
  for (let i = 0; i < 5; i++) {
    const a = now * 0.15 + i * 1.3;
    const px = camera.x + Math.cos(a) * (500 + i * 80), py = camera.y - 300 + Math.sin(a) * 300;
    const x = to3D(px), z = to3D(py), y = 6 + i * 0.4;
    const flap = Math.sin(now * 8 + i) * 0.5;
    save3D(); move3D(x, y, z); turnY(-a);
    shape3D("ball", 0, 0, 0, 0.12, 0.1, 0.2, "#ffffff");
    save3D(); turnZ(0.3 + flap); shape3D("box", -0.3, 0, 0, 0.6, 0.02, 0.15, "#f0f0f0"); restore3D();
    save3D(); turnZ(-0.3 - flap); shape3D("box", 0.3, 0, 0, 0.6, 0.02, 0.15, "#f0f0f0"); restore3D();
    restore3D();
  }
}

// A sailboat bobbing on the ocean and a dolphin that jumps.
function drawSea3D(now) {
  if (!onCamera(oceanEdge, camera.y, 600)) return;
  const bx = to3D(oceanEdge) - 7 + Math.sin(now * 0.2) * 2, bz = to3D(900) + Math.cos(now * 0.15) * 3;
  const bob = Math.sin(now * 2) * 0.1, tip = Math.sin(now * 1.6) * 0.06;
  save3D(); move3D(bx, 0.15 + bob, bz); turnZ(tip);
  shape3D("ball", 0, 0, 0, 1.4, 0.35, 0.55, "#8b5a2b");
  shape3D("box", 0, 0.25, 0, 2.2, 0.1, 0.8, "#c49a6c");
  shape3D("box", 0, 1.5, 0, 0.08, 2.5, 0.08, "#ffffff");
  shape3D("cone", 0.05, 0.5, 0, 0.02, 2.3, 1.0, "#ffffff"); // sail
  shape3D("box", 0.2, 2.8, 0, 0.35, 0.2, 0.02, "#ff3b3b"); // flag
  restore3D();
  // The dolphin jumps every few seconds.
  const t = (now % 5) / 1.4;
  if (t < 1) {
    const dx = to3D(oceanEdge) - 4 - t * 3, dz = to3D(600), dy = Math.sin(t * Math.PI) * 1.8 - 0.2;
    save3D(); move3D(dx, dy, dz); turnZ(Math.cos(t * Math.PI) * 0.9 + Math.PI);
    shape3D("ball", 0, 0, 0, 0.6, 0.22, 0.22, "#6c8ea6");
    shape3D("cone", 0, 0.15, 0, 0.12, 0.3, 0.05, "#5a7a92");
    shape3D("ball", 0.55, 0, 0, 0.2, 0.1, 0.1, "#6c8ea6");
    restore3D();
    if (t > 0.85) shape3D("disc", dx, 0.04, dz, 0.8, 1, 0.5, "#ffffff", 0, 0.6); // splash
  }
}
