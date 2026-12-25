// The ballpark: sky, crowd, fence, grass and dirt.

// ===== BALLPARK SETTINGS: change these! =====
const grassColor = "#3f9d56";
const blimpSpeed = 12; // how fast the blimp floats across the sky
const crowdWaveEvery = 9; // seconds between crowd waves
const fenceSigns = [[105, "HIT IT HERE!"], [265, "GO TANKS!"], [535, "HOT DOGS"], [695, "PLAY BALL!"]];

function clock() { return performance.now() / 1000; }

// Things that never move get painted ONE time and saved as a picture.
// Then we can use thousands of tiny details and the game stays fast.
const savedPictures = {};
function paintOnce(name, painter) {
  if (!savedPictures[name]) {
    const paper = document.createElement("canvas");
    paper.width = gameWidth * sharpness;
    paper.height = gameHeight * sharpness;
    const realPen = pen;
    pen = paper.getContext("2d");
    pen.scale(sharpness, sharpness);
    painter();
    pen = realPen;
    savedPictures[name] = paper;
  }
  pen.drawImage(savedPictures[name], 0, 0, gameWidth, gameHeight);
}

// Colors that slowly change from top to bottom.
function fade(top, bottom, ...colors) {
  const paint = pen.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
  return paint;
}

// ===== SKY AND STANDS =====
function drawStadium() {
  paintOnce("sky", paintSky);
  drawClouds();
  drawBlimp();
  paintOnce("stands", paintStands);
  drawFlags();
  for (let row = 0; row < 3; row++) {
    for (let seat = 0; seat < 48; seat++) drawFan(row, seat);
    line("rgba(20,30,50,0.55)", 1.5, [[0, 101 + row * 17], [800, 101 + row * 17]]); // the railing
  }
}

function paintSky() {
  box(fade(40, 95, "#2f8fe0", "#9ed4fb", "#ffe9c9"), 0, 0, 800, 110);
  const glow = pen.createRadialGradient(610, 56, 2, 610, 56, 60);
  glow.addColorStop(0, "rgba(255,250,210,1)");
  glow.addColorStop(0.2, "rgba(255,240,160,0.8)");
  glow.addColorStop(1, "rgba(255,240,160,0)");
  box(glow, 540, 0, 140, 120);
  for (let i = 0; i < 46; i++) { // the city far away
    const wide = 12 + steadyRandom(i) * 12, tall = 6 + steadyRandom(i + 60) * 20;
    box(i % 2 ? "#7fa6c9" : "#94b7d6", i * 18, 80 - tall, wide, tall);
    for (let w = 0; w < 4; w++) box("rgba(255,244,190,0.8)", i * 18 + 3 + (w % 2) * 5, 84 - tall + Math.floor(w / 2) * 5, 1.6, 2);
  }
}

function drawClouds() {
  for (let i = 0; i < 4; i++) {
    const x = (i * 260 + clock() * (4 + i)) % 1000 - 100, y = 54 + (i % 2) * 9;
    oval("rgba(160,190,220,0.6)", x, y + 3, 36, 6);
    oval("white", x, y, 36, 6);
    oval("white", x - 10, y - 5, 16, 8);
    oval("white", x + 9, y - 4, 13, 6);
  }
}

function drawBlimp() {
  const x = 900 - (clock() * blimpSpeed) % 1100, y = 58 + Math.sin(clock()) * 1.5;
  shape("#c1121f", [[x + 26, y], [x + 40, y - 9], [x + 40, y + 9]]);
  oval("#adb5bd", x, y + 1, 34, 11);
  oval("#f1f3f5", x, y - 1, 33, 9);
  box("#495057", x - 8, y + 10, 16, 4);
  pen.fillStyle = "#c1121f";
  pen.font = "bold 9px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.fillText("GO TANKS", x - 1, y + 3);
}

function paintStands() {
  for (const x of [60, 740]) paintLightTower(x);
  for (let i = 0; i < 7; i++) line("#ced4da", 2, [[145 + i * 85, 82], [145 + i * 85, 58]]); // flag poles
  box(fade(76, 136, "#2f3b52", "#56637c"), 0, 77, 800, 58);
  box("#e9ecef", 0, 76, 800, 2.5);
  for (let row = 0; row < 3; row++) {
    box(fade(92 + row * 17, 100 + row * 17, "#7b879d", "#3c475c"), 0, 93 + row * 17, 800, 7);
    for (let seat = 0; seat < 100; seat++) box("#27406b", seat * 8 + 1, 88 + row * 17, 6, 6);
  }
  for (const x of [200, 400, 600]) box("#8d99ae", x - 3, 78, 6, 56); // the stairs
}

