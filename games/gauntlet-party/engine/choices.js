// ===== CHOICES: pick a door or a power by standing next to it =====
// Doors and power stones work the same way. Every option has a circle on the floor. The more of
// the party stands inside, the faster it fills. The first full circle wins.
// Only the host's world runs this. Friends' phones just draw what it says.

function startChoice(world, kind, options) {
  world.choice = {
    id: ++world.choiceCount, kind, // "room" or "boon"
    options: options.map((o) => ({ progress: 0, inside: 0, ...o })),
    need: 0, wake: tune.choice.wake, winner: -1, hold: 0,
  };
  tell(world, kind === "room" ? "doors" : "stones", options[0].x, options[0].y);
}
// Doors stand along the back wall. Power stones stand across the middle.
function choiceSpots(room, kind, count) {
  const across = (kind === "room" ? room.doors : room.stones) || [0.25, 0.5, 0.75].map((part) => room.w * part);
  const picked = count === 1 ? [across[1]] : count === 2 ? [across[0], across[2]] : across;
  return picked.map((x) => ({ x, y: kind === "room" ? tune.choice.reach + 4 : room.h / 2 }));
}

// How many heroes stand in each circle? The stones in engine/objectives.js use this too.
function countInside(circles, heroes) {
  for (const circle of circles) circle.inside = 0;
  for (const hero of heroes) { // one hero, one circle
    const circle = circles.find((o) => farApart(o, hero) < tune.choice.reach);
    if (circle) circle.inside++;
  }
}
// Sounds for a circle that starts to fill, or fills up a bit more
function circleNews(world, circle, before) {
  if (circle.inside && !before) tell(world, "zoneOn", circle.x, circle.y);
  else if (Math.floor(circle.progress * 5) > Math.floor(before * 5)) tell(world, "zoneTick", circle.x, circle.y, circle.progress * 100);
}
// You can only leave a safe room together: everybody has to stand at a door, any door. Then the
// doors race like always. Fallen friends can crawl there, or get helped up. Lost phones don't count.
// The gate in town works the same way, but it opens the World Map. Somebody who is looking at a menu isn't ready yet.
const needsEverybody = (world) => (!!world.event || !!world.dungeon.town) && world.choice.kind === "room";
function stepChoice(world) {
  const { choice } = world, { options } = choice;
  if (choice.winner >= 0) {
    choice.hold -= tickSeconds;
    if (choice.hold <= 0) finishChoice(world);
    return;
  }
  // Only heroes who are up and connected count, so nobody has to wait for a lost phone.
  const together = needsEverybody(world), voters = together ? world.heroes.filter((h) => !h.away) : heroesUp(world);
  choice.need = voters.length;
  countInside(options, world.dungeon.town ? voters.filter((h) => !h.input.busy) : voters);
  choice.wake -= tickSeconds;
  if (choice.wake > 0 || !voters.length) return;
  const missing = world.mapShown || together && options.reduce((sum, o) => sum + o.inside, 0) < voters.length;
  const seconds = world.dungeon.town ? tune.town.gate : together ? tune.events.leave : tune.choice.seconds;
  let best = Infinity, winners = [];
  options.forEach((option, i) => {
    const before = option.progress, speed = !option.inside ? -tune.choice.decay : missing ? 0 : option.inside / voters.length / seconds;
    option.progress = limit(before + speed * tickSeconds, 0, 1);
    circleNews(world, option, before);
    if (option.progress < 0.99999) return;
    // Two circles can fill in the same tick, so work out which one really got there first.
    const when = (1 - before) / speed;
    if (when < best - 1e-9) { best = when; winners = [i]; } else if (Math.abs(when - best) <= 1e-9) winners.push(i);
  });
  if (!winners.length) return;
  choice.winner = winners[winners.length > 1 ? Math.floor(world.dice() * winners.length) : 0];
  choice.hold = world.dungeon.town ? 0.3 : together ? tune.events.notice : tune.choice.hold;
  options[choice.winner].progress = 1;
  tell(world, "zoneWon", options[choice.winner].x, options[choice.winner].y, choice.winner);
}
// Runs once for each choice, because the choice is thrown away first.
function finishChoice(world) {
  const { choice } = world, won = choice.options[choice.winner];
  world.choice = null;
  if (won.type === "gate") openGate(world, choice);
  else if (won.pick) pickedThing(world, won);
  else if (choice.kind === "boon") { grantBoon(world, won.boon, won.x, won.y); openDoors(world); } else enterRoom(world, won.room, world.step + 1, won.type, won.objective);
}

