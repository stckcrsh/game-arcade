// ===== OBJECTIVES: what you have to do to finish a room =====
// A door promises a prize (roomKinds in data/rooms.js) and a job to do. The job is one of these.
//   kinds: which kinds of room can have it      from: the earliest step of the adventure
//   chance: how many of those doors have it. If none of the others come up, it's "clear"
//   waves: exactly how many waves it needs, for 1 to 5 players      won: what we cheer when it's done
//   about: on the door. "tip" is for the start of the room, if that should say something else
// How each one works is in engine/objectives.js. The numbers to play with are in settings.js.
const objectives = {
  clear: { name: "Beat them all", icon: "👊", kinds: ["battle", "blessing", "treasure", "sanctuary", "elite", "boss"], from: 0, won: "All clear!" },
  survival: { name: "Hold on!", icon: "⏳", about: "Stay up until the time runs out", kinds: ["battle"], from: 1, chance: tune.survival.chance, waves: [3, 3, 3, 3, 3], won: "You held on!" },
  ritual: { name: "Light the stones!", icon: "🔮", about: "Stand in every circle to light it", kinds: ["blessing", "sanctuary"], from: 1, chance: tune.ritual.chance, won: "All the stones are lit!" },
  crystal: { name: "Guard the crystal!", icon: "💎", about: "Keep it safe for bonus coins", tip: "Hit a monster and it chases you instead!", kinds: ["treasure"], from: 1, chance: tune.crystal.chance, waves: [2, 3, 3, 3, 3], won: "You saved the crystal!" },
  safe: { name: "No fight", icon: "☕", kinds: ["merchant", "shrine", "mystery"], from: 0, won: "" }, // events. There's nothing to do but pick
};
const objectiveOrder = Object.keys(objectives);
