// ===== THE CAMERA: it follows the train or your explorer =====
// yaw is which way around it is, pitch is how high it tilts, and far is how far away it sits.
const camera = { eye: [0, 8, 21], look: [0, 3, 0], yaw: 0, pitch: 0.22, far: 21, middle: 0, slide: [0, 0, 0], followed: "train" };
const views = [
  { name: "Side view",  behind: 0.35, pitch: 0.3,  far: 23 },
  { name: "Chase view", behind: 1.15, pitch: 0.42, far: 25 },
  { name: "Front view", behind: -0.9, pitch: 0.25, far: 24 },
  { name: "Bird view",  behind: 0.2,  pitch: 0.95, far: 42 },
];
let viewNow = 0;
let dragTurn = 0;  // how much you turned the camera yourself
let dragTilt = 0;

function nextView() {
  viewNow = (viewNow + 1) % views.length;
  dragTurn = dragTilt = 0;
  message = views[viewNow].name;
  messageLeft = 1.5;
}

// The shortest way to turn from one angle to another.
function turnBetween(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function updateCamera(seconds) {
  const ease = 1 - Math.exp(-4 * seconds); // moves quickly at first, then gently
  const spin = (keysDown.d ? 1 : 0) - (keysDown.a ? 1 : 0);
  let goal, yaw, pitch, far;
  if (mode === "walking") {
    goal = [explorer.x, explorer.jump + 1.8, explorer.z];
    // Drift around behind you as you walk, so you can see where you are going.
    const behind = explorer.facing + Math.PI;
    if (explorer.moving) camera.yaw += Math.sin(behind - camera.yaw) * 1.6 * seconds;
    camera.yaw += spin * 2 * seconds;
    yaw = camera.yaw;
    const maze = insideMaze(explorer.x, explorer.z, 2);
    const hallNow = youAreInHall();
    pitch = maze || hallNow ? 1.05 : onPlatform(explorer.x, explorer.z) ? 0.72 : 0.48;
    far = maze || hallNow ? 19 : 16;
  } else {
    dragTurn += spin * 1.5 * seconds;
    const view = views[viewNow];
    const parked = mode === "station";
    const extra = saved.extraCars;
    camera.middle += ((aboard ? inside.far : buildOpen ? 10 : -extra * 2.4) - camera.middle) * ease;
    const spot = trackAt(trainSpot + camera.middle);
    goal = [spot.x, spot.y + (aboard ? 2.9 : 3.6), spot.z];
    yaw = spot.heading + dragTurn - (parked && viewNow === 0 ? 0 : view.behind);
    pitch = Math.max(0.08, Math.min(1.3, (parked && viewNow === 0 ? 0.2 : view.pitch) + dragTilt));
    far = buildOpen ? 40 : view.far + extra * 3;
    if (aboard) far = viewNow === 3 ? 20 : 13; // come closer when you are inside
    if (buildOpen) { yaw = 0; pitch = 0.18; }
  }
  // When it switches between the train and the explorer, slide over instead of jumping.
  const following = mode === "walking" ? "explorer" : "train";
  if (following !== camera.followed) {
    camera.followed = following;
    camera.slide = camera.look.map((number, i) => number - goal[i]);
  }
  camera.slide = camera.slide.map((number) => number * (1 - ease));
  camera.look = goal.map((number, i) => number + camera.slide[i]);
  camera.yaw += turnBetween(camera.yaw, yaw) * ease;
  camera.pitch += (pitch - camera.pitch) * ease;
  camera.far += (far - camera.far) * ease;
  camera.eye = [
    camera.look[0] + Math.sin(camera.yaw) * Math.cos(camera.pitch) * camera.far,
    Math.max(1, camera.look[1] + Math.sin(camera.pitch) * camera.far),
    camera.look[2] + Math.cos(camera.yaw) * Math.cos(camera.pitch) * camera.far,
  ];
}

// Drawing only what the camera can see keeps a big map fast.
function canSee(x, z, size, farthest) {
  const awayX = x - camera.eye[0], awayZ = z - camera.eye[2];
  const ahead = -awayX * Math.sin(camera.yaw) - awayZ * Math.cos(camera.yaw);
  const sideways = Math.abs(awayX * Math.cos(camera.yaw) - awayZ * Math.sin(camera.yaw));
  // Looking down shows more of the ground near your feet, so leave extra room.
  return ahead > -size - camera.pitch * 12 && ahead < farthest + size && sideways < Math.max(0, ahead) * 0.72 + size * 1.4 + 8;
}
