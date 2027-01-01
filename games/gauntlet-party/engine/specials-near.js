// ===== SPECIAL MOVES for heroes who fight up close: Berserkers and Tricksters =====
// It works like engine/specials.js. The numbers are in data/specs.js, and talents add to them.

// Everything here stops when you fall down or go to the next room.
function calmDown() { return { momentum: 0, momentumLeft: 0, raging: 0, rageWave: false, whirling: 0, sneaky: 0, strolled: 0, leap: null, smokeCut: false, tagged: null }; }

// ----- Always on: Momentum (Berserker) and Opportunist (Trickster) -----
// Runs once for each normal attack that hits a monster.
function nearLands(world, hero, passive, foe) {
  if (passive.id === "momentum") {
    Object.assign(hero, { momentum: Math.min(passive.most, hero.momentum + 1), momentumLeft: passive.hold + extraOf(hero, "momentumHold") });
    if (hero.rageWave && hero.raging > 0 && hero.momentum === passive.most) { // Unstoppable Momentum: once for each Rampage
      hero.rageWave = false;
      waveOut(world, hero, hero, 165, 1.2, "bigWave");
      giveShield(world, hero, 0.06, 3);
    }
  }
  if (passive.id === "opportunist") {
    if (hero.strolled >= passive.walk && rested(world, hero, "opportunist", passive.rest)) hero.sneaky = passive.seconds + extraOf(hero, "sneakSeconds");
    hero.strolled = 0;
  }
  if (hero.smokeCut) { // Smoke Ambush: the first hit is a big one
    hero.smokeCut = false;
    tell(world, "shadowCut", foe.x, foe.y, 0, hero.slot);
    specialHit(world, hero, foe, hero.stats.special.power + extraOf(hero, "surprise") / 100, hero, { push: 90 });
  }
  if (hero.tagged && hero.tagged.foe === foe) { // Marked for Return
    if (world.time < hero.tagged.until) { tell(world, "shadowCut", foe.x, foe.y, 0, hero.slot); specialHit(world, hero, foe, 1, hero); }
    hero.tagged = null;
  }
}
function stepMomentum(hero) { // it goes away one step at a time
  if (!hero.momentum) return;
  hero.momentumLeft -= tickSeconds;
  if (hero.momentumLeft <= 0) { hero.momentum--; hero.momentumLeft = classes.berserker.passive.fade; }
}
function waveOut(world, hero, spot, radius, power, news, more = {}) {
  tell(world, news, spot.x, spot.y, radius, hero.slot);
  for (const foe of foesNear(world, spot, radius)) specialHit(world, hero, foe, power, spot, { push: 160, ...more });
}

// ----- Jumping and zipping -----
// A leap moves the hero a little bit each tick, so friends see it too. "land" is what happens at the end.
function startLeap(hero, spot, seconds, land) { hero.leap = { from: { x: hero.x, y: hero.y }, to: spot, time: 0, seconds, land }; }
function stepLeap(world, hero) {
  const { leap } = hero, part = Math.min(1, (leap.time += tickSeconds) / leap.seconds);
  hero.x = leap.from.x + (leap.to.x - leap.from.x) * part;
  hero.y = leap.from.y + (leap.to.y - leap.from.y) * part;
  keepInRoom(world.room, hero, hero.radius);
  if (part < 1) return;
  hero.leap = null;
  if (world.phase === "fight") leap.land();
}
// Is this a good place to stand? Not in a wall, in water, or on something that hurts.
function goodSpot(world, from, spot) {
  const fixed = { ...spot };
  keepInRoom(world.room, fixed, tune.hero.radius);
  if (farApart(fixed, spot) > 3 || lineBlocked(world.room, from.x, from.y, spot.x, spot.y, true)) return false;
  return !world.hazards.some((h) => !h.gone && hazardKinds[h.kind].damage && inHazard(h, { ...spot, radius: tune.hero.radius }, 6));
}
const beside = (foe, way, far) => ({ x: foe.x + Math.cos(way) * far, y: foe.y + Math.sin(way) * far });

