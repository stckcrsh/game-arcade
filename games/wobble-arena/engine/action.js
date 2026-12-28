// ===== THE ACTION BUTTON: one button that does the right thing =====
// It checks these in order and does only the first one that fits:
//   1. holding a crate or barrel      -> THROW
//   2. holding a game mode's treasure -> whatever the mode says, or PASS
//   3. the game mode offers something -> do that (like GRAB the orb)
//   4. an enemy is right in front     -> HIT
//   5. gear or a crate is close       -> EQUIP or PICK UP, whichever is closer
//   6. anything else                  -> HIT (or hold it, see charging.js)
// What a press is for gets decided when it starts. So holding PICK UP never turns into an attack.
// "Right in front" is always punching distance. A staff reaches far, but someone far
// away must not stop you from picking things up.
const actionLabels = ["HIT", "THROW", "PASS", "PICK UP", "GRAB", "DELIVER", "EQUIP"];
const threat = { reach: 1, angle: 1.05 };

function chooseAction(world, f) {
  const offer = !f.holding || itemKinds[f.holdingKind].objective ? world.mode.getInteraction(world.api, f) : null;
  if (offer) return { type: "mode", ...offer };
  if (f.holding) return { type: "throw", label: itemKinds[f.holdingKind].objective ? "PASS" : "THROW", target: 0 };
  const enemy = world.fighters.find((other) => isHostile(f, other) && canReach(world, f, other, threat));
  if (enemy) return { type: "hit", label: "HIT", target: enemy.id };
  const item = nearestGrab(world, f, false);
  if (item && item.kind === "gear") return { type: "equip", label: "EQUIP", target: item.id };
  if (item) return { type: "grab", label: "PICK UP", target: item.id };
  return { type: "hit", label: "HIT", target: 0 };
}

// A friend's screen is a tiny bit behind. If the button said something else when they
// pressed it, do what they saw. If that's too late, never do a surprise instead,
// like dropping a sack that was about to be delivered.
function agreeOnAction(world, f, saw) {
  const now = chooseAction(world, f);
  if (!saw || !actionLabels[saw[0]]) return now;
  const label = actionLabels[saw[0]], item = findItem(world, saw[1]);
  if (label === "EQUIP") return item && canEquip(f, item) ? { type: "equip", label, target: item.id } : null;
  if (label === "PICK UP" && item && item.kind !== "gear" && canGrab(f, item)) return { type: "grab", label, target: item.id };
  if (label === "HIT" && now.type === "equip") return { type: "hit", label, target: 0 };
  if (label === now.label || label === "HIT" || now.type === "hit") return now;
  return label === "PASS" && now.label === "DELIVER" ? now : null;
}

function doAction(world, f) {
  if (!canAct(f)) return;
  const action = agreeOnAction(world, f, f.input.saw);
  if (!action) return;
  if (action.type === "throw") throwItem(world, f);
  else if (action.type === "mode") world.mode.doInteraction(world.api, f, action);
  else if (action.type === "grab") grabItem(world, f, findItem(world, action.target));
  else if (action.type === "equip") equipGear(world, f, findItem(world, action.target));
  else beginPress(world, f); // a hit, or the start of a hold move
}
