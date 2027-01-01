// ===== MESSAGES: what phones say to each other, and checking it =====
// Never trust a message. It could be old, broken or from somebody cheating.
const isWhole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
const isNumber = (value, low, high) => typeof value === "number" && Number.isFinite(value) && value >= low && value <= high;

function cleanPerson(p) {
  if (!p || typeof p !== "object" || typeof p.pid !== "string" || !/^[a-z0-9]{6,20}$/.test(p.pid) || !Object.hasOwn(classes, p.cls)) return null;
  // At most one good item in each place, and nothing another class wears.
  const worn = [], used = new Set();
  for (const [b, r, l, up = 0] of Array.isArray(p.worn) ? p.worn.filter(Array.isArray).slice(0, 5).map(([b, r, l, up]) => [itemOrder[b], r, l, up]) : []) {
    if (!goodItem({ b, r, l, up }, p.cls) || used.has(items[b].slot)) continue;
    used.add(items[b].slot);
    worn.push({ b, r, l, up });
  }
  // The special and the talents have to be allowed for this level. If not, only the parts that fit are kept.
  const level = isWhole(p.level, 1, topLevel) ? p.level : 1, spec = specIdOf({ cls: p.cls, level, spec: p.spec });
  return {
    worn, spec, ranks: repairRanks({ cls: p.cls, level, spec, ranks: p.ranks }), rev: isWhole(p.rev, 0, 1e9) ? p.rev : 0,
    pid: p.pid, cls: p.cls, name: isWhole(p.name, 0, heroNames.length - 1) ? p.name : 0, color: isWhole(p.color, 0, heroColors.length - 1) ? p.color : 0,
    face: isWhole(p.face, 0, heroFaces.length - 1) ? p.face : 0, level, tier: isWhole(p.tier, 0, lastTier) ? p.tier : 0,
  };
}

// The other way: turn a cleaned person back into something small to send.
const sendPerson = (p) => ({ ...p, worn: p.worn.map((i) => [itemOrder.indexOf(i.b), i.r, i.l, rankOf(i)]) });

// ----- Rewards: { id, pid, xp, coins, items: [[which, rarity, level]], beat: the place they just finished, price: what it costs, from the shop } -----
function readReward(data) {
  if (!data || typeof data !== "object" || typeof data.id !== "string" || !/^[a-z0-9-]{3,30}$/.test(data.id) || typeof data.pid !== "string") return null;
  if (!isWhole(data.xp, 0, 5000) || !isWhole(data.coins, 0, 5000) || !Array.isArray(data.items) || data.items.length > 12) return null;
  const price = data.price === undefined ? 0 : data.price;
  if (!isWhole(price, 0, 5000)) return null;
  const beat = isWhole(data.beat, 0, lastTier) ? data.beat : 0, list = data.items.map((i) => Array.isArray(i) && { b: itemOrder[i[0]], r: i[1], l: i[2] });
  return list.every((i) => goodItem(i)) ? { id: data.id, pid: data.pid, xp: data.xp, coins: data.coins, items: list, beat, price } : null;
}

// ----- Buttons and joystick: [run, order, x, y, switches, attack presses, special presses] -----
function packInput(run, input) {
  const switches = (input.attack ? 1 : 0) + (input.help ? 2 : 0) + (input.auto ? 4 : 0) + (input.easy ? 8 : 0) + (input.busy ? 16 : 0);
  return [run, input.order, Math.round(input.x * 100), Math.round(input.y * 100), switches, input.attacks, input.specials];
}
function readInput(data) {
  if (!Array.isArray(data) || data.length !== 7) return null;
  const [run, order, x, y, switches, attacks, specials] = data;
  if (!isWhole(run, 0, 1e9) || !isWhole(order, 0, 1e9) || !isNumber(x, -200, 200) || !isNumber(y, -200, 200) || !isWhole(switches, 0, 31) || !isWhole(attacks, 0, 1e7) || !isWhole(specials, 0, 1e7)) return null;
  const size = Math.max(1, Math.hypot(x, y) / 100); // nobody can push the joystick past its edge
  return { run, order, x: x / 100 / size, y: y / 100 / size, attack: !!(switches & 1), help: !!(switches & 2), auto: !!(switches & 4), easy: !!(switches & 8), busy: !!(switches & 16), attacks, specials };
}

