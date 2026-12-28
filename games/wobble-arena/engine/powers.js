// ===== POWERS: how every weapon move works =====
// A move is a hit (tap ACTION), a charge (hold ACTION) or a power (POWER). They all go:
//   ready -> wind up -> strike -> recover -> ready
// "aim" says who it can touch and "effects" says what happens to them. Weapons are made
// by mixing these pieces, so nothing in here is about one special weapon.
const punchReach = movement.radius * 2 + combat.hitReach; // 1 reach = how far a punch goes
const castNames = ["", "hit", "power", "charge"];
const waitNames = { hit: "hitWait", power: "powerWait", charge: "chargeWait" }; // each has its own cooldown
const aimShapes = ["none", "cone", "circle", "path", "target"];

function checkMove(id, move) {
  if (!move || !aimShapes.includes(move.aim.shape)) throw new Error(id + " has a broken aim");
  if (!(move.cooldown >= move.windup + move.active + move.recover - 0.001)) throw new Error(id + " needs a longer cooldown");
  if (!(move.pace > 0 && move.pace <= 1)) throw new Error(id + " needs a pace from 0 to 1");
  checkEffects(id, move.effects);
}
function checkEffects(id, list) {
  for (const effect of list) {
    if (!effectKinds[effect.do]) throw new Error(id + " has an unknown effect: " + effect.do);
    checkEffects(id, effect.effects || []);
  }
}

// ----- Doing a move -----
// Why can't I use my power? An empty answer means you can.
function powerProblem(mode, f) {
  if (!weapons[f.weapon].power) return "NO WEAPON";
  const kind = itemKinds[f.holdingKind];
  if (kind && kind.objective && mode.gear && mode.gear.powerWithTreasure === false) return "HANDS FULL";
  return "";
}
function moveOf(f) { return weapons[f.weapon][f.casting]; } // gear can't change in the middle of a move
// Could you start something right now?
function canCommit(f) { return canAct(f) && !isBusy(f) && f.dash <= 0; }

function startMove(world, f, what) {
  const move = weapons[f.weapon][what];
  if (!move || !canCommit(f) || f[waitNames[what]] > 0) return false;
  if (what === "power" && powerProblem(world.mode, f)) return false;
  if (what !== "charge") dropPress(f); // a charge remembers who it was aiming at
  if (move.help) { // turn a little toward somebody in front of you
    const target = aimTarget(world, f, move.help.reach * punchReach, move.help.angle);
    if (target) f.face = Math.atan2(target.y - f.y, target.x - f.x);
  }
  commitMove(f, what);
  // Remember everything now. Swapping gear later can't change a move that already began.
  f.cast = { id: ++world.castCount, owner: f, what, weapon: f.weapon, relic: f.relic, dirX: 0, dirY: 0, aimAt: f.aimAt };
  tell(world, { hit: "Swing", power: "Power", charge: "Charged" }[what], { who: f.id, gear: f.weapon, x: f.x, y: f.y });
  return true;
}

// ----- The steps of a move. Guests use these three too, to guess their own moves. -----
function commitMove(f, what) {
  const move = weapons[f.weapon][what];
  // The cooldown starts now and runs at the same time as the move. It's used up even if somebody stops you.
  Object.assign(f, { casting: what, windup: move.windup, swing: 0, pace: move.pace, alreadyHit: [], landed: false });
  f[waitNames[what]] = move.cooldown * (what === "power" ? gearStat(f, "powerWait") : 1);
}
// Gives back "strike" when the wind-up ends, "going" while it can touch people, and "end".
function stepMove(f, seconds) {
  if (!f.casting) { f.recover = Math.max(0, f.recover - seconds); return ""; }
  if (f.windup > 0) {
    f.windup = Math.max(0, f.windup - seconds);
    if (f.windup > 0) return "";
    f.swing = moveOf(f).active;
    return "strike";
  }
  f.swing = Math.max(0, f.swing - seconds);
  return f.swing > 0 ? "going" : "end";
}
function stopMove(f) { f.windup = 0; f.swing = 0; f.casting = ""; f.cast = null; f.aimAt = 0; }
function tire(f, seconds, pace) { f.recover = Math.max(f.recover, seconds); f.pace = pace; }

