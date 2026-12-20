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
  ice: {
    name: "Ice", emoji: "❄️", price: 150, damage: 55, range: 14, width: 32,
    colors: ["#ffffff", "#c4f4ff", "#86dcf5"],
    about: "Makes enemies slow.",
    slowSeconds: 3,
    slowTo: 0.3,         // 0.3 means they only go 30% of their speed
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
};

// ===== WAVES: how the game gets harder =====
const WAVES = {
  firstWavePolice: 4,
  extraPoliceEachWave: 2,
  helicoptersStartOnWave: 2,
  extraHelicoptersEachWave: 1,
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
};
