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
//
// Fans blow wind the way "dir" points (^ v < >, like ramps), for "reach" tiles.
// Fans can even float over water. Slime is a sticky puddle that slows the ball down.
// Also: mushroom, trampoline, apple, sock, pumpkin, duck (put it on water, it swims
// side to side like a chicken walks), beartrap and fries.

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
      { type: "duck", x: 2, y: 2, walk: 1.5 }, // fall on a duck and it flips you to land
      { type: "duck", x: 2, y: 5, walk: 1.5 },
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
  {
    name: "Slime Time",
    fence: true,
    // A band of slime blocks the middle. Blast through it, or take the portal around it.
    map: [
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 8 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "slime", x: 1, y: 4 },
      { type: "slime", x: 2, y: 4 },
      { type: "slime", x: 3, y: 4 },
      { type: "slime", x: 2, y: 2 },
      { type: "portal", x: 4, y: 7, link: "A" },
      { type: "portal", x: 0, y: 2, link: "A" },
      { type: "jelly", x: 0, y: 4 },
      { type: "jelly", x: 4, y: 4 },
    ],
  },
  {
    name: "Windy Bridge",
    fence: false, // no fence! The wind can blow you right off the bridge.
    map: [
      "0000000",
      "0000000",
      "...0...",
      "...0...",
      "...0...",
      "0000000",
      "0000000",
    ],
    start: { x: 3, y: 6 },
    cup: { x: 3, y: 0 },
    things: [
      { type: "fan", x: 0, y: 3, dir: ">", reach: 6 },
      { type: "apple", x: 3, y: 3 }, // grab it in the wind for 1 shot back!
      { type: "portal", x: 6, y: 6, link: "A" },
      { type: "portal", x: 6, y: 1, link: "A" },
      { type: "slime", x: 5, y: 1 },
    ],
  },
  {
    name: "Portal Maze",
    fence: true,
    // Four islands. Only portals (or a brave Hop) get you from one to the next.
    map: [
      "000.000",
      "000.000",
      "000.000",
      ".......",
      "000.000",
      "000.000",
      "000.000",
    ],
    start: { x: 1, y: 5 },
    cup: { x: 5, y: 0 },
    things: [
      { type: "portal", x: 2, y: 5, link: "A" }, // bottom left to bottom right
      { type: "portal", x: 4, y: 5, link: "A" },
      { type: "portal", x: 5, y: 4, link: "B" }, // bottom right to top left
      { type: "portal", x: 1, y: 2, link: "B" },
      { type: "portal", x: 2, y: 1, link: "C" }, // top left to top right
      { type: "portal", x: 4, y: 2, link: "C" },
      { type: "portal", x: 6, y: 6, link: "D" }, // a trick! back to the start
      { type: "portal", x: 0, y: 6, link: "D" },
    ],
  },
  {
    name: "Fan Club",
    fence: true,
    // Two fans blow opposite ways. Ride the wind or fight it!
    map: [
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 8 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "fan", x: 0, y: 6, dir: ">", reach: 4 },
      { type: "fan", x: 4, y: 3, dir: "<", reach: 4 },
      { type: "sock", x: 2, y: 5 }, // PEE-YOO!
      { type: "slime", x: 2, y: 1 },
      { type: "portal", x: 0, y: 8, link: "A" },
      { type: "portal", x: 4, y: 1, link: "A" },
    ],
  },
  {
    name: "Slime Slide",
    fence: true,
    map: [
      "22222",
      "22222",
      "^^^^^",
      "11111",
      "11111",
      "^^^^^",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 8 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "slime", x: 1, y: 4 },
      { type: "slime", x: 3, y: 4 },
      { type: "slime", x: 2, y: 6 },
      { type: "portal", x: 0, y: 8, link: "A" },
      { type: "portal", x: 4, y: 3, link: "A" },
      { type: "chicken", x: 2, y: 1, walk: 1.5 },
    ],
  },
  {
    name: "Wind Tunnel",
    fence: true,
    // A fan behind the cup blows right at you. Hit it hard!
    map: [
      "000",
      "000",
      "000",
      "000",
      "000",
      "000",
      "000",
      "000",
      "000",
      "000",
      "000",
    ],
    start: { x: 1, y: 10 },
    cup: { x: 1, y: 1 },
    things: [
      { type: "fan", x: 1, y: 0, dir: "v", reach: 6 },
      { type: "slime", x: 1, y: 6 },
      { type: "portal", x: 0, y: 9, link: "A" },
      { type: "portal", x: 2, y: 4, link: "A" },
    ],
  },
  {
    name: "Teleport Tower",
    fence: true,
    // Each floor is too tall to roll up. Find the portal to the next floor!
    map: [
      "33333",
      "33333",
      ".....",
      "11111",
      "11111",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 6 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "portal", x: 0, y: 6, link: "A" }, // ground floor to the middle
      { type: "portal", x: 4, y: 4, link: "A" },
      { type: "portal", x: 0, y: 3, link: "B" }, // middle to the top
      { type: "portal", x: 4, y: 1, link: "B" },
      { type: "portal", x: 4, y: 6, link: "C" }, // a trick! middle back to the ground
      { type: "portal", x: 2, y: 3, link: "C" },
      { type: "slime", x: 1, y: 1 },
      { type: "jelly", x: 3, y: 0 },
    ],
  },
  {
    name: "Grand Finale",
    fence: true,
    // Everything at once!
    map: [
      "1111111",
      "1111111",
      "..^^^..",
      "0000000",
      "0000000",
      "000.000",
      "000.000",
      "0000000",
      "0000000",
    ],
    start: { x: 3, y: 8 },
    cup: { x: 3, y: 0 },
    things: [
      { type: "fan", x: 6, y: 4, dir: "<", reach: 6 },
      { type: "fries", x: 3, y: 7 },
      { type: "beartrap", x: 5, y: 3 },
      { type: "pumpkin", x: 1, y: 3 },
      { type: "apple", x: 0, y: 0 },
      { type: "slime", x: 3, y: 3 },
      { type: "noodle", x: 1, y: 6 },
      { type: "jelly", x: 5, y: 6 },
      { type: "chicken", x: 3, y: 1, walk: 2 },
      { type: "portal", x: 0, y: 8, link: "A" },
      { type: "portal", x: 6, y: 1, link: "A" },
      { type: "portal", x: 6, y: 8, link: "B" }, // a trick! into the slime
      { type: "portal", x: 3, y: 4, link: "B" },
    ],
  },
];

