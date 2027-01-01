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
  // Weapons belong to one class. "kind" is how it attacks (data/weapons.js).
  // New things go at the end of the list, because phones send an item's place in it.
  trustySword: { name: "Trusty Sword", icon: "🗡️", slot: "weapon", kind: "sword", main: { power: 8 }, mods: [["health", 5], ["haste", 6]] },
  wideCleaver: { name: "Soup Ladle of Doom", icon: "🥄", slot: "weapon", kind: "sword", main: { power: 5, health: 6 }, mods: [["guard", 4], ["power", 5]] },
  stormblade: { name: "Stormblade", icon: "⚡", slot: "weapon", kind: "sword", main: { power: 8 }, mods: [["haste", 6], ["power", 5]], effect: "storm" },
  willowBow: { name: "Willow Bow", icon: "🏹", slot: "weapon", kind: "bow", main: { power: 8 }, mods: [["haste", 6], ["speed", 4]] },
  quickBow: { name: "Hummingbird Bow", icon: "🪶", slot: "weapon", kind: "bow", main: { haste: 9 }, mods: [["speed", 4], ["power", 5]] },
  wintersWhisper: { name: "Winter's Whisper", icon: "🌨️", slot: "weapon", kind: "bow", main: { power: 7 }, mods: [["cool", 6], ["power", 5]], effect: "winter" },
  sparkWand: { name: "Spark Wand", icon: "🪄", slot: "weapon", kind: "wand", main: { power: 8 }, mods: [["cool", 6], ["haste", 6]] },
  owlStaff: { name: "Sleepy Owl Staff", icon: "🦉", slot: "weapon", kind: "staff", main: { power: 4, cool: 6 }, mods: [["health", 6], ["power", 5]] },
  popcornStaff: { name: "Popcorn Staff", icon: "🍿", slot: "weapon", kind: "staff", main: { power: 8 }, mods: [["haste", 6], ["cool", 6]], effect: "boom" },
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
  // More weapons
  bonkHammer: { name: "Big Bonk Hammer", icon: "🔨", slot: "weapon", kind: "hammer", main: { power: 8 }, mods: [["health", 5], ["guard", 4]] },
  stonebreaker: { name: "Stonebreaker", icon: "⛏️", slot: "weapon", kind: "hammer", main: { power: 7 }, mods: [["guard", 4], ["power", 5]], effect: "crack" },
  thundermaul: { name: "Thundermaul", icon: "🌩️", slot: "weapon", kind: "hammer", main: { power: 8 }, mods: [["haste", 6], ["health", 5]], effect: "quake" },
  broomSpear: { name: "Broom of Bravery", icon: "🧹", slot: "weapon", kind: "spear", main: { power: 7, speed: 2 }, mods: [["haste", 6], ["health", 5]] },
  briarPike: { name: "Briar Pike", icon: "🌵", slot: "weapon", kind: "spear", main: { power: 8 }, mods: [["haste", 6], ["guard", 4]], effect: "briar" },
  clickyCrossbow: { name: "Clicky Crossbow", icon: "🎯", slot: "weapon", kind: "crossbow", main: { power: 8 }, mods: [["health", 5], ["haste", 6]] },
  railthorn: { name: "Railthorn", icon: "🌹", slot: "weapon", kind: "crossbow", main: { power: 7 }, mods: [["power", 5], ["cool", 6]], effect: "rail" },
  twinflightBow: { name: "Twinflight Bow", icon: "🕊️", slot: "weapon", kind: "bow", main: { power: 7 }, mods: [["haste", 6], ["speed", 4]], effect: "twin" },
  cinderstaff: { name: "Cinderstaff", icon: "☄️", slot: "weapon", kind: "staff", main: { power: 7 }, mods: [["cool", 6], ["power", 5]], effect: "cinder" },
  sparklerWand: { name: "Party Sparkler", icon: "🎆", slot: "weapon", kind: "wand", main: { power: 7 }, mods: [["haste", 6], ["cool", 6]], effect: "sparkler" },
  frostglassWand: { name: "Frostglass Wand", icon: "🧊", slot: "weapon", kind: "wand", main: { power: 7 }, mods: [["cool", 6], ["health", 5]], effect: "frostglass" },
  // More things for everybody
  fleetstepBoots: { name: "Fleetstep Boots", icon: "👟", slot: "boots", main: { speed: 4, cool: 3 }, mods: [["cool", 5], ["health", 5]], effect: "fleetstep" },
  ironrootArmor: { name: "Ironroot Armor", icon: "🌳", slot: "armor", main: { health: 6, guard: 3 }, mods: [["health", 6], ["guard", 4]], effect: "ironroot" },
  rescueCharm: { name: "Rescue Charm", icon: "🛟", slot: "charm", main: { health: 7 }, mods: [["speed", 3], ["guard", 4]], effect: "rescue" },
  treasureCompass: { name: "Adventurer's Compass", icon: "🗺️", slot: "relic", main: { speed: 3, power: 3 }, mods: [["speed", 3], ["haste", 5]], effect: "finder" },
  // Weapons for the Wildheart
  acornSling: { name: "Acorn Slingshot", icon: "🌰", slot: "weapon", kind: "sling", main: { power: 8 }, mods: [["haste", 6], ["speed", 4]] },
  beeSling: { name: "Honeybee Slingshot", icon: "🐝", slot: "weapon", kind: "sling", main: { haste: 9 }, mods: [["health", 5], ["power", 5]] },
  berrySling: { name: "Berry Blaster", icon: "🍓", slot: "weapon", kind: "sling", main: { power: 7 }, mods: [["cool", 6], ["power", 5]], effect: "boom" },
  cozyMitts: { name: "Cozy Paw Mitts", icon: "🧤", slot: "weapon", kind: "mitts", main: { power: 6, health: 4 }, mods: [["guard", 4], ["haste", 6]] },
  zappyMitts: { name: "Zappy Paws", icon: "⚡", slot: "weapon", kind: "mitts", main: { power: 7 }, mods: [["haste", 6], ["health", 5]], effect: "storm" },
  campfireMitts: { name: "Campfire Mitts", icon: "🏕️", slot: "weapon", kind: "mitts", main: { power: 7 }, mods: [["health", 5], ["cool", 6]], effect: "cinder" },
  // Weapons for the Warden
  sproutStaff: { name: "Sprout Staff", icon: "🌱", slot: "weapon", kind: "sprout", main: { power: 8 }, mods: [["health", 5], ["cool", 6]] },
  sunStaff: { name: "Sunflower Staff", icon: "🌻", slot: "weapon", kind: "sprout", main: { power: 4, health: 6 }, mods: [["haste", 6], ["power", 5]] },
  mushStaff: { name: "Mushroom Staff", icon: "🍄", slot: "weapon", kind: "sprout", main: { power: 7 }, mods: [["cool", 6], ["health", 5]], effect: "boom" },
  vineWhip: { name: "Vine Whip", icon: "🌿", slot: "weapon", kind: "whip", main: { power: 7, speed: 2 }, mods: [["health", 5], ["haste", 6]] },
  snowWhip: { name: "Snowdrop Whip", icon: "❄️", slot: "weapon", kind: "whip", main: { power: 7 }, mods: [["haste", 6], ["guard", 4]], effect: "winter" },
  fireflyWhip: { name: "Firefly Whip", icon: "✨", slot: "weapon", kind: "whip", main: { power: 7 }, mods: [["haste", 6], ["speed", 4]], effect: "storm" },
  // Weapons for the Engineer
  gearTosser: { name: "Gear Tosser", icon: "⚙️", slot: "weapon", kind: "tosser", main: { power: 8 }, mods: [["cool", 6], ["haste", 6]] },
  toastTosser: { name: "Toaster Tosser", icon: "🍞", slot: "weapon", kind: "tosser", main: { haste: 9 }, mods: [["health", 5], ["power", 5]] },
  fizzTosser: { name: "Fizzy Popper", icon: "🥤", slot: "weapon", kind: "tosser", main: { power: 7 }, mods: [["haste", 6], ["cool", 6]], effect: "sparkler" },
  trustyWrench: { name: "Trusty Wrench", icon: "🔧", slot: "weapon", kind: "wrench", main: { power: 6, guard: 3 }, mods: [["health", 5], ["cool", 6]] },
  shockWrench: { name: "Shock Wrench", icon: "🔌", slot: "weapon", kind: "wrench", main: { power: 7 }, mods: [["haste", 6], ["cool", 6]], effect: "storm" },
  wobbleWrench: { name: "Wobble Wrench", icon: "🛠️", slot: "weapon", kind: "wrench", main: { power: 7 }, mods: [["health", 5], ["guard", 4]], effect: "crack" },
  // Weapons for the Spiritbinder
  ghostLantern: { name: "Ghost Lantern", icon: "👻", slot: "weapon", kind: "lantern", main: { power: 8 }, mods: [["cool", 6], ["haste", 6]] },
  moonLantern: { name: "Moon Lantern", icon: "🌙", slot: "weapon", kind: "lantern", main: { cool: 7, power: 3 }, mods: [["health", 6], ["power", 5]] },
  booCandle: { name: "Candle of Boo", icon: "🕯️", slot: "weapon", kind: "lantern", main: { power: 7 }, mods: [["cool", 6], ["power", 5]], effect: "cinder" },
  silverBell: { name: "Silver Bell", icon: "🔔", slot: "weapon", kind: "bell", main: { power: 6, health: 4 }, mods: [["guard", 4], ["haste", 6]] },
  midnightBell: { name: "Midnight Bell", icon: "🌌", slot: "weapon", kind: "bell", main: { power: 7 }, mods: [["health", 5], ["cool", 6]], effect: "quake" },
  frostyBell: { name: "Frosty Bell", icon: "🎐", slot: "weapon", kind: "bell", main: { power: 7 }, mods: [["haste", 6], ["guard", 4]], effect: "frostglass" },
  // Weapons for the Berserker
  chopAxe: { name: "Chop-Chop Axe", icon: "🪓", slot: "weapon", kind: "axe", main: { power: 8 }, mods: [["health", 5], ["haste", 6]] },
  pizzaAxe: { name: "Pizza Cutter", icon: "🍕", slot: "weapon", kind: "axe", main: { haste: 9 }, mods: [["power", 5], ["health", 5]] },
  dragonAxe: { name: "Dragon Axe", icon: "🐉", slot: "weapon", kind: "axe", main: { power: 7 }, mods: [["health", 5], ["haste", 6]], effect: "cinder" },
  jollyAnchor: { name: "Jolly Anchor", icon: "⚓", slot: "weapon", kind: "anchor", main: { power: 6, guard: 3 }, mods: [["health", 5], ["cool", 6]] },
  frozenAnchor: { name: "Frozen Anchor", icon: "🧊", slot: "weapon", kind: "anchor", main: { power: 7 }, mods: [["guard", 4], ["health", 5]], effect: "winter" },
  stormAnchor: { name: "Storm Anchor", icon: "🌩️", slot: "weapon", kind: "anchor", main: { power: 7 }, mods: [["haste", 6], ["cool", 6]], effect: "storm" },
  // Weapons for the Trickster
  butterBlades: { name: "Butter Knives", icon: "🧈", slot: "weapon", kind: "daggers", main: { power: 6, haste: 3 }, mods: [["speed", 4], ["health", 5]] },
  featherBlades: { name: "Feather Blades", icon: "🪶", slot: "weapon", kind: "daggers", main: { speed: 4, power: 4 }, mods: [["haste", 6], ["cool", 6]] },
  zapBlades: { name: "Zip-Zap Blades", icon: "⚡", slot: "weapon", kind: "daggers", main: { power: 7 }, mods: [["haste", 6], ["speed", 4]], effect: "storm" },
  pocketCards: { name: "Pocket Cards", icon: "🂡", slot: "weapon", kind: "cards", main: { power: 8 }, mods: [["cool", 6], ["haste", 6]] },
  glitterCards: { name: "Glitter Cards", icon: "🎴", slot: "weapon", kind: "cards", main: { power: 7 }, mods: [["haste", 6], ["speed", 4]], effect: "sparkler" },
  jokerCards: { name: "Joker Cards", icon: "🃏", slot: "weapon", kind: "cards", main: { power: 7 }, mods: [["cool", 6], ["health", 5]], effect: "boom" },
};
for (const id in items) if (items[id].kind) items[id].cls = weaponKinds[items[id].kind].cls;
const itemOrder = Object.keys(items);
// What the special gear does. The code for each one is in engine/gear.js.
// "when" is what starts it:
//   hit      an attack touched a monster (once for each monster)
//   landed   an attack hit something (once for the whole attack, and a miss doesn't count)
//   popped   you stopped a monster        special  you used your special move
//   hurt     a monster hurt you           poked    ...and it was close to you
//   helped   you helped a friend up       cleared  the room is finished
//   walking  you are moving in a fight    always   it changes your numbers all the time
// "every: 3" means only every third time. "rest" is how many seconds it needs before it works again.
const gearEffects = {
  storm: { about: "Every third hit jumps to nearby monsters as lightning.", when: "landed", every: 3, reach: 210, damage: 11 },
  winter: { about: "Your hits slow monsters, and sometimes freeze them.", when: "hit", slow: 1.6, chance: 0.14, freeze: 1 },
  boom: { about: "Monsters you stop pop, and hurt the ones next to them.", when: "popped", reach: 95, damage: 12 },
  thorns: { about: "Monsters that hit you up close get poked back.", when: "poked", damage: 13 },
  ember: { about: "Walking leaves little flames that burn monsters.", when: "walking", rest: 0.32, radius: 32, seconds: 2.2, damage: 4, most: 7 },
  echo: { about: "Your special sometimes comes back right away.", when: "special", chance: 0.25 },
  stoneheart: { about: "After you help a friend up, hits hurt you half as much for a while.", when: "helped", seconds: 6 },
  lifebinder: { about: "Helping a friend up heals everybody close by.", when: "helped", reach: 280, heal: 0.2 },
  mend: { about: "Stopping a monster heals you a little.", when: "popped", heal: 0.025 },
  crack: { about: "Breaks right through shields, cracks armor faster, and makes monsters wobble.", when: "hit", shield: 0.4, stun: 0.45 },
  quake: { about: "Every third hit shakes the whole floor around it.", when: "landed", every: 3, reach: 150, damage: 13, push: 260 },
  briar: { about: "Pokes one more monster, and prickles slow them down.", when: "hit", slow: 1.5 },
  rail: { about: "Bolts fly through even more monsters.", when: "always", fade: 0.8 },
  twin: { about: "Every third hit sends a second arrow at another monster.", when: "landed", every: 3, reach: 340, damage: 0.55 },
  cinder: { about: "Every fourth hit leaves a small fire on the floor.", when: "landed", every: 4, radius: 54, seconds: 2.6, damage: 4, most: 2 },
  sparkler: { about: "Every fourth hit bursts into a ring of sparks.", when: "landed", every: 4, sparks: 8, damage: 5 },
  frostglass: { about: "Three hits on one monster make a burst of frost.", when: "hit", stacks: 3, reach: 92, damage: 8, freeze: 0.7, slow: 2 },
  fleetstep: { about: "Run faster for a moment after your special.", when: "special", seconds: 1.6 },
  ironroot: { about: "After a monster hurts you, bark protects you for a moment.", when: "hurt", rest: 9, big: 0.03, seconds: 3, guard: 0.35 },
  rescue: { about: "Help friends up faster.", when: "always", faster: 0.35, least: 1.6 },
  finder: { about: "Sometimes finds you extra treasure when a room is done.", when: "cleared", chance: 0.18 },
};

