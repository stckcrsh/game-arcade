// ===== PEOPLE: drawing people, people walking around, pigeons and birds =====
// The settings (peopleCount, pigeonsPerPark) are at the top of game.js.

// ----- Drawing a person -----
// A person is made of boxes and balls, like an action figure.
// Each arm and leg has a joint in the middle (elbow, knee) so it can bend.
// In turnX, a positive number swings a hanging leg backward, and a negative one forward.
// "look" holds a person's colors and style, so everyone can look different.

function drawLeg(look, side, hipTurn, kneeBend) {
  save3D();
  move3D(side * 0.14, 1.0, 0);   // the hip
  turnX(hipTurn);
  shape3D("box", 0, -0.24, 0, 0.23, 0.5, 0.25, look.pants);   // thigh
  move3D(0, -0.48, 0);           // the knee
  turnX(kneeBend);
  shape3D("box", 0, -0.21, 0, 0.21, 0.44, 0.23, look.pants);  // shin
  shape3D("box", 0, -0.42, 0, 0.22, 0.06, 0.24, "#ffffff");   // sock
  shape3D("box", 0, -0.47, 0.06, 0.24, 0.12, 0.38, look.shoes); // shoe
  shape3D("box", 0, -0.53, 0.06, 0.25, 0.03, 0.4, "#555555");  // sole
  restore3D();
}

function drawArm(look, side, shoulderTurn, outward, elbowBend, holding = null) {
  save3D();
  move3D(side * 0.36, 1.62, 0);  // the shoulder
  turnX(shoulderTurn);
  turnZ(side * outward);         // lift the arm out to the side
  shape3D("box", 0, -0.11, 0, 0.19, 0.24, 0.21, look.shirt);  // short sleeve
  shape3D("box", 0, -0.24, 0, 0.15, 0.18, 0.16, look.skin);   // upper arm
  move3D(0, -0.32, 0);           // the elbow
  turnX(-elbowBend);
  shape3D("box", 0, -0.14, 0, 0.14, 0.3, 0.15, look.skin);    // forearm
  shape3D("ball", 0, -0.33, 0, 0.085, 0.1, 0.085, look.skin); // hand
  if (holding) { // something in the hand, pointing the same way as the arm
    move3D(0, -0.36, 0);
    turnX(Math.PI / 2);
    move3D(0, 0.14, 0.1); // so the hand is on the handle
    drawBlasterModel(holding);
  }
  restore3D();
}

function drawHair(look) {
  if (look.cap) {
    shape3D("ball", 0, 2.07, 0, 0.26, 0.16, 0.26, look.capColor);
    shape3D("box", 0, 2.07, 0.26, 0.3, 0.03, 0.2, look.capColor);     // the brim, at the front
    shape3D("ball", 0, 1.98, -0.02, 0.255, 0.12, 0.255, look.hair);   // hair peeking out
    return;
  }
  if (look.hairStyle === "bald") return;
  shape3D("ball", 0, 2.06, -0.03, 0.265, 0.2, 0.265, look.hair);      // hair on top
  if (look.hairStyle === "long") {
    shape3D("box", 0, 1.8, -0.14, 0.48, 0.65, 0.22, look.hair);       // long hair down the back
    shape3D("box", -0.22, 1.85, 0.02, 0.08, 0.45, 0.3, look.hair);
    shape3D("box", 0.22, 1.85, 0.02, 0.08, 0.45, 0.3, look.hair);
  } else {
    shape3D("box", 0, 1.95, -0.14, 0.44, 0.3, 0.2, look.hair);        // hair at the back
  }
  shape3D("ball", 0.05, 2.1, 0.13, 0.2, 0.07, 0.11, look.hair);       // fringe, swept to one side
}

