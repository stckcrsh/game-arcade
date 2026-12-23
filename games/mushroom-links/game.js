// =====================================================================
//  MUSHROOM LINKS - game logic
//  The numbers and rules to play with are in config.js, not here.
// =====================================================================

const RULES = CONFIG.rules;
const SQRT3 = Math.sqrt(3);
const DIR_NAMES = ["N", "NE", "SE", "S", "SW", "NW"];
// Flat-top hex steps in "axial" coordinates, in clockwise order from N.
// Clockwise order means "turn left" = index - 1 and "turn right" = index + 1.
const AXIAL_STEPS = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]];

// ===== HEX MATH =====
// The map is stored as columns and rows; odd columns sit half a hex lower.
function neighborOf(spot, dir) {
  const d = ((dir % 6) + 6) % 6;
  const q = spot.col;
  const r = spot.row - (spot.col - (spot.col & 1)) / 2;
  const q2 = q + AXIAL_STEPS[d][0];
  const r2 = r + AXIAL_STEPS[d][1];
  return { col: q2, row: r2 + (q2 - (q2 & 1)) / 2 };
}
function sameSpot(a, b) { return !!a && !!b && a.col === b.col && a.row === b.row; }
function spotKey(s) { return s.col + "," + s.row; }
function directionBetween(from, to) {
  for (let d = 0; d < 6; d++) if (sameSpot(neighborOf(from, d), to)) return d;
  return -1;
}

// ===== READ THE CONFIG =====
function parseFaces(text, typeName) {
  const faces = text.trim().split(/\s+/).map((token) => {
    // Anything before the number (like ± or +) is ignored: Skill dice always mean "plus or minus".
    const match = token.match(/^[^\d]*(\d+)([MC*]*)$/i) || token.replace(/★/g, "*").match(/^[^\d]*(\d+)([MC*]*)$/i);
    if (!match) throw new Error(`Dice type ${typeName}: can't read the face "${token}"`);
    const icons = match[2].toUpperCase();
    return { value: Number(match[1]), move: icons.includes("M"), coin: icons.includes("C"), star: /[*★]/.test(icons) };
  });
  if (faces.length !== 6) console.warn(`Dice type ${typeName} has ${faces.length} faces, not 6.`);
  return faces;
}

function parseClub(club) {
  return {
    name: club.name,
    loft: club.loft || "medium",
    flight: club.flight.trim().split(/\s+/).map((slot) => slot.toUpperCase().split("/")),
    skillCount: club.skill || 0,
    skillCanChange: (club.skillCanChange || "P T").toUpperCase().split(/\s+/),
    minValue: club.minValue ?? 0,
    maxValue: club.maxValue ?? 99,
    ability: club.ability || null,
    note: club.note || "",
  };
}

const BAG = CONFIG.clubs.filter((club) => club.enabled !== false).map(parseClub);

function tileForLetter(letter) {
  if (CONFIG.tiles[letter]) return CONFIG.tiles[letter];
  if (/[1-9]/.test(letter)) return CONFIG.tiles.pipe;
  return null;
}

function buildBoard(hole) {
  const cols = Math.max(...hole.map.map((line) => line.length));
  const rows = hole.map.length;
  const cells = hole.map.map((line, row) =>
    Array.from({ length: cols }, (_, col) => {
      const letter = line[col] || "#";
      if (letter === "#" || letter === " ") return null;
      const tile = tileForLetter(letter);
      if (!tile) throw new Error(`Hole "${hole.name}", row ${row}, col ${col}: unknown map letter "${letter}"`);
      return {
        col, row, letter, tile,
        raised: tile.startsRaised !== false,
        itemActive: !!tile.item,
        respawnIn: 0,
        arrow: null,
        pipePartner: null,
      };
    })
  );
  const allCells = cells.flat().filter(Boolean);

  // Pair up pipes that share a digit.
  for (const cell of allCells) {
    if (!cell.tile.pipe) continue;
    const partner = allCells.find((other) => other !== cell && other.letter === cell.letter);
    if (!partner) throw new Error(`Hole "${hole.name}": pipe ${cell.letter} needs a matching pipe`);
    cell.pipePartner = { col: partner.col, row: partner.row };
  }

  for (const arrow of hole.arrows || []) {
    const cell = cells[arrow.row]?.[arrow.col];
    const dir = DIR_NAMES.indexOf(arrow.dir);
    if (!cell) throw new Error(`Hole "${hole.name}": arrow at col ${arrow.col}, row ${arrow.row} is not on a hex`);
    if (dir < 0) throw new Error(`Hole "${hole.name}": arrow direction "${arrow.dir}" should be one of ${DIR_NAMES.join(" ")}`);
    cell.arrow = { type: arrow.type, dir };
  }

  const ballCell = allCells.find((cell) => cell.tile.ballStart);
  if (!ballCell) throw new Error(`Hole "${hole.name}" needs an S where the ball starts`);
  let golferCell = allCells.find((cell) => cell.tile.golferStart);
  if (!golferCell) {
    golferCell = [0, 1, 2, 3, 4, 5].map((d) => cellAt(neighborOf(ballCell, d), cells)).find((c) => c && walkCostOf(c) != null);
  }
  return { name: hole.name, cols, rows, cells, allCells, ballStart: ballCell, golferStart: golferCell };
}

// ===== GAME STATE =====
let board;
let holeIndex = 0;
let ball, golfer;
let phase = "play";          // "play", "flying", "holeDone", "finished"
let dice = [];
let clubIndex = 0;
let setup;                   // what is banked on the current club
let selectedDie = null;      // die id the player tapped
let rollTimer = 0;
let rollFlicker = 0;
let walkQueue = [];          // hexes the golfer still has to walk through
let walkTimer = 0;
let shotAnim = null;         // { result, t }
let clockStarted = false;
let message = "";
let coins = 0, stars = 0;
let holeStats;               // numbers for this hole
const results = [];          // one entry per finished hole

function cellAt(spot, cells = board.cells) {
  return cells[spot.row]?.[spot.col] || null;
}

// The rules for a hex right now (flip blocks change with their state).
function rulesOf(cell) {
  if (cell.tile.flipBlock) return { ...cell.tile, ...(cell.raised ? CONFIG.flipBlock.raised : CONFIG.flipBlock.lowered) };
  return cell.tile;
}
function walkCostOf(cell) {
  const cost = rulesOf(cell).walkCost;
  return cost == null ? null : cost;
}

