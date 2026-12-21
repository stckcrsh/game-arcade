// ===== YOUR TEAM: every monster you own, and the ones you take with you =====
let myMonsters = []; // every monster you own, like { name: "Hopstump", level: 12 }. One of each kind.
let team = []; // which of myMonsters are on your team, by their number. team[0] is the leader.
let leader = null; // everything about the leader: name, level, hp, moves and model
let picked = 0; // the lit-up spot on the team menu. 0 to 6 are the team, 7 and up are the box.

// Find a kind of monster by its name, in the starters or the wild ones.
function findKind(name) {
  return starters.find((kind) => kind.name === name) || Object.values(wildMonsters).find((kind) => kind.name === name);
}

// The leader fights and follows you. "..." copies everything about its kind.
function updateLeader() {
  const mine = myMonsters[team[0]];
  leader = { ...findKind(mine.name), level: mine.level };
}

// Monsters you own that are NOT on the team wait in the box.
function boxList() {
  return myMonsters.map((mine, i) => i).filter((i) => !team.includes(i));
}

// Which monster is in this spot? undefined means the spot is empty.
function whoAt(spot) {
  return spot < 7 ? team[spot] : boxList()[spot - 7];
}

// All the spots that have a monster in them, in order.
function filledSpots() {
  const spots = team.map((who, i) => i);
  boxList().forEach((who, i) => spots.push(7 + i));
  return spots;
}

// You just caught one. This says where it went.
function addMonster(name, level) {
  const have = myMonsters.findIndex((mine) => mine.name === name);
  if (have >= 0) {
    if (level <= myMonsters[have].level) return "You already have a stronger one.";
    myMonsters[have].level = level; // keep the stronger one
    updateLeader();
    return "Your " + name + " is Lv " + level + " now!";
  }
  myMonsters.push({ name, level });
  if (team.length < teamSize) {
    team.push(myMonsters.length - 1);
    return name + " joined your team!";
  }
  return "Team is full, so it went to the box.";
}

// ===== THE TEAM MENU =====
function toggleTeam() {
  if (screen === "walk") screen = "team";
  else if (screen === "team") screen = "walk";
  picked = 0;
  messageTime = 0;
  touchSpot = null;
}

function makeLeader() {
  if (picked >= 7) return showMessage("Put it on your team first!");
  const [one] = team.splice(picked, 1); // take it out...
  team.unshift(one); // ...and put it at the front
  picked = 0;
  updateLeader();
  showMessage(leader.name + " is the leader now!");
  saveGame();
}

// Team to box, or box to team.
function moveMonster() {
  const who = whoAt(picked);
  if (who === undefined) return;
  const name = myMonsters[who].name;
  if (picked < 7) {
    if (team.length === 1) return showMessage("You need at least one on your team!");
    team.splice(picked, 1);
    showMessage(name + " went to the box.");
  } else {
    // This is the rule he asked for: only teamSize at a time.
    if (team.length >= teamSize) return showMessage("Team is full! Only " + teamSize + " at a time.");
    team.push(who);
    showMessage(name + " joined your team!");
  }
  if (whoAt(picked) === undefined) picked = 0;
  updateLeader();
  saveGame();
}

// Arrow keys light up the next or last monster. L and Enter do the buttons.
function teamKey(key) {
  const spots = filledSpots();
  const now = Math.max(0, spots.indexOf(picked));
  if (key === "ArrowRight" || key === "ArrowDown") picked = spots[(now + 1) % spots.length];
  if (key === "ArrowLeft" || key === "ArrowUp") picked = spots[(now - 1 + spots.length) % spots.length];
  if (key.toLowerCase() === "l") makeLeader();
  if (key === "Enter" || key === " ") moveMonster();
  if (key === "Escape") toggleTeam();
}

// The team is one row of 7 at the top. The box is two rows below it.
function slotBox(spot) {
  const width = 96;
  const gap = 16;
  if (spot < 7) return { x: gap + spot * (width + gap), y: 90, width, height: 120 };
  const column = (spot - 7) % 7;
  const row = Math.floor((spot - 7) / 7);
  return { x: gap + column * (width + gap), y: 250 + row * 96, width, height: 88 };
}

const leadButton = { x: 110, y: 446, width: 280, height: 46 };
const moveButton = { x: 410, y: 446, width: 280, height: 46 };

function isInside(spot, box) {
  return spot.x >= box.x && spot.x <= box.x + box.width && spot.y >= box.y && spot.y <= box.y + box.height;
}

function teamTap(spot) {
  if (isInside(spot, leadButton)) return makeLeader();
  if (isInside(spot, moveButton)) return moveMonster();
  filledSpots().forEach((s) => { if (isInside(spot, slotBox(s))) picked = s; });
}

function drawTeam() {
  // The monsters are 3D, so line them up with the flat cards.
  startFrame([0, 0, 20], [0, 0, 0], "#2d4a5e");
  const middle = toScreen(0, 0, 0);
  const scale = toScreen(1, 0, 0).x - middle.x; // flat pixels in one 3D step
  filledSpots().forEach((spot) => {
    const box = slotBox(spot);
    const x = (box.x + box.width / 2 - 400) / scale;
    const feet = -(box.y + box.height - 26 - middle.y) / scale;
    const kind = findKind(myMonsters[whoAt(spot)].name);
    drawMonster3D(kind, x, 0, Math.sin(worldTime + spot) * 0.5, spot < 7 ? 0.75 : 0.48, feet);
  });
  finishFrame();

  words("Your team", 400, 50, 30, "white");
  words("Team: " + team.length + " of " + teamSize + "   (the ⭐ leader fights)", 400, 80, 17, "#dfe8ef");
  words("Box: " + boxList().length + " waiting", 400, 242, 17, "#dfe8ef");
  for (let spot = 0; spot < 7 + boxList().length; spot++) {
    const box = slotBox(spot);
    const who = whoAt(spot);
    pen.fillStyle = "rgba(255,255,255,0.1)";
    pen.fillRect(box.x, box.y, box.width, box.height);
    pen.strokeStyle = spot === picked ? "#ffd166" : "rgba(255,255,255,0.35)";
    pen.lineWidth = spot === picked ? 4 : 2;
    pen.strokeRect(box.x, box.y, box.width, box.height);
    if (who === undefined) continue; // an empty team spot
    const mine = myMonsters[who];
    const center = box.x + box.width / 2;
    words((spot === 0 ? "⭐ " : "") + mine.name, center, box.y + box.height - 12, 13, "white");
    words("Lv " + mine.level, center, box.y + 16, 14, "#ffd166");
  }
  drawCard(leadButton, picked < 7 ? "#ffd166" : "#8a8f96");
  words("⭐ Make leader (L)", leadButton.x + 140, leadButton.y + 30, 19, "#222");
  drawCard(moveButton, "#9be28a");
  words(picked < 7 ? "📦 Send to box (Enter)" : "➕ Add to team (Enter)", moveButton.x + 140, moveButton.y + 30, 19, "#222");
}
