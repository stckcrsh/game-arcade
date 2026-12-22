// ===== JUMPING, PLATFORMS AND LAVA =====
// player.up is how high the creature is. 0 is standing on the floor or a platform.
// player.upSpeed is how fast it's going up (or down, if it's a minus number).
// Each frame, gravity pulls upSpeed down a little. That makes a jump curve.

const lavaWords = [
  "Lava bath. Nice and warm. Back to start.",
  "The lava says: ew, not you again.",
  "Swam in lava. Still alive. Ugh.",
  "Lava? More like hot chocolate.",
];

// Where a platform is right now. Moving platforms slide back and forth with sin.
function platformSpot(platform, time) {
  const move = platform.move;
  if (!move) return { x: platform.x, y: platform.y };
  const slide = Math.sin(time * move.speed);
  return { x: platform.x + (move.dx || 0) * slide, y: platform.y + (move.dy || 0) * slide };
}

// Which platform is under the creature's feet, or null if it's over lava.
function platformUnder(time) {
  const extra = 8; // a little extra, so you don't fall off when you're right at the edge
  return currentLevel().platforms.find((platform) => {
    const spot = platformSpot(platform, time);
    return Math.abs(player.x - spot.x) <= platform.w / 2 + extra &&
           Math.abs(player.y - spot.y) <= platform.h / 2 + extra;
  }) || null;
}

// Is there something to stand on here? Normal levels always have a floor.
function hasGround() {
  return !currentLevel().obby || platformUnder(clock) !== null;
}

// Each jump uses up one of your jumps. Landing gives them all back.
// That's how a double jump works: you get one extra jump in the air.
function jump() {
  if (player.jumpsLeft > 0) {
    player.upSpeed = jumpPower;
    player.onGround = false;
    player.jumpsLeft -= 1;
  }
}

// A moving platform carries you with it, like a boat.
function rideMovingPlatform(seconds) {
  if (!currentLevel().obby || !player.onGround) return;
  const platform = platformUnder(clock - seconds);
  if (!platform || !platform.move) return;
  const before = platformSpot(platform, clock - seconds);
  const after = platformSpot(platform, clock);
  player.x += after.x - before.x;
  player.y += after.y - before.y;
}

function updateJumping(seconds) {
  player.upSpeed -= gravity * seconds;
  player.up += player.upSpeed * seconds;

  // Land if there's ground under you and you came down onto it (not from below).
  if (hasGround() && player.up <= 0 && player.up > -0.5 && player.upSpeed <= 0) {
    player.up = 0;
    player.upSpeed = 0;
    player.onGround = true;
    player.jumpsLeft = jumpsInAir; // landed: get your jumps back
  } else {
    player.onGround = false;
  }

  // Fell in the lava! It doesn't hurt you, of course. Back to the start.
  if (player.up < -2.5) {
    say(lavaWords[Math.floor(Math.random() * lavaWords.length)]);
    putPlayerAtStart();
  }
}