function makeDice() {
  return CONFIG.dicePool.map((typeName, id) => {
    const type = CONFIG.diceTypes[typeName];
    if (!type) throw new Error(`dicePool has "${typeName}" but diceTypes has no die with that name`);
    return { id, typeName, kind: type.kind.toUpperCase(), faces: parseFaces(type.faces, typeName), face: null, status: "unrolled", where: null };
  });
}

function emptySetup() {
  const club = BAG[clubIndex];
  return {
    flight: club.flight.map(() => null),
    curve: club.flight.map(() => -1),          // -1 = turn left, +1 = turn right
    skill: Array.from({ length: club.skillCount }, () => ({ die: null, target: null, delta: 0 })),
    useAbility: false,
  };
}

function startHole(index) {
  holeIndex = index;
  board = buildBoard(CONFIG.holes[index]);
  ball = { col: board.ballStart.col, row: board.ballStart.row };
  golfer = { col: board.golferStart.col, row: board.golferStart.row };
  dice = makeDice();
  clubIndex = 0;
  setup = emptySetup();
  selectedDie = null;
  walkQueue = [];
  shotAnim = null;
  clockStarted = false;
  phase = "play";
  holeStats = { strokes: 0, seconds: 0, pauseSeconds: 0, rolls: 0, steps: 0, coins: 0 };
  resizeBoard();
  say(`Hole ${index + 1}: ${board.name}. Press ROLL to start the clock.`);
  renderPanel();
}

// ===== DICE AND THE CLUB =====
function dieById(id) { return dice[id]; }
function faceOf(die) { return die.face == null ? null : die.faces[die.face]; }
function moveDiceReady() { return dice.filter((d) => d.status === "ready" && faceOf(d).move); }

function rollDice() {
  if (phase !== "play" || rollTimer > 0) return;
  const toRoll = dice.filter((d) => d.status !== "banked");
  if (toRoll.length === 0) { say("All your dice are on the club. Pick one up to roll it."); return; }
  toRoll.forEach((d) => { d.status = "rolling"; });
  if (selectedDie != null && dieById(selectedDie).status === "rolling") selectedDie = null;
  rollTimer = RULES.rollSeconds;
  clockStarted = true;
  holeStats.rolls++;
  renderPanel();
}

function finishRoll() {
  dice.forEach((d) => {
    if (d.status === "rolling") { d.face = Math.floor(Math.random() * 6); d.status = "ready"; }
  });
  renderPanel();
}

function dieAtPlace(place) {
  const id = place.type === "flight" ? setup.flight[place.i] : setup.skill[place.i].die;
  return id == null ? null : dieById(id);
}
function fits(die, place) {
  if (place.type === "skill") return die.kind === "S";
  // With this test switch on, any Power or Tricky die fits any flight slot.
  if (RULES.powerTrickyInterchangeable) return die.kind === "P" || die.kind === "T";
  return BAG[clubIndex].flight[place.i].includes(die.kind);
}
function clearPlace(place) {
  if (place.type === "flight") setup.flight[place.i] = null;
  else setup.skill[place.i].die = null;
}
function putDie(die, place) {
  if (place.type === "flight") setup.flight[place.i] = die.id;
  else setup.skill[place.i].die = die.id;
  die.where = place;
  die.status = "banked";
}
function releaseDie(die) {
  if (die.where) clearPlace(die.where);
  die.where = null;
  die.status = "unrolled";   // the rules say a released die must be rolled again
  die.face = null;
}

// Move a die into a club slot. If the slot is taken, the dice swap when they can.
function bankDie(die, place) {
  if (!fits(die, place)) { say(`That slot needs ${slotLabel(place)}.`); return; }
  const from = die.where;
  const occupant = dieAtPlace(place);
  if (occupant === die) return;
  if (from) clearPlace(from);
  if (occupant) {
    clearPlace(place);
    if (from && fits(occupant, from)) putDie(occupant, from);
    else releaseDie(occupant);
  }
  putDie(die, place);
  fixSkillTargets();
}

function firstEmptyFit(die) {
  const flightSpot = setup.flight.findIndex((id, i) => id == null && fits(die, { type: "flight", i }));
  if (die.kind !== "S" && flightSpot >= 0) return { type: "flight", i: flightSpot };
  const skillSpot = setup.skill.findIndex((s) => s.die == null);
  if (die.kind === "S" && skillSpot >= 0) return { type: "skill", i: skillSpot };
  return null;
}

function autoBank(die) {
  if (die.status !== "ready") return;
  const place = firstEmptyFit(die);
  if (!place) { say("No empty slot on this club fits that die."); return; }
  bankDie(die, place);
  selectedDie = null;
}

function chooseClub(index) {
  if (index === clubIndex || phase !== "play") return;
  const banked = dice.filter((d) => d.status === "banked");
  // Remember their order so dice land in the same order on the new club.
  banked.sort((a, b) => (a.where.type === b.where.type ? a.where.i - b.where.i : a.where.type === "flight" ? -1 : 1));
  clubIndex = index;
  setup = emptySetup();
  for (const die of banked) {
    die.where = null;
    const place = RULES.keepDiceWhenSwitchingClub ? firstEmptyFit(die) : null;
    if (place) putDie(die, place); else releaseDie(die);
  }
  selectedDie = null;
  fixSkillTargets();
  renderPanel();
}

// Which flight slots may a Skill die change?
function skillCanTarget(slotIndex, skillIndex) {
  const id = setup.flight[slotIndex];
  if (id == null) return false;
  if (!BAG[clubIndex].skillCanChange.includes(dieById(id).kind)) return false;
  if (!RULES.allowSkillStacking) {
    return !setup.skill.some((s, j) => j !== skillIndex && s.die != null && s.target === slotIndex);
  }
  return true;
}

// Keep every Skill die pointing at a legal flight die, and its change in range.
function fixSkillTargets() {
  setup.skill.forEach((s, j) => {
    if (s.die == null) { s.target = null; s.delta = 0; return; }
    if (s.target == null || !skillCanTarget(s.target, j)) {
      const options = setup.flight.map((_, i) => i).filter((i) => skillCanTarget(i, j));
      s.target = options.length ? options[0] : null;
      s.delta = 0;
    }
    const size = faceOf(dieById(s.die)).value;
    s.delta = Math.max(-size, Math.min(size, s.delta));
  });
}

function cycleSkillTarget(j) {
  const s = setup.skill[j];
  const options = setup.flight.map((_, i) => i).filter((i) => skillCanTarget(i, j));
  if (!options.length) return;
  const at = options.indexOf(s.target);
  s.target = options[(at + 1) % options.length];
  s.delta = 0;
}

function changeSkill(j, amount) {
  const s = setup.skill[j];
  if (s.die == null || s.target == null) return;
  const size = faceOf(dieById(s.die)).value;
  s.delta = Math.max(-size, Math.min(size, s.delta + amount));
}

