// ===== DRAWING THE ARENA =====
// We look down at a slant: the ground is squashed a little, and tall things stand up.
const tilt = 0.8;
const wallTall = 34;
const camera = { x: 0, y: 0, scale: 1, wide: 0, tall: 0, ready: false };
let floorPicture = null; // the ground never changes, so we draw it once and reuse it

const gameCanvas = document.getElementById("game");
const gamePen = gameCanvas.getContext("2d");

function fitCanvas() {
  const sharp = Math.min(window.devicePixelRatio || 1, 2); // more than 2 is too slow on phones
  const wide = gameCanvas.clientWidth, tall = gameCanvas.clientHeight;
  if (gameCanvas.width !== Math.round(wide * sharp) || gameCanvas.height !== Math.round(tall * sharp)) {
    gameCanvas.width = Math.round(wide * sharp);
    gameCanvas.height = Math.round(tall * sharp);
  }
  camera.sharp = sharp;
  camera.scale = Math.max(0.5, Math.min(tall / 500, wide / 1000));
  camera.wide = wide / camera.scale;
  camera.tall = tall / camera.scale;
}

// The camera gently follows you, but doesn't wander far past the edges.
function moveCamera(view, me, seconds) {
  const { width, height } = view.arena, tall = height * tilt;
  const goalX = me ? me.x : width / 2, goalY = me ? me.y * tilt - 20 : tall / 2;
  // Extra room at the sides and bottom, so your thumbs don't hide the corners.
  const clampTo = (goal, size, seen, before, after) =>
    (seen >= size + before + after ? (size + after - before) / 2 : keepBetween(goal, seen / 2 - before, size - seen / 2 + after));
  const x = clampTo(goalX, width, camera.wide, 90, 90), y = clampTo(goalY, tall, camera.tall, 75, 70);
  const ease = camera.ready ? 1 - Math.exp(-7 * seconds) : 1;
  camera.x += (x - camera.x) * ease;
  camera.y += (y - camera.y) * ease;
  camera.ready = true;
}

function paintFloor(view) {
  const { arena } = view, scale = camera.scale * camera.sharp;
  if (floorPicture && floorPicture.arena === arena && floorPicture.scale === scale) return;
  const canvas = document.createElement("canvas"), pad = 60;
  canvas.width = Math.ceil((arena.width + pad * 2) * scale);
  canvas.height = Math.ceil((arena.height * tilt + pad * 2) * scale);
  const pen = canvas.getContext("2d");
  pen.scale(scale, scale);
  pen.translate(pad, pad);
  // Edge, then a checkered floor
  pen.fillStyle = arena.edge;
  pen.beginPath(); pen.roundRect(-34, -34, arena.width + 68, arena.height * tilt + 68, 30); pen.fill();
  pen.save();
  pen.beginPath(); pen.roundRect(0, 0, arena.width, arena.height * tilt, 10); pen.clip();
  const tile = 80;
  for (let x = 0; x < arena.width; x += tile) for (let y = 0; y < arena.height; y += tile) {
    pen.fillStyle = arena.floor[(x + y) / tile % 2];
    pen.fillRect(x, y * tilt, tile, tile * tilt);
  }
  // Goblin gates
  (arena.spots.goals || []).forEach((gate, team) => {
    pen.fillStyle = teamColors[team].color + "88";
    pen.fillRect(gate.x, gate.y * tilt, gate.w, gate.h * tilt);
    pen.strokeStyle = teamColors[team].color; pen.lineWidth = 6; pen.setLineDash([16, 10]);
    pen.strokeRect(gate.x + 3, gate.y * tilt + 3, gate.w - 6, gate.h * tilt - 6);
    pen.setLineDash([]);
    pen.fillStyle = "#fff"; pen.font = "bold 44px sans-serif"; pen.textAlign = "center";
    pen.fillText(teamColors[team].mark, gate.x + gate.w / 2, (gate.y + gate.h / 2) * tilt + 16);
  });
  for (const spot of [arena.spots.orb, arena.spots.treasure].filter(Boolean)) {
    pen.strokeStyle = "rgba(255,255,255,.55)"; pen.lineWidth = 5;
    pen.beginPath(); pen.ellipse(spot.x, spot.y * tilt, 60, 60 * tilt, 0, 0, Math.PI * 2); pen.stroke();
  }
  // Spots where gear appears
  for (const spot of arena.gearSpots || []) {
    oval(pen, spot.x, spot.y * tilt, 34, 34 * tilt, "rgba(27,31,59,.22)");
    pen.strokeStyle = spot.slot === "relic" || (spot.gear && gearSlot(spot.gear) === "relic") ? "#6fe0a5" : "#ffd23f"; pen.lineWidth = 4;
    pen.beginPath(); pen.ellipse(spot.x, spot.y * tilt, 34, 34 * tilt, 0, 0, Math.PI * 2); pen.stroke();
  }
  // Goo pits
  for (const pit of arena.pits) {
    pen.fillStyle = "#4d2f86"; pen.beginPath(); pen.roundRect(pit.x, pit.y * tilt, pit.w, pit.h * tilt, 22); pen.fill();
    pen.fillStyle = "#8a5bd6"; pen.beginPath(); pen.roundRect(pit.x + 5, pit.y * tilt + 12, pit.w - 10, pit.h * tilt - 17, 18); pen.fill();
  }
  for (const spring of arena.springs) drawSpring(pen, spring);
  pen.restore();
  floorPicture = { canvas, arena, scale, pad };
}

