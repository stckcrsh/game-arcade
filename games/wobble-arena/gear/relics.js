// ===== RELICS: little helpers that always work while you have them =====
// stats multiply something: 1.12 is 12% more, 0.8 is 20% less.
//   speed     how fast you walk           push      how far hits send you
//   dashWait  the DASH cooldown           powerWait the POWER cooldown
//   fade      how fast wobble goes away   grab      how far you can pick up from
//   throw     how fast you throw
// aura helps friends who are close. onHit happens when your basic hit lands.
// settings.js has the most and least each stat can ever be.
addRelic({ id: "none", name: "Nothing", icon: "", about: "" });

addRelic({ id: "boots", name: "Feather Boots", icon: "👟", about: "You run faster.", stats: { speed: 1.12 } });
addRelic({ id: "anchor", name: "Anchor Stone", icon: "⚓", about: "Hits don't send you as far.", stats: { push: 0.75 } });
addRelic({ id: "crystal", name: "Wind Crystal", icon: "💎", about: "Dash more often.", stats: { dashWait: 0.8 } });
addRelic({ id: "ring", name: "Recovery Ring", icon: "💍", about: "Your wobble fades faster.", stats: { fade: 1.3 } });
addRelic({ id: "frost", name: "Frost Amulet", icon: "❄️", about: "Your hits slow people down.",
  onHit: [{ do: "boost", name: "frost", stat: "speed", amount: 0.85, seconds: 0.65 }] });
addRelic({ id: "charm", name: "Goblin Charm", icon: "🍀", about: "Goblins on your team walk faster near you.",
  aura: { helps: "goblin", stat: "speed", amount: 1.15, radius: 1.5 } });
addRelic({ id: "magnet", name: "Magnet Core", icon: "🧲", about: "Pick things up from farther away.", stats: { grab: 1.25 } });
addRelic({ id: "belt", name: "Giant Belt", icon: "🥋", about: "Throw crates and barrels harder.", stats: { throw: 1.2 } });
