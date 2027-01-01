// ===== TESTS FOR CONTRACTS =====
const contractWorld = (contract, count = 1, dungeon = "keep") => {
  const world = createWorld({ dungeon, contract, seed: 9 });
  for (let slot = 0; slot < count; slot++) addHero(world, { ...somebody("guardian", { pid: "contract" + slot }), slot });
  enterRoom(world, 0);
  return world;
};
// Win a treasure room the real way: beat the room, then walk to the chest.
function winTreasure(world, step) {
  enterRoom(world, world.dungeon.rooms.findIndex((r) => r.chest), step, "treasure");
  roomCleared(world);
  world.grants = [];
  Object.assign(world.heroes[0], { x: world.chest.x, y: world.chest.y });
  runFor(world, 0.5);
  check(world.chest.open, "the chest stayed shut");
}
test("every contract is complete, and only places with doors have them", () => {
  for (const id of contractOrder) { const c = contracts[id]; check(c.name && c.icon && c.about.includes(c.need) && c.counts && c.need > 0, id); }
  check(contractFits("treasure", "keep") && contractFits("treasure", "wilds"), "should fit");
  for (const place of ["ambush", "yard", "town"]) check(!contractFits("treasure", place) && !createWorld({ dungeon: place, contract: "treasure" }).contract, "shouldn't fit " + place);
  for (const bad of ["", "nope", "constructor", undefined, 5]) check(!contractWorld(bad).contract, "took " + bad);
});
test("Treasure Hunters counts each chest once and pays every hero once", () => {
  const world = contractWorld("treasure", 3);
  enterRoom(world, 1, 1, "battle"); roomCleared(world); runFor(world, 0.5);
  check(world.contract.count === 0, "a battle counted");
  winTreasure(world, 2);
  check(world.contract.count === 1 && !world.grants.length, "after one chest: " + world.contract.count);
  runFor(world, 1); check(world.contract.count === 1, "one chest counted twice");
  winTreasure(world, 4);
  const paid = world.grants.filter((g) => g.item && g.coins === tune.contract.coins * world.difficulty.reward);
  check(contractDone(world.contract) && new Set(paid.map((g) => g.pid)).size === 3 && paid.length === 3, "paid " + paid.length);
  check(paid.every((g) => goodItem(g.item, "guardian") && g.item.r >= tune.contract.least), "strange bonus");
  winTreasure(world, 6);
  check(world.contract.count === 2 && !world.grants.some((g) => g.item && g.coins), "paid again");
});
test("without a contract nothing changes, and a new adventure starts without one", async () => {
  const world = contractWorld(""); winTreasure(world, 2); winTreasure(world, 4);
  check(world.contract === null && !world.news.some((n) => n.type === "contract"), "counted anyway");
  const host = createHost({ person: somebody(), dungeon: "keep" });
  host.pickContract("nope"); check(host.contract === "", "took a strange one");
  host.pickContract("treasure"); host.start();
  check(host.world.contract.id === "treasure", "didn't start");
  host.pickContract(""); check(host.contract === "treasure", "changed in the middle");
  host.endRun(false);
  check(host.contract === "" && !host.world.contract && host.last.contract === "treasure" && host.last.count === 0, "left over");
  host.start(); check(!host.world.contract, "came back by itself");
});
test("broken contract messages are ignored", () => {
  const packed = JSON.parse(JSON.stringify(packFrame(contractWorld("treasure"))));
  check(readFrame(packed).contract.id === "treasure", "lost it");
  for (const m of [undefined, null, 5, [], [0], [9, 0], [-1, 0], [0, 3], [0, -1], [0, 0.5], "x"]) check(readFrame({ ...packed, m }) === null, "took " + JSON.stringify(m));
  const host = createHost({ person: somebody(), dungeon: "keep" });
  for (const contract of [5, "nope", "constructor", undefined]) check(readParty({ ...packParty(host), contract }).contract === "", "took party " + contract);
});
test("five phones see the same contract over shaky internet, also after joining again, and losing keeps the bonus", async () => {
  const { net, host, guests, all } = await friends(5, { delay: 0.08, shake: 0.06, repeat: 0.3 }, "keep");
  const heroes = all.map((s) => tidyHero({ id: (s.isHost ? s.seats[0].person : s.person).pid, cls: (s.isHost ? s.seats[0].person : s.person).cls }));
  all.forEach((s, i) => s.listeners.push((item) => { if (item.type === "reward") takeReward(heroes[i], item.reward); }));
  host.pickContract("treasure"); ticking(net, all, 0.5);
  check(guests.every((g) => g.contract === "treasure"), "friends don't see it on the map");
  host.start(); ticking(net, all, 0.5);
  const open = (step) => {
    enterRoom(host.world, host.world.dungeon.rooms.findIndex((r) => r.chest), step, "treasure"); roomCleared(host.world);
    ticking(net, all, 2, () => { if (!host.world.chest.open) Object.assign(host.world.heroes[0], { x: host.world.chest.x, y: host.world.chest.y }); });
  };
  open(2);
  check(guests.every((g) => g.getView().contract.count === 1), "different numbers");
  const before = heroes.map((h) => h.coins);
  net.unplug("guest1");
  const back = createGuest({ code: "BCDFG", person: guests[0].person }); back.listeners.push((item) => { if (item.type === "reward") takeReward(heroes[1], item.reward); });
  back.join(net.open("again")); await rest();
  all[1] = back; ticking(net, all, 2);
  check(back.getView().contract.count === 1, "came back to a different number");
  open(4); ticking(net, all, 2);
  check(heroes.every((h, i) => h.coins - before[i] === tune.contract.coins), "coins: " + heroes.map((h, i) => h.coins - before[i]));
  const kept = heroes.map((h) => h.coins);
  host.world.phase = "fight"; host.world.heroes.forEach((h) => fallDown(host.world, h)); ticking(net, all, 6);
  check(host.phase === "camp" && all.every((s) => s.last.contract === "treasure" && s.last.count === 2 && !s.last.won), "wrong ending");
  check(heroes.every((h, i) => h.coins >= kept[i]), "lost coins");
});
