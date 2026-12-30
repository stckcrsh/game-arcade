// ===== THE TOWN: safe, with a gate to leave through and scarecrows to practice on =====
// The town is a normal world, so the host's phone runs it like a dungeon room. The Blacksmith and the
// shop aren't here, because they only change your own save (save.js). That's why friends never have to wait.

function startTown(world) {
  const { room } = world;
  world.heroes.forEach((hero) => arriveInTown(world, hero));
  world.targets = [...room.targets.map(([x, y]) => ({ kind: "target", x, y, foe: null, wait: 0 })), { kind: "runner", x: room.runner[0], y: room.runner[2], foe: null, wait: 0 }];
  const [x, y] = room.gate;
  startChoice(world, "room", [{ x, y, type: "gate" }]); // the same circle as a dungeon door
}
function arriveInTown(world, hero) { // side by side, so nobody stands on top of anybody
  const [x, y] = world.room.arrive;
  Object.assign(hero, { x: x + (hero.slot - 2) * 58, y: y + (hero.slot % 2) * 34, face: Math.PI / 2, pushX: 0, pushY: 0 });
  keepInRoom(world.room, hero, hero.radius);
}

function stepTown(world) {
  stepTargets(world);
  if (world.leaving > 0) { // the host pressed "Go!" on the board
    world.leaving -= tickSeconds;
    if (world.leaving <= 0) world.depart = true;
  }
  if (world.choice) stepChoice(world);
}
// Broken scarecrows come back, and hurt ones get mended when nobody hits them for a while.
function stepTargets(world) {
  const { back, mend } = tune.town;
  for (const target of world.targets) {
    const { foe } = target;
    if (!foe || foe.gone) {
      target.wait -= tickSeconds;
      if (target.wait > 0) continue;
      Object.assign(target, { foe: addFoe(world, target.kind, target.x, target.y), wait: back, hp: 0, calm: 0 });
      target.hp = target.foe.hp;
      continue;
    }
    target.calm = foe.hp < target.hp ? 0 : target.calm + tickSeconds;
    if (target.calm > mend) foe.hp = foe.maxHp;
    target.hp = foe.hp;
  }
}
