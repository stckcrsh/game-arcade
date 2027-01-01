// ===== DRAWING HEROES AND MONSTERS =====
// The pictures come from images/ (see art.js). (0, 0) is the spot between their feet.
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
function shadow(c, wide) { c.fillStyle = "rgba(50,20,90,.3)"; c.beginPath(); c.ellipse(0, 1, wide, wide * 0.42, 0, 0, 7); c.fill(); }
function star(c, x, y, size) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? size * 0.45 : size, a = i * 0.628 - 1.57; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.fill();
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
const walkFrames = 8;
const stepFrame = (step) => Math.floor(step.walk * 0.9) % walkFrames;
// Pictures exist for down, down-right, right, up-right and up. Left is the right picture flipped over.
function lookWay(face) {
  const tilt = Math.atan2(Math.sin(face), Math.abs(Math.cos(face))), way = tilt > 1.17 ? 0 : tilt > 0.39 ? 1 : tilt > -0.39 ? 2 : tilt > -1.17 ? 3 : 4;
  return { tilt, way, flip: Math.cos(face) < 0 && way > 0 && way < 4 };
}

// ----- Heroes -----
const heroCell = 88, heroFeet = 73;
function drawHero(c, hero, person, time, flash = 0, tint = "#ff4a5a") {
  if (hero.glowing === 4) hero = { ...hero, face: time * 16, act: "swing", part: 0.5 }; // Whirlwind: wheee!
  const step = strideOf("h" + hero.id, hero.x, hero.y), cls = person.cls, sheet = paintedHero(cls, heroColors[person.color], heroFaces[person.face]);
  const { tilt, way, flip } = lookWay(hero.down ? 1.57 : hero.face), side = Math.cos(hero.face) < 0 ? -1 : 1, back = way > 2;
  c.imageSmoothingEnabled = false;
  shadow(c, 21);
  c.save();
  if (hero.down) { c.translate(0, -8); c.rotate(-1.45 * side); c.translate(0, 26 + Math.sin(time * 3) * 1.5); }
  else if (hero.act === "swing") { const lunge = Math.sin(Math.min(1, hero.part) * Math.PI) * 7; c.translate(Math.cos(hero.face) * lunge, Math.sin(hero.face) * lunge * 0.6); } // lean into the hit
  else if (hero.act === "special") c.translate(0, -jumpHeight(hero, person));
  if (back) drawHeroWeapon(c, hero, person, side, time);
  let row = 3, frame = way; // standing still
  if (step.moving > 0.4 && !hero.down) { row = way === 0 ? 0 : way === 4 ? 2 : 1; frame = stepFrame(step); if (way === 3 && tilt < -0.8) row = 2; }
  c.save();
  if (flip && row !== 2) c.scale(-1, 1);
  if (row === 3 && !hero.down) c.scale(1, 1 + Math.sin(time * 2.6 + hero.id) * 0.015); // breathing
  stamp(c, sheet, heroCell, frame, row, -heroCell / 2, -heroFeet, [tint, flash * 0.7]);
  c.restore();
  if (!back) drawHeroWeapon(c, hero, person, side, time);
  c.restore();
  if (hero.down) for (let i = 0; i < 3; i++) { c.fillStyle = "#ffe14a"; star(c, -side * 34 + Math.cos(time * 4 + i * 2.1) * 17, -30 + Math.sin(time * 4 + i * 2.1) * 6, 5); }
}
// The Avenging Spirit: the same knight as its owner, but see-through, pale blue and floating.
function drawAlly(c, ally, person, time) {
  if (ally.kind === "clone") { drawClone(c, ally, person, time); return; }
  if (helperRow[ally.kind] !== undefined) { drawHelper(c, ally, person, time); return; }
  if (petRow[ally.kind] !== undefined) { drawBigPet(c, ally, person, time); return; }
  if (ally.kind === "hawk") { // it flaps, and points where it flies
    const up = Math.sin(time * 16 + ally.id) > 0, dip = ally.act ? 14 : 0;
    shadow(c, 13);
    if (ally.left < 0.12 && Math.sin(time * 24) > 0) c.globalAlpha = 0.4;
    c.translate(0, -42 + dip + Math.sin(time * 5) * 3);
    if (Math.cos(ally.face) < 0) c.scale(-1, 1);
    pixelPicture(c, up ? "hawkUp" : "hawkDown", 0, 0, 3);
    return;
  }
  const bob = Math.sin(time * 3 + ally.id) * 4 - 8, leaving = ally.left < 0.12 && Math.sin(time * 24) > 0;
  c.fillStyle = "rgba(150,230,255,.35)"; c.beginPath(); c.ellipse(0, 2, 30, 14, 0, 0, 7); c.fill();
  c.strokeStyle = "#a8f4ff"; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.ellipse(0, 2, 30, 14, 0, 0, 7); c.stroke(); c.setLineDash([]);
  c.globalAlpha = leaving ? 0.3 : 0.72;
  c.translate(0, bob);
  drawHero(c, { id: "ally" + ally.id, x: ally.x, y: ally.y, face: ally.face, act: ally.act, part: ally.part, down: 0 }, { ...person, worn: [] }, time, 1, "#7fe3ff");
}
// Which square of images/weapons.png each thing is. Staffs and wands also have a glow color.
const weaponCell = { sword: 0, shield: 1, bow: 2, staff: 3, potLid: 4, club: 5, hammer: 6, spear: 7, crossbow: 8, wand: 9, sling: 24, mitts: 27, sprout: 30, whip: 31, tosser: 32, wrench: 33, lantern: 34, bell: 35, axe: 48, anchor: 49, daggers: 50, cards: 51 };
const itemCell = {
  stormblade: 10, wideCleaver: 11, quickBow: 12, wintersWhisper: 13, twinflightBow: 14, owlStaff: 15, popcornStaff: 16, cinderstaff: 17,
  stonebreaker: 18, thundermaul: 19, briarPike: 20, railthorn: 21, sparklerWand: 22, frostglassWand: 23,
  beeSling: 25, berrySling: 26, zappyMitts: 28, campfireMitts: 29,
  sunStaff: 36, mushStaff: 37, snowWhip: 38, fireflyWhip: 39, toastTosser: 40, fizzTosser: 41, shockWrench: 42, wobbleWrench: 43,
  moonLantern: 44, booCandle: 45, midnightBell: 46, frostyBell: 47,
  pizzaAxe: 52, dragonAxe: 53, frozenAnchor: 54, stormAnchor: 55, featherBlades: 56, zapBlades: 57, glitterCards: 58, jokerCards: 59,
};
const itemGlow = { popcornStaff: "255,240,170", cinderstaff: "255,150,70", owlStaff: "255,210,140", sparkWand: "255,235,130", sparklerWand: "255,150,210", moonLantern: "255,235,130", booCandle: "255,150,70" };
const cellOf = (b) => (itemCell[b] === undefined ? weaponCell[items[b].kind] : itemCell[b]);
function heldWeapon(person) { // before you find a weapon, you hold the first kind for your class
  const item = (person.worn || []).find((i) => items[i.b].slot === "weapon"), kind = item ? items[item.b].kind : kindsFor(person.cls)[0];
  return { kind, cell: item ? cellOf(item.b) : weaponCell[kind], glow: (item && itemGlow[item.b]) || "140,230,255" };
}
// (gripX, gripY) is the spot on the weapon picture that sits in the hand.
function drawWeapon(c, name, gripX, gripY, size) {
  c.save(); c.scale(size, size); stamp(c, art.weapons, 64, typeof name === "number" ? name : weaponCell[name], 0, -gripX, -gripY); c.restore();
}
function drawHeroWeapon(c, hero, person, side, time) {
  if (hero.down) return;
  c.save();
  c.translate(0, -24);
  const { kind, cell, glow } = heldWeapon(person), swinging = hero.act === "swing", special = hero.act === "special", part = Math.min(1, hero.part);
  if (person.cls === "guardian") {
    c.save();
    if (swinging && kind === "hammer") { // up over the shoulder, then BONK
      const lift = part < 0.34 ? Math.sin((part / 0.34) * 1.57) : Math.max(0, 1 - (part - 0.34) / 0.14); // down exactly when it hits
      c.rotate(hero.face + Math.PI / 2 - side * 2.1 * lift); drawWeapon(c, cell, 32, 62, 1.25);
    } else if (swinging && kind === "spear") {
      const poke = Math.sin(part * Math.PI) * 46;
      c.rotate(hero.face + Math.PI / 2); c.translate(0, -poke); drawWeapon(c, cell, 32, 44, 1.25);
    } else if (swinging) { c.rotate(hero.face - 1.5 + Math.min(1, hero.part * 1.7) * 3 + Math.PI / 2); drawWeapon(c, cell, 32, 66, 1); }
    else { c.translate(side * 21, 2); c.rotate(side * (kind === "spear" ? 0.12 : 0.35)); drawWeapon(c, cell, 32, kind === "sword" ? 52 : 46, kind === "sword" ? 0.8 : 0.9); }
    c.restore();
    // the shield faces forward while charging
    if (special) { c.translate(Math.cos(hero.face) * 24, Math.sin(hero.face) * 14); drawWeapon(c, "shield", 32, 32, 0.95); }
    else { c.translate(-side * 18, 6); drawWeapon(c, "shield", 32, 32, 0.6); }
  } else if (person.cls === "ranger") {
    const pull = swinging || special ? Math.max(0, 1 - hero.part * 2) * (kind === "crossbow" ? 13 : 8) : 0;
    c.rotate(hero.face); c.translate(20 - pull, 0); c.scale(-1, Math.cos(hero.face) < 0 ? -1 : 1); drawWeapon(c, cell, 32, 32, special ? 1 : kind === "crossbow" ? 0.85 : 0.78);
  } else if (kind === "mitts") { // one paw on each hand, and the front one swipes
    const out = swinging ? Math.sin(part * Math.PI) * 40 : 0;
    c.save(); c.translate(-side * 17, 8); drawWeapon(c, cell, 32, 32, 0.42); c.restore();
    c.translate(side * 17 * (1 - out / 40) + Math.cos(hero.face) * out, 8 + Math.sin(hero.face) * out);
    if (swinging) c.rotate(hero.face + Math.PI / 2);
    drawWeapon(c, cell, 32, 32, 0.42 + out * 0.011);
  } else if (kind === "sling") { // pull the rubber band back, and let go
    const pull = swinging ? Math.max(0, 1 - part * 3) * 17 : 0;
    c.translate(side * 20, 2); c.rotate(swinging ? Math.sin(hero.face) * 0.35 * side : 0.12 * side);
    if (pull) { c.strokeStyle = "#ff5f6e"; c.lineWidth = 4; c.beginPath(); c.moveTo(-9, -23); c.lineTo(-Math.cos(hero.face) * pull, -20 - Math.sin(hero.face) * pull); c.lineTo(9, -23); c.stroke(); }
    drawWeapon(c, cell, 32, 48, 0.78);
  } else if (newWeapons[kind]) { // in screen/helpers.js
    newWeapons[kind](c, hero, { cell, glow, side, swinging, special, part, time });
  } else {
    const wand = kind === "wand", size = wand ? 0.72 : 0.9;
    c.translate(side * 21, 0); c.rotate(swinging || special ? hero.face + 1.57 : 0.1 * side);
    c.fillStyle = `rgba(${glow},.4)`; c.beginPath(); c.arc(2, wand ? -26 : -34, (swinging || special ? 19 : 12 + Math.sin(time * 4) * 2) * (wand ? 0.8 : 1), 0, 7); c.fill();
    drawWeapon(c, cell, wand ? 32 : 30, wand ? 48 : 46, size);
  }
  c.restore();
}

