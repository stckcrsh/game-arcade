// =====================================================================
//  MUSHROOM LINKS - PLAYTEST SETTINGS
//  Everything you might want to change while testing lives in this file.
//  Change something, save, and refresh the page. If you make a typo,
//  the page will show a red message telling you where.
// =====================================================================

const christmas = true; // 🎄 snow, a Santa hat, lights on the mushrooms and a green flag! Set to false after Christmas

const CONFIG = {

  // ---------------------------------------------------------------
  //  TIMING AND TEST SWITCHES
  // ---------------------------------------------------------------
  rules: {
    rollSeconds: 0.8,          // how long a roll "tumbles" before you can use it (real dice take time too)
    stepSeconds: 0.12,         // how long the golfer takes to walk one hex (just animation)
    ballHexesPerSecond: 9,     // how fast the ball flies across the board
    clockRunsDuringShot: false,// false = the clock pauses while the ball flies (like the SHOT! freeze)

    powerTrickyInterchangeable: true, // true = Power and Tricky dice fit ANY flight slot (club letters are just a guide)
    allowSkillStacking: false, // true = two Skill dice may change the same flight die
    keepDiceWhenSwitchingClub: true, // true = banked dice move to the new club if they fit
    golferCanUsePipes: true,   // true = walking onto a pipe takes the golfer to the matching pipe

    flipBlocksEveryShot: true, // flip blocks switch raised/lowered after every shot
    itemRespawnShots: 3,       // item boxes come back after this many more shots (0 = never)

    showShotPreview: true,     // draw where the shot will go before you hit it
    showReachable: true,       // dot the hexes you can walk to with your MOVE dice
    showCoordinates: false,    // write "col,row" on every hex (handy when editing maps)
  },

  // ---------------------------------------------------------------
  //  YOUR DICE
  //  The 7 dice you roll. Use the names from diceTypes below.
  //  Rules default: 3 Power, 2 Tricky, 2 Skill.
  // ---------------------------------------------------------------
  dicePool: ["P1", "P1", "P1", "T1", "T1", "S1", "S1"],

  // ---------------------------------------------------------------
  //  DICE FACES
  //  kind: P = Power, T = Tricky, S = Skill
  //  faces: six faces separated by spaces. Each face is a number,
  //  then letters for icons:  M = MOVE   C = coin   * = star
  //  For Skill dice the number means "plus or minus" (you can write ±2 or 2).
  //  Every die should have exactly one M face.
  // ---------------------------------------------------------------
  diceTypes: {
    // Playtest 2: Power and Tricky faces are 1 lower than the V2 rules (never below 0).
    // The V2 originals are in the comment at the end of each line, to switch back.
    P1: { name: "Standard Power",    kind: "P", faces: "0M 1 1C 2 2* 3" },   // V2: 1M 2 2C 3 3* 4
    P2: { name: "Heavy Power",       kind: "P", faces: "0M 1 2C 3 3* 4" },   // V2: 1M 2 3C 4 4* 5
    P3: { name: "Consistent Power",  kind: "P", faces: "1M 1C 1 2 2* 2" },   // V2: 2M 2C 2 3 3* 3
    P4: { name: "Lucky Power",       kind: "P", faces: "0C 1C 1* 2M 2* 3" }, // V2: 1C 2C 2* 3M 3* 4

    T1: { name: "Standard Tricky",   kind: "T", faces: "0C 0M 0* 0 1 1C" },  // V2: 0C 1M 1* 1 2 2C
    T2: { name: "Wide Tricky",       kind: "T", faces: "0M 0 0C 1 1* 2" },   // V2: 0M 1 1C 2 2* 3
    T3: { name: "Consistent Tricky", kind: "T", faces: "0M 0C 0* 1 1 1C" },  // V2: 1M 1C 1* 2 2 2C
    T4: { name: "Lucky Tricky",      kind: "T", faces: "0* 0C 0* 0M 1C 1" }, // V2: 0* 1C 1* 1M 2C 2

    S1: { name: "Standard Skill",    kind: "S", faces: "0* ±1M ±1C ±1 ±2 ±2*" },
    S2: { name: "Precision Skill",   kind: "S", faces: "±1M ±1C ±1 ±2 ±2* ±2" },
    S3: { name: "Expert Skill",      kind: "S", faces: "0M ±1 ±1C ±2 ±2* ±3" },
    S4: { name: "Lucky Skill",       kind: "S", faces: "0* ±1C ±1* ±1M ±2C ±2" },
  },

  // ---------------------------------------------------------------
  //  CLUBS
  //  flight: the slots, read left to right. P, T, or P/T (accepts either).
  //  skill: how many optional Skill slots.
  //  skillCanChange: which flight dice a Skill die may change ("P T" or "P").
  //  loft: "ground" (rolls), "medium", or "high" (clears giant mushrooms).
  //  minValue / maxValue: every flight value must end up in this range.
  //  ability: { name, stars, effect } - effect "ghost" = ignore blockers in flight.
  //  enabled: false hides the club from your bag.
  // ---------------------------------------------------------------
  clubs: [
    { name: "Basic Driver",     loft: "medium", flight: "P P P",   skill: 0, note: "Maximum straight-line distance." },
    { name: "Precision Driver", loft: "medium", flight: "P P P",   skill: 1, skillCanChange: "P", note: "Skill can change any one Power die." },
    { name: "Standard Iron",    loft: "medium", flight: "P T P",   skill: 1, note: "Curves in the middle of the shot." },
    { name: "Tricky Iron",      loft: "medium", flight: "T P T",   skill: 2, note: "Two separate curves." },
    { name: "Hybrid",           loft: "medium", flight: "P P/T P", skill: 1, note: "Middle slot takes Power or Tricky." },
    { name: "Wedge",            loft: "high",   flight: "P T",     skill: 1, note: "Flies over giant mushrooms. Short and flexible." },
    { name: "Putter",           loft: "ground", flight: "P",       skill: 1, minValue: 1, maxValue: 3, note: "Rolls straight, 1 to 3 hexes. Skill can fix the number." },

    // Special clubs (the freeze and blast ones only matter with other players, so they are left out of solo).
    { name: "Ghost Wedge",      loft: "high",   flight: "T P",     skill: 1, enabled: false,
      ability: { name: "Ghost flight", stars: 1, effect: "ghost" }, note: "Spend 1 star: fly through blockers." },
  ],

  // ---------------------------------------------------------------
  //  MAP TILES - one letter per hex in the hole maps below.
  //  walkCost: MOVE icons needed to step onto it (null = golfer can't enter).
  //  blocks: which lofts can't fly through it.
  //  hazard: ball landing (or rolling) here goes back to where it was hit from.
  //  noLanding: ball can't stop here; it drops back along its path.
  //  onLand: { slide: 2 } keeps going in its last direction,
  //          { bounce: 2 } keeps going in the original aim direction.
  // ---------------------------------------------------------------
  tiles: {
    ".": { name: "Fairway",        color: "#7cc95a", walkCost: 1 },
    ",": { name: "Rough",          color: "#4e9a3c", walkCost: 1 },
    "m": { name: "Mud",            color: "#8a6a45", walkCost: 1 },
    ":": { name: "Sand",           color: "#e6cf8e", walkCost: 2 },
    "t": { name: "Tee",            color: "#b5e39a", walkCost: 1 },
    "S": { name: "Tee (ball start)",   color: "#b5e39a", walkCost: 1, ballStart: true },
    "P": { name: "Tee (golfer start)", color: "#b5e39a", walkCost: 1, golferStart: true },
    "g": { name: "Green",          color: "#a6ec7c", walkCost: 1 },
    "H": { name: "Hole",           color: "#a6ec7c", walkCost: 1, hole: true },
    "~": { name: "Pond",           color: "#4aa3df", walkCost: null, hazard: true },
    "^": { name: "Lava",           color: "#f08a3c", walkCost: null, hazard: true },
    "*": { name: "Ice",            color: "#cdeefa", walkCost: 1, onLand: { slide: 2 } },
    "T": { name: "Giant mushroom", color: "#4e9a3c", walkCost: null, blocks: ["ground", "medium"], noLanding: true },
    "o": { name: "Bounce cap",     color: "#7cc95a", walkCost: 1, onLand: { bounce: 2 } },
    "?": { name: "Item box",       color: "#7cc95a", walkCost: 1, item: { coins: 1 } },
    "B": { name: "Flip block (starts up)",   color: "#9aa3a8", flipBlock: true, startsRaised: true },
    "b": { name: "Flip block (starts down)", color: "#9aa3a8", flipBlock: true, startsRaised: false },
    // Any digit 1-9 is a pipe. The two pipes with the same digit are a pair.
    "pipe": { name: "Pipe",        color: "#7cc95a", walkCost: 1, pipe: true },
    // "#" or a space = no hex there.
  },

  // How flip blocks act in each state.
  flipBlock: {
    raised:  { walkCost: 1,    blocks: ["medium", "high"] },           // ground balls roll under
    lowered: { walkCost: null, blocks: ["ground", "medium", "high"], noLanding: true },
  },

  // Arrows placed on top of tiles (see "arrows" in each hole).
  wind:  { push: 1 },  // flying ball that passes over gets pushed this many hexes along the arrow
  boost: { push: 1 },  // ball that lands here moves this many hexes along the arrow

  // ---------------------------------------------------------------
  //  THE HOLES
  //  Hexes are "flat-top". Every odd column (1, 3, 5...) sits half a hex lower.
  //  Columns count from 0 on the left, rows from 0 at the top.
  //  Straight up the screen is N. The six directions: N NE SE S SW NW.
  //  Put an S where the ball starts and a P where the golfer starts (next to it).
  // ---------------------------------------------------------------
  holes: [
    {
      name: "Toadstool Meadow",
      map: [
        "#####,,,,,#",
        "####,,ggg,,",
        "###,,ggHgg,",
        "##,,,ggggg,",
        "#,,T,,ggg,,",
        "#,,...,,,T,",
        ",,.....?.,,",
        ",,T..TT..,,",
        ",,......,,#",
        ",,..::...,#",
        ",,..::..T,#",
        ",,.....,,##",
        ",tSt..,,###",
        ",tPt,,,####",
        "#,,,,######",
      ],
      arrows: [],
    },
    {
      name: "Spore Lake",
      map: [
        "#,,,,,,,,,#",
        ",,gggg,,,,,",
        ",ggHgg,,T,,",
        ",,gggg,..,,",
        ",,,gg,,..T,",
        ",T....1...,",
        ",,~~~~~~~,,",
        ",~~~~~~~~~,",
        ",,~~~~~~~,,",
        ",,..***..,,",
        ",T.**1**.T,",
        ",,..***..,,",
        "#,.......,#",
        "#,,.tSt.,,#",
        "##,,tPt,,##",
      ],
      arrows: [
        { type: "wind", col: 8, row: 4, dir: "NW" },
      ],
    },
    {
      name: "Ember Grotto",
      map: [
        "#,,,,,,,,,#",
        ",,,gggg,,,,",
        ",,gggHgg,,,",
        ",,,ggggg,,,",
        ",B,..b..,B,",
        ",^^.....^^,",
        ",^^^.o.^^^,",
        ",,^.....^,,",
        ",,...T...,,",
        ",,.......,,",
        ",^^..?..^^,",
        ",^^^...^^^,",
        "#,,.....,,#",
        "#,,.tSt.,,#",
        "##,,tPt,,##",
      ],
      arrows: [
        { type: "wind",  col: 2, row: 9, dir: "NE" },
        { type: "boost", col: 8, row: 8, dir: "N" },
      ],
    },
  ],

  // ---------------------------------------------------------------
  //  LOOKS
  // ---------------------------------------------------------------
  look: {
    hexSize: 26,             // pixels from the center of a hex to a corner
    golferColor: "#d94a3d",
    ballColor: "#ffffff",
  },
};
