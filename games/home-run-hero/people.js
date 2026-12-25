// The people: players, runners, the catcher and you!

const runnerLook = { shirt: teamColor, hat: teamHatColor, number: 7 };
const fielderLook = { shirt: otherTeamColor, hat: otherHatColor, glove: true };
const pitcherLook = { shirt: otherTeamColor, hat: otherHatColor, noArms: true, number: 21 };

// Dark at the edges and light in the middle makes flat things look round.
function roundShade(left, right) {
  const paint = pen.createLinearGradient(left, 0, right, 0);
  paint.addColorStop(0, "rgba(0,0,0,0.38)");
  paint.addColorStop(0.3, "rgba(255,255,255,0.12)");
  paint.addColorStop(0.55, "rgba(255,255,255,0.05)");
  paint.addColorStop(1, "rgba(0,0,0,0.3)");
  return paint;
}
// A round part of the body: a dark line with a lighter line on top.
function limb(color, width, points) {
  line(color, width, points);
  line("rgba(0,0,0,0.22)", width, points);
  line(color, width * 0.72, points.map(([x, y]) => [x - width * 0.1, y - width * 0.06]));
  line("rgba(255,255,255,0.2)", width * 0.2, points.map(([x, y]) => [x - width * 0.22, y - width * 0.12]));
}

// The team picture: a little tank with a baseball bat for a cannon!
function drawTankPicture(x, y, size) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  line("#c68642", 3, [[3, -7], [15, -11]]);
  halfCircle("#588157", 0, -4, 6);
  box("#3a5a40", -10, -5, 20, 5);
  box("#222", -11, 0, 22, 5);
  for (let i = -2; i <= 2; i++) circle("#adb5bd", i * 4.4, 2.5, 1.6);
  circle("white", 0, -6, 2);
  pen.restore();
}

// ===== SMALL PEOPLE =====
// Used for runners, fielders and the pitcher. x, y is at the feet.
function drawPerson(x, y, size, look, step = 0) {
  const skins = ["#e0a878", "#8d5a3a", "#f2c9a1", "#c68a5c"];
  const skin = look.shirt === teamColor && look.number === 7 ? skinColor : skins[(look.number || 0) % 4];
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  const stride = Math.sin(step) * 8;
  const bounce = step ? -Math.abs(Math.cos(step)) * 2 : 0;
  oval("rgba(0,0,0,0.3)", 2, 1, 16, 4);
  drawLeg(-stride - 4, step && stride > 0 ? -3 : 0, look);
  drawLeg(stride + 4, step && stride < 0 ? -3 : 0, look);
  pen.translate(0, bounce);
  if (!look.noArms) {
    limb(look.shirt, 6.5, [[-7, -38], [-11, -31]]);
    limb(look.shirt, 6.5, [[7, -38], [11, -31]]);
    line(skin, 4, [[-11, -31], [-9 + stride, -23]]);
    line(skin, 4, [[11, -31], [9 + stride, -23]]);
    circle(skin, 9 + stride, -22, 2.6);
    if (look.glove) drawSmallGlove(-10 + stride, -22);
  }
  drawShirt(look);
  drawFace(look, skin);
  pen.restore();
}

function drawShirt(look) {
  const body = [[-9, -42], [9, -42], [8, -21], [-8, -21]];
  shape(look.shirt, body);
  shape(roundShade(-9, 9), body);
  line("rgba(255,255,255,0.75)", 0.9, [[0, -41], [0, -23]]);
  for (let i = 0; i < 3; i++) circle("white", 0, -37 + i * 5, 0.8); // buttons
  if (look.number) {
    pen.fillStyle = "white";
    pen.font = "bold 8px system-ui, sans-serif";
    pen.textAlign = "center";
    pen.fillText(look.number, 4.5, -26);
  }
  box("#1a1a1a", -8, -22.5, 16, 3);
  box("#ffd166", -1.5, -22.5, 3, 3); // belt buckle
}