// ----- Monsters -----
// row: which line of images/monsters.png, walk: the line with walking frames, tall: where the "!" goes
const foeCell = 84, foeFeet = 70;
const foeLooks = {
  goblin: { row: 0, walk: 1, size: 0.95, tall: 62, club: 0.8 },
  imp: { row: 2, walk: 3, size: 0.7, tall: 48, club: 0.55 },
  shieldbearer: { row: 4, size: 1.08, tall: 72, lid: true },
  bomber: { row: 5, size: 0.98, tall: 66, bomb: true },
  shaman: { row: 6, size: 1.04, tall: 70 },
  champion: { sheet: "champion", size: 1.3, tall: 118, club: 1.35, jumps: true },
  brute: { sheet: "brute", size: 1.2, tall: 108 },
  archer: { sheet: "monsters2", row: 0, walk: 1, size: 0.95, tall: 62, bow: true },
  thornArcher: { sheet: "monsters2", row: 2, walk: 3, size: 0.95, tall: 62, bow: true },
  briar: { sheet: "monsters2", row: 4, size: 1.04, tall: 70 },
  // These have one picture each, in images/creatures.png. "cell" says which.
  spider: { cell: 0, size: 1.05, tall: 58, jumps: true },
  sporeling: { cell: 1, size: 0.78, tall: 58 },
  boar: { cell: 2, size: 0.95, tall: 78 },
  treant: { cell: 3, size: 1, tall: 146 },
  titan: { cell: 4, size: 1.5, tall: 214 },
  mossback: { cell: 5, size: 1.45, tall: 116 },
  mimic: { from: "events", cell: 4, bite: 5, size: 1.35, tall: 118, jumps: true }, // "bite" is the picture while it attacks
  slime: { jelly: 0, size: 1.05, tall: 62 },
  blob: { jelly: 1, size: 0.62, tall: 42 },
  dummy: { jelly: 2, size: 1.1, tall: 88, still: true },
  target: { jelly: 2, size: 1.1, tall: 88, still: true },
  runner: { jelly: 2, size: 1, tall: 80, still: true, wheels: true },
  mudwhump: { king: true, size: 1.35, tall: 168 },
};
function drawFoe(c, foe, time, flash = 0) {
  const step = strideOf("f" + foe.id, foe.x, foe.y), about = monsters[foe.kind], look = foeLooks[foe.kind];
  const windup = foe.act === "windup" ? foe.part : 0, bob = Math.abs(Math.sin(step.walk)) * 5 * step.moving;
  const frozen = foe.mood & 1, stunned = foe.mood & 2 || foe.act === "dizzy", spawning = foe.mood & 8;
  const tint = flash > 0 ? ["#ffffff", flash * 0.8] : frozen ? ["#9fe4ff", 0.6] : null;
  c.imageSmoothingEnabled = false;
  shadow(c, about.radius * 1.05);
  if (foe.mood & 4 && !frozen) { // slowed: a puddle of ice at its feet
    c.fillStyle = "rgba(190,240,255,.55)"; c.beginPath(); c.ellipse(0, 2, about.radius * 1.35, about.radius * 0.6, 0, 0, 7); c.fill();
    c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.stroke();
  }
  if (spawning) { c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.setLineDash([10, 8]); c.lineDashOffset = -time * 60; c.beginPath(); c.ellipse(0, 0, about.radius * 1.5, about.radius * 0.8, 0, 0, 7); c.stroke(); c.setLineDash([]); } // "somebody is coming!"
  c.save();
  if (spawning) c.globalAlpha = 0.55;
  if (look.jumps && windup > 0.65) c.translate(0, -Math.sin(((windup - 0.65) / 0.35) * Math.PI) * 45); // up it jumps!
  if (windup) c.translate(Math.sin(time * 60) * 1.5, 0); // a wiggle that says "watch out!"
  if (look.king) drawKing(c, foe, look, { windup, bob, time, tint });
  else if (look.jelly !== undefined) drawJelly(c, foe, look, { windup, time, tint });
  else if (look.cell !== undefined) drawCreature(c, foe, look, { windup, bob, time, tint, step });
  else drawGoblin(c, foe, look, { windup, bob, time, step, tint });
  c.restore();
  const { tall } = look;
  if (foe.mood & 32) { // a Ranger's mark: four corners around it, like looking through binoculars
    const w = about.radius + 13, top = -tall - 4, size = 11;
    for (const [color, wide] of [[ink, 9], ["#ff5fa2", 5]]) { c.strokeStyle = color; c.lineWidth = wide; for (const [x, y, sx, sy] of [[-w, top, 1, 1], [w, top, -1, 1], [-w, 8, 1, -1], [w, 8, -1, -1]]) { c.beginPath(); c.moveTo(x + sx * size, y); c.lineTo(x, y); c.lineTo(x, y + sy * size); c.stroke(); } }
  }
  if (frozen) { c.fillStyle = "rgba(190,240,255,.3)"; roundBox(c, -about.radius - 9, -tall + 6, about.radius * 2 + 18, tall, 9); c.fill(); c.strokeStyle = "#f2fcff"; c.lineWidth = 3; c.stroke(); }
  const puffed = about.soft && foe.act === "recover"; // out of breath, so hits hurt it more now
  if (stunned || puffed) for (let i = 0; i < 3; i++) { c.fillStyle = "#ffe14a"; star(c, Math.cos(time * 5 + i * 2.1) * about.radius, -tall + 4 + Math.sin(time * 5 + i * 2.1) * 6, about.boss ? 12 : 6); }
  if (windup || foe.act === "cast") { c.font = `900 ${about.boss ? 40 : 26}px ${letters}`; c.textAlign = "center"; c.lineWidth = 6; c.lineJoin = "round"; c.strokeStyle = ink; c.fillStyle = foe.act === "cast" ? "#ffb3f5" : "#ffe14a"; const mark = foe.act === "cast" ? "♪" : "!"; c.strokeText(mark, 0, -tall - 2); c.fillText(mark, 0, -tall - 2); }
  if (foe.mood & 16 && !windup && !spawning) { c.font = `22px ${letters}`; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText("💎", 0, -tall - 6 + Math.sin(time * 7) * 3); } // "I'm going for the crystal!"
  if ((foe.hp < 1 || foe.armor > 0) && !about.boss && !spawning) {
    c.fillStyle = ink; roundBox(c, -20, -tall, 40, 8, 4); c.fill();
    c.fillStyle = "#ff6f8f"; roundBox(c, -18, -tall + 2, 36 * foe.hp, 4, 2); c.fill();
  }
  if (foe.armor > 0 && !spawning) { // the armor bar sits on top of the health bar, with square steel pieces
    c.fillStyle = ink; c.fillRect(-20, -tall - 10, 40, 9);
    for (let i = 0; i < 4; i++) { const full = limit(foe.armor * 4 - i, 0, 1); c.fillStyle = "#5b6880"; c.fillRect(-18 + i * 9.25, -tall - 8, 8.25, 5); c.fillStyle = "#e4edf8"; c.fillRect(-18 + i * 9.25, -tall - 8, 8.25 * full, 5); }
  }
}
function drawGoblin(c, foe, look, { windup, bob, time, step, tint }) {
  const { tilt, way, flip } = lookWay(foe.face), side = Math.cos(foe.face) < 0 ? -1 : 1, up = tilt < -0.39, walking = look.walk !== undefined && step.moving > 0.4 && !up;
  const lift = foe.act === "cast" ? 7 + Math.sin(time * 10) * 3 : walking ? 0 : bob;
  if (up) drawFoeTool(c, foe, look, { windup, side, time });
  c.save();
  c.translate(0, -lift);
  if (!walking) c.rotate(Math.sin(step.walk) * 0.09 * step.moving); // a funny waddle for monsters without walking pictures
  c.scale(look.size * (1 + windup * 0.1), look.size * (1 - windup * 0.1));
  if (walking ? side < 0 : flip) c.scale(-1, 1);
  const sheet = art[look.sheet || "monsters"];
  if (foe.armor > 0 && sheet && look.row === undefined) for (const [x, y] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) c.drawImage(flatCopy(sheet, "#eef4ff"), way * 88, 0, 88, 88, x - 44, y - 84, 88, 88); // a shiny edge that says "armor!"
  if (walking) stamp(c, sheet, foeCell, stepFrame(step), look.walk, -foeCell / 2, -foeFeet, tint);
  else if (look.row === undefined) stamp(c, sheet, 88, way, 0, -44, -84, tint);
  else stamp(c, sheet, foeCell, way, look.row, -foeCell / 2, -foeFeet, tint);
  if (foe.armor > 0 && !up) drawArmorPlate(c, foe.armor); // from behind you only see the cape
  c.restore();
  if (!up) drawFoeTool(c, foe, look, { windup, side, time });
}
// A big steel plate. It gets more cracks while the armor gets weaker, and falls off when it breaks.
function drawArmorPlate(c, left) {
  c.save(); c.translate(0, -28);
  for (const side of [-1, 1]) { blob(c, side * 21, -13, 9, 7, "#aebdd2", 3); blob(c, side * 21, -15, 5, 2, "#e4edf8", 0); } // shoulders
  c.fillStyle = ink; roundBox(c, -20, -15, 40, 32, 5); c.fill(); // a square plate with bolts, so nobody thinks it's a shield
  c.fillStyle = "#aebdd2"; roundBox(c, -17, -12, 34, 26, 3); c.fill();
  c.fillStyle = "#e4edf8"; c.fillRect(-15, -10, 30, 5);
  for (const [x, y] of [[-13, -1], [13, -1], [-13, 10], [13, 10]]) blob(c, x, y, 2, 2, "#5b6880", 0);
  const cracks = [[[3, -12], [-4, -4], [3, 2], [-2, 14]], [[17, 3], [10, 2], [7, 8], [1, 5]], [[-17, 4], [-9, 1], [-7, 8], [-1, 8]]].slice(0, left > 0.85 ? 0 : left > 0.55 ? 1 : left > 0.28 ? 2 : 3);
  c.strokeStyle = ink; c.lineWidth = 2.5; c.lineJoin = "round";
  for (const line of cracks) { c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
  c.restore();
}
function drawFoeTool(c, foe, look, { windup, side, time }) {
  c.save();
  if (look.club) {
    const swing = windup ? -1.4 * Math.min(1, windup * 1.6) : foe.act === "recover" && foe.part < 0.3 ? 1.1 : 0;
    c.translate(0, -20 * look.size);
    if (swing) { c.rotate(foe.face + swing + 1.57); drawWeapon(c, "club", 32, 68, look.club); } // a big swing
    else { c.translate(side * 20 * look.size, 2); c.rotate(side * 0.4); drawWeapon(c, "club", 32, 50, look.club); }
  } else if (look.bow) { // it pulls the string back while the line is on the floor
    c.translate(0, -24); c.rotate(foe.face); c.translate(20 - windup * 8, 0); c.scale(-1, Math.cos(foe.face) < 0 ? -1 : 1); drawWeapon(c, "bow", 32, 32, 0.7);
  } else if (look.lid) {
    const low = foe.act === "recover" || foe.mood & 3 ? 1 : 0; // the pot lid drops when it's safe to hit
    c.translate(Math.cos(foe.face) * 22, -22 + Math.sin(foe.face) * 14 + low * 18); if (low) c.scale(1, 0.55);
    drawWeapon(c, "potLid", 32, 32, 0.9);
  } else if (look.bomb && foe.act !== "recover") pixelPicture(c, "bomb", side * 24, -30 + Math.sin(time * 5) * 1.5);
  c.restore();
}
function drawJelly(c, foe, look, { windup, time, tint }) {
  const size = look.size * 28, jump = windup ? Math.sin(Math.max(0, windup - 0.45) * 1.8 * Math.PI) * size * 1.3 : 0;
  const squash = look.still ? 1 : 1 + Math.sin(time * 5 + foe.id) * 0.07 - (windup && windup < 0.45 ? 0.25 : 0);
  if (look.wheels) { c.translate(0, -9 - Math.abs(Math.sin(time * 9)) * 2); for (const x of [-13, 13]) { blob(c, x, 6, 8, 8, "#b8602a", 3); blob(c, x, 6, 2, 2, "#ffe14a", 0); } } // it rolls along
  c.translate(0, -Math.max(0, jump)); c.scale((2 - squash) * look.size, squash * look.size);
  if (Math.cos(foe.face) < 0 && !look.still) c.scale(-1, 1);
  if (art.squishy) { // these cells are a little taller than they are wide
    c.drawImage(art.squishy, look.jelly * 72, 0, 72, 76, -36, -73, 72, 76);
    if (tint) { c.globalAlpha *= tint[1]; c.drawImage(flatCopy(art.squishy, tint[0]), look.jelly * 72, 0, 72, 76, -36, -73, 72, 76); }
  }
}
// One picture, looking right. We squash, stretch and tilt it to make it move.
function drawCreature(c, foe, look, { windup, bob, time, tint, step }) {
  const rush = foe.act === "rush", rest = foe.act === "recover" || foe.act === "dizzy", hitNow = rest && foe.part < 0.12, left = Math.cos(foe.face) < 0;
  const squash = hitNow ? 0.82 : windup ? 1 - Math.sin(Math.min(1, windup * 1.4) * 1.57) * 0.12 : rest ? 0.94 + Math.sin(time * 5) * 0.025 : 1 + Math.sin(time * 2.6 + foe.id) * 0.02;
  c.translate(0, -bob * (rush ? 1.6 : 1));
  if (left) c.scale(-1, 1);
  c.rotate(rush ? 0.12 : windup ? -0.07 * windup : Math.sin(step.walk) * 0.06 * step.moving);
  c.scale((2 - squash) * look.size, squash * look.size);
  const sheet = art[look.from || "creatures"], cell = look.bite && (windup || rush || hitNow) ? look.bite : look.cell;
  if (!sheet) return;
  c.drawImage(sheet, cell * 176, 0, 176, 160, -88, -154, 176, 160);
  if (tint) { c.globalAlpha *= tint[1]; c.drawImage(flatCopy(sheet, tint[0]), cell * 176, 0, 176, 160, -88, -154, 176, 160); }
}
function drawKing(c, foe, look, { windup, bob, time, tint }) {
  const { way, flip } = lookWay(foe.face), dizzy = foe.act === "dizzy", slam = foe.act === "recover" && foe.part < 0.12;
  const squash = windup ? 1 + windup * 0.14 : slam ? 0.8 : dizzy ? 0.93 + Math.sin(time * 6) * 0.03 : 1 + Math.sin(time * 2) * 0.02;
  c.translate(0, -bob);
  if (dizzy) c.rotate(Math.sin(time * 4) * 0.06);
  c.scale((2 - squash) * look.size, squash * look.size);
  if (flip || (way === 4 && Math.cos(foe.face) < 0)) c.scale(-1, 1);
  stamp(c, art.king, 128, Math.min(way, 3), 0, -64, -121, tint);
}
