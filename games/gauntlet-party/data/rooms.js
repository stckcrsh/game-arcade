// ===== ROOMS: the maps =====
// Heroes come in on the left and leave on the right. Blocks are [x, y, width, height, kind].
// Walls and crates stop walking and shots. Water only stops walking.
// Waves are lists of [monster, how many for one player].
const dungeons = {
  yard: {
    name: "Training Yard", yard: true,
    rooms: [{ name: "Training Yard", look: "grass", w: 1200, h: 760, blocks: [[540, 130, 90, 70, "crate"], [560, 560, 130, 60, "crate"], [860, 330, 70, 110, "wall"]], waves: [] }],
  },
};
