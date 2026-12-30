// ===== THE SNOWY MAZE: a new one for every ride, with a treasure in the middle =====
const mazeCells = 9;     // how many squares wide the maze is (use an odd number)
const cellSize = 4.5;
const mazeMiddle = { x: 0, z: 85 };
const mazeHalf = mazeCells * cellSize / 2;
let mazeWalls = [];      // every wall is a box you can't walk through
let chestFound = false;

function makeMaze() {
  // Every square starts closed in. "right" and "down" are its walls on those sides.
  const cells = Array.from({ length: mazeCells * mazeCells }, () => ({ right: true, down: true, seen: false }));
  const cellAt = (across, down) => cells[down * mazeCells + across];
  // Wander from square to square, knocking down walls. When stuck, go back and try another way.
  const trail = [[0, 0]];
  cellAt(0, 0).seen = true;
  while (trail.length > 0) {
    const [across, down] = trail[trail.length - 1];
    const choices = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([x, z]) => [across + x, down + z])
      .filter(([x, z]) => x >= 0 && z >= 0 && x < mazeCells && z < mazeCells && !cellAt(x, z).seen);
    if (choices.length === 0) { trail.pop(); continue; }
    const [x, z] = choices[Math.floor(Math.random() * choices.length)];
    if (x !== across) cellAt(Math.min(x, across), down).right = false;
    else cellAt(across, Math.min(z, down)).down = false;
    cellAt(x, z).seen = true;
    trail.push([x, z]);
  }

  mazeWalls = [];
  const left = mazeMiddle.x - mazeHalf, top = mazeMiddle.z - mazeHalf;
  const addWall = (x, z, wideX, wideZ) => mazeWalls.push({ x, z, heading: 0, halfX: wideX / 2, halfZ: wideZ / 2 });
  const long = cellSize + 0.8;
  const doorway = (mazeCells - 1) / 2;
  for (let i = 0; i < mazeCells; i++) {
    const middle = (i + 0.5) * cellSize;
    if (i !== doorway) addWall(left + middle, top, long, 0.8); // leave a gap to walk in
    addWall(left, top + middle, 0.8, long);
    for (let j = 0; j < mazeCells; j++) {
      if (cellAt(i, j).right) addWall(left + (i + 1) * cellSize, top + (j + 0.5) * cellSize, 0.8, long);
      if (cellAt(i, j).down) addWall(left + middle, top + (j + 1) * cellSize, long, 0.8);
    }
  }
  chestFound = false;
}
makeMaze();

function insideMaze(x, z, extra = 0) {
  return Math.abs(x - mazeMiddle.x) < mazeHalf + extra && Math.abs(z - mazeMiddle.z) < mazeHalf + extra;
}

function drawMaze() {
  if (!canSee(mazeMiddle.x, mazeMiddle.z, 30, 200)) return;
  for (const wall of mazeWalls) {
    if (!canSee(wall.x, wall.z, 3, 200)) continue;
    shape3D("box", wall.x, 1.3, wall.z, wall.halfX * 2, 2.6, wall.halfZ * 2, "#2c8a66");
    shape3D("box", wall.x, 2.7, wall.z, wall.halfX * 2 + 0.15, 0.35, wall.halfZ * 2 + 0.15, "#f4f8ff");
  }
  // Two candy-striped posts show the way in.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) shape3D("drum", side * 2.9, i * 0.8, mazeMiddle.z - mazeHalf - 0.6, 0.35, 0.8, 0.35, i % 2 ? "#ffffff" : "#ff5f8a");
    drawStar(side * 2.9, 5.6, mazeMiddle.z - mazeHalf - 0.6, 0.8, time);
  }
  if (chestFound) return;
  shape3D("box", 0, 0.5, mazeMiddle.z, 1.5, 1, 1, "#9a5a2c");
  shape3D("box", 0, 1.1, mazeMiddle.z, 1.6, 0.35, 1.1, "#b56c36");
  shape3D("box", 0, 0.9, mazeMiddle.z, 0.3, 0.45, 1.2, gold, 0.5);
  drawStar(0, 6 + Math.sin(time * 2) * 0.4, mazeMiddle.z, 1.2, time); // you can see this star from far away
}

function checkChest() {
  if (chestFound || Math.hypot(explorer.x - mazeMiddle.x, explorer.z - mazeMiddle.z) > 1.8) return;
  chestFound = true;
  saved.coins += chestCoins;
  saveGame();
  message = "You beat the maze! +" + chestCoins + " coins!";
  messageLeft = 5;
  [523, 659, 784, 1047, 1319].forEach((pitch, i) => beep(pitch, 0.3, 0.08, i * 0.1));
}
