// ===== FIGHTING: hits, wobble, stumbles and getting back up =====
// Every bonk in the game, from a punch to a flying barrel, goes through giveImpact.

function updateTimers(world, f, seconds) {
  const down = f.down, stun = f.stun;
  for (const name of ["stun", "stunGuard", "down", "safe", "hitWait", "dashWait", "dodge", "bumpWait"]) {
    f[name] = Math.max(0, f[name] - seconds);
  }
  if (stun > 0 && f.stun === 0) f.stunGuard = combat.stunBreak;
  if (down > 0 && f.down === 0) {
    f.wobble = Math.min(f.wobble, combat.wobbleAfterKnockdown);
    f.safe = combat.safeAfterKnockdown;
    tell(world, "GotUp", { who: f.id, x: f.x, y: f.y });
  }
  f.sinceHit += seconds;
  if (f.sinceHit > combat.recoverDelay) f.wobble = Math.max(0, f.wobble - combat.recoverPerSecond * seconds);
  if (f.out > 0) {
    f.out -= seconds;
    if (f.out <= 0) respawn(world, f);
  }
}

// How hard a push really is: more wobble means a bigger push.
function pushStrength(push, wobble) {
  return push * (1 + combat.wobbleBoost * Math.pow(wobble / 100, 1.5));
}

// impact: { source, target, dirX, dirY, push, wobble, lift, kind }
function giveImpact(world, impact) {
  const f = impact.target;
  if (world.quiet || !isActive(f)) return false;
  if (f.dodge > 0) {
    tell(world, "Dodged", { who: f.id, x: f.x, y: f.y });
    return false;
  }
  const soft = f.down > 0 || f.safe > 0; // just fell over or just got up: hits do much less
  f.wobble = Math.min(100, f.wobble + impact.wobble * f.modeWobble * (soft ? 0.3 : 1));
  f.sinceHit = 0;
  const strength = Math.min(movement.topKnockSpeed, pushStrength(impact.push, f.wobble) * (soft ? 0.5 : 1));
  const far = Math.hypot(impact.dirX, impact.dirY) || 1;
  f.knockX += impact.dirX / far * strength;
  f.knockY += impact.dirY / far * strength;
  const speed = Math.hypot(f.knockX, f.knockY);
  if (speed > movement.topKnockSpeed) {
    f.knockX *= movement.topKnockSpeed / speed;
    f.knockY *= movement.topKnockSpeed / speed;
  }

  const strong = strength >= combat.strongPush;
  const reaction = pickReaction(f, strong, soft);
  if (reaction === "knockdown") {
    f.down = combat.knockdownSeconds;
    f.liftSpeed = Math.max(f.liftSpeed, 300);
  } else if (reaction === "stumble" || reaction === "flinch") {
    f.stun = reaction === "stumble" ? combat.stumbleSeconds : combat.flinchSeconds;
  }
  if (reaction !== "none") { f.windup = 0; f.swing = 0; f.dash = 0; }
  if (impact.lift && !soft) f.liftSpeed = Math.max(f.liftSpeed, impact.lift);
  tell(world, "Impact", {
    who: f.id, by: impact.source ? impact.source.id : 0, x: f.x, y: f.y,
    size: Math.round(strength), reaction, kind: impact.kind, wobble: Math.round(f.wobble),
  });
  if (reaction === "knockdown") tell(world, "Knockdown", { who: f.id, x: f.x, y: f.y });
  if (f.holding && (reaction === "knockdown" || (strong && f.wobble >= combat.unsteady))) {
    dropItem(world, f, impact.dirX / far, impact.dirY / far);
  }
  return true;
}

function pickReaction(f, strong, soft) {
  if (soft) return "none";
  if (strong && f.wobble >= combat.tippy) return "knockdown";
  if (f.stun > 0 || f.stunGuard > 0) return "none"; // no endless stuns!
  return strong ? "stumble" : "flinch";
}

