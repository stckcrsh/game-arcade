// ===== WEAPONS: every weapon is a list of numbers =====
// To make a new one, copy a weapon and give it a new id. Then add its id to a "weapons"
// list in settings.js so it can appear in a match. ARCHITECTURE.md shows an example.
//
// hit is tapping ACTION, charged is holding ACTION (see charged.js), power is POWER.
// Every move goes: wind up, strike, recover. You can't start another move until it's over.
//   windup    seconds of warning before it happens (longer = easier to dodge)
//   active    seconds the move can touch people
//   recover   seconds you are stuck being slow afterward. Missing adds a bit more.
//   cooldown  seconds from the start until you can do it again
//   miss      how much longer you're stuck if you hit nobody (normally combat.missRecover)
//   pace      how fast you can walk during all that (1 = normal)
//   recoil    how hard you bounce back when it lands
//   reach     1 = as far as a punch goes      push  1 = as hard as a punch
//   help      turns you a little toward somebody almost in front of you
//   useWithin how close a robot wants an enemy before it uses this
const punchHelp = { reach: aimHelp.hitRange / punchReach, angle: aimHelp.hitAngle };

addWeapon({
  id: "fists", name: "Fists", icon: "👊", about: "Plain old bonks.", charged: "shove",
  hit: { windup: 0.18, active: 0.06, recover: 0.24, cooldown: 0.48, pace: 0.7, recoil: 50, help: punchHelp,
    aim: { shape: "cone", reach: 1, angle: combat.hitAngle }, useWithin: 1,
    effects: [{ do: "bonk", wobble: combat.hit.wobble, push: 1 }] },
  power: null,
});

addWeapon({
  id: "hammer", name: "War Hammer", icon: "🔨", about: "Slow, but sends people flying.", charged: "faultLine",
  hit: { windup: 0.32, active: 0.08, recover: 0.38, miss: 0.4, cooldown: 0.78, pace: 0.6, help: { reach: 1.35, angle: aimHelp.hitAngle },
    aim: { shape: "cone", reach: 1.2, angle: 1.1 }, useWithin: 1.1,
    effects: [{ do: "bonk", wobble: 28, push: 1.65 }] },
  power: { name: "Ground Slam", windup: 0.4, active: 0.08, recover: 0.4, cooldown: 8, pace: 0.4,
    aim: { shape: "circle", reach: 1.6 }, useWithin: 1.3,
    // topple: knocks over somebody who is already very wobbly
    effects: [{ do: "bonk", wobble: 32, push: 1.9, topple: true }] },
});

addWeapon({
  id: "daggers", name: "Twin Daggers", icon: "🗡️", about: "Super quick, but you have to get close.", charged: "shadowStep",
  hit: { windup: 0.1, active: 0.05, recover: 0.17, cooldown: 0.32, pace: 0.75, recoil: 90, help: { reach: 1, angle: aimHelp.hitAngle },
    aim: { shape: "cone", reach: 0.85, angle: 0.75 }, useWithin: 0.8,
    effects: [{ do: "bonk", wobble: 13, push: 0.65 }] },
  power: { name: "Lunge", windup: 0.18, active: 0.22, recover: 0.3, cooldown: 6, pace: 0.6, help: { reach: 2, angle: aimHelp.hitAngle },
    aim: { shape: "path" }, useWithin: 1.6,
    effects: [{ do: "zoom", reach: 1.7, seconds: 0.2 }, { do: "bonk", wobble: 20, push: 1, way: "forward" }] },
});

addWeapon({
  id: "shield", name: "Guardian Shield", icon: "🛡️", about: "Shove people away and protect your friends.", charged: "brace",
  hit: { windup: 0.18, active: 0.07, recover: 0.27, cooldown: 0.52, pace: 0.65, help: punchHelp,
    aim: { shape: "cone", reach: 1, angle: 0.95 }, useWithin: 1,
    effects: [{ do: "bonk", wobble: 14, push: 1.35 }] },
  power: { name: "Bulwark", windup: 0.12, active: 0.05, recover: 0.1, cooldown: 9, pace: 0.7,
    aim: { shape: "none" }, useWithin: 1.6,
    // guard: 0.65 means only 65% of the wobble gets through
    effects: [{ do: "zone", look: "dome", reach: 1.4, seconds: 2, follows: true, guard: { wobble: 0.65, push: 0.55 } }] },
});

addWeapon({
  id: "staff", name: "Storm Staff", icon: "🪄", about: "Shoots gusts of wind from far away.", charged: "windRune",
  hit: { windup: 0.2, active: 0.05, recover: 0.3, cooldown: 0.65, pace: 0.65, help: { reach: 3, angle: 0.3 },
    aim: { shape: "none" }, useWithin: 2.6,
    effects: [{ do: "shoot", look: "gust", reach: 3, speed: 560, size: 14, effects: [{ do: "bonk", wobble: 14, push: 1, way: "forward" }] }] },
  power: { name: "Whirlwind", windup: 0.25, active: 0.05, recover: 0.25, cooldown: 9, pace: 0.6, help: { reach: 2.4, angle: aimHelp.hitAngle },
    aim: { shape: "none" }, useWithin: 2.2,
    effects: [{ do: "zone", look: "wind", ahead: 1.5, reach: 1.3, seconds: 2, every: 0.65, most: 3, effects: [{ do: "bonk", wobble: 8, push: 0.45 }] }] },
});

addWeapon({
  id: "gauntlet", name: "Grappling Gauntlet", icon: "🧤", about: "Pulls people and crates to you.", charged: "grappleTo",
  hit: { windup: 0.22, active: 0.06, recover: 0.35, cooldown: 0.65, pace: 0.65, help: { reach: 2.2, angle: 0.3 },
    aim: { shape: "none" }, useWithin: 2,
    effects: [{ do: "shoot", look: "claw", reach: 2.2, speed: 780, size: 12, props: true, effects: [{ do: "bonk", wobble: 16, push: 1.2, way: "in" }] }] },
  power: { name: "Magnetic Sweep", windup: 0.35, active: 0.08, recover: 0.35, cooldown: 10, pace: 0.5,
    aim: { shape: "circle", reach: 1.8, props: true, most: 3 }, useWithin: 1.6,
    effects: [{ do: "bonk", wobble: 18, push: 1.4, way: "in" }] },
});
