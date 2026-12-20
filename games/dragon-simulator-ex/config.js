// ============================================================
//  DRAGON SIMULATOR EX - CONFIG
//  Change the numbers here, save this file, then refresh the game.
//  Keep the commas at the ends of the lines!
//  Distances: the dragon is about 6 long. Times are in seconds.
// ============================================================

const DRAGON = {
  health: 100,
  flySpeed: 14,         // how far it moves in one second in the air
  walkSpeed: 8,         // how far it moves in one second on the ground
  flyHeight: 6,
  color: "#d8432b",
  bellyColor: "#f6c667",
  wingColor: "#8f2438",
};

// ===== COINS =====
const COINS = {
  magnet: 9,             // coins this close fly to you
  waveBonus: 10,         // coins for finishing a wave, times the wave number
  everythingFree: false, // change to true to try every breath while testing!
};

// ===== BREATHS: what the shop sells =====
// These numbers work for every breath:
const BREATH_RULES = {
  aimHelp: 75,           // turns toward enemies this many degrees away (0 = no help)
  secondsOfBreath: 3,    // how long a full breath bar lasts
  secondsToRefill: 4,
  wrongHeightPower: 0.4, // weaker if you are flying and they are on the ground (or the other way around)
};

// price is in coins, damage is for one second, range is how far it
// reaches, and width is how wide it spreads (in degrees).
const BREATHS = {
  fire: {
    name: "Fire", emoji: "🔥", price: 0, damage: 40, range: 13, width: 28,
    colors: ["#ffec70", "#ff9b21", "#ff5a1f"],
    about: "Your first breath.",
  },
  water: {
    name: "Water", emoji: "💧", price: 60, damage: 45, range: 15, width: 30,
    colors: ["#bfeaff", "#4db5ff", "#1f7de0"],
    about: "Pushes enemies back.",
    push: 12,            // how fast it pushes
  },
  wind: {
    name: "Wind", emoji: "🌪️", price: 100, damage: 50, range: 14, width: 40,
    colors: ["#ffffff", "#dff3ee", "#b8e0d8"],
    about: "Blows enemies far away, and blows away shots.",
    push: 22,
    blowsShots: true,
  },
  ice: {
    name: "Ice", emoji: "❄️", price: 150, damage: 55, range: 14, width: 32,
    colors: ["#ffffff", "#c4f4ff", "#86dcf5"],
    about: "Makes enemies slow.",
    slowSeconds: 3,
    slowTo: 0.3,         // 0.3 means they only go 30% of their speed
  },
  poison: {
    name: "Poison", emoji: "☠️", price: 250, damage: 65, range: 13, width: 30,
    colors: ["#b6ff5c", "#6fd13a", "#9b4dca"],
    about: "Leaves poison clouds that keep hurting.",
    cloud: { seconds: 4, size: 4, damage: 25 }, // damage in one second
  },
  electric: {
    name: "Electric", emoji: "⚡", price: 350, damage: 75, range: 15, width: 24,
    colors: ["#ffffff", "#fff25c", "#8fd8ff"],
    about: "Jumps to enemies nearby.",
    jumps: 3,
    jumpRange: 9,
    jumpPower: 0.6,      // 0.6 means each jump does 60% of the damage
  },
  lava: {
    name: "Lava", emoji: "🌋", price: 700, damage: 100, range: 13, width: 36,
    colors: ["#ffb300", "#ff3d00", "#8a1500"],
    about: "Enemies keep burning.",
    burnSeconds: 4,
    burnDamage: 20,      // damage in one second
  },
  sun: {
    name: "Sun Beam", emoji: "☀️", price: 1000, damage: 130, range: 26, width: 10,
    colors: ["#ffffff", "#fff6a8", "#ffd84a"],
    about: "A thin beam that reaches really far.",
  },
  blackHole: {
    name: "Black Hole", emoji: "🌀", price: 1500, damage: 160, range: 16, width: 40,
    colors: ["#b46bff", "#5a1fb0", "#ff7be5"],
    about: "Sucks in everything, high or low!",
    hole: { distance: 10, reach: 14, pull: 13 },
  },
};

const TAIL_WHIP = {
  damage: 45,
  range: 6,
  push: 5,               // how far enemies get knocked back
  secondsBetween: 0.9,
};

// When you land on the ground with a THUMP!
const LANDING_STOMP = {
  damage: 35,
  range: 7,
};

