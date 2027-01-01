// ===== ROBOT PLAYERS, only for testing =====
// "smart" steps out of red paint and helps friends. "family" does too, but slower, and misses 4 out of 10. "masher" walks up and holds attack.
function robotInput(world, hero, style = "smart") {
  const input = { ...hero.input, x: 0, y: 0, attack: false, help: false, order: hero.input.order + 1 };
  const go = (x, y, speed = 1) => { const far = Math.hypot(x, y) || 1; input.x = (x / far) * speed; input.y = (y / far) * speed; };
  const walkTo = (spot) => { const way = wayTo(world, hero, { ...spot, slot: "robot" + hero.slot }); go(Math.cos(way), Math.sin(way)); };
  delete world.flows["robot" + hero.slot];
  if (hero.state === "down") { // in a safe room, everybody has to get to a door, so crawl there
    if (world.event && world.choice && world.choice.kind === "room" && !world.heroes.some((h) => h.helping === hero.slot)) walkTo(world.choice.options[0]);
    return input;
  }
  if (world.phase === "clear") {
    const fallen = style !== "masher" && world.heroes.find((h) => h.state === "down" && !h.away);
    if (fallen) { if (farApart(hero, fallen) < 70) input.help = true; else walkTo(fallen); return input; }
    if (world.chest && !world.chest.open) { walkTo(world.chest); return input; }
    if (!world.choice) return input;
    // Robots all like the same thing, and "slot 3" never agrees with anybody.
    const { id, options } = world.choice, mine = options[(id * 7 + (hero.slot === 3 ? 1 : 0)) % options.length];
    if (farApart(hero, mine) > 40) walkTo(mine);
    return input;
  }
  // Going for the crystal? Then it's more important, so it counts as closer.
  const far_ = (f) => farApart(hero, f) - (f.target === "crystal" && style !== "masher" ? 250 : 0);
  const foes = world.foes.filter((f) => !f.gone && f.spawning <= 0).sort((a, b) => far_(a) - far_(b)), foe = foes[0];
  const { attack } = hero.stats, { range } = attack;
  input.attack = !!foe && farApart(hero, foe) - foe.radius < range;
  if (foe && hero.stats.special && hero.specialWait <= 0 && farApart(hero, foe) < 260) input.specials = hero.input.specials + 1;
  if (style !== "masher") {
    const family = style === "family";
    const danger = world.zones.find((z) => z.foe && z.time > (family ? 0.42 : 0.22) && !(family && (z.id * 7919 + hero.slot * 31) % 10 < 4) && insideZone({ ...z, r: z.r + 22, half: z.half + (z.shape === "line" ? 18 : 0.15) }, hero, hero.radius)); // about how quickly a person reacts
    if (danger) { const x = hero.x - danger.x, y = hero.y - danger.y; if (danger.shape !== "circle") { const side = Math.sin(Math.atan2(y, x) - danger.angle) >= 0 ? 1 : -1; go(Math.cos(danger.angle + side * 1.57), Math.sin(danger.angle + side * 1.57)); } else go(x || 1, y); return input; }
    const trap = world.hazards.find((h) => h.about.damage && ["warn", "on"].includes(h.state) && !(family && (h.id * 7919 + hero.slot * 31) % 10 < 4 && h.time < 1) && inHazard(h, hero, 20));
    if (trap) { go(hero.x - trap.x || 1, hero.y - trap.y); return input; }
    const friend = world.heroes.filter((h) => h.state === "down").sort((a, b) => farApart(hero, a) - farApart(hero, b))[0];
    if (friend) { if (farApart(hero, friend) < 70) { input.help = true; input.attack = false; } else walkTo(friend); return input; }
    const heart = world.drops.find((d) => d.kind === "heart");
    if (heart && hero.hp < hero.stats.health * 0.6) { walkTo(heart); return input; }
  }
  // The first hero who is up lights the stones, and still swings at anybody close. The others guard.
  const stones = world.objective.stones.filter((s) => s.progress < 1).sort((a, b) => b.progress - a.progress || farApart(hero, a) - farApart(hero, b));
  if (stones.length && (!foe || heroesUp(world)[0] === hero)) { if (farApart(hero, stones[0]) > 40) walkTo(stones[0]); return input; }
  if (!foe) { go(world.room.w * 0.4 - hero.x, world.room.h / 2 - hero.y, 0.6); return input; }
  const far = farApart(hero, foe) - foe.radius, keep = attack.kind === "shot" ? 230 : Math.max(60, range - 60);
  if (far > Math.min(range * 0.85, keep + 60) || lineBlocked(world.room, hero.x, hero.y, foe.x, foe.y)) walkTo(foe);
  else if (style !== "masher" && far < keep * 0.6) go(hero.x - foe.x + (world.room.w / 2 - hero.x) * 0.4, hero.y - foe.y + (world.room.h / 2 - hero.y) * 0.4, 0.8);
  return input;
}
