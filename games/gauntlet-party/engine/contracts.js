// ===== CONTRACTS: counting, and paying the bonus =====
// world.contract is { id, count }, or null. It lives only in this adventure, so nothing is left over for the next one.
// It is finished when count reaches "need". Only the host's world counts, and friends' phones just show the number.
const contractDone = (contract) => !!contract && contract.count >= contracts[contract.id].need;

// Something happened that a contract might be waiting for, like "treasure" for an opened treasure chest.
function contractDid(world, what, x, y) {
  const { contract } = world;
  if (!contract || contractDone(contract) || contracts[contract.id].counts !== what) return; // already done? Then it can't pay twice
  contract.count++;
  tell(world, "contract", x, y, contract.count);
  if (contractDone(contract)) payContract(world);
}
// Paid right away, so you keep it even if the party loses later.
function payContract(world) {
  const { coins, luck, least } = tune.contract, { itemLevel: level, reward } = world.difficulty;
  for (const hero of world.heroes) world.grants.push({ pid: hero.person.pid, coins: coins * reward, item: rollItem(world.dice, { cls: hero.person.cls, level, luck, least }) });
}
