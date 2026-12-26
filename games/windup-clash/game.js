// ===== SETTINGS: change these numbers and see what happens! =====
const christmas = true;        // 🎄 Santa hats on the toys, lights and snow! Set to false after Christmas
const pointsToWin = 10;        // first side to this many points wins
const startingArmyPoints = 3;  // army points each side starts a match with
const maxArmyPoints = 10;      // the most army points a side can bank up
const armyPointRegenSeconds = 3; // seconds it takes to earn back 1 army point
const computerThinkTime = 2.2; // seconds between computer moves (smaller = harder)
const sendsPerSecond = 15;     // how often the host tells the guest what's happening
const smallestWind = 0.25;     // a quick tap still gives this much spring (0.25 = a quarter)

// Every kind of toy, in factions of five. faction 0 = Clockwork Collection
// (steady, reliable, defensive), faction 1 = Springwood Swarm (fast, swarming bugs),
// faction 2 = The Ooze (weak alone, but Droplets feed a Fusion Core to grow it).
// cost = army points it uses, speed = steps per second, health = hit points,
// power = damage per second while fighting, wind = seconds of spring before it
// falls over, fullWind = seconds you hold to wind this toy all the way up.
const toysPerFaction = 5;
const toyKinds = [
  // Clockwork Collection
  { name: "Speedster",   faction: 0, cost: 1, speed: 168, health: 2,  power: 1, wind: 7,  fullWind: 1.5,
    tip: "Cheap and fast — good for early scoring runs." },
  { name: "Iron Turtle", faction: 0, cost: 2, speed: 67,  health: 12, power: 1, wind: 16, fullWind: 3,
    tip: "Slow but tough — holds a lane a long time." },
  { name: "Boom Bot",    faction: 0, cost: 2, speed: 101, health: 1,  power: 0, wind: 9,  fullWind: 2,
    instakill: true, tip: "Destroys the first enemy it touches, then it's gone too." },
  { name: "Scrapper",    faction: 0, cost: 2, speed: 101, health: 5,  power: 3, wind: 11, fullWind: 2.5,
    tip: "Solid all-rounder — good value for its cost." },
  // Rewinder doesn't march at all (speed 0) — it's a stationary turret that friends
  // walk straight through. It can boost up to 3 different friends, then it's spent.
  { name: "Rewinder",    faction: 0, cost: 2, speed: 0,   health: 4,  power: 0, wind: 18, fullWind: 3,
    rewinds: true, rewindAmount: 3, rewindCharges: 3,
    tip: "Doesn't march — a turret that gives 3 passing friends extra spring." },
  // Springwood Swarm
  { name: "Scout Ant",   faction: 1, cost: 1, speed: 185, health: 2,  power: 1, wind: 6,  fullWind: 1.2,
    tip: "Cheapest and winds up fastest — great for early rushes." },
  { name: "Iron Beetle", faction: 1, cost: 2, speed: 59,  health: 9,  power: 2, wind: 16, fullWind: 3,
    tip: "Slow but tough, like a smaller Iron Turtle." },
  { name: "Firebug",     faction: 1, cost: 2, speed: 109, health: 2,  power: 0, wind: 9,  fullWind: 2,
    blast: 4, blastLanes: 0, tip: "Explodes on contact, or when its spring runs out." },
  { name: "Spring Wasp", faction: 1, cost: 2, speed: 143, health: 2,  power: 1, wind: 8,  fullWind: 2.4,
    flies: true, tip: "Flies straight over the first enemy it meets." },
  // Caterpillar (was Centipede): hits harder with friends backing it up — +1 damage
  // for each supporting toy close behind, up to two (so 2, 3 or 4 damage).
  { name: "Caterpillar", faction: 1, cost: 2, speed: 84,  health: 4,  power: 2, wind: 12, fullWind: 2.4,
    formationBonus: true, formationRange: 168, formationCapBonus: 2,
    tip: "Hits harder with friends marching close behind it." },
  // The Ooze
  { name: "Droplet",     faction: 2, cost: 1, speed: 168, health: 2,  power: 1, wind: 7,  fullWind: 1.5,
    isFusionFuel: true, tip: "Cheap — scores alone, or feeds a Fusion Core." },
  { name: "Gel Guardian",faction: 2, cost: 3, speed: 67,  health: 10, power: 1, wind: 14, fullWind: 3.2,
    splitsOnDeath: true, tip: "Tough blocker — splits into 2 Droplets when destroyed." },
  { name: "Acid Slime",  faction: 2, cost: 2, speed: 109, health: 2,  power: 1, wind: 9,  fullWind: 2.2,
    acid: true, acidDamage: 3, acidStaminaDrain: 4, tip: "Sacrifices itself for a big hit and a spring drain." },
  { name: "Leech",       faction: 2, cost: 2, speed: 92,  health: 4,  power: 1, wind: 12, fullWind: 2.6,
    leech: true, leechRate: 1, tip: "Steals the enemy's spring for itself while fighting." },
  // Fusion Core grows by absorbing up to 2 Droplets. Each absorb's gain is its own
  // step (health jumps by fusionHealthGain[n], speed by fusionSpeedGain[n], stamina
  // cap by fusionWindGain[n]), matching the "Greater Slime" then "Mega Slime" stages.
  { name: "Fusion Core", faction: 2, cost: 2, speed: 67,  health: 3,  power: 1, wind: 12, fullWind: 2.8,
    fusionCore: true, fusionPowerGain: 2, fusionHealthGain: [3, 4], fusionWindGain: [4, 4], fusionSpeedGain: [8, 8],
    tip: "Weak alone — absorbs up to 2 Droplets to grow huge." },
];
// Droplet's index, looked up once — Gel Guardian spawns these when it dies, and
// Fusion Core absorbs them wherever they meet it in the same lane.
const dropletIndex = toyKinds.findIndex((kind) => kind.name === "Droplet");

