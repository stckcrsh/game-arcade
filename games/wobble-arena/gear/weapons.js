// ===== WEAPONS: every weapon is a list of numbers =====
// To make a new one, copy a weapon and give it a new id. Then add its id to a "weapons"
// list in settings.js so it can appear in a match. ARCHITECTURE.md shows an example.
//
//   windup    seconds of warning before it happens (longer = easier to dodge)
//   active    seconds the move can touch people
//   recover   seconds you are slow afterward
//   cooldown  seconds before you can do it again
//   reach     1 = as far as a punch goes      push  1 = as hard as a punch
//   help      turns you a little toward somebody in front of you
//   useWithin how close a robot wants an enemy before it uses this
const punchHelp = { reach: aimHelp.hitRange / punchReach, angle: aimHelp.hitAngle };

addWeapon({
  id: "fists", name: "Fists", icon: "👊", about: "Plain old bonks.",
  hit: { windup: combat.hitWindup, active: combat.hitSeconds, recover: 0, cooldown: combat.hitCooldown, hop: combat.hitLunge, help: punchHelp,
    aim: { shape: "cone", reach: 1, angle: combat.hitAngle }, useWithin: 1,
    effects: [{ do: "bonk", wobble: combat.hit.wobble, push: 1 }] },
  power: null,
});

addWeapon({
  id: "hammer", name: "War Hammer", icon: "🔨", about: "Slow, but sends people flying.",
  hit: { windup: 0.22, active: 0.1, recover: 0.2, cooldown: 0.75, hop: 100, help: { reach: 1.35, angle: 1.2 },
    aim: { shape: "cone", reach: 1.2, angle: 1.3 }, useWithin: 1.1,
    effects: [{ do: "bonk", wobble: 24, push: 1.65 }] },
  power: { name: "Ground Slam", windup: 0.35, active: 0.08, recover: 0.3, cooldown: 8,
    aim: { shape: "circle", reach: 1.6 }, useWithin: 1.3,
    effects: [{ do: "bonk", wobble: 32, push: 1.9 }] },
});

addWeapon({
  id: "daggers", name: "Twin Daggers", icon: "🗡️", about: "Super quick taps that build up wobble.",
  hit: { windup: 0.07, active: 0.07, recover: 0.05, cooldown: 0.28, hop: 60, help: { reach: 1, angle: 1.2 },
    aim: { shape: "cone", reach: 0.85, angle: 0.9 }, useWithin: 0.8,
    effects: [{ do: "bonk", wobble: 14, push: 0.6 }] },
  power: { name: "Lunge", windup: 0.12, active: 0.22, recover: 0.2, cooldown: 6, help: { reach: 2, angle: 0.8 },
    aim: { shape: "path" }, useWithin: 1.6,
    effects: [{ do: "zoom", reach: 1.7, seconds: 0.2 }, { do: "bonk", wobble: 20, push: 0.9, way: "forward" }] },
});

addWeapon({
  id: "shield", name: "Guardian Shield", icon: "🛡️", about: "Shove people away and protect your friends.",
  hit: { windup: 0.14, active: 0.09, recover: 0.12, cooldown: 0.5, hop: 150, help: punchHelp,
    aim: { shape: "cone", reach: 1, angle: 1 }, useWithin: 1,
    effects: [{ do: "bonk", wobble: 16, push: 1.35 }] },
  power: { name: "Bulwark", windup: 0.12, active: 0.05, recover: 0, cooldown: 9,
    aim: { shape: "none" }, useWithin: 1.6,
    // guard: 0.65 means only 65% of the wobble gets through
    effects: [{ do: "zone", look: "dome", reach: 1.4, seconds: 2, follows: true, guard: { wobble: 0.65, push: 0.55 } }] },
});

addWeapon({
  id: "staff", name: "Storm Staff", icon: "🪄", about: "Shoots gusts of wind from far away.",
  hit: { windup: 0.15, active: 0.05, recover: 0.15, cooldown: 0.6, help: { reach: 3, angle: 0.5 },
    aim: { shape: "none" }, useWithin: 2.6,
    effects: [{ do: "shoot", look: "gust", reach: 3, speed: 520, size: 14, effects: [{ do: "bonk", wobble: 16, push: 1, way: "forward" }] }] },
  power: { name: "Whirlwind", windup: 0.25, active: 0.05, recover: 0.2, cooldown: 9, help: { reach: 2.4, angle: 0.6 },
    aim: { shape: "none" }, useWithin: 2.2,
    effects: [{ do: "zone", look: "wind", ahead: 1.5, reach: 1.3, seconds: 2, every: 0.65, most: 3, effects: [{ do: "bonk", wobble: 8, push: 0.45 }] }] },
});

addWeapon({
  id: "gauntlet", name: "Grappling Gauntlet", icon: "🧤", about: "Pulls people and crates to you.",
  hit: { windup: 0.14, active: 0.05, recover: 0.2, cooldown: 0.6, help: { reach: 2.2, angle: 0.5 },
    aim: { shape: "none" }, useWithin: 2,
    effects: [{ do: "shoot", look: "claw", reach: 2.2, speed: 780, size: 12, props: true, effects: [{ do: "bonk", wobble: 16, push: 1.2, way: "in" }] }] },
  power: { name: "Magnetic Sweep", windup: 0.3, active: 0.08, recover: 0.25, cooldown: 10,
    aim: { shape: "circle", reach: 1.8, props: true, most: 3 }, useWithin: 1.6,
    effects: [{ do: "bonk", wobble: 18, push: 1.4, way: "in" }] },
});
