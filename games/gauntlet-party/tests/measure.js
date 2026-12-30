// Plays the dungeon with robots many times and prints how it went. For tuning the numbers.
//   node measure.js <players> <difficulty 0-2> <level> <games> <smart|masher> [class for everybody, or mix] [keep|wilds] [special, like juggernaut]
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"));
const [players = 1, difficulty = 0, level = 1, games = 10, style = "smart", cls = "", place = "keep", spec = ""] = process.argv.slice(2);
globalThis.job = { players: +players, difficulty: +difficulty, level: +level, games: +games, style, cls: cls === "mix" ? "" : cls, place, spec };
console.log(vm.runInThisContext(`(() => {
  const mix = ["guardian", "ranger", "elementalist", "ranger", "guardian"], runs = [], lostIn = {};
  for (let i = 0; i < job.games; i++) {
    const list = Array.from({ length: job.players }, (_, n) => job.cls || mix[(n + i) % 5]);
    const run = robotRun(list, { dungeon: job.place, difficulty: job.difficulty, level: job.level, seed: i * 77 + 5, style: job.style, spec: job.spec });
    runs.push(run);
    if (!run.won) lostIn[run.world.step + 1] = (lostIn[run.world.step + 1] || 0) + 1;
  }
  const won = runs.filter((r) => r.won), mean = (list) => list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : "-";
  return [job.place, job.players + "p", difficulties[job.difficulty].name, "lv" + job.level, job.style, (job.cls || "mixed") + (job.spec ? " " + job.spec : ""), "won " + won.length + "/" + runs.length, "minutes " + (won.length ? (mean(won.map((r) => r.seconds)) / 60).toFixed(1) : "-"),
    "downs " + mean(runs.map((r) => r.world.stats.downs)), "hits " + mean(runs.map((r) => r.world.stats.hits)), "rooms(s) " + (won[0] ? won[0].times.join(",") : "-"), "crowd " + Math.max(...runs.map((r) => r.crowd)), "lost in " + JSON.stringify(lostIn), "powers " + mean(runs.map((r) => r.world.boons.length))].join(" | ");
})()`));