// ----- The basic hit -----
function startHit(world, f) {
  if (f.hitWait > 0) return;
  const target = aimTarget(world, f, aimHelp.hitRange, aimHelp.hitAngle);
  if (target) f.face = Math.atan2(target.y - f.y, target.x - f.x);
  f.windup = combat.hitWindup;
  f.hitWait = combat.hitCooldown;
  f.alreadyHit = [];
  tell(world, "Swing", { who: f.id, x: f.x, y: f.y });
}

function updateHit(world, f, seconds) {
  if (f.windup > 0) {
    f.windup -= seconds;
    if (f.windup > 0) return;
    f.windup = 0;
    f.swing = combat.hitSeconds;
    f.knockX += Math.cos(f.face) * combat.hitLunge;
    f.knockY += Math.sin(f.face) * combat.hitLunge;
  }
  if (f.swing <= 0) return;
  f.swing = Math.max(0, f.swing - seconds);
  for (const other of world.fighters) {
    if (!isHostile(f, other) || f.alreadyHit.includes(other.id) || !canReach(f, other)) continue;
    f.alreadyHit.push(other.id); // one swing can only hit someone once
    giveImpact(world, {
      source: f, target: other, dirX: other.x - f.x, dirY: other.y - f.y, kind: "hit", ...combat.hit,
    });
  }
}

function canReach(f, other) {
  const far = Math.hypot(other.x - f.x, other.y - f.y);
  if (far > f.radius + other.radius + combat.hitReach || Math.abs(f.z - other.z) > 60) return false;
  return Math.abs(angleBetween(f.face, Math.atan2(other.y - f.y, other.x - f.x))) < combat.hitAngle;
}

// The best enemy in front of you, or nothing. It never picks somebody behind you.
function aimTarget(world, f, range, angle) {
  let best = null, bestScore = Infinity;
  for (const other of world.fighters) {
    if (!isHostile(f, other)) continue;
    const far = Math.hypot(other.x - f.x, other.y - f.y);
    const turn = Math.abs(angleBetween(f.face, Math.atan2(other.y - f.y, other.x - f.x)));
    if (far > range || turn > angle) continue;
    const score = far + turn * 80;
    if (score < bestScore) { best = other; bestScore = score; }
  }
  return best;
}

function ramHit(world, thing, wall) {
  if (!thing.input || thing.ramWait > world.time) return false;
  if (!world.quiet) thing.ramWait = world.time + 1;
  return giveImpact(world, { source: null, target: thing, dirX: wall.dirX, dirY: wall.dirY, kind: "ram", ...combat.ram });
}

// ----- Falling in the goo: you just pop back a moment later -----
function fallOut(world, f) {
  dropItem(world, f);
  f.out = combat.respawnSeconds;
  tell(world, "FellOut", { who: f.id, x: f.x, y: f.y });
}

function respawn(world, f) {
  const { arena } = world;
  const spots = f.team >= 0 && arena.teamSpawns ? arena.teamSpawns[f.team] : arena.spawns;
  // Come back at the spot that is farthest from everyone else.
  let best = spots[0], bestFar = -1;
  for (const spot of spots) {
    const others = world.fighters.filter((o) => o !== f && isActive(o)).map((o) => Math.hypot(o.x - spot.x, o.y - spot.y));
    const nearest = Math.min(9999, ...others);
    if (nearest > bestFar) { best = spot; bestFar = nearest; }
  }
  Object.assign(f, {
    x: best.x, y: best.y, oldX: best.x, oldY: best.y, z: 0, oldZ: 0, liftSpeed: 0, out: 0,
    walkX: 0, walkY: 0, knockX: 0, knockY: 0, wobble: 0, stun: 0, down: 0, dash: 0, windup: 0, swing: 0,
    safe: combat.safeAfterRespawn,
  });
  tell(world, "Respawned", { who: f.id, x: f.x, y: f.y });
}
