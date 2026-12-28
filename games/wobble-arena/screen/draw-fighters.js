// ===== DRAWING FIGHTERS, GOBLINS AND ITEMS =====
// Everything here draws around (0, 0), which is the spot between the feet.
function oval(pen, x, y, wide, tall, color) {
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fillStyle = color;
  pen.fill();
}
function shape(pen, points, color) {
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
  pen.fillStyle = color;
  pen.fill();
}

// Every hat has its own outline, so you can tell players apart without colors.
const drawHat = {
  ears(pen, c) { for (const s of [-1, 1]) { oval(pen, s * 15, -56, 8, 17, c.body); oval(pen, s * 15, -55, 4, 11, "#ffd9e4"); } },
  horns(pen) { for (const s of [-1, 1]) shape(pen, [[s * 10, -45], [s * 23, -38], [s * 28, -62]], "#fff3d6"); },
  antenna(pen, c) {
    pen.strokeStyle = c.dark; pen.lineWidth = 4; pen.beginPath(); pen.moveTo(0, -46); pen.quadraticCurveTo(8, -60, 0, -68); pen.stroke();
    oval(pen, 0, -72, 7, 7, "#fffb9e");
  },
  mohawk(pen, c) { shape(pen, [[-20, -40], [-16, -62], [-8, -50], [0, -72], [7, -51], [16, -63], [20, -40]], c.dark); },
  cap(pen, c) {
    pen.beginPath(); pen.ellipse(0, -40, 24, 17, 0, Math.PI, 0); pen.fillStyle = c.dark; pen.fill();
    oval(pen, 20, -40, 18, 5, c.dark); oval(pen, 0, -57, 4, 3, "#fff");
  },
  crown(pen) { shape(pen, [[-19, -40], [-21, -63], [-9, -52], [0, -67], [9, -52], [21, -63], [19, -40]], "#ffd23f"); oval(pen, 0, -48, 4, 4, "#ff5d5d"); },
  leaf(pen) {
    pen.strokeStyle = "#3d8b4f"; pen.lineWidth = 4; pen.beginPath(); pen.moveTo(0, -46); pen.lineTo(0, -56); pen.stroke();
    for (const s of [-1, 1]) { pen.save(); pen.translate(s * 11, -61); pen.rotate(s * -0.45); oval(pen, 0, 0, 13, 7, "#69d07a"); pen.restore(); }
  },
  bun(pen, c) { oval(pen, 0, -55, 13, 12, c.dark); oval(pen, 0, -44, 15, 5, "#fff"); },
};

// f needs: face, wobble, down, windup, swing, holding, walkX, walkY
function drawFighter(pen, f, look, time, flash = false) {
  const color = fighterColors[look.color];
  const walking = Math.hypot(f.walkX, f.walkY) > 40;
  const bob = walking ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 3 + f.id) * 1.2;
  const wobble = Math.sin(time * 15) * Math.pow(f.wobble / 100, 1.3) * 0.42; // the wobblier, the wigglier
  const aimX = Math.cos(f.face), aimY = Math.sin(f.face);

  pen.save();
  if (f.down > 0) { pen.translate(0, -14); pen.rotate(aimX >= 0 ? -1.4 : 1.4); pen.translate(0, 22); } else pen.rotate(wobble);
  // Feet
  const step = walking ? Math.sin(time * 13) * 6 : 0;
  oval(pen, -11 + step, -3, 9, 6, color.dark);
  oval(pen, 11 - step, -3, 9, 6, color.dark);
  pen.translate(0, -bob);
  // Hands: together overhead when holding, pulled back before a hit, then pushed out
  let reach = 24;
  if (f.windup > 0 || f.hold > 0) reach = 6;
  if (f.swing > 0) reach = 50;
  const tired = !f.casting && f.recover > 0; // arms hang down while you recover: that's the time to get them!
  const shake = f.hold > chargeRules.tapSeconds ? Math.sin(time * 60) * 2 : 0;
  const hands = tired && !f.holding ? [[-24, -9], [24, -9]] : f.holding ? [[-17, -52], [17, -52]]
    : [-1, 1].map((s) => [aimX * reach - aimY * 17 * s + shake, -22 + (aimY * reach + aimX * 17 * s) * 0.6]);
  const drawHands = () => {
    hands.forEach(([x, y]) => oval(pen, x, y, 9, 9, color.dark));
    if (!f.holding) drawHeldWeapon(pen, f, hands, time);
  };
  const handsBehind = aimY < -0.3 && !f.holding;
  if (handsBehind) drawHands();
  if (f.holding) drawWeaponOnBack(pen, f, time);
  // Body
  oval(pen, 0, -25, 27, 25, color.dark);
  oval(pen, 0, -27, 26, 24, flash ? "#ffffff" : color.body);
  oval(pen, -9, -38, 7, 4, "rgba(255,255,255,.45)");
  drawHat[fighterHats[look.hat]](pen, color);
  // Googly eyes look where you're going. Very wobbly eyes roll around.
  if (aimY > -0.75) {
    const rolling = f.wobble > 75 || f.down > 0;
    for (const s of [-1, 1]) {
      const x = s * 9 + aimX * 9, y = -29 + aimY * 4;
      oval(pen, x, y, 7.5, 8.5, "#fff");
      const lookX = rolling ? Math.cos(time * 12 + s) * 3.5 : aimX * 3, lookY = rolling ? Math.sin(time * 12 + s) * 3.5 : aimY * 3;
      oval(pen, x + lookX, y + lookY, 3.6, 4, "#1b1f3b");
    }
  }
  if (!handsBehind) drawHands();
  if (tired) oval(pen, 24, -48 + (time * 40) % 14, 3.5, 5, "#9fe0ff"); // a drop of sweat
  pen.restore();
  if (f.down > 0) drawStars(pen, time);
}
function drawStars(pen, time) {
  pen.fillStyle = "#ffd23f";
  pen.font = "bold 18px sans-serif";
  pen.textAlign = "center";
  for (let i = 0; i < 3; i++) {
    const turn = time * 6 + i * 2.1;
    pen.fillText("★", Math.cos(turn) * 24, -48 + Math.sin(turn) * 7);
  }
}

