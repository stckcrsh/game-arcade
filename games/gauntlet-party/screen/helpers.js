// ===== DRAWING the Warden, the Engineer and the Spiritbinder: helpers, weapons, looks and sounds =====
// images/helpers.png has one row for each helper: stand, move, move, hit. (0, 0) is the spot between its feet.
const helperRow = { treant: 0, turret: 1, miniTurret: 1, drone: 2, ghost: 3, soulGuard: 4 };
const helperLooks = { // size, how high it floats, and the color of the ring on the floor
  treant: { size: 1.3, up: 0, glow: "120,225,110", wide: 34 },
  turret: { size: 1.05, up: 0, glow: "255,200,80", wide: 30 },
  miniTurret: { size: 0.72, up: 0, glow: "255,200,80", wide: 21 },
  drone: { size: 0.85, up: 40, glow: "94,203,255", wide: 18 },
  ghost: { size: 0.8, up: 12, glow: "168,244,255", wide: 18 },
  soulGuard: { size: 1.3, up: 10, glow: "201,178,255", wide: 32 },
};
function drawHelper(c, ally, person, time) {
  const { size, up, glow, wide } = helperLooks[ally.kind], big = talentBonus(person).petBig ? 1.2 : 1, step = strideOf("ally" + ally.id, ally.x, ally.y), hitting = ally.act === "swing" || ally.act === "cast";
  c.fillStyle = `rgba(${glow},.3)`; c.beginPath(); c.ellipse(0, 2, wide * big, wide * 0.47 * big, 0, 0, 7); c.fill();
  c.strokeStyle = `rgba(${glow},.95)`; c.lineWidth = 3; c.setLineDash([7, 6]); c.lineDashOffset = -time * 20; c.stroke(); c.setLineDash([]);
  shadow(c, wide * 0.6);
  if (ally.left < 0.12 && Math.sin(time * 24) > 0) c.globalAlpha = 0.4; // almost done
  else if (ally.kind === "ghost") c.globalAlpha = 0.88;
  if (up) c.translate(0, -up + Math.sin(time * 4 + ally.id) * 4);
  if (hitting && !/urret/.test(ally.kind) && ally.kind !== "drone") { const jump = Math.sin(Math.min(1, ally.part) * Math.PI) * 13; c.translate(Math.cos(ally.face) * jump, Math.sin(ally.face) * jump * 0.6); }
  c.scale(size * big * (Math.cos(ally.face) < 0 ? -1 : 1), size * big);
  const quick = ally.kind === "drone" ? 22 : 8, moves = ally.kind !== "treant" || step.moving > 0.4;
  stamp(c, art.helpers, 80, hitting ? 3 : moves ? 1 + (Math.floor(time * quick + ally.id) % 2) : 0, helperRow[ally.kind], -40, -66);
}

// ----- Shots -----
const shotGlow = { leaf: "150,235,130", gear: "255,210,110", wisp: "168,244,255", card: "255,200,220" };
function drawNewShot(c, shot, time) {
  c.fillStyle = `rgba(${shotGlow[shot.kind]},.5)`;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(-9 - i * 8, Math.sin(time * 18 + i * 1.7) * 4, 6 - i, 0, 7); c.fill(); }
  if (shot.kind === "gear" || shot.kind === "card") c.rotate(time * 14);
  if (shot.kind === "leaf") c.rotate(Math.sin(time * 16) * 0.35);
  pixelPicture(c, shot.kind, 0, 0, 2.3);
}