// ===== BOARD SIZES =====
const canvas = document.getElementById("game");
const pen = canvas.getContext("2d"); // we draw with this

const laneCount = 5;
const topBarHeight = 60;
const laneHeight = 80;
const trayTop = topBarHeight + laneCount * laneHeight; // where the toy cards start
const toySize = 44;
const edgeX = [30, canvas.width - 30]; // where blue (0) and red (1) toys start
const sideNames = ["Blue", "Red"];
const sideColors = ["#4aa8ff", "#ff5c5c"];

function laneMiddle(lane) {
  return topBarHeight + lane * laneHeight + laneHeight / 2;
}

// ===== THE MATCH =====
// "match" holds everything about the game that both players must agree on.
// Only one computer (the host) changes it. The other one just shows it.
let match = newMatch();
let nextToyId = 1;

function newMatch() {
  return {
    phase: "playing", // "playing" or "over"
    winner: -1,
    score: [0, 0],
    armyPoints: [startingArmyPoints, startingArmyPoints], // spendable, slowly regenerates
    armyRegen: [0, 0], // seconds banked toward each side's next army point
    toys: [],
    pops: [], // little words that float up, like "POW!"
  };
}

// mode is "menu", "computer", "host" or "guest"
let mode = "menu";
let mySide = 0;                     // 0 = Blue on the left, 1 = Red on the right
let myFaction = 0;                  // which faction's 5 cards you see (0 or 1)
let computerFaction = 1;            // which faction the computer plays, in "computer" mode
let chosenKind = 0;                 // which toy card is picked (an index into toyKinds)
let chosenLane = 2;                 // lane for the keyboard arrow
let computerTimer = computerThinkTime;

// The one place that hands out army points, capped at the bank limit. Regen uses
// this, and later a faction ability that grants bonus points can reuse it too.
function grantArmyPoints(side, amount) {
  match.armyPoints[side] = Math.min(maxArmyPoints, match.armyPoints[side] + amount);
}

// One place that builds a toy, so a freshly launched one and a split-off Droplet
// (born mid-battlefield, not through the tray) always end up with the same shape.
function makeToy(kindIndex, side, lane, x, wind) {
  const kind = toyKinds[kindIndex];
  return {
    id: nextToyId++, kind: kindIndex, side, lane, x, down: 0,
    health: kind.health, maxHealth: kind.health, // maxHealth grows when a Fusion Core absorbs a Droplet
    wind, maxWind: kind.wind,                    // maxWind grows the same way
    absorbed: 0,          // Fusion Core: how many Droplets it has absorbed (max 2)
    bonusPower: 0,        // Fusion Core: extra damage per second from absorbing
    bonusSpeed: 0,        // Fusion Core: extra speed per second from absorbing
    visualScale: 1,       // Fusion Core: drawn a little bigger per absorption
    flewOverId: null,     // Spring Wasp: the id of the one enemy it's allowed to fly straight through
    rewindCharges: kind.rewindCharges || 0, // Rewinder: how many more friends it can still boost
    boostedIds: [],        // Rewinder: ids of friends already boosted (each only gets it once)
  };
}

// ===== RULES: only the host (or a computer game) runs these =====
// windAmount is how much you wound it up: from smallestWind up to 1 (all the way).
function launchToy(side, kindIndex, lane, windAmount = 1) {
  const kind = toyKinds[kindIndex];
  if (!kind || match.phase !== "playing") return;
  windAmount = Math.max(smallestWind, Math.min(1, Number(windAmount) || 1));
  if (match.armyPoints[side] < kind.cost) return; // not enough army points saved up yet
  // Don't stack a new toy right on top of a friendly one at the start — except a
  // Rewinder, which never moves away and is meant to be walked straight through.
  const crowded = match.toys.some((toy) =>
    toy.side === side && toy.lane === lane && !toyKinds[toy.kind].rewinds &&
    Math.abs(toy.x - edgeX[side]) < toySize);
  if (crowded) return;

  match.armyPoints[side] -= kind.cost; // spent now — toys dying or scoring never refunds it
  match.toys.push(makeToy(kindIndex, side, lane, edgeX[side], kind.wind * windAmount));
}

// Gel Guardian: when it's destroyed in combat, it splits into two Droplets that
// share its remaining spring between them.
function spawnDroplets(parent) {
  const sharedWind = parent.wind / 2;
  for (const offset of [-14, 14]) {
    match.toys.push(makeToy(dropletIndex, parent.side, parent.lane, parent.x + offset, sharedWind));
  }
}