function updateMove(world, f, seconds) {
  const step = stepMove(f, seconds);
  if (!step) return;
  const { cast } = f, move = moveOf(f), { shape } = move.aim;
  const bonks = move.effects.filter((e) => e.do === "bonk"), others = move.effects.filter((e) => e.do !== "bonk");
  if (step === "strike") {
    cast.dirX = Math.cos(f.face);
    cast.dirY = Math.sin(f.face);
    if (shape === "circle") for (const target of findTargets(world, f, f, move.aim)) doEffects(world, cast, move.effects, target);
    else doEffects(world, cast, others, shape === "target" ? stillThere(world, f, cast, move.aim) : null);
  }
  if (shape === "cone") {
    for (const other of world.fighters) if (isHostile(f, other) && canReach(world, f, other, move.aim)) hitOnce(world, f, other, bonks);
  }
  if (shape === "path") {
    for (const other of world.fighters) {
      if (!isHostile(f, other) || Math.abs(f.z - other.z) > 60) continue;
      if (distanceToLine(other, f.oldX, f.oldY, f.x, f.y) < f.radius + other.radius) hitOnce(world, f, other, bonks);
    }
  }
  if (cast.zooming && step !== "strike" && f.dash > 0) {
    const bumped = Math.hypot(f.x - f.oldX, f.y - f.oldY) < f.dashSpeed * seconds * 0.3; // zooming into a wall ends the zoom
    const there = cast.reel && Math.hypot(cast.reel.x - f.x, cast.reel.y - f.y) <= cast.reel.radius + f.radius + cast.gap;
    if (bumped || there) { f.dash = 0; f.swing = 0; }
  }
  if (f.casting && f.swing <= 0) endMove(world, f, move);
}
function endMove(world, f, move) {
  if (f.cast.zooming) { // stop zooming, so it goes as far as it says and no farther
    const slower = f.cast.reel ? 0 : Math.min(1, movement.speed / (Math.hypot(f.walkX, f.walkY) || 1));
    f.dash = 0;
    f.walkX *= slower;
    f.walkY *= slower;
  }
  const missed = ["cone", "path", "circle"].includes(move.aim.shape) && !f.landed;
  if (missed) tell(world, "Missed", { who: f.id, x: f.x, y: f.y });
  stopMove(f);
  tire(f, move.recover + (missed ? move.miss || combat.missRecover : 0), move.pace);
}
function hitOnce(world, f, other, effects) {
  if (!f.cast || f.alreadyHit.includes(other.id)) return;
  f.alreadyHit.push(other.id); // one move can only hit someone once
  doEffects(world, f.cast, effects, other);
}

// ----- Finding targets -----
function canSee(world, a, b) { return !world.walls.some((wall) => lineHitsBox(a.x, a.y, b.x, b.y, wall, 0)); }
function inReach(a, other, reach) { return Math.hypot(other.x - a.x, other.y - a.y) - other.radius + movement.radius <= reach * punchReach; }