function drawSpring(pen, spring) {
  oval(pen, spring.x, spring.y * tilt + 4, 34, 28, "#a83f7c");
  oval(pen, spring.x, spring.y * tilt, 32, 26, "#ff8ad1");
  pen.save();
  pen.translate(spring.x, spring.y * tilt);
  pen.rotate(Math.atan2(spring.dirY * tilt, spring.dirX));
  shape(pen, [[-14, -6], [4, -6], [4, -14], [20, 0], [4, 14], [4, 6], [-14, 6]], "#fff");
  pen.restore();
}

function drawWall(pen, wall, arena, time) {
  let { x } = wall;
  if (wall.shaking) x += Math.sin(time * 70) * 4;
  const y = wall.y * tilt, h = wall.h * tilt;
  const [top, front] = wall.ram ? ["#c98a4b", "#8f5a2a"] : wall.gate ? ["#ffd86b", "#c2912a"] : ["#eef1ff", "#a7b0d6"];
  oval(pen, x + wall.w / 2, y + h, wall.w / 2 + 8, 9, "rgba(20,24,50,.18)");
  pen.fillStyle = front; pen.beginPath(); pen.roundRect(x, y + h - wallTall, wall.w, wallTall, 6); pen.fill();
  pen.fillStyle = top; pen.beginPath(); pen.roundRect(x, y - wallTall, wall.w, h, 8); pen.fill();
  if (wall.ram) { // a log with a red nose, and a warning before it strikes
    pen.fillStyle = wall.shaking || wall.striking ? "#ff3b4a" : "#e06d62";
    pen.beginPath(); pen.roundRect(wall.dirX > 0 ? x + wall.w - 24 : x, y - wallTall, 24, h + wallTall, 8); pen.fill();
    if (wall.shaking) {
      pen.font = "bold 40px sans-serif"; pen.textAlign = "center"; pen.fillStyle = "#ff3b4a"; pen.strokeStyle = "#fff"; pen.lineWidth = 6;
      const spot = wall.dirX > 0 ? 60 : arena.width - 60;
      pen.strokeText("!", spot, y - wallTall - 12); pen.fillText("!", spot, y - wallTall - 12);
    }
  }
}

// ----- The whole picture -----
function drawMatch(view, seconds) {
  const pen = gamePen, me = view.fighters.find((f) => f.seat === view.mySeat && view.mySeat >= 0);
  fitCanvas();
  moveCamera(view, me, seconds);
  paintFloor(view);
  const time = performance.now() / 1000;
  const all = camera.scale * camera.sharp;
  const shakeX = (Math.random() - 0.5) * effects.shake, shakeY = (Math.random() - 0.5) * effects.shake;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.fillStyle = "#20254a";
  pen.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  pen.setTransform(all, 0, 0, all, (camera.wide / 2 - camera.x + shakeX) * all, (camera.tall / 2 - camera.y + shakeY) * all);
  pen.drawImage(floorPicture.canvas, -floorPicture.pad, -floorPicture.pad, floorPicture.canvas.width / floorPicture.scale, floorPicture.canvas.height / floorPicture.scale);
  drawBubbles(pen, view.arena, time);

  const fighters = view.fighters.filter((f) => f.out <= 0), items = view.items.filter((i) => !i.away);
  for (const thing of [...fighters, ...items]) if (!thing.holder) oval(pen, thing.x, thing.y * tilt, thing.radius, thing.radius * 0.5, "rgba(20,24,50,.25)");
  for (const zone of view.zones) drawZone(pen, zone, view, time);
  for (const f of fighters) { drawWarning(pen, f, view, time); drawFeetRing(pen, f, view); }

  // Draw far things first, so near things cover them.
  const queue = view.walls.map((wall) => ({ y: wall.y + wall.h, draw: () => drawWall(pen, wall, view.arena, time) }));
  for (const f of fighters) queue.push({ y: f.y, draw: () => placeFighter(pen, f, view, time) });
  for (const item of items) if (!item.holder) queue.push({ y: item.y, draw: () => placeItem(pen, item, view, time) });
  for (const shot of view.shots) queue.push({ y: shot.y, draw: () => drawShot(pen, shot, view, time) });
  queue.sort((a, b) => a.y - b.y).forEach((thing) => thing.draw());

  drawEffects(pen);
  for (const f of fighters) if (f.kind === "player") drawName(pen, f, view, time);
  const offered = items.find((i) => i.id === view.target && i.kind === "gear"); // the name of what you'd pick up
  if (offered) outlined(pen, gearInfo(offered.gear).name, offered.x, offered.y * tilt - 62, 20, "#fff");
  drawMarkers(pen, view, time);
}