// Fusion Core absorbs a Droplet wherever they meet in the same lane (from either
// direction — whichever of a/b is the Core eats whichever is the Droplet).
// This never spends or refunds army points — only deploying from the tray does that.
// Each absorb is its own step ("Greater Slime" then "Mega Slime"): health and
// stamina caps jump by that step's own gain, not by the Droplet's own stats.
function tryFuse(a, b) {
  let core, fuel;
  if (toyKinds[a.kind].fusionCore && toyKinds[b.kind].isFusionFuel && a.absorbed < 2) { core = a; fuel = b; }
  else if (toyKinds[b.kind].fusionCore && toyKinds[a.kind].isFusionFuel && b.absorbed < 2) { core = b; fuel = a; }
  else return false;

  const coreKind = toyKinds[core.kind];
  const step = core.absorbed; // 0 for the first Droplet absorbed, 1 for the second
  core.absorbed += 1;
  core.maxHealth += coreKind.fusionHealthGain[step];
  core.health += coreKind.fusionHealthGain[step]; // preserves existing damage, doesn't top it off
  core.maxWind += coreKind.fusionWindGain[step];
  core.wind = Math.min(core.wind + fuel.wind, core.maxWind); // merging combines their remaining spring
  core.bonusPower += coreKind.fusionPowerGain;
  core.bonusSpeed += coreKind.fusionSpeedGain[step];
  core.visualScale += 0.25;
  fuel.merged = true;
  addPop("✨", core.x, laneMiddle(core.lane) - 20);
  return true;
}

// Find the closest standing toy in front of this one, in the same lane.
function toyInFront(toy) {
  const direction = toy.side === 0 ? 1 : -1;
  let best = null;
  let bestGap = Infinity;
  for (const other of match.toys) {
    if (other === toy || other.lane !== toy.lane || other.down > 0) continue;
    const gap = (other.x - toy.x) * direction;
    if (gap > 0 && gap < bestGap) { best = other; bestGap = gap; }
  }
  return { other: best, gap: bestGap };
}

function addPop(text, x, y) {
  match.pops.push({ id: nextToyId++, text, x, y, age: 0 });
}

// Boom Bot and Firebug blow up: blastLanes 0 = just this lane, 1 = this lane plus next door.
// The blast only hurts enemies (friendly toys are safe), unlike instakill which is one-on-one.
function explode(bomb) {
  const kind = toyKinds[bomb.kind];
  addPop("💥", bomb.x, laneMiddle(bomb.lane));
  const laneRange = kind.blastLanes === undefined ? 1 : kind.blastLanes;
  for (const toy of match.toys) {
    const close = toy.side !== bomb.side && Math.abs(toy.x - bomb.x) < 90 && Math.abs(toy.lane - bomb.lane) <= laneRange;
    if (close) toy.health -= kind.blast;
  }
  bomb.health = 0;
}

// The nearest standing friendly toy close to this one that hasn't gotten its
// bonus yet. Used by the stationary Rewinder, which friends pass by in either sense.
function nearbyUnboostedFriend(toy, maxGap) {
  for (const other of match.toys) {
    if (other === toy || other.side !== toy.side || other.lane !== toy.lane || other.down > 0) continue;
    if (toy.boostedIds.includes(other.id)) continue;
    if (Math.abs(other.x - toy.x) < maxGap) return other;
  }
  return null;
}

// How many standing friendly toys are close behind this one, up to cap. Used by
// Caterpillar's formation bonus (each one close behind adds +1 damage).
function friendlyBehindCount(toy, maxGap, cap) {
  const direction = toy.side === 0 ? 1 : -1;
  let count = 0;
  for (const other of match.toys) {
    if (other === toy || other.side !== toy.side || other.lane !== toy.lane || other.down > 0) continue;
    const gap = (toy.x - other.x) * direction;
    if (gap > 0 && gap < maxGap) count += 1;
    if (count >= cap) break;
  }
  return count;
}