// The final number for each flight slot after Skill changes.
function flightValues() {
  return setup.flight.map((id, i) => {
    if (id == null) return null;
    let value = faceOf(dieById(id)).value;
    setup.skill.forEach((s) => { if (s.die != null && s.target === i) value += s.delta; });
    return value;
  });
}

function committedDice() {
  return dice.filter((d) => d.status === "banked");
}
function committedStars() {
  return committedDice().filter((d) => faceOf(d).star).length;
}
function abilityReady() {
  const ability = BAG[clubIndex].ability;
  return !!ability && committedStars() >= ability.stars;
}

// ===== WALKING =====
// Cheapest walking routes from the golfer, using each hex's walkCost.
function walkRoutes() {
  const best = new Map([[spotKey(golfer), { cost: 0, from: null, spot: golfer }]]);
  const open = [golfer];
  while (open.length) {
    open.sort((a, b) => best.get(spotKey(a)).cost - best.get(spotKey(b)).cost);
    const here = open.shift();
    const hereCost = best.get(spotKey(here)).cost;
    for (let d = 0; d < 6; d++) {
      const next = neighborOf(here, d);
      const cell = cellAt(next);
      if (!cell) continue;
      const step = walkCostOf(cell);
      if (step == null) continue;
      const cost = hereCost + step;
      const old = best.get(spotKey(next));
      if (!old || cost < old.cost) {
        best.set(spotKey(next), { cost, from: here, spot: next });
        open.push(next);
      }
    }
  }
  return best;
}

function walkTo(target) {
  if (phase !== "play" || walkQueue.length) return;
  if (sameSpot(target, golfer)) return;
  const routes = walkRoutes();
  const route = routes.get(spotKey(target));
  const ready = moveDiceReady();
  if (!route) { say("Your golfer can't get there."); return; }
  if (route.cost > ready.length) {
    say(`That needs ${route.cost} MOVE, you have ${ready.length}. Roll for more!`);
    return;
  }
  // Rebuild the path by walking backwards from the target.
  const path = [];
  for (let at = route; at.from; at = routes.get(spotKey(at.from))) path.unshift(at.spot);
  ready.slice(0, route.cost).forEach((die) => { die.status = "unrolled"; die.face = null; if (selectedDie === die.id) selectedDie = null; });
  const endCell = cellAt(target);
  if (RULES.golferCanUsePipes && endCell.pipePartner) path.push(endCell.pipePartner);
  walkQueue.push(...path);
  holeStats.steps += route.cost;
  clockStarted = true;
  renderPanel();
}

function walkDirection(dir) {
  walkTo(neighborOf(golfer, dir));
}

// ===== THE SHOT =====
function shotProblem() {
  if (phase !== "play") return "Wait for the ball.";
  if (walkQueue.length) return "Still walking...";
  if (directionBetween(golfer, ball) < 0) return "Walk next to your ball to aim.";
  if (setup.flight.some((id) => id == null)) return "Fill every flight slot on the club.";
  const club = BAG[clubIndex];
  const values = flightValues();
  if (values.some((v) => v < 0)) return "A flight value can't go below 0.";
  if (values.some((v) => v < club.minValue || v > club.maxValue)) {
    return `${club.name} needs each value from ${club.minValue} to ${club.maxValue}. Use Skill or roll again.`;
  }
  return null;
}

function makePlan() {
  const club = BAG[clubIndex];
  const heading = directionBetween(golfer, ball);
  const values = flightValues();
  const segments = setup.flight.map((id, i) => {
    const kind = dieById(id).kind;
    return { kind, value: values[i], dir: kind === "T" ? heading + setup.curve[i] : heading };
  });
  return { heading, segments, loft: club.loft, ghost: setup.useAbility && abilityReady() && club.ability.effect === "ghost" };
}

// Work out where a shot goes. It does not change the game, so the preview can use it too.
function traceShot(plan) {
  const origin = { col: ball.col, row: ball.row };
  const path = [origin];
  const events = [];
  const items = [];
  const used = new Set();          // each special hex works once per shot
  let pos = origin;
  let lastDir = plan.heading;

  const backToStart = (why) => ({ path: [...path, origin], final: origin, outcome: "reset", events: [...events, why], items });

  // Move the ball one hex. Returns "ok", "blocked", "off" or "splash".
  function step(dir, loft) {
    const next = neighborOf(pos, dir);
    const cell = cellAt(next);
    if (!cell) { path.push(next); return "off"; }
    const rules = rulesOf(cell);
    if (!plan.ghost && (rules.blocks || []).includes(loft)) return "blocked";
    pos = next;
    lastDir = ((dir % 6) + 6) % 6;
    path.push(next);
    if (loft === "ground" && rules.hazard) return "splash";
    if (cell.itemActive && !used.has("item" + spotKey(next))) {
      used.add("item" + spotKey(next));
      items.push(cell);
      events.push("Item box: +" + cell.tile.item.coins + " coin!");
    }
    return "ok";
  }

  // A flying step also feels the wind.
  function flyStep(dir) {
    const result = step(dir, plan.loft);
    if (result !== "ok" || plan.loft === "ground") return result;
    const cell = cellAt(pos);
    if (cell.arrow && cell.arrow.type === "wind" && !used.has("wind" + spotKey(pos))) {
      used.add("wind" + spotKey(pos));
      events.push("Whoosh! The wind pushed it.");
      for (let i = 0; i < CONFIG.wind.push; i++) {
        const push = step(cell.arrow.dir, plan.loft);
        if (push !== "ok") return push;
      }
    }
    return "ok";
  }

  // 1. Fly through each flight die, left to right.
  flight:
  for (const segment of plan.segments) {
    for (let i = 0; i < segment.value; i++) {
      const result = flyStep(segment.dir);
      if (result === "off") return backToStart("Out of bounds! Back to where you hit from.");
      if (result === "splash") return backToStart(`Splash! The ball rolled into the ${rulesOf(cellAt(pos)).name.toLowerCase()}. Back to where you hit from.`);
      if (result === "blocked") { events.push("Bonk! Something was in the way, so the ball stopped."); break flight; }
    }
  }

  // 2. Land, then let ice, bounce caps, boosts and pipes do their thing.
  for (let guard = 0; guard < 20; guard++) {
    const cell = cellAt(pos);
    const rules = rulesOf(cell);
    if (rules.hole) return { path, final: pos, outcome: "holed", events: [...events, "IN THE HOLE!"], items };
    if (rules.hazard) return backToStart(`Splash! Landed in the ${rules.name.toLowerCase()}. Back to where you hit from.`);
    if (rules.noLanding) {
      let back = null;
      for (let j = path.length - 2; j >= 0; j--) {
        const c = cellAt(path[j]);
        if (c && !rulesOf(c).noLanding && !rulesOf(c).hazard) { back = path[j]; break; }
      }
      if (!back) return backToStart("Nowhere to land! Back to where you hit from.");
      events.push(`Can't stop on the ${rules.name.toLowerCase()}, so it dropped back.`);
      pos = back;
      path.push(back);
      continue;
    }
    if (used.has("land" + spotKey(pos))) break;
    used.add("land" + spotKey(pos));

    if (cell.pipePartner) {
      used.add("land" + spotKey(cell.pipePartner));   // no chaining pipes
      events.push("Into the pipe... and out the other one!");
      pos = cell.pipePartner;
      path.push(pos);
      continue;
    }
    let extra = null;
    if (rules.onLand && rules.onLand.slide) extra = { dir: lastDir, count: rules.onLand.slide, why: "Slid on the ice!" };
    else if (rules.onLand && rules.onLand.bounce) extra = { dir: plan.heading, count: rules.onLand.bounce, why: "Boing! A bounce cap." };
    else if (cell.arrow && cell.arrow.type === "boost") extra = { dir: cell.arrow.dir, count: CONFIG.boost.push, why: "Zoom! A boost arrow." };
    if (!extra) break;
    events.push(extra.why);
    for (let i = 0; i < extra.count; i++) {
      const result = step(extra.dir, "ground");
      if (result === "off") return backToStart("Rolled out of bounds! Back to where you hit from.");
      if (result === "splash") return backToStart("Rolled into a hazard! Back to where you hit from.");
      if (result === "blocked") break;
    }
  }
  return { path, final: pos, outcome: "normal", events, items };
}

