// ===== CONTRACTS: a bonus goal for the whole party =====
// The host picks one on the World Map, or none. Finish it together and everybody gets extra treasure.
// If you don't finish it, you lose nothing.
//   counts: what makes the number go up (engine/contracts.js)      need: how many times
// The bonus itself is "contract" in settings.js.
const contracts = {
  treasure: { name: "Treasure Hunters", icon: "🎁", about: "Open 2 treasure room chests", counts: "treasure", need: 2 },
};
const contractOrder = Object.keys(contracts);
// A place without doors to pick from (like the Goblin Ambush) is too short for a contract.
const contractFits = (id, place) => Object.hasOwn(contracts, id) && !!dungeons[place].steps;
