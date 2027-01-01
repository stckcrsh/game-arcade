// ===== THE WORLD: everything in the match, and one tick of time =====
// Only the host's phone has a real world. It knows nothing about screens or the internet.

// Our own dice, so a test can play the same match twice.
function makeDice(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createWorld({ dungeon = "yard", difficulty = 0, seed = 1, run = 1, contract = "" }) {
  const world = {
    dungeonId: dungeon, dungeon: dungeons[dungeon], difficulty: difficulties[difficulty] || difficulties[0],
    run, tick: 0, time: 0, dice: makeDice(seed), nextId: 1,
    heroes: [], allies: [], foes: [], shots: [], zones: [], drops: [], hazards: [],
    news: [], // things that just happened, for sounds and sparkles
    roomIndex: 0, room: null, phase: "fight", // fight, clear, won or lost
    step: 0, type: "battle", visited: [], // how far we are, what kind of room this is, and the maps we've seen
    objective: null, // how this room gets finished (engine/objectives.js)
    choice: null, choiceCount: 0, // the doors or powers we're picking from (engine/choices.js)
    boons: [], growth: 0, frostWait: 0, eliteDue: false, // the party's powers (engine/boons.js)
    event: null, eventsSeen: [], eventOffered: 0, // the safe room we're in, and the ones we've been to (engine/events.js)
    contract: contractFits(contract, dungeon) ? { id: contract, count: 0 } : null, // the bonus goal (engine/contracts.js)
    phaseTime: 0, queue: [], waves: [], spawnWait: 0, size: 1, recipe: null, cooked: [], pay: 0,
    lastDanger: {}, // when somebody last started a big attack at each hero (engine/danger.js)
    flows: {}, chest: null, coachStep: 0, coachTime: 0,
    grants: [], // rewards on their way to somebody: { pid, xp, coins, item }
    joiners: [], // friends who arrived in the middle, and start at the next room
    stats: { hits: 0, downs: 0, revives: 0 },
    targets: [], leaving: 0, depart: false, mapShown: false, // only in town (engine/town.js)
  };
  return world;
}

function tell(world, type, x, y, v = 0, who = -1) { world.news.push({ type, x: Math.round(x), y: Math.round(y), v: Math.round(v), who }); }

function stepWorld(world) {
  world.tick++;
  world.time += tickSeconds;
  world.phaseTime += tickSeconds;
  for (const hero of world.heroes) stepHero(world, hero);
  stepAllies(world);
  for (const foe of world.foes) stepFoe(world, foe);
  spreadFoes(world);
  stepShots(world);
  stepZones(world);
  stepHazards(world);
  stepDrops(world);
  world.foes = world.foes.filter((f) => !f.gone);
  stepBoons(world);
  stepRoom(world);
}
