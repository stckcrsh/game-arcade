// ===== THE SCENE: putting one whole picture together =====
const canvas = $("game"), pen = canvas.getContext("2d");
const camera = { x: 0, y: 0, scale: 1, wide: 0, tall: 0, ready: false };
let gloom = null; // soft darkness around the edges of the screen

function fitScreen() {
  const dots = Math.min(2, window.devicePixelRatio || 1);
  camera.wide = window.innerWidth;
  camera.tall = window.innerHeight;
  canvas.width = Math.round(camera.wide * dots);
  canvas.height = Math.round(camera.tall * dots);
  camera.dots = dots;
  // Phones show about 500 steps up and down, so fighters stay big enough to read.
  camera.scale = Math.max(Math.min(camera.tall / 500, camera.wide / 620), 0.5);
  gloom = pen.createRadialGradient(camera.wide / 2, camera.tall / 2, Math.min(camera.wide, camera.tall) * 0.45, camera.wide / 2, camera.tall / 2, Math.hypot(camera.wide, camera.tall) * 0.56);
  gloom.addColorStop(0, "rgba(16,8,28,0)");
  gloom.addColorStop(1, "rgba(16,8,28,.62)");
}
window.addEventListener("resize", fitScreen);

function moveCamera(view, seconds) {
  const target = view.me || view.heroes[0];
  if (!target) return;
  const halfW = camera.wide / 2 / camera.scale, halfH = camera.tall / 2 / camera.scale, { room } = view;
  // Stop at the walls, unless the room is smaller than the screen.
  const x = room.w + 340 < halfW * 2 ? room.w / 2 : limit(target.x + 45 + Math.cos(target.face) * 26, halfW - 190, room.w + 150 - halfW);
  // Doors and stones have tall signs, so look up while they're there. The message bar needs room too.
  const kind = view.choice && view.choice.kind, bar = (camera.wide < camera.tall ? 106 : 54) / camera.scale;
  const above = kind === "room" ? 195 + bar : 130, lookUp = kind ? 120 : 0;
  const y = room.h + above + 60 < halfH * 2 ? (room.h + 60 - above) / 2 : limit(target.y + 14 + Math.sin(target.face) * 16 - lookUp, halfH - above, room.h + 60 - halfH);
  const jump = !camera.ready || Math.hypot(x - camera.x, y - camera.y) > 500, part = jump ? 1 : 1 - Math.exp(-7 * seconds);
  camera.x += (x - camera.x) * part;
  camera.y += (y - camera.y) * part;
  camera.ready = true;
}