// ===== PRACTICE HOLES: the tutorial! =====
// These teach new players how to golf. "sign" is the big screen before the hole,
// and "tip" is the little reminder at the bottom while you aim.
const practiceHoles = [
  {
    name: "Practice 1: Roll",
    sign: { icon: "👆", words: "Drag back anywhere, like pulling a slingshot. Pull far for a strong shot. Let go to hit!<br>On a keyboard: arrows aim, space hits." },
    tip: "Drag back, then let go! Get it in the cup.",
    fence: true,
    map: [
      "000",
      "000",
      "000",
      "000",
      "000",
    ],
    start: { x: 1, y: 4 },
    cup: { x: 1, y: 0 },
    things: [],
  },
  {
    name: "Practice 2: Hop",
    sign: { icon: "🦘", words: "Water ahead! A rolling ball bonks the fence.<br>Tap the <b>Shot</b> button (or press H) to switch to <b>Hop</b>, then jump over!" },
    tip: "Tap the Shot button to pick Hop, then jump the water!",
    fence: true,
    map: [
      "000",
      "000",
      "...",
      "000",
      "000",
    ],
    start: { x: 1, y: 4 },
    cup: { x: 1, y: 0 },
    things: [],
  },
  {
    name: "Practice 3: Goofy Stuff",
    sign: { icon: "🍮", words: "Silly things are everywhere! A jelly bounces your ball away.<br>Go around it, or bounce off it if you're sneaky." },
    tip: "Watch out for the jelly!",
    fence: true,
    map: [
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
      "00000",
    ],
    start: { x: 2, y: 5 },
    cup: { x: 2, y: 0 },
    things: [
      { type: "jelly", x: 2, y: 2 },
    ],
  },
];
