// Runs the tests without a browser:  node games/wobble-arena/tests/run.js
// (Or just open tests/index.html in a browser.)
const fs = require("fs"), path = require("path"), vm = require("vm");
const folder = path.join(__dirname, "..");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) {
  const full = path.join(__dirname, file);
  vm.runInThisContext(fs.readFileSync(full, "utf8"), { filename: path.relative(folder, full) });
}
const failed = vm.runInThisContext("runTests((line) => console.log(line))");
process.exit(failed ? 1 : 0);