function updateToy(toy, seconds) {
  const kind = toyKinds[toy.kind];
  const direction = toy.side === 0 ? 1 : -1;

  // A toy whose spring ran out lies there for a moment, then is cleared away.
  if (toy.down > 0) { toy.down += seconds; return; }

  // The spring unwinds all the time, even while fighting.
  toy.wind -= seconds;
  if (toy.wind <= 0) {
    if (kind.blast) { explode(toy); return; } // a Firebug pops when its spring runs out, not just on contact
    toy.down = 0.01;
    return;
  }

  // Rewinder: a stationary turret. Up to 3 different friends passing through get
  // +3s of spring beyond their normal max — a real bonus, not just a top-up. Once
  // its charges (or its own spring) run out, its job is done and it's cleared away.
  if (kind.rewinds && toy.rewindCharges > 0) {
    const friend = nearbyUnboostedFriend(toy, 45);
    if (friend) {
      friend.wind += kind.rewindAmount;
      toy.boostedIds.push(friend.id);
      toy.rewindCharges -= 1;
      addPop("+" + kind.rewindAmount + "s", friend.x, laneMiddle(friend.lane) - 20);
      if (toy.rewindCharges === 0) { toy.health = 0; return; }
    }
  }

  const { other, gap } = toyInFront(toy);
  const touching = other && gap < toySize - 4;
  const meetingEnemy = touching && other.side !== toy.side;

  // Spring Wasp flies straight through the first enemy it meets, the whole time it's
  // passing by — not just for one frame. Lock in which enemy that is the first time they
  // touch, and both sides skip the fight for that one (the enemy doesn't know it's being
  // flown over, so this check has to work from either toy's side of the encounter).
  let flyingPast = false;
  if (meetingEnemy) {
    if (kind.flies) {
      if (toy.flewOverId === null) toy.flewOverId = other.id;
      flyingPast = other.id === toy.flewOverId;
    }
    if (!flyingPast && toyKinds[other.kind].flies && other.flewOverId === toy.id) flyingPast = true;
  }

  if (meetingEnemy && !flyingPast) {
    if (kind.instakill) { other.health = 0; toy.health = 0; return; } // Boom Bot: both are gone, no armor saves them
    if (kind.blast) { explode(toy); return; }
    if (kind.acid) { // Acid Slime: one big hit plus a stamina drain, then it's gone too
      other.health -= kind.acidDamage;
      other.wind = Math.max(0, other.wind - kind.acidStaminaDrain);
      toy.health = 0;
      return;
    }
    let power = kind.power + toy.bonusPower; // bonusPower: a Fusion Core hits harder after absorbing Droplets
    if (kind.formationBonus) power += friendlyBehindCount(toy, kind.formationRange, kind.formationCapBonus); // Caterpillar: +1 per supporting friend close behind
    other.health -= power * seconds;
    if (kind.leech) { // Leech: steals spring from whoever it's fighting
      const stolen = Math.min(kind.leechRate * seconds, other.wind);
      other.wind -= stolen;
      toy.wind = Math.min(toy.maxWind, toy.wind + stolen);
    }
  } else if (other && other.side === toy.side && gap < toySize + 4 && tryFuse(toy, other)) {
    // Checked at the same distance as the "queue behind a friend" case just below — otherwise
    // a Droplet queues just outside the tighter "touching" range and never quite catches up to fuse.
    return; // a Fusion Core and a Droplet just combined into one toy
  } else if (other && other.side === toy.side && !toyKinds[other.kind].rewinds && gap < toySize + 4) {
    // Queue up behind a friend in the way — unless it's a Rewinder, which friends walk straight through.
  } else {
    toy.x += direction * (kind.speed + toy.bonusSpeed) * seconds; // nobody (or just a flown-over enemy/Rewinder) in the way, so walk
  }

  // Made it to the far side? Score!
  const reachedEnd = toy.side === 0 ? toy.x >= canvas.width - 20 : toy.x <= 20;
  if (reachedEnd) {
    match.score[toy.side] += 1;
    addPop("+1", toy.x - direction * 30, laneMiddle(toy.lane));
    toy.scored = true;
  }
}

function updateMatch(seconds) {
  for (const pop of match.pops) pop.age += seconds;
  match.pops = match.pops.filter((pop) => pop.age < 1);
  if (match.phase !== "playing") return;

  for (const toy of match.toys) updateToy(toy, seconds);

  for (const toy of match.toys) {
    if (toy.health <= 0 && !toy.gone) {
      addPop("POW!", toy.x, laneMiddle(toy.lane) - 20);
      toy.gone = true;
      if (toyKinds[toy.kind].splitsOnDeath) spawnDroplets(toy);
    }
  }
  // Keep only toys that are still in play (merged Droplets vanish quietly, no POW).
  match.toys = match.toys.filter((toy) => !toy.gone && !toy.scored && !toy.merged && toy.down < 1.2);

  // Army points slowly regenerate. Banked seconds, not a timestamp, so this respects
  // sim time (pausing just stops calling this). No hidden regen builds up once full.
  for (let side = 0; side < 2; side++) {
    if (match.armyPoints[side] >= maxArmyPoints) { match.armyRegen[side] = 0; continue; }
    match.armyRegen[side] += seconds;
    if (match.armyRegen[side] >= armyPointRegenSeconds) {
      match.armyRegen[side] -= armyPointRegenSeconds;
      grantArmyPoints(side, 1);
    }
  }

  for (let side = 0; side < 2; side++) {
    if (match.score[side] >= pointsToWin) {
      match.phase = "over";
      match.winner = side;
    }
  }
}

// ===== THE COMPUTER PLAYER =====
// Which strategy it's using right now — picked on the setup screen. Each one is
// its own short function below, so a new strategy is just one more function plus
// a line in this dispatch table.
let aiStrategy = "balanced";
const aiStrategies = { balanced: computerMoveBalanced, rush: computerMoveRush };

function computerMove(seconds) {
  computerTimer -= seconds;
  if (computerTimer > 0) return;
  computerTimer = computerThinkTime * (0.6 + Math.random() * 0.8);
  aiStrategies[aiStrategy]();
}

// Defend the lane where a blue toy has walked the farthest. Otherwise pick any lane.
function computerDefendLane() {
  let lane = Math.floor(Math.random() * laneCount);
  let farthest = canvas.width * 0.4;
  for (const toy of match.toys) {
    if (toy.side === 0 && toy.down === 0 && toy.x > farthest) { farthest = toy.x; lane = toy.lane; }
  }
  return lane;
}

