// ===== SPARKLES, NUMBERS AND SHAKES =====
const letters = `"Arial Rounded MT Bold", ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
let zaps = [], bits = [], numbers = [], rings = [], slashes = [], shake = 0;
const flashes = new Map(); // who just got hit, so they can blink

function burst(x, y, count, colors, fast = 160, size = 5, up = 60) {
  if (bits.length > 260) return; // phones like it when we stop somewhere
  for (let i = 0; i < count; i++) {
    const way = Math.random() * 6.28, speed = fast * (0.3 + Math.random() * 0.9);
    bits.push({ x, y, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed * 0.7 - up, size: size * (0.5 + Math.random()), color: colors[i % colors.length], age: 0, life: 0.35 + Math.random() * 0.35 });
  }
}
function floatText(x, y, text, color, size = 20) { if (numbers.length < 40) numbers.push({ x: x + (Math.random() - 0.5) * 22, y, text, color, size, age: 0 }); }
function ring(x, y, r, color, life = 0.4) { rings.push({ x, y, r, color, age: 0, life }); }

// What each piece of news looks like. "mine" means it was about my own hero.
const newsLooks = {
  hit: (n, mine) => { burst(n.x, n.y + 14, 5, ["#fff", "#ffe48a"], 170, 4); floatText(n.x, n.y - 14, n.v, mine ? "#ffffff" : "#cfc6e6", mine ? 22 : 15); },
  block: (n) => { burst(n.x, n.y + 14, 4, ["#ffd24a", "#fff"], 200, 3); floatText(n.x, n.y - 14, "clank!", "#c9d2dd", 15); },
  swing: (n) => slashes.push({ x: n.x, y: n.y, angle: n.v / 100, age: 0 }),
  thrust: (n) => slashes.push({ x: n.x, y: n.y, angle: n.v / 100, age: 0, poke: true }),
  slam: (n, mine) => { ring(n.x, n.y, n.v, "255,255,255", 0.3); burst(n.x, n.y, 7, ["#fff6d0", "#d8cdf0"], 190, 6); if (mine) shake = Math.max(shake, 3); },
  quake: (n, mine) => { ring(n.x, n.y, n.v, "255,226,90", 0.55); ring(n.x, n.y, n.v * 0.6, "150,190,255", 0.4); burst(n.x, n.y, 12, ["#ffe14a", "#8aa8ff", "#fff"], 290, 6); shake = Math.max(shake, mine ? 7 : 3); },
  frostPop: (n) => { ring(n.x, n.y, n.v, "170,230,255", 0.45); burst(n.x, n.y - 14, 10, ["#dff6ff", "#8fd8ff", "#fff"], 230, 6, 30); },
  bark: (n, mine) => { ring(n.x, n.y, 62, "143,227,107", 0.6); burst(n.x, n.y - 24, 10, ["#8fe36b", "#b9793f"], 130, 6); if (mine) floatText(n.x, n.y - 92, "Bark!", "#8fe36b", 22); },
  finder: (n, mine) => { if (mine) { floatText(n.x, n.y - 92, "Found something!", "#ffe14a", 22); ring(n.x, n.y, 80, "255,226,120", 0.6); } },
  pop: (n) => { burst(n.x, n.y - 14, 13, ["#fff6d0", "#d8cdf0", "#ffd24a"], 210, 9); ring(n.x, n.y - 10, n.v * 2.2, "255,246,208"); },
  bossPop: (n) => { for (let i = 0; i < 6; i++) setTimeout(() => burst(n.x + (Math.random() - 0.5) * 130, n.y - Math.random() * 110, 22, ["#8a6248", "#ffd24a", "#fff6d0", "#79a857"], 320, 11), i * 160); shake = 16; ring(n.x, n.y, 320, "255,210,74", 0.9); },
  ouch: (n, mine) => { burst(n.x, n.y - 24, 7, ["#ff6b5a", "#ffc2b0"], 190, 5); floatText(n.x, n.y - 66, "-" + n.v, "#ff8a7a", mine ? 26 : 17); if (mine) shake = Math.max(shake, 7); },
  heal: (n) => { burst(n.x, n.y - 24, 6, ["#9cffb0", "#fff"], 70, 5, 110); floatText(n.x, n.y - 66, "+" + n.v, "#9cffb0", 18); },
  foeHeal: (n) => burst(n.x, n.y - 20, 6, ["#e3a6ff"], 60, 5, 110),
  down: (n) => { ring(n.x, n.y, 130, "255,107,90", 0.7); shake = Math.max(shake, 8); },
  up: (n) => { ring(n.x, n.y, 170, "156,255,176", 0.7); burst(n.x, n.y - 20, 24, ["#9cffb0", "#fff", "#ffd24a"], 220, 7, 120); },
  heart: (n) => burst(n.x, n.y - 14, 12, ["#ff8ac2", "#fff"], 150, 6, 90),
  poof: (n) => burst(n.x, n.y - 10, 8, ["#bcb0d8", "#e8e0f8"], 110, 9, 30),
  boom: (n) => { ring(n.x, n.y, n.v * 1.15, "255,150,80"); burst(n.x, n.y, 16, ["#ff9f5a", "#ffe14a", "#6d5a6a"], 280, 8); shake = Math.max(shake, 5); },
  plop: (n) => { ring(n.x, n.y, 62, "143,227,107", 0.3); burst(n.x, n.y, 6, ["#8fe36b"], 130, 5); },
  volleyUp: (n) => burst(n.x, n.y - 40, 10, ["#ffd24a", "#fff", "#b9793f"], 240, 5, 220),
  rain: (n) => { ring(n.x, n.y, n.v, "255,226,120", 0.35); for (let i = 0; i < Math.min(8, n.v / 12); i++) { const way = Math.random() * 6.28, far = Math.random() * n.v; burst(n.x + Math.cos(way) * far, n.y + Math.sin(way) * far, 3, ["#fff6d0", "#ffd24a", "#b9793f"], 130, 4, 50); } },
  hawk: (n) => { ring(n.x, n.y - 30, 60, "255,226,120", 0.5); burst(n.x, n.y - 40, 12, ["#b9793f", "#fff", "#ffd24a"], 160, 5, 90); },
  trapSet: (n) => ring(n.x, n.y, 70, "94,203,255", 0.4),
  trapBoom: (n, mine) => { ring(n.x, n.y, n.v, "255,190,80", 0.45); burst(n.x, n.y, 18, ["#ff9f5a", "#ffe14a", "#5ecbff", "#fff"], 290, 7, 80); shake = Math.max(shake, mine ? 6 : 2); },
  meteorUp: (n) => burst(n.x, n.y - 50, 14, ["#ff9f3a", "#ffe14a"], 170, 6, 200),
  impact: (n, mine) => { ring(n.x, n.y, n.v * 1.1, "255,150,70", 0.6); ring(n.x, n.y, n.v * 0.6, "255,240,180", 0.4); burst(n.x, n.y, 30, ["#ff9c3a", "#ffe14a", "#7a4a26", "#fff6d0"], 360, 10, 130); shake = Math.max(shake, mine ? 12 : 5); },
  blizzard: (n) => { ring(n.x, n.y, n.v, "220,245,255", 0.7); burst(n.x, n.y, 22, ["#dff6ff", "#8fd8ff", "#fff"], 260, 6, 40); },
  shatter: (n) => { ring(n.x, n.y, n.v, "170,230,255", 0.45); burst(n.x, n.y - 14, 22, ["#dff6ff", "#8fd8ff", "#fff"], 330, 8, 60); shake = Math.max(shake, 4); },
  thunder: (n, mine) => { ring(n.x, n.y, 60, "255,240,140", 0.3); burst(n.x, n.y - 16, 14, ["#fff", "#ffe14a", "#9fe3ff"], 260, 5, 50); shake = Math.max(shake, mine ? 6 : 2); },
  seed: (n) => { ring(n.x, n.y, n.v, "255,240,140", 0.4); burst(n.x, n.y - 14, 16, ["#fff", "#ffe14a", "#9fe3ff"], 280, 5, 40); },
  pulse: (n) => { ring(n.x, n.y, n.v, "217,155,255", 0.35); burst(n.x, n.y - 14, 6, ["#d99bff", "#fff"], 160, 5, 40); },
  nobody: (n, mine) => { if (mine) floatText(n.x, n.y - 90, "Nobody close!", "#ffffff", 19); },
  bastion: (n) => { ring(n.x, n.y, n.v, "255,226,120", 0.6); burst(n.x, n.y, 20, ["#5ecbff", "#ffd24a", "#fff"], 260, 6, 70); },
  seismic: (n, mine) => { ring(n.x, n.y, n.v, "255,170,90", 0.5); ring(n.x, n.y, n.v * 0.6, "255,240,200", 0.35); burst(n.x, n.y, 26, ["#ff9c3a", "#b9793f", "#fff6d0"], 330, 9, 110); shake = Math.max(shake, mine ? 12 : 5); },
  shock: (n, mine) => { ring(n.x, n.y, n.v, "255,210,74", 0.4); burst(n.x, n.y, 10, ["#ffd24a", "#b9793f"], 220, 7, 70); shake = Math.max(shake, mine ? 5 : 2); },
  crack: (n) => { for (let i = 1; i < 7; i++) burst(n.x + Math.cos(n.v / 100) * i * 45, n.y + Math.sin(n.v / 100) * i * 45, 5, ["#ff9c3a", "#ffd24a", "#7a4a26"], 130, 7, 90); },
  spirit: (n) => { ring(n.x, n.y, 80, "168,244,255", 0.7); burst(n.x, n.y - 26, 22, ["#a8f4ff", "#fff", "#5ecbff"], 170, 6, 100); },
  oath: (n) => ring(n.x, n.y, n.v, "168,244,255", 0.5),
  shieldUp: (n, mine) => { ring(n.x, n.y - 28, 44, "140,220,255", 0.4); if (mine) floatText(n.x, n.y - 88, "Shield!", "#a8e4ff", 18); },
  soak: (n, mine) => { burst(n.x, n.y - 28, 7, ["#8cdcff", "#fff"], 180, 5); if (mine) floatText(n.x, n.y - 66, "blocked " + n.v, "#a8e4ff", 17); },
  clink: (n) => burst(n.x, n.y, 4, n.who ? ["#aeeaff", "#fff"] : ["#fff3d6", "#caa06a"], 110, 4, 20),
  bossHere: (n) => { shake = 14; ring(n.x, n.y, 260, "255,107,90", 0.8); },
  zap: (n) => { const v = n.v, x = n.x + Math.floor(v / 1000) - 500, y = n.y + (v % 1000) - 500; zaps.push({ x1: n.x, y1: n.y - 20, x2: x, y2: y - 20, age: 0 }); burst(x, y - 20, 6, ["#fff", "#9fe3ff"], 190, 4); },
  echo: (n, mine) => { if (mine) floatText(n.x, n.y - 90, "Echo!", "#d99bff", 24); ring(n.x, n.y, 90, "217,155,255"); },
  wave: (n) => { ring(n.x, n.y, n.v, "156,255,176", 0.8); burst(n.x, n.y - 20, 24, ["#9cffb0", "#fff"], 260, 7, 60); },
  levelUp: (n, mine) => { ring(n.x, n.y, 150, "255,226,120", 0.9); burst(n.x, n.y - 30, 34, ["#ffd24a", "#fff", "#ff8ac2"], 280, 7, 180); floatText(n.x, n.y - 100, `Level ${n.v}!`, "#ffd24a", mine ? 30 : 20); },
  loot: (n, mine) => { if (mine) burst(n.x, n.y - 16, 16, [rarities[n.v].color, "#fff"], 210, 6, 120); },
  bossHurt: (n, mine, view) => { const boss = view && view.foes.find((f) => monsters[f.kind].boss); showBanner(`${boss ? monsters[boss.kind].name : "The boss"} is furious!`, "Watch the floor!", 2); },
  hazardOn: (n) => { const kind = hazardOrder[n.v]; if (kind === "rubble") { ring(n.x, n.y, 80, "255,255,255", 0.35); burst(n.x, n.y, 12, ["#cbbdff", "#8f7fc4", "#fff"], 220, 7); } if (kind === "puffshroom") burst(n.x, n.y - 30, 12, ["#dba6ff", "#a855d6"], 180, 7, 40); },
  splat: (n) => { ring(n.x, n.y, n.v, "255,255,255", 0.3); burst(n.x, n.y, 8, ["#fff", "#dfeaf5"], 170, 5); },
  guard: (n, mine) => { burst(n.x, n.y + 6, 3, ["#a8f07a", "#fff"], 120, 4); floatText(n.x, n.y - 14, n.v, "#a8f07a", 16); },
  bubblePop: (n) => { ring(n.x, n.y - 24, n.v * 2.4, "168,240,122", 0.4); burst(n.x, n.y - 30, 16, ["#a8f07a", "#fff", "#d8ffc4"], 240, 5, 40); floatText(n.x, n.y - 74, "Pop!", "#a8f07a", 24); },
  armorHit: (n, mine) => { burst(n.x, n.y + 14, 5, ["#e4edf8", "#8fa0bb"], 200, 4); floatText(n.x, n.y - 14, n.v, mine ? "#c3d0e4" : "#93a0b8", mine ? 18 : 14); },
  armorBreak: (n) => { ring(n.x, n.y - 20, n.v * 3, "228,237,248", 0.5); burst(n.x, n.y - 34, 24, ["#aebdd2", "#e4edf8", "#6f7f99", "#ffe14a"], 320, 10, 120); floatText(n.x, n.y - 92, "CRACK!", "#ffe14a", 30); shake = Math.max(shake, 6); },
  linked: (n) => { ring(n.x, n.y, 60, "168,240,122", 0.5); burst(n.x, n.y - 20, 8, ["#a8f07a", "#ff9ccb"], 120, 5, 60); },
  rush: (n) => burst(n.x, n.y, 10, ["#fff6d0", "#d8cdf0"], 180, 8, 30),
  bonk: (n) => { ring(n.x, n.y, n.v * 2, "255,226,90", 0.4); burst(n.x, n.y - 20, 12, ["#ffe14a", "#fff"], 230, 6); floatText(n.x, n.y - 60, "Bonk!", "#ffe14a", 24); shake = Math.max(shake, 4); },
  roar: (n) => { shake = Math.max(shake, 9); ring(n.x, n.y, 220, "255,170,120", 0.6); },
  room: (n, mine, view) => {
    if (!view || view.dungeon.yard) return;
    if (inTown(view)) { showBanner(`${view.dungeon.icon} ${view.dungeon.name}`, "Shop and practice, or go to the gate!", 2.6); return; }
    const kind = roomKinds[view.type];
    const job = objectives[view.objective.kind];
    if (view.event) { const { title, hello } = eventLook(view); showBanner(`${kind.icon} ${title}`, hello, 2.6); return; }
    if (view.objective.kind !== "clear") { showBanner(`${job.icon} ${job.name}`, job.tip || job.about, 2.4); return; }
    showBanner(view.room.name, view.dungeon.steps ? `${kind.icon} ${kind.name} · room ${view.step + 1} of ${stepsIn(view.dungeon)}` : "Stop them all!", 1.7);
    if (view.dungeon.tip && view.step === 0) showBanner(view.room.name, view.dungeon.tip, 3.6);
  },
  clear: (n, mine, view) => view && view.event ? showBanner("You beat the Mimic!", "The treasure is yours!", 2) : showBanner(objectives[!view || (view.objective.crystal && !view.objective.crystal.hp) ? "clear" : view.objective.kind].won, view && view.objective.crystal && view.objective.crystal.hp ? "Bonus coins! Now open the chest!" : view && view.chest ? "Open the chest!" : view && view.type === "blessing" ? "Pick a power together!" : "Pick a door together!", 1.6),
  nextWave: (n, mine, view) => showBanner(`Wave ${n.v}!`, view && n.v === view.objective.waves ? "The last one!" : "", 1.3),
  stoneLit: (n) => { ring(n.x, n.y, 200, "255,226,90", 0.8); burst(n.x, n.y - 90, 26, ["#ffe14a", "#fff", "#5ecbff"], 260, 7, 120); floatText(n.x, n.y - 120, "Lit!", "#ffe14a", 28); },
  crystalHit: (n) => { flashes.set("crystal", 1); burst(n.x, n.y - 50, 9, ["#7ff0ff", "#fff"], 200, 6); floatText(n.x, n.y - 104, "-" + n.v, "#ff8a7a", 20); },
  crystalBroke: (n) => { ring(n.x, n.y, 230, "127,240,255", 0.9); burst(n.x, n.y - 50, 40, ["#7ff0ff", "#36b6e8", "#fff"], 330, 9, 120); shake = Math.max(shake, 8); showBanner("The crystal broke!", "Beat the last ones. You still get treasure!", 2.8); },
  runAway: (n) => { burst(n.x, n.y - 10, 10, ["#fff6d0", "#d8cdf0"], 150, 9, 40); floatText(n.x, n.y - 40, "Eek!", "#fff6d0", 18); },
  zoneOn: (n) => ring(n.x, n.y, tune.choice.reach, "255,255,255", 0.35),
  zoneTick: (n) => ring(n.x, n.y, tune.choice.reach, n.v >= 80 ? "255,243,160" : "255,255,255", 0.3),
  zoneWon: (n, mine, view) => { if (view && view.event && view.choice && view.choice.kind === "room") showBanner("Off we go!", "", tune.events.notice); ring(n.x, n.y, 230, "255,243,160", 0.8); burst(n.x, n.y - 20, 30, ["#fff3a0", "#fff", ...slotColors], 300, 8, 150); },
  boon: (n) => { const { icon, name, about } = boons[boonOrder[n.v]]; showBanner(`${icon} ${name}`, about, 2.6); ring(n.x, n.y, 320, "217,155,255", 0.9); },
  bought: (n, mine) => { ring(n.x, n.y, 90, "255,226,120", 0.6); burst(n.x, n.y - 40, 14, ["#ffd24a", "#fff", rarities[n.v].color], 190, 6, 110); if (!mine) floatText(n.x, n.y - 96, "Bought something!", "#ffe14a", 17); },
  noThanks: (n) => ring(n.x, n.y, 120, "207,198,230", 0.6),
  wobble: (n) => ring(n.x, n.y, 130, "255,226,120", 0.8),
  mimic: (n) => { shake = Math.max(shake, 9); ring(n.x, n.y, 190, "255,107,90", 0.8); showBanner("😬 It's a Mimic!", "Step back, then bop it for the treasure!", 2.2); },
  lucky: (n) => floatText(n.x, n.y - 34, "Lucky!", "#8fe36b", 19),
  frostWave: (n) => ring(n.x, n.y, n.v, "170,230,255", 0.9),
  shieldWave: (n) => ring(n.x, n.y, n.v, "255,236,150", 0.8),
  chest: (n) => { ring(n.x, n.y - 20, 170, "255,226,120", 0.7); burst(n.x, n.y - 30, 34, ["#ffd24a", "#fff6d0", "#ff8ac2", "#5ecbff"], 300, 8, 160); },
  contract: (n, mine, view) => {
    if (!view || !view.contract) return;
    const { icon, name, need } = contracts[view.contract.id], done = n.v >= need;
    showBanner(done ? `${icon} ${name}: done!` : `${icon} ${n.v} of ${need}`, done ? "Bonus treasure for everybody!" : name, done ? 3 : 2);
    if (done) { ring(n.x, n.y, 260, "143,227,107", 1); burst(n.x, n.y - 30, 36, ["#8fe36b", "#ffd24a", "#fff"], 320, 8, 170); }
  },
  won: (n) => { showBanner("You did it!", "The whole party wins!", 5); for (let i = 0; i < 8; i++) setTimeout(() => burst(camera.x + (Math.random() - 0.5) * 500, camera.y - 80 + (Math.random() - 0.5) * 160, 20, slotColors, 300, 8, 140), i * 260); },
  lost: () => showBanner("Everybody is down!", "Back to town. You keep everything you earned.", 4),
  map: (n, mine, view) => { if (view && inTown(view)) openMapTogether(); },
  leaving: (n) => smallNote(`🚪 The host is leaving in ${n.v} seconds!`, n.v),
  lesson: (n) => ring(n.x, n.y, 120, "156,255,176", 0.6),
};
function showNews(n, view) {
  const look = newsLooks[n.type];
  if (look) look(n, view && n.who === view.mySlot, view);
  if (["hit", "block", "armorHit"].includes(n.type)) {
    const foe = view && view.foes.reduce((best, f) => (Math.hypot(f.x - n.x, f.y - n.y) < Math.hypot((best || { x: 1e9 }).x - n.x, (best || { y: 1e9 }).y - n.y) ? f : best), null);
    if (foe) flashes.set("f" + foe.id, 1);
  }
  if (n.type === "hit" && view && inTown(view) && n.who === view.mySlot) countPractice(n.v);
  if (n.type === "ouch") flashes.set("h" + n.who, 1);
}
function clearEffects() { zaps = []; bits = []; numbers = []; rings = []; slashes = []; shake = 0; flashes.clear(); strides.clear(); }

function moveEffects(seconds) {
  for (const b of bits) { b.age += seconds; b.x += b.vx * seconds; b.y += b.vy * seconds; b.vy += 420 * seconds; b.vx *= 0.97; }
  for (const list of [numbers, rings, slashes, zaps]) for (const thing of list) thing.age += seconds;
  bits = bits.filter((b) => b.age < b.life);
  numbers = numbers.filter((n) => n.age < 0.8);
  rings = rings.filter((r) => r.age < r.life);
  zaps = zaps.filter((z) => z.age < 0.2);
  slashes = slashes.filter((s) => s.age < 0.16);
  shake = Math.max(0, shake - seconds * 40);
  for (const [id, left] of flashes) if (left <= 0) flashes.delete(id); else flashes.set(id, left - seconds * 7);
}
function drawLowEffects(c) {
  for (const r of rings) {
    const part = r.age / r.life;
    c.strokeStyle = `rgba(${r.color},${1 - part})`; c.lineWidth = 9 * (1 - part) + 2;
    c.beginPath(); c.arc(r.x, r.y, r.r * (0.3 + 0.7 * Math.sqrt(part)), 0, 7); c.stroke();
  }
}
function drawHighEffects(c) {
  for (const z of zaps) {
    c.strokeStyle = `rgba(190,240,255,${1 - z.age / 0.2})`; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); c.moveTo(z.x1, z.y1);
    for (let i = 1; i < 5; i++) c.lineTo(z.x1 + ((z.x2 - z.x1) * i) / 5 + (Math.random() - 0.5) * 26, z.y1 + ((z.y2 - z.y1) * i) / 5 + (Math.random() - 0.5) * 26);
    c.lineTo(z.x2, z.y2); c.stroke();
  }
  for (const s of slashes) {
    const part = s.age / 0.16;
    if (s.poke) { // a spear makes one long straight streak
      const x = Math.cos(s.angle), y = Math.sin(s.angle), from = 40 + part * 50;
      c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - part)})`; c.lineWidth = 11 * (1 - part) + 2; c.lineCap = "round";
      c.beginPath(); c.moveTo(s.x + x * from, s.y - 18 + y * from); c.lineTo(s.x + x * 168, s.y - 18 + y * 168); c.stroke();
      continue;
    }
    c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - part)})`; c.lineWidth = 20 * (1 - part) + 3; c.lineCap = "round";
    c.beginPath(); c.arc(s.x, s.y - 16, 76, s.angle - 1.2, s.angle - 1.2 + 2.4 * Math.min(1, part * 1.6)); c.stroke();
  }
  for (const b of bits) { c.globalAlpha = 1 - b.age / b.life; c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.size * (1 - (b.age / b.life) * 0.5), 0, 7); c.fill(); }
  c.textAlign = "center"; c.lineJoin = "round";
  for (const n of numbers) {
    c.globalAlpha = Math.min(1, (0.8 - n.age) * 4); c.font = `900 ${n.size}px ${letters}`; c.lineWidth = 5; c.strokeStyle = ink; c.fillStyle = n.color;
    const y = n.y - n.age * 55; c.strokeText(n.text, n.x, y); c.fillText(n.text, n.x, y);
  }
  c.globalAlpha = 1;
}