// ----- Weapons in the hand -----
// swinging: a normal attack. part: how far along it is, from 0 to 1.
const newWeapons = {
  sprout(c, hero, { cell, glow, side, swinging, special, time }) {
    c.translate(side * 21, 0); c.rotate(swinging || special ? hero.face + 1.57 : 0.1 * side);
    c.fillStyle = `rgba(${glow === "140,230,255" ? "170,240,130" : glow},.35)`; c.beginPath(); c.arc(0, -30, swinging || special ? 19 : 11 + Math.sin(time * 4) * 2, 0, 7); c.fill();
    drawWeapon(c, cell, 31, 46, 0.85);
  },
  whip(c, hero, { cell, side, swinging, part }) {
    if (!swinging) { c.translate(side * 21, 4); c.rotate(0.2 * side); drawWeapon(c, cell, 32, 52, 0.72); return; }
    const long = Math.sin(Math.min(1, part * 1.25) * Math.PI) * 135, way = hero.face - 0.6 + part * 1.2, snow = cell === itemCell.snowWhip;
    c.rotate(way); // the vine flies out, and curls a little
    for (const [color, wide] of [[ink, 11], [snow ? "#a8ecff" : "#5fc25a", 6]]) { c.strokeStyle = color; c.lineWidth = wide; c.lineCap = "round"; c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(long * 0.6, -34 * (1 - part), 14 + long, 10 - part * 20); c.stroke(); }
    c.lineCap = "butt";
    pixelPicture(c, "flower", 14 + long, 10 - part * 20, 3, snow ? "#ffffff" : "#ff8ac2");
  },
  tosser(c, hero, { cell, swinging, special, part }) {
    const kick = swinging || special ? Math.max(0, 1 - part * 2) * 9 : 0;
    c.rotate(hero.face); c.translate(20 - kick, 2); c.scale(1, Math.cos(hero.face) < 0 ? -1 : 1); drawWeapon(c, cell, 28, 40, 0.76);
  },
  wrench(c, hero, { cell, side, swinging, part }) {
    if (swinging) { c.rotate(hero.face - 1.5 + Math.min(1, part * 1.7) * 3 + Math.PI / 2); drawWeapon(c, cell, 32, 68, 1.05); return; }
    c.translate(side * 21, 4); c.rotate(side * 0.3); drawWeapon(c, cell, 32, 54, 0.72);
  },
  lantern(c, hero, { cell, glow, side, swinging, special, part, time }) { // it hangs from the hand and swings
    const out = swinging || special ? Math.sin(part * Math.PI) * 16 : 0;
    c.translate(side * 21 + Math.cos(hero.face) * out, 2 + Math.sin(hero.face) * out); c.rotate(Math.sin(time * 3) * 0.12 - out * 0.03 * side);
    c.fillStyle = `rgba(${glow},.35)`; c.beginPath(); c.arc(0, 17, 17 + Math.sin(time * 4) * 2 + out * 0.5, 0, 7); c.fill();
    drawWeapon(c, cell, 32, 8, 0.58);
  },
  bell(c, hero, { cell, side, swinging, part }) {
    const ding = swinging ? Math.sin(part * Math.PI * 4) * (1 - part) * 0.9 : 0, up = swinging ? Math.sin(Math.min(1, part * 1.6) * Math.PI) * 20 : 0;
    c.translate(side * 21, 2 - up); c.rotate(ding); drawWeapon(c, cell, 32, 10, 0.58 + up * 0.008);
  },
};

// ----- A ghost is inside you! -----
function drawPossessed(c, hero, time) {
  const light = c.createRadialGradient(hero.x, hero.y - 26, 6, hero.x, hero.y - 26, 52);
  light.addColorStop(0, "rgba(200,250,255,.95)"); light.addColorStop(0.6, "rgba(120,90,255,.6)"); light.addColorStop(1, "rgba(150,120,255,0)");
  c.fillStyle = light; c.beginPath(); c.arc(hero.x, hero.y - 26, 52, 0, 7); c.fill();
  for (let i = 0; i < 3; i++) { const way = time * 3 + i * 2.1; pixelPicture(c, "wisp", hero.x + Math.cos(way) * 36, hero.y - 26 + Math.sin(way) * 17, 1.8); }
}