function drawLeg(footX, footY, look) {
  const knee = [footX * 0.75, -11 + footY];
  limb("#f1f3f5", 6.5, [[footX, footY - 7], knee, [footX * 0.2, -20]]);
  line(look.hat, 5, [[footX, footY - 7], [footX, footY - 3]]); // socks
  line("white", 1, [[footX - 2, footY - 5.5], [footX + 2, footY - 5.5]]);
  line("#1a1a1a", 4, [[footX - 1, footY], [footX + 4, footY]]);
  line("white", 0.8, [[footX, footY - 1], [footX + 3, footY - 1]]);
}

function drawSmallGlove(x, y) {
  circle("#5e3a18", x, y, 6);
  circle("#8a5a2b", x - 0.7, y - 0.7, 5);
  for (let i = -1; i <= 1; i++) line("#5e3a18", 0.8, [[x + i * 2.5, y - 4], [x + i * 1.5, y]]);
}

function drawFace(look, skin) {
  box(skin, -3, -45, 6, 4); // neck
  circle(skin, -8, -49, 2); // ears
  circle(skin, 8, -49, 2);
  oval("#3b2a1a", 0, -51, 8.6, 7); // hair
  circle(skin, 0, -49.5, 7.8);
  oval("rgba(0,0,0,0.15)", 0, -52, 8, 2.5); // shade under the cap
  for (const side of [-1, 1]) {
    oval("white", side * 3, -49, 1.8, 1.6);
    circle("#222", side * 3, -48.8, 1);
    line("#3b2a1a", 0.9, [[side * 1.6, -51.2], [side * 4.4, -51.5]]);
    oval("rgba(230,90,70,0.3)", side * 5, -46.6, 1.5, 1); // rosy cheeks
  }
  circle("rgba(120,60,30,0.5)", 0, -47.4, 0.8);
  line("#8a3b2a", 1, [[-2, -45], [0, -44.3], [2, -45]]);
  halfCircle(look.hat, 0, -52, 8.7);
  oval("rgba(255,255,255,0.22)", -3, -57, 3, 1.8);
  oval(look.hat, 0, -52, 10.5, 2.4);
  line("rgba(0,0,0,0.4)", 0.8, [[-10, -51.3], [0, -49.8], [10, -51.3]]);
  circle("#ffd166", 0, -56, 1.9); // team button on the cap
}

// ===== RUNNERS AND FIELDERS =====
function findRunnerSpot(runner) {
  const spot = runner.start + runProgress;
  const base = Math.min(3, Math.floor(spot));
  const from = baseSpots[base], to = baseSpots[base + 1];
  const part = spot - base;
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}
function drawRunner(runner) {
  const spot = findRunnerSpot(runner);
  const running = mode === "hit" && isRunHeld();
  drawPerson(spot.x, spot.y, spot.y / 330, runnerLook, running ? modeTime * 16 : 0);
}

function drawFielders() {
  // Your coaches stand by first and third base.
  drawPerson(38, 354, 1.05, { shirt: teamColor, hat: teamHatColor, number: 50 });
  drawPerson(762, 354, 1.05, { shirt: teamColor, hat: teamHatColor, number: 51 });
  const infield = [[665, 268, 3], [480, 224, 4], [320, 224, 6], [135, 268, 5]];
  for (const [x, y, number] of infield) {
    const ready = mode === "pitch" ? Math.sin(clock() * 6 + number) * 2 : 0; // bouncing, ready to go
    drawPerson(x + ready, y, 0.72, { ...fielderLook, number });
  }
  const homes = [{ x: 190, y: 205, number: 17 }, { x: 400, y: 198, number: 8 }, { x: 610, y: 205, number: 9 }];
  const chasing = mode === "hit" && !flight.foul && !flight.bunt;
  // The outfielder closest to where the ball lands runs after it.
  let closest = null;
  if (chasing) {
    const gap = (home) => Math.abs(home.x - flight.landX);
    closest = homes.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  }
  for (const home of homes) {
    let { x, y } = home, part = 0;
    if (home === closest) {
      part = Math.min(1, modeTime / flight.seconds);
      x += (flight.landX - home.x) * part;
      y += (Math.max(186, flight.landY) - home.y) * part;
    }
    const step = part > 0 && part < 1 ? modeTime * 16 : 0;
    drawPerson(x, y, 0.55, { ...fielderLook, number: home.number }, step);
  }
}