// The toy in a faction with the lowest cost, ties broken by whichever is fastest.
// Every faction's cost-1 toy happens to be its fastest too, by design.
function cheapestFastestToy(faction) {
  const start = faction * toysPerFaction;
  let best = start;
  for (let index = start + 1; index < start + toysPerFaction; index++) {
    const kind = toyKinds[index];
    const bestKind = toyKinds[best];
    if (kind.cost < bestKind.cost || (kind.cost === bestKind.cost && kind.speed > bestKind.speed)) best = index;
  }
  return best;
}

// "Balanced": picks all sorts of its toys, and sometimes holds back to save up for
// a pricier one instead of always blowing its points on something cheap.
function computerMoveBalanced() {
  const side = 1;
  const start = computerFaction * toysPerFaction;
  const affordable = [];
  let priciest = 0;
  for (let index = start; index < start + toysPerFaction; index++) {
    priciest = Math.max(priciest, toyKinds[index].cost);
    if (toyKinds[index].cost <= match.armyPoints[side]) affordable.push(index);
  }
  if (affordable.length === 0) return;
  if (match.armyPoints[side] < priciest && Math.random() < 0.4) return;

  const kindIndex = affordable[Math.floor(Math.random() * affordable.length)];
  launchToy(side, kindIndex, computerDefendLane());
}

// "Rush": only ever sends its cheapest, fastest toy, the instant it can afford one.
// Good for playtesting how a faction holds up against nothing but that one toy.
function computerMoveRush() {
  const side = 1;
  const kindIndex = cheapestFastestToy(computerFaction);
  if (toyKinds[kindIndex].cost > match.armyPoints[side]) return;
  launchToy(side, kindIndex, computerDefendLane());
}

// ===== CONTROLS =====
function canLaunchNow() {
  if (mode === "menu" || match.phase !== "playing") return false;
  if (mode === "host" && !net.friendHere) return false; // the game hasn't started yet
  return true;
}

// When you let go, this decides who should handle it.
function tryLaunch(lane, kind, windAmount) {
  if (!canLaunchNow()) return;
  if (mode === "guest") {
    net.sendCommand({ kind, lane, wind: windAmount }); // ask the host to do it
  } else {
    launchToy(mySide, kind, lane, windAmount);
  }
}

// ===== WINDING UP: hold down longer for more spring =====
let winding = null; // while you're holding: { lane, kind, startTime }

function startWinding(lane) {
  if (!canLaunchNow() || winding) return;
  // You can start winding even with no army points to spare right now — you just won't be
  // able to launch until you've saved up enough (they regenerate over time).
  // Whichever card is picked right now is the toy you're winding, even if you change
  // cards afterward — each toy has its own full-wind time (that's Scout Ant's whole trick).
  winding = { lane, kind: chosenKind, startTime: performance.now() };
}

// How wound up the toy is right now, from smallestWind to 1.
function windSoFar() {
  if (!winding) return 0;
  const heldSeconds = (performance.now() - winding.startTime) / 1000;
  const fullWind = toyKinds[winding.kind].fullWind;
  return Math.min(1, smallestWind + (1 - smallestWind) * (heldSeconds / fullWind));
}

function finishWinding() {
  if (!winding) return;
  const amount = windSoFar();
  const { lane, kind } = winding;
  winding = null;
  tryLaunch(lane, kind, amount);
}

function laneAt(spot) {
  return Math.max(0, Math.min(laneCount - 1, Math.floor((spot.y - topBarHeight) / laneHeight)));
}

window.addEventListener("keydown", (event) => {
  if (event.target.tagName === "INPUT") return; // typing a room code
  const number = Number(event.key);
  if (number >= 1 && number <= toysPerFaction) chosenKind = myFaction * toysPerFaction + number - 1;
  if (event.key === "ArrowUp" || event.key === "w") chosenLane = Math.max(0, chosenLane - 1);
  if (event.key === "ArrowDown" || event.key === "s") chosenLane = Math.min(laneCount - 1, chosenLane + 1);
  if (winding) winding.lane = chosenLane; // you can change lanes while winding
  if (event.key === "m") sounds.toggle(); // M for mute
  if (event.key === "Escape" && mode !== "menu") goToMenu(); // back to the menu mid-match
  // Holding a key makes the computer "press" it again and again. event.repeat skips those.
  if ((event.key === " " || event.key === "Enter") && !event.repeat) {
    if (match.phase === "over") playAgain();
    else startWinding(chosenLane); // hold Space to wind, let go to launch
  }
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault(); // don't scroll
});

window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") finishWinding();
});

// If you click away from the game, drop the toy you were winding.
window.addEventListener("blur", () => { winding = null; });

// The canvas can be shrunk to fit a phone, so turn screen spots into game spots.
function findSpot(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height),
  };
}