// Close up people get a whole face. Far away, a simple head is enough.
// surprised = an "O" mouth and big eyes, for when they go flying.
function drawHead(look, blink, closeUp, surprised) {
  shape3D("box", 0, 1.74, 0, 0.14, 0.14, 0.14, look.skin);    // neck
  shape3D("ball", 0, 1.96, 0, 0.24, 0.27, 0.24, look.skin);   // head
  drawHair(look);
  if (!closeUp) return;
  const eyeSize = surprised ? 1.4 : blink;
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.24, 1.95, 0, 0.04, 0.07, 0.05, look.skin);                       // ear
    shape3D("ball", side * 0.085, 1.99, 0.19, 0.055, 0.06 * eyeSize, 0.05, "#ffffff");         // eye
    shape3D("ball", side * 0.085, 1.99, 0.235, 0.028, 0.032 * eyeSize, 0.015, look.eyes);      // colored part
    shape3D("ball", side * 0.085, 1.99, 0.245, 0.013, 0.015 * eyeSize, 0.01, "#111111");       // pupil
    shape3D("box", side * 0.085, surprised ? 2.1 : 2.07, 0.215, 0.09, 0.022, 0.03, look.hair); // eyebrow
    shape3D("ball", side * 0.15, 1.9, 0.18, 0.04, 0.025, 0.02, "#f29b8f");                     // rosy cheek
  }
  shape3D("ball", 0, 1.93, 0.24, 0.035, 0.04, 0.035, look.skin);    // nose
  if (surprised) {
    shape3D("ball", 0, 1.84, 0.215, 0.045, 0.055, 0.02, "#5a1e14"); // "Ooooh!" mouth
    return;
  }
  shape3D("box", 0, 1.85, 0.218, 0.1, 0.022, 0.02, "#8a3b2b");      // mouth
  shape3D("box", -0.06, 1.86, 0.214, 0.03, 0.022, 0.02, "#8a3b2b"); // the corners turn up: a smile
  shape3D("box", 0.06, 1.86, 0.214, 0.03, 0.022, 0.02, "#8a3b2b");
}

// pose says where the person is and what they are doing.
// A ragdoll pose also has tumbleX and tumbleZ (how far the body has flipped over)
// and flop (how wildly the arms and legs flail, from 0 to 1).
function drawPerson(look, pose) {
  const run = pose.run;
  const swing = Math.sin(pose.walk) * 0.8 * run;
  const bounce = Math.abs(Math.sin(pose.walk)) * 0.06 * run;
  const breathe = (1 - run) * Math.sin(pose.time * 2) * 0.012;
  const blink = ((pose.time + pose.blinkOffset) % 3.5) < 0.12 ? 0.15 : 1; // close the eyes for a moment now and then

  shape3D("disc", pose.x, (pose.floor || 0) + 0.12, pose.z, 0.5 * look.size, 1, 0.5 * look.size, "#333333", 0, 0.35); // shadow
  save3D();
  move3D(pose.x, pose.feet + bounce, pose.z);
  turnY(pose.turn);
  stretch3D(look.size, look.size, look.size); // grown-ups are bigger than kids
  if (pose.ragdoll) { // spin the whole body around its middle
    move3D(0, 0.9, 0);
    turnX(pose.tumbleX);
    turnZ(pose.tumbleZ);
    move3D(0, -0.9, 0);
  } else {
    turnX(0.12 * run); // lean forward when running
  }
  if (pose.flip) { // a backflip: spin backwards around the middle of the body
    move3D(0, 0.9, 0);
    turnX(-pose.flip);
    move3D(0, -0.9, 0);
  }

  if (pose.ragdoll) { // floppy arms and legs, waving around
    for (const side of [-1, 1]) {
      const wave = Math.sin(pose.time * 13 + side * 2) * pose.flop;
      drawLeg(look, side, 0.25 * side + wave * 0.9, 0.4 + Math.abs(wave) * 0.6);
      drawArm(look, side, -1 + wave * 1.3, 0.9 + wave * 0.5, 0.3 + Math.abs(wave) * 0.7);
    }
  } else if (pose.onGround) {
    for (const side of [-1, 1]) {
      // The knee bends most when the leg is swinging back up behind you.
      const knee = run * (0.3 + 0.9 * Math.max(0, Math.sin(pose.walk + side * 1.2)));
      drawLeg(look, side, -swing * side, knee);
      if (side === -1 && pose.holding) drawArm(look, -1, -1.45, 0.05, 0.1, pose.holding); // aiming the blaster forward
      else drawArm(look, side, swing * side, 0.08, 0.3 + 0.9 * run);
    }
  } else { // jumping: one knee up, arms out
    drawLeg(look, -1, -0.8, 1.1);
    drawLeg(look, 1, 0.3, 0.4);
    if (pose.holding) drawArm(look, -1, -1.45, 0.05, 0.1, pose.holding);
    else drawArm(look, -1, -0.6, 0.7, 0.4);
    drawArm(look, 1, -0.6, 0.7, 0.4);
  }

  shape3D("box", 0, 1.06, 0, 0.52, 0.14, 0.3, "#3b2a1a");                      // belt
  shape3D("box", 0, 1.38, 0, 0.56 + breathe, 0.56, 0.32 + breathe, look.shirt); // body
  shape3D("box", 0, 1.64, 0, 0.6, 0.1, 0.33, look.shirt);                      // shoulders
  if (pose.closeUp) {
    shape3D("box", 0, 1.06, 0.155, 0.1, 0.09, 0.02, "#d4af37");                // buckle
    shape3D("box", 0, 1.68, 0.1, 0.2, 0.05, 0.14, "#ffffff");                  // collar
    if (look.badge) shape3D("ball", 0, 1.45, 0.165, 0.07, 0.07, 0.01, "#ffd23f", 0.3); // a star badge
    if (look.backpack) {
      shape3D("box", 0, 1.35, -0.26, 0.42, 0.5, 0.2, look.backpack);
      shape3D("box", 0, 1.22, -0.37, 0.3, 0.2, 0.04, "#222222");                // its pocket
    }
  }
  drawHead(look, blink, pose.closeUp, pose.surprised);
  restore3D();
}