// ===== ENEMIES: the fun part to experiment with =====
const ENEMIES = {
  police: {
    health: 30,
    speed: 3.5,
    damage: 5,               // how much one shot hurts
    shotSpeed: 11,           // slower shots are easier to dodge
    secondsBetweenShots: 2.4,
    range: 14,               // how close it gets before shooting
    points: 10,
    coins: 5,
    size: 1.2,
    color: "#2b59c3",
    flies: false,
  },
  helicopter: {
    health: 70,
    speed: 7,
    damage: 9,
    shotSpeed: 14,
    secondsBetweenShots: 1.9,
    range: 16,
    points: 30,
    coins: 15,
    size: 1,
    color: "#5b6b3a",
    flies: true,
  },
  dragon: {
    health: 220,
    speed: 8,
    damage: 16,              // damage in one second while you are in its breath
    breathes: true,          // it breathes instead of shooting
    breathSeconds: 1.2,      // how long each breath lasts
    breathRange: 11,
    breathWidth: 22,         // in degrees. Fly sideways to dodge!
    secondsBetweenShots: 3.2,
    range: 12,
    points: 80,
    coins: 40,
    size: 0.85,
    color: "#3b3b46",
    flies: true,
    // Each enemy dragon picks one of these. breath is a name from BREATHS.
    looks: [
      { breath: "fire", skin: "#3b3b46", belly: "#ff9b21", wing: "#22222a" },
      { breath: "ice", skin: "#5fb8e6", belly: "#e8fbff", wing: "#2f6f9e" },
      { breath: "electric", skin: "#e2b81c", belly: "#fff6b0", wing: "#7a5a00" },
      { breath: "poison", skin: "#57a33a", belly: "#c9f27a", wing: "#5a2f7a" },
    ],
  },
};

// ===== WAVES: how the game gets harder =====
const WAVES = {
  firstWavePolice: 4,
  extraPoliceEachWave: 2,
  helicoptersStartOnWave: 2,
  extraHelicoptersEachWave: 1,
  dragonsStartOnWave: 4,
  extraDragonsEachWave: 0.5,  // 0.5 means one more dragon every 2 waves
  healthGrowsEachWave: 0.08,  // 0.08 means enemies get 8% more health each wave
  damageGrowsEachWave: 0.05,
  mostEnemiesAtOnce: 14,
  secondsBetweenEnemies: 0.7,
  healAfterWave: 25,          // health you get back when a wave is done
  bonusPoints: 50,            // times the wave number
};

const WORLD = {
  size: 45,                   // how far it is from the middle to the edge
  trees: 45,
  houses: 14,
  smashPoints: 2,             // for squashing trees and houses
  cameraDistance: 34,
  cameraTurn: 45,             // degrees. 45 gives the slanted helicopter-game look
  wavesPerWorld: 3,           // you fly to the next world after this many waves
};

// ===== WORLDS: you visit them in this order, then start again =====
// tree can be "pine", "cactus" or "dead". glows: true makes patches and mountain tops shine.
const WORLDS = [
  {
    name: "Green Town", emoji: "🏡", sky: "#a9dcf5", outside: "#4c8a4a", ground: "#67b35a", patches: "#5da651",
    road: "#6b6b70", roadLines: "#f4e9a6", mountains: "#7d7a86", mountainTops: "#f2f4f8",
    tree: "pine", trunk: "#7a5230", leaves: "#2f7d3b", leaves2: "#3f9a4a",
    walls: ["#f0dfc0", "#d9e6ef", "#f2c9a8", "#cfe3c0"], roof: "#b5493a", glows: false,
  },
  {
    name: "Sandy Desert", emoji: "🌵", sky: "#f7dca0", outside: "#caa461", ground: "#e3c27a", patches: "#d6b065",
    road: "#9c8a6a", roadLines: "#fff1c2", mountains: "#c98b4f", mountainTops: "#e9b77a",
    tree: "cactus", trunk: "#4f9a47", leaves: "#4f9a47", leaves2: "#ff7ab8",
    walls: ["#f2dcb0", "#e8c58e", "#f5e6c8"], roof: "#c0703a", glows: false,
  },
  {
    name: "Frozen North", emoji: "❄️", sky: "#dff1ff", outside: "#d5e6f0", ground: "#eef6fb", patches: "#cfe3ef",
    road: "#8d97a3", roadLines: "#ffffff", mountains: "#9fb3c8", mountainTops: "#ffffff",
    tree: "pine", trunk: "#6b4a30", leaves: "#2e6b4f", leaves2: "#eef7ff",
    walls: ["#c9a27a", "#b98d63", "#d8b48c"], roof: "#3d6fa8", glows: false,
  },
  {
    name: "Volcano Island", emoji: "🌋", sky: "#5a2a2a", outside: "#261f22", ground: "#3b3336", patches: "#ff5a1f",
    road: "#1d1a1c", roadLines: "#ff9b21", mountains: "#2c2528", mountainTops: "#ff5a1f",
    tree: "dead", trunk: "#4a3b33", leaves: "#4a3b33", leaves2: "#4a3b33",
    walls: ["#6b5e5a", "#7a6b66"], roof: "#2a2a2a", glows: true,
  },
];

// ===== REBIRTH: start over with nothing, but stronger forever =====
const REBIRTH = {
  coinBonus: 0.25,   // 0.25 means 25% more coins for each rebirth
  powerBonus: 0.1,   // 0.1 means 10% more damage for each rebirth
};