// ----- On the floor -----
const spread = (zone, count, i, wide = 0.86) => { const way = i * 2.4, far = Math.sqrt((i + 0.5) / count) * zone.r * wide; return [zone.x + Math.cos(way) * far, zone.y + Math.sin(way) * far]; };
Object.assign(farSpecials, {
  grove(c, zone, time) {
    c.globalAlpha = zone.part > 0.88 && Math.sin(time * 20) > 0 ? 0.5 : 1;
    drawGoodCircle(c, zone, "#8fe36b", "rgba(120,225,110,.3)", [4, 10]);
    for (let i = 0; i < 15; i++) {
      const [x, y] = spread(zone, 15, i), sway = Math.sin(time * 2 + i) * 2, grown = Math.min(1, zone.part * 22);
      if (i % 3 === 2) { pixelPicture(c, "flower", x + sway, y - 3, 2 * grown, ["#ff8ac2", "#ffffff", "#ffd24a"][i % 5 % 3]); continue; }
      c.fillStyle = ink; c.beginPath(); c.moveTo(x - 11 * grown, y + 3); c.lineTo(x + sway, y - 25 * grown); c.lineTo(x + 11 * grown, y + 3); c.fill();
      c.fillStyle = i % 2 ? "#5fc25a" : "#4aa95a"; c.beginPath(); c.moveTo(x - 8 * grown, y + 1); c.lineTo(x + sway, y - 20 * grown); c.lineTo(x + 8 * grown, y + 1); c.fill();
    }
    c.globalAlpha = 1;
  },
  vines(c, zone, time) {
    c.globalAlpha = zone.part > 0.85 && Math.sin(time * 20) > 0 ? 0.5 : 1;
    drawGoodCircle(c, zone, "#5fc25a", "rgba(60,140,70,.32)", [10, 8]);
    for (let i = 0; i < 17; i++) {
      const [x, y] = spread(zone, 17, i), turn = i % 2 ? 1 : -1, tall = 32 * Math.min(1, zone.part * 25), bend = Math.sin(time * 3 + i) * 4;
      for (const [color, wide] of [[ink, 9], ["#5fc25a", 5]]) { c.strokeStyle = color; c.lineWidth = wide; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y + 4); c.bezierCurveTo(x - 12 * turn, y - tall * 0.4, x + 12 * turn + bend, y - tall, x - 4 * turn + bend, y - tall); c.stroke(); }
      if (i % 3 === 0) pixelPicture(c, "flower", x - 4 * turn + bend, y - tall, 2, "#ff8ac2");
    }
    c.lineCap = "butt"; c.globalAlpha = 1;
  },
  mine(c, zone, time) {
    const size = zone.half ? 1.5 : 1; // the MEGA mine
    c.strokeStyle = "rgba(94,203,255,.5)"; c.lineWidth = 3; c.setLineDash([7, 9]); c.beginPath(); c.arc(zone.x, zone.y, zone.r, 0, 7); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(zone.x, zone.y - 4); c.scale(size, size * 0.8);
    c.fillStyle = ink; for (let i = 0; i < 8; i++) { const way = i * 0.785; c.fillRect(Math.cos(way) * 18 - 5, Math.sin(way) * 18 - 5, 10, 10); }
    c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill(); c.fillStyle = "#8fa0c8"; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill();
    c.fillStyle = "#dfeaf5"; c.beginPath(); c.arc(-3, -4, 10, 0, 7); c.fill();
    c.fillStyle = Math.sin(time * (zone.part > 0.85 ? 22 : 6)) > 0 ? "#5ecbff" : "#2f6fd0"; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill();
    c.restore();
  },
});

