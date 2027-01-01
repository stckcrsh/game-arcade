// ===== WEAPONS: the kinds, and how each one attacks =====
// Every class has a normal attack in data/heroes.js. A weapon kind changes it:
// "every" is the time between attacks and "damage" is how hard it hits, compared to normal.
// 1.5 means half as much again, and 0.7 means a bit less. "attack" replaces anything else.
// "crack" is how much faster it cracks armor. Every weapon can do it, and heavy ones are just better at it.
// The first kind for each class is also what you fight with before you find a weapon.
const weaponKinds = {
  sword: { cls: "guardian", name: "Sword", icon: "⚔️", feel: "Steady", about: "Wide swings that hit everybody in front of you.", every: 1, damage: 1, attack: {} },
  hammer: {
    cls: "guardian", name: "Hammer", icon: "🔨", feel: "Slow and mighty", about: "Smashes the floor and bonks everybody around that spot.", every: 1.5, damage: 1.5,
    attack: { kind: "slam", range: 108, reach: 70, radius: 74, windup: 0.24, length: 0.48, push: 330, pace: 0.5, crack: 1.7 },
  },
  spear: {
    cls: "guardian", name: "Spear", icon: "🔱", feel: "Long", about: "Pokes from far away, through two monsters in a line.", every: 1, damage: 1.1,
    attack: { range: 158, angle: 0.3, most: 2, push: 130, pace: 0.8 },
  },
  bow: { cls: "ranger", name: "Bow", icon: "🏹", feel: "Steady", about: "Shoots one arrow at a time, from far away.", every: 1, damage: 1, attack: {} },
  crossbow: {
    cls: "ranger", name: "Crossbow", icon: "🎯", feel: "Slow and mighty", about: "Big bolts that go through one monster and hit the next.", every: 1.5, damage: 1.5,
    attack: { shot: "bolt", windup: 0.16, length: 0.4, speed: 920, push: 170, through: 1, fade: 0.65, wide: 13, pace: 0.55, crack: 1.5 },
  },
  staff: { cls: "elementalist", name: "Staff", icon: "🔮", feel: "Steady", about: "Magic that splashes onto monsters close together.", every: 1, damage: 1, attack: {} },
  wand: {
    cls: "elementalist", name: "Wand", icon: "🪄", feel: "Quick", about: "Lots of little bolts at one monster. No splash.", every: 0.7, damage: 0.75,
    attack: { shot: "dart", windup: 0.07, speed: 600, splash: 0, push: 30, pace: 0.85 },
  },
  sling: { cls: "wildheart", name: "Slingshot", icon: "🌰", feel: "Steady", about: "Shoots acorns that go bonk.", every: 1, damage: 1, attack: {} },
  mitts: {
    cls: "wildheart", name: "Paw Mitts", icon: "🐾", feel: "Quick", about: "Fast swipes at everybody close to you.", every: 0.8, damage: 0.88,
    attack: { kind: "arc", range: 92, angle: 1.15, windup: 0.07, push: 110, pace: 0.85 },
  },
  sprout: { cls: "warden", name: "Sprout staff", icon: "🌱", feel: "Steady", about: "Shoots leaves that chase monsters a little.", every: 1, damage: 1, attack: {} },
  whip: {
    cls: "warden", name: "Vine whip", icon: "🌿", feel: "Long", about: "A long vine that hits everybody in front of you.", every: 1, damage: 1.02,
    attack: { kind: "arc", range: 145, angle: 0.62, windup: 0.11, push: 100, pace: 0.8 },
  },
  tosser: { cls: "engineer", name: "Tosser", icon: "⚙️", feel: "Steady", about: "Turn the handle, and it throws gears.", every: 1, damage: 1, attack: {} },
  wrench: {
    cls: "engineer", name: "Wrench", icon: "🔧", feel: "Strong", about: "Big swings that push monsters back.", every: 1.05, damage: 1.2,
    attack: { kind: "arc", range: 98, angle: 1.2, windup: 0.11, push: 220, pace: 0.7, crack: 1.5 },
  },
  lantern: { cls: "spiritbinder", name: "Lantern", icon: "🕯️", feel: "Steady", about: "Little ghost lights that chase monsters.", every: 1, damage: 1, attack: {} },
  bell: {
    cls: "spiritbinder", name: "Bell", icon: "🔔", feel: "Round", about: "DING! Hits everybody around you, on all sides.", every: 1.15, damage: 1.02,
    attack: { kind: "slam", range: 98, reach: 0, radius: 112, windup: 0.13, length: 0.36, push: 130, pace: 0.75 },
  },
  axe: { cls: "berserker", name: "Axe", icon: "🪓", feel: "Steady", about: "Wide swings that hit everybody in front of you.", every: 1, damage: 1, attack: {} },
  anchor: {
    cls: "berserker", name: "Anchor", icon: "⚓", feel: "Slow and mighty", about: "So heavy! It bonks everybody around the spot where it lands.", every: 1.5, damage: 1.5,
    attack: { kind: "slam", range: 106, reach: 68, radius: 78, windup: 0.24, length: 0.48, push: 320, pace: 0.5, crack: 1.7 },
  },
  daggers: { cls: "trickster", name: "Two blades", icon: "🗡️", feel: "Quick", about: "Fast little swings, and you keep running.", every: 1, damage: 1, attack: {} },
  cards: {
    cls: "trickster", name: "Cards", icon: "🃏", feel: "Far", about: "Throw cards that fly through one monster and hit the next.", every: 1.05, damage: 0.92,
    attack: { kind: "shot", shot: "card", range: 330, windup: 0.08, speed: 640, push: 45, through: 1, fade: 0.6, wide: 11 },
  },
};
const kindsFor = (cls) => Object.keys(weaponKinds).filter((k) => weaponKinds[k].cls === cls);

// A class's attack with this kind of weapon in its hand
function weaponAttack(cls, kind = "") {
  const base = classes[cls].attack, about = weaponKinds[kind] || weaponKinds[kindsFor(cls)[0]];
  const attack = { ...base, ...about.attack }, strength = attack.kind === "shot" ? tune.weapons.far : tune.weapons.near; // settings.js
  return { ...attack, every: base.every * about.every, damage: base.damage * about.damage * strength };
}
