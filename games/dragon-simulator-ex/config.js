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

const FIRE_BREATH = {
  damage: 40,            // damage in one second
  range: 13,             // how far it reaches
  width: 28,             // how wide it spreads, in degrees
  aimHelp: 75,           // turns toward enemies this many degrees away (0 = no help)
  secondsOfFire: 3,      // how long a full fire bar lasts
  secondsToRefill: 4,
  wrongHeightPower: 0.4, // fire is weaker if you are flying and they are on the ground (or the other way around)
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
