// ===== DRAWING HEROES AND MONSTERS =====
// Everybody is made of simple shapes with a dark outline. (0, 0) is the spot between their feet.
function blob(c, x, y, rx, ry, color, line = 3) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = color; c.fill();
  if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
}
function path(c, points, color, line = 3, close = true) {
  c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  if (color) { c.fillStyle = color; c.fill(); }
  if (line) { c.strokeStyle = ink; c.lineWidth = line; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); }
}
function stick(c, x1, y1, x2, y2, wide, color) {
  c.lineCap = "round";
  c.strokeStyle = ink; c.lineWidth = wide + 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = color; c.lineWidth = wide; c.stroke();
}
function shadow(c, wide) { c.fillStyle = "rgba(20,10,30,.32)"; c.beginPath(); c.ellipse(0, 1, wide, wide * 0.42, 0, 0, 7); c.fill(); }
function eyes(c, x, y, gap, size, color = ink) {
  c.fillStyle = color;
  for (const side of [-1, 1]) { c.beginPath(); c.ellipse(x + side * gap, y, size, size * 1.35, 0, 0, 7); c.fill(); }
}

// Remember how far everyone walked, so their feet know when to step.
const strides = new Map();
function strideOf(id, x, y) {
  const s = strides.get(id) || { x, y, walk: 0, moving: 0 };
  const far = Math.hypot(x - s.x, y - s.y);
  if (far < 60) s.walk += far * 0.07;
  s.moving += ((far > 0.35 ? 1 : 0) - s.moving) * 0.25;
  s.x = x; s.y = y;
  strides.set(id, s);
  return s;
}

