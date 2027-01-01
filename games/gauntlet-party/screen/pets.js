// ===== DRAWING PETS: the little one that follows you, and the big one that fights =====
// images/pets.png has one row for each pet. In each row: stand, run, run, sit, sit with eyes closed,
// and then the big one: stand, run, run, hit. (0, 0) is the spot between its feet.
const petRow = { fox: 0, bear: 1, bunny: 2 }, petCell = 80, petFeet = 66, runFrames = [0, 1, 0, 2];
const petGlow = { fox: "255,160,60", bear: "120,190,255", bunny: "255,150,215" };
// Which pet does this hero have? "" for the other classes. At level 1 it can't fight yet, but it already follows you.
const petOf = (person) => (person.cls === "wildheart" ? specs[person.spec || person.want || defaultSpec("wildheart")].special.kind : "");
function stampPet(c, kind, cell, face) {
  c.save();
  if (Math.cos(face) < 0) c.scale(-1, 1);
  stamp(c, art.pets, petCell, cell, petRow[kind], -petCell / 2, -petFeet);
  c.restore();
}

// ----- The little one -----
// Every phone moves these by itself. They're only for looking at, so it doesn't matter if they're not in the same spot.
const followers = new Map(); // which hero -> { x, y, face, running, rest, room }
function moveFollowers(view, seconds) {
  for (const hero of view.heroes) {
    const person = personAt(view, hero.id), big = view.allies.find((a) => a.owner === hero.id && petRow[a.kind] !== undefined);
    if (!petOf(person)) { followers.delete(hero.id); continue; }
    let pet = followers.get(hero.id);
    if (!pet || pet.room !== view.room || Math.hypot(pet.x - hero.x, pet.y - hero.y) > 420) followers.set(hero.id, pet = { x: hero.x - 46, y: hero.y + 8, face: 0, running: false, rest: 0, room: view.room });
    if (big) { Object.assign(pet, { x: big.x, y: big.y, face: big.face, rest: 0 }); continue; } // so it's in the right place when it gets little again
    const far = Math.hypot(hero.x - pet.x, hero.y - pet.y);
    pet.running = far > (pet.running ? 50 : 72);
    pet.rest = pet.running ? 0 : pet.rest + seconds;
    if (!pet.running) continue;
    pet.face = Math.atan2(hero.y - pet.y, hero.x - pet.x);
    const step = Math.min(far - 44, Math.max(150, far * 3.4) * seconds);
    pet.x += Math.cos(pet.face) * step;
    pet.y += Math.sin(pet.face) * step;
  }
}
function littlePets(view, time) { // for drawScene, which sorts everything from far to close
  return view.heroes.filter((h) => followers.has(h.id) && !view.allies.some((a) => a.owner === h.id && petRow[a.kind] !== undefined)).map((hero) => {
    const pet = followers.get(hero.id), person = personAt(view, hero.id);
    return { y: pet.y, draw: () => { const c = pen; c.save(); c.translate(pet.x, pet.y); if (hero.away) c.globalAlpha = 0.4; drawLittlePet(c, petOf(person), pet, time + hero.id, hero.down); c.restore(); } };
  });
}
function drawLittlePet(c, kind, pet, time, worried = false) {
  shadow(c, 13);
  if (pet.running) { const n = Math.floor(time * 11) % 4; c.translate(0, n % 2 ? -3 : 0); stampPet(c, kind, runFrames[n], pet.face); return; }
  if (worried) c.translate(0, -Math.abs(Math.sin(time * 6)) * 5); // hop, hop: "somebody help my friend!"
  const cell = pet.rest < 0.8 || worried ? 0 : time % 3.4 < 0.16 ? 4 : 3;
  c.scale(1, 1 + Math.sin(time * 3) * 0.02);
  stampPet(c, kind, cell, pet.face);
}

// ----- The big one -----
function drawBigPet(c, ally, person, time) {
  const { kind } = ally, step = strideOf("ally" + ally.id, ally.x, ally.y), huge = talentBonus(person).petBig ? 1.22 : 1, glow = petGlow[kind], flies = kind === "bunny";
  if (ally.left < 0.12 && Math.sin(time * 24) > 0) c.globalAlpha = 0.45; // almost done
  c.fillStyle = `rgba(${glow},.35)`; c.beginPath(); c.ellipse(0, 2, 34 * huge, 16 * huge, 0, 0, 7); c.fill();
  c.strokeStyle = `rgba(${glow},.95)`; c.lineWidth = 3; c.setLineDash([7, 6]); c.lineDashOffset = -time * 20; c.stroke(); c.setLineDash([]);
  shadow(c, 20);
  if (flies) c.translate(0, -14 + Math.sin(time * 5) * 4);
  c.scale(huge, huge);
  if (ally.act === "windup") c.translate(0, -Math.sin(Math.min(1, ally.part) * Math.PI) * 34); // the bear jumps before its slam
  const hitting = ally.act === "swing" || ally.act === "windup" || ally.act === "cast", running = step.moving > 0.4 || flies;
  if (ally.act === "swing") { const jump = Math.sin(Math.min(1, ally.part) * Math.PI) * 14; c.translate(Math.cos(ally.face) * jump, Math.sin(ally.face) * jump * 0.6); }
  stampPet(c, kind, hitting ? 8 : running ? 5 + runFrames[Math.floor(time * 10) % 4] : 5, ally.face);
}