// ----- Frames: one picture of the match, squashed into lists of whole numbers -----
const acts = ["", "swing", "special", "windup", "recover", "cast", "dizzy", "rush"];
const shotKinds = ["arrow", "spark", "bolt", "dart", "bone", "thorn", "acorn", "leaf", "gear", "wisp", "card"], zoneKinds = ["swipe", "bomb", "ember", "web", "spore", "aim", "path", "bastion", "shock", "storm", "trap", "meteor", "flame", "blizzard", "seed", "bearSlam", "garden", "grove", "vines", "mine", "whirl", "smoke", "echo"], zoneShapes = ["circle", "cone", "line"], dropKinds = ["heart", "item"], phases = ["fight", "clear", "won", "lost"];
const whole = Math.round, times100 = (n) => Math.round(n * 100), by100 = (n) => n / 100, times10 = (n) => Math.ceil(n * 10), by10 = (n) => n / 10, same = (n) => n;

// [name, get the number from the world, turn it back]. Both sides use the same lists.
const heroParts = [
  ["id", (h) => h.slot, same], ["x", (h) => times10(h.x), by10], ["y", (h) => times10(h.y), by10], ["face", (h) => times100(h.face), by100],
  ["pushX", (h) => whole(h.pushX), same], ["pushY", (h) => whole(h.pushY), same], ["speed", (h) => whole(paceOf(h)), same],
  ["hp", (h) => Math.ceil(h.hp), same], ["maxHp", (h) => h.stats.health, same], ["down", (h) => (h.state === "down" ? 1 : 0), same], ["away", (h) => (h.away ? 1 : 0), same],
  ["act", (h) => acts.indexOf(h.act), (n) => acts[n]], ["part", (h) => times100(limit(h.actTime / h.actLength, 0, 1)), by100],
  ["specialWait", (h) => times10(h.specialWait), by10], ["safe", (h) => times10(h.safe), by10], ["revive", (h) => times100(h.revive / tune.revive.seconds), by100],
  ["helping", (h) => h.helping, same], ["level", (h) => h.person.level, same], ["order", (h) => h.input.order, same],
  ["canHelp", (h) => { const friend = isUp(h) ? friendToHelp(h.world, h) : null; return friend ? friend.slot : -1; }, same], ["busy", (h) => (h.input.busy ? 1 : 0), same],
  ["shield", (h) => Math.ceil(h.shield), same], ["glowing", (h) => (h.possessed > 0 ? 1 : h.raging > 0 ? 2 : h.sneaky > 0 ? 3 : h.whirling > 0 ? 4 : 0), same], ["momentum", (h) => h.momentum, same],
];
const allyKinds = ["knight", "hawk", "fox", "bear", "bunny", "treant", "turret", "miniTurret", "drone", "ghost", "soulGuard", "clone"];
const allyParts = [ // helpers that fight next to a hero. "left" is how much of their time is left
  ["id", (a) => a.id, same], ["kind", (a) => allyKinds.indexOf(a.kind), (n) => allyKinds[n]], ["x", (a) => whole(a.x), same], ["y", (a) => whole(a.y), same], ["face", (a) => times100(a.face), by100],
  ["act", (a) => acts.indexOf(a.act), (n) => acts[n]], ["part", (a) => times100(limit(a.actTime / a.actLength, 0, 1)), by100], ["left", (a) => times100(limit(1 - a.time / a.total, 0, 1)), by100], ["owner", (a) => a.hero.slot, same],
];
const foeParts = [
  ["id", (f) => f.id, same], ["kind", (f) => monsterOrder.indexOf(f.kind), (n) => monsterOrder[n]], ["x", (f) => whole(f.x), same], ["y", (f) => whole(f.y), same],
  ["face", (f) => times100(f.face), by100], ["hp", (f) => Math.ceil((f.hp / f.maxHp) * 100), by100], ["act", (f) => acts.indexOf(f.act), (n) => acts[n]],
  ["part", (f) => times100(limit(f.actTime / f.actLength, 0, 1)), by100],
  ["mood", (f) => (f.freeze > 0 ? 1 : 0) + (f.stun > 0 ? 2 : 0) + (slowOf(f) > 0 ? 4 : 0) + (f.spawning > 0 ? 8 : 0) + (f.target === "crystal" ? 16 : 0) + (f.marked ? 32 : 0), same], ["link", (f) => f.link, same],
  ["armor", (f) => (f.maxArmor ? Math.ceil((f.armor / f.maxArmor) * 100) : 0), by100], ["bubble", (f) => (f.bubble > 0 ? Math.ceil((f.bubble / f.maxBubble) * 100) : 0), by100], // engine/defenses.js
];
const hazardParts = [
  ["id", (h) => h.id, same], ["kind", (h) => hazardOrder.indexOf(h.kind), (n) => hazardOrder[n]], ["x", (h) => whole(h.x), same], ["y", (h) => whole(h.y), same],
  ["state", (h) => hazardStates.indexOf(h.state), (n) => hazardStates[n]], ["part", (h) => (h.total ? times100(limit(h.time / h.total, 0, 1)) : 0), by100],
];
const shotParts = [["id", (s) => s.id, same], ["kind", (s) => shotKinds.indexOf(s.kind), (n) => shotKinds[n]], ["x", (s) => whole(s.x), same], ["y", (s) => whole(s.y), same], ["angle", (s) => times100(s.angle), by100]];
const zoneParts = [
  ["id", (z) => z.id, same], ["kind", (z) => zoneKinds.indexOf(z.kind), (n) => zoneKinds[n]], ["shape", (z) => zoneShapes.indexOf(z.shape), (n) => zoneShapes[n]], ["x", (z) => whole(z.x), same], ["y", (z) => whole(z.y), same],
  ["r", (z) => whole(z.r), same], ["angle", (z) => times100(z.angle), by100], ["half", (z) => times100(z.half), by100], ["part", (z) => times100(limit(z.time / z.total, 0, 1)), by100], ["fromX", (z) => whole(z.fromX), same], ["fromY", (z) => whole(z.fromY), same],
  ["lock", (z) => times100(z.lock || 0), by100], ["minor", (z) => (z.minor ? 1 : 0), same], // when the warning stops following you, and if it's only a small one
];
const dropParts = [["id", (d) => d.id, same], ["kind", (d) => dropKinds.indexOf(d.kind), (n) => dropKinds[n]], ["x", (d) => whole(d.x), same], ["y", (d) => whole(d.y), same], ["owner", (d) => d.owner, same], ["rarity", (d) => d.rarity, same]];

