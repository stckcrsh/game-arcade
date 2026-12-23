// ===== MAPS: the places you can fight =====
// Each map has:
//   grounds: the platforms you can stand on. A "circle" has x, z and r (how big).
//            A "box" has x, z, width and depth. Walk off them and you fall!
//   pillars: solid round poles you can't walk through (x, z, r, tall, color)
//   lava:    glowing pools that hurt you while you stand in them (x, z, r)
//   slippery: true means punches slide you much farther
//   starts:  where you and the enemy begin
//   decorate: draws the extra things that make the map special
// Copy a map and change the numbers to make your own!

const maps = [
  {
    name: "Moon Platform",
    sky: "#120a24", floor: "#3a3152", rim: "#2b2440", rock: "#1a1426",
    grounds: [{ shape: "circle", x: 0, z: 0, r: 9 }],
    pillars: [], lava: [],
    starts: [[-3, 2], [3, -2]],
    decorate: () => {
      shape3D("ball", 7, 2.5, -40, 4, 4, 4, "#f4efd2", 1); // the moon
      drawLanterns(0, 0, 10.5, 8, "#b36bff");
    },
  },
  {
    name: "Bamboo Forest",
    sky: "#0b1f17", floor: "#2f4a2a", rim: "#24381f", rock: "#162414",
    grounds: [{ shape: "circle", x: 0, z: 0, r: 15 }],
    pillars: [
      { x: -5, z: -3, r: 0.35, tall: 9, color: "#4f8a3a" }, { x: 4, z: -6, r: 0.35, tall: 9, color: "#4f8a3a" },
      { x: 6, z: 3, r: 0.35, tall: 9, color: "#4f8a3a" }, { x: -7, z: 5, r: 0.35, tall: 9, color: "#4f8a3a" },
      { x: 0, z: 8, r: 0.35, tall: 9, color: "#4f8a3a" }, { x: -1, z: -10, r: 0.35, tall: 9, color: "#4f8a3a" },
      { x: 10, z: -2, r: 0.35, tall: 9, color: "#4f8a3a" }, { x: -11, z: -4, r: 0.35, tall: 9, color: "#4f8a3a" },
    ],
    lava: [],
    starts: [[-4, 3], [4, -1]],
    decorate: () => {
      shape3D("ball", -10, 6, -50, 4, 4, 4, "#e8f5c8", 1);
      // A ring of tall bamboo around the edge.
      for (let i = 0; i < 28; i++) {
        const turn = i / 28 * Math.PI * 2;
        drawBamboo(Math.cos(turn) * 16.5, Math.sin(turn) * 16.5, 10 + (i % 3) * 2);
      }
      // Fireflies floating around.
      for (let i = 0; i < 14; i++) {
        const x = Math.sin(i * 7.3 + clock * 0.4) * 12;
        const z = Math.cos(i * 3.1 + clock * 0.3) * 12;
        shape3D("ball", x, 1.5 + Math.sin(clock * 2 + i) * 0.8, z, 0.08, 0.08, 0.08, "#fff27a", 1);
      }
    },
  },
  {
    name: "Sky Islands",
    sky: "#1a1440", floor: "#5a6a8a", rim: "#46546e", rock: "#2a3148",
    grounds: [
      { shape: "circle", x: 0, z: 0, r: 6 },
      { shape: "circle", x: -11.5, z: -1, r: 4.5 },
      { shape: "circle", x: 11.5, z: -1, r: 4.5 },
      { shape: "circle", x: 0, z: -11, r: 4 },
    ],
    pillars: [], lava: [],
    starts: [[-11, 0], [11, 0]],
    decorate: () => {
      shape3D("ball", 0, 10, -55, 6, 6, 6, "#f4efd2", 1);
      // Fluffy see-through clouds drifting below the islands.
      for (let i = 0; i < 10; i++) {
        const x = ((i * 9 + clock * 1.5) % 60) - 30;
        shape3D("ball", x, -5 - (i % 3) * 2, -20 + (i * 7) % 30, 3, 1.2, 2, "#ffffff", 0, 0.25);
      }
      // Twinkly stars.
      for (let i = 0; i < 30; i++) {
        shape3D("ball", (i * 37 % 100) - 50, 8 + (i * 13 % 20), -60, 0.15, 0.15, 0.15, "#ffffff", 0.6 + Math.sin(clock * 3 + i) * 0.4);
      }
    },
  },
  {
    name: "Lava Volcano",
    sky: "#2a0a06", floor: "#3b2a26", rim: "#2a1d1a", rock: "#1a100e",
    grounds: [{ shape: "circle", x: 0, z: 0, r: 12 }],
    pillars: [],
    lava: [{ x: -5, z: -4, r: 2.2 }, { x: 5, z: 4, r: 2 }, { x: 6, z: -6, r: 1.5 }],
    starts: [[-5, 4], [5, -3]],
    decorate: () => {
      // A sea of lava far below. Falling in is a ring out!
      shape3D("disc", 0, -9, 0, 60, 1, 60, "#ff5a00", 0.9);
      // Glowing embers floating up.
      for (let i = 0; i < 20; i++) {
        const up = (clock * 1.5 + i * 0.7) % 12;
        shape3D("ball", Math.sin(i * 5.1) * 13, up - 3, Math.cos(i * 2.7) * 13, 0.1, 0.1, 0.1, "#ffb020", 1);
      }
    },
  },
  {
    name: "Frozen Lake",
    sky: "#0d1a2e", floor: "#a8d8ff", rim: "#e6f4ff", rock: "#5b7fa6",
    grounds: [{ shape: "circle", x: 0, z: 0, r: 13 }],
    pillars: [
      { x: -6, z: -5, r: 0.7, tall: 3, color: "#cfeaff", ice: true },
      { x: 7, z: -4, r: 0.6, tall: 2.5, color: "#cfeaff", ice: true },
      { x: 2, z: 7, r: 0.7, tall: 3.5, color: "#cfeaff", ice: true },
    ],
    lava: [],
    slippery: true,
    starts: [[-4, 3], [4, -2]],
    decorate: () => {
      shape3D("ball", -8, 5, -45, 4, 4, 4, "#ffffff", 1);
      // Snow falling.
      for (let i = 0; i < 40; i++) {
        const down = 12 - ((clock * 1.2 + i * 0.37) % 14);
        shape3D("ball", (i * 41 % 30) - 15 + Math.sin(clock + i) * 0.5, down, (i * 23 % 30) - 15,
          0.07, 0.07, 0.07, "#ffffff", 1);
      }
    },
  },
  {
    name: "Shadow Temple",
    sky: "#08060f", floor: "#3a3540", rim: "#2c2832", rock: "#1c1922",
    grounds: [{ shape: "box", x: 0, z: 0, width: 22, depth: 22 }],
    pillars: [
      { x: -5, z: -5, r: 0.8, tall: 6, color: "#5a5462" }, { x: 5, z: -5, r: 0.8, tall: 6, color: "#5a5462" },
      { x: -5, z: 5, r: 0.8, tall: 6, color: "#5a5462" }, { x: 5, z: 5, r: 0.8, tall: 6, color: "#5a5462" },
    ],
    lava: [],
    starts: [[-3, 7], [3, -7]],
    decorate: () => {
      // Purple fire on top of each pillar.
      for (const pillar of currentMap().pillars) {
        const flicker = 0.35 + Math.sin(clock * 10 + pillar.x) * 0.08;
        shape3D("ball", pillar.x, pillar.tall + 0.4, pillar.z, flicker, flicker * 1.4, flicker, "#b36bff", 1);
      }
      drawLanterns(0, 0, 15.5, 12, "#7a2bff");
    },
  },
];