function drawPitcher() {
  const windingUp = mode === "windup" && modeTime > windupSeconds - 0.6;
  const throwing = mode === "pitch" && modeTime < 0.3;
  drawPerson(400, 258, 0.95, pitcherLook, throwing ? 1.3 : 0);
  let hand = [410, 230], glove = [391, 232];
  if (windingUp) { // arm goes back and the leg kicks up
    const part = (modeTime - (windupSeconds - 0.6)) / 0.6;
    hand = [410 + 12 * part, 230 - 34 * part];
    glove = [386, 224];
    limb("#f1f3f5", 7, [[398, 240], [386, 238 - 6 * part], [385, 247 - 6 * part]]);
    line("#1a1a1a", 4, [[383, 250 - 6 * part], [388, 250 - 6 * part]]);
  }
  if (throwing) hand = [418 - modeTime * 30, 205 + modeTime * 110];
  const elbow = [(407 + hand[0]) / 2 + 2, (222 + hand[1]) / 2];
  limb(otherTeamColor, 6, [[393, 222], [389, 228]]);
  drawSmallGlove(glove[0], glove[1]);
  limb(otherTeamColor, 6, [[407, 222], elbow]);
  line("#8d5a3a", 4, [elbow, hand]);
  if (mode === "windup") circle("white", hand[0], hand[1], 4);
}

// The catcher crouches right in front of us, so we only see the top.
function drawCatcher() {
  oval("rgba(0,0,0,0.25)", 404, 498, 66, 12);
  oval(otherTeamColor, 400, 514, 50, 32);
  oval("rgba(255,255,255,0.12)", 388, 502, 24, 14);
  line("#1a1a1a", 5, [[370, 496], [400, 511], [430, 496]]); // straps
  line("#6c757d", 1.2, [[370, 495], [400, 510], [430, 495]]);
  circle(otherHatColor, 400, 478, 18);
  circle("rgba(255,255,255,0.12)", 395, 472, 11);
  oval("rgba(255,255,255,0.4)", 393, 467, 5, 2.5);
  line("#e9ecef", 2, [[384, 480], [416, 480]]); // mask straps
  line("#e9ecef", 2, [[400, 462], [400, 494]]);
  circle("#ffd166", 400, 480, 3);
  drawBigGlove(448, 476, 0.62);
}

// A baseball glove with fingers, a web and laces.
function drawBigGlove(x, y, size) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  for (let i = -1.5; i <= 1.5; i++) {
    line("#4a2c10", 12, [[i * 11, 0], [i * 14, -26]]);
    line("#8a5a2b", 9, [[i * 11, 0], [i * 14, -26]]);
    line("rgba(255,220,160,0.35)", 2, [[i * 11 - 2, -6], [i * 14 - 2, -26]]);
  }
  line("#4a2c10", 13, [[-18, 8], [-29, -8]]); // thumb
  line("#8a5a2b", 10, [[-18, 8], [-29, -8]]);
  for (let i = 0; i < 3; i++) line("#e0b27a", 1.5, [[-28 + i * 3, -10 - i * 4], [-18 + i * 2, -17 - i * 3]]); // web
  circle("#4a2c10", 0, 2, 25);
  circle("#8a5a2b", 0, 1, 23);
  circle("#a8713a", 1, 2, 15);
  circle("#bd8448", 2, 3, 9);
  for (let i = 0; i < 8; i++) { // laces around the edge
    const angle = 0.3 + i * 0.36;
    line("#f0d0a0", 1.6, [[Math.cos(angle) * 18, 1 + Math.sin(angle) * 18], [Math.cos(angle) * 22, 1 + Math.sin(angle) * 22]]);
  }
  pen.restore();
}

