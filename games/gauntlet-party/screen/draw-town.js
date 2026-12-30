// ===== DRAWING THE TOWN: buildings, the training grounds and little details =====
// images/town.png has four squares, each 176 wide and 160 tall: 0 Blacksmith, 1 Adventure Board,
// 2 biscuit fountain, 3 score board. Boo's Shop is the same picture as in the Crypt (images/events.png).
const inTown = (view) => !!view.dungeon.town;
function drawTownPicture(c, cell, x, y, size = 1) { if (art.town) c.drawImage(art.town, cell * 176, 0, 176, 160, x - 88 * size, y - 158 * size, 176 * size, 160 * size); }

// Which building am I standing at? Gives its row from townSpots (data/town.js), or nothing.
function spotNear(view) {
  if (!inTown(view) || !view.me) return null;
  const id = Object.keys(townSpots).find((name) => farApart(townSpots[name], view.me) < townSpots[name].reach);
  return id ? { id, ...townSpots[id] } : null;
}
const inYard = (view, { x, y }) => { const { yard } = view.room; return x > yard.x - 30 && x < yard.x + yard.w + 30 && y > yard.y - 30; };

// Look up at the gate and the buildings, but not so far that the card covers your hero.
const townLookUp = (view) => (spotNear(view) ? 75 : view.me && view.me.y < 340 ? 130 : 30);

// Painted once onto the floor, with the rest of the room (paintFloor in draw-room.js)
function paintTownFloor(c, room) {
  for (const [x, y, w, h] of room.paths) { c.fillStyle = "#c98f3f"; roundBox(c, x - 5, y - 5, w + 10, h + 10, 18); c.fill(); }
  for (const [x, y, w, h] of room.paths) { c.save(); roundBox(c, x, y, w, h, 14); c.clip(); layTiles(c, 3, x, y, w, h); c.restore(); }
  const { x, y, w, h } = room.yard;
  c.fillStyle = "#b9793f"; roundBox(c, x - 6, y - 6, w + 12, h + 12, 20); c.fill();
  c.save(); roundBox(c, x, y, w, h, 16); c.clip(); layTiles(c, 4, x, y, w, h); c.restore();
  // A low fence. It's only paint, so nobody gets stuck on it.
  const post = (px, py) => { c.fillStyle = ink; c.fillRect(px - 6, py - 26, 12, 30); c.fillStyle = "#f7a24b"; c.fillRect(px - 4, py - 24, 8, 26); c.fillStyle = "#ffd06a"; c.fillRect(px - 4, py - 24, 8, 4); };
  const rail = (px, py, wide) => { for (const up of [18, 8]) { c.fillStyle = ink; c.fillRect(px, py - up - 4, wide, 8); c.fillStyle = "#e58a35"; c.fillRect(px, py - up - 2, wide, 4); } };
  for (const [from, to] of [[x, x + 90], [x + w - 90, x + w]]) { rail(from, y, to - from); for (let px = from; px <= to; px += 45) post(px, y); }
  for (let py = y + 50; py < y + h; py += 50) { post(x, py); post(x + w, py); }
}

function drawTownFloor(c, view, time) {
  const near = spotNear(view);
  for (const [id, spot] of Object.entries(townSpots)) { // a mat in front of every door
    const here = near && near.id === id;
    c.save(); c.translate(spot.x, spot.y); c.scale(1, 0.5);
    c.fillStyle = spot.color + (here ? "aa" : "55"); c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill();
    c.setLineDash([16, 11]); c.lineDashOffset = -time * (here ? 80 : 20);
    c.strokeStyle = ink; c.lineWidth = 9; c.stroke(); c.strokeStyle = here ? "#ffffff" : spot.color; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
    c.restore();
  }
  const { me } = view;
  if (me && inYard(view, me)) { // how far my attack reaches
    const person = personAt(view, me.id), { range } = heroStats(person, person.level).attack;
    c.setLineDash([12, 12]); c.lineDashOffset = -time * 20; c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3;
    c.beginPath(); c.arc(me.x, me.y, range, 0, 7); c.stroke(); c.setLineDash([]);
  }
}