canvas.addEventListener("pointerdown", (event) => {
  const spot = findSpot(event);
  // The sound and home buttons in the top bar (they're drawn in art.js).
  if (Math.hypot(spot.x - soundButton.x, spot.y - soundButton.y) < soundButton.radius + 6) {
    sounds.toggle();
    return;
  }
  if (mode !== "menu" && Math.hypot(spot.x - homeButton.x, spot.y - homeButton.y) < homeButton.radius + 6) {
    goToMenu();
    return;
  }
  if (match.phase === "over") { playAgain(); return; }
  if (spot.y >= trayTop) {
    const card = Math.floor(spot.x / (canvas.width / toysPerFaction));
    chosenKind = myFaction * toysPerFaction + Math.min(toysPerFaction - 1, card);
  } else if (spot.y >= topBarHeight) {
    chosenLane = laneAt(spot);
    startWinding(chosenLane); // hold your finger down to wind it up
  }
});

// Slide your finger up or down while winding to change lanes.
canvas.addEventListener("pointermove", (event) => {
  const spot = findSpot(event);
  if (winding && spot.y >= topBarHeight && spot.y < trayTop) {
    chosenLane = laneAt(spot);
    winding.lane = chosenLane;
  }
});

// Lifting your finger launches the toy.
window.addEventListener("pointerup", finishWinding);
window.addEventListener("pointercancel", () => { winding = null; });

// A long press on a phone can pop up a menu. We use long presses, so stop that.
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

function playAgain() {
  if (mode === "computer" || mode === "host") startMatch();
  else if (mode === "guest") net.askToPlayAgain();
}

function startMatch() {
  match = newMatch();
  computerTimer = computerThinkTime;
}

// Back to the menu from the middle of a match (the in-game home button, or Escape).
// Leaves any online room first, so the room code is free to join again right after.
async function goToMenu() {
  winding = null;
  if (net.room) {
    await net.room.leave();
    net.room = null;
    net.friendHere = false;
    net.friendPeerId = "";
    net.roomCode = "";
    net.locked = false;
  }
  mode = "menu";
  startMatch();
  showMenu();
  showMenuMain(); // back to the top screen, not whichever setup/guide view was open before
  showNetStatus();
}

// ===== DEMO: toys march around behind the menu, just for show =====
let demoTimer = 0;

function demoMove(seconds) {
  demoTimer -= seconds;
  if (demoTimer > 0) return;
  demoTimer = 0.5 + Math.random();
  const side = Math.random() < 0.5 ? 0 : 1;
  const kind = Math.floor(Math.random() * toyKinds.length);
  const lane = Math.floor(Math.random() * laneCount);
  launchToy(side, kind, lane, 0.5 + Math.random() * 0.5);
  if (match.phase === "over") startMatch();
}

// ===== ONLINE PLAY with Trystero =====
// The host runs the real game and sends a "snapshot" (a picture in numbers)
// to the guest many times a second. The guest only sends "launch this toy".
const net = {
  room: null,
  roomCode: "",
  myPeerId: "",
  friendPeerId: "",
  friendHere: false,
  ping: "-",
  snapshotsThisSecond: 0,
  snapshotsPerSecond: 0,
  sendSnapshot: null,
  sendCommandAction: null,
  sendAgain: null,

  async join(code, password) {
    this.roomCode = code;
    // identity "none" gives every tab its own player, so two tabs on one computer can play.
    const settings = { appId: "game-workshop/windup-clash", identity: "none", maxUsers: 2 };
    // A password scrambles the "where are you?" messages, so only players
    // who know it can find this room. Blank means no password.
    if (password) settings.password = password;
    this.locked = Boolean(password);
    this.room = window.joinRoom(settings, "room-" + code);
    const self = await this.room.getSelf();
    this.myPeerId = self.peerId;

    const snapshot = this.room.makeAction("snap");
    const command = this.room.makeAction("cmd");
    const again = this.room.makeAction("again");
    this.sendSnapshot = snapshot.send;
    this.sendCommandAction = command.send;
    this.sendAgain = again.send;

    snapshot.onMessage((data) => this.receiveSnapshot(data));
    command.onMessage((data) => {
      if (mode === "host") launchToy(1, data.kind, data.lane, data.wind);
    });
    again.onMessage(() => { if (mode === "host" && match.phase === "over") startMatch(); });

    this.room.onPeerJoin(({ peerId }) => this.friendJoined(peerId));
    this.room.onPeerLeave(() => this.friendLeft());
    this.room.onError((error) => {
      if (error.code === "room-full") showMenu("That room already has two players. Try another code.");
    });

    // Until a friend shows up, wait as the host on the blue side.
    mode = "host";
    mySide = 0;
    startMatch();
  },

  friendJoined(peerId) {
    this.friendPeerId = peerId;
    this.friendHere = true;
    // Both computers do the same comparison, so they always agree who is host.
    if (this.myPeerId < peerId) {
      mode = "host"; mySide = 0;
    } else {
      mode = "guest"; mySide = 1;
    }
    startMatch();
  },

  friendLeft() {
    this.friendHere = false;
    this.friendPeerId = "";
    mode = "host"; mySide = 0; // go back to waiting
    startMatch();
  },

  sendCommand(command) {
    if (this.sendCommandAction) this.sendCommandAction(command);
  },

  askToPlayAgain() {
    if (this.sendAgain) this.sendAgain(1);
  },

  // Squash the match into small arrays so each message is tiny.
  makeSnapshot() {
    return {
      p: match.phase === "over" ? 1 : 0,
      w: match.winner,
      sc: match.score,
      ap: match.armyPoints,
      ar: match.armyRegen.map((n) => Math.round(n * 100) / 100),
      t: match.toys.map((t) => [t.id, t.kind, t.side, t.lane, Math.round(t.x),
        Math.round(t.health * 10) / 10, Math.round(t.wind * 10) / 10, Math.round(t.down * 10) / 10,
        Math.round(t.maxHealth * 10) / 10, Math.round(t.maxWind * 10) / 10, Math.round(t.visualScale * 100) / 100]),
      po: match.pops.map((p) => [p.id, p.text, Math.round(p.x), Math.round(p.y), Math.round(p.age * 100) / 100]),
    };
  },

  receiveSnapshot(data) {
    if (mode !== "guest") return;
    this.snapshotsThisSecond += 1;
    // Remember where each toy was drawn, so it can glide instead of jump.
    const oldX = {};
    for (const toy of match.toys) oldX[toy.id] = toy.x;
    match.phase = data.p ? "over" : "playing";
    match.winner = data.w;
    match.score = data.sc;
    match.armyPoints = data.ap;
    match.armyRegen = data.ar;
    match.toys = data.t.map(([id, kind, side, lane, x, health, wind, down, maxHealth, maxWind, visualScale]) => ({
      id, kind, side, lane, targetX: x, x: id in oldX ? oldX[id] : x, health, wind, down,
      maxHealth, maxWind, visualScale, // a Fusion Core's caps and size grow, so the guest needs these too
    }));
    match.pops = data.po.map(([id, text, x, y, age]) => ({ id, text, x, y, age }));
  },

  // The guest slides each toy toward where the host says it is.
  smoothToys(seconds) {
    const blend = Math.min(1, seconds * 12);
    for (const toy of match.toys) toy.x += (toy.targetX - toy.x) * blend;
    for (const pop of match.pops) pop.age += seconds;
  },
};

