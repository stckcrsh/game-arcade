// ===== ROOMS: the maps =====
// Heroes come in on the left and leave on the right. Blocks are [x, y, width, height, kind].
// Walls and crates stop walking and shots. Water only stops walking.
// Waves are lists of [monster, how many for one player]. Bigger parties get more.
// "doors" is how far along the back wall each door stands. "stones" is the same for the power
// stones, which stand across the middle. "chest" is where treasure goes. "from" is the earliest
// step of the adventure that can use this map.
// "hazards" are [kind, x, y] of the middle (data/hazards.js says what they do).
// Who you fight comes from data/recipes.js, unless a room has its own "waves".
const dungeons = {
  yard: {
    name: "Training Yard", yard: true,
    rooms: [{ name: "Training Yard", look: "grass", w: 1200, h: 760, blocks: [[540, 130, 90, 70, "crate"], [560, 560, 130, 60, "crate"], [860, 330, 70, 110, "wall"]], waves: [] }],
  },
  ambush: {
    name: "Goblin Ambush", icon: "⚔️", about: "One big fight. Good when time is short.",
    rooms: [
      {
        name: "The Clearing", look: "grass", w: 1400, h: 860, blocks: [[420, 210, 110, 70, "crate"], [420, 580, 110, 70, "crate"], [850, 370, 80, 130, "wall"], [1080, 170, 90, 70, "crate"], [1080, 630, 90, 70, "crate"]],
        waves: [[["goblin", 3]], [["goblin", 2], ["slime", 1]], [["shieldbearer", 1], ["goblin", 2]], [["bomber", 1], ["goblin", 3]], [["shaman", 1], ["shieldbearer", 1], ["goblin", 2]]],
      },
    ],
  },
};
dungeons.keep = {
  name: "Forgotten Crypt", icon: "🏰", about: "Watch the floor for spikes. King Mudwhump moved in at the end!", biome: "crypt", tier: 1, champion: "champion", minion: "goblin",
  tip: "Spikes shake before they pop up!",
  // You always start in the first map and end in the boss's room. The party picks everything between.
  // How much fighting each step has. Maps get more or fewer monsters to match it.
  steps: [78, 72, 90, 95, 112, 112, 130, 165, 0],
  rooms: [
    {
      name: "Front Gate", look: "stone", w: 1250, h: 760, blocks: [[480, 150, 80, 90, "wall"], [480, 520, 80, 90, "wall"], [840, 330, 100, 70, "crate"]],
      doors: [640, 880, 1120], stones: [260, 490, 720], chest: [640, 380],
      hazards: [["spikes", 700, 590], ["spikes", 1010, 590]],
    },
    {
      name: "Mushroom Hall", look: "moss", w: 1500, h: 800, blocks: [[380, 330, 150, 130, "water"], [760, 120, 80, 150, "wall"], [760, 530, 80, 150, "wall"], [1120, 340, 110, 80, "crate"]],
      doors: [930, 1160, 1390], stones: [625, 828, 1030], chest: [960, 400], from: 1,
      hazards: [["spikes", 620, 250], ["keg", 700, 600], ["keg", 1090, 250]],
    },
    {
      name: "Guard Room", look: "stone", w: 1300, h: 820, blocks: [[420, 160, 110, 70, "crate"], [420, 590, 110, 70, "crate"], [700, 350, 70, 130, "wall"], [980, 160, 110, 70, "crate"], [980, 590, 110, 70, "crate"]],
      doors: [610, 850, 1180], stones: [600, 870, 1090], chest: [900, 410], from: 1,
      hazards: [["spikes", 735, 250], ["spikes", 735, 600], ["keg", 560, 640]],
    },
    {
      name: "Treasure Nook", look: "gold", w: 1100, h: 700, blocks: [[380, 120, 100, 80, "crate"], [380, 510, 100, 80, "crate"]],
      doors: [570, 790, 1010], stones: [330, 550, 770], chest: [620, 350], from: 1,
      hazards: [["spikes", 640, 560], ["rubble", 700, 300]],
    },
    {
      name: "Powder Store", look: "ember", w: 1500, h: 840, blocks: [[360, 170, 120, 80, "crate"], [360, 580, 120, 80, "crate"], [720, 360, 130, 90, "crate"], [1080, 170, 120, 80, "crate"], [1080, 580, 120, 80, "crate"]],
      doors: [560, 780, 1000], stones: [950, 1170, 1390], chest: [980, 420], from: 2,
      hazards: [["keg", 620, 250], ["keg", 620, 600], ["keg", 930, 260], ["keg", 930, 620], ["keg", 1260, 640]],
    },
    {
      name: "Slime Pits", look: "slime", w: 1500, h: 860, blocks: [[360, 140, 190, 170, "water"], [360, 550, 190, 170, "water"], [860, 330, 220, 190, "water"]],
      doors: [800, 1040, 1280], stones: [330, 545, 760], chest: [700, 430], from: 2,
      hazards: [["spikes", 700, 260], ["spikes", 700, 640], ["keg", 1220, 650]],
    },
    {
      name: "Drum Room", look: "ember", w: 1350, h: 820, blocks: [[520, 340, 80, 140, "wall"], [900, 140, 80, 140, "wall"], [900, 540, 80, 140, "wall"]],
      doors: [330, 570, 810], stones: [700, 920, 1140], chest: [760, 410], from: 3,
      hazards: [["rubble", 500, 300], ["rubble", 1000, 500], ["keg", 740, 620]],
    },
    {
      name: "The Long Hall", look: "gold", w: 1900, h: 780, blocks: [[400, 180, 80, 80, "wall"], [400, 520, 80, 80, "wall"], [820, 330, 120, 120, "water"], [1240, 180, 80, 80, "wall"], [1240, 520, 80, 80, "wall"]],
      doors: [620, 860, 1100], stones: [1050, 1290, 1530], chest: [1650, 390], from: 4,
      hazards: [["spikes", 640, 600], ["spikes", 1060, 230], ["rubble", 1300, 400], ["keg", 1060, 620], ["keg", 1500, 230]],
    },
    { name: "Mudwhump's Throne", look: "throne", w: 1350, h: 900, blocks: [[260, 140, 80, 80, "wall"], [260, 680, 80, 80, "wall"], [1080, 140, 80, 80, "wall"], [1080, 680, 80, 80, "wall"]], waves: [[["mudwhump", 1]]] },
    // The room for events comes after the boss's room, so all the other maps keep their numbers. "stall" is where the shop stands.
    { name: "The Cozy Cellar", look: "gold", w: 1100, h: 660, safe: true, blocks: [], doors: [270, 550, 830], stones: [290, 550, 810], chest: [550, 330], stall: [410, 330] },
  ],
};
const adventures = ["keep", "wilds", "ambush"]; // the ones on the map. data/map.js says where they are

