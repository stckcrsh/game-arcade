// Runs the tests without a browser:  node games/gauntlet-party/tests/run.js
// Add a word to run only tests with that word in the name:  run.js revive
const fs = require("fs"), path = require("path"), vm = require("vm");
const page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
for (const [, file] of page.matchAll(/<script src="([^"]+)"/g)) {
  const full = path.join(__dirname, file);
  vm.runInThisContext(fs.readFileSync(full, "utf8"), { filename: full });
}
vm.runInThisContext("runTests")((line) => console.log(line), process.argv[2]).then((failed) => process.exit(failed ? 1 : 0));
