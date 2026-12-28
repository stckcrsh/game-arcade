// Runs the tests without a browser:  node games/wobble-arena/tests/run.js
// (Or just open tests/index.html in a browser.)
// To go faster, run parts at the same time:  run.js 1/4  runs the first of 4 parts.
const fs = require("fs"), path = require("path"), vm = require("vm");
const folder = path.join(__dirname, "..");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) {
  const full = path.join(__dirname, file);
  vm.runInThisContext(fs.readFileSync(full, "utf8"), { filename: path.relative(folder, full) });
}
const [part, parts] = (process.argv[2] || "1/1").split("/").map(Number);
vm.runInThisContext(`tests.splice(0, tests.length, ...tests.filter((_, i) => i % ${parts || 1} === ${(part || 1) - 1}))`);
const failed = vm.runInThisContext("runTests((line) => console.log(line))");
process.exit(failed ? 1 : 0);