// Every so often: send snapshots, measure ping, update the status line.
setInterval(() => {
  if (mode === "host" && net.friendHere) net.sendSnapshot(net.makeSnapshot());
}, 1000 / sendsPerSecond);

setInterval(async () => {
  net.snapshotsPerSecond = net.snapshotsThisSecond;
  net.snapshotsThisSecond = 0;
  if (net.room && net.friendPeerId) {
    try { net.ping = Math.round(await net.room.ping(net.friendPeerId)) + " ms"; } catch { net.ping = "?"; }
  }
  showNetStatus();
}, 1000);

function showNetStatus() {
  const line = document.getElementById("net");
  if (window.trysteroStatus === "failed") { line.textContent = "Online: couldn't load Trystero (no internet?)"; return; }
  if (!window.trysteroStatus) { line.textContent = "Online: loading…"; return; }
  if (!net.room) { line.textContent = "Online: ready"; return; }
  const who = mode === "guest" ? "guest (Red)" : "host (Blue)";
  const friend = net.friendHere ? "friend connected" : "waiting for friend";
  const snaps = mode === "guest" ? " · updates/sec: " + net.snapshotsPerSecond : "";
  const lock = net.locked ? " 🔒" : "";
  line.textContent = "Room " + net.roomCode + lock + " · " + friend + " · you are " + who + " · ping: " + net.ping + snaps;
}

// ===== MENU =====
const menu = document.getElementById("menu");
const roomInput = document.getElementById("roomCode");

function randomRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

// A link like index.html?room=ABCD fills in the code for your friend.
roomInput.value = new URLSearchParams(location.search).get("room") || randomRoomCode();

function showMenu(message) {
  menu.classList.remove("hidden");
  document.getElementById("menuMessage").textContent = message || "";
}

// Fill the whole phone screen and turn sideways. Browsers only allow this
// right after a tap, so the Play buttons call it. iPhones can't do it, and that's OK:
// the page is already sized to fill the screen.
function goFullScreen() {
  const page = document.documentElement;
  if (document.fullscreenElement || !page.requestFullscreen) return;
  page.requestFullscreen()
    .then(() => { if (screen.orientation && screen.orientation.lock) return screen.orientation.lock("landscape"); })
    .catch(() => {}); // if the phone says no, just keep playing
}

// Faction picker: pick which 5 toys show up in your tray.
const factionButtonIds = ["factionClockwork", "factionSpringwood", "factionOoze"];
const factionNames = ["⚙️ Clockwork Collection", "🐛 Springwood Swarm", "🟢 The Ooze"];
const factionBlurbs = [
  "Balanced, reliable, defensive: steady toys that hold a lane and outlast.",
  "Aggressive, mobile, swarming: fast bugs that pressure every lane.",
  "Setup and fusion: weak alone, but feed Droplets into a Fusion Core to grow it into something much bigger.",
];

function pickFaction(faction) {
  myFaction = faction;
  chosenKind = myFaction * toysPerFaction;
  factionButtonIds.forEach((id, i) => document.getElementById(id).classList.toggle("picked", i === faction));
  document.getElementById("factionBlurb").textContent = factionBlurbs[faction];
}
factionButtonIds.forEach((id, i) => document.getElementById(id).addEventListener("click", () => pickFaction(i)));

