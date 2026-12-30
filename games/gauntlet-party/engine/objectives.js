// ===== OBJECTIVES: how a room gets finished =====
// Every objective answers two questions: what happens each tick, and are we done yet?
// When it's done, roomCleared (engine/rooms.js) gives the prize and opens the doors, the same way for all of them.
// Nobody can lose because of an objective. The party loses only when everybody is down.
function startObjective(world, kind) {
  const { waves, room, type } = world;
  world.objective = { kind, time: 0, total: kind === "survival" ? tune.survival.seconds : 0, wave: 0, waves: waves.length, stones: [] };
  // The stones stand where power stones go, because those spots are always free and easy to reach.
  if (kind === "ritual") world.objective.stones = choiceSpots(room, "boon", type === "sanctuary" ? 2 : tune.ritual.stones).map((spot) => ({ ...spot, progress: 0, inside: 0 }));
}
// Which job goes with this door?
function pickObjective(world, type, step) {
  const fits = objectiveOrder.filter((o) => objectives[o].chance && objectives[o].kinds.includes(type) && step >= objectives[o].from);
  return fits.find((o) => world.dice() < objectives[o].chance) || "clear";
}

const nobodyLeft = (world) => !world.foes.length && !world.queue.length;
const objectiveRules = {
  // Beat every monster in every wave.
  clear: { step: stepWaves, done: (world) => nobodyLeft(world) && !world.waves.length && world.phaseTime > 1 },

  // Waves come by the clock, ready or not. Beat a wave early, and the next one comes right away.
  // After the last wave, a few extra monsters keep coming until the time runs out.
  survival: {
    step(world) {
      const { objective } = world;
      objective.time += tickSeconds;
      world.spawnWait -= tickSeconds;
      if (world.waves.length && (nobodyLeft(world) || objective.time >= (objective.wave * objective.total) / objective.waves)) {
        world.queue.push(...world.waves.shift());
        world.spawnWait = Math.max(world.spawnWait, 0.8);
        objective.wave++;
        if (objective.wave > 1) tell(world, "nextWave", world.room.w / 2, world.room.h / 2, objective.wave);
      }
      if (world.spawnWait > 0) return;
      if (world.queue.length) sendNext(world); else sendExtra(world, tune.survival);
    },
    done: ({ objective }) => objective.time >= objective.total,
    finish: runAway,
  },

  // Fill every circle. Normal waves come while you do it, and then a few extras, so somebody has to guard.
  ritual: {
    step(world) {
      stepWaves(world);
      if (world.spawnWait <= 0) sendExtra(world, tune.ritual);
      chargeStones(world);
    },
    done: ({ objective }) => objective.stones.every(isLit),
    finish: runAway,
  },
};
const isLit = (stone) => stone.progress >= 1;

// After the last wave, one more monster now and then. Helpers pay nothing, so the room always gives the same XP.
function sendExtra(world, { extras, every }) {
  if (world.queue.length || world.waves.length || world.foes.length >= extras[world.size - 1]) return;
  spawnSomewhere(world, world.recipe.extra).helper = true;
  world.spawnWait = every;
}
// Works like the circles at the doors, but one hero is quicker here, so the others can fight.
// In a party of five, one hero needs about 13 seconds for a stone, and all five need 6.
function chargeStones(world) {
  const { stones } = world.objective, up = heroesUp(world), { seconds, decay } = tune.ritual;
  countInside(stones, up);
  for (const stone of stones) {
    if (isLit(stone) || !up.length) continue;
    const before = stone.progress, speed = stone.inside ? Math.sqrt(stone.inside / up.length) / seconds : -decay;
    stone.progress = limit(before + speed * tickSeconds, 0, 1);
    if (stone.progress > 0.99999) { stone.progress = 1; tell(world, "stoneLit", stone.x, stone.y, stones.filter(isLit).length); } else circleNews(world, stone, before);
  }
}
function stepObjective(world) {
  const rules = objectiveRules[world.objective.kind];
  rules.step(world);
  if (!rules.done(world)) return;
  if (rules.finish) rules.finish(world);
  roomCleared(world); // this leaves the "fight" phase, so it can only happen once
}

// The monsters that are left give up and run home. The room still pays for them, so running and
// hiding is fine, and nobody has to hunt for the last one.
function runAway(world) {
  const { room } = world, pay = (kind, x, y) => shareReward(world, { about: monsters[kind], x, y });
  const payAll = (kind, x, y) => { pay(kind, x, y); const { splits } = monsters[kind]; if (splits) for (let i = 0; i < splits[1]; i++) pay(splits[0], x, y); };
  for (const foe of world.foes) {
    stopFoe(world, foe);
    foe.gone = true;
    tell(world, "runAway", foe.x, foe.y);
    if (!foe.helper) payAll(foe.kind, foe.x, foe.y);
  }
  for (const kind of [...world.queue, ...world.waves.flat()]) payAll(kind, room.w / 2, room.h / 2); // the ones who never got here
  world.foes = [];
  world.queue = [];
  world.waves = [];
}
