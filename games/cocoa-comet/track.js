// ===== THE TRACK: one big loop around the map =====
// Each point is [left-right, near-far, height]. The track bends smoothly through all of them.
// Move a point and the whole track changes! (Keep the first two and last two flat and straight for the station.)
const trackPoints = [
  [0, 0, 0], [30, 0, 0], [60, 0, 0],
  [110, 12, 2], [155, 45, 6], [182, 95, 2],              // up and over the first hill
  [178, 150, 0], [150, 195, 0], [152, 245, 0],           // through Glimmer Cave
  [180, 290, 0], [165, 335, 4], [110, 355, 8], [55, 335, 8], [10, 345, 4], // over the frozen lake
  [-50, 365, 0], [-110, 345, 4], [-135, 295, 7], [-105, 250, 5], [-62, 212, 2], // Sugarpuff Forest
  [-75, 165, 0], [-130, 150, 3], [-180, 115, 6], [-175, 60, 3], [-125, 15, 0],
  [-60, 0, 0], [-30, 0, 0],
];

// Find a smooth spot between point b and point c. (This is called a spline.)
function smoothBetween(a, b, c, d, t) {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

// Walk along the bendy line and drop a marker about every 1 step.
const trackMarkers = [];
let trackLength = 0;
function measureTrack() {
  const dots = [];
  const count = trackPoints.length;
  for (let i = 0; i < count; i++) {
    const near = [-1, 0, 1, 2].map((n) => trackPoints[(i + n + count) % count]);
    for (let step = 0; step < 60; step++) {
      const [x, z, y] = [0, 1, 2].map((n) => smoothBetween(...near.map((point) => point[n]), step / 60));
      dots.push({ x, y: Math.max(0, y), z });
    }
  }
  dots.push(dots[0]);
  const far = [0];
  for (let i = 1; i < dots.length; i++) {
    far.push(far[i - 1] + Math.hypot(dots[i].x - dots[i - 1].x, dots[i].y - dots[i - 1].y, dots[i].z - dots[i - 1].z));
  }
  trackLength = Math.round(far[far.length - 1]);
  let dot = 0;
  for (let i = 0; i < trackLength; i++) {
    const goal = i * far[far.length - 1] / trackLength;
    while (far[dot + 1] < goal) dot++;
    const part = (goal - far[dot]) / (far[dot + 1] - far[dot]);
    const mix = (name) => dots[dot][name] + (dots[dot + 1][name] - dots[dot][name]) * part;
    trackMarkers.push({ x: mix("x"), y: mix("y"), z: mix("z") });
  }
}
measureTrack();

function markerAt(far) {
  const spot = ((far % trackLength) + trackLength) % trackLength;
  const i = Math.floor(spot), part = spot - i;
  const a = trackMarkers[i % trackLength], b = trackMarkers[(i + 1) % trackLength];
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, z: a.z + (b.z - a.z) * part };
}

// Where is the track after going this far, and which way does it point?
function trackAt(far) {
  const spot = markerAt(far), behind = markerAt(far - 1.5), ahead = markerAt(far + 1.5);
  const x = ahead.x - behind.x, y = ahead.y - behind.y, z = ahead.z - behind.z;
  spot.heading = Math.atan2(-z, x);              // turning left and right
  spot.slope = Math.atan2(y, Math.hypot(x, z));  // going up and down
  return spot;
}

function trackDistance(x, z) {
  let closest = Infinity;
  for (let i = 0; i < trackLength; i += 3) {
    closest = Math.min(closest, Math.hypot(trackMarkers[i].x - x, trackMarkers[i].z - z));
  }
  return closest;
}

// Move the "hand" onto the track, then draw something there.
function drawOnTrack(far, drawIt) {
  const spot = trackAt(far);
  save3D();
  move3D(spot.x, spot.y, spot.z);
  turnY(spot.heading);
  turnZ(spot.slope);
  drawIt();
  restore3D();
}

const pieceLength = 4;
function drawTrack() {
  for (let far = 0; far < trackLength; far += pieceLength) {
    const spot = trackMarkers[far];
    if (!canSee(spot.x, spot.z, 5, 230)) continue;
    const close = Math.hypot(spot.x - camera.eye[0], spot.z - camera.eye[2]) < 75;
    drawOnTrack(far, () => {
      for (const side of [-0.85, 0.85]) shape3D("box", 0, 0.14, side, pieceLength + 0.25, 0.1, 0.12, "#aab4d4");
      if (close) for (const x of [-1.33, 0, 1.33]) shape3D("box", x, 0.06, 0, 0.45, 0.08, 2.6, "#6b4a3a");
      if (spot.y > 0.4) shape3D("box", 0, -0.18, 0, pieceLength + 0.3, 0.3, 2.2, "#7b5a48");
    });
    if (spot.y > 0.6 && far % 8 === 0) { // wooden legs hold the bridge up
      save3D();
      move3D(spot.x, 0, spot.z);
      turnY(trackAt(far).heading);
      for (const side of [-0.95, 0.95]) shape3D("box", 0, spot.y / 2 - 0.1, side, 0.3, spot.y, 0.3, "#8a6650");
      shape3D("box", 0, spot.y * 0.5, 0, 0.2, 0.25, 2.2, "#8a6650");
      restore3D();
    }
  }
}