const packAll = (parts, things) => things.map((thing) => parts.map(([, get]) => get(thing)));
function readAll(parts, lists, most) {
  if (!Array.isArray(lists) || lists.length > most) return null;
  const things = [];
  for (const list of lists) {
    if (!Array.isArray(list) || list.length !== parts.length || !list.every((n) => typeof n === "number" && Number.isFinite(n))) return null;
    const thing = {};
    parts.forEach(([name, , back], i) => { thing[name] = back(list[i]); });
    if (Object.values(thing).includes(undefined)) return null; // a kind we don't know
    things.push(thing);
  }
  return things;
}
// What we have to do in this room: [which one, seconds left (times 10), all the seconds, wave, how many waves, stones: [[x, y, filled, inside], ...], crystal: [x, y, health] or 0]
const packObjective = ({ kind, time, total, wave, waves, stones, crystal }) => [objectiveOrder.indexOf(kind), times10(Math.max(0, total - time)), total, wave, waves, stones.map((s) => [whole(s.x), whole(s.y), Math.floor(s.progress * 1000), s.inside]), crystal ? [whole(crystal.x), whole(crystal.y), Math.ceil((crystal.hp / crystal.maxHp) * 1000)] : 0];
function readObjective(data) {
  if (!Array.isArray(data) || data.length !== 7 || !objectiveOrder[data[0]] || !isWhole(data[1], 0, 9999) || !isNumber(data[2], 0, 999) || !isWhole(data[3], 0, 20) || !isWhole(data[4], 0, 20) || !Array.isArray(data[5]) || data[5].length > 3) return null;
  if (!data[5].every((s) => Array.isArray(s) && isNumber(s[0], 0, 9999) && isNumber(s[1], 0, 9999) && isWhole(s[2], 0, 1000) && isWhole(s[3], 0, mostPlayers))) return null;
  const c = data[6];
  if (c !== 0 && !(Array.isArray(c) && isNumber(c[0], 0, 9999) && isNumber(c[1], 0, 9999) && isWhole(c[2], 0, 1000))) return null;
  return { kind: objectiveOrder[data[0]], crystal: c ? { x: c[0], y: c[1], hp: c[2] / 1000 } : null, left: data[1] / 10, total: data[2], wave: data[3], waves: data[4], stones: data[5].map(([x, y, filled, inside]) => ({ x, y, progress: filled / 1000, inside })) };
}
const stoneOrder = [...boonOrder, ...pickOrder]; // everything that can stand on a stone: powers, and the picks from data/events.js
// Doors and powers to pick from: [id, kind, need, winner, [[x, y, which one, map, filled, inside, objective], ...]]
function packChoice(choice) {
  if (!choice) return 0;
  const which = (o) => (choice.kind === "room" ? kindOrder.indexOf(o.type) : stoneOrder.indexOf(o.boon || o.pick));
  return [choice.id, choice.kind === "room" ? 0 : 1, choice.need, choice.winner, choice.options.map((o) => [whole(o.x), whole(o.y), which(o), o.room || 0, whole(o.progress * 1000), o.inside, Math.max(0, objectiveOrder.indexOf(o.objective))])];
}
function readChoice(data) { // gives undefined for a broken one
  if (data === 0) return null;
  if (!Array.isArray(data) || !isWhole(data[0], 1, 1e6) || !isWhole(data[1], 0, 1) || !isWhole(data[2], 0, mostPlayers) || !Array.isArray(data[4]) || !isWhole(data[4].length, 1, 3) || !isWhole(data[3], -1, data[4].length - 1)) return undefined;
  const kind = data[1] ? "boon" : "room", names = data[1] ? stoneOrder : kindOrder;
  const options = data[4].map((o) => Array.isArray(o) && isNumber(o[0], 0, 9999) && isNumber(o[1], 0, 9999) && names[o[2]] && isWhole(o[3], 0, 50) && isWhole(o[4], 0, 1000) && isWhole(o[5], 0, mostPlayers) && objectiveOrder[o[6]]
    && { x: o[0], y: o[1], [kind === "room" ? "type" : boons[names[o[2]]] ? "boon" : "pick"]: names[o[2]], room: o[3], progress: o[4] / 1000, inside: o[5], ...(kind === "room" ? { objective: objectiveOrder[o[6]] } : {}) });
  return options.every(Boolean) ? { id: data[0], kind, need: data[2], winner: data[3], options } : undefined;
}
// The safe room: [id, state, how far along (0-100), what got picked, is it a Mimic, x, y, the shop: [[slot, [[item, rarity, level, price, sold], ...]], ...]]
// Everybody's things to buy are in here, so a phone that comes back sees the same ones. Item -1 is Healing Juice.
const eventSeconds = { wobble: tune.events.wobble, teeth: tune.events.teeth };
function packEvent(world) {
  const { event, heroes } = world;
  if (!event) return 0;
  const shop = heroes.filter((h) => event.stocks[h.person.pid]).map((h) => [h.slot, event.stocks[h.person.pid].map(({ item, price, sold }) => [item ? itemOrder.indexOf(item.b) : -1, item ? item.r : 0, item ? item.l : 1, price, sold ? 1 : 0])]);
  const known = event.mimic && event.state !== "wobble"; // no peeking before the chest opens
  return [event.id, eventStates.indexOf(event.state), eventSeconds[event.state] ? whole(limit(event.time / eventSeconds[event.state], 0, 1) * 100) : 0, pickOrder.indexOf(event.picked), known ? 1 : 0, whole(event.x), whole(event.y), shop];
}
function readEvent(data) { // gives undefined for a broken one
  if (data === 0) return null;
  if (!Array.isArray(data) || data.length !== 8 || !isWhole(data[0], 0, 50) || !eventStates[data[1]] || !isWhole(data[2], 0, 100) || !isWhole(data[3], -1, pickOrder.length - 1) || !isWhole(data[4], 0, 1) || !isNumber(data[5], 0, 9999) || !isNumber(data[6], 0, 9999) || !Array.isArray(data[7]) || data[7].length > mostPlayers) return undefined;
  const stocks = {};
  for (const row of data[7]) {
    if (!Array.isArray(row) || !isWhole(row[0], 0, mostPlayers - 1) || !Array.isArray(row[1]) || row[1].length > 5) return undefined;
    const offers = row[1].map((o) => Array.isArray(o) && isWhole(o[3], 0, 5000) && isWhole(o[4], 0, 1) && (o[0] === -1 ? { juice: true, price: o[3], sold: !!o[4] } : goodItem({ b: itemOrder[o[0]], r: o[1], l: o[2] }) && { item: { b: itemOrder[o[0]], r: o[1], l: o[2] }, price: o[3], sold: !!o[4] }));
    if (!offers.every(Boolean)) return undefined;
    stocks[row[0]] = offers;
  }
  return { id: data[0], state: eventStates[data[1]], part: data[2] / 100, picked: data[3] < 0 ? "" : pickOrder[data[3]], mimic: !!data[4], x: data[5], y: data[6], stocks };
}
// The bonus goal: [which one, how many so far]
const packContract = (contract) => (contract ? [contractOrder.indexOf(contract.id), contract.count] : 0);
function readContract(data) { // gives undefined for a broken one
  if (data === 0) return null;
  const id = Array.isArray(data) && data.length === 2 ? contractOrder[data[0]] : "";
  return id && isWhole(data[1], 0, contracts[id].need) ? { id, count: data[1] } : undefined;
}
function packFrame(world) {
  for (const hero of world.heroes) hero.world = world;
  for (const foe of world.foes) foe.marked = world.heroes.some((h) => isMarked(h, foe));
  return {
    n: world.run, t: world.tick, r: world.roomIndex, p: phases.indexOf(world.phase), e: world.step, y: kindOrder.indexOf(world.type), k: packChoice(world.choice), o: packObjective(world.objective), v: packEvent(world), m: packContract(world.contract), g: world.boons.map((id) => boonOrder.indexOf(id)),
    q: world.queue.length + world.waves.length, c: world.coachStep, b: world.chest ? [world.chest.x, world.chest.y, world.chest.open ? 1 : 0] : 0,
    h: packAll(heroParts, world.heroes), l: packAll(allyParts, world.allies), f: packAll(foeParts, world.foes), s: packAll(shotParts, world.shots), z: packAll(zoneParts, world.zones), i: packAll(dropParts, world.drops), a: packAll(hazardParts, world.hazards),
  };
}
function readFrame(data) {
  if (!data || typeof data !== "object" || !isWhole(data.n, 0, 1e9) || !isWhole(data.t, 0, 1e9) || !isWhole(data.r, 0, 50) || !phases[data.p] || !isWhole(data.e, 0, 50) || !kindOrder[data.y] || !Array.isArray(data.g) || data.g.length > boonOrder.length || !data.g.every((n) => boonOrder[n])) return null;
  const frame = {
    run: data.n, tick: data.t, roomIndex: data.r, phase: phases[data.p], step: data.e, type: kindOrder[data.y], choice: readChoice(data.k), objective: readObjective(data.o), event: readEvent(data.v), contract: readContract(data.m), boons: data.g.map((n) => boonOrder[n]),
    waiting: Number(data.q) || 0, coachStep: isWhole(data.c, 0, 50) ? data.c : 0, chest: Array.isArray(data.b) ? { x: Number(data.b[0]) || 0, y: Number(data.b[1]) || 0, open: !!data.b[2] } : null,
    heroes: readAll(heroParts, data.h, mostPlayers + 1), allies: readAll(allyParts, data.l, mostPlayers * 4), foes: readAll(foeParts, data.f, 60), shots: readAll(shotParts, data.s, 120), zones: readAll(zoneParts, data.z, 80), drops: readAll(dropParts, data.i, 150), hazards: readAll(hazardParts, data.a, mostHazards),
  };
  return frame.choice !== undefined && frame.event !== undefined && frame.contract !== undefined && frame.objective && frame.heroes && frame.allies && frame.foes && frame.shots && frame.zones && frame.drops && frame.hazards ? frame : null;
}

