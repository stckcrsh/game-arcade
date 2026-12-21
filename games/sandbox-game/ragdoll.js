// ===== RAGDOLL: people go floppy and fly when something big hits them =====
// A ragdoll goes through three stages:
//   "flying"     tumbling through the air, arms and legs waving
//   "lying"      flat on the ground for a moment
//   "getting up" rolling back onto their feet, then they're fine!
// The settings (ragdollBounce, lieDownTime) are at the top of game.js.

const ouches = ["Waaah!", "Whoaaa!", "Aaaah!", "Wheee!", "Not again!"];
const allGood = ["I'm OK!", "I'm fine!", "Again! Again!", "That was fun!", "My hat!"];

// holder is a walker or the player. vx, vy, vz is how fast they get thrown.
function startRagdoll(holder, vx, vy, vz) {
  let body;
  if (holder === player) {
    body = player;
    hurtPlayer(Math.min(40, 4 + Math.hypot(vx, vy, vz) * 1.2)); // the harder you get thrown, the more it hurts
  } else {
    // A walker becomes a physics body (a ball) for as long as they fly.
    body = holder.body || makeBody(holder.x, 0.5, holder.z, 0.45, 1);
    body.isRagdoll = true;
    holder.body = body;
    holder.saying = pickWith(Math.random, ouches);
    holder.sayTime = 1.4;
    holder.comingBack = null;
  }
  body.vx = vx;
  body.vy = Math.max(body.vy, vy);
  body.vz = vz;
  body.y += 0.1; // lift off the ground a tiny bit, so they really fly
  const flip = Math.random() < 0.5 ? -1 : 1;
  holder.rag = {
    stage: "flying", timer: 0,
    tumbleX: holder.rag ? holder.rag.tumbleX : 0,
    tumbleZ: holder.rag ? holder.rag.tumbleZ : 0,
    spinX: flip * (6 + Math.random() * 6),  // how fast they flip head over heels
    spinZ: (Math.random() - 0.5) * 8,       // and how fast they cartwheel sideways
  };
}

// Turn an angle into the same angle between -PI and PI.
function tidyAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function updateRagdoll(holder, seconds) {
  const rag = holder.rag;
  const body = holder === player ? player : holder.body;
  if (holder !== player) {
    moveBody(body, seconds, ragdollBounce); // the player moves in physicsStep instead
    holder.x = body.x;
    holder.z = body.z;
    holder.hopHeight = Math.max(0, body.y - 0.5); // so their speech bubble flies with them
  }
  rag.timer += seconds;

  if (body.onGround) {
    const rub = Math.max(0, 1 - 3 * seconds); // sliding along the ground slows you down
    body.vx *= rub;
    body.vz *= rub;
    rag.spinX *= Math.max(0, 1 - 8 * seconds);
    rag.spinZ *= Math.max(0, 1 - 8 * seconds);
  }
  rag.tumbleX += rag.spinX * seconds;
  rag.tumbleZ += rag.spinZ * seconds;

  const settle = Math.min(1, 6 * seconds);
  if (rag.stage === "flying") {
    if (body.onGround && Math.hypot(body.vx, body.vz) < 1 && rag.timer > 0.3) { rag.stage = "lying"; rag.timer = 0; }
  } else if (rag.stage === "lying") {
    // Flop flat: face up or face down, whichever is closer.
    const x = tidyAngle(rag.tumbleX);
    rag.tumbleX = x + ((x < 0 ? -Math.PI / 2 : Math.PI / 2) - x) * settle;
    rag.tumbleZ = tidyAngle(rag.tumbleZ) * (1 - settle);
    if (rag.timer > lieDownTime) { rag.stage = "getting up"; rag.timer = 0; }
  } else { // getting up: roll back to standing
    rag.tumbleX = tidyAngle(rag.tumbleX) * (1 - settle * 0.7);
    rag.tumbleZ = tidyAngle(rag.tumbleZ) * (1 - settle * 0.7);
    if (rag.timer > 0.9) finishRagdoll(holder, body);
  }
}

function finishRagdoll(holder, body) {
  holder.rag = null;
  if (holder === player) return;
  // Back to walking. Find the nearest spot on the sidewalk path and walk back to it.
  holder.cell = cellAt(body.x, body.z) || holder.cell;
  holder.spot = nearestPathSpot(holder.cell, body.x, body.z);
  holder.comingBack = { x: body.x, z: body.z, part: 0 };
  holder.x = body.x;
  holder.z = body.z;
  holder.body = null;
  holder.hopHeight = 0;
  holder.hopSpeed = 0;
  holder.saying = pickWith(Math.random, allGood);
  holder.sayTime = 1.8;
}

// The sidewalk path is a square. Find how far round the square the closest point is.
function nearestPathSpot(cell, x, z) {
  const h = walkPath, rx = keepBetween(x - cell.x, -h, h), rz = keepBetween(z - cell.z, -h, h);
  if (rz <= -Math.abs(rx)) return rx + h;          // the side nearest -z
  if (rx >= Math.abs(rz)) return 2 * h + rz + h;   // the side nearest +x
  if (rz >= Math.abs(rx)) return 4 * h - rx + h;   // the side nearest +z
  return 6 * h - rz + h;                           // the side nearest -x
}

function updateRagdolls(seconds) {
  for (const w of walkers) if (w.rag) updateRagdoll(w, seconds);
  if (player.rag) updateRagdoll(player, seconds);
}

// Work out the drawing pose for a ragdoll.
// The body is spun around its middle, and the middle is lower when lying flat.
function ragdollPose(holder, body, size, time, closeUp) {
  const rag = holder.rag;
  const lying = Math.abs(Math.sin(rag.tumbleX));
  const middle = body.y - body.r + 0.9 * size - 0.6 * size * lying;
  return {
    x: body.x, feet: middle - 0.9 * size, z: body.z,
    turn: holder === player ? player.turn : holder.drawTurn, walk: 0, run: 0,
    onGround: true, time, blinkOffset: 0, closeUp,
    ragdoll: true, tumbleX: rag.tumbleX, tumbleZ: rag.tumbleZ,
    flop: rag.stage === "flying" ? 1 : rag.stage === "lying" ? 0.08 : 0.3,
    surprised: rag.stage === "flying",
  };
}
