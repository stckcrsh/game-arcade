// ===== RECIPES: which monsters fight as a team =====
// A few monsters that work together are more fun than a big crowd of the same one.
// Each line of a wave is [monster, how many for 1, 2, 3, 4 and 5 players].
// "from" and "to" are the steps of the adventure that can have it. "swarm" ones are crowds, just sometimes.
// "extra" is who else comes on Heroic.
const recipes = {
  crypt: [
    { name: "Gate Guards", from: 0, to: 0, extra: "goblin", waves: [[["goblin", 2, 3, 3, 4, 5]], [["goblin", 2, 2, 3, 4, 4], ["archer", 1, 1, 1, 1, 2]], [["goblin", 1, 2, 3, 3, 4], ["shieldbearer", 1, 1, 1, 2, 2]]] },
    { name: "Shield Wall", from: 1, to: 3, extra: "goblin", waves: [[["shieldbearer", 1, 1, 2, 2, 2], ["archer", 1, 1, 1, 2, 3]], [["shieldbearer", 1, 2, 2, 2, 3], ["archer", 1, 1, 2, 2, 2], ["goblin", 0, 1, 1, 2, 2]]] },
    { name: "Heavy Hands", from: 1, to: 4, extra: "archer", waves: [[["goblin", 2, 3, 4, 5, 6]], [["brute", 1, 1, 1, 1, 2], ["goblin", 1, 2, 3, 4, 4]]] },
    { name: "Slime Flood", from: 1, to: 7, swarm: true, extra: "slime", waves: [[["slime", 2, 3, 4, 5, 6]], [["slime", 1, 2, 2, 3, 4], ["blob", 3, 4, 6, 7, 8]]] },
    { name: "Stampede", from: 2, to: 5, extra: "archer", waves: [[["boar", 1, 1, 2, 2, 2], ["archer", 1, 1, 1, 2, 3]], [["boar", 1, 2, 2, 2, 3], ["goblin", 1, 2, 2, 3, 4]]] },
    { name: "Cobweb Corner", from: 2, to: 6, extra: "goblin", waves: [[["spider", 1, 1, 1, 2, 2], ["goblin", 1, 2, 3, 3, 4]], [["spider", 1, 1, 2, 2, 3], ["archer", 1, 1, 1, 2, 2], ["goblin", 0, 1, 1, 2, 2]]] },
    { name: "Bomb Squad", from: 2, to: 6, extra: "goblin", waves: [[["bomber", 1, 2, 2, 2, 3], ["shieldbearer", 1, 1, 2, 2, 3]], [["bomber", 1, 1, 2, 2, 2], ["boar", 1, 1, 1, 2, 2], ["goblin", 0, 1, 1, 2, 3]]] },
    { name: "Drum Circle", from: 3, to: 7, extra: "shieldbearer", waves: [[["shaman", 1, 1, 1, 1, 2], ["shieldbearer", 1, 1, 2, 3, 3]], [["shaman", 1, 1, 1, 1, 1], ["brute", 1, 1, 1, 1, 2], ["archer", 0, 1, 2, 2, 3]]] },
    { name: "Goblin Parade", from: 3, to: 7, swarm: true, extra: "goblin", waves: [[["goblin", 3, 5, 6, 8, 10]], [["goblin", 3, 4, 6, 7, 9], ["imp", 2, 3, 4, 5, 6]]] },
    { name: "Crossfire", from: 4, to: 7, extra: "shieldbearer", waves: [[["archer", 2, 2, 3, 3, 4], ["shieldbearer", 1, 1, 2, 2, 3]], [["archer", 1, 2, 2, 2, 3], ["brute", 1, 1, 1, 2, 2], ["boar", 0, 1, 1, 1, 2]]] },
    { name: "The King's Best", from: 5, to: 7, extra: "archer", waves: [[["shieldbearer", 1, 2, 2, 2, 3], ["archer", 1, 1, 2, 2, 3]], [["boar", 1, 1, 2, 2, 3], ["bomber", 1, 1, 1, 2, 2]], [["brute", 1, 1, 1, 2, 2], ["shaman", 0, 1, 1, 1, 1], ["goblin", 1, 1, 2, 3, 4]]] },
  ],
  wilds: [
    { name: "First Steps", from: 0, to: 0, extra: "sporeling", waves: [[["sporeling", 2, 3, 3, 4, 5]], [["spider", 1, 1, 1, 2, 2], ["sporeling", 1, 2, 3, 3, 4]], [["thornArcher", 1, 1, 1, 2, 2], ["sporeling", 1, 2, 3, 3, 4]]] },
    { name: "Sticky Situation", from: 1, to: 4, extra: "sporeling", waves: [[["spider", 1, 2, 2, 2, 3], ["thornArcher", 1, 1, 1, 2, 3]], [["spider", 1, 1, 2, 2, 2], ["sporeling", 2, 2, 3, 4, 5]]] },
    { name: "Old Growth", from: 1, to: 5, extra: "sporeling", waves: [[["sporeling", 2, 3, 4, 4, 5], ["spider", 0, 0, 0, 1, 1]], [["treant", 1, 1, 1, 1, 1], ["spider", 0, 1, 1, 2, 2], ["sporeling", 1, 1, 2, 2, 3]]] },
    { name: "Boar Trail", from: 2, to: 6, extra: "thornArcher", waves: [[["boar", 1, 1, 2, 2, 3], ["sporeling", 1, 2, 2, 3, 3]], [["boar", 1, 1, 1, 2, 2], ["thornArcher", 1, 2, 2, 2, 3]]] },
    { name: "Ribbon Friends", from: 2, to: 7, extra: "thornArcher", waves: [[["briar", 1, 1, 1, 1, 1], ["boar", 1, 1, 2, 2, 3]], [["briar", 1, 1, 1, 1, 2], ["treant", 1, 1, 1, 1, 1], ["sporeling", 0, 1, 2, 3, 3]]] },
    { name: "Spore Storm", from: 2, to: 7, swarm: true, extra: "sporeling", waves: [[["sporeling", 3, 4, 6, 7, 9]], [["sporeling", 2, 3, 4, 5, 6], ["slime", 1, 1, 2, 3, 3]]] },
    { name: "Thorn Garden", from: 3, to: 7, extra: "spider", waves: [[["thornArcher", 1, 2, 2, 3, 3], ["spider", 1, 1, 2, 2, 3]], [["thornArcher", 1, 1, 2, 2, 3], ["briar", 1, 1, 1, 1, 1], ["sporeling", 0, 1, 1, 2, 3]]] },
    { name: "Deep Woods", from: 5, to: 7, extra: "spider", waves: [[["spider", 1, 1, 2, 2, 3], ["sporeling", 1, 2, 2, 3, 3]], [["boar", 1, 1, 1, 2, 2], ["briar", 1, 1, 1, 1, 1], ["thornArcher", 0, 1, 1, 1, 2]], [["treant", 1, 1, 1, 2, 2], ["thornArcher", 1, 1, 2, 2, 2]]] },
  ],
};
