// Robots play one adventure after another, keeping their levels and gear.
//   node career.js <players> <seed> [difficulties like 0,0,1,1,2,2]
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"));
const [players = 1, seed = 1, plan = "0,0,1,1,2,2"] = process.argv.slice(2);
globalThis.job = { players: +players, seed: +seed, plan: plan.split(",").map(Number) };
console.log(vm.runInThisContext(`(() => {
  const mix = ["guardian", "ranger", "elementalist"], list = Array.from({ length: job.players }, (_, i) => mix[(i + job.seed) % 3]);
  const heroes = list.map((cls, i) => tidyHero({ id: "career" + i, cls })), lines = [job.players + " family robots: " + list.join(", ")];
  job.plan.forEach((difficulty, i) => {
    const before = heroes[0].level, bag = heroes.reduce((n, h) => n + h.bag.length, 0), run = robotRun(list, { difficulty, seed: job.seed * 50 + i, style: "family", heroes });
    heroes.forEach((h) => { wearBest(h); if (h.level >= 5 && oldTalents[h.cls]) h.talent = (job.seed + i) % 3; });
    lines.push("  " + difficulties[difficulty].name.padEnd(7) + (run.won ? "won " : "lost in room " + (run.world.step + 1)) + " " + (run.seconds / 60).toFixed(1) + " min, level " + before + " -> " + heroes[0].level + ", " + ((heroes.reduce((n, h) => n + h.bag.length, 0) - bag) / job.players).toFixed(1) + " items each, " + heroes[0].coins + " coins, downs " + run.world.stats.downs);
  });
  return lines.join("\\n");
})()`));