// A quick line of light from one spot to another. "v" has how far right and how far down packed in one number.
function zapSparks(n, colors) {
  const right = Math.floor(n.v / 1000) - 500, down = (n.v % 1000) - 500, steps = Math.max(4, Math.min(12, Math.round(Math.hypot(right, down) / 26)));
  for (let i = 1; i <= steps; i++) burst(n.x + (right * i) / steps, n.y - 24 + (down * i) / steps, i === steps ? 7 : 1, colors, i === steps ? 170 : 14, i === steps ? 6 : 7, 0);
}
Object.assign(newsLooks, {
  leafHeal: (n) => burst(n.x, n.y - 40, 9, ["#8fe36b", "#d8ffb8", "#fff"], 110, 6, 90),
  groveUp: (n) => { ring(n.x, n.y, n.v, "150,235,130", 0.7); burst(n.x, n.y, 24, ["#8fe36b", "#ff8ac2", "#fff"], 250, 7, 100); },
  vinesUp: (n, mine) => { ring(n.x, n.y, n.v, "120,225,110", 0.5); burst(n.x, n.y, 28, ["#5fc25a", "#8fe36b", "#a8713f"], 320, 8, 140); shake = Math.max(shake, mine ? 7 : 2); },
  treeUp: (n, mine) => { ring(n.x, n.y, 100, "150,235,130", 0.6); burst(n.x, n.y - 30, 30, ["#5fc25a", "#9be86b", "#ff8ac2", "#a8713f"], 260, 8, 120); shake = Math.max(shake, mine ? 6 : 2); },
  built: (n) => { ring(n.x, n.y, 80, "255,210,110", 0.5); burst(n.x, n.y - 16, 22, ["#ffc23c", "#fff", "#8fa0c8"], 230, 6, 90); },
  pew: (n) => zapSparks(n, ["#ffe14a", "#fff", "#5ecbff"]),
  shells: (n) => { ring(n.x, n.y, n.v, "255,226,90", 0.3); burst(n.x, n.y - 10, 10, ["#ffe14a", "#fff"], 210, 6, 40); },
  echoHit: (n) => { ring(n.x, n.y, 44, "168,244,255", 0.35); burst(n.x, n.y - 20, 9, ["#a8f4ff", "#c9b2ff", "#fff"], 160, 6, 50); },
  ghostsUp: (n) => { ring(n.x, n.y, 90, "168,244,255", 0.6); burst(n.x, n.y - 24, 24, ["#a8f4ff", "#c9b2ff", "#fff"], 210, 7, 120); },
  possess: (n) => { ring(n.x, n.y, 90, "201,178,255", 0.6); burst(n.x, n.y - 30, 26, ["#a8f4ff", "#c9b2ff", "#fff"], 190, 7, 150); },
  soulBurst: (n, mine) => { ring(n.x, n.y, n.v, "168,244,255", 0.35); burst(n.x, n.y - 14, 14, ["#a8f4ff", "#c9b2ff", "#fff"], 260, 7, 50); shake = Math.max(shake, mine ? 3 : 1); },
  soulWave: (n, mine) => { ring(n.x, n.y, n.v, "201,178,255", 0.6); ring(n.x, n.y, n.v * 0.6, "255,255,255", 0.4); burst(n.x, n.y - 10, 26, ["#a8f4ff", "#c9b2ff", "#fff"], 330, 8, 60); shake = Math.max(shake, mine ? 7 : 3); },
});
Object.assign(newsSounds, {
  leaf: (m) => playSound(620, 880, 0.08, "sine", m ? 0.08 : 0.02),
  gear: (m) => { playSound(260, 180, 0.06, "square", m ? 0.05 : 0.015); playSound(1200, 900, 0.04, "triangle", m ? 0.05 : 0.015); },
  wisp: (m) => playSound(520, 760, 0.14, "sine", m ? 0.07 : 0.02),
  leafHeal: (m) => m && playTune([988, 1318], 0.06, 0.05),
  groveUp: () => playTune([523, 659, 784, 988, 1175], 0.07, 0.08),
  vinesUp: (m) => { playSound(90, 240, 0.3, "sawtooth", m ? 0.09 : 0.04); if (m) buzz(35); },
  treeUp: (m) => { playSound(80, 160, 0.4, "square", m ? 0.09 : 0.04); playTune([392, 523, 659], 0.09, 0.07); if (m) buzz(35); },
  built: () => playTune([523, 523, 784], 0.06, 0.07),
  pew: (m) => playSound(1100, 420, 0.07, "square", m ? 0.028 : 0.01),
  shells: (m) => playSound(500, 120, 0.12, "sawtooth", m ? 0.05 : 0.02),
  echoHit: (m) => m && playSound(880, 440, 0.2, "sine", 0.05),
  ghostsUp: () => playTune([659, 622, 784, 740], 0.08, 0.07),
  possess: () => playTune([392, 587, 784, 1175], 0.06, 0.08),
  soulBurst: (m) => playSound(700, 180, 0.18, "sine", m ? 0.08 : 0.03),
  soulWave: (m) => { playSound(300, 70, 0.45, "sine", m ? 0.12 : 0.05); if (m) buzz(35); },
});