// ===== YOU, BATTING (seen from behind) =====
function drawBatter() {
  const x = 285;
  const breathe = Math.sin(clock() * 2.9) * 1.5;
  let turn = 0; // 0 = ready, 1 = swung
  if (swingTime !== null) {
    if (swingTime < 0.07) turn = swingTime / 0.07;
    else if (swingTime < 0.35) turn = 1;
    else turn = Math.max(0, 1 - (swingTime - 0.35) / 0.3);
  }
  if (isBunting) turn = 1; // a bunt holds the bat out over the plate
  const isLoaded = holdTime !== null && holdTime >= quickTap;
  const lean = isLoaded ? -5 : turn * 7; // step into the swing
  oval("rgba(0,0,0,0.3)", x + 6, 449, 62, 10);
  for (const side of [-1, 1]) drawBatterLeg(x, side, lean);
  const handX = x + 34 + 12 * turn + lean, handY = 308 + 24 * turn + breathe;
  // This arm is on the far side of the body, so it gets painted first.
  limb(teamColor, 17, [[x - 22 + lean, 307 + breathe], [handX - 14, handY + 5]]);
  drawBatterBody(x + lean, breathe);
  drawHelmet(x + lean, 264 + breathe, 25);
  drawArmAndBat(x + lean, breathe, handX, handY, turn, isLoaded);
}

function drawBatterLeg(x, side, lean) {
  const hip = [x + side * 12 + lean, 380], knee = [x + side * 25 + lean / 2, 405], foot = [x + side * 25, 428];
  limb("#f1f3f5", 25, [hip, knee, foot]);
  line(teamColor, 2.5, [[hip[0] + side * 9, 384], [knee[0] + side * 9, 405], [foot[0] + side * 9, 426]]);
  line("rgba(0,0,0,0.13)", 1.5, [[knee[0] - 7, 402], [knee[0] + 6, 405]]); // wrinkles
  line("rgba(0,0,0,0.13)", 1.5, [[knee[0] - 6, 409], [knee[0] + 5, 407]]);
  oval("rgba(150,95,50,0.35)", knee[0] - side * 3, 412, 6, 4); // a dirt stain
  limb(teamHatColor, 18, [[foot[0], 428], [foot[0], 438]]);
  line("white", 2, [[foot[0] - 7, 431], [foot[0] + 7, 431]]);
  limb("#222", 13, [[foot[0] - 5, 446], [foot[0] + 8, 446]]);
  line("white", 2, [[foot[0] - 9, 452], [foot[0] + 12, 452]]);
  for (let i = 0; i < 4; i++) box("#555", foot[0] - 7 + i * 5, 452, 2.5, 3); // cleats
  line(teamColor, 2, [[foot[0] - 3, 443], [foot[0] + 5, 448]]);
}

function drawBatterBody(x, breathe) {
  const top = 296 + breathe;
  const body = [[x - 20, top - 4], [x + 20, top - 4], [x + 35, top + 5], [x + 31, 340], [x + 25, 383], [x - 25, 383], [x - 31, 340], [x - 35, top + 5]];
  shape(teamColor, body);
  shape(roundShade(x - 35, x + 35), body);
  for (const side of [-1, 1]) {
    line("rgba(255,255,255,0.65)", 1.5, [[x + side * 30, top + 12], [x + side * 23, 375]]);
    line("rgba(0,0,0,0.18)", 2, [[x + side * 24, 366], [x + side * 12, 371]]); // shirt folds
    line("rgba(0,0,0,0.14)", 2, [[x + side * 26, 350], [x + side * 17, 354]]);
  }
  words("TANK", x - 6, 319 + breathe, 14);
  words("7", x, 359 + breathe, 40);
  box("#1a1a1a", x - 25, 377, 50, 8);
  for (const side of [-1, 1]) box("#f1f3f5", x + side * 15 - 2, 375, 4, 12); // belt loops
  line("rgba(255,255,255,0.3)", 1, [[x - 24, 379], [x + 24, 379]]);
}

