// ===== MESSAGES: what phones say to each other, and checking it =====
// Never trust a message. It could be old, broken or from somebody cheating.
// A guest only ever says "my joystick is here and I pressed this many times".

function isNumber(value, smallest, biggest) {
  return typeof value === "number" && Number.isFinite(value) && value >= smallest && value <= biggest;
}
function isWhole(value, smallest, biggest) { return Number.isInteger(value) && value >= smallest && value <= biggest; }

// What a player looks like: { name, color, hat }, all numbers.
function cleanLook(look) {
  const l = look && typeof look === "object" ? look : {};
  return {
    name: isWhole(l.name, 0, fighterNames.length - 1) ? l.name : 0,
    color: isWhole(l.color, 0, fighterColors.length - 1) ? l.color : 0,
    hat: isWhole(l.hat, 0, fighterHats.length - 1) ? l.hat : 0,
  };
}

// [match, order, x, y, actionPresses, dashPresses]
function readInput(data) {
  if (!Array.isArray(data) || data.length !== 6) return null;
  const [match, order, x, y, action, dash] = data;
  if (!isWhole(match, 0, 1e9) || !isWhole(order, 0, 1e9) || !isWhole(action, 0, 1e6) || !isWhole(dash, 0, 1e6)) return null;
  if (!isNumber(x, -10, 10) || !isNumber(y, -10, 10)) return null;
  const size = Math.max(1, Math.hypot(x, y)); // nobody can push the joystick past its edge
  return { match, order, x: x / size, y: y / size, action, dash };
}

// ----- Snapshots: the whole match squashed into lists of numbers -----
const round0 = Math.round;
const round2 = (n) => Math.round(n * 100) / 100;
const itemNames = Object.keys(itemKinds);

// The order of the numbers in each fighter's list. Both sides use this same list.
const fighterParts = [
  ["id", round0], ["seat", round0], ["team", round0], ["x", round2], ["y", round2], ["z", round0], ["face", round2],
  ["wobble", round0], ["walkX", round0], ["walkY", round0], ["knockX", round0], ["knockY", round0], ["liftSpeed", round0],
  ["stun", round2], ["down", round2], ["safe", round2], ["windup", round2], ["swing", round2], ["hitWait", round2],
  ["dash", round2], ["dashX", round2], ["dashY", round2], ["dashWait", round2], ["dodge", round2],
  ["holding", round0], ["out", round2], ["modeSpeed", round2],
];

function makeSnapshot(world, match, order, seen) {
  return {
    m: match, o: order, t: world.tick, c: round2(world.countdown),
    p: world.clock.phase === "sudden" ? 1 : 0, l: round2(world.clock.left),
    s: world.scores.map(round2),
    f: world.fighters.filter((f) => !f.gone).map((f) => {
      const list = fighterParts.map(([name, tidy]) => tidy(f[name]));
      if (f.kind !== "player") return list;
      const action = chooseAction(world, f);
      const input = seen[f.seat] || { order: 0, age: 0 };
      // For players: button label, highlighted thing, last input we got, and how many ticks ago
      return [...list, actionLabels.indexOf(action.label), action.target, input.order, input.age];
    }),
    i: world.items.map((i) => [i.id, itemNames.indexOf(i.kind), round0(i.x), round0(i.y), round0(i.z), i.holder, i.away > 0 ? 1 : 0]),
    g: world.mode.getPublicState(world.api),
  };
}

function readSnapshot(data) {
  if (!data || typeof data !== "object" || !isWhole(data.m, 0, 1e9) || !isWhole(data.o, 0, 1e9) || !isWhole(data.t, 0, 1e9)) return null;
  if (!Array.isArray(data.f) || !Array.isArray(data.i) || !Array.isArray(data.s) || data.f.length > 20 || data.i.length > 60) return null;
  const allNumbers = (list) => Array.isArray(list) && list.every((n) => typeof n === "number" && Number.isFinite(n));
  if (!data.f.every((f) => allNumbers(f) && f.length >= fighterParts.length) || !data.i.every((i) => allNumbers(i) && itemNames[i[1]]) || !allNumbers(data.s)) return null;
  return {
    match: data.m, order: data.o, tick: data.t, countdown: Number(data.c) || 0,
    clock: { phase: data.p ? "sudden" : "play", left: Number(data.l) || 0 }, scores: data.s,
    fighters: data.f.map((list) => {
      const f = {};
      fighterParts.forEach(([name], i) => { f[name] = list[i]; });
      f.kind = f.seat >= 0 ? "player" : "goblin";
      f.radius = f.kind === "goblin" ? goblinBody.radius : movement.radius;
      [f.label, f.target, f.inputOrder, f.inputAge] = f.kind === "player" ? list.slice(fighterParts.length) : [0, 0, 0, 0];
      return f;
    }),
    items: data.i.map(([id, kind, x, y, z, holder, away]) => ({ id, kind: itemNames[kind], x, y, z, holder, away, radius: itemKinds[itemNames[kind]].radius })),
    modeInfo: data.g || {},
  };
}
