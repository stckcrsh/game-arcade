// ===== ROOMS: waves of monsters, and what happens when they are gone =====
function enterRoom(world, index) {
  for (const drop of world.drops) if (drop.kind === "item" && !drop.taken) takeItem(world, drop); // left behind? It's still yours.
  world.roomIndex = index;
  const plan = world.dungeon.rooms[index];
  world.room = { ...plan, open: null };
  for (const person of world.joiners.splice(0)) if (!world.heroes.some((h) => h.slot === person.slot)) addHero(world, person);
  world.heroes.forEach((hero) => getUp(world, hero));
  Object.assign(world, { foes: [], shots: [], zones: [], drops: [], flows: {}, queue: [], phase: "fight", phaseTime: 0, spawnWait: 1.2, door: { count: 0, inside: 0, need: 0 } });
  world.size = limit(world.heroes.filter((h) => !h.away).length, 1, mostPlayers); // stays the same until the next room
  world.waves = plan.waves.map((wave) => wave.flatMap(([kind, count]) => Array(monsters[kind].boss ? 1 : Math.round(count * tune.party.monsters[world.size - 1])).fill(kind)));
  world.chest = plan.chest ? { x: plan.chest[0], y: plan.chest[1], open: false } : null;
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
  if (foe.about.xp && world.dice() < (world.foes.some((f) => f.about.boss) ? 0.3 : 0.07)) dropHeart(world, foe.x, foe.y);
  shareReward(world, foe);
  if (foe.about.boss) for (const other of [...world.foes]) if (!other.gone) popFoe(world, other); // the rest give up too
}

// Somebody whose phone just lost its connection still counts for a little while.
const stillStanding = (hero) => hero.state === "up" && (!hero.away || hero.awayFor < tune.away.grace);

function stepRoom(world) {
  stepRevives(world);
  if (world.dungeon.yard) { stepYard(world); return; }
  if (world.quiet) return;
  if (world.phase === "fight") {
    if (!world.heroes.some(stillStanding)) { changePhase(world, "lost"); return; }
    stepWaves(world);
    if (!world.foes.length && !world.queue.length && !world.waves.length && world.phaseTime > 1) roomCleared(world);
  } else if (world.phase === "clear") { stepChest(world); stepDoor(world); }
}
function changePhase(world, phase) {
  Object.assign(world, { phase, phaseTime: 0, zones: [] });
  for (const drop of world.drops) if (drop.kind === "item" && !drop.taken) takeItem(world, drop); // nothing gets forgotten
  tell(world, phase, world.room.w / 2, world.room.h / 2, world.roomIndex);
}

// Monsters arrive a few at a time. The next wave comes when most of this one is gone.
function stepWaves(world) {
  world.spawnWait -= tickSeconds;
  if (world.spawnWait > 0) return;
  if (!world.queue.length && world.waves.length && world.foes.length <= (world.size > 2 ? 2 : 1)) { world.queue = world.waves.shift(); world.spawnWait = 0.8; return; }
  if (!world.queue.length || world.foes.length >= tune.party.mostAtOnce) return;
  spawnSomewhere(world, world.queue.shift());
  world.spawnWait = 0.22;
}

function roomCleared(world) {
  const last = world.roomIndex === world.dungeon.rooms.length - 1;
  world.heroes.forEach((hero) => { getUp(world, hero); healHero(world, hero, hero.stats.health * tune.hero.clearHeal); });
  changePhase(world, last ? "won" : "clear");
  if (last) givePrize(world);
}

// One friend opens the chest and everybody gets something, wherever they are.
function stepChest(world) {
  const { chest } = world;
  if (!chest || chest.open || !heroesUp(world).some((h) => farApart(h, chest) < 75)) return;
  chest.open = true;
  tell(world, "chest", chest.x, chest.y);
  for (const hero of heroesUp(world)) healHero(world, hero, hero.stats.health * 0.5);
  for (const hero of world.heroes) dropItem(world, hero, chest.x + (world.dice() - 0.5) * 150, chest.y + 60 + world.dice() * 30, { luck: 1.2 });
}