Object.assign(specialJobs, {
  // ----- Berserker -----
  rampage(world, hero, special) {
    Object.assign(hero, { raging: special.seconds + extraOf(hero, "buffSeconds"), rageWave: !!extraOf(hero, "unstoppable") });
    tell(world, "roar", hero.x, hero.y, 0, hero.slot);
  },
  whirlwind(world, hero, special) {
    clearMine(world, hero, "whirl");
    hero.whirling = special.seconds + extraOf(hero, "whirlSeconds");
    world.zones.push({ ...friendlyZone(world, "whirl", hero, hero, special.radius * moreOf(hero, "whirlSize"), hero.whirling), tickWait: 0.1 });
    tell(world, "whirlUp", hero.x, hero.y, special.radius, hero.slot);
  },
  // Jump to the monster. If something is in the way, jump as far as you can.
  earthbreaker(world, hero, special) {
    const foe = world.foes.find((f) => f.id === hero.target && !f.gone), far = foe ? Math.max(0, farApart(hero, foe) - foe.radius - 18) : 60;
    const spot = [1, 0.7, 0.4].map((part) => beside(hero, hero.aim, far * part)).find((s) => goodSpot(world, hero, s)) || { x: hero.x, y: hero.y };
    tell(world, "jump", hero.x, hero.y, 0, hero.slot);
    startLeap(hero, spot, 0.3, () => {
      const at = { x: hero.x, y: hero.y }, radius = special.radius * moreOf(hero, "slamSize"), close = foesNear(world, at, radius), wide = radius + special.waveRadius - special.radius;
      tell(world, "earthBoom", at.x, at.y, radius, hero.slot);
      pokeHazards(world, at, radius, hero);
      const outside = foesNear(world, at, wide).filter((f) => !close.includes(f)); // the wave is for monsters the BOOM missed
      for (const other of close) specialHit(world, hero, other, special.power * moreOf(hero, "slamDamage"), at, { push: 240, lucky: true, crack: special.crack });
      for (const other of outside) specialHit(world, hero, other, special.wave * moreOf(hero, "waveDamage"), at, { push: 120 });
      if (extraOf(hero, "tremor")) world.zones.push({ ...friendlyZone(world, "shock", hero, at, radius, 1.2), power: 1 });
    });
  },
  // ----- Trickster -----
  clones(world, hero, special) {
    const count = special.count + extraOf(hero, "thirdClone"), set = {}, distract = Math.min(1.5, special.distract + extraOf(hero, "falseTarget"));
    for (let i = 0; i < count; i++) {
      const spot = beside(hero, hero.aim + [1.3, -1.3, Math.PI][i], 52);
      lookAtMe(world, callPet(world, hero, special, { kind: "clone", also: i > 0, news: i ? "" : "clonesUp", ...spot, wait: 0.3 + i * 0.2, share: i < special.count ? 1 : 0.6, set }), { ...special, distract });
    }
  },
  // Zip to the other side of a monster and hit it.
  phantom(world, hero, special) {
    const foe = world.foes.find((f) => f.id === hero.target && !f.gone);
    if (!foe) { hero.specialWait = 0; return; } // a friend got it first, so you keep your special
    const start = { x: hero.x, y: hero.y }, way = awayFrom(hero, foe), far = foe.radius + hero.radius + 8;
    const spot = [0, 0.8, -0.8, 1.6, -1.6, Math.PI].map((turn) => beside(foe, way + turn, far)).find((s) => goodSpot(world, foe, s)) || start;
    tell(world, "zip", start.x, start.y, 0, hero.slot);
    startLeap(hero, spot, 0.1, () => {
      hero.face = hero.aim = awayFrom(hero, foe);
      if (foe.gone) { hero.specialWait = 0; return; }
      tell(world, "phantomHit", foe.x, foe.y, 0, hero.slot);
      specialHit(world, hero, foe, special.power * moreOf(hero, "burstDamage"), hero, { push: 60, lucky: true });
      if (extraOf(hero, "exitShield")) giveShield(world, hero, extraOf(hero, "exitShield") / 100, 2);
      if (extraOf(hero, "phantomEcho")) world.zones.push({ ...friendlyZone(world, "echo", hero, start, 85, 1), power: extraOf(hero, "phantomEcho") / 100 });
      if (extraOf(hero, "markedReturn") && !foe.gone) hero.tagged = { foe, until: world.time + 3 };
    });
  },
  smoke(world, hero, special) {
    clearMine(world, hero, "smoke");
    hero.smokeCut = true;
    world.zones.push({ ...friendlyZone(world, "smoke", hero, hero, special.radius * moreOf(hero, "fieldSize"), special.seconds + extraOf(hero, "fieldSeconds")), cover: special.cover, slow: special.slow });
    tell(world, "smokeUp", hero.x, hero.y, special.radius, hero.slot);
  },
});
petSteps.clone = (world, pet, special) => petHunts(world, pet, ownTarget(world, pet, 400), { speed: 330, every: special.every });
petStrikes.clone = (world, pet, foe) => specialHit(world, pet.hero, foe, pet.hero.stats.special.power * pet.share * moreOf(pet.hero, "petDamage"), pet, { push: 40 });
// Smoke hides you a bit, so shots hurt less. Two clouds don't hide you twice.
const smokeCover = (world, hero) => 1 - Math.max(0, ...world.zones.filter((z) => z.kind === "smoke" && !z.done && farApart(hero, z) < z.r).map((z) => z.cover));

// ----- What they leave on the floor -----
Object.assign(friendlyZones, {
  whirl(world, zone) {
    const { hero } = zone, { special } = hero.stats;
    if (!isUp(hero)) { zone.done = true; hero.whirling = 0; return; }
    Object.assign(zone, { x: hero.x, y: hero.y });
    if (!zoneLives(world, zone)) {
      if (!extraOf(hero, "cyclone")) return;
      for (const foe of foesNear(world, zone, zone.r * 1.4)) if (!foe.about.boss && !foe.about.elite) stunFoe(world, foe, 0.5);
      waveOut(world, hero, zone, zone.r * 1.4, 1.4, "bigWave");
      return;
    }
    zone.tickWait -= tickSeconds;
    if (zone.tickWait > 0) return;
    zone.tickWait += special.every;
    for (const foe of foesNear(world, zone, zone.r)) specialHit(world, hero, foe, special.power * special.every * moreOf(hero, "whirlDamage"), hero, { push: 35 });
  },
  smoke(world, zone) {
    const { hero } = zone;
    if (zoneLives(world, zone)) { for (const foe of foesNear(world, zone, zone.r)) coolFoe(foe, zone.slow, 0.3); return; }
    if (!extraOf(hero, "hiddenExit") || !world.heroes.includes(hero)) return;
    waveOut(world, hero, zone, zone.r, 1, "smokeBoom");
    for (const friend of friendsInside(world, zone)) giveShield(world, friend, 0.06, 4);
  },
  echo(world, zone) { // Phantom Echo: your shadow pops a moment later
    if (!zoneLives(world, zone)) waveOut(world, zone.hero, zone, zone.r, zone.power, "smokeBoom");
  },
});
