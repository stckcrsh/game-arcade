// ===== POWERS ("boons"): they help the whole party, and last for one adventure =====
// Gear and talents belong to one hero. A power belongs to everybody.
// "friends" powers need somebody to play with, so they never show up when you're alone.
// "elites" powers need champions to beat, so they never show up near the end.
const boons = {
  chain: { name: "Chain Reaction", icon: "💥", about: "Monsters pop and hurt the ones next to them.", reach: 100, damage: 12 },
  angels: { name: "Guardian Angels", icon: "👼", about: "Helping a friend up shields everybody close by.", friends: true, reach: 300, seconds: 3 },
  vampire: { name: "Vampiric Bond", icon: "🦇", about: "Beating a champion heals the whole party.", elites: true, heal: 0.35 },
  frost: { name: "Frozen Battlefield", icon: "❄️", about: "Every few seconds, ice slows all the monsters.", every: 8, slow: 3 },
  together: { name: "Strength in Numbers", icon: "🤝", about: "Attack faster when you're close to a friend.", friends: true, reach: 260, haste: 0.3 },
  hunters: { name: "Treasure Hunters", icon: "🪙", about: "Monsters drop treasure more often.", loot: 1.8 },
  wind: { name: "Second Wind", icon: "🌬️", about: "Helping a friend up makes everybody run fast.", friends: true, seconds: 5 },
  growing: { name: "Growing Power", icon: "🌱", about: "Hit harder after every room you finish.", damage: 0.06 },
  swift: { name: "Swift Adventurers", icon: "👟", about: "Everybody runs faster.", speed: 0.13 },
  iron: { name: "Ironheart", icon: "🛡️", about: "Hits hurt everybody less.", guard: 0.18 },
  quick: { name: "Quick Casting", icon: "⏱️", about: "Special moves come back sooner.", cooldown: 0.22 },
  lucky: { name: "Lucky Strike", icon: "🍀", about: "Some hits do double damage.", chance: 0.15, more: 1 },
};
const boonOrder = Object.keys(boons);
