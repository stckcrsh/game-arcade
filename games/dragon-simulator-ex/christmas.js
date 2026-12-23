// ============================================================
//  CHRISTMAS: snow, Santa hats, presents and the North Pole.
//  Turn it all off with CHRISTMAS.on in config.js.
// ============================================================

// With Christmas on, the North Pole comes first, then the other worlds.
function allWorlds() {
  return CHRISTMAS.on ? [CHRISTMAS.world, ...WORLDS] : WORLDS;
}

function drawSantaHat(x, y, z, size) {
  save3D();
  move3D(x, y, z);
  stretch3D(size, size, size);
  shape3D("box", 0, 0, 0, 0.85, 0.18, 0.85, "#ffffff");
  turnX(-0.45); // the tip flops backward
  shape3D("cone", 0, 0.05, 0, 0.4, 1, 0.4, "#d62828");
  shape3D("ball", 0, 1.05, 0, 0.16, 0.16, 0.16, "#ffffff");
  restore3D();
}

// Coins become presents. Each one gets a wrapping color.
function drawPresent(coin, time) {
  const size = coin.worth > 1 ? 0.6 : 0.45;
  const wrapping = ["#d62828", "#2f8a4a", "#2b59c3"][Math.floor(Math.abs(coin.speedX) * 10) % 3];
  save3D();
  move3D(coin.x, coin.y, coin.z);
  turnY(time * 3 + coin.speedX);
  shape3D("box", 0, 0, 0, size, size, size, wrapping, 0.5);
  shape3D("box", 0, 0, 0, size * 1.04, size * 1.04, size * 0.2, "#ffd84a", 0.7);
  shape3D("box", 0, 0, 0, size * 0.2, size * 1.04, size * 1.04, "#ffd84a", 0.7);
  shape3D("ball", 0, size * 0.55, 0, size * 0.25, size * 0.15, size * 0.25, "#ffd84a", 0.7);
  restore3D();
}

// A pine tree with ornaments and a star on top.
treeModels.christmas = (size, look) => {
  treeModels.pine(size, look);
  const ornaments = ["#d62828", "#ffd84a", "#4db5ff"];
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.1;
    const height = (1.2 + i * 0.45) * size;
    const out = 1.25 - i * 0.17;
    shape3D("ball", Math.sin(angle) * out, height, Math.cos(angle) * out, 0.18, 0.18, 0.18, ornaments[i % 3], 1);
  }
  shape3D("ball", 0, 4 * size, 0, 0.32, 0.32, 0.32, "#ffe066", 1);
};

// Snowflakes fall around the dragon. Each one has a fixed spot in the
// world, and wraps around so there is always snow wherever you fly.
const snowBox = 44;   // how wide the snowy area is
const snowTop = 18;   // how high the snow starts
let snowflakes = null;

function wrapAround(number, size) {
  return ((number % size) + size * 1.5) % size - size / 2;
}

function drawSnow(time) {
  if (!snowflakes) {
    snowflakes = Array.from({ length: CHRISTMAS.snowflakes }, () => ({
      x: randomBetween(0, snowBox), z: randomBetween(0, snowBox),
      y: randomBetween(0, snowTop), fall: randomBetween(1.5, 3), wiggle: randomBetween(0, 6),
    }));
  }
  for (const flake of snowflakes) {
    const x = dragon.x + wrapAround(flake.x - dragon.x, snowBox) + Math.sin(time + flake.wiggle) * 0.4;
    const z = dragon.z + wrapAround(flake.z - dragon.z, snowBox);
    const y = snowTop - ((flake.y + time * flake.fall) % snowTop);
    shape3D("ball", x, y, z, 0.13, 0.13, 0.13, "#ffffff", 1);
  }
}
