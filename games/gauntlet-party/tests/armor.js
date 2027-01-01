// How long does it take to crack armor, pop a bubble and beat the monster? One hero alone against one monster (or a Shaman and a friend).
//   node armor.js [fights for each line, like 20]
// It only watches, so it gives fair numbers for an old version too.
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"));
globalThis.job = { fights: +process.argv[2] || 20 };
console.log(vm.runInThisContext(`(() => {
  const gear = (b, level) => (b ? [{ b, r: level > 9 ? 3 : 1, l: Math.min(10, level) }] : []);
  // [what it's called, class, special, level, difficulty, weapon]
  const builds = [
    ["new, sword", "guardian", "", 1, 0], ["new, bow", "ranger", "", 1, 0], ["new, staff", "elementalist", "", 1, 0],
    ["level 5, sword", "guardian", "sentinel", 5, 1], ["level 5, bow", "ranger", "", 5, 1],
    ["level 12, hammer + slam", "guardian", "juggernaut", 12, 2, "stonebreaker"], ["level 12, sword", "guardian", "sentinel", 12, 2], ["level 12, fire", "elementalist", "pyromancer", 12, 2],
  ];
  const line = (words) => words.map((w, i) => (i ? String(w).padStart(18) : w.padEnd(26))).join(""), lines = [line(["seconds (middle one)", "brute: crack", "brute: beaten", "shield: beaten", "bubble: pop", "friend: beaten"])];
  const middle = (list) => (list.length ? list.sort((a, b) => a - b)[list.length >> 1].toFixed(1) : "-");
  for (const [name, cls, spec, level, difficulty, weapon] of builds) {
    const times = { crack: [], brute: [], shieldbearer: [], pop: [], friend: [] };
    for (const kind of ["brute", "shieldbearer", "friend"]) for (let i = 0; i < job.fights; i++) {
      const world = createWorld({ dungeon: "keep", difficulty, seed: i * 31 + 3 }), id = specs[spec] ? spec : specIdOf({ cls, level, spec: "" });
      const hero = addHero(world, { ...somebody(cls, { level, spec: id, ranks: guidedRanks(id, level), worn: gear(weapon, level) }), slot: 0 }) || world.heroes[0];
      enterRoom(world, 0, 1, "battle");
      Object.assign(world, { quiet: true, waves: [], queue: [], foes: [], hazards: [], room: { ...world.room, blocks: [] } });
      Object.assign(hero, { x: 400, y: 400 });
      const foe = addFoe(world, kind === "friend" ? "boar" : kind, 640, 400); if (kind === "friend") addFoe(world, "briar", 760, 440);
      let start = 0, wrapped = 0;
      while (!foe.gone && world.time < 90) {
        hero.hp = hero.stats.health; hero.input = robotInput(world, hero, "family"); stepWorld(world);
        if (!start && foe.hp < foe.maxHp) start = world.time; if (!start && world.news.some((n) => n.type === "guard")) start = world.time;
        if (foe.bubble > 0 && !wrapped) wrapped = world.time;
        for (const n of world.news) { if (n.type === "armorBreak") times.crack.push(world.time - start); if (n.type === "bubblePop" && wrapped) { times.pop.push(world.time - wrapped); wrapped = 0; } }
        world.news = [];
      }
      times[kind].push(world.time - start);
    }
    lines.push(line([name, middle(times.crack), middle(times.brute), middle(times.shieldbearer), middle(times.pop), middle(times.friend)]));
  }
  return lines.join("\\n");
})()`));
