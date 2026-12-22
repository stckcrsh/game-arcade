// ===== THE HOLES: draw your own courses here! =====
//
// Each character in "map" is one tile:
//   0 1 2    flat ground. A bigger number is higher up.
//   ^ v < >  a ramp. It points UPHILL and climbs one step.
//   .        nothing there! The ball falls in the water.
//
// Places are written as x (across) and y (down), and counting starts at 0.
// So the top-left tile is x: 0, y: 0.
//
// fence: true puts a little fence around the edge.
//
// Portals come in pairs. Two portals with the same link letter ("A", "B", "C" or "D")
// are partners: roll into one and you pop out of the other.

const holes = [
  {
    name: "Jelly Jam",
    fence: true,
    map: [
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 6 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "jelly", x: 2, y: 3 },
      { type: "jelly", x: 0, y: 2 },
      { type: "jelly", x: 4, y: 2 },
    ],
  },
  {
    name: "Noodle Hill",
    fence: true,
    map: [
      "11111",
      "11111",
      "11111",
      "11111",
      ".^^^.",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 7 },
    cup: { x: 3, y: 0 },
    things: [
      { type: "noodle", x: 2, y: 2 },
    ],
  },
  {
    name: "Chicken Crossing",
    fence: true, // try false for a super hard version!
    map: [
      "2222222",
      "2222222",
      ".^^^^^.",
      "1111111",
      "1111111",
      "1111111",
      ".0^^^0.",
      "0000000",
      "0000000",
    ],
    start: { x: 3, y: 8 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "chicken", x: 3, y: 4, walk: 2.5 },
      { type: "jelly", x: 5, y: 0 },
    ],
  },
  {
    name: "Noodle Party",
    fence: true,
    // A pond in the middle. Go left or right, past a spinning noodle.
    map: [
      "00000",
      "00000",
      "0...0",
      "0...0",
      "0...0",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 6 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "noodle", x: 0, y: 3 },
      { type: "noodle", x: 4, y: 3 },
      { type: "jelly", x: 2, y: 1 },
    ],
  },
  {
    name: "Hopper Islands",
    fence: true, // the fence stops rolling shots, so you have to Hop over the water!
    map: [
      "00000",
      "00000",
      ".....",
      "00000",
      "00000",
      ".....",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 7 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "jelly", x: 0, y: 3 },
      { type: "jelly", x: 4, y: 4 },
    ],
  },
  {
    name: "Chicken Stairs",
    fence: true,
    map: [
      "2222222",
      "2222222",
      "..^^^..",
      "1111111",
      "1111111",
      "1111111",
      "^^...^^",
      "0000000",
      "0000000",
      "0000000",
    ],
    start: { x: 3, y: 9 },
    cup: { x: 3, y: 0 },
    things: [
      { type: "chicken", x: 3, y: 4, walk: 2.5 },
      { type: "jelly", x: 1, y: 1 },
      { type: "jelly", x: 5, y: 1 },
    ],
  },
  {
    name: "Zig Zag Snake",
    fence: true, // the long way is safe, but a Hop over the water is a shortcut!
    map: [
      "0000000",
      "......0",
      "0000000",
      "0......",
      "0000000",
    ],
    start: { x: 6, y: 4 },
    cup: { x: 0, y: 0 },
    things: [
      { type: "chicken", x: 3, y: 2, walk: 2.5 },
      { type: "jelly", x: 0, y: 4 },
      { type: "jelly", x: 6, y: 2 },
    ],
  },
  {
    name: "Roller Coaster",
    fence: true,
    // Two big bumps. v and ^ ramps next to a 1 make a hill to roll over.
    map: [
      "00000",
      "00000",
      "vvvvv",
      "11111",
      "^^^^^",
      "00000",
      "vvvvv",
      "11111",
      "^^^^^",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 10 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "jelly", x: 2, y: 7 },
      { type: "chicken", x: 2, y: 5, walk: 1.8 },
      { type: "noodle", x: 2, y: 3 },
    ],
  },
  {
    name: "Sky Tower",
    fence: true,
    // A skinny ramp climbs up to the cup at the very top.
    map: [
      "33333",
      "..^..",
      "..^..",
      "11111",
      "^^.^^",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 6 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "jelly", x: 0, y: 0 },
      { type: "jelly", x: 4, y: 0 },
      { type: "noodle", x: 2, y: 3 },
    ],
  },
  {
    name: "Portal Panic",
    fence: true,
    // The cup is across the lake. One portal pair takes you there... the other is a trick!
    map: [
      "00000",
      "00000",
      "00000",
      ".....",
      ".....",
      ".....",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 8 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "portal", x: 0, y: 6, link: "A" },
      { type: "portal", x: 4, y: 2, link: "A" },
      { type: "portal", x: 4, y: 6, link: "B" },
      { type: "portal", x: 0, y: 8, link: "B" },
      { type: "jelly", x: 2, y: 1 },
    ],
  },
];