function drawBubbles(pen, arena, time) {
  arena.pits.forEach((pit, p) => {
    for (let i = 0; i < 5; i++) {
      const age = (time * 0.4 + i * 0.37 + p * 0.2) % 1;
      const x = pit.x + 22 + ((i * 67 + Math.floor(time * 0.4 + i * 0.37 + p * 0.2) * 41) % (pit.w - 44));
      oval(pen, x, (pit.y + 24 + (i * 29) % (pit.h - 40)) * tilt, 9 * age, 7 * age, `rgba(217,194,255,${0.8 - age * 0.7})`);
    }
  });
}

// The ring at your feet shows your team, and fills up as you get wobbly.
function drawFeetRing(pen, f, view) {
  const wide = f.radius + 9, tall = wide * 0.62, y = f.y * tilt;
  pen.lineWidth = 5;
  if (f.team >= 0 || f.seat === view.mySeat) {
    pen.strokeStyle = f.team >= 0 ? teamColors[f.team].color : "rgba(255,255,255,.85)";
    pen.beginPath(); pen.ellipse(f.x, y, wide, tall, 0, 0, Math.PI * 2); pen.stroke();
  }
  if (f.wobble > 2) {
    pen.strokeStyle = f.wobble >= 75 ? "#ff3b4a" : f.wobble >= 50 ? "#ff8a2b" : "#ffe45c";
    pen.beginPath(); pen.ellipse(f.x, y, wide + 6, tall + 5, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f.wobble / 100); pen.stroke();
  }
  const info = view.modeInfo.goblins && view.modeInfo.goblins.find((g) => g[0] === f.id);
  if (info && info[1] === goblinJobs.waiting) { // how close a team is to winning this goblin over
    const [, , claim, team, stuck] = info;
    pen.strokeStyle = "rgba(255,255,255,.6)"; pen.lineWidth = 4; pen.setLineDash([10, 9]);
    pen.beginPath(); pen.ellipse(f.x, y, goblinRush.claimRange, goblinRush.claimRange * tilt, 0, 0, Math.PI * 2); pen.stroke(); pen.setLineDash([]);
    if (claim > 0 && teamColors[team]) {
      pen.strokeStyle = stuck ? "#ff5d5d" : teamColors[team].color; pen.lineWidth = 9;
      pen.beginPath(); pen.ellipse(f.x, y, goblinRush.claimRange, goblinRush.claimRange * tilt, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, claim / goblinRush.claimSeconds)); pen.stroke();
    }
  }
}

