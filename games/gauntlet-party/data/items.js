// ===== ITEMS: treasure, and what it does =====
// Stats are in percent. "main" is always there. "mods" join in one by one for rarer finds.
// "effect" items change how you fight, and are only found as Epic or Legendary.
const rarities = [
  { name: "Common", mark: "◇", color: "#cfc6e6", chance: 52, strong: 1, mods: 0 },
  { name: "Uncommon", mark: "◆", color: "#8fe36b", chance: 29, strong: 1.1, mods: 1 },
  { name: "Rare", mark: "✦", color: "#5ecbff", chance: 13, strong: 1.2, mods: 2 },
  { name: "Epic", mark: "✸", color: "#d99bff", chance: 5, strong: 1.25, mods: 1, effect: 1 },
  { name: "Legendary", mark: "♛", color: "#ffb13d", chance: 1.2, strong: 1.4, mods: 2, effect: 1.6 },
];
const gearSlots = { weapon: "Weapon", armor: "Armor", boots: "Boots", charm: "Accessory", relic: "Relic" };
const slotOrder = Object.keys(gearSlots);
const statNames = { power: "damage", health: "health", speed: "speed", haste: "attack speed", cool: "faster special", guard: "protection" };
const statLimits = { power: 200, health: 200, speed: 30, haste: 45, cool: 45, guard: 45 };

const items = {
  // Weapons belong to one class
  trustySword: { name: "Trusty Sword", icon: "🗡️", slot: "weapon", cls: "guardian", main: { power: 8 }, mods: [["health", 5], ["haste", 6]] },
  wideCleaver: { name: "Soup Ladle of Doom", icon: "🥄", slot: "weapon", cls: "guardian", main: { power: 5, health: 6 }, mods: [["guard", 4], ["power", 5]] },
  stormblade: { name: "Stormblade", icon: "⚡", slot: "weapon", cls: "guardian", main: { power: 8 }, mods: [["haste", 6], ["power", 5]], effect: "storm" },
  willowBow: { name: "Willow Bow", icon: "🏹", slot: "weapon", cls: "ranger", main: { power: 8 }, mods: [["haste", 6], ["speed", 4]] },
  quickBow: { name: "Hummingbird Bow", icon: "🪶", slot: "weapon", cls: "ranger", main: { haste: 9 }, mods: [["speed", 4], ["power", 5]] },
  wintersWhisper: { name: "Winter's Whisper", icon: "🌨️", slot: "weapon", cls: "ranger", main: { power: 7 }, mods: [["cool", 6], ["power", 5]], effect: "winter" },
  sparkWand: { name: "Spark Wand", icon: "🪄", slot: "weapon", cls: "elementalist", main: { power: 8 }, mods: [["cool", 6], ["haste", 6]] },
  owlStaff: { name: "Sleepy Owl Staff", icon: "🦉", slot: "weapon", cls: "elementalist", main: { power: 4, cool: 6 }, mods: [["health", 6], ["power", 5]] },
  popcornStaff: { name: "Popcorn Staff", icon: "🍿", slot: "weapon", cls: "elementalist", main: { power: 8 }, mods: [["haste", 6], ["cool", 6]], effect: "boom" },
  // Everything else fits everybody
  paddedCoat: { name: "Padded Coat", icon: "🧥", slot: "armor", main: { health: 10 }, mods: [["guard", 4], ["power", 4]] },
  tinVest: { name: "Tin Can Vest", icon: "🥫", slot: "armor", main: { guard: 7 }, mods: [["health", 6], ["cool", 5]] },
  hedgehogMail: { name: "Hedgehog Mail", icon: "🦔", slot: "armor", main: { health: 9 }, mods: [["guard", 4], ["health", 6]], effect: "thorns" },
  trailBoots: { name: "Trail Boots", icon: "🥾", slot: "boots", main: { speed: 5 }, mods: [["health", 5], ["haste", 5]] },
  bunnySlippers: { name: "Bunny Slippers", icon: "🐰", slot: "boots", main: { speed: 4, health: 4 }, mods: [["cool", 5], ["guard", 3]] },
  emberBoots: { name: "Ember Boots", icon: "🔥", slot: "boots", main: { speed: 5 }, mods: [["power", 5], ["speed", 3]], effect: "ember" },
  luckyButton: { name: "Lucky Button", icon: "🔘", slot: "charm", main: { haste: 6 }, mods: [["power", 4], ["speed", 3]] },
  brassWhistle: { name: "Brass Whistle", icon: "📯", slot: "charm", main: { cool: 7 }, mods: [["health", 5], ["power", 4]] },
  echoRing: { name: "Echo Ring", icon: "💍", slot: "charm", main: { cool: 6 }, mods: [["power", 5], ["cool", 4]], effect: "echo" },
  oldCompass: { name: "Old Compass", icon: "🧭", slot: "relic", main: { power: 5, speed: 2 }, mods: [["haste", 5], ["health", 5]] },
  stoneheart: { name: "Stoneheart Relic", icon: "🪨", slot: "relic", main: { health: 8 }, mods: [["guard", 4], ["health", 5]], effect: "stoneheart" },
  lifebinder: { name: "Lifebinder Shield", icon: "💚", slot: "relic", main: { guard: 5 }, mods: [["health", 6], ["cool", 5]], effect: "lifebinder" },
  mendingLantern: { name: "Mending Lantern", icon: "🏮", slot: "relic", main: { power: 5 }, mods: [["health", 5], ["haste", 5]], effect: "mend" },
};
const itemOrder = Object.keys(items);
const effectWords = {
  storm: "Every third hit jumps to nearby monsters as lightning.",
  winter: "Arrows slow monsters, and sometimes freeze them.",
  boom: "Monsters you stop pop, and hurt the ones next to them.",
  thorns: "Monsters that hit you up close get poked back.",
  ember: "Walking leaves little flames that burn monsters.",
  echo: "Your special sometimes comes back right away.",
  stoneheart: "After you help a friend up, hits hurt you half as much for a while.",
  lifebinder: "Helping a friend up heals everybody close by.",
  mend: "Stopping a monster heals you a little.",
};

