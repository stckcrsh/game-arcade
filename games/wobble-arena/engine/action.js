// ===== THE ACTION BUTTON: one button that does the right thing =====
// It checks these in order and does only the first one that fits:
//   1. holding a crate or barrel      -> THROW
//   2. holding a game mode's treasure -> whatever the mode says, or PASS
//   3. the game mode offers something -> do that (like GRAB the orb)
//   4. an enemy is in front of you    -> HIT
//   5. something to grab is close     -> PICK UP
//   6. anything else                  -> HIT
const actionLabels = ["HIT", "THROW", "PASS", "PICK UP", "GRAB", "DELIVER"];

function chooseAction(world, f) {
  if (f.holding) {
    if (!itemKinds[f.holdingKind].objective) return { type: "throw", label: "THROW", target: 0 };
    const offer = world.mode.getInteraction(world.api, f);
    if (offer) return { type: "mode", ...offer };
    return { type: "throw", label: "PASS", target: 0 };
  }
  const offer = world.mode.getInteraction(world.api, f);
  if (offer) return { type: "mode", ...offer };
  const enemy = world.fighters.find((other) => isHostile(f, other) && canReach(f, other));
  if (enemy) return { type: "hit", label: "HIT", target: enemy.id };
  const item = nearestGrab(world, f, false);
  if (item) return { type: "grab", label: "PICK UP", target: item.id };
  return { type: "hit", label: "HIT", target: 0 };
}

function doAction(world, f) {
  if (!canAct(f)) return;
  const action = chooseAction(world, f);
  if (action.type === "throw") throwItem(world, f);
  else if (action.type === "mode") world.mode.doInteraction(world.api, f, action);
  else if (action.type === "grab") grabItem(world, f, findItem(world, action.target));
  else startHit(world, f);
}
