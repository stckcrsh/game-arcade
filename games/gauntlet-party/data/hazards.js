// ===== HAZARDS: floors and things that can hurt, slow or help you =====
// Every hazard goes around in a circle: idle -> warn -> on -> rest -> idle again.
//   starts: "timer" by itself, "near" when a hero walks close, "poke" when something hits it, "always" on
//   shape: a box [w, h] or a circle [r]. "body" is the thing you see. "area" is what gets hurt.
//   idle, warn, on, rest: how many seconds each part takes
//   once: it's used up after one go     tick: hurts again after this many seconds
//   damage: for heroes     foeDamage: for monsters (so you can trick them into it!)
//   crack: cracks armor this many times faster
// When a room is finished, every hazard goes to sleep, so picking doors is always safe.
const hazardKinds = {
  spikes: { name: "Spikes", shape: "box", area: [128, 128], body: 64, starts: ["timer"], idle: 2.4, warn: 1, on: 0.7, rest: 0.6, damage: 14, foeDamage: 22 },
  rubble: { name: "Falling stones", shape: "circle", area: [64], body: 0, starts: ["timer"], wanders: true, idle: 2.6, warn: 1.4, on: 0.15, rest: 0.4, damage: 15, foeDamage: 24 },
  keg: { name: "Popping barrel", shape: "circle", area: [112], body: 22, starts: ["poke"], warn: 0.95, on: 0.15, once: true, damage: 16, foeDamage: 40, crack: 2, push: 380 },
  boomshroom: { name: "Boomshroom", shape: "circle", area: [106], body: 22, starts: ["poke"], warn: 0.95, on: 0.15, once: true, damage: 15, foeDamage: 40, crack: 2, push: 380 },
  puffshroom: { name: "Puffshroom", shape: "circle", area: [92], body: 22, starts: ["near", "poke"], near: 74, warn: 1.1, on: 2.4, rest: 5, tick: 0.7, damage: 4, foeDamage: 0 },
  // Webs and clouds also come from monsters. "lasts" is how long those stay.
  web: { name: "Sticky web", shape: "circle", area: [80], body: 0, starts: ["always"], slow: 0.32, lasts: 5 },
  cloud: { name: "Spore cloud", shape: "circle", area: [84], body: 0, starts: ["always"], lasts: 2.8, tick: 0.7, damage: 4, foeDamage: 0 },
  // A pool has a few sips for the whole party, and then it's empty.
  pool: { name: "Healing pool", shape: "circle", area: [66], body: 60, starts: ["always"], tick: 0.6, heal: 0.05, sips: 6 },
};
const hazardOrder = Object.keys(hazardKinds);
const mostHazards = 40; // webs and clouds stop appearing after this many, so phones stay fast
