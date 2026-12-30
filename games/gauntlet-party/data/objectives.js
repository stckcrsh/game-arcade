// ===== OBJECTIVES: what you have to do to finish a room =====
// A door promises a prize (roomKinds in data/rooms.js) and a job to do. The job is one of these.
//   kinds: which kinds of room can have it      from: the earliest step of the adventure
//   chance: how many of those doors have it. If none of the others come up, it's "clear"
//   waves: exactly how many waves it needs      won: what we cheer when it's done
// How each one works is in engine/objectives.js. The numbers to play with are in settings.js.
const objectives = {
  clear: { name: "Beat them all", icon: "👊", kinds: ["battle", "blessing", "treasure", "sanctuary", "elite", "boss"], from: 0, won: "All clear!" },
  survival: { name: "Hold on!", icon: "⏳", about: "Stay up until the time runs out", kinds: ["battle"], from: 1, chance: tune.survival.chance, waves: 3, won: "You held on!" },
  ritual: { name: "Light the stones!", icon: "🔮", about: "Stand in every circle to light it", kinds: ["blessing", "sanctuary"], from: 1, chance: tune.ritual.chance, won: "All the stones are lit!" },
};
const objectiveOrder = Object.keys(objectives);
