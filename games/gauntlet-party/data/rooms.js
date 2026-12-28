// ===== ROOMS: the maps =====
// Heroes come in on the left and leave on the right. Blocks are [x, y, width, height, kind].
// Walls and crates stop walking and shots. Water only stops walking.
// Waves are lists of [monster, how many for one player]. Bigger parties get more.
const dungeons = {
  yard: {
    name: "Training Yard", yard: true,
    rooms: [{ name: "Training Yard", look: "grass", w: 1200, h: 760, blocks: [[540, 130, 90, 70, "crate"], [560, 560, 130, 60, "crate"], [860, 330, 70, 110, "wall"]], waves: [] }],
  },
  ambush: {
    name: "Goblin Ambush", icon: "⚔️", about: "One big fight. About 3 minutes.",
    rooms: [
      {
        name: "The Clearing", look: "grass", w: 1400, h: 860, blocks: [[420, 210, 110, 70, "crate"], [420, 580, 110, 70, "crate"], [850, 370, 80, 130, "wall"], [1080, 170, 90, 70, "crate"], [1080, 630, 90, 70, "crate"]],
        waves: [[["goblin", 3]], [["goblin", 2], ["slime", 1]], [["shieldbearer", 1], ["goblin", 2]], [["bomber", 1], ["goblin", 3]], [["shaman", 1], ["shieldbearer", 1], ["goblin", 2]]],
      },
    ],
  },
};
const adventures = ["ambush"]; // the ones you can pick at camp