function takeShot() {
  const problem = shotProblem();
  if (problem) { say(problem); return; }
  const plan = makePlan();
  const result = traceShot(plan);
  shotAnim = { result, t: 0, usedAbility: plan.ghost };
  phase = "flying";
  selectedDie = null;
  renderPanel();
}

function finishShot() {
  const { result, usedAbility } = shotAnim;
  shotAnim = null;
  ball = { col: result.final.col, row: result.final.row };
  holeStats.strokes++;

  // Committed dice pay out their icons, then come back to be rolled.
  const committed = committedDice();
  const newCoins = committed.filter((d) => faceOf(d).coin).length;
  let newStars = committed.filter((d) => faceOf(d).star).length;
  if (usedAbility) newStars -= BAG[clubIndex].ability.stars;
  committed.forEach(releaseDie);
  setup = emptySetup();

  tickCourse();
  for (const cell of result.items) {
    cell.itemActive = false;
    cell.respawnIn = RULES.itemRespawnShots;
    coins += cell.tile.item.coins;
    holeStats.coins += cell.tile.item.coins;
  }
  coins += newCoins;
  stars += newStars;
  holeStats.coins += newCoins;

  const iconNote = newCoins || newStars ? ` (+${newCoins} coin, +${newStars} star)` : "";
  if (result.outcome === "holed") {
    phase = "holeDone";
    say(result.events.join(" "));
    showHoleDone();
  } else {
    phase = "play";
    say((result.events.join(" ") || "Nice shot.") + iconNote + " Roll and go!");
  }
  renderPanel();
}

// After every shot the course moves on: flip blocks flip, item boxes come back.
function tickCourse() {
  for (const cell of board.allCells) {
    if (cell.tile.flipBlock && RULES.flipBlocksEveryShot) cell.raised = !cell.raised;
    if (!cell.itemActive && cell.tile.item && cell.respawnIn > 0) {
      cell.respawnIn--;
      if (cell.respawnIn === 0) cell.itemActive = true;
    }
  }
  // Never trap a piece: push it to the nearest hex where it is allowed.
  ball = nearestGood(ball, (c) => !rulesOf(c).noLanding && !rulesOf(c).hazard);
  golfer = nearestGood(golfer, (c) => walkCostOf(c) != null);
}

function nearestGood(spot, isGood) {
  const seen = new Set([spotKey(spot)]);
  const queue = [spot];
  while (queue.length) {
    const here = queue.shift();
    const cell = cellAt(here);
    if (cell && isGood(cell)) return here;
    for (let d = 0; d < 6; d++) {
      const next = neighborOf(here, d);
      if (cellAt(next) && !seen.has(spotKey(next))) { seen.add(spotKey(next)); queue.push(next); }
    }
  }
  return spot;
}

// ===== SCORE =====
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
// Fewer strokes wins. Less time only matters when strokes are tied.
function isBetter(a, b) {
  if (!b) return true;
  if (a.strokes !== b.strokes) return a.strokes < b.strokes;
  return a.seconds < b.seconds;
}

function showHoleDone() {
  results.push({ name: board.name, ...holeStats });
  const last = holeIndex === CONFIG.holes.length - 1;
  showOverlay(`
    <h2>⛳ Hole ${holeIndex + 1} done!</h2>
    <p><b>${holeStats.strokes}</b> strokes in <b>${formatTime(holeStats.seconds)}</b></p>
    <p style="font-size:0.85rem">${holeStats.rolls} rolls · ${holeStats.steps} steps walked</p>
    <button data-act="${last ? "finish" : "next"}">${last ? "See final score" : "Next hole"}</button>`);
}

function showFinal() {
  phase = "finished";
  const total = {
    strokes: results.reduce((sum, r) => sum + r.strokes, 0),
    seconds: results.reduce((sum, r) => sum + r.seconds, 0),
  };
  let best = null;
  try { best = JSON.parse(localStorage.getItem("mushroomLinksBest")); } catch (e) { best = null; }
  const newBest = isBetter(total, best);
  if (newBest) localStorage.setItem("mushroomLinksBest", JSON.stringify(total));
  const rows = results.map((r, i) =>
    `<tr><td>${i + 1}. ${r.name}</td><td>${r.strokes}</td><td>${formatTime(r.seconds)}</td><td>${r.rolls}</td><td>${r.steps}</td></tr>`).join("");
  showOverlay(`
    <h2>🍄 Round complete!</h2>
    <table>
      <tr><th>Hole</th><th>Strokes</th><th>Time</th><th>Rolls</th><th>Steps</th></tr>
      ${rows}
      <tr><th>Total</th><th>${total.strokes}</th><th>${formatTime(total.seconds)}</th><th></th><th></th></tr>
    </table>
    <p>${newBest ? "🏆 New best score!" : `Best: ${best.strokes} strokes in ${formatTime(best.seconds)}`}</p>
    <p style="font-size:0.8rem">Coins ${coins} · Stars ${stars}</p>
    <button data-act="copy">Copy results</button>
    <button data-act="again">Play again</button>`);
}

