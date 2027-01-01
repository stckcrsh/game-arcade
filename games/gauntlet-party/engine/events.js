// ===== EVENTS: the shop, the shrine and the mystery chest =====
// A safe room: phase is "clear" from the start, so nothing can hurt you. Its doors open like always,
// but they only fill when EVERYBODY is standing at one (needsEverybody in engine/choices.js).
// world.event is { id, kind, state, ... }. Like powers, it lives only in the match and is never saved.
const eventStates = ["open", "wobble", "teeth", "fight", "done"];

// Does one of the next doors lead to a safe room? Every set of doors makes it a bit more likely.
function pickEvent(world, step) {
  const { chance, from, most } = tune.events, room = world.dungeon.rooms.findIndex((r) => r.safe);
  if (room < 0 || step < from || world.event || world.eventsSeen.length >= most) return null;
  if (world.dice() >= chance * (step - world.eventOffered)) return null;
  return { room, type: pickOne(world, eventOrder.filter((kind) => !world.eventsSeen.includes(kind)), () => 1), objective: "safe" };
}

function startEvent(world) {
  const { room, type } = world;
  world.event = { id: world.step, kind: type, state: "open", time: 0, picked: "", mimic: false, x: 0, y: 0, stocks: {} };
  world.eventsSeen.push(type);
  eventStarts[type](world, room);
}
const eventStarts = {
  // Everybody gets their own things to buy. They are picked once, so coming back can't change them.
  merchant(world) {
    for (const hero of world.heroes) world.event.stocks[hero.person.pid] = stockFor(world, hero.person.cls);
    openDoors(world);
  },
  shrine(world, room) {
    const one = (kind) => { const fits = boonsLeft(world, world.step, kind); return fits.length ? [{ boon: pickOne(world, fits, () => 1) }] : []; };
    offerPicks(world, room, [...one("safe"), ...one("bargain"), { pick: "noThanks" }]);
  },
  mystery(world, room) { offerPicks(world, room, [{ pick: "safeChest" }, { pick: "magicChest" }]); },
};
// Works just like power stones: the first full circle wins, for the whole party.
function offerPicks(world, room, options) {
  const spots = choiceSpots(room, "boon", options.length);
  startChoice(world, "boon", options.map((o, i) => ({ ...spots[i], ...o })));
  world.choice.wake = tune.events.look;
}

// The party picked something that isn't a power. The dice for the Mimic roll here, once.
function pickedThing(world, { pick, x, y }) {
  if (pick === "noThanks") { tell(world, "noThanks", x, y); world.event.state = "done"; openDoors(world); return; }
  y -= 46; // the chest stands behind its circle, and it stays there
  Object.assign(world.event, { state: "wobble", time: 0, picked: pick, x, y, mimic: pick === "magicChest" && world.dice() < tune.events.mimic });
  tell(world, "wobble", x, y);
}
function stepEvent(world) {
  const { event } = world, { wobble, teeth } = tune.events;
  event.time += tickSeconds;
  if (event.state === "wobble" && event.time >= wobble) {
    if (!event.mimic) { givePicked(world); return; }
    Object.assign(event, { state: "teeth", time: 0 }); // "step back!"
    tell(world, "mimic", event.x, event.y);
  } else if (event.state === "teeth" && event.time >= teeth) startMimic(world);
}
function givePicked(world) {
  const { event } = world, { luck, least, coins } = tune.events[event.picked === "magicChest" ? "magic" : "safe"];
  Object.assign(event, { state: "done", time: 0 });
  tell(world, "chest", event.x, event.y);
  world.heroes.forEach((hero) => {
    dropItem(world, hero, event.x + (world.dice() - 0.5) * 150, event.y + 60 + world.dice() * 30, { luck, least });
    if (coins) world.grants.push({ pid: hero.person.pid, coins: coins * world.difficulty.reward });
  });
  openDoors(world);
}
// From here on it's a normal fight. When it's won, roomCleared calls givePicked.
function startMimic(world) {
  const { event } = world, { helper } = eventFoes[world.dungeon.biome], friends = Array(tune.events.helpers[world.size - 1]).fill(helper);
  Object.assign(event, { state: "fight", time: 0 });
  Object.assign(world, { phase: "fight", phaseTime: 0, spawnWait: 1.5, waves: friends.length ? [friends] : [] });
  startObjective(world, "clear");
  const mimic = addFoe(world, "mimic", event.x, event.y);
  mimic.hp = mimic.maxHp = Math.round(mimic.maxHp * tune.events.tougher[world.size - 1]);
}

// ----- The shop -----
// One offer is { item, price, sold }, or { juice: true, price, sold }. The shop in town uses rollOffers too.
function rollOffers(dice, { cls, level, luck, count }) {
  const offers = [], used = new Set();
  for (let tries = 0; offers.length < count && tries < 200; tries++) { // a different place on the body each time
    const item = rollItem(dice, { cls, level, luck, least: offers.length ? 0 : 1 });
    if (used.has(items[item.b].slot)) continue;
    used.add(items[item.b].slot);
    offers.push({ item, price: shopPrice(item), sold: false });
  }
  return offers;
}
function stockFor(world, cls) {
  const { items: count, luck, juice } = tune.shop;
  return [...rollOffers(world.dice, { cls, level: world.difficulty.itemLevel, luck, count }), { juice: true, price: juice, sold: false }];
}
// The things stand in a row in front of the shop.
const wareSpots = (room, count) => Array.from({ length: count }, (_, i) => ({ x: room.stall[0] + (i - (count - 1) / 2) * 135, y: room.stall[1] + 105 }));

// Somebody wants to buy something. Says { offer } once, { again } if it's already theirs, or { no: why }.
// Marking it as sold happens right here, so asking twice can never buy it twice.
function sellTo(world, pid, { event, offer: number, coins }) {
  const hero = world.heroes.find((h) => h.person.pid === pid), stock = world.event && world.event.id === event && world.event.stocks[pid], offer = stock && stock[number];
  if (!hero || !offer) return { no: "closed" };
  if (offer.sold) return { again: true };
  if (!isUp(hero)) return { no: "closed" };
  if (coins < offer.price) return { no: "coins" };
  if (offer.juice && hero.hp >= hero.stats.health) return { no: "full" };
  offer.sold = true;
  tell(world, "bought", hero.x, hero.y, offer.item ? offer.item.r : 0, hero.slot);
  if (offer.juice) healHero(world, hero, hero.stats.health);
  return { offer };
}
