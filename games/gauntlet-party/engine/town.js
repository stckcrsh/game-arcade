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
  if (world.mapShown && !hostAtGate(world)) world.mapShown = false; // the host walked away, so the gate works again
  if (world.leaving > 0) { // the host pressed "Go!" on the map
    world.leaving -= tickSeconds;
    if (world.leaving <= 0) world.depart = true;
  }
  if (world.choice) stepChoice(world);
}
const isAtGate = (world, hero) => farApart(hero, world.choice.options[0]) < tune.choice.reach;
const hostAtGate = (world) => world.heroes.some((h) => h.slot === 0 && isAtGate(world, h));
const allAtGate = (world) => world.heroes.every((h) => h.away || isAtGate(world, h));
// Everybody stood at the gate long enough, so the map opens on every phone. The gate stays, but it
// rests until the host steps away. Or else the map would pop up again right after you close it.
function openGate(world, choice) {
  world.mapShown = true;
  Object.assign(choice, { winner: -1, hold: 0 });
  choice.options[0].progress = 0;
  world.choice = choice;
  tell(world, "map", choice.options[0].x, choice.options[0].y);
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