function resultsText() {
  const lines = ["Mushroom Links playtest", "Hole, strokes, time (s), pause (s), rolls, steps, coins"];
  results.forEach((r) => lines.push(`${r.name}, ${r.strokes}, ${r.seconds.toFixed(1)}, ${r.pauseSeconds.toFixed(1)}, ${r.rolls}, ${r.steps}, ${r.coins}`));
  lines.push("Dice: " + CONFIG.dicePool.join(" "));
  return lines.join("\n");
}

// ===== THE PANEL (HTML) =====
const panel = document.getElementById("panel");
const overlay = document.getElementById("overlay");

function say(text) {
  message = text;
  document.getElementById("message").textContent = text;
}

function showOverlay(html) {
  overlay.innerHTML = `<div class="card">${html}</div>`;
  overlay.hidden = false;
}

function dieHtml(die, extraClass = "") {
  const face = faceOf(die);
  let number = "?";
  let icons = "";
  if (die.status === "rolling") number = die.kind === "S" ? "±" : "·";
  else if (face) {
    number = (die.kind === "S" && face.value > 0 ? "±" : "") + face.value;
    icons = (face.move ? "M" : "") + (face.coin ? "C" : "") + (face.star ? "★" : "");
  }
  const selected = selectedDie === die.id ? " sel" : "";
  return `<span class="die ${die.kind} ${die.status}${selected} ${extraClass}"><b>${number}</b><i>${icons || "&nbsp;"}</i></span>`;
}

function slotLabel(place) {
  if (place.type === "skill") return "S";
  if (RULES.powerTrickyInterchangeable) return "P/T";
  return BAG[clubIndex].flight[place.i].join("/");
}

function renderTop() {
  document.getElementById("topBar").innerHTML = `
    <span>Hole ${holeIndex + 1}/${CONFIG.holes.length} · ${board.name}</span>
    <span>Strokes ${holeStats.strokes}</span>
    <span id="clock">⏱ ${formatTime(holeStats.seconds)}</span>
    <span>🪙 ${coins} ⭐ ${stars}</span>`;
}

function renderClubPicker() {
  document.getElementById("clubPicker").innerHTML = BAG.map((club, i) =>
    `<button data-act="club" data-i="${i}" class="${i === clubIndex ? "on" : ""}">${club.name}</button>`).join("");
}

function renderClubCard() {
  const club = BAG[clubIndex];
  const selected = selectedDie != null ? dieById(selectedDie) : null;
  const values = flightValues();
  let html = `<div class="clubName"><span>${club.name}</span><span class="loft">${club.loft.toUpperCase()}</span></div><div class="slots">`;

  club.flight.forEach((accepts, i) => {
    const place = { type: "flight", i };
    const die = dieAtPlace(place);
    const glow = selected && !die && fits(selected, place) ? " fits" : "";
    const label = RULES.powerTrickyInterchangeable ? "P/T" : accepts.join("/");
    html += `<div class="slotCol"><button class="slot${die ? " full" : ""}${glow}" data-act="slot" data-type="flight" data-i="${i}">${die ? dieHtml(die) : label}</button>`;
    if (die && die.kind === "T") {
      html += `<button class="mini" data-act="curve" data-i="${i}">${setup.curve[i] < 0 ? "↰ left" : "right ↱"}</button>`;
    }
    if (die && values[i] !== faceOf(die).value) html += `<span>→ <b>${values[i]}</b></span>`;
    html += `</div>`;
  });

  if (setup.skill.length) html += `<div class="gap"></div>`;
  setup.skill.forEach((s, j) => {
    const place = { type: "skill", i: j };
    const die = dieAtPlace(place);
    const glow = selected && !die && fits(selected, place) ? " fits" : "";
    html += `<div class="slotCol"><button class="slot skill${die ? " full" : ""}${glow}" data-act="slot" data-type="skill" data-i="${j}">${die ? dieHtml(die) : "S"}</button>`;
    if (die && faceOf(die).value > 0) {
      html += s.target == null
        ? `<span>nothing to change</span>`
        : `<button class="mini" data-act="skillTarget" data-i="${j}">slot ${s.target + 1}</button>
           <span><button class="mini" data-act="skillMinus" data-i="${j}">−</button> ${s.delta > 0 ? "+" : ""}${s.delta} <button class="mini" data-act="skillPlus" data-i="${j}">+</button></span>`;
    }
    html += `</div>`;
  });
  html += `</div>`;

  // A plain-words recipe of the shot, like "P2 → T1 left → P3".
  const heading = directionBetween(golfer, ball);
  if (setup.flight.some((id) => id != null)) {
    const parts = setup.flight.map((id, i) => {
      if (id == null) return "_";
      const kind = dieById(id).kind;
      const dirText = heading < 0 ? "" : " " + DIR_NAMES[((heading + (kind === "T" ? setup.curve[i] : 0)) % 6 + 6) % 6];
      return `${kind}${values[i]}${dirText}`;
    });
    html += `<div class="recipe">${parts.join(" → ")}</div>`;
  }
  if (club.ability) {
    const ready = abilityReady();
    html += `<label class="recipe"><input type="checkbox" data-act="ability" ${setup.useAbility ? "checked" : ""} ${ready ? "" : "disabled"}>
      ${club.ability.name} (${club.ability.stars}★ from banked dice${ready ? "" : " - not enough yet"})</label>`;
  }
  if (selected && selected.status === "banked") {
    html += `<div><button class="mini" data-act="release">Take this die off (must roll again)</button></div>`;
  }
  html += `<div class="note">${club.note}</div>`;
  document.getElementById("clubCard").innerHTML = html;
}

function renderTray() {
  const loose = dice.filter((d) => d.status !== "banked");
  document.getElementById("tray").innerHTML = loose.map((die) =>
    `<button data-act="die" data-id="${die.id}" title="${CONFIG.diceTypes[die.typeName].name}">${dieHtml(die)}</button>`).join("")
    || `<span style="padding:12px">All dice are on the club.</span>`;
}

function renderPanel() {
  renderTop();
  renderClubPicker();
  renderClubCard();
  renderTray();
  const problem = shotProblem();
  document.getElementById("shotBtn").className = problem ? "off" : "";
}