// Which map is picked. It's saved in this browser, so it's still picked next time.
let mapNumber = Number(localStorage.getItem("shadowFightsMap")) || 0;
if (!maps[mapNumber]) mapNumber = 0;

function currentMap() {
  return maps[mapNumber];
}

function changeMap(step) {
  mapNumber = (mapNumber + step + maps.length) % maps.length;
  localStorage.setItem("shadowFightsMap", mapNumber);
}

// ----- Questions the game asks about the map -----

// Is there ground to stand on at this spot?
function groundAt(x, z) {
  for (const ground of currentMap().grounds) {
    if (ground.shape === "circle" && Math.hypot(x - ground.x, z - ground.z) < ground.r) return true;
    if (ground.shape === "box" && Math.abs(x - ground.x) < ground.width / 2 && Math.abs(z - ground.z) < ground.depth / 2) return true;
  }
  return false;
}

// The middle of the closest platform: where to run back to when near an edge.
function nearestGroundMiddle(x, z) {
  let best = null;
  for (const ground of currentMap().grounds) {
    if (!best || Math.hypot(x - ground.x, z - ground.z) < Math.hypot(x - best.x, z - best.z)) best = ground;
  }
  return { x: best.x, z: best.z };
}

// A random spot on the ground, for the enemy to wander to.
function randomGroundSpot() {
  const grounds = currentMap().grounds;
  const ground = grounds[Math.floor(Math.random() * grounds.length)];
  if (ground.shape === "box") {
    return { x: ground.x + (Math.random() - 0.5) * ground.width * 0.7, z: ground.z + (Math.random() - 0.5) * ground.depth * 0.7, y: 0 };
  }
  const turn = Math.random() * Math.PI * 2;
  const far = Math.random() * ground.r * 0.6;
  return { x: ground.x + Math.cos(turn) * far, z: ground.z + Math.sin(turn) * far, y: 0 };
}

