// ===== DRAWING the Berserker and the Trickster: weapons, clones, looks and sounds =====
Object.assign(newWeapons, { // see screen/helpers.js
  axe(c, hero, { cell, side, swinging, part }) {
    if (swinging) { c.rotate(hero.face - 1.6 + Math.min(1, part * 1.7) * 3.2 + Math.PI / 2); drawWeapon(c, cell, 32, 68, 1.12); return; }
    c.translate(side * 22, 4); c.rotate(side * 0.3); drawWeapon(c, cell, 32, 50, 0.86);
  },
  anchor(c, hero, { cell, side, swinging, part }) { // up over the shoulder, then BONK, like the hammer
    if (swinging) { const lift = part < 0.34 ? Math.sin((part / 0.34) * 1.57) : Math.max(0, 1 - (part - 0.34) / 0.14); c.rotate(hero.face + Math.PI / 2 - side * 2.1 * lift); drawWeapon(c, cell, 32, 62, 1.25); return; }
    c.translate(side * 22, 6); c.rotate(side * 0.25); drawWeapon(c, cell, 32, 50, 0.88);
  },
  daggers(c, hero, { cell, side, swinging, part }) { // one in each hand
    const out = swinging ? Math.sin(part * Math.PI) : 0;
    c.save(); c.translate(-side * 18, 6); c.rotate(-side * 0.5); drawWeapon(c, cell, 32, 50, 0.5); c.restore();
    if (swinging) { c.rotate(hero.face - 1.2 + Math.min(1, part * 1.6) * 2.4 + Math.PI / 2); c.translate(0, -12 * out); drawWeapon(c, cell, 32, 56, 0.85); return; }
    c.translate(side * 19, 5); c.rotate(side * 0.5); drawWeapon(c, cell, 32, 50, 0.55);
  },
  cards(c, hero, { cell, side, swinging, special, part }) {
    const out = swinging || special ? Math.sin(part * Math.PI) * 15 : 0;
    c.translate(side * 20 + Math.cos(hero.face) * out, 4 + Math.sin(hero.face) * out); c.rotate(side * (0.15 + out * 0.03)); drawWeapon(c, cell, 32, 48, 0.62);
  },
});

// ----- Glows around a hero. The number comes from "glowing" in online/messages.js -----
const heroGlows = { 1: drawPossessed, 2: drawRage, 3: drawQuick, 4: () => {} };
function drawRage(c, hero, time) {
  const light = c.createRadialGradient(hero.x, hero.y - 24, 6, hero.x, hero.y - 24, 50);
  light.addColorStop(0, "rgba(255,240,150,.9)"); light.addColorStop(0.55, "rgba(255,120,50,.6)"); light.addColorStop(1, "rgba(255,80,40,0)");
  c.fillStyle = light; c.beginPath(); c.arc(hero.x, hero.y - 24, 50, 0, 7); c.fill();
  for (let i = 0; i < 6; i++) { const up = (time * 1.7 + i / 6) % 1, x = hero.x + Math.sin(i * 2.4) * 28, size = 9 * (1 - up); c.fillStyle = i % 2 ? "#ffb02e" : "#ff6a3c"; c.fillRect(x - size / 2, hero.y - 6 - up * 58, size, size); }
}
function drawQuick(c, hero, time) { // little puffs behind the feet
  for (let i = 0; i < 4; i++) { const old = (time * 3 + i / 4) % 1; c.fillStyle = `rgba(200,170,255,${0.7 * (1 - old)})`; c.beginPath(); c.arc(hero.x - Math.cos(hero.face) * (12 + old * 34), hero.y - 2 - Math.sin(hero.face) * (6 + old * 18) + Math.sin(i * 9) * 4, 4 + old * 6, 0, 7); c.fill(); }
}
function drawMomentum(c, hero, time) { // five little flames in front of the feet: how strong are you now?
  for (let i = 0; i < classes.berserker.passive.most; i++) {
    const on = i < hero.momentum, x = hero.x - 22 + i * 11, y = hero.y + 21, size = on ? 4.5 + Math.sin(time * 9 + i) * 0.7 : 3;
    c.fillStyle = ink; c.beginPath(); c.arc(x, y, size + 2, 0, 7); c.fill();
    c.fillStyle = on ? (hero.momentum === 5 ? "#ffe14a" : "#ff9a3c") : "#6d5a9a"; c.beginPath(); c.arc(x, y, size, 0, 7); c.fill();
  }
}
// Earthbreaker is a big jump, so lift the picture up and put it down again.
function jumpHeight(hero, person) { return person.cls === "berserker" && specIdOf(person) === "earthshaker" ? Math.sin(limit((hero.part - 0.2) / 0.5, 0, 1) * Math.PI) * 52 : 0; }
function drawClone(c, ally, person, time) { // the same hero, but a purple shadow
  c.fillStyle = "rgba(150,110,255,.35)"; c.beginPath(); c.ellipse(0, 2, 28, 13, 0, 0, 7); c.fill();
  c.strokeStyle = "#c9a2ff"; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.ellipse(0, 2, 28, 13, 0, 0, 7); c.stroke(); c.setLineDash([]);
  c.globalAlpha = ally.left < 0.12 && Math.sin(time * 24) > 0 ? 0.3 : 0.8;
  drawHero(c, { id: "ally" + ally.id, x: ally.x, y: ally.y, face: ally.face, act: ally.act, part: ally.part, down: 0 }, person, time, 0.9, "#6a48d8");
}