function drawHelmet(x, y, size) {
  const s = size / 25;
  box(skinColor, x - 9 * s, y + 18 * s, 18 * s, 14 * s); // neck
  box("rgba(0,0,0,0.2)", x - 9 * s, y + 21 * s, 18 * s, 5 * s);
  circle(skinColor, x, y + 5 * s, 21 * s);
  oval("#3b2a1a", x, y + 15 * s, 17 * s, 9 * s); // hair poking out
  oval("#0f1d33", x + 17 * s, y + 2 * s, 20 * s, 5 * s); // brim
  circle(teamHatColor, x, y, size);
  const shine = pen.createRadialGradient(x - 9 * s, y - 11 * s, 2, x, y, size);
  shine.addColorStop(0, "rgba(255,255,255,0.55)");
  shine.addColorStop(0.35, "rgba(255,255,255,0.1)");
  shine.addColorStop(1, "rgba(0,0,0,0.35)");
  circle(shine, x, y, size);
  line("rgba(255,255,255,0.25)", 1.2, [[x, y - 24 * s], [x, y - 14 * s]]);
  drawTankPicture(x - 2 * s, y + 4 * s, 0.95 * s);
  circle("#0f1d33", x + 18 * s, y + 13 * s, 9 * s); // ear cover
  circle("#000", x + 18 * s, y + 13 * s, 3.5 * s);
}

function drawArmAndBat(x, breathe, handX, handY, turn, isLoaded) {
  const ready = isLoaded ? -2.35 : -1.9, across = 0.05; // bat angles: pointing up, and pointing over the plate
  const wiggle = turn === 0 ? Math.sin(clock() * 5.5) * 0.05 : 0;
  const angle = ready + (across - ready) * turn + wiggle;
  if (swingTime !== null && swingTime < 0.18) { // whoosh marks behind the bat
    for (let i = 0; i < 4; i++) {
      pen.strokeStyle = "rgba(255,255,255," + (0.5 - i * 0.1) + ")";
      pen.lineWidth = 5;
      pen.beginPath();
      pen.arc(handX, handY, 100 - i * 11, Math.min(angle, ready + i * 0.15), angle);
      pen.stroke();
    }
  }
  const elbow = [(x + 26 + handX) / 2 + 4, (307 + handY) / 2 + 9];
  limb(teamColor, 18, [[x + 25, 307 + breathe], elbow]);
  line("white", 2, [[elbow[0] - 6, elbow[1] + 5], [elbow[0] + 6, elbow[1] - 5]]); // sleeve stripe
  limb(skinColor, 13, [elbow, [handX, handY]]);
  pen.save();
  pen.translate(handX, handY);
  pen.rotate(angle);
  drawBat();
  pen.restore();
  for (const [dx, dy] of [[0, 0], [5 * Math.cos(angle) + 3, 9 * Math.sin(angle)]]) { // batting gloves
    circle("#ced4da", handX + dx, handY + dy, 9);
    circle("white", handX + dx - 1, handY + dy - 1, 7.5);
    line(teamColor, 2.5, [[handX + dx - 4, handY + dy + 3], [handX + dx + 4, handY + dy - 3]]);
  }
}