function canReach(world, f, other, { reach, angle }) {
  if (!inReach(f, other, reach) || Math.abs(f.z - other.z) > 60) return false;
  return Math.abs(angleBetween(f.face, Math.atan2(other.y - f.y, other.x - f.x))) < angle && canSee(world, f, other);
}
// Crates and barrels nobody is using. Never gear, and never a mode's treasure.
function isLooseProp(item) {
  const kind = itemKinds[item.kind];
  return item.state === "idle" && item.away <= 0 && !kind.objective && item.kind !== "gear";
}
// Who a "target" move is pointing at: an enemy, or something heavy to grapple onto.
function pickTarget(world, f, { reach, angle, heavy }) {
  const things = heavy ? world.items.filter((i) => isLooseProp(i) && itemKinds[i.kind].heavy) : [];
  return aimTarget(world, f, reach * punchReach, angle, things);
}
// A target can walk away while you wind up. Then the move fizzles.
function stillThere(world, f, cast, { reach }) {
  const target = world.fighters.find((o) => o.id === cast.aimAt && isHostile(f, o)) || world.items.find((i) => i.id === cast.aimAt && isLooseProp(i));
  return target && Math.hypot(target.x - f.x, target.y - f.y) <= reach * punchReach && canSee(world, f, target) ? target : null;
}
// Everybody in a circle, closest first. The oldest id wins a tie, so it's always the same answer.
function findTargets(world, f, middle, { reach, props = false, most = 99 }) {
  const list = world.fighters.filter((o) => isHostile(f, o) && o.z < 60);
  if (props) list.push(...world.items.filter(isLooseProp));
  const far = (t) => Math.hypot(t.x - middle.x, t.y - middle.y);
  return list.filter((t) => inReach(middle, t, reach) && canSee(world, middle, t))
    .sort((a, b) => far(a) - far(b) || a.id - b.id).slice(0, most);
}

// ----- What can happen -----
// cast: who did it, with which weapon. from: where the push comes from (a shot or a whirlwind).
function doEffects(world, cast, effects, target, from = cast.owner) {
  for (const effect of effects) effectKinds[effect.do](world, cast, effect, target, from);
}
const effectKinds = {
  // The normal bonk. push 1 = a punch. way: out, in (a pull) or forward.
  bonk(world, cast, { wobble, push, way = "out", topple }, target, from) {
    const me = cast.owner, far = Math.hypot(target.x - from.x, target.y - from.y);
    if (!target.input) { if (way === "in") pullProp(target, me); return; }
    let dirX = target.x - from.x, dirY = target.y - from.y, most;
    if (way === "forward") { dirX = cast.dirX; dirY = cast.dirY; }
    if (way === "in") { // stop just before bumping into the puller
      dirX = me.x - target.x;
      dirY = me.y - target.y;
      most = Math.max(0, Math.hypot(dirX, dirY) - me.radius - target.radius - 6) * movement.slide;
    } else if (far < 0.01) { dirX = cast.dirX; dirY = cast.dirY; }
    const landed = giveImpact(world, { source: me, target, dirX, dirY, wobble, push: push * combat.hit.push, most, topple, from, kind: cast.what });
    if (!landed) return;
    me.landed = true;
    const { recoil } = weapons[cast.weapon][cast.what];
    if (recoil && from === me) { // you bounce back a little from your own hit
      me.knockX -= cast.dirX * recoil;
      me.knockY -= cast.dirY * recoil;
    }
    // Relics that do something on a hit. Only basic hits count, and a boost can't start another one.
    if (cast.what === "hit") doEffects(world, cast, relics[cast.relic].onHit || [], target);
  },
  boost(world, cast, effect, target) { addBoost(world, effect.to === "me" ? cast.owner : target, effect); },
  // Zoom forward, bumping into walls like any other move. It doesn't dodge or touch the DASH cooldown.
  zoom(world, cast, { reach, seconds }) {
    const me = cast.owner;
    cast.zooming = true;
    Object.assign(me, { dash: seconds, dashSpeed: reach * punchReach / seconds, dashX: cast.dirX, dashY: cast.dirY });
  },
  // Pull yourself to a person or a barrel. It stops before touching them, and doesn't hit them.
  reel(world, cast, { speed, gap }, target) {
    const me = cast.owner, far = target ? Math.hypot(target.x - me.x, target.y - me.y) : 0;
    const zoom = far - me.radius - (target ? target.radius : 0) - gap;
    if (zoom <= 0) { fizzle(world, cast); return; }
    Object.assign(cast, { zooming: true, reel: target, gap });
    Object.assign(me, { dash: zoom / speed, swing: zoom / speed, dashSpeed: speed, dashX: (target.x - me.x) / far, dashY: (target.y - me.y) / far });
  },
  // Pop to the spot behind somebody, if there's really room there.
  step(world, cast, { gap }, target) {
    const me = cast.owner, spot = target && spotBehind(world, me, target, gap);
    if (!spot) { fizzle(world, cast); return; }
    tell(world, "Stepped", { who: me.id, x: me.x, y: me.y, toX: spot.x, toY: spot.y });
    Object.assign(me, { ...spot, oldX: spot.x, oldY: spot.y, walkX: 0, walkY: 0, knockX: 0, knockY: 0, face: target.face, warps: me.warps + 1 });
  },
  shoot(world, cast, effect) {
    if (world.shots.length >= gearRules.mostShots) world.shots.shift();
    const { x, y, team } = cast.owner;
    world.shots.push({ id: world.nextId++, cast, effect, x, y, oldX: x, oldY: y, team, left: effect.reach * punchReach, alreadyHit: [] });
    tell(world, "Shot", { who: cast.owner.id, gear: cast.weapon, x, y });
  },
  zone(world, cast, effect) {
    const me = cast.owner, step = 10, spot = { x: me.x, y: me.y };
    // Slide it forward until it's far enough or something is in the way.
    for (let gone = 0; gone < (effect.ahead || 0) * punchReach; gone += step) {
      const next = { x: spot.x + cast.dirX * step, y: spot.y + cast.dirY * step };
      if (hitsWall(world, next, 12) || (effect.trap && inGoo(world, next, 12))) break;
      Object.assign(spot, next);
    }
    world.zones = world.zones.filter((z) => z.cast.owner !== me || z.effect !== effect); // only one of these each
    if (world.zones.length >= gearRules.mostZones) world.zones.shift();
    world.zones.push({ id: world.nextId++, cast, effect, ...spot, left: effect.seconds, age: 0, touched: new Map() });
  },
};

