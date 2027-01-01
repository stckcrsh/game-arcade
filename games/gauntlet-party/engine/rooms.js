// ===== ROOMS: waves of monsters, and what happens when they are gone =====
// "index" is which map, "step" is how far into the adventure we are, "type" is what the door promised,
// and "objective" is what we have to do (data/objectives.js).
function enterRoom(world, index, step = index, type = step === stepsIn(world.dungeon) - 1 && world.dungeon.steps ? "boss" : "battle", objective = roomKinds[type].event ? "safe" : "clear") {
  for (const drop of world.drops) if (drop.kind === "item" && !drop.taken) takeItem(world, drop); // left behind? It's still yours.
  const plan = world.dungeon.rooms[index], safe = !!roomKinds[type].event;
  Object.assign(world, { roomIndex: index, step, type, event: null, choice: null, room: { ...plan, open: null } });
  world.visited.push(index);
  for (const person of world.joiners.splice(0)) if (!world.heroes.some((h) => h.slot === person.slot)) addHero(world, person);
  Object.assign(world, { foes: [], allies: [], shots: [], zones: [], drops: [], flows: {}, queue: [], phase: safe ? "clear" : "fight", phaseTime: 0, spawnWait: 1.2, frostWait: boons.frost.every / 2 });
  world.size = limit(world.heroes.filter((h) => !h.away).length, 1, mostPlayers); // stays the same until the next room
  world.waves = safe ? [] : planWaves(world, plan, (objectives[objective].waves || [])[world.size - 1]);
  if (safe) Object.assign(world, { recipe: null, pay: 0 });
  if (type === "elite") world.eliteDue = false;
  startObjective(world, objective);
  placeHazards(world, plan);
  world.chest = type === "treasure" ? { x: plan.chest[0], y: plan.chest[1], open: false } : null;
  // Everybody comes along. Fallen friends are still fallen, and can be helped up in the new room.
  world.heroes.forEach((hero, i) => {
    Object.assign(hero, { x: 90 + (i % 2) * 60, y: plan.h / 2 + (i - (world.heroes.length - 1) / 2) * 55, face: 0, pushX: 0, pushY: 0, act: "", helping: -1, shield: 0, afterSpecial: 0, mark: null, ignited: false, possessed: 0, growing: 0, ...calmDown() });
    keepInRoom(world.room, hero, hero.radius);
  });
  if (safe) startEvent(world);
  if (world.dungeon.town) startTown(world);
  tell(world, "room", 0, 0, index);
}
// Rooms in the Crypt and the Wilds pick a recipe (data/recipes.js). Rooms with their own "waves" use those.
function planWaves(world, plan, exactly = 0) {
  world.recipe = null;
  world.pay = 0;
  if (!plan.waves) return cookWaves(world, exactly);
  const kind = roomKinds[world.type], { steps } = world.dungeon, worth = plan.waves.flat().reduce((sum, [who, count]) => sum + count * monsters[who].xp, 0);
  const size = (steps && steps[world.step] ? limit(steps[world.step] / worth, 0.5, 1.7) : 1) * kind.fight;
  return plan.waves.map((wave) => wave.flatMap(([who, count]) => Array(monsters[who].boss ? 1 : Math.max(1, Math.round(count * size * tune.party.monsters[world.size - 1]))).fill(who)));
}
// "exactly" is for objectives that need that many waves. Those never use crowds.
function cookWaves(world, exactly = 0) {
  const { dungeon, step, difficulty } = world, kind = roomKinds[world.type], crew = Array(difficulty.extra);
  const fits = recipes[dungeon.biome].filter((r) => step >= r.from && step <= r.to && !(exactly && r.swarm));
  // New teams come first. Crowds are a surprise, so they come less often.
  const recipe = pickOne(world, fits, (r) => (world.cooked.includes(r.name) ? 0.03 : 1) * (r.swarm ? 0.6 : 1));
  world.recipe = recipe;
  world.cooked.push(recipe.name);
  // Later rooms are longer: a different team comes first, as a warm-up.
  const others = (step >= 4 || exactly > recipe.waves.length) && recipe.waves.length < 3 && !recipe.swarm ? fits.filter((r) => r !== recipe && !r.swarm) : [];
  const plan = [...(others.length ? [pickOne(world, others, () => 1).waves[0]] : []), ...recipe.waves];
  let waves = plan.map((wave) => [...wave.flatMap(([who, ...counts]) => Array(counts[world.size - 1]).fill(who)), ...crew.fill(recipe.extra)]);
  // A few easy ones come along to bop. The first room, a Sanctuary and crowds don't need them.
  if (step > 0 && kind.fight >= 0.7 && !recipe.swarm) for (const wave of waves) wave.push(...Array(tune.party.minions[world.size - 1]).fill(dungeon.minion));
  if (exactly) waves = waves.slice(-exactly);
  if (kind.fight < 0.7) waves = waves.slice(0, -1); // a Sanctuary skips the hardest wave
  if (hasBoon(world, "treasurePact") && world.dice() < boons.treasurePact.chance) waves[waves.length - 1].push(eventFoes[dungeon.biome].extra);
  // Every room pays the same for the same step, however many monsters its team has.
  const worth = (who) => monsters[who].xp + (monsters[who].splits ? monsters[who].splits[1] * monsters[monsters[who].splits[0]].xp : 0);
  if (kind.champions) { // the champion takes the place of about half of the last wave
    const last = waves.pop();
    waves.push([...Array(kind.champions[world.size - 1]).fill(dungeon.champion), ...last.filter((who, i) => i % 2 && !monsters[who].big)]);
  }
  world.pay = (dungeon.steps[step] * kind.fight) / waves.flat().reduce((sum, who) => sum + (monsters[who].elite ? 0 : worth(who)), 0);
  if (!Number.isFinite(world.pay)) world.pay = 1;
  return waves;
}

