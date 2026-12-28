// ===== MOVING: walking, dashing, flying and bumping into walls =====
function approach(value, goal, most) {
  return value < goal ? Math.min(goal, value + most) : Math.max(goal, value - most);
}
function keepBetween(number, smallest, biggest) { return Math.max(smallest, Math.min(biggest, number)); }

function angleBetween(a, b) {
  let turn = (b - a) % (Math.PI * 2);
  if (turn > Math.PI) turn -= Math.PI * 2;
  if (turn < -Math.PI) turn += Math.PI * 2;
  return turn;
}

function canAct(f) { return f.stun <= 0 && f.down <= 0 && f.out <= 0 && !f.gone; }

// In the middle of a move, getting over one, or holding a charge. No dashing out of it!
function isBusy(f) { return Boolean(f.casting) || f.recover > 0 || isCharging(f); }

function startDash(world, f) {
  if (!canAct(f) || f.dashWait > 0 || f.dash > 0 || isBusy(f)) return false;
  dropPress(f);
  const length = Math.hypot(f.input.x, f.input.y);
  f.dashX = length > 0.2 ? f.input.x / length : Math.cos(f.face);
  f.dashY = length > 0.2 ? f.input.y / length : Math.sin(f.face);
  f.dash = movement.dashSeconds;
  f.dashSpeed = movement.dashSpeed; // some powers zoom at their own speed
  f.dodge = movement.dodgeSeconds;
  f.dashWait = movement.dashCooldown * gearStat(f, "dashWait");
  tell(world, "Dash", { who: f.id, x: f.x, y: f.y });
  return true;
}

function turnToward(f, want, most) { f.face += keepBetween(angleBetween(f.face, want), -most, most); }

// Guests run this same function to guess where they are before the host answers.
function moveFighter(world, f, seconds) {
  const kind = itemKinds[f.holdingKind];
  const size = Math.hypot(f.input.x, f.input.y);
  const steering = canAct(f), charge = isCharging(f) ? chargeOf(f) : null;

  if (f.dash > 0 && f.down <= 0) {
    const speed = f.dashSpeed * (kind ? kind.dash : 1);
    f.walkX = f.dashX * speed;
    f.walkY = f.dashY * speed;
    f.dash -= seconds;
    if (f.dash <= 0) { // stop crisply. Sliding on would carry you too far away to hit back.
      f.walkX = f.dashX * movement.speed;
      f.walkY = f.dashY * movement.speed;
    }
  } else {
    let speed = (f.kind === "goblin" ? goblinBody.speed : movement.speed) * f.modeSpeed * f.speedBoost * (kind ? kind.walk : 1);
    if (f.casting || f.recover > 0) speed *= f.pace;
    else if (charge) speed *= charge.walk;
    const goalX = steering ? f.input.x * speed : 0, goalY = steering ? f.input.y * speed : 0;
    f.walkX = approach(f.walkX, goalX, movement.speedUp * seconds);
    f.walkY = approach(f.walkY, goalY, movement.speedUp * seconds);
  }
  if (steering && size > 0.2) {
    const want = Math.atan2(f.input.y, f.input.x);
    if (f.casting) { // you can only aim early in the wind-up. Then you're locked in!
      const locked = f.casting === "charge" || f.windup <= moveOf(f).windup * (1 - combat.aimPart);
      if (!locked) turnToward(f, want, combat.aimTurn * seconds);
    } else if (charge) turnToward(f, want, chargeRules.turn * seconds);
    else f.face = want;
  }

  // Knockback fades a little every tick. In the air it fades slower.
  const fade = Math.exp(-(f.z > 0 ? movement.airSlide : movement.slide) * seconds);
  f.knockX *= fade;
  f.knockY *= fade;
  moveThing(world, f, (f.walkX + f.knockX) * seconds, (f.walkY + f.knockY) * seconds);
  fall(f, seconds);
}

function fall(thing, seconds) {
  if (thing.z <= 0 && thing.liftSpeed <= 0) { thing.z = 0; thing.liftSpeed = 0; return; }
  thing.liftSpeed -= movement.gravity * seconds;
  thing.z += thing.liftSpeed * seconds;
  if (thing.z <= 0) { thing.z = 0; thing.liftSpeed = 0; }
}

// Fast things take several small steps, so they can never jump through a wall.
function moveThing(world, thing, x, y) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x, y) / (thing.radius * 0.5)));
  for (let i = 0; i < steps; i++) {
    thing.x += x / steps;
    thing.y += y / steps;
    if (pushOutOfWalls(world, thing)) {
      // It bounced, so the rest of this move is no longer the right direction.
      break;
    }
  }
}