function paintLightTower(x) {
  line("#495057", 5, [[x, 95], [x, 55]]);
  line("#adb5bd", 1.5, [[x - 1, 95], [x - 1, 55]]);
  box("#212529", x - 26, 43, 52, 20);
  for (let i = 0; i < 10; i++) {
    const lampX = x - 20 + (i % 5) * 10, lampY = 48 + Math.floor(i / 5) * 9;
    circle("rgba(255,250,200,0.35)", lampX, lampY, 6);
    circle("#fffde8", lampX, lampY, 3);
  }
}

function drawFlags() {
  const colors = [teamColor, "#ffd166", teamHatColor];
  for (let i = 0; i < 7; i++) {
    const x = 146 + i * 85, points = [[x, 59]];
    for (let step = 1; step <= 5; step++) points.push([x + step * 4, 59 + Math.sin(clock() * 5 + step - i) * 1.5]);
    for (let step = 5; step >= 0; step--) points.push([x + step * 4, 69 + Math.sin(clock() * 5 + step - i) * 1.5]);
    shape(colors[i % 3], points);
  }
}

function drawFan(row, seat) {
  const shirts = ["#ffd166", "#ef476f", "#06d6a0", "#f8f9fa", "#118ab2", "#f3722c", teamColor, teamColor];
  const skins = ["#f2c9a1", "#d59b6a", "#8d5a3a", "#e0a878", "#5f3b26"];
  const hairs = ["#2b2118", "#6b4423", "#d9a441", teamHatColor, teamColor];
  const number = row * 50 + seat;
  const pick = (list, extra) => list[Math.floor(steadyRandom(number + extra) * list.length)];
  const bigCheer = (mode === "hit" && flight.homeRun) || mode === "fieldDone";
  const happy = (mode === "hit" && !flight.foul && flight.landed) || (mode === "fieldDone" && fieldPlayWasGood);
  // Every few seconds a wave rolls through the crowd from left to right.
  const wavePlace = (clock() % crowdWaveEvery) * 400;
  const x = seat * 17 + (row % 2) * 8;
  const inWave = Math.abs(x - wavePlace) < 45;
  let hop = Math.sin(clock() * 2 + number) * 0.6;
  if (happy) hop = Math.abs(Math.sin(modeTime * 9 + number)) * (bigCheer ? 7 : 3);
  else if (inWave) hop = 5 * (1 - Math.abs(x - wavePlace) / 45);
  const y = 88 + row * 17 - hop;
  const skin = pick(skins, 0.2), extra = steadyRandom(number + 0.7);

  box(pick(shirts, 0.1), x - 5.5, y + 4, 11, 9);
  box("rgba(0,0,0,0.18)", x + 2, y + 4, 3.5, 9);
  if (happy || inWave) line(skin, 2, [[x - 7, y - 5], [x - 5, y + 5], [x + 5, y + 5], [x + 7, y - 5]]);
  circle(skin, x, y, 4.5);
  circle("#222", x - 1.6, y + 0.3, 0.7);
  circle("#222", x + 1.6, y + 0.3, 0.7);
  if (happy) oval("#7a1f1f", x, y + 2.4, 1.6, 1.2);
  else line("#7a3b2a", 0.7, [[x - 1.3, y + 2.3], [x + 1.3, y + 2.3]]);
  halfCircle(pick(hairs, 0.3), x, y - 0.6, 5);
  if (extra > 0.95) { // foam finger
    box("#ffd166", x + 5, y - 6, 5, 8);
    box("#ffd166", x + 6.5, y - 12, 2, 7);
  } else if (extra > 0.9) { // popcorn
    box("white", x - 3, y + 5, 6, 6);
    box("#e63946", x - 1, y + 5, 2, 6);
    circle("#fff3b0", x - 1.5, y + 4.5, 1.6);
    circle("#fff3b0", x + 1.5, y + 4.5, 1.6);
  } else if (extra > 0.86) { // a sign that says #1
    box("white", x - 8, y - 14, 16, 9);
    pen.fillStyle = teamColor;
    pen.font = "bold 8px system-ui, sans-serif";
    pen.textAlign = "center";
    pen.fillText("#1", x, y - 6.8);
  }
}

// ===== GRASS AND DIRT =====
// Two sets of see-through stripes cross each other to make mowed squares.
function paintGrass(top, fromX, fromY) {
  box(fade(top, 500, "#347f47", grassColor, "#4db868"), 0, top, 800, 500 - top);
  let y = top;
  for (let i = 0; y < 500; i++) {
    const tall = 9 + i * 7;
    if (i % 2) box("rgba(255,255,190,0.10)", 0, y, 800, tall);
    y += tall;
  }
  for (let i = -12; i < 12; i += 2) {
    shape("rgba(0,50,20,0.10)", [[fromX, fromY], [fromX + i * 95, 520], [fromX + (i + 1) * 95, 520]]);
  }
  for (let i = 0; i < 2600; i++) { // thousands of blades of grass
    const bladeY = top + 3 + steadyRandom(i + 0.5) * (497 - top), x = steadyRandom(i) * 800;
    const tall = 1 + ((bladeY - top) / (500 - top)) * 5;
    line(i % 3 ? "rgba(20,90,40,0.35)" : "rgba(190,240,140,0.35)", 0.8, [[x, bladeY], [x + (i % 5) - 2, bladeY - tall]]);
  }
}