// An item is { b: which one, r: rarity, l: level, up: Blacksmith upgrades }. Everything else is worked
// out from those, fresh every time, so an upgrade can never count twice. Upgrades make the numbers
// bigger. They don't change what special gear does.
const rankOf = (item) => item.up || 0;
function itemStats(item) {
  const about = items[item.b], rarity = rarities[item.r], up = rankOf(item), plain = (1 + 0.13 * (item.l - 1)) * rarity.strong, grow = plain + tune.smith.more * up * rarity.strong, stats = {}, before = {};
  const add = (stat, value) => { stats[stat] = (stats[stat] || 0) + value * grow; before[stat] = (before[stat] || 0) + value * plain; };
  Object.entries(about.main).forEach(([stat, value]) => add(stat, value));
  about.mods.slice(0, rarity.mods).forEach(([stat, value]) => add(stat, value));
  for (const stat in stats) stats[stat] = Math.round(stats[stat]);
  // The first number goes up by at least 1 every time, so nobody pays for nothing.
  const [first] = Object.keys(about.main);
  stats[first] = Math.max(stats[first], Math.round(before[first]) + up);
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
  if (!item || !Object.hasOwn(items, item.b) || !Number.isInteger(item.r) || !rarities[item.r] || !Number.isInteger(item.l) || item.l < 1 || item.l > topPower || !Number.isInteger(rankOf(item)) || rankOf(item) < 0 || rankOf(item) > tune.smith.most) return false;
  const about = items[item.b];
  return !(about.effect ? item.r < 3 : item.r > 2) && (!cls || !about.cls || about.cls === cls);
}
// Roll the dice for treasure. More luck means fewer common things.
function rollItem(dice, { cls, level = 1, luck = 0, least = 0 }) {
  const chances = rarities.map((r, i) => (i < least ? 0 : r.chance * (i ? 1 + luck : 1)));
  let roll = dice() * chances.reduce((a, b) => a + b, 0), r = 0;
  while (r < chances.length - 1 && (roll -= chances[r]) > 0) r++;
  const choices = itemOrder.filter((b) => goodItem({ b, r, l: 1 }, cls));
  return { b: choices[Math.floor(dice() * choices.length)], r, l: limit(level + Math.floor(dice() * 3), 1, topPower) };
}
const itemName = (item) => items[item.b].name + (rankOf(item) ? ` +${item.up}` : "");
// What the next upgrade costs, and how many coins all the upgrades so far have cost
const upgradePrice = (item, up = rankOf(item)) => Math.round((tune.smith.price + item.l * tune.smith.priceLevel) * (1 + tune.smith.steeper * up) * [1, 1.3, 1.7, 2.4, 3.2][item.r]);
const upgradeCoins = (item) => Array.from({ length: rankOf(item) }, (_, up) => upgradePrice(item, up)).reduce((sum, price) => sum + price, 0);
// Selling and taking apart always pay the same, so there is no wrong choice.
const sellPrice = (item) => Math.round((4 + item.l * 2) * [1, 1.8, 3, 7, 16][item.r]) + Math.floor(upgradeCoins(item) * tune.smith.refund);
const shopPrice = (item) => sellPrice(item) * tune.shop.price;