function drawZone(c, zone, time) {
  if (zone.kind === "ember") { // friendly flames
    c.globalAlpha = 1 - zone.part * 0.7;
    for (let i = 0; i < 3; i++) { const x = zone.x + (i - 1) * 13, tall = 15 + Math.sin(time * 14 + i * 2 + zone.id) * 5; path(c, [[x - 7, zone.y + 3], [x, zone.y - tall], [x + 7, zone.y + 3]], i === 1 ? "#ffe14a" : "#ff9f3a", 0); }
    c.globalAlpha = 1;
    return;
  }
  c.save();
  if (zone.kind === "bomb" && zone.part < 0.85) { // the thing flying through the air
    const p = zone.part / 0.85, x = zone.fromX + (zone.x - zone.fromX) * p, y = zone.fromY + (zone.y - zone.fromY) * p - Math.sin(p * Math.PI) * 150;
    c.fillStyle = "rgba(20,10,30,.3)"; c.beginPath(); c.ellipse(x, zone.fromY + (zone.y - zone.fromY) * p, 11, 5, 0, 0, 7); c.fill();
    zone.flying = [x, y];
  }
  c.translate(zone.x, zone.y);
  const outline = (r) => { c.beginPath(); if (zone.shape === "cone") { c.moveTo(0, 0); c.arc(0, 0, r, zone.angle - zone.half, zone.angle + zone.half); c.closePath(); } else c.arc(0, 0, r, 0, 7); };
  const urgent = zone.part > 0.75 && Math.sin(time * 40) > 0;
  outline(zone.r); c.fillStyle = "rgba(255,70,50,.24)"; c.fill();
  outline(zone.r * zone.part); c.fillStyle = urgent ? "rgba(255,225,140,.6)" : "rgba(255,80,50,.42)"; c.fill();
  // Stripes, so it doesn't only depend on seeing red
  c.save(); outline(zone.r); c.clip(); c.strokeStyle = "rgba(255,235,200,.3)"; c.lineWidth = 5; c.beginPath();
  for (let i = -zone.r * 2; i < zone.r * 2; i += 26) { c.moveTo(i, -zone.r); c.lineTo(i + zone.r, zone.r); }
  c.stroke(); c.restore();
  outline(zone.r); c.strokeStyle = urgent ? "#fff3c0" : "#ff5a3c"; c.lineWidth = 4; c.stroke();
  c.restore();
}
function drawShot(c, shot, time) {
  c.save(); c.translate(shot.x, shot.y - 22); c.rotate(shot.angle);
  if (shot.kind === "spark") {
    for (let i = 3; i > 0; i--) { c.fillStyle = `rgba(143,216,255,${0.32 - i * 0.07})`; c.beginPath(); c.arc(-i * 11, Math.sin(time * 30 + i) * 3, 11 - i * 2, 0, 7); c.fill(); }
    blob(c, 0, 0, 9, 9, "#dff6ff", 2.5);
  } else {
    const big = shot.kind === "volley" ? 2.1 : 1;
    if (big > 1) { c.fillStyle = "rgba(255,226,120,.4)"; path(c, [[34, 0], [-70, -22], [-70, 22]], "rgba(255,226,120,.4)", 0); }
    c.scale(big, big); stick(c, -16, 0, 10, 0, 2.5, "#d9b27a"); path(c, [[10, -5], [21, 0], [10, 5]], "#eef4fa", 2); path(c, [[-16, 0], [-23, -6], [-13, -1]], "#ff8a7a", 1.5); path(c, [[-16, 0], [-23, 6], [-13, 1]], "#ff8a7a", 1.5);
  }
  c.restore();
}
function drawDrop(c, drop, time) {
  const y = drop.y - 14 + Math.sin(time * 4 + drop.id) * 4;
  c.save(); c.translate(drop.x, drop.y); shadow(c, 13); c.restore();
  if (drop.kind === "item") { // a bag with a beam of light in its rarity's color
    const { color, mark } = rarities[drop.rarity], light = c.createLinearGradient(0, y - 90, 0, y + 10);
    light.addColorStop(0, "rgba(255,255,255,0)"); light.addColorStop(1, color);
    c.globalAlpha = 0.55; c.fillStyle = light; c.fillRect(drop.x - 12, y - 90, 24, 100); c.globalAlpha = 1;
    blob(c, drop.x, y, 14, 13, "#a8713f"); path(c, [[drop.x - 7, y - 11], [drop.x + 7, y - 11], [drop.x + 10, y - 20], [drop.x - 10, y - 20]], "#c08a52", 2.5);
    c.fillStyle = color; c.font = `900 17px ${letters}`; c.textAlign = "center"; c.fillText(mark, drop.x, y + 6);
    return;
  }
  if (drop.kind === "heart") { heartShape(c, drop.x, y, 15 + Math.sin(time * 6) * 1.5); return; }
}
function heartShape(c, x, y, s) {
  c.beginPath(); c.moveTo(x, y + s * 0.8); c.bezierCurveTo(x - s * 1.5, y - s * 0.3, x - s * 0.7, y - s * 1.2, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.3, x, y + s * 0.8);
  c.fillStyle = "#ff5f8f"; c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
}