function drawBat() {
  circle("#6b4220", -9, 0, 6.5);
  line("#1a1a1a", 7, [[-6, 0], [24, 0]]);
  for (let i = 0; i < 7; i++) line("#666", 1, [[-5 + i * 4.4, 3], [-2 + i * 4.4, -3]]); // grip tape
  const wood = pen.createLinearGradient(0, -8, 0, 8);
  wood.addColorStop(0, "#f0bd7e");
  wood.addColorStop(0.5, "#c68642");
  wood.addColorStop(1, "#7d4e21");
  shape(wood, [[25, -3.5], [48, -4.5], [66, -7.5], [100, -8], [106, -5], [107, 0], [106, 5], [100, 8], [66, 7.5], [48, 4.5], [25, 3.5]]);
  for (const y of [-3, 1, 4]) line("rgba(100,55,20,0.35)", 0.8, [[45, y * 0.6], [70, y], [102, y]]); // wood grain
  oval("#1d3557", 80, 0, 9, 4.5);
  circle("#ffd166", 80, 0, 2);
}

// ===== YOU, IN THE OUTFIELD =====
function drawYouInTheField() {
  const running = mode === "fly" ? Math.min(1, modeTime / (flySeconds * 0.6)) : 1;
  const x = 400 + (gloveX - 400) * running - 20;
  const moving = mode === "fly" && running < 1;
  const stride = moving ? Math.sin(modeTime * 16) * 9 : 0;
  oval("rgba(0,0,0,0.3)", x + 5, 494, 46, 7);
  for (const side of [-1, 1]) {
    const foot = [x + side * 15, 480 + side * stride];
    limb("#f1f3f5", 17, [[x + side * 8, 450], [x + side * 15, 465 + side * stride / 2], foot]);
    line(teamColor, 2, [[x + side * 15, 455], [foot[0] + side * 6, foot[1]]]);
    limb(teamHatColor, 12, [[foot[0], foot[1] + 1], [foot[0], foot[1] + 5]]);
    limb("#222", 9, [[foot[0] - 3, foot[1] + 11], [foot[0] + 4, foot[1] + 11]]);
  }
  const body = [[x - 14, 394], [x + 14, 394], [x + 26, 401], [x + 22, 425], [x + 18, 454], [x - 18, 454], [x - 22, 425], [x - 26, 401]];
  shape(teamColor, body);
  shape(roundShade(x - 26, x + 26), body);
  words("TANK", x, 412, 11);
  words("7", x, 441, 28);
  box("#1a1a1a", x - 18, 449, 36, 6);
  limb(teamColor, 13, [[x - 20, 405], [x - 30, 420]]);
  limb(skinColor, 9, [[x - 30, 421], [x - 29, 434]]);
  circle(skinColor, x - 29, 437, 6);
  // The glove is up for catching, and down when you are throwing.
  const glove = mode === "fly" ? { x: x + 20, y: gloveY + 10 } : { x: x + 46, y: 398 };
  const elbow = [(x + 20 + glove.x) / 2 + 5, (405 + glove.y + 18) / 2];
  limb(teamColor, 13, [[x + 20, 405], elbow]);
  limb(skinColor, 9, [elbow, [glove.x, glove.y + 20]]);
  drawBigGlove(glove.x, glove.y, 1);
  drawBackOfCap(x, 377);
}

function drawBackOfCap(x, y) {
  box(skinColor, x - 6, y + 12, 12, 9);
  circle(skinColor, x - 16, y + 5, 4);
  circle(skinColor, x + 16, y + 5, 4);
  circle(skinColor, x, y + 4, 16);
  oval("#3b2a1a", x, y + 9, 15, 9);
  halfCircle(teamHatColor, x, y + 5, 18);
  const shine = pen.createRadialGradient(x - 6, y - 7, 1, x, y, 18);
  shine.addColorStop(0, "rgba(255,255,255,0.4)");
  shine.addColorStop(1, "rgba(0,0,0,0.25)");
  halfCircle(shine, x, y + 5, 18);
  for (const bend of [-9, 0, 9]) line("rgba(255,255,255,0.2)", 1, [[x, y - 13], [x + bend, y + 4]]); // seams
  circle(teamColor, x, y - 13, 2.5);
  halfCircle("#3b2a1a", x, y + 6, 6); // the gap in the back of the cap
  line("#ffd166", 2, [[x - 7, y + 6], [x + 7, y + 6]]);
}
