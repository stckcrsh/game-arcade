// ===== POWERS ("boons"): they help the whole party, and last for one adventure =====
// Gear and talents belong to one hero. A power belongs to everybody.
// "friends" powers need somebody to play with, so they never show up when you're alone.
// "not" is a power that does the same thing, so nobody gets both.
// "elites" powers need champions to beat, so they never show up near the end.
const boons = {
  chain: { name: "Chain Reaction", icon: "💥", about: "Monsters pop and hurt the ones next to them.", reach: 100, damage: 12 },
  angels: { name: "Guardian Angels", icon: "👼", about: "Helping a friend up shields everybody close by.", friends: true, reach: 300, seconds: 3 },
  vampire: { name: "Vampiric Bond", icon: "🦇", about: "Beating a champion heals the whole party.", elites: true, heal: 0.35 },
  frost: { name: "Frozen Battlefield", icon: "❄️", about: "Every few seconds, ice slows all the monsters.", every: 8, slow: 3 },
  together: { name: "Strength in Numbers", icon: "🤝", about: "Attack faster when you're close to a friend.", friends: true, reach: 260, haste: 0.3 },
  hunters: { name: "Treasure Hunters", icon: "🪙", about: "Monsters drop treasure more often.", loot: 1.8, not: "treasurePact" },
  wind: { name: "Second Wind", icon: "🌬️", about: "Helping a friend up makes everybody run fast.", friends: true, seconds: 5 },
  growing: { name: "Growing Power", icon: "🌱", about: "Hit harder after every room you finish.", damage: 0.06 },
  swift: { name: "Swift Adventurers", icon: "👟", about: "Everybody runs faster.", speed: 0.13 },
  iron: { name: "Ironheart", icon: "🛡️", about: "Hits hurt everybody less.", guard: 0.18 },
  quick: { name: "Quick Casting", icon: "⏱️", about: "Special moves come back sooner.", cooldown: 0.22 },
  lucky: { name: "Lucky Strike", icon: "🍀", about: "Some hits do double damage.", chance: 0.15, more: 1 },

  // Only from a Shrine. "safe" ones are small. A "bargain" is stronger, but "cost" says what's bad about it.
  // Everything here is gone when the adventure ends, the good part and the bad part.
  sturdy: { name: "Sturdy Blessing", icon: "🥣", about: "Everybody has a bit more health.", shrine: "safe", tag: "SAFE", health: 0.12 },
  mighty: { name: "Mighty Blessing", icon: "💪", about: "Everybody hits a bit harder.", shrine: "safe", tag: "SAFE", damage: 0.08 },
  treasurePact: { name: "Treasure Pact", icon: "💰", about: "Much more treasure from monsters!", cost: "Some rooms get one extra monster.", shrine: "bargain", tag: "RISKY", loot: 2.4, chance: 0.5, not: "hunters" },
  fleetPact: { name: "Fleet Pact", icon: "🐇", about: "You run and attack much faster!", cost: "Monsters walk a bit faster too.", shrine: "bargain", tag: "RISKY", speed: 0.15, haste: 0.2, foes: 0.12 },
  wildMagic: { name: "Wild Magic", icon: "🌀", about: "Specials and magic gear hit much harder!", cost: "Stones fall in some rooms.", shrine: "bargain", tag: "RISKY", magic: 0.4 },
  championPact: { name: "Champion's Dare", icon: "🏆", about: "Elite rooms give much more!", cost: "Battle doors turn into Elite until you win one.", shrine: "bargain", tag: "RISKY", elites: true, loot: 1.6, luck: 0.8, xp: 1.25 },
};
const boonOrder = Object.keys(boons);