function fizzle(world, cast) { tell(world, "Fizzle", { who: cast.owner.id, x: cast.owner.x, y: cast.owner.y }); }

// Where Shadow Step lands, or nothing if a wall, goo or a person is in the way.
function spotBehind(world, me, target, gap) {
  const far = target.radius + me.radius + gap;
  const spot = { x: target.x - Math.cos(target.face) * far, y: target.y - Math.sin(target.face) * far };
  if (hitsWall(world, spot, me.radius) || inGoo(world, spot, me.radius)) return null;
  if (world.walls.some((wall) => lineHitsBox(me.x, me.y, spot.x, spot.y, wall, 8))) return null; // no popping past walls or gates
  if (world.fighters.some((o) => o !== me && isActive(o) && Math.hypot(o.x - spot.x, o.y - spot.y) < o.radius + me.radius)) return null;
  return spot;
}
function inGoo(world, spot, size) {
  return world.arena.pits.some((p) => Math.hypot(spot.x - keepBetween(spot.x, p.x, p.x + p.w), spot.y - keepBetween(spot.y, p.y, p.y + p.h)) < size);
}

// A crate slides toward you. You still have to pick it up yourself.
function pullProp(item, me) {
  const dx = me.x - item.x, dy = me.y - item.y, far = Math.hypot(dx, dy) || 1;
  const speed = keepBetween((far - me.radius - item.radius - 6) * 5, 0, 900); // 5 = how fast things on the ground slow down
  Object.assign(item, { state: "flying", thrower: -1, knockX: dx / far * speed, knockY: dy / far * speed });
}

