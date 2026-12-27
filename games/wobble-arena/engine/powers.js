// ===== POWERS: how every weapon move works =====
// A move is a basic hit (ACTION) or a power (POWER). It goes: wind up, happen, recover.
// "aim" says who it can touch and "effects" says what happens to them. Weapons are made
// by mixing these pieces, so nothing in here is about one special weapon.
const punchReach = movement.radius * 2 + combat.hitReach; // 1 reach = how far a punch goes
const castNames = ["", "hit", "power"];
const aimShapes = ["none", "cone", "circle", "path"];

function checkMove(id, move) {
  if (!move || !aimShapes.includes(move.aim.shape)) throw new Error(id + " has a broken aim");
  if (!(move.cooldown >= move.windup + move.active + move.recover)) throw new Error(id + " needs a longer cooldown");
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
function startMove(world, f, what) {
  const move = weapons[f.weapon][what], wait = what === "hit" ? "hitWait" : "powerWait";
  if (!canAct(f) || f.casting || f.recover > 0 || f[wait] > 0) return false;
  if (what === "power" && powerProblem(world.mode, f)) return false;
  if (move.help) { // turn a little toward somebody in front of you
    const target = aimTarget(world, f, move.help.reach * punchReach, move.help.angle);
    if (target) f.face = Math.atan2(target.y - f.y, target.x - f.x);
  }
  f.casting = what;
  f.windup = move.windup;
  f[wait] = what === "hit" ? move.cooldown : move.cooldown * gearStat(f, "powerWait"); // even if somebody stops you
  // Remember everything now. Swapping gear later can't change a move that already began.
  f.cast = { id: ++world.castCount, owner: f, what, weapon: f.weapon, relic: f.relic, dirX: 0, dirY: 0 };
  f.alreadyHit = [];
  tell(world, what === "hit" ? "Swing" : "Power", { who: f.id, gear: f.weapon, x: f.x, y: f.y });
  return true;
}
function stopMove(f) { f.windup = 0; f.swing = 0; f.casting = ""; f.cast = null; }

function updateMove(world, f, seconds) {
  if (!f.casting) { f.recover = Math.max(0, f.recover - seconds); return; }
  const { cast } = f, move = weapons[cast.weapon][cast.what], alreadyGoing = f.windup <= 0;
  if (f.windup > 0) {
    f.windup -= seconds;
    if (f.windup > 0) return;
    f.windup = 0;
    f.swing = move.active;
    cast.dirX = Math.cos(f.face);
    cast.dirY = Math.sin(f.face);
    f.knockX += cast.dirX * (move.hop || 0);
    f.knockY += cast.dirY * (move.hop || 0);
    if (move.aim.shape === "none" || move.aim.shape === "path") doEffects(world, cast, move.effects.filter((e) => e.do !== "bonk"), null);
    if (move.aim.shape === "circle") for (const target of findTargets(world, f, f, move.aim)) doEffects(world, cast, move.effects, target);
  }
  f.swing = Math.max(0, f.swing - seconds);
  const bonks = move.effects.filter((e) => e.do === "bonk");
  if (move.aim.shape === "cone") {
    for (const other of world.fighters) if (isHostile(f, other) && canReach(world, f, other, move.aim)) hitOnce(world, f, other, bonks);
  }
  if (move.aim.shape === "path") {
    for (const other of world.fighters) {
      if (!isHostile(f, other) || Math.abs(f.z - other.z) > 60) continue;
      if (distanceToLine(other, f.oldX, f.oldY, f.x, f.y) < f.radius + other.radius) hitOnce(world, f, other, bonks);
    }
    // Zooming into a wall ends the zoom.
    if (alreadyGoing && f.dash > 0 && Math.hypot(f.x - f.oldX, f.y - f.oldY) < f.dashSpeed * seconds * 0.3) { f.dash = 0; f.swing = 0; }
  }
  if (f.casting && f.swing <= 0) {
    if (move.aim.shape === "path") { // stop zooming, so it goes as far as it says and no farther
      const speed = Math.hypot(f.walkX, f.walkY), slower = Math.min(1, movement.speed / (speed || 1));
      f.dash = 0;
      f.walkX *= slower;
      f.walkY *= slower;
    }
    stopMove(f);
    f.recover = move.recover;
  }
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
  bonk(world, cast, { wobble, push, way = "out" }, target, from) {
    const me = cast.owner, far = Math.hypot(target.x - from.x, target.y - from.y);
    if (!target.input) { if (way === "in") pullProp(target, me); return; }
    let dirX = target.x - from.x, dirY = target.y - from.y, most = Infinity;
    if (way === "forward") { dirX = cast.dirX; dirY = cast.dirY; }
    if (way === "in") { // stop just before bumping into the puller
      dirX = me.x - target.x;
      dirY = me.y - target.y;
      most = Math.max(0, Math.hypot(dirX, dirY) - me.radius - target.radius - 6) * movement.slide;
    } else if (far < 0.01) { dirX = cast.dirX; dirY = cast.dirY; }
    const landed = giveImpact(world, { source: me, target, dirX, dirY, wobble, push: push * combat.hit.push, most, kind: cast.what });
    // Relics that do something on a hit. Only basic hits count, and a boost can't start another one.
    if (landed && cast.what === "hit") doEffects(world, cast, relics[cast.relic].onHit || [], target);
  },
  boost(world, cast, effect, target) { addBoost(world, effect.to === "me" ? cast.owner : target, effect); },
  // Zoom forward, bumping into walls like any other move. It doesn't dodge or touch the DASH cooldown.
  zoom(world, cast, { reach, seconds }) {
    const me = cast.owner;
    Object.assign(me, { dash: seconds, dashSpeed: reach * punchReach / seconds, dashX: cast.dirX, dashY: cast.dirY });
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
      if (hitsWall(world, next, 12)) break;
      Object.assign(spot, next);
    }
    world.zones = world.zones.filter((z) => z.cast.owner !== me || z.effect !== effect); // only one of these each
    if (world.zones.length >= gearRules.mostZones) world.zones.shift();
    world.zones.push({ id: world.nextId++, cast, effect, ...spot, left: effect.seconds, touched: new Map() });
  },
};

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
  const touched = [...world.fighters.filter((f) => isHostile(cast.owner, f) && f.z < 70), ...(effect.props ? world.items.filter(isLooseProp) : [])]
    .filter((t) => !shot.alreadyHit.includes(t.id) && distanceToLine(t, shot.oldX, shot.oldY, shot.x, shot.y) < t.radius + effect.size)
    .sort((a, b) => Math.hypot(a.x - shot.oldX, a.y - shot.oldY) - Math.hypot(b.x - shot.oldX, b.y - shot.oldY) || a.id - b.id);
  for (const target of touched) {
    shot.alreadyHit.push(target.id);
    const dodged = target.dodge > 0;
    doEffects(world, cast, effect.effects, target, shot);
    if (!dodged) return true; // a dodged shot flies on
  }
  return shot.left <= 0;
}

function updateZones(world, seconds) {
  world.zones = world.zones.filter((zone) => {
    const { cast, effect } = zone, { owner } = cast;
    zone.left -= seconds;
    if (zone.left <= 0 || owner.gone) return false;
    if (effect.follows) { // a shield ends if its owner falls over or falls in the goo
      if (owner.down > 0 || owner.out > 0) return false;
      zone.x = owner.x;
      zone.y = owner.y;
    }
    for (const note of zone.touched.values()) note.wait -= seconds;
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
// How much does a friend's shield help? The best one counts. They never add up.
function guardFor(world, f) {
  let best = { wobble: 1, push: 1 };
  for (const { cast, effect, x, y } of world.zones) {
    if (effect.guard && effect.guard.push < best.push && isFriend(cast.owner, f) && inReach({ x, y }, f, effect.reach)) best = effect.guard;
  }
  return best;
}
