// ===== THE WORLD MAP: where every place is =====
// To add a new place to the game:
//   1. make its rooms in its own file, like data/wilds.js, with a "tier" one higher than the last place
//   2. in data/rooms.js, add its name to "adventures" and raise "lastTier"
//   3. add one line here. Then the gate, the map and the path to it all work by themselves.
// "x" and "y" go from 0 to 100: x is how far right, y is how far down.
// "land" is the color of the ground, and "bits" are the little pictures standing on it.
const worldMap = {
  town: { x: 11, y: 74, land: "#8edb63", bits: ["🌼", "🌷"] },
  places: {
    ambush: { x: 14, y: 27, land: "#b7d957", bits: ["⛺", "🌾"] },
    keep: { x: 37, y: 50, land: "#a99bd6", bits: ["🕯️", "🪨"] },
    wilds: { x: 62, y: 74, land: "#3fa65a", bits: ["🌲", "🍄"] },
  },
  // Clouds hide places we haven't made yet. When you make one, move its spot up into "places".
  clouds: [{ x: 64, y: 25 }, { x: 88, y: 50 }, { x: 89, y: 15 }],
};
// The path goes from the town to the easiest place, then to the next one, and on to the clouds.
const mapRoad = () => [worldMap.town, ...adventures.filter((id) => dungeons[id].tier).sort((a, b) => dungeons[a].tier - dungeons[b].tier).map((id) => worldMap.places[id]), ...worldMap.clouds];