// One click handler for every button, using the data-act label on the button.
document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  const i = Number(el.dataset.i);
  // Let go of focus, so Space and Enter don't also "press" this button later.
  if (el.tagName === "BUTTON") el.blur();
  if (act === "next") { overlay.hidden = true; startHole(holeIndex + 1); return; }
  if (act === "finish") { showFinal(); return; }
  if (act === "again") { overlay.hidden = true; results.length = 0; coins = 0; stars = 0; startHole(0); return; }
  if (act === "copy") { navigator.clipboard?.writeText(resultsText()); el.textContent = "Copied!"; return; }
  if (phase !== "play") return;

  if (act === "roll") rollDice();
  else if (act === "shot") takeShot();
  else if (act === "club") chooseClub(i);
  else if (act === "die") tapDie(dieById(Number(el.dataset.id)));
  else if (act === "slot") tapSlot({ type: el.dataset.type, i });
  else if (act === "curve") setup.curve[i] = -setup.curve[i];
  else if (act === "skillTarget") cycleSkillTarget(i);
  else if (act === "skillMinus") changeSkill(i, -1);
  else if (act === "skillPlus") changeSkill(i, +1);
  else if (act === "ability") setup.useAbility = el.checked;
  else if (act === "release") { releaseDie(dieById(selectedDie)); selectedDie = null; fixSkillTargets(); }
  renderPanel();
});

function tapDie(die) {
  if (die.status === "rolling") return;
  if (die.status === "unrolled") { say("That die needs rolling first. Press ROLL."); return; }
  selectedDie = selectedDie === die.id ? null : die.id;
}

function tapSlot(place) {
  const selected = selectedDie != null ? dieById(selectedDie) : null;
  const occupant = dieAtPlace(place);
  if (selected && selected !== occupant) {
    bankDie(selected, place);
    if (selected.status === "banked") selectedDie = null;
    return;
  }
  // Tapping a banked die picks it up so you can move it.
  selectedDie = occupant && selectedDie !== occupant.id ? occupant.id : null;
}

// ===== KEYBOARD =====
const WALK_KEYS = { w: 0, e: 1, d: 2, s: 3, a: 4, q: 5 };
window.addEventListener("keydown", (event) => {
  if (event.target.tagName === "INPUT") return;
  const key = event.key.toLowerCase();
  if (!overlay.hidden) {
    if (key === "enter") overlay.querySelector("button[data-act=next],button[data-act=finish],button[data-act=again]")?.click();
    return;
  }
  if (phase !== "play") return;
  if (key === " ") { event.preventDefault(); rollDice(); }
  else if (key === "enter") takeShot();
  else if (key in WALK_KEYS) walkDirection(WALK_KEYS[key]);
  else if (key === "z") chooseClub((clubIndex + BAG.length - 1) % BAG.length);
  else if (key === "x") chooseClub((clubIndex + 1) % BAG.length);
  else if (key === "escape") selectedDie = null;
  else if (/^[1-9]$/.test(key)) {
    const loose = dice.filter((d) => d.status !== "banked");
    const die = loose[Number(key) - 1];
    if (die) autoBank(die);
  } else return;
  renderPanel();
});

// ===== DRAWING THE BOARD =====
const canvas = document.getElementById("board");
const pen = canvas.getContext("2d");
const SIZE = CONFIG.look.hexSize;
const PAD = 8;

function resizeBoard() {
  canvas.width = Math.ceil(PAD * 2 + SIZE * (1.5 * board.cols + 0.5));
  canvas.height = Math.ceil(PAD * 2 + SIZE * SQRT3 * (board.rows + 0.5));
}

function centerOf(spot) {
  return {
    x: PAD + SIZE + SIZE * 1.5 * spot.col,
    y: PAD + (SIZE * SQRT3) / 2 + SIZE * SQRT3 * (spot.row + 0.5 * (spot.col & 1)),
  };
}

function hexPath(x, y, size) {
  pen.beginPath();
  for (let k = 0; k < 6; k++) {
    const angle = (Math.PI / 3) * k;
    pen.lineTo(x + size * Math.cos(angle), y + size * Math.sin(angle));
  }
  pen.closePath();
}

function drawArrow(x, y, dir, color, double) {
  const target = centerOf(neighborOf({ col: 0, row: 2 }, dir));
  const from = centerOf({ col: 0, row: 2 });
  const angle = Math.atan2(target.y - from.y, target.x - from.x);
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  pen.strokeStyle = color;
  pen.fillStyle = color;
  pen.lineWidth = 3;
  pen.beginPath(); pen.moveTo(-SIZE * 0.5, 0); pen.lineTo(SIZE * 0.35, 0); pen.stroke();
  for (const offset of double ? [0.45, 0.15] : [0.5]) {
    pen.beginPath();
    pen.moveTo(SIZE * offset, 0);
    pen.lineTo(SIZE * (offset - 0.25), -SIZE * 0.2);
    pen.lineTo(SIZE * (offset - 0.25), SIZE * 0.2);
    pen.fill();
  }
  pen.restore();
}

