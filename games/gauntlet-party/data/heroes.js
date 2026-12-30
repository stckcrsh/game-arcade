// ===== HEROES: the classes, and how heroes can look =====
// Names are picked from lists, never typed, because they travel to friends' phones.
const heroNames = ["Pip", "Bramble", "Juno", "Moss", "Tango", "Wren", "Biscuit", "Nova", "Fig", "Clover", "Ziggy", "Maple", "Comet", "Pebble", "Olive", "Rocket", "Sunny", "Echo", "Waffle", "Sprout"];
const heroColors = ["#e4572e", "#f3a712", "#4caf6d", "#2a9d8f", "#3d7dd8", "#7b5cd6", "#d64f8c", "#8a6f5a"];
const heroFaces = ["#ffdfc4", "#f0c08f", "#c98d5e", "#8d5a3a", "#5c3a26", "#9ad68b", "#8ec9f0"];

const classes = {
  guardian: {
    name: "Guardian", icon: "🛡️", about: "Tough, with a big sword swing. Can find hammers and spears too.",
    health: 140, speed: 1,
    attack: { kind: "arc", damage: 15, range: 98, angle: 1.25, every: 0.55, windup: 0.1, push: 190 },
    special: { name: "Shield Charge", icon: "🛡️", about: "Zoom forward, knock monsters away, and be safe for a moment.", cooldown: 6, windup: 0, length: 0.38, kind: "charge", damage: 24, push: 560, dash: 980, stun: 1, safe: 1 },
  },
  ranger: {
    name: "Ranger", icon: "🏹", about: "Quick, and shoots from far away with bows and crossbows.",
    health: 108, speed: 1.08,
    attack: { kind: "shot", shot: "arrow", damage: 11.5, range: 390, every: 0.5, windup: 0.1, speed: 720, push: 70 },
    special: { name: "Piercing Volley", icon: "🏹", about: "One giant arrow that goes through everybody in its way.", cooldown: 6, windup: 0.22, length: 0.4, kind: "pierce", shot: "volley", damage: 38, range: 720, speed: 950, push: 260 },
  },
  elementalist: {
    name: "Elementalist", icon: "❄️", about: "Magic that chases monsters, from staffs and wands, and a burst of ice.",
    health: 104, speed: 1,
    attack: { kind: "shot", shot: "spark", damage: 14, range: 355, every: 0.58, windup: 0.12, speed: 440, homing: 6, splash: 55, push: 50 },
    special: { name: "Frost Burst", icon: "❄️", about: "Freeze a whole group of monsters.", cooldown: 8, windup: 0.25, length: 0.45, kind: "frost", damage: 20, range: 360, radius: 135, freeze: 1.7, slow: 3.5 },
  },
};
const classOrder = Object.keys(classes);

// At level 5 you pick one. You can switch for free at camp.
const talents = {
  guardian: [
    { id: "protector", name: "Protector", icon: "💛", about: "Shield Charge also protects friends near you." },
    { id: "cleave", name: "Cleave", icon: "🌀", about: "Your swings reach much wider." },
    { id: "vanguard", name: "Vanguard", icon: "🤝", about: "Helping a friend up heals you too." },
  ],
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