function placeFighter(pen, f, view, time) {
  pen.save();
  pen.translate(f.x, f.y * tilt - f.z);
  if (f.dodge > 0) pen.globalAlpha = 0.55;
  else if (f.safe > 0) pen.globalAlpha = 0.7 + Math.sin(time * 25) * 0.25; // blinking means hits do less right now
  const swung = f.swing > 0 && weapons[f.weapon][f.casting || "hit"];
  if (swung && swung.aim.shape === "cone") { // whoosh!
    pen.strokeStyle = "rgba(255,255,255,.85)"; pen.lineWidth = 9; pen.lineCap = "round";
    // The same shape as the real hit, so you can see why it touched you or didn't.
    pen.save(); pen.scale(1, tilt);
    pen.beginPath(); pen.arc(0, 0, swung.aim.reach * punchReach - movement.radius, f.face - swung.aim.angle, f.face + swung.aim.angle); pen.stroke();
    pen.restore();
  }
  const flash = effects.flash.has(f.id);
  if (f.kind === "goblin") drawGoblin(pen, f, time, flash);
  else if (view.seats[f.seat]) drawFighter(pen, f, view.seats[f.seat].look, time, flash);
  const held = view.items.find((i) => i.id === f.holding);
  if (f.speedBoost < 0.95) oval(pen, 0, -4, 30, 11, "rgba(170,230,255,.7)"); // chilly feet
  if (held) { pen.translate(0, f.kind === "goblin" ? -44 : -52); drawItem[held.kind](pen, time); }
  if (view.target === f.id) drawTarget(pen, -24, time);
  if (isCharging(f)) drawChargeRing(pen, f, time);
  pen.restore();
}
function placeItem(pen, item, view, time) {
  pen.save();
  pen.translate(item.x, item.y * tilt - item.z);
  if (item.z > 6 && item.kind !== "orb") pen.rotate(Math.sin(time * 9 + item.id) * 0.25);
  if (item.kind === "gear") drawGroundGear(pen, item.gear, time);
  else drawItem[item.kind](pen, time);
  if (view.target === item.id) drawTarget(pen, -18, time);
  pen.restore();
}
// Shows what the action button will do something to
function drawTarget(pen, y, time) {
  pen.strokeStyle = "#fff"; pen.lineWidth = 4; pen.setLineDash([14, 9]); pen.lineDashOffset = -time * 40;
  pen.beginPath(); pen.arc(0, y, 38, 0, Math.PI * 2); pen.stroke();
  pen.setLineDash([]);
}

function outlined(pen, text, x, y, size, color) {
  pen.font = `900 ${size}px ui-rounded, system-ui, sans-serif`;
  pen.textAlign = "center";
  pen.lineJoin = "round";
  pen.lineWidth = size / 4;
  pen.strokeStyle = "rgba(27,31,59,.85)";
  pen.strokeText(text, x, y);
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
function drawName(pen, f, view, time) {
  const seat = view.seats[f.seat];
  if (!seat) return;
  const y = f.y * tilt - f.z - (f.holding ? 122 : 82);
  const mark = f.team >= 0 ? teamColors[f.team].mark + " " : "";
  outlined(pen, mark + (f.seat === view.mySeat ? "YOU" : fighterNames[seat.look.name]), f.x, y, 17, f.team >= 0 ? teamColors[f.team].color : fighterColors[seat.look.color].body);
  if (relics[f.relic].icon) { pen.font = "15px sans-serif"; pen.fillStyle = "#fff"; pen.fillText(relics[f.relic].icon, f.x, y - 17); }
  if (f.seat === view.mySeat) outlined(pen, "▼", f.x, y + 17 + Math.sin(time * 5) * 2, 13, "#fff");
}

function drawEffects(pen) {
  for (const bit of effects.bits) {
    pen.globalAlpha = Math.min(1, bit.life * 3);
    oval(pen, bit.x, bit.y * tilt - bit.z, bit.size, bit.size, bit.color);
  }
  for (const word of effects.words) {
    pen.globalAlpha = Math.min(1, word.life * 3);
    outlined(pen, word.text, word.x, word.y * tilt - word.z, word.size, word.color);
  }
  pen.globalAlpha = 1;
}

// A pointer over the treasure, or at the edge of the screen when it's far away
function drawMarkers(pen, view, time) {
  for (const marker of view.mode.markers(view)) {
    const x = marker.x, y = marker.y * tilt - marker.z - 62 + Math.sin(time * 5) * 5;
    const left = camera.x - camera.wide / 2 + 60, right = camera.x + camera.wide / 2 - 60;
    const top = camera.y - camera.tall / 2 + 90, bottom = camera.y + camera.tall / 2 - 40;
    if (x > left && x < right && y > top - 30 && y < bottom) {
      shape(pen, [[x - 11, y], [x + 11, y], [x, y + 14]], marker.color);
      continue;
    }
    const edgeX = keepBetween(x, left, right), edgeY = keepBetween(y, top, bottom);
    pen.save();
    pen.translate(edgeX, edgeY);
    oval(pen, 0, 0, 28, 28, "rgba(27,31,59,.8)");
    pen.rotate(Math.atan2(y - edgeY, x - edgeX));
    shape(pen, [[28, -12], [28, 12], [46, 0]], marker.color);
    pen.restore();
    outlined(pen, marker.text, edgeX, edgeY + 6, 16, marker.color);
  }
}
