// ===== THE WORLD: everything in one match =====
// This is the only place where time moves. It doesn't know about screens,
// phones or the internet, so the tests can play a whole match in a blink.
const tickSeconds = 1 / online.ticksPerSecond;
const noTeam = -1; // everybody against everybody
const neutralTeam = -2; // belongs to nobody yet

function createWorld({ mode, seats, seed = 1, charging = chargeRules.on }) {
  const arena = arenas[mode.arena];
  const world = {
    mode, arena, charging, tick: 0, time: 0, seed, nextId: 1,
    countdown: countdownSeconds,
    fighters: [], items: [], walls: [],
    shots: [], zones: [], castCount: 0, // flying shots, and places like whirlwinds
    scores: Array(mode.teams || seats.length).fill(0),
    clock: { phase: "play", left: 0 }, // phase: play or sudden
    result: null,
    news: [], newsCount: 0, // things that just happened, for sounds and sparkles
    modeNews: [], // the same things, waiting for the game mode
    quiet: false, // true in a guest's "guess" world, where nothing real may happen
  };
  updateWalls(world);
  seats.forEach((seat, index) => {
    const team = mode.teams ? seat.team : noTeam;
    const spot = arena.teamSpawns && mode.teams
      ? arena.teamSpawns[team][seats.slice(0, index).filter((s) => s.team === team).length % arena.teamSpawns[team].length]
      : arena.spawns[index % arena.spawns.length];
    const fighter = addFighter(world, "player", spot.x, spot.y, team);
    fighter.seat = index;
    fighter.robot = Boolean(seat.robot);
  });
  for (const item of arena.items) addItem(world, item.kind, item.x, item.y);
  startGear(world);
  world.api = modeTools(world);
  world.modeState = mode.createState(world.api);
  mode.onStart(world.api);
  return world;
}

function addFighter(world, kind, x, y, team) {
  const fighter = {
    id: world.nextId++, kind, seat: -1, team, robot: false,
    radius: kind === "goblin" ? goblinBody.radius : movement.radius,
    x, y, z: 0, oldX: x, oldY: y, oldZ: 0,
    walkX: 0, walkY: 0, // moving on purpose
    knockX: 0, knockY: 0, liftSpeed: 0, // being knocked around
    face: x < world.arena.width / 2 ? 0 : Math.PI,
    wobble: 0, sinceHit: 9, stun: 0, stunGuard: 0, down: 0, safe: 0, toppleGuard: 0,
    weapon: emptySlot.weapon, relic: emptySlot.relic, boosts: [], speedBoost: 1,
    casting: "", cast: null, windup: 0, swing: 0, recover: 0, hitWait: 0, powerWait: 0, alreadyHit: [], landed: false,
    pace: 1, // how fast you can walk while busy with a move
    press: 0, hold: 0, chargeWait: 0, aimAt: 0, // holding ACTION. See charging.js.
    warps: 0, // goes up when they pop to a new place, so screens don't draw them sliding there
    dash: 0, dashSpeed: movement.dashSpeed, dashX: 1, dashY: 0, dashWait: 0, dodge: 0,
    holding: 0, out: 0, gone: false, bumpWait: 0,
    modeSpeed: 1, modeWobble: 1, // a game mode may change how fast or how wobbly someone is
    input: noInput(), usedAction: 0, usedDash: 0, usedPower: 0,
  };
  world.fighters.push(fighter);
  return fighter;
}

// What a player is pressing. The buttons count presses. letGo is the last ACTION press
// that ended, and canceled is the last one that ended by accident (like a phone call).
// saw is what the ACTION button said when it was pressed: [label number, target].
function noInput() { return { x: 0, y: 0, action: 0, dash: 0, power: 0, letGo: 0, canceled: 0, saw: null }; }

// The world's own dice. The same seed always rolls the same numbers, so tests can repeat a match.
function roll(world) {
  world.seed = (world.seed + 0x6d2b79f5) | 0;
  let n = Math.imul(world.seed ^ (world.seed >>> 15), 1 | world.seed);
  n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
}

function tell(world, type, details = {}) {
  if (world.quiet) return;
  const item = { number: ++world.newsCount, tick: world.tick, type, ...details };
  world.news.push(item);
  world.modeNews.push(item);
}

function findFighter(world, id) { return world.fighters.find((f) => f.id === id); }
function findItem(world, id) { return world.items.find((i) => i.id === id); }
function isActive(fighter) { return !fighter.gone && fighter.out <= 0; }

function isHostile(me, other) {
  if (me === other || !isActive(other) || other.team === neutralTeam) return false;
  return me.team === noTeam || me.team !== other.team;
}

// One tiny slice of time. The host does this 60 times a second.
function stepWorld(world) {
  if (world.result) return;
  world.tick++;
  world.time = world.tick * tickSeconds;
  updateWalls(world);
  for (const thing of [...world.fighters, ...world.items]) {
    thing.oldX = thing.x; thing.oldY = thing.y; thing.oldZ = thing.z;
  }
  if (world.countdown > 0) {
    world.countdown = Math.max(0, world.countdown - tickSeconds);
    for (const f of world.fighters) skipButtons(f);
    if (world.countdown === 0) tell(world, "Go");
    return;
  }
  // Take turns going first, so nobody always wins when two hits land together.
  const order = world.tick % 2 ? [...world.fighters] : [...world.fighters].reverse();
  for (const fighter of order) {
    if (fighter.gone) continue;
    updateTimers(world, fighter, tickSeconds);
    if (fighter.out > 0) { skipButtons(fighter); continue; }
    useButtons(world, fighter);
    moveFighter(world, fighter, tickSeconds);
    updateMove(world, fighter, tickSeconds);
  }
  separateFighters(world);
  updateItems(world, tickSeconds);
  updateShots(world, tickSeconds);
  updateZones(world, tickSeconds);
  updateGearSpots(world, tickSeconds);
  touchArena(world);
  world.mode.onTick(world.api, tickSeconds);
  while (world.modeNews.length) world.mode.onNews(world.api, world.modeNews.shift());
  world.result = world.mode.getResult(world.api);
  if (world.result) tell(world, "Over");
}

// Each press has a number. A number we already used does nothing, so a message
// that arrives twice can't hit twice.
function skipButtons(f) { f.usedAction = f.input.action; f.usedDash = f.input.dash; f.usedPower = f.input.power; }
function useButtons(world, fighter) {
  const pressedDash = fighter.input.dash > fighter.usedDash;
  const pressedAction = fighter.input.action > fighter.usedAction;
  const pressedPower = fighter.input.power > fighter.usedPower;
  fighter.usedDash = Math.max(fighter.usedDash, fighter.input.dash);
  fighter.usedAction = Math.max(fighter.usedAction, fighter.input.action);
  fighter.usedPower = Math.max(fighter.usedPower, fighter.input.power);
  if (pressedDash) startDash(world, fighter);
  if (pressedPower) startMove(world, fighter, "power");
  if (pressedAction) doAction(world, fighter);
  if (fighter.press) holdPress(world, fighter, tickSeconds);
}

function removeFighter(world, fighter) {
  dropItem(world, fighter);
  world.fighters = world.fighters.filter((f) => f !== fighter);
}

// A player whose phone left the room. Their things and gear drop and they vanish.
function playerLeft(world, fighter) {
  if (fighter.gone) return;
  dropItem(world, fighter);
  dropAllGear(world, fighter);
  stopMove(fighter);
  dropPress(fighter);
  fighter.gone = true;
  tell(world, "Left", { who: fighter.id, x: fighter.x, y: fighter.y });
}
