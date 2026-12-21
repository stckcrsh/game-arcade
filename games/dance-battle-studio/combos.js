// ===== COMBO SETTINGS: change these numbers and see what happens! =====
const comboWindow = 0.2;     // seconds: press two moves this close together to make a combo
const comboKickPoints = 3;   // a combo with a kick in it gets this many times the points from a tree
const comboTime = 1.2;       // seconds a combo lasts (a bit longer than one move)

// ===== THE COMBOS =====
// Every two tricks make a combo, so 12 tricks make 66 combos!
// The legs come from one trick and the arms from the other, and both tricks move the body.

// Words for combo names: [first word, last word]. "robot" + "moonwalk" = "ROBO SLIDE".
// legs: the trick with the bigger number gives the combo its legs.
const comboParts = {
  kick:      { words: ["Kicking", "Kick"],         legs: 3 },
  spin:      { words: ["Spinning", "Spin"],        legs: 1 },
  jump:      { words: ["Flying", "Jump"],          legs: 2 },
  disco:     { words: ["Disco", "Fever"],          legs: 0 },
  moonwalk:  { words: ["Moon", "Slide"],           legs: 3 },
  robot:     { words: ["Robo", "Bot"],             legs: 0 },
  wave:      { words: ["Wavy", "Wave"],            legs: 0 },
  floss:     { words: ["Flossy", "Floss"],         legs: 0 },
  split:     { words: ["Splitting", "Split"],      legs: 3 },
  cartwheel: { words: ["Wheely", "Wheel"],         legs: 2 },
  backflip:  { words: ["Flipping", "Flip"],        legs: 2 },
  headspin:  { words: ["Upside-Down", "Headspin"], legs: 2 },
};

// The first 6 combos keep the names they already had.
const specialComboNames = {
  "kick+spin": "TORNADO KICK", "kick+jump": "FLYING KICK", "kick+disco": "DISCO KICK",
  "spin+jump": "SPIN JUMP", "spin+disco": "DISCO SPIN", "jump+disco": "SUPERSTAR",
};

function makeCombo(a, b) {
  // a comes before b in the list of tricks. The newer trick (b) gives the first word.
  const partA = comboParts[a] || { words: [a, a], legs: 0 };
  const partB = comboParts[b] || { words: [b, b], legs: 0 };
  const name = specialComboNames[a + "+" + b] || (partB.words[0] + " " + partA.words[1]).toUpperCase();
  const legsFromA = partA.legs >= partB.legs;
  return {
    moves: [a, b],
    name,
    legs: legsFromA ? a : b,
    arms: legsFromA ? b : a,
    lift: [a, b].includes("jump"),   // used by the flat drawings
    spin: [a, b].includes("spin"),
  };
}

const combos = [];
allTricks.forEach((first, i) => {
  allTricks.slice(i + 1).forEach((second) => combos.push(makeCombo(first.name, second.name)));
});
const foundCombos = []; // names of the combos you have done at least once

let lastMoveName = null; // the move pressed just before this one
let lastMoveTime = 0;    // when it was pressed

// Was a different move pressed just a moment ago? Then these two make a combo.
function checkCombo(name) {
  const now = performance.now() / 1000; // in seconds
  let found = null;
  if (lastMoveName !== null && lastMoveName !== name && now - lastMoveTime < comboWindow) {
    found = combos.find((combo) => combo.moves.includes(lastMoveName) && combo.moves.includes(name));
    lastMoveName = null; // used up, so a third key doesn't make another combo
  } else {
    lastMoveName = name;
    lastMoveTime = now;
  }
  return found || null;
}

function doCombo(combo) {
  player.kickTimer = 0;
  player.move = combo;
  player.moveTimer = comboTime;
  player.moveLength = comboTime;
  addPopup("⚡ " + combo.name + "! ⚡", player.x, groundY - 175, "rainbow", 30);
  if (!foundCombos.includes(combo.name)) {
    foundCombos.push(combo.name);
    addPopup("NEW COMBO! " + foundCombos.length + " / " + combos.length, player.x, groundY - 215, "gold", 22);
  }

  // Combos with a kick in them shake the trees extra hard.
  if (scene !== "outside" || !combo.moves.includes("kick")) return;
  for (const tree of trees) {
    if (Math.abs(tree.x - player.x) < 80) {
      tree.shake = 0.5;
      const earned = pointsPerKick * comboKickPoints;
      points += earned;
      addPopup("+" + earned, tree.x, groundY - 150, "gold");
    }
  }
}
