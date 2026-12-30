// ===== THE TOWN: where the party meets between adventures =====
// It's a room like any other, so walking and drawing work the same way. The rules are in engine/town.js.
// Nothing here can hurt anybody, and the practice targets give no XP and no treasure.
//   gate: where everybody stands to open the World Map     arrive: where heroes appear
//   clear: keep wall decorations away from here            paths: stone paths [x, y, width, height]
//   yard: the training grounds                             targets: scarecrows that stand still
//   runner: [from x, to x, y] for the scarecrow that runs
dungeons.town = {
  name: "Biscuit Hollow", icon: "🏡", town: true,
  rooms: [
    {
      name: "Biscuit Hollow", look: "town", w: 1240, h: 760, waves: [],
      blocks: [[88, 0, 164, 186, "house"], [346, 0, 108, 112, "house"], [968, 0, 164, 186, "house"], [562, 408, 116, 58, "house"], [130, 540, 250, 130, "water"]],
      gate: [620, 92], arrive: [620, 245], clear: [170, 400, 620, 840, 1050],
      paths: [[584, 0, 72, 400], [140, 205, 960, 66], [500, 372, 240, 132], [620, 440, 180, 64]],
      yard: { x: 760, y: 470, w: 420, h: 262 }, targets: [[850, 575], [1010, 560], [1090, 590]], runner: [840, 1100, 680], score: [970, 494],
    },
  ],
};
// Walk up to one of these and a card opens. "x, y" is where you stand, and "reach" is how close.
const townSpots = {
  smith: { name: "Blacksmith", icon: "🔨", color: "#ff9a4d", about: "Make your gear stronger, or take it apart.", button: "Go in", x: 170, y: 238, reach: 74, top: 28 },
  board: { name: "Adventure Board", icon: "🗺️", color: "#ffe14a", about: "Look at the World Map, and invite friends.", button: "Look", x: 400, y: 168, reach: 66, top: -18 },
  shop: { name: "Boo's Shop", icon: "🛒", color: "#5ecbff", about: "Buy new gear, or sell old gear.", button: "Go in", x: 1050, y: 238, reach: 74, top: 28 },
};