// ----- News: things to play a sound or sparkle for -----
const packNews = (news) => news.map((n) => [n.type, n.x, n.y, n.v, n.who]);
function readNews(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 200).filter((n) => Array.isArray(n) && typeof n[0] === "string" && n.length === 5 && n.slice(1).every(Number.isFinite)).map(([type, x, y, v, who]) => ({ type, x, y, v, who }));
}

// ----- Blending two frames, so 15 pictures a second look smooth -----
function blendFrames(frames, tick) {
  let next = frames.findIndex((f) => f.tick >= tick);
  if (next < 0) next = frames.length - 1;
  const b = frames[next], a = frames[Math.max(0, next - 1)];
  if (a === b || a.step !== b.step || a.run !== b.run) return { ...b, showing: Math.min(tick, b.tick) };
  const part = limit((tick - a.tick) / (b.tick - a.tick), 0, 1);
  const blend = (list, olds) => list.map((thing) => {
    const old = olds.find((o) => o.id === thing.id);
    if (!old || Math.hypot(old.x - thing.x, old.y - thing.y) > 250) return { ...thing };
    const moved = { ...thing, x: old.x + (thing.x - old.x) * part, y: old.y + (thing.y - old.y) * part };
    if (thing.lock && thing.part <= thing.lock) moved.angle = old.angle + Math.atan2(Math.sin(thing.angle - old.angle), Math.cos(thing.angle - old.angle)) * part; // a warning that is still turning
    if (old.act === thing.act && old.part < thing.part) moved.part = old.part + (thing.part - old.part) * part;
    return moved;
  });
  const old = b.choice && a.choice && a.choice.id === b.choice.id && a.choice, choice = old ? { ...b.choice, options: b.choice.options.map((o, i) => ({ ...o, progress: old.options[i].progress + (o.progress - old.options[i].progress) * part })) } : b.choice;
  return { ...b, choice, heroes: blend(b.heroes, a.heroes), allies: blend(b.allies, a.allies), zones: blend(b.zones, a.zones), foes: blend(b.foes, a.foes), shots: blend(b.shots, a.shots), showing: tick };
}