// A free spot that isn't on top of a hero.
function spawnSomewhere(world, kind) {
  const { room } = world, { radius, boss } = monsters[kind];
  if (boss) return addFoe(world, kind, room.w * 0.66, room.h / 2);
  let spot = null;
  for (let i = 0; i < 40; i++) {
    spot = { x: room.w * 0.3 + world.dice() * room.w * 0.64, y: 60 + world.dice() * (room.h - 120) };
    const free = openSquares(room).free[squareOf(room, spot.x, spot.y)];
    if (free && [...world.heroes, ...theCrystal(world)].every((h) => farApart(h, spot) > 260) && world.hazards.every((h) => h.about.slow || h.about.wanders || !inHazard(h, spot, radius))) break;
  }
  keepInRoom(room, spot, radius);
  return addFoe(world, kind, spot.x, spot.y);
}

function onFoeGone(world, foe) {
  // Fewer monsters means each one drops a heart more often.
  const worth = world.pay ? (foe.about.xp * world.pay * tune.party.monsters[world.size - 1]) / 8 : 1;
  if (foe.about.xp && !(world.pay && foe.helper) && world.dice() < (world.foes.some((f) => f.about.boss) ? 0.3 : 0.07 * worth)) dropHeart(world, foe.x, foe.y);
  shareReward(world, foe);
  if (foe.about.boss) for (const other of [...world.foes]) if (!other.gone) popFoe(world, other); // the rest give up too
}

// Somebody whose phone just lost its connection still counts for a little while.
const stillStanding = (hero) => hero.state === "up" && (!hero.away || hero.awayFor < tune.away.grace);

function stepRoom(world) {
  stepRevives(world);
  if (world.dungeon.yard) { stepYard(world); return; }
  if (world.dungeon.town) { stepTown(world); return; }
  if (world.quiet) return;
  if (world.phase === "fight") {
    if (!world.heroes.some(stillStanding)) { changePhase(world, "lost"); return; }
    stepObjective(world);
  } else if (world.phase === "clear") {
    if (!world.heroes.some(stillStanding)) { world.choice = null; changePhase(world, "lost"); return; } // the last one standing lost their connection
    if (world.event) stepEvent(world);
    if (world.choice) stepChoice(world); else stepChest(world);
  }
}
function changePhase(world, phase) {
  for (const foe of world.foes) stopFoe(world, foe, true); // nobody stays stuck in the middle of a swing
  Object.assign(world, { phase, phaseTime: 0, zones: [], allies: [], shots: world.shots.filter((s) => !s.foe) });
  sleepHazards(world);
  for (const drop of world.drops) if (drop.kind === "item" && !drop.taken) takeItem(world, drop); // nothing gets forgotten
  tell(world, phase, world.room.w / 2, world.room.h / 2, world.roomIndex);
}

