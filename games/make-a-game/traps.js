// ===== TRAPS: invisible surprises for the maze AND the platformer =====
// You only see traps while building. When you play, they're hidden!

// ===== TRAP SETTINGS: change these numbers and see what happens! =====
const trapTime = 4;          // how many seconds mud, dark and flipped controls last
const mazeSpinTime = 1.2;    // how long a spin trap spins you in the maze
const mazeSpinSpeed = 10;    // how fast it spins you
const mudSlowness = 0.35;    // in mud you move this much as fast (0.35 = about a third)

// Each kind of trap, and the picture the editor shows for it.
const trapPictures = {
  trap: "🕳️",        // hole: back to the start
  "trap-spin": "🌀", // spins you (maze) or swaps left and right (platformer)
  "trap-mud": "🟫",  // makes you slow
  "trap-zap": "✨",  // teleports you to a random spot
  "trap-dark": "🌑", // the lights go out
  // Portals work like traps, so they're invisible too!
  "portal-purple": "🟣", // takes you to a blue portal
  "portal-blue": "🔵",   // takes you to a purple portal
};

let trapTimers = { spin: 0, mud: 0, dark: 0 }; // seconds left for each trap that lasts a while
let lastTrapSquare = ""; // so a trap goes off once when you step on it, not every moment
let flashTime = 0;       // the screen glows for a moment when a trap goes off
let flashColor = "red";

function isTrap(thing) {
  return thing in trapPictures;
}

function resetTraps() {
  trapTimers = { spin: 0, mud: 0, dark: 0 };
  lastTrapSquare = "";
  flashTime = 0;
}

// Count down every trap timer a little bit each moment.
function tickTraps(seconds) {
  for (const name in trapTimers) trapTimers[name] = Math.max(0, trapTimers[name] - seconds);
  flashTime = Math.max(0, flashTime - seconds);
}

// Mud makes you slow. Everywhere else you move at full speed.
function trapSpeed() {
  return trapTimers.mud > 0 ? mudSlowness : 1;
}

// Call this with the square you're standing in.
function stepOnSquare(col, row) {
  const thing = thingAt(col, row);
  const spot = col + "," + row;
  if (!isTrap(thing)) { lastTrapSquare = ""; return; }
  if (spot === lastTrapSquare) return; // already went off
  lastTrapSquare = spot;
  springTrap(thing);
}

function springTrap(thing) {
  if (thing === "trap") {
    respawn();
    flash("red", "💥 A hole trap! Back to the start.");
  } else if (thing === "trap-spin") {
    if (gameType === "maze") {
      trapTimers.spin = mazeSpinTime;
      flash("purple", "🌀 Spin trap! Which way were you going?");
    } else {
      trapTimers.spin = trapTime;
      flash("purple", "🌀 Spin trap! Left and right are switched!");
    }
  } else if (thing === "trap-mud") {
    trapTimers.mud = trapTime;
    flash("saddlebrown", "🟫 Mud trap! You're so slow...");
  } else if (thing === "trap-zap") {
    teleportSomewhere();
    flash("white", "✨ Zap trap! Where are you now?");
  } else if (thing === "trap-dark") {
    trapTimers.dark = trapTime;
    flash("black", "🌑 Dark trap! Who turned off the lights?");
  } else if (thing === "portal-purple") {
    if (goThroughPortal("portal-blue")) flash("purple", "🟣 Whoosh! A hidden portal!");
  } else if (thing === "portal-blue") {
    if (goThroughPortal("portal-purple")) flash("blue", "🔵 Whoosh! A hidden portal!");
  }
}

// Find every portal of the other color, and come out of one of them.
// If there are none, nothing happens. Returns true if you went somewhere.
function goThroughPortal(otherColor) {
  const exits = [];
  level.grid.forEach((line, row) => line.forEach((thing, col) => {
    if (thing === otherColor) exits.push({ col, row });
  }));
  if (exits.length === 0) return false;
  const exit = exits[Math.floor(Math.random() * exits.length)];
  player.x = exit.col * tileSize + (tileSize - playerSize) / 2;
  player.y = exit.row * tileSize + (tileSize - playerSize) / 2;
  // Pretend we already stepped on the exit, so it doesn't send us right back.
  lastTrapSquare = exit.col + "," + exit.row;
  return true;
}

function flash(color, message) {
  flashColor = color;
  flashTime = 0.5;
  help.textContent = message;
}

// Pick random squares until we find an empty one, then put you there.
function teleportSomewhere() {
  for (let tries = 0; tries < 500; tries++) {
    const col = Math.floor(Math.random() * columns);
    const row = Math.floor(Math.random() * rows);
    if (level.grid[row][col] !== "") continue;
    player.x = col * tileSize + (tileSize - playerSize) / 2;
    player.y = row * tileSize + (tileSize - playerSize) / 2;
    player.speedY = 0;
    lastTrapSquare = col + "," + row;
    return;
  }
}

// Draw the dark and the flash on top of the game.
// centerX and centerY say where the little bit of light stays.
function drawTrapEffects(centerX, centerY) {
  if (trapTimers.dark > 0) {
    // A glow around you, with darkness everywhere else. It fades back in at the end.
    const glow = pen.createRadialGradient(centerX, centerY, 20, centerX, centerY, 110);
    glow.addColorStop(0, "rgba(0,0,0,0)");
    glow.addColorStop(1, "black");
    pen.globalAlpha = Math.min(1, trapTimers.dark);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.globalAlpha = 1;
  }
  if (flashTime > 0) {
    pen.globalAlpha = flashTime;
    pen.fillStyle = flashColor;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.globalAlpha = 1;
  }
}
