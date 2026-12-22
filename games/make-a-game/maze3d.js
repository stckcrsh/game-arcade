// ===== 3D MAZE: walk inside the maze you built =====
// This uses "raycasting": for every thin strip of the screen we shoot an
// invisible line (a ray) out from your eyes until it hits a wall.
// Close wall = short ray = tall strip. Far wall = long ray = short strip.

// ===== 3D SETTINGS: change these numbers and see what happens! =====
const turnSpeed = 2.5;        // how fast you turn left and right
const fieldOfView = 1.15;     // how wide you can see (bigger = more fish-eye)
const stripWidth = 4;         // how thin each screen strip is (smaller = sharper but slower)
const ceilingColor = "#2a2350";
const mazeFloorColor = "#8a7a5a";
const mazeJumpPower = 2.6;    // how hard you jump in the maze
const mazeGravity = 9;        // how fast you come back down

let trapFlash = 0; // the screen glows red for a moment after a trap gets you

// Where you are, measured in grid squares (not pixels), from the middle of your box.
function eyeSpot() {
  return {
    x: (player.x + playerSize / 2) / tileSize,
    y: (player.y + playerSize / 2) / tileSize,
  };
}

function isSolid(thing) {
  return thing === "wall" || thing === "block";
}

// Shoot one ray and find how far away the wall is, and which side we hit.
// It hops from grid line to grid line, so it never misses a wall.
function castRay(angle) {
  const eye = eyeSpot();
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  let col = Math.floor(eye.x);
  let row = Math.floor(eye.y);
  const stepCol = dirX < 0 ? -1 : 1;
  const stepRow = dirY < 0 ? -1 : 1;
  // How far the ray goes to cross one whole square sideways or up-down.
  const crossX = Math.abs(1 / dirX);
  const crossY = Math.abs(1 / dirY);
  // How far until the ray crosses its first grid line each way.
  let nextX = (dirX < 0 ? eye.x - col : col + 1 - eye.x) * crossX;
  let nextY = (dirY < 0 ? eye.y - row : row + 1 - eye.y) * crossY;

  for (let hop = 0; hop < 100; hop++) {
    let side;
    if (nextX < nextY) { col += stepCol; nextX += crossX; side = "x"; }
    else { row += stepRow; nextY += crossY; side = "y"; }
    if (isSolid(thingAt(col, row))) {
      const distance = side === "x" ? nextX - crossX : nextY - crossY;
      return { distance, side };
    }
  }
  return { distance: 100, side: "x" };
}

// Turn with left and right, walk with up and down.
function updateMaze3D(seconds) {
  if (keysDown.arrowleft || keysDown.a || touchDown.left) player.angle -= turnSpeed * seconds;
  if (keysDown.arrowright || keysDown.d || touchDown.right) player.angle += turnSpeed * seconds;

  let walk = 0;
  if (keysDown.arrowup || keysDown.w || touchDown.up) walk += mazeSpeed * seconds;
  if (keysDown.arrowdown || keysDown.s || touchDown.down) walk -= mazeSpeed * seconds;

  // Move one way at a time, so you can slide along a wall instead of sticking to it.
  const moveX = Math.cos(player.angle) * walk;
  const moveY = Math.sin(player.angle) * walk;
  player.x += moveX;
  if (hitsBlock(player)) player.x -= moveX;
  player.y += moveY;
  if (hitsBlock(player)) player.y -= moveY;

  // Jumping: you can only jump when your feet are on the floor.
  if ((keysDown[" "] || touchDown.jump) && player.jumpHeight === 0) player.jumpSpeed = mazeJumpPower;
  player.jumpSpeed -= mazeGravity * seconds;
  player.jumpHeight = Math.max(0, player.jumpHeight + player.jumpSpeed * seconds);
  if (player.jumpHeight === 0) player.jumpSpeed = 0; // landed

  // Traps only get you when your feet touch the floor, so you can jump over them.
  const eye = eyeSpot();
  const under = thingAt(Math.floor(eye.x), Math.floor(eye.y));
  if (under === "trap" && player.jumpHeight === 0) fallInTrap();
  trapFlash = Math.max(0, trapFlash - seconds);

  for (const square of squaresTouching(player)) {
    if (square.thing === "treasure") winLevel();
  }
}

function fallInTrap() {
  respawn();
  trapFlash = 0.6;
  help.textContent = "💥 A hidden trap! Back to the start. (Space or ⤒ jumps over traps.)";
}

function drawMaze3D() {
  // Ceiling on top, floor on the bottom.
  pen.fillStyle = ceilingColor;
  pen.fillRect(0, 0, canvas.width, canvas.height / 2);
  pen.fillStyle = mazeFloorColor;
  pen.fillRect(0, canvas.height / 2, canvas.width, canvas.height / 2);

  // How high your eyes are, compared to a wall (1 = the top of a wall).
  // Jumping lifts your eyes, so walls slide down the screen.
  const eyeHeight = 0.5 + player.jumpHeight;

  // Walls: one strip at a time, left to right.
  const wallDistances = []; // remembered so treasure can hide behind walls
  for (let x = 0; x < canvas.width; x += stripWidth) {
    const rayAngle = player.angle + (x / canvas.width - 0.5) * fieldOfView;
    const hit = castRay(rayAngle);
    // Straighten the distance, or walls look curved like a fish bowl.
    const distance = hit.distance * Math.cos(rayAngle - player.angle);
    wallDistances.push(distance);
    const height = canvas.height / distance;
    const top = canvas.height / 2 - (1 - eyeHeight) * height;
    pen.fillStyle = wallColor;
    pen.fillRect(x, top, stripWidth, height);
    // Darken far walls, and one side a bit more, so corners are easy to see.
    const darkness = Math.min(0.85, distance / 12 + (hit.side === "y" ? 0.25 : 0));
    pen.fillStyle = "rgba(0,0,0," + darkness + ")";
    pen.fillRect(x, top, stripWidth, height);
  }

  drawTreasure3D(wallDistances, eyeHeight);
  // Traps are NOT drawn here. That's what makes them invisible!

  if (trapFlash > 0) {
    pen.fillStyle = "rgba(255,0,0," + trapFlash + ")";
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function drawTreasure3D(wallDistances, eyeHeight) {
  const eye = eyeSpot();
  level.grid.forEach((line, row) => line.forEach((thing, col) => {
    if (thing !== "treasure") return;
    const dx = col + 0.5 - eye.x;
    const dy = row + 0.5 - eye.y;
    const distance = Math.hypot(dx, dy);
    // Which way is the treasure, compared to where you're looking?
    let turn = Math.atan2(dy, dx) - player.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    if (Math.abs(turn) > fieldOfView / 2 + 0.3 || distance < 0.2) return;
    const screenX = (turn / fieldOfView + 0.5) * canvas.width;
    const strip = Math.floor(screenX / stripWidth);
    if (wallDistances[strip] !== undefined && wallDistances[strip] < distance) return; // behind a wall
    const height = canvas.height / distance; // how tall a wall would be this far away
    const size = height * 0.5;
    const floorY = canvas.height / 2 + eyeHeight * height; // where the floor is under the treasure
    pen.font = size + "px system-ui";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText("💎", screenX, floorY - height * 0.35);
    pen.textBaseline = "alphabetic";
  }));
}