function townThings(view, time) { // for the list in drawScene, so things in front are drawn last
  if (!inTown(view)) return [];
  const { room } = view, c = pen, things = [], add = (y, draw) => things.push({ y, draw });
  const building = (x, y, wide, draw) => add(y, () => { c.fillStyle = "rgba(50,20,90,.28)"; c.beginPath(); c.ellipse(x, y, wide, 11, 0, 0, 7); c.fill(); draw(x, y); });
  building(170, 190, 84, (x, y) => {
    drawTownPicture(c, 0, x, y);
    for (let i = 0; i < 3; i++) { const age = (time * 0.4 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${0.7 * (1 - age)})`; c.beginPath(); c.arc(x + 45 + Math.sin(age * 5 + i) * 7, y - 158 - age * 46, 6 + age * 9, 0, 7); c.fill(); } // smoke
  });
  building(1050, 190, 84, (x, y) => drawEventPicture(c, 0, x, y));
  building(400, 118, 60, (x, y) => drawTownPicture(c, 1, x, y, 0.8));
  building(620, 468, 62, (x, y) => {
    drawTownPicture(c, 2, x, y);
    for (let i = 0; i < 10; i++) { const age = (time * 1.1 + i / 10) % 1, side = i % 2 ? 1 : -1; c.fillStyle = "#c8f7ff"; c.fillRect(x + side * (24 + age * 17) - 2, y - 82 + age * age * 54 - Math.sin(age * 3.1) * 8, 4, 6); } // water drops
  });
  building(...room.score, 60, (x, y) => drawScore(c, view, x, y, time));
  // A duck on the pond
  const [px, py, pw, ph] = room.blocks.find((b) => b[4] === "water"), swim = Math.sin(time * 0.35);
  add(py + ph / 2, () => { c.save(); c.translate(px + pw / 2 + swim * (pw / 2 - 40), py + ph / 2 + Math.sin(time * 2) * 3); if (Math.cos(time * 0.35) > 0) c.scale(-1, 1); c.font = `34px ${letters}`; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText("🦆", 0, 8); c.restore(); });
  // Gloop is a friendly slime who lives here. He hops around, and only on your own screen.
  const gx = 470 + Math.sin(time * 0.22) * 170, gy = 560 + Math.sin(time * 0.31) * 60, hop = Math.abs(Math.sin(time * 4)) * 9;
  add(gy, () => {
    c.save(); c.translate(gx, gy); shadow(c, 22);
    c.translate(0, -hop); if (Math.cos(time * 0.22) < 0) c.scale(-1, 1);
    if (art.squishy) c.drawImage(art.squishy, 0, 0, 72, 76, -32, -65, 64, 68);
    c.restore();
    if (view.me && farApart(view.me, { x: gx, y: gy }) < 85) bubble(c, gx, gy - 74 - hop, "Blub! Hello!");
  });
  return things;
}
function bubble(c, x, y, words) {
  c.font = `900 15px ${letters}`; c.textAlign = "center"; c.textBaseline = "alphabetic";
  const wide = c.measureText(words).width + 20;
  c.fillStyle = "#ffffff"; roundBox(c, x - wide / 2, y - 20, wide, 28, 12); c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
  c.fillStyle = ink; c.fillText(words, x, y);
}
function drawTownSigns(c, view, time) { // names over the buildings, on top of everybody
  if (!inTown(view)) return;
  const near = spotNear(view);
  for (const [id, { name, icon, color, x, top }] of Object.entries(townSpots)) {
    const words = `${icon} ${name}`, here = near && near.id === id, y = top - (here ? Math.abs(Math.sin(time * 6)) * 5 : 0);
    c.font = `900 18px ${letters}`; c.textAlign = "center"; c.textBaseline = "alphabetic";
    const wide = c.measureText(words).width + 22;
    c.fillStyle = "rgba(74,44,150,.95)"; roundBox(c, x - wide / 2, y - 22, wide, 31, 11); c.fill(); c.strokeStyle = here ? "#fff" : color; c.lineWidth = 3; c.stroke();
    c.fillStyle = color; c.fillText(words, x, y);
  }
}

// ----- The training grounds count how hard you hit -----
// Only my own hits, and only on my own phone. A new try starts after a few quiet seconds.
let practice = { from: 0, last: -99, sum: 0, best: 0 };
function countPractice(damage) {
  if (clock - practice.last > 4) practice = { from: clock, last: clock, sum: 0, best: 0 };
  practice.last = clock;
  practice.sum += damage;
  practice.best = Math.max(practice.best, damage);
}
function drawScore(c, view, x, y, time) {
  drawTownPicture(c, 3, x, y);
  const { from, last, sum, best } = practice, each = Math.round(sum / (last - from + 0.6));
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#eafff0";
  c.font = `900 17px ${letters}`; c.fillText(sum ? `${each} a second` : "🎯 Hit me!", x, y - 73);
  c.font = `700 13px ${letters}`; c.fillStyle = "#ffe14a"; c.fillText(sum ? `best hit ${best}` : "nobody gets hurt", x, y - 57);
}
