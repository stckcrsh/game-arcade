// Robots play ONE room many times, and this prints how the fights went. For comparing before and after a change.
//   node fights.js [rooms, like 60] [style: family, smart or masher]
// It only watches, so it gives fair numbers for an old version too.
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"));
const [rooms = 60, style = "family"] = process.argv.slice(2);
globalThis.job = { rooms: +rooms, style };
console.log(vm.runInThisContext(`(() => {
  const mix = ["guardian", "ranger", "elementalist", "berserker", "warden"];
  // [what it's called, the place, the step, difficulty, level, how many heroes, one class for everybody]
  const plans = [
    ["easy room, 1 sword", "keep", 1, 0, 1, 1, "guardian"], ["easy room, 1 bow", "keep", 1, 0, 1, 1, "ranger"], ["easy room, 2 friends", "keep", 1, 0, 1, 2], ["easy room, 5 friends", "keep", 1, 0, 1, 5],
    ["middle room, 1 sword", "keep", 4, 1, 5, 1, "guardian"], ["middle room, 1 bow", "keep", 4, 1, 5, 1, "ranger"], ["middle room, 2 friends", "keep", 4, 1, 5, 2], ["middle room, 5 friends", "keep", 4, 1, 5, 5],
    ["hard room, 3 friends", "keep", 6, 2, 12, 3], ["wilds room, 1 sword", "wilds", 3, 0, 4, 1, "guardian"], ["wilds room, 3 friends", "wilds", 3, 0, 4, 3],
  ];
  const lines = ["room".padEnd(24) + ["lost", "seconds", "hits each", "downs", "monsters", "attacks", "never attacked"].map((w) => w.padStart(15)).join("")];
  for (const [name, dungeon, step, difficulty, level, size, cls] of plans) {
    const sum = { lost: 0, seconds: 0, hits: 0, downs: 0, monsters: 0, attacks: 0, lazy: 0 };
    for (let i = 0; i < job.rooms; i++) {
      const world = createWorld({ dungeon, difficulty, seed: i * 131 + 7 });
      for (let slot = 0; slot < size; slot++) { const who = cls || mix[(slot + i) % 5], spec = specIdOf({ cls: who, level, spec: "" }); addHero(world, { ...somebody(who, { level, spec, ranks: guidedRanks(spec, level) }), slot }); }
      enterRoom(world, i % (dungeons[dungeon].rooms.length - 2), step, "battle");
      const seen = new Map();
      while (world.phase === "fight" && world.time < 240) {
        for (const hero of world.heroes) hero.input = robotInput(world, hero, job.style);
        stepWorld(world);
        for (const foe of world.foes) { // an attack counts when it is finished, not when it is stopped
          const old = seen.get(foe.id) || { act: "", did: 0 };
          if (foe.act !== old.act && ["recover", "dizzy"].includes(foe.act)) old.did++;
          old.act = foe.act;
          seen.set(foe.id, old);
        }
        world.news = [];
      }
      const all = [...seen.values()];
      sum.lost += world.phase === "lost"; sum.seconds += world.time; sum.hits += world.stats.hits / size; sum.downs += world.stats.downs;
      sum.monsters += all.length; sum.attacks += all.reduce((n, f) => n + f.did, 0); sum.lazy += all.filter((f) => !f.did).length;
    }
    const mean = (n) => (n / job.rooms).toFixed(1);
    lines.push(name.padEnd(24) + [sum.lost + "/" + job.rooms, mean(sum.seconds), mean(sum.hits), mean(sum.downs), mean(sum.monsters), mean(sum.attacks), Math.round(sum.lazy / sum.monsters * 100) + "%"].map((w) => String(w).padStart(15)).join(""));
  }
  return lines.join("\\n");
})()`));