// Is this spot inside a pillar?
function pillarAt(x, z) {
  return currentMap().pillars.some((pillar) => Math.hypot(x - pillar.x, z - pillar.z) < pillar.r);
}

// Pillars are solid: push a ninja back out if they walk into one.
function keepOutOfPillars(fighter) {
  for (const pillar of currentMap().pillars) {
    if (fighter.y > pillar.tall) continue; // you can stand above short ones... almost!
    const dx = fighter.x - pillar.x;
    const dz = fighter.z - pillar.z;
    const gap = Math.hypot(dx, dz);
    const tooClose = pillar.r + 0.4 - gap;
    if (tooClose > 0 && gap > 0.01) {
      fighter.x += dx / gap * tooClose;
      fighter.z += dz / gap * tooClose;
    }
  }
}

// Lava burns you while you're standing in it.
function lavaBurn(fighter, seconds) {
  if (!fighter.onGround) return;
  for (const pool of currentMap().lava) {
    if (Math.hypot(fighter.x - pool.x, fighter.z - pool.z) < pool.r) {
      fighter.health = Math.max(0, fighter.health - lavaDamage * seconds);
      fighter.hurtTimer = 0.1;
    }
  }
}

// ----- Drawing the map -----
// Where the camera is looking. Things between the camera and this spot turn see-through,
// so poles and pillars never block your view of the fight.
let cameraFocus = { x: 0, z: 0 };
function inTheWay(z) {
  return z > cameraFocus.z + 1.5;
}
function drawMap() {
  const map = currentMap();
  for (const ground of map.grounds) {
    if (ground.shape === "circle") {
      shape3D("disc", ground.x, 0, ground.z, ground.r, 1, ground.r, map.rim);
      shape3D("disc", ground.x, 0.02, ground.z, ground.r - 0.4, 1, ground.r - 0.4, map.floor);
      shape3D("cone", ground.x, 0, ground.z, ground.r, -ground.r * 0.8, ground.r, map.rock); // rocky point underneath
    } else {
      shape3D("box", ground.x, -0.05, ground.z, ground.width, 0.1, ground.depth, map.floor);
      shape3D("box", ground.x, -2.1, ground.z, ground.width + 0.3, 4, ground.depth + 0.3, map.rock);
    }
  }
  for (const pool of map.lava) {
    const glow = 0.8 + Math.sin(clock * 3 + pool.x) * 0.2;
    shape3D("disc", pool.x, 0.05, pool.z, pool.r, 1, pool.r, "#ff6a00", glow);
    shape3D("disc", pool.x, 0.07, pool.z, pool.r * 0.6, 1, pool.r * 0.6, "#ffd040", 1);
  }
  for (const pillar of map.pillars) {
    if (pillar.ice) {
      shape3D("cone", pillar.x, 0, pillar.z, pillar.r, pillar.tall, pillar.r, pillar.color, 0.3, inTheWay(pillar.z) ? 0.3 : 0.8);
    } else if (pillar.color === "#4f8a3a") {
      drawBamboo(pillar.x, pillar.z, pillar.tall);
    } else {
      const see = inTheWay(pillar.z) ? 0.3 : 1;
      shape3D("box", pillar.x, pillar.tall / 2, pillar.z, pillar.r * 2, pillar.tall, pillar.r * 2, pillar.color, 0, see);
      shape3D("box", pillar.x, pillar.tall, pillar.z, pillar.r * 2.6, 0.3, pillar.r * 2.6, map.rim, 0, see);
    }
  }
  map.decorate();
  if (christmas) drawChristmas();
}