function drawGoblin(pen, f, time, flash = false) {
  const walking = Math.hypot(f.walkX, f.walkY) > 25;
  const aimX = Math.cos(f.face), aimY = Math.sin(f.face);
  const skin = flash ? "#fff" : "#8fcf5a", dark = "#56893a";
  pen.save();
  if (f.down > 0) { pen.translate(0, -10); pen.rotate(aimX >= 0 ? -1.4 : 1.4); pen.translate(0, 16); }
  else pen.rotate(Math.sin(time * 15) * f.wobble / 100 * 0.4 + (walking ? Math.sin(time * 9) * 0.09 : 0));
  const step = walking ? Math.sin(time * 11) * 5 : 0;
  oval(pen, -8 + step, -2, 7, 5, dark);
  oval(pen, 8 - step, -2, 7, 5, dark);
  for (const s of [-1, 1]) shape(pen, [[s * 14, -34], [s * 40, -40 + Math.sin(time * 8) * 2], [s * 15, -20]], dark);
  oval(pen, 0, -14, 15, 14, "#a5713f");
  oval(pen, 0, -28, 20, 17, skin);
  if (f.team >= 0) { pen.fillStyle = teamColors[f.team].color; pen.fillRect(-16, -17, 32, 7); } // team scarf
  if (aimY > -0.75) {
    for (const s of [-1, 1]) { oval(pen, s * 7 + aimX * 6, -31, 5.5, 6, "#fffbd1"); oval(pen, s * 7 + aimX * 8, -30 + aimY * 2, 2.6, 3, "#1b1f3b"); }
    oval(pen, aimX * 10, -23, 4, 3, dark);
  }
  if (f.holding) for (const s of [-1, 1]) oval(pen, s * 13, -44, 6, 6, dark);
  pen.restore();
  if (f.down > 0) drawStars(pen, time);
}

const drawItem = {
  crate(pen) {
    pen.fillStyle = "#a86a35"; pen.fillRect(-20, -22, 40, 24);
    pen.fillStyle = "#d9944f"; pen.fillRect(-20, -38, 40, 17);
    pen.strokeStyle = "#7c4a21"; pen.lineWidth = 3; pen.strokeRect(-18.5, -36.5, 37, 37);
    pen.beginPath(); pen.moveTo(-18, -20); pen.lineTo(18, -20); pen.moveTo(-18, -1); pen.lineTo(18, -19); pen.stroke();
  },
  barrel(pen) {
    oval(pen, 0, -2, 21, 9, "#4b5474"); pen.fillStyle = "#6d789f"; pen.fillRect(-21, -38, 42, 36);
    pen.fillStyle = "#ff9a3d"; pen.fillRect(-21, -27, 42, 11);
    oval(pen, 0, -38, 21, 9, "#98a3cb"); oval(pen, 0, -38, 14, 5, "#4b5474");
  },
  orb(pen, time) {
    const glow = 30 + Math.sin(time * 5) * 4;
    oval(pen, 0, -18, glow, glow, "rgba(213,139,255,.28)");
    oval(pen, 0, -18, 18, 18, "#b45cff"); oval(pen, 0, -18, 12, 12, "#e2b3ff"); oval(pen, -5, -24, 4, 4, "#fff");
  },
  supply(pen) {
    oval(pen, 0, -14, 19, 16, "#c99a5b"); shape(pen, [[-9, -26], [9, -26], [13, -38], [-13, -38]], "#c99a5b");
    pen.fillStyle = "#7c4a21"; pen.fillRect(-9, -29, 18, 4);
    pen.font = "bold 18px sans-serif"; pen.textAlign = "center"; pen.fillStyle = "#ffe27a"; pen.fillText("★", 0, -8);
  },
};

// A little portrait for the menus
function drawPortrait(canvas, look, time = 0) {
  const pen = canvas.getContext("2d"), size = canvas.width;
  pen.clearRect(0, 0, size, size);
  pen.save();
  pen.translate(size / 2, size * 0.86);
  pen.scale(size / 92, size / 92);
  oval(pen, 0, 0, 26, 8, "rgba(0,0,0,.25)");
  drawFighter(pen, { id: 1, face: 0.9, wobble: 0, down: 0, windup: 0, swing: 0, holding: 0, walkX: 0, walkY: 0 }, look, time);
  pen.restore();
}