// ----- People walking around the city -----
// Each walker goes round and round the sidewalk of one block, like a square racetrack.
const walkers = [];
const walkPath = 9.8; // how far from the middle of the block the sidewalk path is
const sayings = ["Hey!", "Watch it!", "Ouch!", "Whoa!", "Nice kick!", "Excuse me!", "Hi there!", "Oof!"];

function randomLook() {
  const grownUp = Math.random() < 0.75;
  return {
    shirt: pickWith(Math.random, ["#e0443e", "#3a86ff", "#ffbe0b", "#8338ec", "#06d6a0", "#ff6b9d", "#ffffff", "#333333", "#f77f00"]),
    pants: pickWith(Math.random, ["#2f4f9e", "#222222", "#6b4f2a", "#556b2f", "#8d99ae", "#c9b38a"]),
    skin: pickWith(Math.random, ["#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#ffdbac", "#a56a43"]),
    hair: pickWith(Math.random, ["#4a2b12", "#111111", "#d9b25f", "#a0522d", "#888888", "#e25822"]),
    shoes: pickWith(Math.random, ["#f2f2f2", "#222222", "#8b4513", "#d62828"]),
    eyes: pickWith(Math.random, ["#3a6fd8", "#5a3b22", "#2f8a3a", "#555555"]),
    hairStyle: pickWith(Math.random, ["short", "short", "long", "long", "bald"]),
    cap: Math.random() < 0.2,
    capColor: pickWith(Math.random, ["#d62828", "#1d6fd1", "#222222", "#2a9d8f"]),
    backpack: Math.random() < 0.3 ? pickWith(Math.random, ["#ff9f1c", "#2ec4b6", "#e71d36"]) : null,
    badge: false,
    size: grownUp ? 1 + Math.random() * 0.12 : 0.75 + Math.random() * 0.1,
  };
}

function addPeople() {
  const all = cells.flat();
  for (let n = 0; n < peopleCount; n++) {
    walkers.push({
      cell: pickWith(Math.random, all),
      spot: Math.random() * walkPath * 8, // how far round the square they are
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: 1.2 + Math.random() * 0.8,
      look: randomLook(),
      walk: Math.random() * 6,
      blinkOffset: Math.random() * 3,
      hopHeight: 0, hopSpeed: 0,
      waitTime: 0,   // stops walking for a moment after being bumped
      saying: "", sayTime: 0,
      x: 0, z: 0, turn: 0, drawTurn: 0,
    });
  }
}

// Turn "how far round the square" into a real place, and which way they are facing.
function walkerPlace(w) {
  const side = walkPath * 2;
  const round = ((w.spot % (side * 4)) + side * 4) % (side * 4);
  const leg = Math.floor(round / side), along = round % side - walkPath;
  const corners = [[along, -walkPath, 1, 0], [walkPath, along, 0, 1], [-along, walkPath, -1, 0], [-walkPath, -along, 0, -1]];
  const [x, z, mx, mz] = corners[leg];
  w.x = w.cell.x + x;
  w.z = w.cell.z + z;
  w.turn = Math.atan2(mx * w.dir, mz * w.dir);
}

