// ===== HAZARDS: spikes, barrels, webs, clouds and pools =====
// data/hazards.js has the numbers. Every hazard is a little machine that goes through "states".
const hazardStates = ["idle", "warn", "on", "rest", "off"];

function addHazard(world, kind, x, y, more = {}) {
  if (world.hazards.length >= mostHazards) return null;
  const about = hazardKinds[kind], hazard = {
    id: world.nextId++, kind, about, x, y, state: "idle", time: 0, total: 0, lasts: 0, tickWait: 0, touched: new Set(), hero: null, gone: false,
    sips: (about.sips || 0) * world.size, homeX: x, homeY: y, ...more,
  };
  world.hazards.push(hazard);
  if (about.starts.includes("always")) setHazard(hazard, "on", hazard.lasts);
  return hazard;
}
function setHazard(hazard, state, seconds) { Object.assign(hazard, { state, time: 0, total: seconds || 0, tickWait: 0 }); hazard.touched.clear(); }

// The first ones wait longer, so nobody gets poked while walking in. They don't all go at once either.
function placeHazards(world, plan) {
  world.hazards = [];
  const list = [...(plan.hazards || [])];
  // Wild Magic: one more thing to watch out for. Not where you have to stand still, and not at the boss.
  if (hasBoon(world, "wildMagic") && list.length && world.type !== "boss" && world.objective.kind !== "ritual") list.push(["rubble", plan.w / 2, plan.h / 2]);
  list.forEach(([kind, x, y], i) => {
    const hazard = addHazard(world, kind, x, y);
    if (hazard.state === "idle") hazard.total = 1.5 + (hazard.about.idle || 0) + (i % 3) * 1.1;
  });
}
// The room is finished: things that came from monsters disappear, and the rest go to sleep.
function sleepHazards(world) {
  world.hazards = world.hazards.filter((h) => !h.lasts);
  for (const hazard of world.hazards) setHazard(hazard, "off", 0);
}

// "extra" makes it a little bigger or smaller than it looks. Heroes only count when their middle is inside.
function inHazard(hazard, thing, extra = 0) {
  const { shape, area: [a, b] } = hazard.about, dx = Math.abs(thing.x - hazard.x), dy = Math.abs(thing.y - hazard.y);
  return shape === "box" ? dx < a / 2 + extra && dy < b / 2 + extra : Math.hypot(dx, dy) < a + extra;
}

// Something hit this spot, so wake up barrels and mushrooms there. "hero" gets the thanks for it.
function pokeHazards(world, spot, reach, hero = null, fits = () => true) {
  for (const hazard of world.hazards) {
    const { about } = hazard;
    if (hazard.state !== "idle" || !about.starts.includes("poke") || farApart(hazard, spot) > reach + about.body || !fits(hazard)) continue;
    hazard.hero = hero;
    warnHazard(world, hazard);
  }
}
function warnHazard(world, hazard) {
  if (hazard.about.wanders) moveRubble(world, hazard);
  setHazard(hazard, "warn", hazard.about.warn * world.difficulty.warn);
  tell(world, "hazardWarn", hazard.x, hazard.y, hazardOrder.indexOf(hazard.kind));
}
// Falling stones pick a new spot near a hero each time, but never far from home.
function moveRubble(world, hazard) {
  const up = heroesUp(world), hero = up[Math.floor(world.dice() * up.length)], home = { x: hazard.homeX, y: hazard.homeY };
  const goal = hero && farApart(hero, home) < 420 ? hero : home;
  Object.assign(hazard, { x: goal.x + (world.dice() - 0.5) * 120, y: goal.y + (world.dice() - 0.5) * 120 });
  keepInRoom(world.room, hazard, 40);
}

function stepHazards(world) {
  if (world.phase !== "fight") return;
  for (const hazard of world.hazards) stepHazard(world, hazard);
  world.hazards = world.hazards.filter((h) => !h.gone);
}
function stepHazard(world, hazard) {
  const { about, state } = hazard;
  hazard.time += tickSeconds;
  const over = hazard.total > 0 && hazard.time >= hazard.total;
  if (state === "idle") {
    if (about.starts.includes("near") && heroesUp(world).some((h) => farApart(h, hazard) < about.near)) warnHazard(world, hazard);
    // Traps wait while a fallen friend lies on them, so there is always time to help.
    if (about.starts.includes("timer") && over && !world.heroes.some((h) => h.state === "down" && inHazard(hazard, h, 60))) warnHazard(world, hazard);
  } else if (state === "warn") {
    if (!over) return;
    setHazard(hazard, "on", about.on);
    tell(world, about.push ? "boom" : "hazardOn", hazard.x, hazard.y, about.push ? about.area[0] : hazardOrder.indexOf(hazard.kind));
    if (about.push) pokeHazards(world, hazard, about.area[0], hazard.hero); // one barrel sets off the next one
    useHazard(world, hazard);
  } else if (state === "on") {
    useHazard(world, hazard);
    if (!over) return;
    if (about.once || hazard.lasts) hazard.gone = true; else setHazard(hazard, "rest", about.rest);
  } else if (state === "rest" && over) setHazard(hazard, "idle", about.idle);
}

// What it does while it's on: slow, heal, or hurt.
function useHazard(world, hazard) {
  const { about } = hazard;
  if (about.slow) { for (const hero of heroesUp(world)) if (inHazard(hazard, hero)) slowHero(hero, about.slow, 0.12); return; }
  hazard.tickWait -= tickSeconds;
  if (about.tick) { if (hazard.tickWait > 0) return; hazard.tickWait = about.tick; hazard.touched.clear(); }
  if (about.heal) {
    for (const hero of heroesUp(world)) {
      if (hazard.sips <= 0 || !inHazard(hazard, hero) || hero.hp >= hero.stats.health) continue;
      hazard.sips--;
      healHero(world, hero, hero.stats.health * about.heal);
    }
    if (hazard.sips <= 0) hazard.gone = true;
    return;
  }
  const away = (thing) => Math.atan2(thing.y - hazard.y, thing.x - hazard.x), hurts = world.difficulty.damage * tune.party.hurt[world.size - 1];
  for (const hero of heroesUp(world)) {
    if (hazard.touched.has("h" + hero.slot) || !inHazard(hazard, hero)) continue;
    if (hurtHero(world, hero, about.damage * hurts * (1 - extraOf(hero, "goggles") / 100), away(hero), about.push || 0)) hazard.touched.add("h" + hero.slot);
  }
  if (!about.foeDamage) return;
  for (const foe of [...world.foes]) {
    if (foe.gone || foe.spawning > 0 || hazard.touched.has("f" + foe.id) || !inHazard(hazard, foe, foe.radius * 0.4)) continue;
    hazard.touched.add("f" + foe.id);
    hurtFoe(world, foe, about.foeDamage * world.difficulty.health, { hero: hazard.hero, way: away(foe), push: about.push || 0, breaks: true, blast: true, crack: about.crack, tick: !!about.tick });
  }
}

// Sticky things never add up: the strongest one counts, and it has a limit.
function slowHero(hero, amount, seconds) {
  const now = hero.slowed > 0 ? hero.slowBy : 0;
  if (amount < now) return;
  seconds *= 1 - extraOf(hero, "uncatchable") / 100;
  hero.slowBy = Math.min(amount, tune.hero.mostSlow);
  hero.slowed = Math.max(amount > now ? 0 : hero.slowed, seconds);
}
