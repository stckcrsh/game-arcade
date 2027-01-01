// ===== THE OVERGROWN WILDS: the maps of the second place =====
// The same words as in rooms.js. "hedge" blocks stop walking and shots, like walls.
dungeons.wilds = {
  name: "Overgrown Wilds", icon: "🌳", about: "Sticky webs, spore clouds and mushrooms that go boom.", biome: "wilds", tier: 2, champion: "mossback", minion: "sporeling",
  tip: "Hit an orange mushroom to make it go boom. Then step back!",
  steps: [82, 78, 96, 100, 118, 118, 136, 172, 0],
  rooms: [
    {
      name: "Mossy Gate", look: "forest", w: 1300, h: 780, blocks: [[470, 150, 110, 80, "hedge"], [470, 560, 110, 80, "hedge"], [900, 350, 100, 80, "hedge"]],
      doors: [690, 910, 1140], stones: [250, 500, 750], chest: [680, 390],
      hazards: [["boomshroom", 740, 600], ["boomshroom", 1050, 250], ["web", 760, 240]],
    },
    {
      name: "Web Hollow", look: "glow", w: 1450, h: 820, blocks: [[400, 340, 120, 120, "hedge"], [820, 150, 90, 130, "hedge"], [820, 560, 90, 130, "hedge"]],
      doors: [640, 1030, 1250], stones: [660, 880, 1100], chest: [1000, 410], from: 1,
      hazards: [["web", 640, 590], ["web", 1050, 600], ["web", 1060, 250], ["boomshroom", 660, 260]],
    },
    {
      name: "Puffball Meadow", look: "bloom", w: 1400, h: 800, blocks: [[380, 150, 120, 90, "hedge"], [380, 560, 120, 90, "hedge"], [900, 350, 120, 100, "water"]],
      doors: [640, 860, 1200], stones: [330, 540, 750], chest: [700, 400], from: 1,
      hazards: [["puffshroom", 640, 250], ["puffshroom", 700, 590], ["puffshroom", 1140, 260], ["boomshroom", 1130, 600]],
    },
    {
      name: "Lily Pond", look: "pond", w: 1500, h: 840, blocks: [[420, 340, 180, 150, "water"], [820, 160, 170, 130, "water"], [820, 560, 170, 130, "water"], [1200, 180, 100, 80, "hedge"]],
      doors: [480, 700, 1100], stones: [720, 940, 1160], chest: [1050, 420], from: 1,
      hazards: [["pool", 690, 640], ["web", 690, 280], ["puffshroom", 1120, 640], ["boomshroom", 1130, 300]],
    },
    {
      name: "Boomshroom Ring", look: "glow", w: 1350, h: 820, blocks: [[620, 350, 110, 110, "hedge"]],
      doors: [430, 860, 1080], stones: [300, 510, 1010], chest: [880, 410], from: 2,
      hazards: [["boomshroom", 480, 250], ["boomshroom", 480, 580], ["boomshroom", 790, 240], ["boomshroom", 790, 600], ["boomshroom", 1090, 250], ["boomshroom", 1090, 590]],
    },
    {
      name: "The Root Maze", look: "forest", w: 1600, h: 840, blocks: [[380, 130, 90, 190, "hedge"], [380, 520, 90, 190, "hedge"], [780, 320, 90, 200, "hedge"], [1180, 130, 90, 190, "hedge"], [1180, 520, 90, 190, "hedge"]],
      doors: [620, 880, 1420], stones: [390, 590, 1030], chest: [1000, 420], from: 3,
      hazards: [["puffshroom", 620, 280], ["puffshroom", 1010, 580], ["web", 620, 600], ["web", 1020, 260], ["boomshroom", 1400, 600]],
    },
    {
      name: "Flower Falls", look: "bloom", w: 1700, h: 800, blocks: [[420, 330, 110, 130, "water"], [820, 140, 100, 100, "hedge"], [820, 550, 100, 100, "hedge"], [1240, 330, 130, 130, "water"]],
      doors: [560, 1080, 1320], stones: [680, 890, 1100], chest: [1100, 400], from: 4,
      hazards: [["pool", 680, 600], ["boomshroom", 700, 260], ["web", 1080, 600], ["puffshroom", 1140, 250], ["boomshroom", 1480, 600]],
    },
    {
      name: "Vine Temple", look: "heart", w: 1450, h: 840, blocks: [[420, 180, 90, 90, "wall"], [420, 570, 90, 90, "wall"], [930, 180, 90, 90, "wall"], [930, 570, 90, 90, "wall"]],
      doors: [610, 830, 1240], stones: [500, 720, 940], chest: [1150, 420], from: 3,
      hazards: [["puffshroom", 720, 270], ["puffshroom", 720, 580], ["boomshroom", 1180, 610], ["web", 1190, 260]],
    },
    { name: "Heart of the Wilds", look: "heart", w: 1400, h: 920, blocks: [[250, 150, 100, 80, "hedge"], [250, 690, 100, 80, "hedge"], [1090, 150, 100, 80, "hedge"], [1090, 690, 100, 80, "hedge"]], hazards: [["boomshroom", 620, 200], ["boomshroom", 620, 720], ["pool", 300, 460]], waves: [[["titan", 1]]] },
    { name: "The Sunny Clearing", look: "bloom", w: 1100, h: 660, safe: true, blocks: [], doors: [270, 550, 830], stones: [290, 550, 810], chest: [550, 330], stall: [410, 330] },
  ],
};