// Computer-faction picker (setup screen, "Play the computer" only).
const compFactionButtonIds = ["compFactionClockwork", "compFactionSpringwood", "compFactionOoze"];

function pickComputerFaction(faction) {
  computerFaction = faction;
  compFactionButtonIds.forEach((id, i) => document.getElementById(id).classList.toggle("picked", i === faction));
  document.getElementById("compFactionBlurb").textContent = factionBlurbs[faction];
}
compFactionButtonIds.forEach((id, i) => document.getElementById(id).addEventListener("click", () => pickComputerFaction(i)));

// AI strategy picker (setup screen, "Play the computer" only).
const aiStrategyButtonIds = { balanced: "aiBalancedButton", rush: "aiRushButton" };
const aiStrategyBlurbs = {
  balanced: "Picks all sorts of its toys, sometimes saving up army points for a pricier one.",
  rush: "Always sends its cheapest, fastest toy the instant it can afford one — nothing fancier.",
};

function pickAiStrategy(strategy) {
  aiStrategy = strategy;
  for (const key in aiStrategyButtonIds) {
    document.getElementById(aiStrategyButtonIds[key]).classList.toggle("picked", key === strategy);
  }
  document.getElementById("aiBlurb").textContent = aiStrategyBlurbs[strategy];
}
for (const key in aiStrategyButtonIds) {
  document.getElementById(aiStrategyButtonIds[key]).addEventListener("click", () => pickAiStrategy(key));
}

// ===== TOY GUIDE: one card per faction, with its strategy and each toy's trick =====
function buildGuide() {
  const content = document.getElementById("guideContent");
  content.innerHTML = factionNames.map((name, faction) => {
    const toys = toyKinds.filter((kind) => kind.faction === faction);
    const list = toys.map((kind) => `<li><b>${kind.name}:</b> ${kind.tip}</li>`).join("");
    return `<div class="faction-card"><h2>${name}</h2><p class="blurb">${factionBlurbs[faction]}</p><ul>${list}</ul></div>`;
  }).join("");
}

function showMenuMain() {
  document.getElementById("guideView").classList.add("hidden");
  document.getElementById("setupView").classList.add("hidden");
  document.getElementById("menuMain").classList.remove("hidden");
}

document.getElementById("guideButton").addEventListener("click", () => {
  buildGuide();
  document.getElementById("menuMain").classList.add("hidden");
  document.getElementById("guideView").classList.remove("hidden");
});
document.getElementById("guideCloseButton").addEventListener("click", showMenuMain);

// ===== MATCH SETUP SCREEN: used for both "Play the computer" and "Play a friend" =====
// setupMode says which one, so the Start button knows what to do and the
// computer-only/friend-only sections know which half of themselves to show.
let setupMode = "computer";

function openSetup(forFriend) {
  goFullScreen();
  setupMode = forFriend ? "friend" : "computer";
  document.getElementById("setupTitle").textContent = forFriend ? "🌐 Play a friend" : "🤖 Play the computer";
  document.getElementById("setupComputerOnly").classList.toggle("hidden", forFriend);
  document.getElementById("setupFriendOnly").classList.toggle("hidden", !forFriend);
  document.getElementById("setupStartButton").textContent = forFriend ? "🌐 Play a friend" : "▶️ Start match";
  document.getElementById("menuMessage").textContent = "";
  document.getElementById("menuMain").classList.add("hidden");
  document.getElementById("setupView").classList.remove("hidden");
}
document.getElementById("modeComputerButton").addEventListener("click", () => openSetup(false));
document.getElementById("modeFriendButton").addEventListener("click", () => openSetup(true));
document.getElementById("setupBackButton").addEventListener("click", showMenuMain);

document.getElementById("setupStartButton").addEventListener("click", async () => {
  if (setupMode === "computer") {
    mode = "computer";
    mySide = 0;
    startMatch();
    menu.classList.add("hidden");
    return;
  }

  const code = roomInput.value.trim().toUpperCase();
  if (!code) { showMenu("Type a room code first."); return; }
  if (window.trysteroStatus !== "ready") {
    showMenu(window.trysteroStatus === "failed" ? "Online play needs the internet." : "Still loading, try again in a second.");
    return;
  }
  if (net.room) { showMenu("Already in room " + net.roomCode + ". Refresh to change rooms."); return; }
  menu.classList.add("hidden");
  await net.join(code, document.getElementById("roomPassword").value);
});

window.addEventListener("trystero-loaded", showNetStatus);

// ===== GAME LOOP: update and draw, over and over =====
let lastTime = performance.now();

function gameLoop(now) {
  // Using real time keeps the speed the same on fast and slow computers.
  const seconds = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (mode === "menu") { demoMove(seconds); updateMatch(seconds); }
  if (mode === "computer") { computerMove(seconds); updateMatch(seconds); }
  if (mode === "host" && net.friendHere) updateMatch(seconds);
  if (mode === "guest") net.smoothToys(seconds);
  // Line up the next frame before drawing, so one bad frame can't freeze the game forever.
  requestAnimationFrame(gameLoop);
  draw();
}
requestAnimationFrame(gameLoop);
