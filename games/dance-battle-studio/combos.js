// ===== COMBO SETTINGS: change these numbers and see what happens! =====
const comboWindow = 0.2;     // seconds: press two moves this close together to make a combo
const comboKickPoints = 3;   // a combo with a kick in it gets this many times the points from a tree
const comboTime = 1;         // seconds a combo lasts (a bit longer than one move)

// ===== THE COMBOS =====
// Each combo mixes two moves: "legs" says which move the legs do, "arms" which move the arms do.
// lift: true makes her go up like a jump. spin: true makes her turn around like a spin.
const combos = [
  { moves: ["kick", "spin"],  name: "TORNADO KICK", legs: "kick",  arms: "spin",  spin: true },
  { moves: ["kick", "jump"],  name: "FLYING KICK",  legs: "kick",  arms: "jump",  lift: true },
  { moves: ["kick", "disco"], name: "DISCO KICK",   legs: "kick",  arms: "disco" },
  { moves: ["spin", "jump"],  name: "SPIN JUMP",    legs: "jump",  arms: "spin",  spin: true, lift: true },
  { moves: ["spin", "disco"], name: "DISCO SPIN",   legs: "spin",  arms: "disco", spin: true },
  { moves: ["jump", "disco"], name: "SUPERSTAR",    legs: "jump",  arms: "disco", lift: true },
];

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
  addPopup(combo.name + "!", player.x, groundY - 170, "gold");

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