// Paint something, but only inside a shape. Like using a stencil!
function paintInside(points, painter) {
  pen.save();
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.clip();
  painter();
  pen.restore();
}

function paintDirt(top, bottom) {
  box(fade(top, bottom, "#a86f42", dirtColor, "#d9a06c"), 0, top, 800, bottom - top);
  for (let i = 0; i < 1500; i++) {
    const x = steadyRandom(i + 0.2) * 800, y = top + steadyRandom(i + 0.9) * (bottom - top);
    circle(i % 2 ? "rgba(110,65,30,0.4)" : "rgba(255,225,180,0.4)", x, y, 0.5 + steadyRandom(i) * 0.9);
  }
  for (let y = top; y < bottom; y += 7) line("rgba(120,70,35,0.12)", 1, [[0, y], [800, y + 3]]); // rake marks
}

function ovalPoints(x, y, wide, tall) {
  const points = [];
  for (let i = 0; i < 48; i++) points.push([x + Math.cos(i * Math.PI / 24) * wide, y + Math.sin(i * Math.PI / 24) * tall]);
  return points;
}

function paintBase(x, y, size) {
  oval("rgba(0,0,0,0.25)", x + 2, y + 6 * size, 15 * size, 5 * size);
  shape("#b8b8b8", [[x - 12 * size, y], [x, y + 6 * size], [x + 12 * size, y], [x + 12 * size, y + 3 * size], [x, y + 9 * size], [x - 12 * size, y + 3 * size]]);
  shape("white", [[x - 12 * size, y], [x, y - 6 * size], [x + 12 * size, y], [x, y + 6 * size]]);
  line("#dee2e6", 0.8, [[x - 7 * size, y], [x, y - 3.5 * size], [x + 7 * size, y], [x, y + 3.5 * size], [x - 7 * size, y]]);
}

// ===== WHAT THE BATTER SEES =====
function paintBattingField() {
  paintFence();
  paintGrass(176, 400, 120);
  const diamond = [[400, 480], [690, 290], [400, 203], [110, 290]];
  shape("rgba(0,40,10,0.25)", diamond.map(([x, y]) => [x, y + 3]));
  paintInside(diamond, () => paintDirt(200, 480));
  paintInside([[400, 385], [555, 290], [400, 236], [245, 290]], () => paintGrass(176, 400, 120));
  paintInside(ovalPoints(400, 440, 190, 50), () => paintDirt(388, 492));
  line("rgba(255,255,255,0.35)", 6, [[8, 176], [378, 424]]); // soft chalk dust
  line("rgba(255,255,255,0.35)", 6, [[792, 176], [422, 424]]);
  line("white", 3, [[8, 176], [378, 424]]);
  line("white", 3, [[792, 176], [422, 424]]);
  oval("rgba(80,45,20,0.45)", 400, 263, 50, 12); // the pitcher's mound
  paintInside(ovalPoints(400, 259, 46, 11), () => paintDirt(240, 275));
  box("white", 388, 257, 24, 3);
  box("#b8b8b8", 388, 260, 24, 1.5);
  for (const side of [-1, 1]) {
    line("rgba(255,255,255,0.85)", 3, [[400 + side * 42, 418], [400 + side * 150, 418],
      [400 + side * 172, 464], [400 + side * 48, 464], [400 + side * 42, 418]]);
    paintOnDeckCircle(400 + side * 315, 440);
    line("rgba(255,255,255,0.8)", 2.5, [[400 + side * 330, 338], [400 + side * 385, 338], [400 + side * 396, 362], [400 + side * 340, 362]]);
  }
  for (let i = 0; i < 26; i++) { // footprints near home plate
    const x = 270 + steadyRandom(i) * 260, y = 415 + steadyRandom(i + 40) * 55;
    oval("rgba(100,58,28,0.3)", x, y, 3.5, 1.6);
  }
  for (const base of baseSpots.slice(1, 4)) paintBase(base.x, base.y, 1);
  oval("rgba(0,0,0,0.2)", 400, 450, 28, 6);
  shape("#b8b8b8", [[378, 438], [400, 450], [422, 438], [422, 442], [400, 455], [378, 442]]);
  shape("white", [[378, 428], [422, 428], [422, 438], [400, 450], [378, 438]]);
  line("#ced4da", 1, [[381, 430], [419, 430], [419, 437], [400, 447], [381, 437], [381, 430]]);
}

