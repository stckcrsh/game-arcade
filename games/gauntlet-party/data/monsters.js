// ===== MONSTERS: one row of numbers for each kind =====
// Every attack paints the floor first. "windup" is how long you have to step away.
//
// Most new monsters use the "mover" brain. It does the attacks in "moves" in order, so you can
// learn them. Each attack is a row of numbers, and these words change what it does:
//   at: start when a hero is this close       recover: how long it rests after (hit it now!)
//   shape: circle, cone or line               ahead: put the circle this far in front
//   rush: run along the line this fast        bonk: rest this long if it runs into a wall
//   shot: shoot along the lines               fan: one line for each of these turns
//   throws: throw this many                   leaves: leave this hazard behind (data/hazards.js)
//   leap: jump to where the hero stood        push: how far it knocks you away
//   aim: the warning follows you first, for this part of the windup (0.3 is the first third), and then it locks
//   stops: what a stun does to it. "tired" means it has to rest, "keep" means it can't be stopped once it's locked
//   danger: what kind of attack it is. Kinds take turns (tune.danger in settings.js):
//     small (nothing written): a few at a time      big: smashes and bombs      shove: pushes you away
//     sticky: slows you down                         cloud: leaves a cloud behind
// And for the whole monster: "keep" is how far away it likes to stand, "turn" is how fast it can
// turn around, "big" ones take turns with other giants, "soft" means hits hurt it more while it rests.
//
// Three ways to be protected (engine/defenses.js, and tune.defenses in settings.js). Never two for one monster:
//   armor: a second bar that has to crack first      shield: stops hits from the front
//   cast.bubble: blows bubbles around its friends
//
// "group" says how much attention it needs: a minion is easy and comes in crowds, a specialist has one
// trick you should know, an elite is a strong one with more tricks, and a boss is the big one at the end.
// "roles" are its jobs in the team. It can have more than one.
const monsters = {
  dummy: { name: "Scarecrow", group: "practice", roles: [], brain: "still", radius: 24, health: 60, speed: 0, xp: 0, heavy: 1 },
  goblin: {
    name: "Goblin", group: "minion", roles: ["melee"], brain: "melee", radius: 19, health: 34, speed: 128, xp: 6, coins: 2,
    attack: { shape: "cone", reach: 80, angle: 0.75, windup: 0.72, aim: 0.25, recover: 0.9, wait: 0.7, damage: 12, startAt: 58 },
  },
  shieldbearer: {
    name: "Shieldbearer", group: "specialist", roles: ["melee", "defender"], brain: "melee", radius: 23, health: 62, speed: 88, xp: 10, coins: 3, shield: true, heavy: 0.6, turn: 2.6,
    bash: { danger: "shove", shape: "cone", reach: 104, angle: 0.5, windup: 0.95, recover: 1.5, wait: 1, damage: 12, startAt: 68, push: 520 }, // every third time
    attack: { shape: "cone", reach: 86, angle: 0.6, windup: 0.8, recover: 1.3, wait: 1, damage: 16, startAt: 68 },
  },
  bomber: {
    name: "Bomber", group: "specialist", roles: ["ranged"], brain: "bomber", radius: 19, health: 28, speed: 112, xp: 9, coins: 3,
    attack: { danger: "big", shape: "circle", radius: 88, windup: 1.35, throws: 1, recover: 0.8, wait: 2.3, damage: 18, startAt: 380, tooClose: 190 },
  },
  shaman: {
    name: "Shaman", group: "specialist", roles: ["support", "summoner"], brain: "shaman", radius: 20, health: 48, speed: 98, xp: 14, coins: 5,
    cast: { windup: 1.5, recover: 1, wait: 6.5, summon: "imp", count: 2, heal: 14, healReach: 230, tooClose: 240 },
  },
  imp: {
    name: "Imp", group: "minion", roles: ["melee"], brain: "melee", radius: 14, health: 14, speed: 155, xp: 1, coins: 0,
    attack: { shape: "cone", reach: 56, angle: 0.7, windup: 0.55, recover: 0.8, wait: 0.7, damage: 7, startAt: 44 },
  },
  slime: {
    name: "Slime", group: "minion", roles: ["melee"], brain: "melee", radius: 27, health: 52, speed: 78, xp: 6, coins: 2, splits: ["blob", 2],
    attack: { shape: "circle", radius: 66, windup: 0.75, recover: 1, wait: 0.9, damage: 12, startAt: 42, hop: true },
  },
  blob: {
    name: "Blob", group: "minion", roles: ["melee"], brain: "melee", radius: 16, health: 15, speed: 122, xp: 2, coins: 1,
    attack: { shape: "circle", radius: 44, windup: 0.6, recover: 0.8, wait: 0.8, damage: 7, startAt: 24, hop: true },
  },
  mudwhump: {
    name: "King Mudwhump", group: "boss", roles: ["bruiser", "summoner"], brain: "boss", radius: 62, health: 1900, speed: 62, xp: 120, coins: 40, heavy: 0, boss: true,
    slam: { danger: "big", shape: "cone", reach: 300, angle: 0.55, windup: 1.25, recover: 2.1, damage: 30 },
    whump: { danger: "big", shape: "circle", radius: 215, windup: 1.55, recover: 2.3, damage: 28 },
    mud: { danger: "big", shape: "circle", radius: 82, windup: 1.35, recover: 1, damage: 18 },
    callEvery: 15, calls: "goblin", callCount: 2, dizzy: 1.5, // hits do this much more while it is dizzy
  },
  // Only in Elite rooms. It does its three moves in order, so you can learn them.
  champion: {
    name: "Goblin Champion", group: "elite", roles: ["melee", "bruiser"], brain: "mover", radius: 34, health: 230, speed: 92, xp: 30, coins: 12, heavy: 0.15, elite: true,
    moves: ["sweep", "leap", "sweep", "bombs"],
    sweep: { danger: "big", shape: "cone", reach: 125, angle: 1.05, windup: 0.85, recover: 1, wait: 0.5, damage: 18, at: 80 },
    leap: { danger: "big", shape: "circle", radius: 105, windup: 1.05, recover: 1.4, wait: 0.6, damage: 20, hop: true, leap: true, at: 420 },
    bombs: { danger: "big", shape: "circle", radius: 78, windup: 1.3, recover: 1.1, wait: 0.9, damage: 16, throws: 3, at: 420 },
  },

  // A Magic Chest with teeth. It only fights a party that picked the risky chest.
  mimic: {
    name: "Mimic", group: "elite", roles: ["bruiser"], brain: "mover", radius: 34, health: 340, speed: 96, xp: 30, coins: 12, heavy: 0.15, elite: true, soft: 1.3,
    moves: ["chomp", "hop", "tongue"],
    chomp: { danger: "big", shape: "cone", reach: 118, angle: 0.95, windup: 0.95, recover: 1.2, wait: 0.5, damage: 18, at: 76 },
    hop: { danger: "big", shape: "circle", radius: 100, windup: 1.1, recover: 1.4, wait: 0.6, damage: 18, hop: true, leap: true, at: 420 },
    tongue: { danger: "shove", shape: "line", reach: 330, half: 24, windup: 1.15, recover: 1.5, wait: 0.6, damage: 16, push: 260, at: 270 },
  },

  // ----- The Forgotten Crypt -----
  archer: {
    name: "Bone Archer", group: "specialist", roles: ["ranged"], brain: "mover", radius: 19, health: 40, speed: 104, xp: 9, coins: 3, keep: 250, moves: ["shoot"],
    shoot: { shape: "line", reach: 460, half: 10, windup: 1.05, aim: 0.5, recover: 0.9, wait: 1.3, damage: 13, shot: "bone", speed: 470, at: 390 },
  },
  boar: {
    name: "Rumble Boar", group: "specialist", roles: ["melee", "hunter"], brain: "mover", radius: 25, health: 76, speed: 92, xp: 12, coins: 4, heavy: 0.5, keep: 190, soft: 1.3, moves: ["rush"],
    rush: { danger: "shove", shape: "line", reach: 470, half: 25, windup: 1.1, aim: 0.45, stops: "tired", rush: 640, recover: 1.5, bonk: 2.3, wait: 0.8, damage: 17, push: 420, at: 330 },
  },
  brute: {
    name: "Stone Brute", group: "specialist", roles: ["melee", "bruiser"], brain: "mover", radius: 34, health: 110, armor: { part: 0.6 }, speed: 60, xp: 20, coins: 6, heavy: 0.15, big: true, soft: 1.4, moves: ["smash", "smash", "sweep"],
    smash: { danger: "big", shape: "circle", radius: 94, ahead: 74, windup: 1.35, aim: 0.3, stops: "tired", recover: 1.7, wait: 0.5, damage: 24, thud: true, at: 82 },
    sweep: { danger: "big", shape: "cone", reach: 118, angle: 1.25, windup: 1.15, aim: 0.25, stops: "tired", recover: 1.4, wait: 0.5, damage: 18, at: 70 },
  },

  // ----- The Overgrown Wilds -----
  spider: {
    name: "Web Spider", group: "specialist", roles: ["controller", "hunter"], brain: "mover", radius: 22, health: 60, speed: 116, xp: 11, coins: 3, keep: 190, moves: ["web", "lunge"],
    web: { danger: "sticky", shape: "circle", radius: 80, windup: 1, recover: 0.7, wait: 0.6, damage: 0, throws: 1, leaves: "web", at: 330 },
    lunge: { danger: "big", shape: "circle", radius: 60, windup: 1.1, aim: 0.2, recover: 1.5, wait: 1, damage: 16, hop: true, leap: true, at: 250 },
  },
  sporeling: {
    name: "Sporeling", group: "minion", roles: ["controller"], brain: "mover", radius: 17, health: 40, speed: 104, xp: 7, coins: 2, immune: true, moves: ["puff"],
    puff: { danger: "cloud", shape: "circle", radius: 84, windup: 1.1, recover: 1.3, wait: 1.4, damage: 9, leaves: "cloud", at: 42 },
  },
  treant: {
    name: "Ancient Treant", group: "specialist", roles: ["melee", "bruiser"], brain: "mover", radius: 36, health: 195, speed: 48, xp: 22, coins: 7, heavy: 0.05, big: true, soft: 1.5, immune: true, moves: ["sweep", "roots", "sweep"],
    sweep: { danger: "big", shape: "cone", reach: 132, angle: 1.35, windup: 1.4, recover: 1.9, wait: 0.5, damage: 25, thud: true, at: 92 },
    roots: { danger: "big", shape: "line", reach: 340, half: 30, windup: 1.3, recover: 1.7, wait: 0.5, damage: 21, thud: true, at: 260 },
  },
  thornArcher: {
    name: "Thorn Archer", group: "specialist", roles: ["ranged"], brain: "mover", radius: 19, health: 46, speed: 108, xp: 10, coins: 3, keep: 240, immune: true, moves: ["spread"],
    spread: { shape: "line", reach: 400, half: 9, fan: [-0.3, 0, 0.3], windup: 1.05, recover: 1, wait: 1.5, damage: 13, shot: "thorn", speed: 410, at: 330 },
  },
  // Blows a bubble around two friends. Pop the bubbles, bop the Shaman first, or lure its friends too far away.
  briar: {
    name: "Briar Shaman", group: "specialist", roles: ["support"], brain: "enchanter", radius: 20, health: 50, speed: 98, xp: 13, coins: 5, immune: true,
    cast: { windup: 1.2, recover: 0.8, wait: 4.5, links: 2, reach: 290, bubble: { part: 0.4 }, tooClose: 230 },
    attack: { danger: "big", shape: "circle", radius: 66, windup: 1.3, recover: 0.9, wait: 1.8, damage: 11, throws: 1 }, // only when nobody is left to protect
  },
  mossback: {
    name: "Mossback", group: "elite", roles: ["bruiser", "hunter"], brain: "mover", radius: 38, health: 260, speed: 84, xp: 30, coins: 12, heavy: 0.1, elite: true, big: true, soft: 1.3, immune: true, moves: ["rush", "stomp", "rush"],
    rush: { danger: "shove", shape: "line", reach: 620, half: 38, windup: 1.15, rush: 700, recover: 1.4, bonk: 2.4, wait: 0.5, damage: 23, push: 480, at: 420 },
    stomp: { danger: "big", shape: "circle", radius: 128, windup: 1.2, recover: 1.5, wait: 0.5, damage: 20, thud: true, at: 80 },
  },
  // Learns a new trick each time it gets weaker: first arms and roots, then spores, then all of it.
  titan: {
    name: "Rootbound Titan", group: "boss", roles: ["bruiser", "controller", "summoner"], brain: "mover", radius: 64, health: 2350, speed: 40, xp: 150, coins: 50, heavy: 0, boss: true, immune: true, dizzy: 1.5,
    phases: [[1, ["sweep", "roots"]], [0.68, ["spores", "sweep", "roots"]], [0.36, ["bigRoots", "spores", "sweep"]]],
    sweep: { danger: "big", shape: "cone", reach: 225, angle: 1.15, windup: 1.45, recover: 2, wait: 0.5, damage: 30, at: 190 },
    roots: { danger: "big", shape: "line", reach: 900, half: 32, fan: [-0.62, 0, 0.62], windup: 1.5, recover: 1.9, wait: 0.5, damage: 25, at: 620 },
    bigRoots: { danger: "big", shape: "line", reach: 900, half: 32, fan: [-2.51, -1.88, -1.26, -0.63, 0, 0.63, 1.26, 1.88, 2.51, 3.14], windup: 1.7, recover: 2.2, wait: 0.5, damage: 25, at: 620 },
    spores: { danger: "cloud", shape: "circle", radius: 84, windup: 1.4, recover: 1.5, wait: 0.7, damage: 14, throws: 1, each: true, leaves: "cloud", at: 700 },
    callEvery: 19, calls: "sporeling", callCount: 1.4,
  },

  // ----- The training grounds in town. They stand (or run) there and never hit back -----
  target: { name: "Scarecrow", group: "practice", roles: [], brain: "still", radius: 24, health: 260, speed: 0, xp: 0, heavy: 0 },
  runner: { name: "Running Scarecrow", group: "practice", roles: [], brain: "pacer", radius: 24, health: 200, speed: 95, xp: 0, heavy: 0 },
};
const monsterOrder = Object.keys(monsters);
const monsterGroups = ["minion", "specialist", "elite", "generator", "boss", "practice"]; // a generator makes more monsters. We don't have one yet
const monsterRoles = ["melee", "ranged", "bruiser", "defender", "support", "controller", "hunter", "summoner"];
const dangerKinds = ["small", "big", "shove", "sticky", "cloud"];
// All the attacks of one monster, like { smash: {...}, sweep: {...} }. Everything with a shape is an attack.
const attacksOf = (kind) => Object.fromEntries(Object.entries(monsters[kind]).filter(([, a]) => a && a.shape));