function updatePeople(seconds) {
  for (const w of walkers) {
    if (w.sayTime > 0) w.sayTime -= seconds;
    if (w.rag) continue; // flying through the air! ragdoll.js moves them instead
    if (w.waitTime > 0) w.waitTime -= seconds;
    else { w.spot += w.dir * w.speed * seconds; w.walk += w.speed * seconds * 3; }
    walkerPlace(w);
    if (w.comingBack) { // after getting up, walk back to the sidewalk
      const back = w.comingBack;
      back.part = Math.min(1, back.part + seconds / 1.5);
      w.x = back.x + (w.x - back.x) * back.part;
      w.z = back.z + (w.z - back.z) * back.part;
      w.walk += seconds * 4;
      if (back.part >= 1) w.comingBack = null;
    }
    let turnLeft = w.turn - w.drawTurn; // turn smoothly at corners
    while (turnLeft > Math.PI) turnLeft -= Math.PI * 2;
    while (turnLeft < -Math.PI) turnLeft += Math.PI * 2;
    w.drawTurn += turnLeft * Math.min(1, 8 * seconds);
    // A little hop when they get bumped.
    w.hopSpeed -= gravity * seconds;
    w.hopHeight = Math.max(0, w.hopHeight + w.hopSpeed * seconds);
    if (w.hopHeight === 0) w.hopSpeed = 0;
  }
}

// When you or a ball bump into a walker, push the body back and make them react.
function hitWalkers(body, bounce) {
  for (const w of walkers) {
    if (w.rag) continue;
    const dx = body.x - w.x, dz = body.z - w.z;
    if (Math.abs(dx) > 2.5 || Math.abs(dz) > 2.5) continue;
    const reach = body.r + 0.35 * w.look.size;
    const distance = Math.hypot(dx, dz);
    if (distance >= reach || distance === 0 || body.y - body.r > 1.9 * w.look.size) continue;
    // Something big and fast (a car, a flying person, a heavy ball) knocks them flying.
    const speed = Math.hypot(body.vx, body.vz);
    if (body !== player && body.mass >= 1 && speed > (body.mass > 100 ? 3 : 7)) {
      startRagdoll(w, body.vx * 1.2, 5 + speed * 0.25, body.vz * 1.2);
      continue;
    }
    const nx = dx / distance, nz = dz / distance;
    body.x = w.x + nx * reach;
    body.z = w.z + nz * reach;
    const along = body.vx * nx + body.vz * nz;
    if (along < 0) {
      body.vx -= (1 + bounce) * along * nx;
      body.vz -= (1 + bounce) * along * nz;
    }
    if (w.sayTime <= 0 && (body === player || Math.abs(along) > 2)) {
      w.saying = body === player ? pickWith(Math.random, ["Excuse me!", "Hi there!", "Hey!"]) : pickWith(Math.random, sayings);
      w.sayTime = 1.6;
      w.waitTime = 1.2;
      if (w.hopHeight === 0) w.hopSpeed = 4;
    }
  }
}

function drawPeople(eye, forwardX, forwardZ, time) {
  for (const w of walkers) {
    const dx = w.x - eye[0], dz = w.z - eye[2];
    const distance = Math.hypot(dx, dz);
    if (distance > detailDistance || dx * forwardX + dz * forwardZ < -5) continue;
    if (w.rag) { drawPerson(w.look, ragdollPose(w, w.body, w.look.size, time, distance < 25)); continue; }
    drawPerson(w.look, {
      x: w.x, feet: w.hopHeight, z: w.z, turn: w.drawTurn, walk: w.walk,
      run: w.waitTime > 0 && !w.comingBack ? 0 : 0.35, onGround: w.hopHeight === 0, time, blinkOffset: w.blinkOffset,
      closeUp: distance < 25,
    });
  }
}

// ----- Pigeons -----
// Pigeons peck at the ground in parks. Get close and they fly away!
const pigeons = [];

function addPigeons() {
  for (const cell of cells.flat()) {
    if (!cell.park) continue;
    for (let n = 0; n < pigeonsPerPark; n++) {
      const homeX = cell.x - 7 + Math.random() * 6, homeZ = cell.z - 3 + Math.random() * 3;
      pigeons.push({ homeX, homeZ, x: homeX, y: 0, z: homeZ, vx: 0, vy: 0, vz: 0,
        state: "pecking", timer: 0, turn: Math.random() * 6, peck: Math.random() * 6 });
    }
  }
}