function paintOnDeckCircle(x, y) {
  paintInside(ovalPoints(x, y, 46, 15), () => paintDirt(420, 460));
  pen.strokeStyle = "rgba(255,255,255,0.8)";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.ellipse(x, y, 46, 15, 0, 0, Math.PI * 2);
  pen.stroke();
  drawTankPicture(x, y + 3, 1.3); // the team picture
}

function paintFence() {
  box(fade(134, 170, "#24583f", "#0f2f22"), 0, 134, 800, 38);
  for (let x = 0; x <= 800; x += 40) {
    box("rgba(0,0,0,0.3)", x, 136, 1.5, 34);
    box("rgba(255,255,255,0.08)", x + 1.5, 136, 1, 34);
  }
  box(fade(130, 137, "#ffe08a", "#e0a800"), 0, 131, 800, 5);
  pen.font = "bold 13px system-ui, sans-serif";
  pen.textAlign = "center";
  for (const [x, text] of fenceSigns) {
    box("rgba(0,0,0,0.35)", x - 54, 144, 112, 21);
    box(fade(141, 163, "white", "#dbe4ea"), x - 56, 141, 112, 21);
    line(teamColor, 1.5, [[x - 53, 144], [x + 53, 144], [x + 53, 159], [x - 53, 159], [x - 53, 144]]);
    pen.fillStyle = "#1d3557";
    pen.fillText(text, x, 156.5);
  }
  box("#8ac926", 372, 141, 56, 21);
  pen.fillStyle = "#143728";
  pen.fillText("400 ft", 400, 156.5); // how far away the wall is
  paintInside([[0, 168], [800, 168], [800, 178], [0, 178]], () => paintDirt(168, 178));
  for (const x of [8, 792]) {
    line("#b89b00", 6, [[x, 174], [x, 58]]);
    line("#ffee32", 3.5, [[x - 0.7, 174], [x - 0.7, 58]]);
  }
}

// ===== WHAT THE OUTFIELDER SEES =====
function paintFarField() {
  box(fade(134, 184, "#2c4d7c", "#14243f"), 0, 134, 800, 50); // the wall behind home
  box(fade(130, 137, "#ffe08a", "#e0a800"), 0, 131, 800, 5);
  for (const x of [150, 650]) paintDugout(x);
  for (let x = 320; x <= 480; x += 6) line("rgba(255,255,255,0.28)", 0.7, [[x, 136], [x, 184]]);
  for (let y = 138; y <= 184; y += 6) line("rgba(255,255,255,0.28)", 0.7, [[320, y], [480, y]]);
  for (const x of [320, 480]) line("#adb5bd", 3, [[x, 184], [x, 134]]);

  paintGrass(184, 400, 130);
  paintInside([[400, 200], [150, 246], [400, 308], [650, 246]], () => paintDirt(198, 310));
  paintInside([[400, 219], [275, 247], [400, 275], [525, 247]], () => paintGrass(184, 400, 130));
  paintInside(ovalPoints(400, 212, 52, 11), () => paintDirt(200, 224));
  paintInside(ovalPoints(400, 246, 28, 7), () => paintDirt(238, 254));
  line("white", 2, [[400, 212], [0, 285]]);
  line("white", 2, [[400, 212], [800, 285]]);
  for (const base of farBases.slice(0, 4)) paintBase(base.x, base.y, 0.75);
  for (let i = 0; i < 26; i++) { // little clover flowers
    const x = steadyRandom(i + 7) * 800, y = 335 + steadyRandom(i + 77) * 160;
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) circle("white", x + dx, y + dy, 1.6);
    circle("#ffd166", x, y, 1.4);
  }
}

function paintDugout(x) {
  box("#0a1526", x - 85, 144, 170, 40);
  box(fade(138, 146, teamColor, "#8d1c26"), x - 90, 139, 180, 7);
  box("#7f5539", x - 78, 176, 156, 4);
  for (let i = 0; i < 6; i++) { // the team on the bench
    const personX = x - 63 + i * 25;
    box(x < 400 ? teamColor : otherTeamColor, personX - 7, 166, 14, 11);
    circle(skinColor, personX, 160, 5);
    halfCircle(x < 400 ? teamHatColor : otherHatColor, personX, 159, 5.5);
  }
  line("#ced4da", 1.5, [[x - 85, 170], [x + 85, 170]]);
}

// Tall grass right in front of you that blows in the wind.
function drawWindyGrass() {
  for (let i = 0; i < 110; i++) {
    const x = i * 7.4, tall = 9 + steadyRandom(i) * 15;
    const sway = Math.sin(clock() * 1.8 + i * 0.35) * 4;
    line(i % 2 ? "#2c7a42" : "#5cc478", 2, [[x, 502], [x + sway * 0.4, 500 - tall / 2], [x + sway, 500 - tall]]);
  }
}
