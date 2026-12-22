// ===== LEVELS =====
// There are two kinds of levels:
//
// MIX levels have traps and a secret "recipe". Grab traps, walk into the pot.
//   Not all of them, not none. Only the exact right mix knocks you out!
// OBBY levels have "platforms" over lava. Jump with Space.
//   An obby can have a recipe too, or a "goal": one thing at the end that knocks you out.
//
// A trap has:
//   x, y   where it is on the map (the map is 800 wide and 500 tall)
//   size   how big it is for touching
//   kind   its name. The recipe uses these names
//   color  the color of the little ball that floats around you when you carry it
//   says   the words when you grab it
//
// A platform has x, y (its middle), w and h (how wide and how deep).
// Add move: { dx: 80, speed: 2 } to make it slide side to side,
// or move: { dy: 80, speed: 2 } to slide it up and down the map.
//
// Try changing a recipe, or adding a new level!

const levels = [
  // ----- Level 1: mix, 4 traps -----
  {
    floor: "#4a3560",
    recipe: ["fire", "shark"],
    traps: [
      { x: 250, y: 120, size: 70, kind: "fire", color: "#ff7700", says: "Got fire! It tickles." },
      { x: 420, y: 330, size: 90, kind: "volcano", color: "#ff2200", says: "Got lava! Warm and cozy." },
      { x: 600, y: 150, size: 60, kind: "bomb", color: "#222222", says: "Got a bomb! Boring." },
      { x: 650, y: 400, size: 80, kind: "shark", color: "#99aabb", says: "Got a shark! It's scared of you." },
    ],
  },

  // ----- Level 2: mix, 5 traps -----
  {
    floor: "#2f4a5a",
    recipe: ["lightning", "ice", "anvil"],
    traps: [
      { x: 250, y: 110, size: 70, kind: "lightning", color: "#ffff33", says: "Got lightning! Zap. Meh." },
      { x: 450, y: 120, size: 70, kind: "ice", color: "#aaeeff", says: "Got ice! Brain freeze? Nope." },
      { x: 660, y: 130, size: 60, kind: "cactus", color: "#33aa44", says: "Got a cactus! Pokey, not painful." },
      { x: 420, y: 340, size: 70, kind: "anvil", color: "#666677", says: "Got an anvil! Light as a feather." },
      { x: 680, y: 390, size: 80, kind: "tornado", color: "#bbbbcc", says: "Got a tornado! Wheee. Still alive." },
    ],
  },

  // ----- Level 3: obby! Reach the feather -----
  {
    obby: true,
    platformColor: "#8877aa",
    start: { x: 80, y: 250 },
    platforms: [
      { x: 80, y: 250, w: 140, h: 140 },
      { x: 290, y: 250, w: 100, h: 100 },
      { x: 470, y: 160, w: 100, h: 100 },
      { x: 470, y: 360, w: 80, h: 80 }, // a dead end, just to be sneaky
      { x: 710, y: 260, w: 150, h: 150 },
    ],
    goal: { x: 730, y: 260, size: 60, kind: "feather", says: "A tiny feather?! ...KNOCKED OUT!" },
    traps: [],
  },

  // ----- Level 4: mix, 6 traps -----
  {
    floor: "#5a3a30",
    recipe: ["piano", "banana", "rocket"],
    traps: [
      { x: 240, y: 110, size: 80, kind: "piano", color: "#111111", says: "Got a piano! Plink." },
      { x: 430, y: 100, size: 70, kind: "laser", color: "#ff0033", says: "Got a laser! It's a flashlight now." },
      { x: 630, y: 120, size: 60, kind: "banana", color: "#ffdd00", says: "Got a banana peel! No slip." },
      { x: 330, y: 310, size: 70, kind: "ghost", color: "#ffffff", says: "Got a ghost! Boo? Pfff." },
      { x: 540, y: 300, size: 70, kind: "magnet", color: "#dd2222", says: "Got a magnet! Not attracted." },
      { x: 700, y: 410, size: 70, kind: "rocket", color: "#eeeeee", says: "Got a rocket! Whatever." },
    ],
  },

  // ----- Level 5: mix obby, 7 traps on platforms over lava -----
  {
    obby: true,
    platformColor: "#557766",
    start: { x: 80, y: 250 },
    pot: { x: 80, y: 425 },
    recipe: ["acid", "meteor", "blackhole"],
    platforms: [
      { x: 80, y: 250, w: 140, h: 140 }, // start
      { x: 80, y: 425, w: 120, h: 110 }, // the pot
      { x: 260, y: 110, w: 110, h: 110 },
      { x: 260, y: 390, w: 110, h: 110 },
      { x: 420, y: 250, w: 110, h: 110 },
      { x: 420, y: 70, w: 100, h: 100 },
      { x: 590, y: 120, w: 110, h: 110 },
      { x: 590, y: 390, w: 110, h: 110 },
      { x: 740, y: 250, w: 100, h: 110 },
    ],
    traps: [
      { x: 260, y: 110, size: 70, kind: "saw", color: "#cccccc", says: "Got a saw! It went dull." },
      { x: 260, y: 390, size: 70, kind: "spikeball", color: "#444444", says: "Got a spike ball! Soft, somehow." },
      { x: 420, y: 250, size: 70, kind: "acid", color: "#66ff33", says: "Got acid! Smells like lemonade." },
      { x: 420, y: 70, size: 60, kind: "cannon", color: "#333333", says: "Got a cannon! Pew." },
      { x: 590, y: 120, size: 70, kind: "meteor", color: "#aa6633", says: "Got a meteor! Pebble." },
      { x: 590, y: 390, size: 70, kind: "blackhole", color: "#9933ff", says: "Got a black hole! It spat you out." },
      { x: 740, y: 250, size: 70, kind: "jellyfish", color: "#ff88cc", says: "Got a jellyfish! Tingly." },
    ],
  },

  // ----- Level 6: hard obby with moving platforms. Reach the stinky sock -----
  {
    obby: true,
    platformColor: "#996655",
    start: { x: 70, y: 420 },
    platforms: [
      { x: 70, y: 420, w: 120, h: 120 },
      { x: 230, y: 330, w: 80, h: 80, move: { dy: 60, speed: 1.5 } },
      { x: 390, y: 250, w: 80, h: 80, move: { dx: 80, speed: 2 } },
      { x: 390, y: 95, w: 70, h: 70 },
      { x: 565, y: 100, w: 80, h: 80, move: { dy: 80, speed: 1.8 } },
      { x: 720, y: 270, w: 120, h: 120 },
    ],
    goal: { x: 730, y: 280, size: 60, kind: "sock", says: "SO STINKY... KNOCKED OUT!" },
    traps: [],
  },
];
