// ===== FIGHTING: hits, wobble, stumbles and getting back up =====
// Every bonk in the game, from a punch to a whirlwind, goes through giveImpact.
// A hit moves people around. It never counts toward a knockout.
// How weapons swing and shoot is in powers.js.

function updateTimers(world, f, seconds) {
  const down = f.down, stun = f.stun;
  for (const name of ["stun", "stunGuard", "down", "safe", "hitWait", "powerWait", "chargeWait", "dashWait", "dodge", "bumpWait", "toppleGuard"]) {
    f[name] = Math.max(0, f[name] - seconds);
  }
  if (stun > 0 && f.stun === 0) f.stunGuard = combat.stunBreak;
  if (down > 0 && f.down === 0) {
    f.wobble = Math.min(f.wobble, combat.wobbleAfterKnockdown);
    f.safe = combat.safeAfterKnockdown;
    f.toppleGuard = combat.toppleGuard;
    tell(world, "GotUp", { who: f.id, x: f.x, y: f.y });
  }
  updateGearTimers(world, f, seconds);
  f.sinceHit += seconds;
  if (f.sinceHit > combat.recoverDelay) f.wobble = Math.max(0, f.wobble - combat.recoverPerSecond * gearStat(f, "fade") * seconds);
  if (f.out > 0) {
    f.out -= seconds;
    if (f.out <= 0) respawn(world, f);
  }
}

// How hard a push really is: more wobble means a bigger push.
function pushStrength(push, wobble) {
  return push * (1 + combat.wobbleBoost * Math.pow(wobble / 100, 1.5));
}

// impact: { source, target, dirX, dirY, push, wobble, lift, kind, most, topple, from }
function giveImpact(world, impact) {
  const f = impact.target;
  if (world.quiet || !isActive(f)) return false;
  if (f.dodge > 0) {
    tell(world, "Dodged", { who: f.id, x: f.x, y: f.y });
    return false;
  }
  const soft = f.down > 0 || f.safe > 0; // just fell over or just got up: hits do much less
  const guard = guardFor(world, f, impact);
  f.wobble = Math.min(100, f.wobble + impact.wobble * f.modeWobble * guard.wobble * (soft ? 0.3 : 1));
  f.sinceHit = 0;
  const strength = Math.min(movement.topKnockSpeed, pushStrength(impact.push, f.wobble) * gearStat(f, "push", guard.push) * (soft ? 0.5 : 1));
  const size = Math.hypot(impact.dirX, impact.dirY) || 1, dirX = impact.dirX / size, dirY = impact.dirY / size;
  const slide = Math.min(strength, impact.most === undefined ? Infinity : impact.most); // a pull stops before you collide
  f.knockX += dirX * slide;
  f.knockY += dirY * slide;
  const speed = Math.hypot(f.knockX, f.knockY);
  if (speed > movement.topKnockSpeed) {
    f.knockX *= movement.topKnockSpeed / speed;
    f.knockY *= movement.topKnockSpeed / speed;
  }
  if (impact.most === undefined) recoilOffWall(world, impact, dirX, dirY, strength);

  const strong = strength >= combat.strongPush && !soft;
  const reaction = pickReaction(f, strong, soft, impact.topple);
  if (reaction === "knockdown") {
    f.down = combat.knockdownSeconds;
    f.liftSpeed = Math.max(f.liftSpeed, 300);
  } else if (reaction !== "none") {
    f.stun = reaction === "stumble" ? combat.stumbleSeconds : combat.flinchSeconds;
  }
  if (strong) interrupt(world, f); // little hits don't stop what you're doing
  if (impact.lift && !soft) f.liftSpeed = Math.max(f.liftSpeed, impact.lift);
  tell(world, "Impact", {
    who: f.id, by: impact.source ? impact.source.id : 0, x: f.x, y: f.y,
    size: Math.round(strength), reaction, kind: impact.kind, wobble: Math.round(f.wobble),
  });
  if (reaction === "knockdown") tell(world, "Knockdown", { who: f.id, x: f.x, y: f.y });
  if (f.holding && (reaction === "knockdown" || (strength >= combat.dropPush && f.wobble >= combat.dropWobble))) dropItem(world, f, dirX, dirY);
  return true;
}

// Only a special "topple" move can knock somebody over, never a full wobble ring by itself.
function pickReaction(f, strong, soft, topple) {
  if (soft) return "none";
  if (topple && f.wobble >= combat.toppleWobble && f.toppleGuard <= 0) return "knockdown";
  if (f.stun > 0 || f.stunGuard > 0) return "none"; // no endless stuns!
  if (strong) return "stumble";
  return isBusy(f) ? "none" : "flinch";
}

// A strong hit stops whatever you were starting. Holds and powers stay used up. A basic hit
// comes back quickly, so the person who got hit can answer before the attacker swings again.
function interrupt(world, f) {
  if (f.press) loseCharge(world, f, "hit");
  if (f.casting === "hit") f.hitWait = Math.min(f.hitWait, combat.interruptWait);
  if (f.casting) { stopMove(f); tire(f, combat.interruptRecover, f.pace); }
  f.dash = 0;
}

// If a wall stops somebody from flying back, the push has to go somewhere: into the attacker.
// So a wall can't be used to hit someone again and again without moving.
function recoilOffWall(world, { source, target }, dirX, dirY, strength) {
  if (!source || Math.hypot(source.x - target.x, source.y - target.y) > punchReach * 1.4) return;
  const room = 60; // is there a wall this close behind them?
  if (!hitsWall(world, { x: target.x + dirX * room, y: target.y + dirY * room }, target.radius)) return;
  source.knockX -= dirX * strength * combat.wallRecoil;
  source.knockY -= dirY * strength * combat.wallRecoil;
}

// ----- Aiming -----
// The best enemy in front of you, or nothing. It never picks somebody behind you.
function aimTarget(world, f, range, angle, extras = []) {
  let best = null, bestScore = Infinity;
  for (const other of [...world.fighters.filter((o) => isHostile(f, o)), ...extras]) {
    const far = Math.hypot(other.x - f.x, other.y - f.y);
    const turn = Math.abs(angleBetween(f.face, Math.atan2(other.y - f.y, other.x - f.x)));
    if (far > range || turn > angle || !canSee(world, f, other)) continue;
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
  stopMove(f);
  dropPress(f);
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
    walkX: 0, walkY: 0, knockX: 0, knockY: 0, wobble: 0, stun: 0, down: 0, dash: 0, recover: 0, boosts: [], warps: f.warps + 1,
    safe: combat.safeAfterRespawn,
  });
  tell(world, "Respawned", { who: f.id, x: f.x, y: f.y });
}