function drawHero(c, hero, person, time, flash = 0) {
  const step = strideOf("h" + hero.id, hero.x, hero.y), color = heroColors[person.color], skin = heroFaces[person.face], cls = person.cls;
  const back = Math.sin(hero.face) < -0.6, side = Math.cos(hero.face) < 0 ? -1 : 1;
  shadow(c, 21);
  c.save();
  if (hero.down) { c.translate(0, -8); c.rotate(-1.45 * side); c.translate(0, 14 + Math.sin(time * 3) * 1.5); }
  const bob = Math.abs(Math.sin(step.walk)) * 4 * step.moving + (step.moving < 0.2 ? Math.sin(time * 2.4 + hero.id) * 1 : 0);
  // feet
  for (const foot of [-1, 1]) blob(c, foot * 8 + Math.sin(step.walk + foot) * 5 * step.moving, -4 - Math.max(0, Math.sin(step.walk + foot * 1.57)) * 5 * step.moving, 6.5, 5, "#4a3526", 2.5);
  c.translate(0, -bob);
  if (back) drawHeroWeapon(c, hero, cls, side);
  // cape and body
  path(c, [[-13, -34], [13, -34], [17, -8], [-17, -8]], color);
  c.fillStyle = shade(color, -0.25); c.fillRect(-15, -17, 30, 5);
  if (cls === "guardian") { blob(c, -13, -32, 7, 6, "#c9d2dd", 2.5); blob(c, 13, -32, 7, 6, "#c9d2dd", 2.5); }
  // head
  blob(c, 0, -46, 15, 14.5, skin);
  if (!back && !hero.down) { eyes(c, side * 4, -45, 5, 2.3); c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(side * 4, -41, 3.5, 0.3, 2.8); c.stroke(); }
  if (hero.down) { c.strokeStyle = ink; c.lineWidth = 2; for (const e of [-5, 5]) { c.beginPath(); c.arc(e, -45, 3, 0.2, 2.9); c.stroke(); } }
  // hats show the class
  if (cls === "guardian") {
    c.beginPath(); c.arc(0, -48, 16.5, Math.PI, 0); c.closePath(); c.fillStyle = "#c9d2dd"; c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.moveTo(-3, -64); c.quadraticCurveTo(-side * 20, -78, -side * 22, -58); c.quadraticCurveTo(-side * 8, -62, 3, -62); c.closePath(); c.fillStyle = color; c.fill(); c.stroke();
  } else if (cls === "ranger") {
    c.beginPath(); c.arc(0, -47, 17.5, Math.PI * 0.95, Math.PI * 0.05); c.quadraticCurveTo(0, -56, -17, -44); c.closePath(); c.fillStyle = shade(color, -0.2); c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
    path(c, [[-side * 6, -62], [-side * 24, -74], [-side * 13, -56]], "#fff3d6", 2.5);
  } else {
    path(c, [[-13, -55], [13, -55], [-side * 9, -86]], shade(color, -0.1));
    blob(c, 0, -55, 21, 6, shade(color, -0.1));
    c.fillStyle = "#ffe48a"; c.beginPath(); c.arc(side * 2, -65, 3, 0, 7); c.fill();
  }
  if (!back) drawHeroWeapon(c, hero, cls, side);
  c.restore();
  if (flash > 0) { c.globalAlpha = flash * 0.7; blob(c, 0, -32, 22, 34, "#ff5a5a", 0); c.globalAlpha = 1; }
}
function drawHeroWeapon(c, hero, cls, side) {
  if (hero.down) return;
  c.save();
  c.translate(0, -24);
  const swinging = hero.act === "swing", special = hero.act === "special";
  let angle = hero.face;
  if (cls === "guardian") {
    angle += swinging ? -1.5 + Math.min(1, hero.part * 1.7) * 3 : 0.9 * side;
    const sx = Math.cos(hero.face) * 15, sy = Math.sin(hero.face) * 9; // the shield faces forward while charging
    const shieldX = special ? sx * 1.5 : -side * 15;
    c.save(); c.rotate(angle); stick(c, 12, 0, 20, 0, 4, "#7a5230"); path(c, [[20, -5], [50, -4], [58, 0], [50, 4], [20, 5]], "#e9f1f8", 2.5); stick(c, 20, -8, 20, 8, 3, "#ffd24a"); c.restore();
    c.save(); c.translate(shieldX, special ? sy : 4); path(c, [[-11, -13], [11, -13], [11, 3], [0, 14], [-11, 3]], "#ffd24a"); c.fillStyle = "#e4572e"; c.fillRect(-2.5, -9, 5, 16); c.fillRect(-7, -4, 14, 5); c.restore();
  } else if (cls === "ranger") {
    c.rotate(angle);
    const pull = swinging || special ? Math.max(0, 1 - hero.part * 2) * 9 : 0;
    c.strokeStyle = "#fff3d6"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(17, -19); c.lineTo(17 - pull, 0); c.lineTo(17, 19); c.stroke();
    c.strokeStyle = ink; c.lineWidth = 8; c.beginPath(); c.arc(8, 0, 21, -1.15, 1.15); c.stroke(); c.strokeStyle = "#b9793f"; c.lineWidth = 4; c.stroke();
  } else {
    c.translate(side * 14, 0); c.rotate(swinging || special ? angle + 1.57 : 0.12 * side);
    stick(c, 0, 14, 0, -26, 4, "#8a5a35");
    const glow = swinging || special ? 11 : 8;
    c.fillStyle = "rgba(140,220,255,.45)"; c.beginPath(); c.arc(0, -31, glow + 6, 0, 7); c.fill();
    blob(c, 0, -31, glow, glow, "#aeeaff", 2.5);
  }
  c.restore();
}