Object.assign(farSpecials, {
  whirl(c, zone, time) {
    drawGoodCircle(c, zone, "#ffd24a", "rgba(255,240,200,.2)", [16, 10]);
    c.lineCap = "round";
    for (let i = 0; i < 9; i++) { const way = time * 13 + i * 2.1, far = zone.r * (0.35 + (i % 3) * 0.26); c.strokeStyle = i % 2 ? "rgba(255,255,255,.85)" : "rgba(168,236,255,.85)"; c.lineWidth = 7 - (i % 3); c.beginPath(); c.arc(zone.x, zone.y - 6, far, way, way + 1.1); c.stroke(); }
    c.lineCap = "butt";
  },
  smoke(c, zone, time) {
    const leaving = zone.part > 0.88 && Math.sin(time * 20) > 0 ? 0.5 : 1;
    c.globalAlpha = leaving; drawGoodCircle(c, zone, "#c9a2ff", "rgba(150,130,200,.28)", [5, 9]);
    for (let i = 0; i < 16; i++) { const [x, y] = spread(zone, 16, i, 0.9), size = (24 + (i % 4) * 6) * (1 + Math.sin(time * 1.7 + i * 1.3) * 0.12) * Math.min(1, zone.part * 25); c.globalAlpha = 0.4 * leaving; c.fillStyle = ["#c4b8e4", "#a898d0", "#e4dcf8"][i % 3]; c.beginPath(); c.arc(x + Math.sin(time + i) * 6, y - 8 + Math.cos(time * 0.8 + i) * 4, size, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  },
  echo(c, zone, time) { // the shadow that stayed behind
    c.strokeStyle = "rgba(201,162,255,.9)"; c.lineWidth = 4; c.setLineDash([8, 8]); c.beginPath(); c.arc(zone.x, zone.y, zone.r * (0.4 + zone.part * 0.6), 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = `rgba(90,58,168,${0.55 + Math.sin(time * 16) * 0.2})`; c.beginPath(); c.ellipse(zone.x, zone.y - 24, 15, 26, 0, 0, 7); c.fill();
  },
});
Object.assign(newsLooks, {
  roar: (n, mine) => { ring(n.x, n.y, 120, "255,150,70", 0.5); burst(n.x, n.y - 26, 30, ["#ff6a3c", "#ffe14a", "#fff"], 290, 8, 120); shake = Math.max(shake, mine ? 7 : 2); },
  bigWave: (n, mine) => { ring(n.x, n.y, n.v, "255,226,120", 0.5); ring(n.x, n.y, n.v * 0.65, "255,255,255", 0.35); burst(n.x, n.y - 8, 26, ["#ffe14a", "#fff", "#a8ecff"], 340, 8, 60); shake = Math.max(shake, mine ? 8 : 3); },
  whirlUp: (n) => ring(n.x, n.y, n.v, "168,236,255", 0.4),
  jump: (n) => burst(n.x, n.y, 12, ["#d8cdf0", "#fff6d0"], 160, 8, 20),
  earthBoom: (n, mine) => { ring(n.x, n.y, n.v, "255,210,74", 0.45); ring(n.x, n.y, n.v + 85, "185,121,63", 0.7); burst(n.x, n.y, 34, ["#b9793f", "#ffd24a", "#fff6d0"], 380, 9, 130); shake = Math.max(shake, mine ? 12 : 5); },
  zip: (n) => burst(n.x, n.y - 24, 16, ["#c9a2ff", "#5a3aa8", "#fff"], 150, 8, 30),
  phantomHit: (n, mine) => { ring(n.x, n.y, 70, "201,162,255", 0.35); burst(n.x, n.y - 20, 22, ["#c9a2ff", "#fff", "#ffe14a"], 320, 7, 50); shake = Math.max(shake, mine ? 8 : 2); },
  shadowCut: (n, mine) => { ring(n.x, n.y, 56, "201,162,255", 0.3); burst(n.x, n.y - 18, 14, ["#c9a2ff", "#fff"], 260, 7, 40); shake = Math.max(shake, mine ? 4 : 1); },
  clonesUp: (n) => { ring(n.x, n.y, 90, "201,162,255", 0.5); burst(n.x, n.y - 24, 26, ["#c9a2ff", "#5a3aa8", "#fff"], 230, 8, 80); },
  smokeUp: (n) => { ring(n.x, n.y, n.v, "201,184,228", 0.5); burst(n.x, n.y - 10, 34, ["#c4b8e4", "#a898d0", "#fff"], 260, 13, 40); },
  smokeBoom: (n, mine) => { ring(n.x, n.y, n.v, "201,162,255", 0.5); burst(n.x, n.y - 10, 26, ["#c4b8e4", "#c9a2ff", "#fff"], 330, 10, 50); shake = Math.max(shake, mine ? 6 : 2); },
});
Object.assign(newsSounds, {
  card: (m) => playSound(900, 500, 0.06, "triangle", m ? 0.07 : 0.02),
  roar: (m) => { playSound(110, 220, 0.45, "sawtooth", m ? 0.1 : 0.04); if (m) buzz(50); },
  bigWave: (m) => { playSound(260, 50, 0.4, "sawtooth", m ? 0.09 : 0.04); if (m) buzz(35); },
  whirlUp: (m) => playSound(200, 700, 0.5, "sine", m ? 0.09 : 0.03),
  jump: (m) => playSound(220, 620, 0.22, "square", m ? 0.05 : 0.02),
  earthBoom: (m) => { playSound(110, 26, 0.6, "sawtooth", m ? 0.14 : 0.06); playSound(420, 60, 0.18, "square", m ? 0.05 : 0.02); if (m) buzz(70); },
  zip: (m) => playSound(400, 1500, 0.09, "sine", m ? 0.08 : 0.03),
  phantomHit: (m) => { playSound(1300, 200, 0.14, "sawtooth", m ? 0.07 : 0.03); if (m) buzz(35); },
  shadowCut: (m) => playSound(1000, 260, 0.1, "sawtooth", m ? 0.055 : 0.02),
  clonesUp: () => playTune([659, 523, 659, 784], 0.05, 0.07),
  smokeUp: (m) => playSound(600, 90, 0.4, "triangle", m ? 0.1 : 0.04),
  smokeBoom: (m) => { playSound(180, 45, 0.35, "square", m ? 0.08 : 0.03); if (m) buzz(35); },
});