// The whole party leaves together. One hero at the door starts a countdown that everybody can see.
function stepDoor(world) {
  const up = heroesUp(world), spot = { x: world.room.w, y: world.room.h / 2 }, inside = up.filter((h) => farApart(h, spot) < tune.door.reach).length, { door } = world;
  Object.assign(door, { inside, need: up.length });
  if (!inside) { door.count = 0; return; }
  if (!door.count) door.count = tune.door.wait;
  if (inside === up.length) door.count = Math.min(door.count, 0.7);
  door.count -= tickSeconds;
  if (door.count <= 0) enterRoom(world, world.roomIndex + 1);
}

// ----- The training yard: a coach shows one thing at a time -----
const coachSteps = [
  { say: "Slide your left thumb to walk to the glowing circle.", keys: "Walk to the glowing circle with WASD or the arrow keys." },
  { say: "Hold the big button to bop the scarecrow!", keys: "Hold Space to bop the scarecrow!" },
  { say: "Tap the other button for your special move!", keys: "Press Q for your special move!" },
  { say: "Goblins paint the floor red before they swing. Step out of the red, then bop them!" },
  { say: "Oh no, your friend fell down! Stand close and hold HELP.", keys: "Oh no, your friend fell down! Stand close and hold E to help." },
  { say: "You're ready! Practice as long as you like." },
];
const coachPal = { pid: "coachpal", slot: 4, name: 8, color: 1, face: 5, cls: "elementalist", level: 1, worn: [], talent: -1 };
const coachSpot = { x: 420, y: 380, r: 60 };
function nextLesson(world) {
  world.coachStep++;
  world.coachTime = 0;
  tell(world, "lesson", coachSpot.x, coachSpot.y);
  if (world.coachStep === 1) addFoe(world, "dummy", 480, 380);
  if (world.coachStep === 2) for (let i = 0; i < 3; i++) addFoe(world, "dummy", 700, 300 + i * 70);
  if (world.coachStep === 4) { // a pretend friend who needs help
    const pal = addHero(world, { ...coachPal });
    Object.assign(pal, { x: 620, y: 400 });
    fallDown(world, pal);
  }
  if (world.coachStep === 5) world.heroes = world.heroes.slice(0, 1);
  if (world.coachStep === 3) { world.foes = []; spawnSomewhere(world, "goblin"); }
}
function stepYard(world) {
  const hero = world.heroes[0];
  if (!hero) return;
  world.coachTime += tickSeconds;
  if (world.heroes[1] && world.heroes[1].state === "down") world.palUp = world.phaseTime;
  if (hero.state === "down") getUp(world, hero, 1); // nobody loses in practice
  const step = world.coachStep, real = world.foes.filter((f) => !f.gone);
  if (step === 0 && farApart(hero, coachSpot) < coachSpot.r) nextLesson(world);
  else if (step === 1 && !real.length) nextLesson(world);
  else if (step === 2 && hero.specialWait > 0 && hero.act !== "special") nextLesson(world);
  else if (step === 2 && !real.length) for (let i = 0; i < 3; i++) addFoe(world, "dummy", 700, 300 + i * 70);
  else if (step === 3 && !real.length) nextLesson(world);
  else if (step === 4 && world.heroes[1].state === "up") { if (world.phaseTime > world.palUp + 2) nextLesson(world); }
  else if (step === coachSteps.length - 1 && !real.length && world.coachTime > 3) {
    world.coachTime = 0;
    for (const kind of [["goblin", "goblin", "goblin"], ["goblin", "slime"], ["shieldbearer", "goblin"], ["bomber", "goblin", "goblin"], ["shaman", "goblin"]][Math.floor(world.dice() * 5)]) spawnSomewhere(world, kind);
  }
}