// ===== CHRISTMAS =====
const lightColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#ff7de9", "#7dff8a"];

// A giant Christmas tree on its own floating rock, far behind every map, and falling snow.
function drawChristmas() {
  const x = -6, z = -30;
  shape3D("disc", x, 0, z, 5, 1, 5, "#f4f9ff");
  shape3D("cone", x, 0, z, 5, -4, 5, "#2a3148");
  shape3D("box", x, 1, z, 1, 2, 1, "#6b4226");
  shape3D("cone", x, 1.5, z, 4, 6, 4, "#1f6b35");
  shape3D("cone", x, 5, z, 3, 5, 3, "#2a8445");
  for (let i = 0; i < 14; i++) {
    const up = 2.5 + (i % 4) * 1.6;
    const out = 3.3 - (i % 4) * 0.7; // the tree gets thinner near the top
    const twinkle = 0.5 + Math.sin(clock * 3 + i) * 0.5;
    shape3D("ball", x + Math.sin(i * 2.4) * out, up, z + Math.cos(i * 2.4) * out, 0.35, 0.35, 0.35, lightColors[i % 5], twinkle);
  }
  shape3D("ball", x, 10.3, z, 0.7, 0.7, 0.7, "#ffe066", 1); // the star
  // Snow falls all around the arena. % wraps each flake back to the top.
  for (let i = 0; i < 80; i++) {
    const fall = (clock * 0.08 + i * 0.37) % 1;
    const fx = ((i * 137) % 400) / 10 - 20 + Math.sin(clock + i) * 0.5;
    const fz = ((i * 59) % 300) / 10 - 18;
    shape3D("ball", fx, 12 - fall * 14, fz, 0.07, 0.07, 0.07, "#ffffff", 1);
  }
}

// A bamboo pole with rings every so often.
function drawBamboo(x, z, tall) {
  const see = inTheWay(z) ? 0.3 : 1;
  shape3D("box", x, tall / 2, z, 0.4, tall, 0.4, "#4f8a3a", 0, see);
  for (let ring = 1; ring < tall; ring += 1.6) {
    shape3D("box", x, ring, z, 0.46, 0.08, 0.46, "#2f5a22", 0, see);
  }
}

// Glowing lanterns floating in a circle.
function drawLanterns(x, z, far, count, color) {
  for (let i = 0; i < count; i++) {
    const turn = i / count * Math.PI * 2;
    const bob = Math.sin(clock * 2 + i) * 0.3;
    shape3D("ball", x + Math.cos(turn) * far, 2.5 + bob, z + Math.sin(turn) * far, 0.35, 0.35, 0.35, color, 1);
  }
}