// Monsters arrive a few at a time. The next wave comes when most of this one is gone.
function stepWaves(world) {
  world.spawnWait -= tickSeconds;
  if (world.spawnWait > 0) return;
  if (!world.queue.length && world.waves.length && foesThatCount(world) <= (world.size > 2 ? 2 : 1)) { world.queue = world.waves.shift(); world.spawnWait = 0.8; return; }
  sendNext(world);
}
function sendNext(world) {
  if (!world.queue.length || !roomForOne(world, world.queue[0])) return;
  spawnSomewhere(world, world.queue.shift());
  world.spawnWait = 0.22;
}

// Minions are small, so two of them only count as one.
const spaceFor = (kind) => (monsters[kind].group === "minion" ? 0.5 : 1);
const foesThatCount = ({ foes }) => foes.reduce((sum, f) => sum + spaceFor(f.kind), 0);
// Little helpers and pieces of slime don't use up a place, but there's still a limit for everybody.
function roomForOne(world, next) {
  const { foes, recipe } = world, elites = foes.filter((f) => f.about.elite).length;
  if (!recipe || recipe.swarm) return foes.length < tune.party.mostAtOnce;
  return foes.length < tune.party.mostAtOnce && foesThatCount({ foes: foes.filter((f) => !f.helper && f.kind !== "blob") }) + elites + spaceFor(next) <= tune.party.activeFoes[world.size - 1];
}

function roomCleared(world) {
  const last = world.step === stepsIn(world.dungeon) - 1;
  if (last) world.heroes.forEach((hero) => getUp(world, hero)); // everybody gets up to cheer
  for (const hero of world.heroes) healHero(world, hero, hero.stats.health * (tune.hero.clearHeal + (roomKinds[world.type].heal || 0)));
  changePhase(world, last ? "won" : "clear");
  if (last) { givePrize(world); return; }
  boonRoomDone(world);
  world.heroes.forEach((hero) => gearDo(world, hero, "cleared"));
  if (world.event) { givePicked(world); return; } // the Mimic is beaten
  // First you get what the door promised. The next doors open after that.
  if (world.type === "blessing") offerBoons(world);
  else if (!world.chest) openDoors(world);
}

// One friend opens the chest and everybody gets something, wherever they are.
function stepChest(world) {
  const { chest } = world;
  if (!chest || chest.open || !heroesUp(world).some((h) => farApart(h, chest) < 75)) return;
  chest.open = true;
  tell(world, "chest", chest.x, chest.y);
  for (const hero of heroesUp(world)) healHero(world, hero, hero.stats.health * 0.5);
  for (const hero of world.heroes) dropItem(world, hero, chest.x + (world.dice() - 0.5) * 150, chest.y + 60 + world.dice() * 30, { luck: 1.2 });
  contractDid(world, "treasure", chest.x, chest.y);
  openDoors(world);
}

// ----- The training yard: a coach shows one thing at a time -----
const coachSteps = [
  { say: "Slide your left thumb to walk to the glowing circle.", keys: "Walk to the glowing circle with WASD or the arrow keys." },
  { say: "Hold the big button to bop the scarecrow!", keys: "Hold Space to bop the scarecrow!" },
  { say: "Tap the other button for your special move!", keys: "Press Q for your special move!" },
  { say: "Dashes on the floor follow you. When they turn solid red, step out! Then bop the goblin while it rests." },
  { say: "Oh no, your friend fell down! Stand close and hold HELP.", keys: "Oh no, your friend fell down! Stand close and hold E to help." },
  { say: "You're ready! Practice as long as you like." },
];
const coachPal = { pid: "coachpal", slot: 4, name: 8, color: 1, face: 5, cls: "elementalist", level: 1, worn: [] };
const coachSpot = { x: 420, y: 380, r: 60 };
function nextLesson(world) {
  world.coachStep++;
  world.coachTime = 0;
  tell(world, "lesson", coachSpot.x, coachSpot.y);
  if (world.coachStep === 2 && !world.heroes[0].stats.special) world.coachStep++; // no special move yet at level 1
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
