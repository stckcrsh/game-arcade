// ===== THE SCENE: putting one whole picture together =====
const canvas = $("game"), pen = canvas.getContext("2d");
const camera = { x: 0, y: 0, scale: 1, wide: 0, tall: 0, ready: false };
let gloom = null; // a soft purple edge around the edges of the screen

function fitScreen() {
  const dots = Math.min(2, window.devicePixelRatio || 1);
  camera.wide = window.innerWidth;
  camera.tall = window.innerHeight;
  canvas.width = Math.round(camera.wide * dots);
  canvas.height = Math.round(camera.tall * dots);
  camera.dots = dots;
  // Phones show about 500 steps up and down, so fighters stay big enough to read.
  // Half steps keep the pixels an even size. In between, some would be fatter than others.
  camera.scale = Math.max(1, Math.round(Math.min(camera.tall / 500, camera.wide / 620) * dots * 2) / 2) / dots;
  gloom = pen.createRadialGradient(camera.wide / 2, camera.tall / 2, Math.min(camera.wide, camera.tall) * 0.45, camera.wide / 2, camera.tall / 2, Math.hypot(camera.wide, camera.tall) * 0.56);
  gloom.addColorStop(0, "rgba(80,40,150,0)");
  gloom.addColorStop(1, "rgba(80,40,150,.16)");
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
  const above = kind === "room" ? 220 + bar : 130, lookUp = inTown(view) ? townLookUp(view) : !kind || offerNear(view) ? 0 : view.event && kind === "boon" ? 195 : 120; // signs at a shrine are extra tall
  const below = view.type === "merchant" && camera.wide < camera.tall ? 270 : 60; // upright phones: room for the shop card
  const y = room.h + above + below < halfH * 2 ? (room.h + below - above) / 2 : limit(target.y + 14 + Math.sin(target.face) * 16 - lookUp, halfH - above, room.h + below - halfH);
  const jump = !camera.ready || Math.hypot(x - camera.x, y - camera.y) > 500, part = jump ? 1 : 1 - Math.exp(-7 * seconds);
  camera.x += (x - camera.x) * part;
  camera.y += (y - camera.y) * part;
  camera.ready = true;
}