// ----- Monsters -----
function drawFoe(c, foe, time, flash = 0) {
  const step = strideOf("f" + foe.id, foe.x, foe.y), side = Math.cos(foe.face) < 0 ? -1 : 1, about = monsters[foe.kind];
  const windup = foe.act === "windup" ? foe.part : 0, bob = Math.abs(Math.sin(step.walk)) * 4 * step.moving;
  const frozen = foe.mood & 1, stunned = foe.mood & 2 || foe.act === "dizzy", spawning = foe.mood & 8;
  shadow(c, about.radius * 1.05);
  c.save();
  if (spawning) c.globalAlpha = 0.55;
  if (windup) c.translate(Math.sin(time * 60) * 1.5, 0); // a wiggle that says "watch out!"
  if (drawKind[foe.kind]) drawKind[foe.kind](c, foe, { side, windup, bob, step, time });
  c.restore();
  const tall = about.boss ? 150 : about.radius * 2.6 + 14;
  if (frozen) { c.fillStyle = "rgba(170,230,255,.6)"; roundBox(c, -about.radius - 7, -tall + 8, about.radius * 2 + 14, tall, 9); c.fill(); c.strokeStyle = "#eafaff"; c.lineWidth = 3; c.stroke(); }
  if (flash > 0) { c.globalAlpha = flash * 0.75; blob(c, 0, -tall * 0.4, about.radius * 1.1, tall * 0.42, "#ffffff", 0); c.globalAlpha = 1; }
  if (stunned) for (let i = 0; i < 3; i++) { c.fillStyle = "#ffe14a"; star(c, Math.cos(time * 5 + i * 2.1) * about.radius, -tall + 4 + Math.sin(time * 5 + i * 2.1) * 6, about.boss ? 12 : 6); }
  if (windup || foe.act === "cast") { c.font = `900 ${about.boss ? 40 : 26}px ${letters}`; c.textAlign = "center"; c.lineWidth = 6; c.strokeStyle = ink; c.fillStyle = foe.act === "cast" ? "#e3a6ff" : "#ff6b4a"; const mark = foe.act === "cast" ? "♪" : "!"; c.strokeText(mark, 0, -tall - 2); c.fillText(mark, 0, -tall - 2); }
  if (foe.hp < 1 && !about.boss && !spawning) {
    c.fillStyle = ink; roundBox(c, -20, -tall, 40, 8, 4); c.fill();
    c.fillStyle = "#ff7a66"; roundBox(c, -18, -tall + 2, 36 * foe.hp, 4, 2); c.fill();
  }
}
function star(c, x, y, size) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? size * 0.45 : size, a = i * 0.628 - 1.57; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.fill();
}
function goblinBody(c, { side, bob, step }, skin, shirt, size = 1) {
  c.scale(size, size);
  for (const foot of [-1, 1]) blob(c, foot * 8 + Math.sin(step.walk + foot) * 5 * step.moving, -4, 6, 4.5, shade(skin, -0.3), 2.5);
  c.translate(0, -bob);
  path(c, [[-12, -27], [12, -27], [15, -7], [-15, -7]], shirt);
  for (const ear of [-1, 1]) path(c, [[ear * 12, -42], [ear * 32, -48], [ear * 14, -32]], skin);
  blob(c, 0, -38, 17, 14, skin);
  blob(c, side * 5 - 6, -40, 4.5, 5.5, "#fffbe0", 2); blob(c, side * 5 + 6, -40, 4.5, 5.5, "#fffbe0", 2);
  eyes(c, side * 6.5, -39, 6, 2);
  path(c, [[side * 5 - 5, -30], [side * 5, -27], [side * 5 + 6, -31]], null, 2.5, false);
}
function club(c, foe, windup, long = 24) {
  c.save(); c.translate(0, -20); c.rotate(foe.face + (windup ? -1.4 * Math.min(1, windup * 1.6) : foe.act === "recover" && foe.part < 0.3 ? 1.1 : 0.5));
  stick(c, 12, 0, 12 + long, 0, 7, "#8a5a35"); blob(c, 14 + long, 0, 8, 8, "#a8713f", 3); c.restore();
}
const drawKind = {
  champion(c, foe, { side, windup, bob, step, time }) { // a big goblin with a cape and a golden helmet
    if (foe.act === "windup" && foe.part > 0.65) c.translate(0, -Math.sin(((foe.part - 0.65) / 0.35) * Math.PI) * 45);
    path(c, [[-24, -52], [24, -52], [34 + Math.sin(time * 5) * 4, -4], [-34 + Math.sin(time * 5) * 4, -4]], "#c23b4e");
    c.save(); goblinBody(c, { side, bob, step }, "#6fa04c", "#5a4a8a", 1.75); path(c, [[-16, -46], [16, -46], [13, -58], [0, -66], [-13, -58]], "#ffd24a", 2.5); c.restore();
    c.save(); c.scale(1.6, 1.6); club(c, foe, windup, 26); c.restore();
  },
  dummy(c) {
    stick(c, 0, 0, 0, -30, 6, "#8a5a35"); stick(c, -22, -30, 22, -30, 5, "#8a5a35");
    path(c, [[-14, -38], [14, -38], [17, -12], [-17, -12]], "#d9a441"); blob(c, 0, -50, 15, 14, "#f0dcae");
    path(c, [[-20, -58], [20, -58], [8, -62], [2, -80], [-9, -62]], "#7b5cd6"); eyes(c, 0, -49, 5, 2.2);
  },
  goblin(c, foe, how) { goblinBody(c, how, "#86c25a", "#b0603c"); club(c, foe, how.windup); },
  imp(c, foe, how) { goblinBody(c, how, "#d57ad0", "#5b3f86", 0.72); club(c, foe, how.windup, 14); },
  shieldbearer(c, foe, how) {
    goblinBody(c, how, "#6fa857", "#6c7690", 1.12);
    c.beginPath(); c.arc(0, -42, 17, Math.PI, 0); c.closePath(); c.fillStyle = "#98a4b8"; c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
    path(c, [[-4, -59], [0, -70], [4, -59]], "#ffd24a", 2.5);
    const low = foe.act === "recover" || foe.mood & 3 ? 1 : 0; // the shield drops when it's safe to hit
    c.save(); c.translate(Math.cos(foe.face) * 22, -20 + Math.sin(foe.face) * 14 + low * 16); if (low) c.rotate(1.1);
    roundBox(c, -15, -20, 30, 40, 8); c.fillStyle = "#a8713f"; c.fill(); c.strokeStyle = ink; c.lineWidth = 3.5; c.stroke(); blob(c, 0, 0, 7, 7, "#ffd24a", 2.5); c.restore();
  },
  bomber(c, foe, how) {
    goblinBody(c, how, "#e0a04a", "#54607a");
    c.fillStyle = "#5a4632"; c.fillRect(-17, -48, 34, 5); blob(c, how.side * 5 - 7, -41, 6.5, 6.5, "#9fe3ff", 2.5); blob(c, how.side * 5 + 7, -41, 6.5, 6.5, "#9fe3ff", 2.5);
    if (foe.act !== "recover") bombShape(c, how.side * 20, -24, 10, how.time);
  },
  shaman(c, foe, how) {
    const { side, bob, time } = how, lift = foe.act === "cast" ? 6 + Math.sin(time * 10) * 2 : 0;
    c.translate(0, -bob - lift);
    path(c, [[-11, -34], [11, -34], [19, -2], [-19, -2]], "#7b4fb0");
    path(c, [[-7, -52], [-22, -72], [-2, -58], [0, -80], [4, -58], [22, -72], [8, -52]], "#ff9f5a", 2.5);
    blob(c, 0, -43, 14, 15, "#f3e6d0"); eyes(c, side * 3, -44, 5, 3, "#7b2fb0"); path(c, [[-6, -35], [6, -35]], null, 3, false);
    stick(c, side * 22, 0, side * 22, -46, 4, "#8a5a35"); blob(c, side * 22, -52, 8, 8, foe.act === "cast" ? "#ff9cff" : "#b98cff", 2.5);
  },
  slime(c, foe, how) { jelly(c, foe, how, 27, "#5fd38a"); },
  blob(c, foe, how) { jelly(c, foe, how, 16, "#8fe36b"); },
  mudwhump(c, foe, { side, windup, time, bob }) {
    const squash = windup ? 1 + windup * 0.12 : foe.act === "dizzy" ? 0.9 + Math.sin(time * 6) * 0.03 : 1 + Math.sin(time * 2) * 0.02;
    c.scale(2 - squash, squash); c.translate(0, -bob);
    const mud = "#8a6248", reach = windup ? -50 * windup : 0;
    for (const hand of [-1, 1]) blob(c, hand * 72 + Math.cos(foe.face) * 14, -34 + reach + (hand > 0 ? 6 : 0), 23, 21, shade(mud, -0.08), 4);
    c.beginPath(); c.moveTo(-62, 0); c.bezierCurveTo(-78, -70, -46, -128, 0, -128); c.bezierCurveTo(46, -128, 78, -70, 62, 0); c.quadraticCurveTo(0, 16, -62, 0); c.fillStyle = mud; c.fill(); c.strokeStyle = ink; c.lineWidth = 4.5; c.stroke();
    c.fillStyle = "#79a857"; for (const [x, y, r] of [[-30, -112, 17], [6, -124, 20], [34, -104, 14]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    blob(c, side * 14 - 17, -82, 13, 15, "#fff4c2", 3.5); blob(c, side * 14 + 17, -82, 13, 15, "#fff4c2", 3.5);
    if (foe.act === "dizzy") { c.strokeStyle = ink; c.lineWidth = 3.5; for (const e of [-17, 17]) { c.beginPath(); c.arc(side * 14 + e, -82, 6, time * 8, time * 8 + 4.5); c.stroke(); } } else eyes(c, side * 19, -80, 17, 5);
    path(c, [[side * 14 - 26, -103], [side * 14 - 6, -96]], null, 5, false); path(c, [[side * 14 + 26, -103], [side * 14 + 6, -96]], null, 5, false);
    c.beginPath(); c.ellipse(side * 14, -50, 22, windup ? 15 : 7, 0, 0, 7); c.fillStyle = "#3a2030"; c.fill(); c.lineWidth = 3.5; c.stroke();
    path(c, [[-26, -126], [-30, -156], [-13, -141], [0, -163], [13, -141], [30, -156], [26, -126]], "#ffd24a", 4); blob(c, 0, -136, 5, 5, "#e4572e", 2.5);
  },
};
function jelly(c, foe, { side, windup, time }, size, color) {
  const jump = windup ? Math.sin(Math.max(0, windup - 0.45) * 1.8 * Math.PI) * size * 1.3 : 0, squash = 1 + Math.sin(time * 5 + foe.id) * 0.07 - (windup && windup < 0.45 ? 0.25 : 0);
  c.translate(0, -Math.max(0, jump)); c.scale(2 - squash, squash);
  c.beginPath(); c.moveTo(-size, 0); c.bezierCurveTo(-size * 1.15, -size * 1.9, size * 1.15, -size * 1.9, size, 0); c.quadraticCurveTo(0, size * 0.3, -size, 0);
  c.globalAlpha *= 0.92; c.fillStyle = color; c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
  c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.ellipse(-size * 0.4, -size, size * 0.2, size * 0.13, -0.6, 0, 7); c.fill();
  eyes(c, side * size * 0.2, -size * 0.65, size * 0.3, size * 0.12);
}
function bombShape(c, x, y, size, time) {
  blob(c, x, y, size, size, "#3a3350", 2.5); c.strokeStyle = "#caa06a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - size); c.quadraticCurveTo(x + 3, y - size - 7, x + 9, y - size - 6); c.stroke();
  c.fillStyle = Math.sin(time * 30) > 0 ? "#ffe14a" : "#ff7a3a"; star(c, x + 10, y - size - 6, 6);
}
