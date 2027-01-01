// ===== HEROES: the classes, and how heroes can look =====
// Names are picked from lists, never typed, because they travel to friends' phones.
const heroNames = ["Pip", "Bramble", "Juno", "Moss", "Tango", "Wren", "Biscuit", "Nova", "Fig", "Clover", "Ziggy", "Maple", "Comet", "Pebble", "Olive", "Rocket", "Sunny", "Echo", "Waffle", "Sprout"];
const heroColors = ["#e4572e", "#f3a712", "#4caf6d", "#2a9d8f", "#3d7dd8", "#7b5cd6", "#d64f8c", "#8a6f5a"];
const heroFaces = ["#ffdfc4", "#f0c08f", "#c98d5e", "#8d5a3a", "#5c3a26", "#9ad68b", "#8ec9f0"];

// The special moves are in data/specs.js. "passive" is always on, from level 1.
const classes = {
  guardian: {
    name: "Guardian", icon: "🛡️", about: "Tough, with a big sword swing. Can find hammers and spears too.",
    health: 140, speed: 1,
    passive: { id: "steadfast", name: "Steadfast", about: "When a monster hurts you, you get a small shield for 3 seconds.", shield: 0.08, seconds: 3, rest: 10 },
    attack: { kind: "arc", damage: 15, range: 98, angle: 1.25, every: 0.55, windup: 0.1, push: 190 },
  },
  ranger: {
    name: "Ranger", icon: "🏹", about: "Quick, and shoots from far away with bows and crossbows.",
    health: 108, speed: 1.08,
    passive: { id: "keenEye", name: "Keen Eye", about: "Every fourth hit marks a monster. You hit your marked monster 10% harder.", every: 4, seconds: 3, more: 10 },
    attack: { kind: "shot", shot: "arrow", damage: 11.5, range: 390, every: 0.5, windup: 0.1, speed: 720, push: 70 },
  },
  elementalist: {
    name: "Elementalist", icon: "🔮", about: "Magic that chases monsters, from staffs and wands. Fire, ice and lightning!",
    health: 104, speed: 1,
    passive: { id: "arcanePulse", name: "Arcane Pulse", about: "Every fourth hit makes a little burst of magic.", every: 4, power: 0.35, radius: 70, rest: 1 },
    attack: { kind: "shot", shot: "spark", damage: 14, range: 355, every: 0.58, windup: 0.12, speed: 440, homing: 6, splash: 55, push: 50 },
  },
  wildheart: {
    name: "Wildheart", icon: "🐾", about: "Has a pet that is your best friend! Slingshots and big paw mitts.",
    health: 116, speed: 1.04,
    passive: { id: "bestFriends", name: "Best Friends", about: "Every fifth hit gives you a little hug that heals you, if you're hurt.", every: 5, heal: 0.02, rest: 8, news: "hug" },
    attack: { kind: "shot", shot: "acorn", damage: 12.5, range: 325, every: 0.55, windup: 0.1, speed: 620, push: 90 },
  },
  warden: {
    name: "Warden", icon: "🌿", about: "Nature magic! Shoots leaves, heals friends and calls a walking tree.",
    health: 118, speed: 1,
    passive: { id: "verdantHeart", name: "Verdant Heart", about: "Every fifth hit grows a little leaf that heals you, if you're hurt.", every: 5, heal: 0.02, rest: 8, news: "leafHeal" },
    attack: { kind: "shot", shot: "leaf", damage: 13, range: 335, every: 0.56, windup: 0.1, speed: 500, homing: 4, push: 60 },
  },
  engineer: {
    name: "Engineer", icon: "⚙️", about: "Builds things that fight for you: a turret, a drone and mines.",
    health: 116, speed: 1,
    passive: { id: "handywork", name: "Handywork", about: "Every fifth hit, a little gadget zaps a monster too.", every: 5, power: 0.4, rest: 2 },
    attack: { kind: "shot", shot: "gear", damage: 12.8, range: 335, every: 0.55, windup: 0.1, speed: 600, push: 80 },
  },
  spiritbinder: {
    name: "Spiritbinder", icon: "👻", about: "Friends with ghosts! They fight for you, or fly right into you.",
    health: 108, speed: 1.02,
    passive: { id: "soulEcho", name: "Soul Echo", about: "Every sixth hit, a ghost hits the same monster again.", every: 6, power: 0.45, rest: 2 },
    attack: { kind: "shot", shot: "wisp", damage: 13.6, range: 345, every: 0.58, windup: 0.11, speed: 450, homing: 6, push: 45 },
  },
  berserker: {
    name: "Berserker", icon: "🪓", about: "Big wild swings! The more you hit, the stronger you get.",
    health: 132, speed: 1.02,
    passive: { id: "momentum", name: "Momentum", about: "Every hit makes you a bit stronger, up to five times. Stop hitting and it slowly goes away.", more: 2, most: 5, hold: 3, fade: 0.6 },
    attack: { kind: "arc", damage: 15, range: 98, angle: 1.3, every: 0.57, windup: 0.11, push: 180 },
  },
  trickster: {
    name: "Trickster", icon: "🃏", about: "Fast and sneaky! Makes copies, zips behind monsters and hides in smoke.",
    health: 110, speed: 1.1,
    passive: { id: "opportunist", name: "Opportunist", about: "Run a little and then hit a monster, and you get faster for a moment.", walk: 70, more: 10, seconds: 2, rest: 6 },
    attack: { kind: "arc", damage: 12, range: 90, angle: 1.15, every: 0.46, windup: 0.07, push: 80, pace: 0.85 },
  },
};
const classOrder = Object.keys(classes);
