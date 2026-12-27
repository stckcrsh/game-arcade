// ===== GAME MODES: the reason everyone is fighting =====
// The engine knows how to run, bonk and throw. A mode decides what scores points.
// To add a mode: make a file like orb-rush.js, call addMode({...}), and add a
// <script> line to index.html. The engine, controls and online code stay the same.
// ARCHITECTURE.md lists every part a mode can have.
const modes = {};
const modeOrder = [];
function addMode(mode) {
  modes[mode.id] = mode;
  modeOrder.push(mode.id);
}

// The only things a mode is allowed to do to the world.
function modeTools(world) {
  return {
    get state() { return world.modeState; },
    get fighters() { return world.fighters; },
    get players() { return world.fighters.filter((f) => f.kind === "player" && !f.gone); },
    get items() { return world.items; },
    get scores() { return world.scores; },
    get clock() { return world.clock; },
    spots: world.arena.spots,
    fighter: (id) => findFighter(world, id),
    item: (id) => findItem(world, id),
    roll: () => roll(world),
    tell: (type, details) => tell(world, type, details),
    addItem: (kind, x, y) => addItem(world, kind, x, y),
    removeItem: (item) => removeItem(world, item),
    addFighter: (kind, x, y, team) => addFighter(world, kind, x, y, team),
    removeFighter: (fighter) => removeFighter(world, fighter),
    canGrab, isActive,
    grab: (fighter, item) => grabItem(world, fighter, item),
    drop: (fighter) => dropItem(world, fighter),
    impact: (impact) => giveImpact(world, impact),
    setSpeed: (fighter, amount) => { fighter.modeSpeed = amount; },
    setWobble: (fighter, amount) => { fighter.modeWobble = amount; },
    addPoints: (slot, amount) => { world.scores[slot] += amount; },
    nextStep: (from, to) => nextStep(world.arena, from, to),
  };
}

// Which score belongs to this fighter? Their team's, or their own.
function scoreSlot(fighter) { return fighter.team >= 0 ? fighter.team : fighter.seat; }

// Who is winning? Gives back -1 for a tie.
function leader(scores) {
  const most = Math.max(...scores);
  const winners = scores.flatMap((score, slot) => (score === most ? [slot] : []));
  return winners.length === 1 ? winners[0] : -1;
}

// A clock most modes can share: play, then sudden death if it's a tie, then a draw.
function runClock(tools, seconds) {
  const { clock } = tools;
  clock.left = Math.max(0, clock.left - seconds);
}
function clockResult(tools, rules) {
  const { clock, scores } = tools;
  const winner = leader(scores.map(Math.floor));
  if (clock.phase === "play" && Math.max(...scores) >= rules.winScore && winner >= 0) return { winner };
  if (clock.phase === "sudden" && winner >= 0) return { winner };
  if (clock.left > 0) return null;
  if (winner >= 0) return { winner };
  if (clock.phase === "play" && rules.suddenSeconds > 0) {
    clock.phase = "sudden";
    clock.left = rules.suddenSeconds;
    tools.tell("Sudden");
    return null;
  }
  return { winner: -1 };
}