function drawCell(cell) {
  const { x, y } = centerOf(cell);
  hexPath(x, y, SIZE - 1);
  pen.fillStyle = cell.tile.color;
  pen.fill();
  pen.strokeStyle = "rgba(0,0,0,0.15)";
  pen.lineWidth = 1;
  pen.stroke();

  const s = SIZE;
  switch (cell.letter) {
    case "T": // giant mushroom: stem and spotty cap
      pen.fillStyle = "#f4ead2";
      pen.fillRect(x - s * 0.15, y - s * 0.1, s * 0.3, s * 0.55);
      pen.fillStyle = "#d8423a";
      pen.beginPath(); pen.arc(x, y, s * 0.62, Math.PI, 0); pen.fill();
      pen.fillStyle = "white";
      for (const [dx, dy, r] of [[-0.3, -0.18, 0.1], [0.12, -0.38, 0.09], [0.32, -0.12, 0.08]]) {
        pen.beginPath(); pen.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); pen.fill();
      }
      if (christmas) drawMushroomLights(x, y);
      break;
    case "~":
    case "^":
      pen.strokeStyle = cell.letter === "~" ? "rgba(255,255,255,0.6)" : "rgba(160,30,0,0.6)";
      pen.lineWidth = 2;
      for (const dy of [-0.2, 0.2]) {
        pen.beginPath();
        pen.moveTo(x - s * 0.45, y + dy * s);
        pen.quadraticCurveTo(x - s * 0.22, y + (dy - 0.15) * s, x, y + dy * s);
        pen.quadraticCurveTo(x + s * 0.22, y + (dy + 0.15) * s, x + s * 0.45, y + dy * s);
        pen.stroke();
      }
      break;
    case "*":
      pen.strokeStyle = "white"; pen.lineWidth = 2;
      pen.beginPath(); pen.moveTo(x - s * 0.35, y + s * 0.2); pen.lineTo(x + s * 0.2, y - s * 0.3); pen.stroke();
      break;
    case ":":
      pen.fillStyle = "rgba(150,110,50,0.5)";
      for (const [dx, dy] of [[-0.3, 0.1], [0.1, -0.25], [0.3, 0.2], [-0.05, 0.35]]) pen.fillRect(x + dx * s, y + dy * s, 2, 2);
      break;
    case "H":
      pen.fillStyle = "#1c2a20";
      pen.beginPath(); pen.arc(x, y + s * 0.2, s * 0.25, 0, Math.PI * 2); pen.fill();
      pen.strokeStyle = "#333"; pen.lineWidth = 2;
      pen.beginPath(); pen.moveTo(x, y + s * 0.2); pen.lineTo(x, y - s * 0.65); pen.stroke();
      pen.fillStyle = christmas ? "#2e9e4f" : "#e23b3b"; // a green flag at Christmas
      pen.beginPath(); pen.moveTo(x, y - s * 0.65); pen.lineTo(x + s * 0.45, y - s * 0.5); pen.lineTo(x, y - s * 0.35); pen.fill();
      break;
    case "o":
      pen.fillStyle = "#b07fd0";
      pen.beginPath(); pen.ellipse(x, y + s * 0.1, s * 0.45, s * 0.25, 0, 0, Math.PI * 2); pen.fill();
      pen.fillStyle = "white";
      pen.beginPath(); pen.arc(x - s * 0.15, y + s * 0.05, s * 0.07, 0, Math.PI * 2); pen.arc(x + s * 0.18, y + s * 0.12, s * 0.06, 0, Math.PI * 2); pen.fill();
      break;
    case "?":
      pen.globalAlpha = cell.itemActive ? 1 : 0.25;
      pen.fillStyle = "#f2c443"; pen.strokeStyle = "#9a6a10"; pen.lineWidth = 2;
      pen.fillRect(x - s * 0.38, y - s * 0.38, s * 0.76, s * 0.76);
      pen.strokeRect(x - s * 0.38, y - s * 0.38, s * 0.76, s * 0.76);
      pen.fillStyle = "#6a4300"; pen.font = `bold ${s * 0.6}px sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle";
      pen.fillText("?", x, y + 1);
      pen.globalAlpha = 1;
      break;
    case "B":
    case "b":
      pen.fillStyle = cell.raised ? "#c9d0d4" : "#5d666b";
      pen.fillRect(x - s * 0.45, y - s * 0.45, s * 0.9, s * 0.9);
      pen.fillStyle = cell.raised ? "#556" : "white";
      pen.font = `bold ${s * 0.55}px sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle";
      pen.fillText(cell.raised ? "▲" : "▼", x, y + 1);
      break;
  }
  if (cell.tile.pipe) {
    pen.fillStyle = "#2e8b45"; pen.strokeStyle = "#174d26"; pen.lineWidth = 3;
    pen.beginPath(); pen.arc(x, y, s * 0.5, 0, Math.PI * 2); pen.fill(); pen.stroke();
    pen.fillStyle = "#103418";
    pen.beginPath(); pen.arc(x, y, s * 0.3, 0, Math.PI * 2); pen.fill();
    pen.fillStyle = "white"; pen.font = `bold ${s * 0.4}px sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle";
    pen.fillText(cell.letter, x, y + 1);
  }
  if (cell.arrow) drawArrow(x, y, cell.arrow.dir, cell.arrow.type === "wind" ? "#2a6fd6" : "#e0801a", cell.arrow.type === "boost");
  if (RULES.showCoordinates) {
    pen.fillStyle = "rgba(0,0,0,0.6)"; pen.font = "9px sans-serif"; pen.textAlign = "center"; pen.textBaseline = "middle";
    pen.fillText(`${cell.col},${cell.row}`, x, y + s * 0.6);
  }
}

function drawBall(x, y) {
  pen.fillStyle = CONFIG.look.ballColor;
  pen.strokeStyle = "#333";
  pen.lineWidth = 2;
  pen.beginPath(); pen.arc(x, y, SIZE * 0.26, 0, Math.PI * 2); pen.fill(); pen.stroke();
}

function drawGolfer(x, y) {
  // A little golfer with a mushroom-cap hat.
  pen.fillStyle = "#3a3a5a";
  pen.beginPath(); pen.moveTo(x - SIZE * 0.32, y + SIZE * 0.55); pen.lineTo(x + SIZE * 0.32, y + SIZE * 0.55); pen.lineTo(x, y - SIZE * 0.05); pen.fill();
  pen.fillStyle = "#f3d1a8";
  pen.beginPath(); pen.arc(x, y - SIZE * 0.1, SIZE * 0.2, 0, Math.PI * 2); pen.fill();
  pen.fillStyle = CONFIG.look.golferColor;
  pen.beginPath(); pen.arc(x, y - SIZE * 0.2, SIZE * 0.32, Math.PI, 0); pen.fill();
  pen.fillStyle = "white";
  pen.beginPath(); pen.arc(x - SIZE * 0.12, y - SIZE * 0.33, SIZE * 0.06, 0, Math.PI * 2); pen.arc(x + SIZE * 0.14, y - SIZE * 0.3, SIZE * 0.05, 0, Math.PI * 2); pen.fill();
  if (christmas) drawSantaHat(x, y - SIZE * 0.45);
}

// ===== CHRISTMAS =====
// A floppy Santa hat on top of the golfer's mushroom cap.
function drawSantaHat(x, y) {
  pen.fillStyle = "#e02b2b";
  pen.beginPath();
  pen.moveTo(x - SIZE * 0.25, y + SIZE * 0.05);
  pen.lineTo(x + SIZE * 0.25, y + SIZE * 0.05);
  pen.lineTo(x + SIZE * 0.35, y - SIZE * 0.35);
  pen.fill();
  pen.fillStyle = "white";
  pen.fillRect(x - SIZE * 0.28, y, SIZE * 0.56, SIZE * 0.1);                 // fluffy edge
  pen.beginPath(); pen.arc(x + SIZE * 0.35, y - SIZE * 0.35, SIZE * 0.08, 0, Math.PI * 2); pen.fill(); // pom-pom
}

// Little lights around a giant mushroom's cap that blink on and off.
const lightColors = ["#ff3b3b", "#ffd23f", "#4fb8ff", "#7dff8a"];
function drawMushroomLights(x, y) {
  const now = performance.now() / 1000;
  for (let i = 0; i < 5; i++) {
    const turn = Math.PI + (i + 0.5) / 5 * Math.PI; // along the curve of the cap
    const on = Math.sin(now * 4 + i + x) > 0;
    pen.fillStyle = on ? lightColors[i % 4] : "rgba(80,80,80,0.6)";
    pen.beginPath(); pen.arc(x + Math.cos(turn) * SIZE * 0.62, y + Math.sin(turn) * SIZE * 0.62, SIZE * 0.07, 0, Math.PI * 2); pen.fill();
  }
}

// Snowflakes drift down over the whole board. They don't change the game.
const flakes = Array.from({ length: 60 }, () => ({
  across: Math.random(), start: Math.random(), speed: 0.03 + Math.random() * 0.05, size: 1.2 + Math.random() * 2,
}));
function drawSnowfall() {
  const now = performance.now() / 1000;
  pen.fillStyle = "rgba(255, 255, 255, 0.8)";
  for (const flake of flakes) {
    // % (remainder) wraps a flake back to the top after it falls off the bottom.
    const y = ((flake.start + now * flake.speed) % 1) * (canvas.height + 20) - 10;
    const x = flake.across * canvas.width + Math.sin(now + flake.start * 10) * 12;
    pen.beginPath(); pen.arc(x, y, flake.size, 0, Math.PI * 2); pen.fill();
  }
}

function drawPathLine(path, color) {
  pen.strokeStyle = color;
  pen.lineWidth = 3;
  pen.setLineDash([6, 5]);
  pen.beginPath();
  path.forEach((spot, i) => {
    const { x, y } = centerOf(spot);
    if (i === 0) pen.moveTo(x, y); else pen.lineTo(x, y);
  });
  pen.stroke();
  pen.setLineDash([]);
}

function draw() {
  pen.fillStyle = "#24452f";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  board.allCells.forEach(drawCell);

  // Dots on the hexes you could walk to right now.
  if (RULES.showReachable && phase === "play" && !walkQueue.length) {
    const moves = moveDiceReady().length;
    if (moves > 0) {
      pen.fillStyle = "rgba(255,255,255,0.75)";
      for (const route of walkRoutes().values()) {
        if (route.cost === 0 || route.cost > moves) continue;
        const { x, y } = centerOf(route.spot);
        pen.beginPath(); pen.arc(x, y, 4, 0, Math.PI * 2); pen.fill();
      }
    }
  }

  // Aim arrow and shot preview.
  if (phase === "play" && !walkQueue.length) {
    const heading = directionBetween(golfer, ball);
    if (heading >= 0) {
      const b = centerOf(ball);
      drawArrow(b.x + (centerOf(neighborOf(ball, heading)).x - b.x) * 0.6, b.y + (centerOf(neighborOf(ball, heading)).y - b.y) * 0.6, heading, "#d94a3d", false);
      if (RULES.showShotPreview && !shotProblem()) {
        const preview = traceShot(makePlan());
        const color = preview.outcome === "holed" ? "#ffd000" : preview.outcome === "reset" ? "#ff3b3b" : "white";
        drawPathLine(preview.path, color);
        const end = centerOf(preview.outcome === "reset" ? preview.path[preview.path.length - 2] : preview.final);
        pen.strokeStyle = color; pen.lineWidth = 3;
        pen.beginPath(); pen.arc(end.x, end.y, SIZE * 0.45, 0, Math.PI * 2); pen.stroke();
      }
    }
  }

  // The ball, flying if a shot is happening.
  let ballSpot = centerOf(ball);
  if (shotAnim) {
    const path = shotAnim.result.path;
    const i = Math.min(Math.floor(shotAnim.t), path.length - 2);
    const frac = Math.min(1, shotAnim.t - i);
    const a = centerOf(path[i]);
    const b = centerOf(path[i + 1]);
    ballSpot = { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
    const lift = BAG[clubIndex].loft === "ground" ? 0 : Math.sin(Math.PI * Math.min(1, shotAnim.t / (path.length - 1))) * SIZE * 0.8;
    pen.fillStyle = "rgba(0,0,0,0.25)";
    pen.beginPath(); pen.ellipse(ballSpot.x, ballSpot.y + 4, SIZE * 0.22, SIZE * 0.12, 0, 0, Math.PI * 2); pen.fill();
    ballSpot = { x: ballSpot.x, y: ballSpot.y - lift };
  }
  const g = centerOf(golfer);
  drawGolfer(g.x, g.y);
  drawBall(ballSpot.x, ballSpot.y);
  if (christmas) drawSnowfall();
}

// Tap the board to walk.
canvas.addEventListener("pointerdown", (event) => {
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * (canvas.width / box.width);
  const y = (event.clientY - box.top) * (canvas.height / box.height);
  let nearest = null;
  let nearestDistance = SIZE;
  for (const cell of board.allCells) {
    const c = centerOf(cell);
    const distance = Math.hypot(c.x - x, c.y - y);
    if (distance < nearestDistance) { nearest = cell; nearestDistance = distance; }
  }
  if (nearest) { walkTo({ col: nearest.col, row: nearest.row }); renderPanel(); }
});

// ===== GAME LOOP =====
let lastTime = performance.now();

function update(seconds) {
  const clockRuns = clockStarted && (phase === "play" || (phase === "flying" && RULES.clockRunsDuringShot));
  if (clockRuns) holeStats.seconds += seconds;
  else if (phase === "flying") holeStats.pauseSeconds += seconds;

  if (rollTimer > 0) {
    rollTimer -= seconds;
    rollFlicker -= seconds;
    if (rollTimer <= 0) finishRoll();
    else if (rollFlicker <= 0) {
      rollFlicker = 0.08;
      dice.forEach((d) => { if (d.status === "rolling") d.face = Math.floor(Math.random() * 6); });
      renderTray();
    }
  }

  if (walkQueue.length) {
    walkTimer -= seconds;
    if (walkTimer <= 0) {
      golfer = walkQueue.shift();
      walkTimer = RULES.stepSeconds;
      if (!walkQueue.length) renderPanel();
    }
  }

  if (shotAnim) {
    shotAnim.t += seconds * RULES.ballHexesPerSecond;
    if (shotAnim.t >= shotAnim.result.path.length - 1) finishShot();
  }

  const clock = document.getElementById("clock");
  if (clock) clock.textContent = "⏱ " + formatTime(holeStats.seconds);
}

function gameLoop(now) {
  const seconds = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(seconds);
  draw();
  requestAnimationFrame(gameLoop);
}

startHole(0);
requestAnimationFrame(gameLoop);
