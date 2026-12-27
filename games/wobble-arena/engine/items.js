// ===== ITEMS: crates, barrels and the things game modes add =====
// Weapons and relics on the ground are items too (kind "gear"). See gear.js.
// An item's state is idle, carried or flying. "away" counts down until it comes back.
function addItem(world, kind, x, y) {
  const item = {
    id: world.nextId++, kind, state: "idle", radius: itemKinds[kind].radius,
    x, y, z: 0, oldX: x, oldY: y, oldZ: 0, homeX: x, homeY: y,
    knockX: 0, knockY: 0, liftSpeed: 0,
    holder: 0, thrower: 0, alreadyHit: [], away: 0,
    holdOff: 0, loser: 0, loserHoldOff: 0, // stops somebody grabbing it straight back
  };
  world.items.push(item);
  return item;
}
function removeItem(world, item) {
  const holder = findFighter(world, item.holder);
  if (holder) { holder.holding = 0; holder.holdingKind = undefined; }
  world.items = world.items.filter((i) => i !== item);
}

function canGrab(f, item) {
  if (item.state === "carried" || item.away > 0 || item.holdOff > 0 || f.holding || !canAct(f)) return false;
  if (item.loser === f.id && item.loserHoldOff > 0) return false;
  if (item.z > 30 || Math.hypot(item.knockX, item.knockY) > 260) return false;
  return Math.hypot(item.x - f.x, item.y - f.y) < (f.radius + item.radius + grabReach - 20) * (itemKinds[item.kind].objective ? 1 : gearStat(f, "grab"));
}

function nearestGrab(world, f, wantObjective) {
  let best = null, bestScore = Infinity;
  for (const item of world.items) {
    if (Boolean(itemKinds[item.kind].objective) !== wantObjective || !(item.kind === "gear" ? canEquip(f, item) : canGrab(f, item))) continue;
    const far = Math.hypot(item.x - f.x, item.y - f.y);
    const turn = Math.abs(angleBetween(f.face, Math.atan2(item.y - f.y, item.x - f.x)));
    if (!wantObjective && ((item.kind !== "gear" && far > 20 && turn > 1.6) || !canSee(world, f, item))) continue; // crates must be in front of you
    if (far + turn * 15 < bestScore) { best = item; bestScore = far + turn * 15; }
  }
  return best;
}

// The host takes grabs one at a time, so two people can never hold the same thing.
function grabItem(world, f, item) {
  if (item.kind === "gear" || !canGrab(f, item)) return false;
  Object.assign(item, { state: "carried", holder: f.id, knockX: 0, knockY: 0, liftSpeed: 0 });
  f.holding = item.id;
  f.holdingKind = item.kind;
  tell(world, "Grabbed", { who: f.id, item: item.id, kind: item.kind, x: f.x, y: f.y });
  return true;
}

function letGo(world, f) {
  const item = findItem(world, f.holding);
  f.holding = 0;
  f.holdingKind = undefined;
  if (!item) return null;
  Object.assign(item, { holder: 0, x: f.x, y: f.y, z: 34, state: "flying", alreadyHit: [], thrower: f.id });
  return item;
}

function dropItem(world, f, dirX = 0, dirY = 0) {
  const item = letGo(world, f);
  if (!item) return;
  const rules = itemKinds[item.kind];
  item.knockX = dirX * 200;
  item.knockY = dirY * 200;
  item.liftSpeed = 260;
  item.thrower = -1; // dropped things don't hurt
  item.holdOff = rules.holdOff || 0.3;
  item.loser = f.id;
  item.loserHoldOff = rules.loserHoldOff || 0.6;
  tell(world, "Dropped", { who: f.id, item: item.id, kind: item.kind, x: f.x, y: f.y });
}

