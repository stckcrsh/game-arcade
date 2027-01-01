// ===== OBJECTIVES: how a room gets finished =====
// Every objective answers two questions: what happens each tick, and are we done yet?
// When it's done, roomCleared (engine/rooms.js) gives the prize and opens the doors, the same way for all of them.
// Nobody can lose because of an objective. The party loses only when everybody is down.
function startObjective(world, kind) {
  const { waves, room, type } = world;
  world.objective = { kind, time: 0, total: kind === "survival" ? tune.survival.seconds : 0, wave: 0, waves: waves.length, stones: [], crystal: null };
  // The stones stand where power stones go, because those spots are always free and easy to reach.
  if (kind === "ritual") world.objective.stones = choiceSpots(room, "boon", type === "sanctuary" ? 2 : tune.ritual.stones).map((spot) => ({ ...spot, progress: 0, inside: 0 }));
  if (kind === "crystal") world.objective.crystal = makeCrystal(world);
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

  // The shop, the shrine and the chests. Those rooms are never in the "fight" phase like this, so there's nothing to do.
  safe: { step: () => {}, done: () => false },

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

  // Beat every wave, like always, but most of the monsters want to break the crystal.
  crystal: {
    step: stepWaves,
    done: (world) => objectiveRules.clear.done(world),
    finish(world) { // the bonus is only for saving it. The treasure comes either way
      if (!theCrystal(world).length) return;
      for (const hero of world.heroes) world.grants.push({ pid: hero.person.pid, coins: tune.crystal.coins * world.difficulty.reward });
    },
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
  for (const foe of world.foes) {
    stopFoe(world, foe, true);
    foe.gone = true;
    tell(world, "runAway", foe.x, foe.y);
    if (!foe.helper) payFor(world, foe.kind, foe);
  }
  for (const kind of [...world.queue, ...world.waves.flat()]) payFor(world, kind); // the ones who never got here
  world.foes = [];
  world.queue = [];
  world.waves = [];
}
// Pay for a monster nobody had to beat, and for the pieces it would have split into.
function payFor(world, kind, { x, y } = { x: world.room.w / 2, y: world.room.h / 2 }) {
  const { splits } = monsters[kind];
  shareReward(world, { about: monsters[kind], x, y });
  if (splits) for (let i = 0; i < splits[1]; i++) shareReward(world, { about: monsters[splits[0]], x, y });
}

// ----- The crystal -----
// It stands on a power stone spot in the middle, but not on top of the treasure chest.
// Monsters can chase it like a hero, so it has the things they look at: a place, a size and a slot.
function makeCrystal(world) {
  const { room } = world, chest = { x: room.chest[0], y: room.chest[1] }, spots = choiceSpots(room, "boon", 3).filter((s) => farApart(s, chest) > 125);
  const spot = spots.sort((a, b) => Math.abs(a.x - room.w / 2) - Math.abs(b.x - room.w / 2))[0], hp = tune.crystal.health[world.size - 1] * world.difficulty.damage;
  return { ...spot, slot: "crystal", radius: 24, hp, maxHp: hp };
}
// The crystal in a list, or an empty list when there isn't one (or it broke). That makes it easy to add to the heroes.
const theCrystal = ({ objective }) => (objective && objective.crystal && objective.crystal.hp > 0 ? [objective.crystal] : []);
// Drummers and ribbon shamans stay with their friends. The dice pick who else goes for it.
const wantsCrystal = (world, about) => theCrystal(world).length > 0 && !["shaman", "enchanter"].includes(about.brain) && world.dice() < tune.crystal.share;

function hurtCrystal(world, amount) {
  const [crystal] = theCrystal(world);
  if (!crystal || world.phase !== "fight") return;
  crystal.hp = Math.max(0, crystal.hp - amount);
  if (crystal.hp > 0) { tell(world, "crystalHit", crystal.x, crystal.y, amount); return; }
  // Broken! Nobody loses. The monsters who are here stay, and at most one more wave comes.
  tell(world, "crystalBroke", crystal.x, crystal.y);
  for (const kind of world.waves.splice(1).flat()) payFor(world, kind);
}