Object.assign(farSpecials, {
  bearSlam(c, zone) {
    drawGoodCircle(c, zone, "#5ecbff", "rgba(94,203,255,.22)");
    c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 4; c.beginPath(); c.arc(zone.x, zone.y, zone.r * zone.part, 0, 7); c.stroke();
  },
  garden(c, zone, time) {
    c.globalAlpha = zone.part > 0.85 && Math.sin(time * 20) > 0 ? 0.5 : 1;
    drawGoodCircle(c, zone, "#ff8ac2", "rgba(150,235,130,.4)", [4, 10]);
    for (let i = 0; i < 11; i++) { // flowers that sway
      const way = i * 2.4, far = Math.sqrt((i + 0.5) / 11) * zone.r * 0.86, x = zone.x + Math.cos(way) * far + Math.sin(time * 2 + i) * 2, y = zone.y + Math.sin(way) * far;
      c.fillStyle = "#3f9a4c"; c.fillRect(x - 1.5, y, 3, 9);
      pixelPicture(c, "flower", x, y - 3, 2.2, ["#ff8ac2", "#ffffff", "#c9a2ff"][i % 3]);
    }
    c.globalAlpha = 1;
  },
});
Object.assign(newsLooks, {
  petUp: (n) => { ring(n.x, n.y, 90, "255,236,150", 0.6); burst(n.x, n.y - 24, 26, ["#ffe14a", "#fff", "#ff8ac2"], 230, 7, 110); },
  petDone: (n) => burst(n.x, n.y - 14, 10, ["#fff6d0", "#d8cdf0"], 120, 7, 40),
  foxBurst: (n, mine) => { ring(n.x, n.y, n.v, "255,160,60", 0.4); burst(n.x, n.y - 10, 18, ["#ff8a3c", "#ffe14a", "#fff"], 280, 7, 70); shake = Math.max(shake, mine ? 4 : 1); },
  bearSlam: (n, mine) => { ring(n.x, n.y, n.v, "120,190,255", 0.5); ring(n.x, n.y, n.v * 0.6, "255,255,255", 0.35); burst(n.x, n.y, 24, ["#b98050", "#8cdcff", "#fff6d0"], 310, 9, 100); shake = Math.max(shake, mine ? 10 : 4); },
  pollen: (n) => { ring(n.x, n.y, n.v, "255,170,220", 0.45); burst(n.x, n.y - 20, 10, ["#ffb8e8", "#ffe14a", "#fff"], 150, 5, 50); },
  garden: (n) => { ring(n.x, n.y, n.v, "150,235,130", 0.7); burst(n.x, n.y, 18, ["#8fe36b", "#ff8ac2", "#fff"], 200, 6, 80); },
  hug: (n) => { for (let i = 0; i < 3; i++) burst(n.x + (i - 1) * 16, n.y - 50, 3, ["#ff8ac2", "#ff4f7b", "#fff"], 70, 6, 120); },
});
Object.assign(newsSounds, {
  acorn: (m) => { playSound(420, 900, 0.07, "triangle", m ? 0.07 : 0.02); playSound(180, 120, 0.05, "square", m ? 0.03 : 0.01); },
  petUp: () => playTune([523, 659, 784, 1046], 0.06, 0.09),
  petDone: (m) => m && playTune([784, 587], 0.08, 0.06),
  foxBurst: (m) => playSound(500, 70, 0.22, "sawtooth", m ? 0.07 : 0.03),
  bearSlam: (m) => { playSound(120, 30, 0.5, "sawtooth", m ? 0.12 : 0.05); if (m) buzz(50); },
  pollen: () => playTune([1046, 1318], 0.05, 0.04),
  garden: () => playTune([784, 988, 1175, 1568], 0.07, 0.07),
  hug: (m) => m && playTune([880, 1175], 0.06, 0.06),
});
