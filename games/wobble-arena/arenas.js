// ===== ARENAS: every map is just a list of numbers =====
// Boxes are { x, y, w, h } from the top-left corner. Everything else uses its middle.
// To make a new arena, copy one, change the numbers and give it a new name.
//   walls   solid boxes            pits     goo you fall into (you pop back soon)
//   gates   boxes that slide       rams     logs that shake, then BONK
//   springs pads that launch you   items    things to throw
//   spawns  where fighters start   (team arenas: teamSpawns, one list per team)
//   spots   special places a game mode needs
//   gearSpots  where weapons and relics appear. Two spots with the same pair start with
//              the same thing, so it's fair. gear: "hammer" makes it always that one.
const arenas = {
  gooGarden: {
    name: "Goo Garden", width: 1200, height: 720,
    floor: ["#7fcf8a", "#76c681"], edge: "#3f7f58",
    walls: [
      { x: 255, y: 185, w: 60, h: 100 }, { x: 885, y: 185, w: 60, h: 100 },
      { x: 255, y: 435, w: 60, h: 100 }, { x: 885, y: 435, w: 60, h: 100 },
    ],
    pits: [{ x: 470, y: 60, w: 260, h: 85 }, { x: 470, y: 575, w: 260, h: 85 }],
    gates: [
      { x: 410, y: 245, w: 28, h: 90, moveX: 0, moveY: 140, seconds: 6, start: 0 },
      { x: 762, y: 245, w: 28, h: 90, moveX: 0, moveY: 140, seconds: 6, start: 0.5 },
    ],
    rams: [
      { x: -110, y: 325, w: 130, h: 70, moveX: 170, moveY: 0, seconds: 7, start: 0 },
      { x: 1180, y: 325, w: 130, h: 70, moveX: -170, moveY: 0, seconds: 7, start: 0.5 },
    ],
    springs: [
      { x: 390, y: 95, dirX: 1, dirY: 0.12 }, { x: 810, y: 625, dirX: -1, dirY: -0.12 },
    ],
    items: [
      { kind: "crate", x: 370, y: 360 }, { kind: "crate", x: 830, y: 360 },
      { kind: "crate", x: 600, y: 200 }, { kind: "crate", x: 600, y: 520 },
      { kind: "barrel", x: 185, y: 235 }, { kind: "barrel", x: 1015, y: 485 },
    ],
    spawns: [{ x: 130, y: 110 }, { x: 1070, y: 610 }, { x: 1070, y: 110 }, { x: 130, y: 610 }],
    spots: { orb: { x: 600, y: 360 } },
    gearSpots: [
      { slot: "weapon", x: 225, y: 360, pair: "sides" }, { slot: "weapon", x: 975, y: 360, pair: "sides" },
      { slot: "weapon", x: 500, y: 200, pair: "middle" }, { slot: "weapon", x: 700, y: 520, pair: "middle" },
      { slot: "relic", x: 700, y: 200, pair: "relics" }, { slot: "relic", x: 500, y: 520, pair: "relics" },
    ],
  },

  goblinLane: {
    name: "Goblin Lane", width: 1800, height: 720,
    floor: ["#d9b77c", "#d2ae71"], edge: "#8a6237",
    walls: [
      // This broken fence splits the side path (top) from the main lane (bottom).
      { x: 330, y: 245, w: 310, h: 40 }, { x: 790, y: 245, w: 220, h: 40 }, { x: 1160, y: 245, w: 310, h: 40 },
      // Rocks in the lane
      { x: 520, y: 430, w: 64, h: 84 }, { x: 1216, y: 430, w: 64, h: 84 },
    ],
    pits: [{ x: 470, y: 630, w: 190, h: 90 }, { x: 1140, y: 630, w: 190, h: 90 }],
    gates: [{ x: 886, y: 0, w: 28, h: 110, moveX: 0, moveY: 130, seconds: 7, start: 0 }],
    rams: [],
    springs: [{ x: 300, y: 660, dirX: 1, dirY: -0.08 }, { x: 1500, y: 660, dirX: -1, dirY: -0.08 }],
    items: [
      { kind: "crate", x: 420, y: 360 }, { kind: "crate", x: 1380, y: 360 },
      { kind: "crate", x: 720, y: 130 }, { kind: "crate", x: 1080, y: 130 },
      { kind: "barrel", x: 720, y: 600 }, { kind: "barrel", x: 1080, y: 600 },
    ],
    spawns: [{ x: 200, y: 330 }, { x: 1600, y: 330 }, { x: 200, y: 560 }, { x: 1600, y: 560 }],
    teamSpawns: [[{ x: 200, y: 330 }, { x: 200, y: 560 }], [{ x: 1600, y: 330 }, { x: 1600, y: 560 }]],
    // goals[0] is Sun Team's own gate, so Moon Team delivers there.
    spots: {
      treasure: { x: 900, y: 450 },
      goals: [{ x: 0, y: 360, w: 105, h: 180 }, { x: 1695, y: 360, w: 105, h: 180 }],
    },
    gearSpots: [
      { slot: "weapon", x: 250, y: 140, pair: "home" }, { slot: "weapon", x: 1550, y: 140, pair: "home" },
      { slot: "weapon", x: 560, y: 130, pair: "path" }, { slot: "weapon", x: 1240, y: 130, pair: "path" },
      { slot: "relic", x: 400, y: 570, pair: "relics" }, { slot: "relic", x: 1400, y: 570, pair: "relics" },
      { slot: "relic", x: 900, y: 650 }, // only one, so both teams want it
    ],
  },

  playground: {
    name: "Playground", width: 1100, height: 660,
    floor: ["#9fb8e8", "#97b0e1"], edge: "#4b5f96",
    walls: [{ x: 520, y: 130, w: 60, h: 90 }],
    pits: [{ x: 420, y: 540, w: 260, h: 80 }],
    gates: [{ x: 760, y: 120, w: 28, h: 90, moveX: 0, moveY: 180, seconds: 6, start: 0 }],
    rams: [{ x: 1080, y: 295, w: 130, h: 70, moveX: -170, moveY: 0, seconds: 7, start: 0 }],
    springs: [{ x: 330, y: 580, dirX: 1, dirY: 0 }],
    items: [
      { kind: "crate", x: 330, y: 250 }, { kind: "crate", x: 330, y: 400 }, { kind: "crate", x: 700, y: 430 },
      { kind: "barrel", x: 550, y: 330 },
    ],
    spawns: [{ x: 150, y: 330 }, { x: 900, y: 330 }, { x: 550, y: 440 }, { x: 550, y: 70 }],
    spots: {},
    // One of everything to try. Taken gear comes back after a few seconds.
    gearSpots: [
      ...["hammer", "daggers", "shield", "staff", "gauntlet"].map((gear, i) => ({ gear, x: 130 + i * 78, y: 205 })),
      ...["boots", "anchor", "crystal", "ring"].map((gear, i) => ({ gear, x: 800 + i * 80, y: 60 })),
      ...["frost", "charm", "magnet", "belt"].map((gear, i) => ({ gear, x: 800 + i * 80, y: 600 })),
    ],
  },
};