function drawGround(c, view, hero, time) { // the ring under each hero shows whose it is
  const mine = hero.id === view.mySlot;
  c.strokeStyle = slotColors[hero.id]; c.lineWidth = mine ? 5 : 3.5; c.globalAlpha = hero.away ? 0.35 : 0.95;
  c.beginPath(); c.ellipse(hero.x, hero.y + 1, 27, 13, 0, 0, 7); c.stroke();
  if (mine && !hero.down) { // a small arrow for the way you face
    c.save(); c.translate(hero.x, hero.y + 1); c.scale(1, 0.55); c.rotate(hero.face); path(c, [[33, -8], [46, 0], [33, 8]], slotColors[hero.id], 0); c.restore();
  }
  c.globalAlpha = 1;
}
function drawAboveHero(c, view, hero, time) {
  const person = personAt(view, hero.id), mine = hero.id === view.mySlot, x = hero.x, y = hero.y - 92;
  if (hero.safe > 0 && !hero.down) { c.strokeStyle = `rgba(255,236,150,${0.5 + Math.sin(time * 12) * 0.25})`; c.lineWidth = 4; c.beginPath(); c.ellipse(x, hero.y - 32, 31, 45, 0, 0, 7); c.stroke(); }
  if (hero.down) { // the big marker that says "come and help!"
    const jump = Math.abs(Math.sin(time * 4)) * 6, cy = hero.y - 66 - jump;
    c.fillStyle = ink; c.beginPath(); c.arc(x, cy, 23, 0, 7); c.fill();
    c.fillStyle = "#ff5f6e"; c.beginPath(); c.arc(x, cy, 19, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.fillRect(x - 4, cy - 11, 8, 22); c.fillRect(x - 11, cy - 4, 22, 8);
    if (hero.revive > 0) { c.strokeStyle = "#9cffb0"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.arc(x, cy, 26, -1.57, -1.57 + 6.28 * hero.revive); c.stroke(); }
    return;
  }
  if (!mine) {
    c.font = `900 15px ${letters}`; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = ink; c.fillStyle = slotColors[hero.id];
    const name = `${slotShapes[hero.id]} ${heroNames[person.name]}`; c.strokeText(name, x, y - 4); c.fillText(name, x, y - 4);
  }
  if (!mine || hero.hp < hero.maxHp) {
    const part = hero.hp / hero.maxHp;
    c.fillStyle = ink; roundBox(c, x - 27, y, 54, 10, 5); c.fill();
    c.fillStyle = part > 0.5 ? "#7ee787" : part > 0.25 ? "#ffd24a" : "#ff6b5a"; roundBox(c, x - 25, y + 2, 50 * part, 6, 3); c.fill();
  }
}
const personAt = (view, slot) => { const seat = view.seats.find((s) => s.slot === slot); return seat ? seat.person : { name: 0, color: 0, face: 0, cls: "guardian", level: 1 }; };

function drawScene(view, time, seconds) {
  const c = pen, { room } = view;
  moveCamera(view, seconds);
  c.setTransform(camera.dots, 0, 0, camera.dots, 0, 0);
  c.fillStyle = roomLooks[room.look].outside;
  c.fillRect(0, 0, camera.wide, camera.tall);
  const jolt = shake > 0 ? shake : 0;
  c.save();
  c.translate(camera.wide / 2 + (Math.random() - 0.5) * jolt, camera.tall / 2 + (Math.random() - 0.5) * jolt);
  c.scale(camera.scale, camera.scale);
  c.translate(-camera.x, -camera.y);
  c.drawImage(paintFloor(room), -edge, -edge);
  const { choice } = view, near = optionNear(view), lit = (o) => o.inside > 0 || o === near;
  if (choice && choice.kind === "room") choice.options.forEach((o) => drawDoor(c, o, time, lit(o)));
  if (choice) drawChoiceFloor(c, view, time);
  if (view.dungeon.yard && view.coachStep === 0) {
    c.strokeStyle = "#ffe48a"; c.lineWidth = 7; c.setLineDash([18, 12]); c.lineDashOffset = -time * 45; c.beginPath(); c.arc(coachSpot.x, coachSpot.y, coachSpot.r + Math.sin(time * 4) * 5, 0, 7); c.stroke(); c.setLineDash([]);
  }
  view.zones.forEach((z) => drawZone(c, z, time));
  drawLowEffects(c);
  view.heroes.forEach((h) => drawGround(c, view, h, time));
  // Things lower on the screen are closer to us, so draw them last.
  const things = [
    ...room.blocks.filter((b) => b[4] !== "water").map((b) => ({ y: b[1] + b[3], draw: () => drawBlock(c, b, roomLooks[room.look]) })),
    ...view.foes.map((f) => ({ y: f.y, draw: () => { c.save(); c.translate(f.x, f.y); drawFoe(c, f, time, flashes.get("f" + f.id)); c.restore(); } })),
    ...view.heroes.map((h) => ({ y: h.y, draw: () => { c.save(); c.translate(h.x, h.y); if (h.away) c.globalAlpha = 0.4; drawHero(c, h, personAt(view, h.id), time, flashes.get("h" + h.id)); c.restore(); } })),
    ...view.drops.filter((d) => d.owner < 0 || d.owner === view.mySlot).map((d) => ({ y: d.y, draw: () => drawDrop(c, d, time) })),
    ...(choice && choice.kind === "boon" ? choice.options.map((o) => ({ y: o.y - 50, draw: () => drawStone(c, o, time, lit(o)) })) : []),
    ...(view.chest ? [{ y: view.chest.y, draw: () => drawChest(c, view.chest, time) }] : []),
  ].sort((a, b) => a.y - b.y);
  things.forEach((thing) => thing.draw());
  view.shots.forEach((s) => drawShot(c, s, time));
  view.zones.forEach((z) => { if (!z.flying) return; if (room.look === "throne") blob(c, z.flying[0], z.flying[1], 19, 16, "#8a6248", 3.5); else bombShape(c, z.flying[0], z.flying[1], 13, time); });
  if (choice) choice.options.forEach((o, i) => drawSign(c, view, o, i));
  view.heroes.forEach((h) => drawAboveHero(c, view, h, time));
  drawHighEffects(c);
  c.restore();
  c.fillStyle = gloom;
  c.fillRect(0, 0, camera.wide, camera.tall);
  drawPointers(c, view, time);
}

// Arrows at the edge of the screen for friends (and the doors) you can't see.
function drawPointers(c, view, time) {
  const point = (x, y, color, mark, big, nudge = 0) => {
    const sx = (x - camera.x) * camera.scale + camera.wide / 2, sy = (y - 30 - camera.y) * camera.scale + camera.tall / 2, pad = 38;
    if (sx > 10 && sy > 10 && sx < camera.wide - 10 && sy < camera.tall - 10) return;
    const px = limit(sx, pad, camera.wide - pad), py = limit(sy, pad + 46, camera.tall - pad) + (px === sx ? 0 : nudge), way = Math.atan2(sy - py, sx - px), size = (big ? 19 : 15) + (big ? Math.sin(time * 8) * 3 : 0);
    c.save(); c.translate(px, py);
    c.save(); c.rotate(way); path(c, [[size + 2, -9], [size + 15, 0], [size + 2, 9]], color, 3); c.restore();
    blob(c, 0, 0, size, size, color, 3); c.fillStyle = ink; c.font = `900 ${size * 1.1}px ${letters}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(mark, 0, 1); c.restore();
  };
  for (const h of view.heroes) if (h.id !== view.mySlot && !h.away) point(h.x, h.y, h.down ? "#ff5f6e" : slotColors[h.id], h.down ? "✚" : slotShapes[h.id], h.down);
  for (const d of view.drops) if (d.kind === "item" && d.owner === view.mySlot) point(d.x, d.y, rarities[d.rarity].color, "🎁");
  if (view.chest && !view.chest.open && view.phase === "clear") point(view.chest.x, view.chest.y, "#ffd24a", "✨", true);
  if (view.choice && view.choice.winner < 0) view.choice.options.forEach((o, i) => point(o.x, o.y, aboutOption(o).color, aboutOption(o).icon, true, i * 52)); // side by side, never on top of each other
}