// ===== KINDS OF ROOM: what the doors promise =====
// Keep "about" short enough for one line, or the sign hides behind the message bar on phones.
// "chance" is how often a door has this kind. "fight" makes the room easier or harder.
// "alone" means it never comes twice in a row. "from" is the earliest step that can have it.
const roomKinds = {
  battle: { name: "Battle", icon: "⚔️", color: "#ffb36b", about: "XP and maybe loot", chance: 2.5, fight: 1, from: 0 },
  blessing: { name: "Blessing", icon: "✨", color: "#d99bff", about: "A power for everybody", chance: 3.5, fight: 1, from: 1 },
  treasure: { name: "Treasure", icon: "🎁", color: "#ffd24a", about: "A chest for everybody", chance: 2, fight: 1, from: 1, alone: true },
  sanctuary: { name: "Sanctuary", icon: "💚", color: "#7ee787", about: "Easy fight, big heal", chance: 2, fight: 0.55, from: 1, alone: true, heal: 0.35 },
  // A champion, more XP, and treasure drops more often and is better.
  elite: { name: "Elite", icon: "💪", color: "#ff7a66", about: "Champion! More loot", chance: 2.2, fight: 0.8, from: 2, champions: [1, 1, 1, 2, 2], xp: 1.6, loot: 3, luck: 1.2 },
  // Safe rooms. No "chance" here, because tune.events in settings.js says how often they come (data/events.js).
  merchant: { name: "Shop", icon: "🛒", color: "#5ecbff", about: "Spend your own coins", chance: 0, fight: 0, from: 0, event: true },
  shrine: { name: "Shrine", icon: "🕯️", color: "#d99bff", about: "A blessing or a bargain", chance: 0, fight: 0, from: 0, event: true },
  mystery: { name: "Mystery Chest", icon: "❓", color: "#ffd24a", about: "Safe chest or risky chest?", chance: 0, fight: 0, from: 0, event: true },
  gate: { name: "World Gate", icon: "🌍", color: "#ffd24a", about: "Stand here to pick a place!", chance: 0, fight: 0, from: 0 }, // only in town
  boss: { name: "The Boss", icon: "👑", color: "#ff8ac2", about: "The last fight!", chance: 0, fight: 1, from: 0 },
};
const kindOrder = Object.keys(roomKinds);

// Beating a place opens the next one. "tier" on a hero is the hardest place they have beaten.
// Everybody in the party needs it open, so bigger heroes can help a new friend catch up.
const lastTier = 2;
const placeOpen = (id, people) => people.every((p) => (dungeons[id].tier || 0) <= (p.tier || 0) + 1);
const stepsIn = (dungeon) => (dungeon.steps || dungeon.rooms).length;