function throwItem(world, f) {
  const rules = itemKinds[f.holdingKind];
  const target = !rules.objective && aimTarget(world, f, aimHelp.throwRange, aimHelp.throwAngle);
  if (target) f.face = Math.atan2(target.y - f.y, target.x - f.x);
  const item = letGo(world, f);
  if (!item) return;
  const speed = rules.throwSpeed * (rules.objective ? 1 : gearStat(f, "throw"));
  item.knockX = Math.cos(f.face) * speed;
  item.knockY = Math.sin(f.face) * speed;
  item.liftSpeed = rules.lift;
  if (rules.objective) {
    item.thrower = -1;
    item.holdOff = 0.2;
    item.loser = f.id;
    item.loserHoldOff = 0.8;
  }
  f.hitWait = Math.max(f.hitWait, 0.25);
  tell(world, "Thrown", { who: f.id, item: item.id, kind: item.kind, x: f.x, y: f.y });
}

function updateItems(world, seconds) {
  for (const item of [...world.items]) {
    item.holdOff = Math.max(0, item.holdOff - seconds);
    item.loserHoldOff = Math.max(0, item.loserHoldOff - seconds);
    if (item.away > 0) {
      item.away -= seconds;
      if (item.away <= 0) bringBack(world, item);
      continue;
    }
    if (item.state === "carried") {
      const holder = findFighter(world, item.holder);
      if (holder) { item.x = holder.x; item.y = holder.y; item.z = holder.z + 44; }
      continue;
    }
    const startX = item.x, startY = item.y;
    if (item.state === "flying") {
      const fade = Math.exp(-(item.z > 0 ? 0.3 : 5) * seconds);
      item.knockX *= fade;
      item.knockY *= fade;
      moveThing(world, item, item.knockX * seconds, item.knockY * seconds);
      const falling = item.liftSpeed;
      fall(item, seconds);
      if (item.z <= 0 && falling < -260) item.liftSpeed = -falling * 0.3; // a little bounce
      hitWithItem(world, item, startX, startY);
      if (item.z <= 0 && item.liftSpeed <= 0 && Math.hypot(item.knockX, item.knockY) < 40) {
        Object.assign(item, { state: "idle", knockX: 0, knockY: 0, thrower: -1 });
      }
    } else pushOutOfWalls(world, item); // sliding gates move things out of the way
  }
}

// Did it touch anybody between where it was and where it is now?
function hitWithItem(world, item, startX, startY) {
  const rules = itemKinds[item.kind];
  const speed = Math.hypot(item.knockX, item.knockY);
  if (rules.objective || item.thrower <= 0 || speed < 240 || item.z > 85) return;
  const thrower = findFighter(world, item.thrower);
  for (const f of world.fighters) {
    if (f.id === item.thrower || item.alreadyHit.includes(f.id) || !isActive(f)) continue;
    if (thrower ? !isHostile(thrower, f) : f.team === neutralTeam) continue;
    if (distanceToLine(f, startX, startY, item.x, item.y) > f.radius + item.radius) continue;
    item.alreadyHit.push(f.id);
    const hit = giveImpact(world, {
      source: thrower, target: f, dirX: item.knockX, dirY: item.knockY, kind: item.kind,
      push: rules.push, wobble: rules.wobble, lift: 0,
    });
    if (hit) { item.knockX *= -0.25; item.knockY *= -0.25; item.liftSpeed = 200; return; }
  }
}

function distanceToLine(p, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, size = dx * dx + dy * dy;
  const t = size ? keepBetween(((p.x - x1) * dx + (p.y - y1) * dy) / size, 0, 1) : 0;
  return Math.hypot(p.x - (x1 + dx * t), p.y - (y1 + dy * t));
}

function loseItem(world, item) {
  tell(world, "ItemLost", { item: item.id, kind: item.kind, x: item.x, y: item.y });
  const wait = itemKinds[item.kind].respawn;
  if (!wait) { removeItem(world, item); return; }
  Object.assign(item, { away: wait, state: "idle", knockX: 0, knockY: 0, liftSpeed: 0, z: 0 });
}
function bringBack(world, item) {
  Object.assign(item, {
    away: 0, state: "idle", x: item.homeX, y: item.homeY, oldX: item.homeX, oldY: item.homeY,
    z: 0, knockX: 0, knockY: 0, liftSpeed: 0, thrower: -1, holdOff: 0.3,
  });
  tell(world, "ItemBack", { item: item.id, kind: item.kind, x: item.x, y: item.y });
}
