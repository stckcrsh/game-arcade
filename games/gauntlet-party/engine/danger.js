// ===== DANGER: who a monster goes after, and who may attack right now =====
// Every attack in data/monsters.js says what kind of "danger" it is. Small ones may come a few at a time.
// The other kinds need permission first, so a hero never has to dodge everything at once.
// Nobody has to give a permission back. We just look at what is happening right now, so when a
// monster gets popped, stunned or sent home, its turn is free again by itself.
const attacking = (foe) => foe.act === "windup" || foe.act === "rush";
const dangerOf = (attack) => (attack && attack.danger) || "small";

// Everything that is about to hurt somebody: [{ foe, kind, at }]. Three bombs thrown together count as one.
function dangersNow(world) {
  const list = world.foes.filter((f) => !f.gone && attacking(f)).map((f) => ({ foe: f, kind: dangerOf(f.attack), at: f.target }));
  const thrown = new Set(world.zones.filter((z) => z.thrown && !z.done).map((z) => z.blow)); // still in the air, even if the thrower is gone
  for (const blow of thrown) list.push({ foe: blow.foe, kind: dangerOf(blow.attack), at: blow.at });
  return list;
}
// Is it this monster's turn? Bosses never have to ask, but everybody else waits for them.
function mayAttack(world, foe, attack, hero) {
  if (foe.about.boss) return true;
  const kind = dangerOf(attack), now = dangersNow(world).filter((d) => d.foe !== foe), limits = tune.danger, size = world.size - 1;
  if (kind === "small") return now.filter((d) => d.kind === "small" && d.at === hero.slot).length < limits.small[size];
  // Clouds and webs that are still on the floor take up room too.
  if (attack.leaves && world.hazards.filter((h) => h.lasts && h.kind === attack.leaves).length >= limits.onFloor[size]) return false;
  const serious = now.filter((d) => d.kind !== "small"), last = world.lastDanger[hero.slot];
  return serious.length < limits.together[size] && serious.filter((d) => d.kind === kind).length < limits[kind][size] && !(world.time - last < limits.gap);
}

// ----- Picking a hero -----
// The closest one, but Guardians look a bit more annoying, a hero with lots of monsters already looks
// less fun, and after a while chasing the same hero gets boring. So nobody gets chased forever.
// Bosses are slow and only look at who is closest.
function pickTarget(world, foe) {
  const up = heroesUp(world), [crystal] = theCrystal(world);
  if (foe.decoyLeft > 0 && up.length && world.allies.includes(foe.decoy)) { foe.target = foe.decoy.slot; return foe.decoy; } // "look, a ghost!"
  if (crystal && foe.wantsCrystal && foe.lured <= 0 && up.length) { foe.target = crystal.slot; return crystal; }
  foe.thinkWait -= tickSeconds;
  const now = up.find((h) => h.slot === foe.target);
  if (now && foe.thinkWait > 0) return now;
  foe.thinkWait = 0.8 + world.dice() * 0.6;
  const { crowd, bored, boredAfter } = foe.about.boss ? { crowd: 0, bored: -40, boredAfter: 0 } : tune.danger, chasers = (h) => world.foes.filter((f) => f !== foe && !f.gone && f.target === h.slot).length;
  const score = (h) => farApart(foe, h) - (h.person.cls === "guardian" ? 70 : 0) + chasers(h) * crowd + (h !== now ? 0 : foe.focus > boredAfter ? bored : -40);
  const hero = up.map((h) => [score(h), h]).sort((a, b) => a[0] - b[0]).map(([, h]) => h)[0] || null;
  if (hero !== now) foe.focus = 0;
  foe.target = hero ? hero.slot : -1;
  return hero;
}