// ----- Shots and zones -----
function hitsWall(world, spot, size) {
  if (spot.x < size || spot.y < size || spot.x > world.arena.width - size || spot.y > world.arena.height - size) return true;
  return world.walls.some((w) => Math.hypot(spot.x - keepBetween(spot.x, w.x, w.x + w.w), spot.y - keepBetween(spot.y, w.y, w.y + w.h)) < size);
}
function updateShots(world, seconds) {
  world.shots = world.shots.filter((shot) => !moveShot(world, shot, seconds));
}
// Gives back true when the shot is finished.
function moveShot(world, shot, seconds) {
  const { cast, effect } = shot, step = Math.min(shot.left, effect.speed * seconds);
  shot.oldX = shot.x;
  shot.oldY = shot.y;
  shot.x += cast.dirX * step;
  shot.y += cast.dirY * step;
  shot.left -= step;
  if (hitsWall(world, shot, effect.size / 2)) { tell(world, "ShotGone", { x: shot.oldX, y: shot.oldY }); return true; }
  const touched = [...world.fighters.filter((f) => isHostile(cast.owner, f) && f.z < (effect.height || 70)), ...(effect.props ? world.items.filter(isLooseProp) : [])]
    .filter((t) => !shot.alreadyHit.includes(t.id) && distanceToLine(t, shot.oldX, shot.oldY, shot.x, shot.y) < t.radius + effect.size)
    .sort((a, b) => Math.hypot(a.x - shot.oldX, a.y - shot.oldY) - Math.hypot(b.x - shot.oldX, b.y - shot.oldY) || a.id - b.id);
  for (const target of touched) {
    shot.alreadyHit.push(target.id);
    const dodged = target.dodge > 0;
    doEffects(world, cast, effect.effects, target, shot);
    if (!dodged && !effect.through) return true; // a dodged shot flies on
  }
  return shot.left <= 0;
}

function updateZones(world, seconds) {
  world.zones = world.zones.filter((zone) => {
    const { cast, effect } = zone, { owner } = cast;
    zone.left -= seconds;
    zone.age += seconds;
    if (zone.left <= 0 || owner.gone) return false;
    if (effect.follows) { // a shield ends if its owner falls over or falls in the goo
      if (owner.down > 0 || owner.out > 0) return false;
      zone.x = owner.x;
      zone.y = owner.y;
    }
    for (const note of zone.touched.values()) note.wait -= seconds;
    if (effect.trap) { // goes off once, for the first person who steps in
      const target = zone.age >= effect.arm && findTargets(world, owner, zone, { reach: effect.reach }).find((t) => t.dodge <= 0);
      if (!target) return true;
      doEffects(world, cast, effect.effects, target, zone);
      tell(world, "Sprung", { who: target.id, x: zone.x, y: zone.y });
      return false;
    }
    if (effect.effects) {
      for (const target of findTargets(world, owner, zone, { reach: effect.reach })) {
        const note = zone.touched.get(target.id) || { wait: 0, times: 0 };
        if (note.wait > 0 || note.times >= effect.most) continue;
        zone.touched.set(target.id, { wait: effect.every, times: note.times + 1 });
        doEffects(world, cast, effect.effects, target, zone);
      }
    }
    return true;
  });
}
// How much does a shield help? The best one counts. They never add up.
function guardFor(world, f, impact) {
  let best = { wobble: 1, push: 1 };
  for (const { cast, effect, x, y } of world.zones) {
    if (effect.guard && effect.guard.push < best.push && isFriend(cast.owner, f) && inReach({ x, y }, f, effect.reach)) best = effect.guard;
  }
  // Some hold moves block, but only from the front and only while you hold.
  const guard = f.press && isReallyCharging(f) && chargeOf(f).guard;
  if (guard && guard.push < best.push) {
    const toX = impact.from ? impact.from.x - f.x : -impact.dirX, toY = impact.from ? impact.from.y - f.y : -impact.dirY;
    if (Math.abs(angleBetween(f.face, Math.atan2(toY, toX))) <= guard.angle) best = guard;
  }
  return best;
}