// ----- What to offer -----
function offerBoons(world) {
  const bag = boonsLeft(world), picked = [];
  if (!bag.length) bag.push(...boonOrder.filter((id) => !hasBoon(world, id) && !boons[id].shrine)); // the party changed, so offer whatever there is
  while (picked.length < 3 && bag.length) picked.push(bag.splice(Math.floor(world.dice() * bag.length), 1)[0]);
  if (!picked.length) { openDoors(world); return; }
  const spots = choiceSpots(world.room, "boon", picked.length);
  startChoice(world, "boon", picked.map((boon, i) => ({ ...spots[i], boon })));
  if (world.objective.kind === "ritual") world.choice.wake = tune.ritual.look;
}
function openDoors(world) {
  const plans = nextRooms(world);
  if (plans.some((plan) => roomKinds[plan.type].event)) world.eventOffered = world.step + 1;
  const spots = choiceSpots(world.room, "room", plans.length);
  startChoice(world, "room", plans.map((plan, i) => ({ ...spots[i], ...plan })));
}
// Pick one thing, where a bigger chance comes up more often.
function pickOne(world, list, chanceOf) {
  let roll = world.dice() * list.reduce((sum, thing) => sum + chanceOf(thing), 0);
  return list.find((thing) => (roll -= chanceOf(thing)) < 0) || list[list.length - 1];
}
function nextRooms(world) {
  const { dungeon } = world, step = world.step + 1, last = stepsIn(dungeon) - 1;
  if (!dungeon.steps) return [{ room: world.roomIndex + 1, type: "battle" }]; // a dungeon without choices
  if (step >= last) return [{ room: last, type: "boss" }];
  // Every door is a different kind of room on a different map. New maps come first.
  let types = kindOrder.filter((k) => roomKinds[k].chance && step >= roomKinds[k].from && !(roomKinds[k].alone && k === world.type) && !(k === "blessing" && !boonsLeft(world, step).length));
  let maps = dungeon.rooms.map((_, i) => i).filter((i) => i > 0 && i < last && i !== world.roomIndex && step >= dungeon.rooms[i].from);
  const plans = [];
  while (plans.length < tune.choice.doors && types.length && maps.length) {
    const first = step === 1 && !plans.length; // everybody gets the chance to start with a power
    const type = first && types.includes("blessing") ? "blessing" : pickOne(world, types, (k) => roomKinds[k].chance * (k === "elite" && hasBoon(world, "vampire") ? 2 : 1));
    const room = pickOne(world, maps, (i) => (world.visited.includes(i) ? 0.02 : 1));
    types = types.filter((k) => k !== type);
    maps = maps.filter((i) => i !== room);
    plans.push({ room, type, objective: pickObjective(world, type, step) });
  }
  // The Champion's Dare: Battle doors are Elite until the party wins one, and there is always at least one.
  if (world.eliteDue) {
    const dares = plans.filter((plan) => plan.type === "battle");
    if (!dares.length && !plans.some((plan) => plan.type === "elite")) dares.push(plans[0]);
    for (const plan of dares) Object.assign(plan, { type: "elite", objective: "clear" });
  }
  const event = pickEvent(world, step);
  const swap = plans.findLastIndex((plan) => !world.eliteDue || plan.type !== "elite"); // the dare's door stays
  if (event && swap >= 0) plans[swap] = event;
  for (let i = plans.length - 1; i > 0; i--) { const j = Math.floor(world.dice() * (i + 1)); [plans[i], plans[j]] = [plans[j], plans[i]]; } // mix up the order
  return plans;
}