// An item is { b: which one, r: rarity, l: level }. Everything else is worked out from those.
function itemStats(item) {
  const about = items[item.b], rarity = rarities[item.r], grow = (1 + 0.13 * (item.l - 1)) * rarity.strong, stats = {};
  const add = (stat, value) => { stats[stat] = (stats[stat] || 0) + value * grow; };
  Object.entries(about.main).forEach(([stat, value]) => add(stat, value));
  about.mods.slice(0, rarity.mods).forEach(([stat, value]) => add(stat, value));
  for (const stat in stats) stats[stat] = Math.round(stats[stat]);
  return stats;
}
function gearStats(worn) { // everything you wear, added together
  const total = { effects: {} };
  for (const item of worn) {
    for (const [stat, value] of Object.entries(itemStats(item))) total[stat] = (total[stat] || 0) + value;
    const { effect } = items[item.b];
    if (effect) total.effects[effect] = Math.max(total.effects[effect] || 0, rarities[item.r].effect || 0);
  }
  for (const stat in statLimits) total[stat] = Math.min(statLimits[stat], total[stat] || 0);
  return total;
}
// Is this a real item that this class can wear?
function goodItem(item, cls) {
  if (!item || !Object.hasOwn(items, item.b) || !Number.isInteger(item.r) || !rarities[item.r] || !Number.isInteger(item.l) || item.l < 1 || item.l > topLevel) return false;
  const about = items[item.b];
  return !(about.effect ? item.r < 3 : item.r > 2) && (!cls || !about.cls || about.cls === cls);
}
// Roll the dice for treasure. More luck means fewer common things.
function rollItem(dice, { cls, level = 1, luck = 0, least = 0 }) {
  const chances = rarities.map((r, i) => (i < least ? 0 : r.chance * (i ? 1 + luck : 1)));
  let roll = dice() * chances.reduce((a, b) => a + b, 0), r = 0;
  while (r < chances.length - 1 && (roll -= chances[r]) > 0) r++;
  const choices = itemOrder.filter((b) => goodItem({ b, r, l: 1 }, cls));
  return { b: choices[Math.floor(dice() * choices.length)], r, l: limit(level + Math.floor(dice() * 3), 1, topLevel) };
}
const sellPrice = (item) => Math.round((4 + item.l * 2) * [1, 1.8, 3, 7, 16][item.r]);
const upgradePrice = (item) => Math.round((14 + item.l * 9) * [1, 1.3, 1.7, 2.4, 3.2][item.r]);
