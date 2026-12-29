// ===== MONSTERS: one row of numbers for each kind =====
// Every attack paints the floor first. "windup" is how long you have to step away.
const monsters = {
  dummy: { name: "Scarecrow", brain: "still", radius: 24, health: 60, speed: 0, xp: 0, heavy: 1 },
  goblin: {
    name: "Goblin", brain: "melee", radius: 19, health: 34, speed: 128, xp: 6, coins: 2,
    attack: { shape: "cone", reach: 72, angle: 0.75, windup: 0.6, recover: 0.9, wait: 0.7, damage: 12, startAt: 58 },
  },
  shieldbearer: {
    name: "Shieldbearer", brain: "melee", radius: 23, health: 62, speed: 88, xp: 10, coins: 3, shield: true, heavy: 0.6,
    attack: { shape: "cone", reach: 86, angle: 0.6, windup: 0.8, recover: 1.3, wait: 1, damage: 16, startAt: 68 },
  },
  bomber: {
    name: "Bomber", brain: "bomber", radius: 19, health: 28, speed: 112, xp: 9, coins: 3,
    attack: { shape: "circle", radius: 88, windup: 1.35, recover: 0.8, wait: 2.3, damage: 18, startAt: 380, tooClose: 190 },
  },
  shaman: {
    name: "Shaman", brain: "shaman", radius: 20, health: 48, speed: 98, xp: 14, coins: 5,
    cast: { windup: 1.5, recover: 1, wait: 6.5, summon: "imp", count: 2, heal: 14, healReach: 230, tooClose: 240 },
  },
  imp: {
    name: "Imp", brain: "melee", radius: 14, health: 14, speed: 155, xp: 1, coins: 0,
    attack: { shape: "cone", reach: 56, angle: 0.7, windup: 0.55, recover: 0.8, wait: 0.7, damage: 7, startAt: 44 },
  },
  slime: {
    name: "Slime", brain: "melee", radius: 27, health: 52, speed: 78, xp: 6, coins: 2, splits: ["blob", 2],
    attack: { shape: "circle", radius: 66, windup: 0.75, recover: 1, wait: 0.9, damage: 12, startAt: 42, hop: true },
  },
  blob: {
    name: "Blob", brain: "melee", radius: 16, health: 15, speed: 122, xp: 2, coins: 1,
    attack: { shape: "circle", radius: 44, windup: 0.6, recover: 0.8, wait: 0.8, damage: 7, startAt: 24, hop: true },
  },
  mudwhump: {
    name: "King Mudwhump", brain: "boss", radius: 62, health: 1900, speed: 62, xp: 120, coins: 40, heavy: 0, boss: true,
    slam: { shape: "cone", reach: 300, angle: 0.55, windup: 1.25, recover: 2.1, damage: 30 },
    whump: { shape: "circle", radius: 215, windup: 1.55, recover: 2.3, damage: 28 },
    mud: { shape: "circle", radius: 82, windup: 1.35, recover: 1, damage: 18 },
    callEvery: 15, calls: "goblin", callCount: 2, dizzy: 1.5, // hits do this much more while it is dizzy
  },
  // Only in Elite rooms. It does its three moves in order, so you can learn them.
  champion: {
    name: "Goblin Champion", brain: "champion", radius: 34, health: 230, speed: 92, xp: 30, coins: 12, heavy: 0.15, elite: true,
    moves: ["sweep", "leap", "sweep", "bombs"],
    sweep: { shape: "cone", reach: 125, angle: 1.05, windup: 0.85, recover: 1, wait: 0.5, damage: 18 },
    leap: { shape: "circle", radius: 105, windup: 1.05, recover: 1.4, wait: 0.6, damage: 20, hop: true, leap: true },
    bombs: { shape: "circle", radius: 78, windup: 1.3, recover: 1.1, wait: 0.9, damage: 16 },
  },
};
const monsterOrder = Object.keys(monsters);
