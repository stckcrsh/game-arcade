// ===== ROOMS: waves of monsters, and what happens when they are gone =====
function enterRoom(world, index) {
  world.roomIndex = index;
  const plan = world.dungeon.rooms[index];
  world.room = { ...plan, open: null };
  Object.assign(world, { foes: [], shots: [], zones: [], drops: [], flows: {}, queue: [], phase: "fight", phaseTime: 0, spawnWait: 1.2 });
  world.size = limit(world.heroes.filter((h) => !h.away).length, 1, mostPlayers); // stays the same until the next room
  world.waves = plan.waves.map((wave) => wave.flatMap(([kind, count]) => Array(monsters[kind].boss ? 1 : Math.round(count * tune.party.monsters[world.size - 1])).fill(kind)));
  world.heroes.forEach((hero, i) => {
    Object.assign(hero, { x: 90 + (i % 2) * 60, y: plan.h / 2 + (i - (world.heroes.length - 1) / 2) * 55, face: 0, pushX: 0, pushY: 0, act: "", helping: -1 });
    keepInRoom(world.room, hero, hero.radius);
  });
  tell(world, "room", 0, 0, index);
}

// A free spot that isn't on top of a hero.
function spawnSomewhere(world, kind) {
  const { room } = world, { radius, boss } = monsters[kind];
  if (boss) return addFoe(world, kind, room.w * 0.66, room.h / 2);
  let spot = null;
  for (let i = 0; i < 40; i++) {
    spot = { x: room.w * 0.3 + world.dice() * room.w * 0.64, y: 60 + world.dice() * (room.h - 120) };
    const free = openSquares(room).free[squareOf(room, spot.x, spot.y)];
    if (free && world.heroes.every((h) => farApart(h, spot) > 260)) break;
  }
  keepInRoom(room, spot, radius);
  return addFoe(world, kind, spot.x, spot.y);
}

function onFoeGone(world, foe) {
  if (foe.about.xp && world.dice() < 0.07) dropHeart(world, foe.x, foe.y);
}

function stepRoom(world) {
  stepRevives(world);
  if (world.dungeon.yard) stepYard(world);
}

// ----- The training yard: a coach shows one thing at a time -----
const coachSteps = [
  { say: "Slide your left thumb to walk to the glowing circle.", keys: "Walk to the glowing circle with WASD or the arrow keys." },
  { say: "Hold the big button to bop the scarecrow!", keys: "Hold Space to bop the scarecrow!" },
  { say: "Tap the other button for your special move!", keys: "Press Q for your special move!" },
  { say: "Goblins paint the floor red before they swing. Step out of the red, then bop them!" },
  { say: "You're ready! Practice as long as you like." },
];
const coachSpot = { x: 420, y: 380, r: 60 };
function nextLesson(world) {
  world.coachStep++;
  world.coachTime = 0;
  tell(world, "lesson", coachSpot.x, coachSpot.y);
  if (world.coachStep === 1) addFoe(world, "dummy", 480, 380);
  if (world.coachStep === 2) for (let i = 0; i < 3; i++) addFoe(world, "dummy", 700, 300 + i * 70);
  if (world.coachStep === 3) { world.foes = []; spawnSomewhere(world, "goblin"); }
}
function stepYard(world) {
  const hero = world.heroes[0];
  if (!hero) return;
  world.coachTime += tickSeconds;
  if (hero.state === "down" && world.heroes.length === 1) getUp(world, hero, 1); // nobody loses in practice
  const step = world.coachStep, real = world.foes.filter((f) => !f.gone);
  if (step === 0 && farApart(hero, coachSpot) < coachSpot.r) nextLesson(world);
  else if (step === 1 && !real.length) nextLesson(world);
  else if (step === 2 && hero.specialWait > 0 && hero.act !== "special") nextLesson(world);
  else if (step === 2 && !real.length) for (let i = 0; i < 3; i++) addFoe(world, "dummy", 700, 300 + i * 70);
  else if (step === 3 && !real.length) nextLesson(world);
  else if (step === coachSteps.length - 1 && !real.length && world.coachTime > 3) {
    world.coachTime = 0;
    for (const kind of [["goblin", "goblin", "goblin"], ["goblin", "slime"], ["shieldbearer", "goblin"], ["bomber", "goblin", "goblin"], ["shaman", "goblin"]][Math.floor(world.dice() * 5)]) spawnSomewhere(world, kind);
  }
}
