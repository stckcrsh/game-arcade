// ===== DRAWING HAZARDS: spikes, barrels, mushrooms, webs, clouds and pools =====
// Flat things are drawn under everybody's feet. Barrels and mushrooms stand up, so they're sorted with the heroes.
const mushroomCell = { boomshroom: 7, puffshroom: 8 };
const hazardRing = (c, h, grow = 0) => { // the edge of the place that gets hurt
  const { shape, area: [a, b] } = hazardKinds[h.kind];
  c.beginPath();
  if (shape === "box") c.rect(h.x - (a / 2) * (1 - grow), h.y - (b / 2) * (1 - grow), a * (1 - grow), b * (1 - grow)); else c.arc(h.x, h.y, a * (1 - grow), 0, 7);
};
function drawHazardFloor(c, h, time) {
  const about = hazardKinds[h.kind];
  c.save();
  if (h.kind === "spikes") drawSpikes(c, h, time);
  if (h.kind === "web") drawWeb(c, h, time);
  if (h.kind === "pool") drawPool(c, h, time);
  // Same red paint and stripes as a monster's attack, because it means the same thing: step away!
  if (h.state === "warn") {
    const urgent = h.part > 0.7 && Math.sin(time * 40) > 0;
    hazardRing(c, h); c.fillStyle = "rgba(255,30,90,.36)"; c.fill();
    hazardRing(c, h, 1 - h.part); c.fillStyle = urgent ? "rgba(255,225,140,.55)" : "rgba(255,30,80,.45)"; c.fill();
    stripes(c, () => hazardRing(c, h), h.x, h.y, 130);
    hazardRing(c, h); c.strokeStyle = "#ffffff"; c.lineWidth = 9; c.stroke(); c.strokeStyle = urgent ? "#ffd24a" : "#f0264f"; c.lineWidth = 4; c.stroke();
  }
  if (h.kind === "rubble" && h.state === "warn") { // a shadow that grows, and the stone above it
    c.fillStyle = `rgba(40,20,70,${0.2 + h.part * 0.35})`; c.beginPath(); c.ellipse(h.x, h.y, 14 + h.part * 30, 7 + h.part * 15, 0, 0, 7); c.fill();
  }
  if (about.body && h.state === "idle" && about.starts.includes("poke")) { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 3; c.setLineDash([6, 10]); c.lineDashOffset = -time * 8; hazardRing(c, h); c.stroke(); } // how far it will reach
  c.restore();
}
function stripes(c, outline, x, y, r) { // so it doesn't only depend on seeing red
  c.save(); outline(); c.clip(); c.strokeStyle = "rgba(255,255,255,.42)"; c.lineWidth = 5; c.beginPath();
  for (let i = -r * 2; i < r * 2; i += 26) { c.moveTo(x + i, y - r); c.lineTo(x + i + r, y + r); }
  c.stroke(); c.restore();
}
function drawSpikes(c, h, time) {
  const wide = hazardKinds.spikes.area[0], left = h.x - wide / 2, top = h.y - wide / 2, up = h.state === "on", jiggle = h.state === "warn" ? Math.sin(time * 50) * 1.5 : 0;
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
    const x = left + tx * 64, y = top + ty * 64;
    c.fillStyle = "#4b3a80"; c.fillRect(x + 2, y + 2, 60, 60);
    c.fillStyle = "#8f7fc4"; c.fillRect(x + 4, y + 4, 56, 56);
    c.fillStyle = "#b5a8e0"; c.fillRect(x + 4, y + 4, 56, 4);
    for (let i = 0; i < 4; i++) {
      const sx = x + 20 + (i % 2) * 24 + jiggle, sy = y + 24 + Math.floor(i / 2) * 24, tall = up ? 30 : h.state === "warn" ? 5 + h.part * 5 : 0;
      c.fillStyle = "#33245e"; c.beginPath(); c.ellipse(sx, sy, 7, 4, 0, 0, 7); c.fill();
      if (tall) { path(c, [[sx - 6, sy], [sx, sy - tall], [sx + 6, sy]], "#f1f4ff", 2); path(c, [[sx, sy - tall + 3], [sx + 4, sy - 1], [sx, sy - 1]], "#a9b3dd", 0); }
    }
  }
}
function drawWeb(c, h, time) {
  const r = hazardKinds.web.area[0], fade = h.part > 0.75 ? 1 - (h.part - 0.75) * 3.4 : 1;
  c.globalAlpha = Math.max(0.1, fade) * (h.state === "off" ? 0.35 : 1);
  c.translate(h.x, h.y); c.rotate(h.id * 0.7);
  c.fillStyle = "rgba(255,255,255,.3)"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  for (const [color, wide] of [["rgba(70,50,120,.55)", 6], ["#ffffff", 3]]) {
    c.strokeStyle = color; c.lineWidth = wide; c.beginPath();
    for (let i = 0; i < 8; i++) { c.moveTo(0, 0); c.lineTo(Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); }
    for (const part of [0.35, 0.65, 0.97]) for (let i = 0; i < 8; i++) { // threads sag a little between the spokes
      const a = i * 0.785, b = a + 0.785, m = a + 0.393, sag = part * r * 0.84;
      c.moveTo(Math.cos(a) * r * part, Math.sin(a) * r * part); c.quadraticCurveTo(Math.cos(m) * sag, Math.sin(m) * sag, Math.cos(b) * r * part, Math.sin(b) * r * part);
    }
    c.stroke();
  }
}
function drawPool(c, h, time) {
  const r = hazardKinds.pool.area[0];
  c.globalAlpha = h.state === "off" ? 0.5 : 1;
  c.fillStyle = "#4b8a55"; c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.fill();
  c.fillStyle = "#e6fff6"; c.beginPath(); c.arc(h.x, h.y, r - 5, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(h.x, h.y, r - 9, 0, 7); c.clip(); layTiles(c, waterTile, h.x - r, h.y - r, r * 2, r * 2); c.restore();
  if (h.state === "on") for (let i = 0; i < 3; i++) { const rise = (time * 0.5 + i / 3) % 1; c.globalAlpha = 1 - rise; pixelPicture(c, "heart", h.x + Math.sin(i * 2.4 + time) * 26, h.y + 12 - rise * 46, 1.8); }
}

function drawHazardThing(c, h, time) { // barrels and mushrooms, with (0, 0) at their feet
  const warn = h.state === "warn", wiggle = warn ? Math.sin(time * 55) * 2.5 : 0, grow = warn ? 1 + h.part * 0.3 : h.state === "on" ? 1.25 : 1 + Math.sin(time * 2.4 + h.id) * 0.02;
  if (h.kind === "rubble") {
    if (h.state === "warn" && h.part > 0.45) pixelPicture(c, "rock", 0, -22 - (1 - (h.part - 0.45) / 0.55) * 330, 4.5);
    if (h.state === "on" || h.state === "rest") pixelPicture(c, "rock", 0, -14, 4.5);
    return;
  }
  c.save();
  if (h.state === "off") c.globalAlpha = 0.6;
  shadow(c, 20);
  c.translate(wiggle, 0); c.scale(grow, grow);
  if (h.kind === "keg") pixelPicture(c, "keg", 0, -25, 3.4);
  else if (art.decor) c.drawImage(art.decor, mushroomCell[h.kind] * 48, 0, 48, 48, -40, -73, 80, 80);
  c.restore();
  if (h.state === "rest") { c.globalAlpha = 1; c.fillStyle = "#e2d8ff"; c.font = `900 17px ${letters}`; c.textAlign = "center"; c.fillText("z", 20 + Math.sin(time * 2) * 3, -58); }
}
// Spore clouds float over the floor. The dotted edge shows exactly where they hurt.
function drawCloud(c, h, time) {
  const r = hazardKinds[h.kind].area[0], fade = Math.min(1, (1 - h.part) * 4, 0.3 + h.part * 8);
  c.save(); c.translate(h.x, h.y); c.globalAlpha = fade;
  c.fillStyle = "rgba(168,85,214,.3)"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + time * 0.35, far = r * (i % 3 ? 0.66 : 0.28), size = r * (0.24 + 0.05 * Math.sin(time * 3 + i));
    c.fillStyle = i % 2 ? "rgba(206,140,240,.5)" : "rgba(150,75,200,.42)"; c.beginPath(); c.arc(Math.cos(a) * far, Math.sin(a) * far - 6, size, 0, 7); c.fill();
  }
  c.setLineDash([10, 8]); c.lineDashOffset = -time * 20; c.beginPath(); c.arc(0, 0, r, 0, 7); c.strokeStyle = "#ffffff"; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#8a2fc0"; c.lineWidth = 4; c.stroke();
  c.restore();
}
// Bubbles around the friends of a Briar Shaman, and a green string that shows who is blowing them.
function drawBubbleStrings(c, foes, time) {
  for (const foe of foes) {
    const from = foe.bubble > 0 && foes.find((f) => f.id === foe.link);
    if (!from) continue;
    const midX = (from.x + foe.x) / 2, midY = (from.y + foe.y) / 2 - 40 + Math.sin(time * 3) * 8;
    for (const [color, wide] of [["#1f5a2c", 9], ["#a8f07a", 5]]) { c.strokeStyle = color; c.lineWidth = wide; c.lineCap = "round"; c.beginPath(); c.moveTo(from.x, from.y - 24); c.quadraticCurveTo(midX, midY, foe.x, foe.y - 20); c.stroke(); }
  }
}
function drawBubble(c, foe, time) {
  if (!(foe.bubble > 0)) return;
  const { tall } = foeLooks[foe.kind], high = tall * 0.56 + 8, wide = Math.max(monsters[foe.kind].radius + 12, high * 0.72), weak = foe.bubble < 0.35;
  c.save(); c.translate(foe.x, foe.y - tall * 0.44);
  c.scale(1 + Math.sin(time * (weak ? 22 : 4) + foe.id) * 0.025, 1); // it shakes when it's nearly popped
  c.beginPath(); c.ellipse(0, 0, wide, high, 0, 0, 7); c.fillStyle = "rgba(190,255,170,.24)"; c.fill();
  c.strokeStyle = "#1f5a2c"; c.lineWidth = 6; c.stroke(); c.strokeStyle = "#a8f07a"; c.lineWidth = 3; c.stroke();
  // The white edge is how much of the bubble is left.
  c.beginPath(); c.ellipse(0, 0, wide, high, 0, -1.57, -1.57 + 6.283 * foe.bubble); c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.ellipse(-wide * 0.45, -high * 0.5, wide * 0.18, high * 0.1, -0.7, 0, 7); c.fillStyle = "rgba(255,255,255,.85)"; c.fill();
  c.restore();
}