// Good circles are blue and gold with a slow edge, so nobody mixes them up with the red ones.
function drawBastion(c, zone, time) {
  const leaving = zone.part > 0.85 && Math.sin(time * 20) > 0;
  c.save(); c.translate(zone.x, zone.y); c.globalAlpha = leaving ? 0.45 : 1;
  c.fillStyle = "rgba(94,203,255,.24)"; c.beginPath(); c.arc(0, 0, zone.r, 0, 7); c.fill();
  c.strokeStyle = ink; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, zone.r, 0, 7); c.stroke();
  c.strokeStyle = "#ffd24a"; c.lineWidth = 5; c.stroke();
  c.strokeStyle = "#bfeaff"; c.lineWidth = 3; c.setLineDash([16, 14]); c.lineDashOffset = -time * 14; c.beginPath(); c.arc(0, 0, zone.r - 11, 0, 7); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < 4; i++) { // four little shields on the edge
    const way = i * 1.5708 + time * 0.25, x = Math.cos(way) * zone.r, y = Math.sin(way) * zone.r;
    path(c, [[x - 11, y - 12], [x + 11, y - 12], [x + 11, y + 1], [x, y + 13], [x - 11, y + 1]], "#5ecbff", 3);
  }
  c.restore();
}
// A friendly circle on the floor. "edge" is its color.
function drawGoodCircle(c, zone, edge, fill, dash = [14, 12]) {
  c.fillStyle = fill; c.beginPath(); c.arc(zone.x, zone.y, zone.r, 0, 7); c.fill();
  c.strokeStyle = ink; c.lineWidth = 7; c.stroke();
  c.setLineDash(dash); c.strokeStyle = edge; c.lineWidth = 4; c.stroke(); c.setLineDash([]);
}
const farSpecials = {
  storm(c, zone, time) {
    drawGoodCircle(c, zone, "#ffd24a", "rgba(255,226,120,.2)");
    for (let i = 0; i < 9; i++) { // arrows on their way down
      const way = i * 2.4, far = Math.sqrt((i + 0.5) / 9) * zone.r * 0.85, fall = (time * 1.6 + i * 0.37) % 1, x = zone.x + Math.cos(way) * far, y = zone.y + Math.sin(way) * far - (1 - fall) * 170;
      c.save(); c.globalAlpha = Math.min(1, fall * 3); c.translate(x, y); c.rotate(1.57); pixelPicture(c, "arrow", 0, 0, 2.4); c.restore();
    }
  },
  trap(c, zone, time) {
    c.strokeStyle = "rgba(94,203,255,.55)"; c.lineWidth = 3; c.setLineDash([7, 9]); c.beginPath(); c.arc(zone.x, zone.y, zone.r, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = ink; c.beginPath(); c.ellipse(zone.x, zone.y + 3, 21, 12, 0, 0, 7); c.fill();
    c.fillStyle = "#5ecbff"; c.beginPath(); c.ellipse(zone.x, zone.y + 1, 17, 9, 0, 0, 7); c.fill();
    pixelPicture(c, "bomb", zone.x, zone.y - 9, zone.part > 0.85 && Math.sin(time * 20) > 0 ? 1.8 : 2.4);
  },
  meteor(c, zone, time) { // blue circle: it's ours. The rock gets closer and closer
    drawGoodCircle(c, zone, "#5ecbff", "rgba(94,203,255,.22)");
    c.fillStyle = "rgba(20,10,30,.35)"; c.beginPath(); c.arc(zone.x, zone.y, zone.r * 0.6 * zone.part, 0, 7); c.fill();
    const up = (1 - zone.part) * 420;
    for (let i = 1; i < 5; i++) { c.fillStyle = i % 2 ? "rgba(255,154,60,.7)" : "rgba(255,226,74,.7)"; c.beginPath(); c.arc(zone.x + up * 0.45 + i * 13, zone.y - up - 20 - i * 27, 26 - i * 4 + Math.sin(time * 30 + i) * 3, 0, 7); c.fill(); }
    pixelPicture(c, "rock2", zone.x + up * 0.45, zone.y - up - 20, 6);
  },
  blizzard(c, zone, time) {
    c.globalAlpha = zone.part > 0.88 && Math.sin(time * 20) > 0 ? 0.5 : 1;
    drawGoodCircle(c, zone, "#ffffff", "rgba(200,240,255,.42)", [5, 10]);
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 22; i++) { // snow going around
      const far = Math.sqrt((i + 0.5) / 22) * zone.r * 0.94, way = i * 2.4 + time * (1.5 - far / zone.r), size = 3 + (i % 3) * 2, x = zone.x + Math.cos(way) * far, y = zone.y + Math.sin(way) * far - 8;
      c.fillRect(x - size, y - 1.5, size * 2, 3); c.fillRect(x - 1.5, y - size, 3, size * 2);
    }
    c.globalAlpha = 1;
  },
  seed(c, zone, time) {
    c.strokeStyle = "#ffe14a"; c.lineWidth = 4;
    for (let i = 0; i < 3; i++) { const way = time * 9 + i * 2.1, r = 26 + zone.part * 20; c.beginPath(); c.arc(zone.x, zone.y - 16, r, way, way + 1.1); c.stroke(); }
  },
};
function drawZone(c, zone, time) {
  if (farSpecials[zone.kind]) { farSpecials[zone.kind](c, zone, time); return; }
  if (zone.kind === "bastion") { drawBastion(c, zone, time); return; }
  if (zone.kind === "shock") { // Aftershock: gold cracks that pop in a moment
    c.strokeStyle = "rgba(255,210,74,.9)"; c.lineWidth = 5; c.beginPath(); c.arc(zone.x, zone.y, zone.r * (0.5 + zone.part * 0.5), 0, 7); c.stroke();
    return;
  }
  if (zone.kind === "ember" || zone.kind === "flame") { // friendly flames
    c.globalAlpha = 1 - zone.part * 0.7;
    if (zone.r > 40) { // a fire from a staff: a warm patch with a ring of flames
      c.fillStyle = "rgba(255,190,80,.4)"; c.beginPath(); c.ellipse(zone.x, zone.y, zone.r, zone.r * 0.75, 0, 0, 7); c.fill();
      for (let i = 0; i < 5; i++) { const x = zone.x + Math.cos(i * 1.257 + 0.5) * zone.r * 0.62, y = zone.y + Math.sin(i * 1.257 + 0.5) * zone.r * 0.45, tall = 20 + Math.sin(time * 14 + i * 2) * 5; path(c, [[x - 9, y + 3], [x, y - tall], [x + 9, y + 3]], "#ff9f3a", 0); path(c, [[x - 4, y + 3], [x, y - tall * 0.55], [x + 4, y + 3]], "#ffe14a", 0); }
      c.globalAlpha = 1;
      return;
    }
    for (let i = 0; i < 3; i++) { const x = zone.x + (i - 1) * 13, tall = 15 + Math.sin(time * 14 + i * 2 + zone.id) * 5; path(c, [[x - 7, zone.y + 3], [x, zone.y - tall], [x + 7, zone.y + 3]], i === 1 ? "#ffe14a" : "#ff9f3a", 0); }
    c.globalAlpha = 1;
    return;
  }
  c.save();
  if (["bomb", "web", "spore"].includes(zone.kind) && zone.part < 0.85) { // the thing flying through the air
    const p = zone.part / 0.85, x = zone.fromX + (zone.x - zone.fromX) * p, y = zone.fromY + (zone.y - zone.fromY) * p - Math.sin(p * Math.PI) * 150;
    c.fillStyle = "rgba(20,10,30,.3)"; c.beginPath(); c.ellipse(x, zone.fromY + (zone.y - zone.fromY) * p, 11, 5, 0, 0, 7); c.fill();
    zone.flying = [x, y];
  }
  c.translate(zone.x, zone.y);
  const outline = (r) => { c.beginPath(); if (zone.shape === "cone") { c.moveTo(0, 0); c.arc(0, 0, r, zone.angle - zone.half, zone.angle + zone.half); c.closePath(); } else if (zone.shape === "line") { c.save(); c.rotate(zone.angle); c.rect(0, -zone.half, r, zone.half * 2); c.restore(); } else c.arc(0, 0, r, 0, 7); };
  if (zone.kind === "web") { // sticky, but it doesn't hurt, so it isn't red
    outline(zone.r); c.fillStyle = "rgba(255,255,255,.35)"; c.fill(); outline(zone.r * zone.part); c.fill();
    outline(zone.r); c.setLineDash([12, 9]); c.lineDashOffset = -time * 40; c.strokeStyle = "#4b3a80"; c.lineWidth = 9; c.stroke(); c.strokeStyle = "#ffffff"; c.lineWidth = 5; c.stroke();
    c.restore();
    return;
  }
  if (zone.part < zone.lock) { // it's still following you: only a see-through shape with a dashed edge
    outline(zone.r); c.fillStyle = "rgba(255,30,90,.2)"; c.fill();
    c.setLineDash([14, 10]); c.lineDashOffset = -time * 60; c.strokeStyle = "#ffffff"; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#f0264f"; c.lineWidth = 3; c.stroke();
    c.restore();
    return;
  }
  const urgent = zone.part > 0.75 && Math.sin(time * 40) > 0, edge = zone.minor ? 6 : 10; // big attacks get a fat edge
  const justLocked = zone.lock && zone.part < zone.lock + 0.12;
  outline(zone.r); c.fillStyle = "rgba(255,30,90,.42)"; c.fill();
  outline(zone.r * zone.part); c.fillStyle = urgent ? "rgba(255,225,140,.6)" : "rgba(255,30,80,.55)"; c.fill();
  stripes(c, () => outline(zone.r), 0, 0, zone.r);
  // A white edge outside the red one shows up on every floor color
  outline(zone.r); c.strokeStyle = "#ffffff"; c.lineWidth = edge + (justLocked ? 6 : 0); c.stroke(); // a flash that says "locked! Step away!"
  c.strokeStyle = urgent ? "#ffd24a" : "#f0264f"; c.lineWidth = edge - 4 + (zone.minor ? 1 : 0); c.stroke();
  if (zone.kind === "path") { // arrows that say "it's coming this way"
    c.rotate(zone.angle);
    for (let x = 30 + ((time * 160) % 60); x < zone.r - 14; x += 60) path(c, [[x - 9, -zone.half * 0.5], [x + 7, 0], [x - 9, zone.half * 0.5]], null, 9, false), c.strokeStyle = "#fff", c.lineWidth = 5, c.stroke();
  }
  c.restore();
}
function drawShot(c, shot, time) {
  c.save(); c.translate(shot.x, shot.y - 22); c.rotate(shot.angle);
  if (shot.kind === "spark") {
    ["#ff9ce0", "#ffe14a", "#8fe36b"].forEach((color, i) => { c.fillStyle = color; c.fillRect(-20 - i * 9, Math.sin(time * 30 + i * 2) * 5 - 3, 7 - i, 7 - i); }); // a rainbow tail
    c.rotate(time * 9); pixelPicture(c, "spark", 0, 0, 3);
  } else if (shot.kind === "dart") {
    c.fillStyle = "rgba(255,240,170,.6)"; c.fillRect(-18, -2, 12, 4);
    c.rotate(time * 12); pixelPicture(c, "dart", 0, 0, 2.2);
  } else if (shot.kind === "bone" || shot.kind === "thorn") { // from a monster: a red glow, so you can tell it from ours
    c.fillStyle = "rgba(255,40,70,.4)"; c.beginPath(); c.ellipse(-4, 0, 27, 13, 0, 0, 7); c.fill();
    if (shot.kind === "bone") c.rotate(time * 14);
    pixelPicture(c, shot.kind, 0, 0, 2.4);
  } else if (shot.kind === "acorn") {
    c.fillStyle = "rgba(255,255,255,.45)"; c.fillRect(-26, -2, 16, 4);
    c.rotate(time * 13); pixelPicture(c, "acorn", 0, 0, 2.3);
  } else if (shotGlow[shot.kind]) {
    drawNewShot(c, shot, time);
  } else if (shot.kind === "bolt") {
    c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(-46, -3, 28, 6);
    pixelPicture(c, "bolt", 0, 0, 2.4);
  } else {
    pixelPicture(c, "arrow", 0, 0, 2.4);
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
    pixelPicture(c, "gift", drop.x, y - 4, 2.5, color);
    c.fillStyle = color; c.font = `900 17px ${letters}`; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = ink; c.strokeText(mark, drop.x, y - 26); c.fillText(mark, drop.x, y - 26);
    return;
  }
  if (drop.kind === "heart") pixelPicture(c, "heart", drop.x, y, 2.6 + Math.sin(time * 6) * 0.2);
}