// ----- The party list, from the host -----
function packParty(host) {
  return {
    say: "party", phase: host.phase, run: host.run, dungeon: host.dungeon, difficulty: host.difficulty, contract: host.contract, last: host.last,
    seats: host.seats.map((s) => ({ slot: s.slot, person: sendPerson(s.person), ready: s.ready, here: s.here })),
  };
}
function readParty(data) {
  if (!["camp", "run"].includes(data.phase) || !isWhole(data.run, 0, 1e9) || !Object.hasOwn(dungeons, data.dungeon) || !isWhole(data.difficulty, 0, difficulties.length - 1) || !Array.isArray(data.seats) || data.seats.length > mostPlayers) return null;
  const seats = data.seats.map((s) => s && isWhole(s.slot, 0, mostPlayers - 1) && { slot: s.slot, person: cleanPerson(s.person), ready: !!s.ready, here: !!s.here });
  if (!seats.every((s) => s && s.person)) return null;
  const goal = (id) => (typeof id === "string" && Object.hasOwn(contracts, id) ? id : ""), did = data.last && goal(data.last.contract);
  const last = data.last && isWhole(data.last.run, 0, 1e9) ? { run: data.last.run, won: !!data.last.won, contract: did, count: did && isWhole(data.last.count, 0, contracts[did].need) ? data.last.count : 0 } : null;
  return { phase: data.phase, run: data.run, dungeon: data.dungeon, difficulty: data.difficulty, contract: goal(data.contract), seats, last };
}