// Pushes a round thing out of every wall. Returns true if it bounced hard.
function pushOutOfWalls(world, thing) {
  let bounced = false;
  const r = thing.radius;
  for (let again = 0; again < 2; again++) {
    for (const wall of world.walls) {
      const nearX = keepBetween(thing.x, wall.x, wall.x + wall.w), nearY = keepBetween(thing.y, wall.y, wall.y + wall.h);
      let dx = thing.x - nearX, dy = thing.y - nearY;
      const far = Math.hypot(dx, dy);
      if (far >= r) continue;
      if (far > 0.001) {
        dx /= far; dy /= far;
        thing.x = nearX + dx * r;
        thing.y = nearY + dy * r;
      } else {
        // The middle is inside the wall: leave by the closest side that is still in the arena.
        const ways = [
          { d: thing.x - wall.x, dx: -1, dy: 0, x: wall.x - r, y: thing.y },
          { d: wall.x + wall.w - thing.x, dx: 1, dy: 0, x: wall.x + wall.w + r, y: thing.y },
          { d: thing.y - wall.y, dx: 0, dy: -1, x: thing.x, y: wall.y - r },
          { d: wall.y + wall.h - thing.y, dx: 0, dy: 1, x: thing.x, y: wall.y + wall.h + r },
        ].filter((w) => w.x >= r && w.y >= r && w.x <= world.arena.width - r && w.y <= world.arena.height - r)
          .sort((a, b) => a.d - b.d);
        if (!ways.length) continue;
        ({ dx, dy } = ways[0]);
        thing.x = ways[0].x;
        thing.y = ways[0].y;
      }
      if (wall.ram && wall.striking && ramHit(world, thing, wall)) bounced = true;
      if (bounceOff(world, thing, dx, dy)) bounced = true;
    }
    const { width, height } = world.arena;
    if (thing.x < r) { thing.x = r; bounced = bounceOff(world, thing, 1, 0) || bounced; }
    if (thing.x > width - r) { thing.x = width - r; bounced = bounceOff(world, thing, -1, 0) || bounced; }
    if (thing.y < r) { thing.y = r; bounced = bounceOff(world, thing, 0, 1) || bounced; }
    if (thing.y > height - r) { thing.y = height - r; bounced = bounceOff(world, thing, 0, -1) || bounced; }
  }
  return bounced;
}

function bounceOff(world, thing, dx, dy) {
  const into = -(thing.knockX * dx + thing.knockY * dy); // how fast it was going into the wall
  if (into <= 0) return false;
  const bounce = thing.input ? movement.bodyBounce : movement.wallBounce;
  thing.knockX += dx * into * (1 + bounce);
  thing.knockY += dy * into * (1 + bounce);
  if (thing.kind === "player" && into > 200 && thing.stun > 0) { // a wall gives you your feet back, so you can escape
    thing.stun = 0;
    thing.stunGuard = combat.stunBreak;
  }
  if (into > combat.slamSpeed && thing.kind === "player" && thing.bumpWait <= 0) {
    thing.bumpWait = 0.5;
    tell(world, "Slam", { who: thing.id, x: thing.x, y: thing.y });
  }
  return into > 60;
}

// Fighters can't stand inside each other, or dash through each other.
function separateFighters(world) {
  const list = world.fighters.filter((f) => isActive(f) && f.z < 40);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      let dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy);
      const overlap = a.radius + b.radius - far;
      if (overlap <= 0) continue;
      if (far < 0.001) { dx = 1; dy = 0; far = 1; }
      // Whoever is dashing does the moving, so a dash slides around people.
      const aPart = a.dash > 0 === b.dash > 0 ? 0.5 : a.dash > 0 ? 1 : 0, push = Math.min(overlap, 16);
      a.x -= dx / far * push * aPart; a.y -= dy / far * push * aPart;
      b.x += dx / far * push * (1 - aPart); b.y += dy / far * push * (1 - aPart);
      pushOutOfWalls(world, a);
      pushOutOfWalls(world, b);
    }
  }
}

// ----- Things in the arena that move by themselves -----
// Where they are depends only on the match clock, so every phone agrees without any messages.
function updateWalls(world) {
  const { arena, time } = world;
  world.walls = [...arena.walls];
  for (const gate of arena.gates) {
    const along = 0.5 - 0.5 * Math.cos((time / gate.seconds + gate.start) * Math.PI * 2);
    world.walls.push({ x: gate.x + gate.moveX * along, y: gate.y + gate.moveY * along, w: gate.w, h: gate.h, gate: true });
  }
  for (const ram of arena.rams) {
    const t = ((time / ram.seconds + ram.start) % 1) * ram.seconds;
    const wait = ram.seconds - 2.4;
    let along = 0, shaking = false, striking = false;
    if (t > wait && t <= wait + 0.8) shaking = true; // the warning
    else if (t > wait + 0.8 && t <= wait + 1.05) { along = (t - wait - 0.8) / 0.25; striking = true; }
    else if (t > wait + 1.05) along = 1 - (t - wait - 1.05) / 1.35;
    const far = Math.hypot(ram.moveX, ram.moveY);
    world.walls.push({
      x: ram.x + ram.moveX * along, y: ram.y + ram.moveY * along, w: ram.w, h: ram.h,
      ram: true, shaking, striking, dirX: ram.moveX / far, dirY: ram.moveY / far,
    });
  }
}

function inBox(thing, box) {
  return thing.x > box.x && thing.x < box.x + box.w && thing.y > box.y && thing.y < box.y + box.h;
}

function touchArena(world) {
  const { springs, pits } = world.arena;
  for (const thing of [...world.fighters, ...world.items]) {
    if (thing.gone || thing.out > 0 || thing.holder || thing.away > 0 || thing.z > 3) continue;
    for (const spring of springs) {
      if (Math.hypot(thing.x - spring.x, thing.y - spring.y) < 34 && thing.liftSpeed <= 0) launch(world, thing, spring);
    }
    if (thing.z <= 0 && thing.liftSpeed <= 0 && pits.some((pit) => inBox(thing, pit))) {
      if (thing.input) fallOut(world, thing); else loseItem(world, thing);
    }
  }
}

function launch(world, thing, spring) {
  const far = Math.hypot(spring.dirX, spring.dirY);
  thing.knockX = spring.dirX / far * 760;
  thing.knockY = spring.dirY / far * 760;
  thing.liftSpeed = 560;
  thing.z = 4;
  if (thing.input) { thing.walkX = thing.walkY = 0; thing.dash = 0; } else thing.state = "flying";
  tell(world, "Spring", { who: thing.id, x: spring.x, y: spring.y });
}