function drawGround(c, view, hero, time) { // the ring under each hero shows whose it is
  if (hero.glowing && !hero.down) heroGlows[hero.glowing](c, hero, time);
  if (hero.momentum && !hero.down) drawMomentum(c, hero, time);
  const mine = hero.id === view.mySlot;
  c.strokeStyle = slotColors[hero.id]; c.lineWidth = mine ? 5 : 3.5; c.globalAlpha = hero.away ? 0.35 : 0.95;
  c.beginPath(); c.ellipse(hero.x, hero.y + 1, 27, 13, 0, 0, 7); c.stroke();
  if (mine && !hero.down) { // a small arrow for the way you face
    c.save(); c.translate(hero.x, hero.y + 1); c.scale(1, 0.55); c.rotate(hero.face); path(c, [[33, -8], [46, 0], [33, 8]], slotColors[hero.id], 0); c.restore();
  }
  c.globalAlpha = 1;
}
function drawAboveHero(c, view, hero, time) {
  const person = personAt(view, hero.id), mine = hero.id === view.mySlot, x = hero.x, y = hero.y - 84;
  if (hero.safe > 0 && !hero.down) { c.strokeStyle = `rgba(255,236,150,${0.5 + Math.sin(time * 12) * 0.25})`; c.lineWidth = 4; c.beginPath(); c.ellipse(x, hero.y - 32, 34, 45, 0, 0, 7); c.stroke(); }
  if (hero.shield > 0 && !hero.down) { c.strokeStyle = "rgba(140,220,255,.9)"; c.lineWidth = 5; c.beginPath(); c.ellipse(x, hero.y - 30, 31, 42, 0, -2.6 + time, -0.6 + time); c.stroke(); c.beginPath(); c.ellipse(x, hero.y - 30, 31, 42, 0, 0.5 + time, 2.5 + time); c.stroke(); }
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
  if (hero.busy && !mine) bubble(c, x + 34, y - 24, "🎒 ..."); // looking at a menu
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
  moveFollowers(view, seconds);
  c.imageSmoothingEnabled = false;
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
  const stones = stonesToLight(view);
  stones.forEach((s) => drawCircle(c, s, stoneLook(s).color, { busy: s.inside > 0 && s.progress < 1 }, time));
  if (view.dungeon.yard && view.coachStep === 0) {
    c.setLineDash([18, 12]); c.lineDashOffset = -time * 45; c.beginPath(); c.arc(coachSpot.x, coachSpot.y, coachSpot.r + Math.sin(time * 4) * 5, 0, 7); c.strokeStyle = ink; c.lineWidth = 13; c.stroke(); c.strokeStyle = "#ffe14a"; c.lineWidth = 7; c.stroke(); c.setLineDash([]);
  }
  view.hazards.forEach((h) => drawHazardFloor(c, h, time));
  drawEventFloor(c, view, time);
  if (inTown(view)) drawTownFloor(c, view, time);
  view.zones.forEach((z) => drawZone(c, z, time));
  drawBubbleStrings(c, view.foes, time);
  drawLowEffects(c);
  view.heroes.forEach((h) => drawGround(c, view, h, time));
  // Things lower on the screen are closer to us, so draw them last.
  const things = [
    ...room.blocks.filter((b) => blockHeight[b[4]]).map((b) => ({ y: b[1] + b[3], draw: () => drawBlock(c, b, room.look) })),
    ...view.foes.map((f) => ({ y: f.y, draw: () => { c.save(); c.translate(f.x, f.y); drawFoe(c, f, time, flashes.get("f" + f.id)); c.restore(); drawBubble(c, f, time); } })),
    ...view.heroes.map((h) => ({ y: h.y, draw: () => { c.save(); c.translate(h.x, h.y); if (h.away) c.globalAlpha = 0.4; drawHero(c, h, personAt(view, h.id), time, flashes.get("h" + h.id)); c.restore(); } })),
    ...littlePets(view, time),
    ...view.allies.map((a) => ({ y: a.y + (a.kind === "hawk" ? 70 : 0), draw: () => { c.save(); c.translate(a.x, a.y); drawAlly(c, a, personAt(view, a.owner), time); c.restore(); } })),
    ...view.drops.filter((d) => d.owner < 0 || d.owner === view.mySlot).map((d) => ({ y: d.y, draw: () => drawDrop(c, d, time) })),
    ...(choice && choice.kind === "boon" ? choice.options.map((o) => ({ y: o.y - 50, draw: () => (aboutOption(o).cell === undefined ? drawStone(c, o, aboutOption(o), time, lit(o)) : drawPickChest(c, o, time, lit(o))) })) : []),
    ...stones.map((s) => ({ y: s.y - 50, draw: () => drawStone(c, s, stoneLook(s), time, s.inside > 0 || s.progress >= 1) })),
    ...view.hazards.filter((h) => h.kind === "keg" || h.kind === "rubble" || mushroomCell[h.kind]).map((h) => ({ y: h.y, draw: () => { c.save(); c.translate(h.x, h.y); drawHazardThing(c, h, time); c.restore(); } })),
    ...crystalToGuard(view).map((s) => ({ y: s.y, draw: () => drawCrystal(c, s, time, flashes.get("crystal")) })),
    ...eventThings(view, time),
    ...townThings(view, time),
    ...(view.chest ? [{ y: view.chest.y, draw: () => drawChest(c, view.chest, time) }] : []),
  ].sort((a, b) => a.y - b.y);
  things.forEach((thing) => thing.draw());
  view.hazards.filter((h) => h.kind === "cloud" || (h.kind === "puffshroom" && h.state === "on")).forEach((h) => drawCloud(c, h, time));
  view.shots.forEach((s) => drawShot(c, s, time));
  view.zones.forEach((z) => { if (!z.flying) return; if (z.kind !== "bomb") { pixelPicture(c, z.kind, z.flying[0], z.flying[1], 3); return; } pixelPicture(c, room.look === "throne" ? "mud" : "bomb", z.flying[0], z.flying[1], room.look === "throne" ? 4 : 2.6); });
  if (choice) choice.options.forEach((o, i) => drawSign(c, view, o, i));
  stones.forEach((s) => drawStoneBar(c, s));
  drawTownSigns(c, view, time);
  view.heroes.forEach((h) => drawAboveHero(c, view, h, time));
  drawHighEffects(c);
  c.restore();
  c.fillStyle = gloom;
  c.fillRect(0, 0, camera.wide, camera.tall);
  drawPointers(c, view, time);
}

// Arrows at the edge of the screen for friends, doors and stones you can't see.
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
  stonesToLight(view).forEach((s, i) => { if (s.progress < 1) point(s.x, s.y, stoneLook(s).color, stoneLook(s).icon, true, i * 52); });
  if (view.phase === "fight") crystalToGuard(view).forEach((s) => point(s.x, s.y, s.hp > 0.35 ? "#7ff0ff" : "#ff6f9f", "💎", true));
  if (inTown(view)) Object.values(townSpots).sort((a, b) => a.y - b.y).forEach((s, i) => point(s.x, s.y - 60, s.color, s.icon, false, i * 48 + 30));
  if (view.choice && view.choice.winner < 0) view.choice.options.forEach((o, i) => point(o.x, o.y, aboutOption(o).color, aboutOption(o).icon, true, i * 52)); // side by side, never on top of each other
}
