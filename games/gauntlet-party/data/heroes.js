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
    passive: { id: "steadfast", name: "Steadfast", icon: "🛡️", about: "When a monster hurts you, you get a small shield for 3 seconds.", shield: 0.08, seconds: 3, rest: 10 },
    attack: { kind: "arc", damage: 15, range: 98, angle: 1.25, every: 0.55, windup: 0.1, push: 190 },
  },
  ranger: {
    name: "Ranger", icon: "🏹", about: "Quick, and shoots from far away with bows and crossbows.",
    health: 108, speed: 1.08,
    attack: { kind: "shot", shot: "arrow", damage: 11.5, range: 390, every: 0.5, windup: 0.1, speed: 720, push: 70 },
  },
  elementalist: {
    name: "Elementalist", icon: "❄️", about: "Magic that chases monsters, from staffs and wands, and a burst of ice.",
    health: 104, speed: 1,
    attack: { kind: "shot", shot: "spark", damage: 14, range: 355, every: 0.58, windup: 0.12, speed: 440, homing: 6, splash: 55, push: 50 },
  },
};
const classOrder = Object.keys(classes);

// The old talents: at level 5 you pick one, and you can switch for free in town.
// Guardians have the new ones (data/specs.js). The others get theirs later, and then this list can go.
const oldTalents = {
  ranger: [
    { id: "longshot", name: "Long Shot", icon: "🔭", about: "Arrows fly farther and go through one more monster." },
    { id: "triple", name: "Triple Arrow", icon: "🔱", about: "Every fourth shot is three arrows." },
    { id: "fleet", name: "Fleet Foot", icon: "💨", about: "Run much faster after your special." },
  ],
  elementalist: [
    { id: "deepFreeze", name: "Deep Freeze", icon: "🧊", about: "Frost Burst freezes for longer." },
    { id: "bigBurst", name: "Big Burst", icon: "🌟", about: "Frost Burst covers much more floor." },
    { id: "kindFrost", name: "Kind Frost", icon: "🌼", about: "Frost Burst heals friends near you." },
  ],
};