function scaresPigeon(p) {
  const distance = Math.hypot(player.x - p.x, player.z - p.z);
  if (distance < 3.5 || (honkTime > 0.3 && distance < 15)) return true; // too close, or a honk!
  return balls.some((b) => Math.abs(b.x - p.x) < 3 && Math.abs(b.z - p.z) < 3 && Math.hypot(b.vx, b.vz) > 2);
}

function updatePigeons(seconds) {
  for (const p of pigeons) {
    p.timer += seconds;
    if (p.state === "pecking") {
      p.peck += seconds * 6;
      if (scaresPigeon(p)) { // fly up and away from you
        const away = Math.atan2(p.x - player.x, p.z - player.z) + (Math.random() - 0.5);
        p.vx = Math.sin(away) * 6; p.vz = Math.cos(away) * 6; p.vy = 5;
        p.turn = away;
        p.state = "flying"; p.timer = 0;
      }
    } else if (p.state === "flying") {
      p.x += p.vx * seconds; p.y += p.vy * seconds; p.z += p.vz * seconds;
      if (p.timer > 4) { p.state = "coming back"; p.timer = 0; }
    } else { // gliding back home to land
      const dx = p.homeX - p.x, dz = p.homeZ - p.z;
      const distance = Math.hypot(dx, dz);
      p.turn = Math.atan2(dx, dz);
      const step = Math.min(distance, 6 * seconds);
      if (distance > 0.01) { p.x += dx / distance * step; p.z += dz / distance * step; }
      p.y = Math.max(0, Math.min(p.y, distance * 0.6));
      if (distance < 0.05 && !scaresPigeon(p)) { p.state = "pecking"; p.y = 0; }
    }
  }
}

function drawPigeon(p, time) {
  const flying = p.state !== "pecking";
  save3D();
  move3D(p.x, p.y, p.z);
  turnY(p.turn);
  shape3D("ball", 0, 0.2, 0, 0.13, 0.12, 0.2, "#8a8f99");               // body
  shape3D("box", 0, 0.2, -0.22, 0.12, 0.03, 0.14, "#5f636b");           // tail
  const peckDown = flying ? 0 : Math.max(0, Math.sin(p.peck)) * 0.1;
  shape3D("ball", 0, 0.34 - peckDown, 0.15 + peckDown * 0.5, 0.075, 0.075, 0.075, "#6a6f7a"); // head
  shape3D("ball", 0, 0.27 - peckDown, 0.12, 0.07, 0.05, 0.06, "#4f9e8a", 0.2);                // shiny green neck
  shape3D("box", 0, 0.33 - peckDown * 1.2, 0.24 + peckDown * 0.5, 0.03, 0.03, 0.06, "#f2a541"); // beak
  if (!flying) {
    shape3D("box", -0.05, 0.05, 0.02, 0.02, 0.1, 0.02, "#e07a7a"); // little pink legs
    shape3D("box", 0.05, 0.05, 0.02, 0.02, 0.1, 0.02, "#e07a7a");
  }
  for (const side of [-1, 1]) { // wings: they flap when flying, and stay folded when pecking
    save3D();
    move3D(side * 0.1, 0.25, 0);
    turnZ(flying ? side * Math.sin(time * 25) * 0.9 : side * -0.2);
    shape3D("box", side * 0.12, 0, 0, 0.25, 0.02, 0.18, "#7a7f89");
    restore3D();
  }
  restore3D();
}

function drawPigeons(eye, time) {
  for (const p of pigeons) {
    if (Math.abs(p.x - eye[0]) < closeDistance && Math.abs(p.z - eye[2]) < closeDistance) drawPigeon(p, time);
  }
}

// ----- Birds in the sky -----
// A few birds always circle high above you, flapping their wings.
function drawSkyBirds(time) {
  for (let n = 0; n < 6; n++) {
    const angle = time * 0.15 + n * 1.05;
    const radius = 28 + (n % 3) * 6;
    const x = player.x + Math.cos(angle) * radius, z = player.z + Math.sin(angle) * radius;
    const flap = Math.sin(time * 6 + n) * 0.5;
    save3D();
    move3D(x, 32 + (n % 2) * 6, z);
    turnY(-angle); // face the way it's flying round the circle
    for (const side of [-1, 1]) {
      save3D();
      turnZ(side * flap);
      shape3D("box", side * 0.7, 0, 0, 1.4, 0.08, 0.4, "#2b2b2b");
      restore3D();
    }
    shape3D("ball", 0, 0, 0.1, 0.18, 0.15, 0.45, "#f2f2f2");
    restore3D();
  }
}
