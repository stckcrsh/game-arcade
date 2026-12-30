// ===== SPECIALIZATIONS: your one special move, and the talents that go with it =====
// At level 2 a hero gets ONE special move from this list, and it goes on the special button.
// From level 3 on, every level gives one point to spend on talents.
//
// "aims" means it needs a monster close enough. If there is none, the tap does nothing and isn't wasted.
// "power" is how hard a special hits. 1 means as hard as one second of the class's normal attacks,
// so slow and quick weapons are treated the same. "reach" and "radius" are steps on the floor. 50 is one tile.
const specs = {
  protector: {
    cls: "guardian", name: "Bastion", track: "Protector", role: "Protect", easy: "Easy", was: "protector",
    about: "Make a safe circle. Everybody inside gets hurt less.",
    special: { kind: "bastion", cooldown: 35, windup: 0.1, length: 0.4, seconds: 8, radius: 150, guard: 0.25 },
  },
  juggernaut: {
    cls: "guardian", name: "Seismic Slam", track: "Juggernaut", role: "Smash", easy: "Easy", was: "cleave",
    about: "Smash the floor. Monsters close by get hurt and wobble.",
    special: { kind: "seismic", cooldown: 28, windup: 0.22, length: 0.5, reach: 120, radius: 125, power: 1.8, stun: 0.6, push: 260 },
  },
  sentinel: {
    cls: "guardian", name: "Avenging Spirit", track: "Sentinel", role: "Helper", easy: "Medium", was: "vanguard",
    about: "Call a ghost knight. It fights next to you, and monsters look at it first.",
    special: { kind: "spirit", cooldown: 38, windup: 0.15, length: 0.45, seconds: 9, power: 0.5, every: 1, reach: 230, distract: 2.5 },
  },
  marksman: {
    cls: "ranger", name: "Arrow Storm", track: "Marksman", role: "Shoot", easy: "Easy", was: "volley",
    about: "Arrows rain down on a crowd of monsters, three times.",
    special: { kind: "storm", cooldown: 30, windup: 0.22, length: 0.45, aims: true, range: 420, radius: 130, power: 0.65, volleys: 3, every: 1 },
  },
  tracker: {
    cls: "ranger", name: "Hunting Hawk", track: "Tracker", role: "Helper", easy: "Easy",
    about: "Call a hawk. It hunts the monster you're fighting, all by itself.",
    special: { kind: "hawk", cooldown: 35, windup: 0.15, length: 0.4, aims: true, range: 440, power: 0.45, seconds: 10, every: 1 },
  },
  trapper: {
    cls: "ranger", name: "Explosive Traps", track: "Trapper", role: "Smash", easy: "Medium",
    about: "Put down three traps. They go boom when a monster steps on one.",
    special: { kind: "traps", cooldown: 32, windup: 0.18, length: 0.4, range: 300, power: 1.1, count: 3, seconds: 9, arm: 0.4, step: 26, radius: 90 },
  },
  pyromancer: {
    cls: "elementalist", name: "Meteor Strike", track: "Pyromancer", role: "Smash", easy: "Easy",
    about: "A big rock falls on a crowd of monsters and leaves a fire.",
    special: { kind: "meteor", cooldown: 34, windup: 0.25, length: 0.5, aims: true, range: 400, radius: 115, power: 2, falls: 0.9, fireSize: 85, fireSeconds: 4, firePower: 0.25 },
  },
  frostweaver: {
    cls: "elementalist", name: "Blizzard", track: "Frostweaver", role: "Slow", easy: "Easy", was: "frost",
    about: "A snowstorm that stays. Monsters inside get hurt and walk slowly.",
    special: { kind: "blizzard", cooldown: 35, windup: 0.25, length: 0.5, aims: true, range: 400, radius: 140, power: 0.35, seconds: 7, slow: 0.25 },
  },
  stormcaller: {
    cls: "elementalist", name: "Chain Lightning", track: "Stormcaller", role: "Zap", easy: "Easy",
    about: "Lightning that jumps from monster to monster. One alone gets an extra big zap.",
    special: { kind: "chain", cooldown: 28, windup: 0.2, length: 0.4, aims: true, range: 380, power: 1.6, jumps: 4, jumpPower: 0.7, reach: 190, alone: 0.5 },
  },
  foxbond: {
    cls: "wildheart", name: "Ember the Fox", track: "Foxbond", role: "Fight", easy: "Easy",
    about: "Ember glows and gets big! It runs from monster to monster and bites them.",
    special: { kind: "fox", cooldown: 34, windup: 0.15, length: 0.4, aims: true, range: 420, seconds: 10, power: 0.5, every: 1, trail: 0.2 },
  },
  bearbond: {
    cls: "wildheart", name: "Bramble the Bear", track: "Bearbond", role: "Protect", easy: "Easy",
    about: "Bramble puts on armor! You get a shield, and monsters look at the bear first.",
    special: { kind: "bear", cooldown: 38, windup: 0.15, length: 0.4, seconds: 10, power: 0.6, every: 1.5, shield: 0.08, reach: 230, distract: 2 },
  },
  bloombond: {
    cls: "wildheart", name: "Blossom the Bunny", track: "Bloom Bond", role: "Heal", easy: "Easy",
    about: "Blossom gets fairy wings! It flies to the friend who is hurt the most and heals them.",
    special: { kind: "bunny", cooldown: 40, windup: 0.15, length: 0.4, seconds: 10, power: 0.3, every: 2, heal: 0.03, radius: 95 },
  },
};
const specOrder = Object.keys(specs);

// ----- Talents -----
// Every track has seven. Their id is the track and the place: "protector-s1" is the special one in tier 1.
//   g: general. Works with every special of your class.
//   s: only for this special, so you can only have it while you use that special.
//   cap: the big one at the end. It has one rank. All the others have three.
// "gives" is [what gets better, how much for each rank]. {n} in the words becomes that number.
// "cheer" is what the game says when the talent grows by itself.
const talentTiers = [
  { name: "Tier 1", level: 3, before: 0 }, // "before" is how many points you need in the tiers above it, in the same track
  { name: "Tier 2", level: 5, before: 3 },
  { name: "Tier 3", level: 10, before: 6 },
  { name: "Final talent", level: 15, before: 9 },
];
const talentPlaces = { g1: 0, s1: 0, g2: 1, s2: 1, g3: 2, s3: 2, cap: 3 };
const talentLists = {
  protector: {
    g1: { name: "Steady Ground", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Long Watch", gives: ["bastionSeconds", 1], about: "Bastion lasts {n} seconds longer.", cheer: "Your Bastion lasts longer!" },
    g2: { name: "Rescue Guard", gives: ["rescueShield", 3], about: "Help a friend up, and you both get a shield worth {n}% of your health.", cheer: "Helping a friend up gives you both a shield!" },
    s2: { name: "Wide Sanctuary", gives: ["bastionSize", 10], about: "Bastion is {n}% bigger.", cheer: "Your Bastion is bigger!" },
    g3: { name: "Iron Reflex", gives: ["steadfast", 5], about: "Your Steadfast shield is {n}% stronger.", cheer: "Your Steadfast shield is stronger!" },
    s3: { name: "Healing Light", gives: ["bastionHeal", 1], about: "Friends inside Bastion heal {n}% every 2 seconds.", cheer: "Your Bastion heals friends!" },
    cap: { name: "Moving Fortress", gives: ["bastionFollows", 1], about: "Bastion walks along with you.", cheer: "Your Bastion walks along with you!" },
  },
  juggernaut: {
    g1: { name: "Heavy Footing", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s1: { name: "Deep Impact", gives: ["slamDamage", 12], about: "Seismic Slam hits {n}% harder.", cheer: "Your Slam hits harder!" },
    g2: { name: "Armor Breaker", gives: ["crackShields", 6], about: "Normal attacks hit monsters with shields {n}% harder.", cheer: "You hit shields harder!" },
    s2: { name: "Broad Shockwave", gives: ["slamSize", 10], about: "Seismic Slam is {n}% bigger.", cheer: "Your Slam is bigger!" },
    g3: { name: "Recovery Window", gives: ["mightAfter", 6], about: "After your special, normal attacks hit {n}% harder for 4 seconds.", cheer: "You hit harder after your special!" },
    s3: { name: "Aftershock", gives: ["aftershock", 15], about: "One second later, the floor shakes again with {n}% power.", cheer: "Your Slam shakes the floor again!" },
    cap: { name: "Fault Line", gives: ["faultLine", 1], about: "Slam also sends two cracks across the floor.", cheer: "Your Slam cracks the floor!" },
  },
  sentinel: {
    g1: { name: "Quick Guard", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You attack faster!" },
    s1: { name: "Lasting Oath", gives: ["spiritSeconds", 1], about: "The spirit stays {n} seconds longer.", cheer: "Your spirit stays longer!" },
    g2: { name: "Stand Together", gives: ["helpFaster", 4], about: "Help friends up {n}% faster.", cheer: "You help friends up faster!" },
    s2: { name: "Spirit Shield", gives: ["spiritShield", 3], about: "Calling the spirit gives you a shield worth {n}% of your health.", cheer: "Your spirit brings you a shield!" },
    g3: { name: "Courageous", gives: ["speedAfter", 4], about: "After your special, run {n}% faster for 4 seconds.", cheer: "You run faster after your special!" },
    s3: { name: "Vengeful Edge", gives: ["spiritDamage", 12], about: "The spirit hits {n}% harder.", cheer: "Your spirit hits harder!" },
    cap: { name: "Oathkeeper", gives: ["oathkeeper", 1], about: "Once each time, the spirit stops a shot and makes a shockwave.", cheer: "Your spirit stops shots now!" },
  },
  marksman: {
    g1: { name: "Quick Nock", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You shoot faster!" },
    s1: { name: "Heavy Volley", gives: ["stormDamage", 12], about: "Arrow Storm hits {n}% harder.", cheer: "Your Arrow Storm hits harder!" },
    g2: { name: "Longshot", gives: ["range", 4], about: "Shoot {n}% farther.", cheer: "You shoot farther!" },
    s2: { name: "Wide Pattern", gives: ["stormSize", 10], about: "Arrow Storm is {n}% bigger.", cheer: "Your Arrow Storm is bigger!" },
    g3: { name: "Focused Aim", gives: ["markDamage", 4], about: "Hit your marked monster {n}% harder.", cheer: "You hit marked monsters harder!" },
    s3: { name: "Lingering Rain", gives: ["lastVolley", 20], about: "Arrow Storm rains one more time, with {n}% power.", cheer: "Your Arrow Storm rains one more time!" },
    cap: { name: "Seeking Rain", gives: ["seekingRain", 1], about: "The last arrows also find a monster outside the circle.", cheer: "Your arrows find monsters outside the circle!" },
  },
  tracker: {
    g1: { name: "Light Step", gives: ["speed", 2], about: "Run {n}% faster.", cheer: "You run faster!" },
    s1: { name: "Extended Hunt", gives: ["hawkSeconds", 1], about: "The hawk stays {n} seconds longer.", cheer: "Your hawk stays longer!" },
    g2: { name: "Trail Marks", gives: ["markSeconds", 0.5], about: "Your mark on a monster stays {n} seconds longer.", cheer: "Your marks stay longer!" },
    s2: { name: "Raking Talons", gives: ["hawkDamage", 10], about: "The hawk hits {n}% harder.", cheer: "Your hawk hits harder!" },
    g3: { name: "Hunter's Instinct", gives: ["freshMark", 20], about: "Your first hit on a newly marked monster is {n}% harder.", cheer: "You hit newly marked monsters harder!" },
    s3: { name: "Tag Team", gives: ["tagTeam", 8], about: "The hawk hits your marked monster {n}% harder.", cheer: "Your hawk loves your marked monster!" },
    cap: { name: "Relay Hunt", gives: ["relayHunt", 1], about: "When its monster is beaten, the hawk dives at the next one and marks it.", cheer: "Your hawk dives at the next monster!" },
  },
  trapper: {
    g1: { name: "Piercing Shot", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your shots hit harder!" },
    s1: { name: "Hot Charge", gives: ["trapDamage", 12], about: "Traps hit {n}% harder.", cheer: "Your traps hit harder!" },
    g2: { name: "Vantage Point", gives: ["vantage", 3], about: "Hit {n}% harder while no monster is close to you.", cheer: "You hit harder from far away!" },
    s2: { name: "Tripwire", gives: ["trapSlow", 10], about: "Traps make monsters {n}% slower for 2 seconds.", cheer: "Your traps slow monsters down!" },
    g3: { name: "Retreat Plan", gives: ["speedAfter", 4], about: "After your special, run {n}% faster for 4 seconds.", cheer: "You run faster after your special!" },
    s3: { name: "Extended Fuse", gives: ["trapSeconds", 1], about: "Traps wait {n} seconds longer.", cheer: "Your traps wait longer!" },
    cap: { name: "Chain Traps", gives: ["trapChain", 1], about: "Put down four traps. The first boom sets off one more.", cheer: "You have four traps now!" },
  },
  pyromancer: {
    g1: { name: "Spellforce", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your magic hits harder!" },
    s1: { name: "Hot Core", gives: ["meteorDamage", 12], about: "The meteor hits {n}% harder.", cheer: "Your meteor hits harder!" },
    g2: { name: "Lingering Sparks", gives: ["pulseDamage", 10], about: "Arcane Pulse hits {n}% harder.", cheer: "Your Arcane Pulse hits harder!" },
    s2: { name: "Ember Field", gives: ["fireSeconds", 1], about: "The fire burns {n} seconds longer.", cheer: "Your fire burns longer!" },
    g3: { name: "Ignition", gives: ["ignition", 50], about: "Your first hit after a special is {n}% harder.", cheer: "Your first hit after a special is huge!" },
    s3: { name: "Scorched Ground", gives: ["fireDamage", 12], about: "The fire is {n}% hotter.", cheer: "Your fire is hotter!" },
    cap: { name: "Meteor Fragments", gives: ["fragments", 1], about: "Two pieces break off and make two more small fires.", cheer: "Your meteor makes three fires!" },
  },
  frostweaver: {
    g1: { name: "Cool Head", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Deep Winter", gives: ["blizzardDamage", 10], about: "Blizzard hits {n}% harder.", cheer: "Your Blizzard hits harder!" },
    g2: { name: "Frost Step", gives: ["speedAfter", 4], about: "After your special, run {n}% faster for 4 seconds.", cheer: "You run faster after your special!" },
    s2: { name: "Long Winter", gives: ["blizzardSeconds", 1], about: "Blizzard lasts {n} seconds longer.", cheer: "Your Blizzard lasts longer!" },
    g3: { name: "Crystal Edge", gives: ["crystalEdge", 5], about: "Hit slowed monsters {n}% harder.", cheer: "You hit slowed monsters harder!" },
    s3: { name: "Biting Cold", gives: ["blizzardSlow", 5], about: "Blizzard makes monsters {n}% slower than before.", cheer: "Your Blizzard slows monsters more!" },
    cap: { name: "Icebreaker", gives: ["icebreaker", 1], about: "The first monster that stays inside freezes, and then the ice bursts.", cheer: "Your Blizzard makes bursting ice!" },
  },
  stormcaller: {
    g1: { name: "Quick Casting", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You cast faster!" },
    s1: { name: "High Voltage", gives: ["chainDamage", 12], about: "Chain Lightning hits {n}% harder.", cheer: "Your lightning hits harder!" },
    g2: { name: "Static Charge", gives: ["pulseSize", 7], about: "Arcane Pulse is {n}% bigger.", cheer: "Your Arcane Pulse is bigger!" },
    s2: { name: "Long Arc", gives: ["chainReach", 10], about: "Lightning jumps {n}% farther.", cheer: "Your lightning jumps farther!" },
    g3: { name: "Surge", gives: ["hasteAfter", 4], about: "After your special, attack {n}% faster for 4 seconds.", cheer: "You attack faster after your special!" },
    s3: { name: "Focused Current", gives: ["aloneDamage", 30], about: "The extra zap for a monster that is alone is {n}% bigger.", cheer: "A monster alone gets a bigger zap!" },
    cap: { name: "Storm Seed", gives: ["stormSeed", 1], about: "One second later, lightning bursts out where it ended.", cheer: "Your lightning leaves a storm behind!" },
  },
  foxbond: {
    g1: { name: "Quick Paws", gives: ["speed", 2], about: "Run {n}% faster.", cheer: "You run faster!" },
    s1: { name: "More Playtime", gives: ["petSeconds", 1], about: "Ember stays big {n} seconds longer.", cheer: "Ember stays big longer!" },
    g2: { name: "Brave Heart", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s2: { name: "Warm Tail", gives: ["petDamage", 12], about: "Ember bites {n}% harder.", cheer: "Ember bites harder!" },
    g3: { name: "Heartwarming", gives: ["bestFriends", 0.5], about: "Your Best Friends hug heals {n}% more of your health.", cheer: "Your hugs heal more!" },
    s3: { name: "Fire Trail", gives: ["trailDamage", 15], about: "The fire that Ember leaves is {n}% hotter.", cheer: "Ember's fire is hotter!" },
    cap: { name: "Mighty Flame Fox", gives: ["petBig", 1], about: "Ember gets even bigger, and two of its bites go boom.", cheer: "Ember is a Mighty Flame Fox now!" },
  },
  bearbond: {
    g1: { name: "Bear Hugs", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "More Cuddle Time", gives: ["petSeconds", 1], about: "Bramble stays big {n} seconds longer.", cheer: "Bramble stays big longer!" },
    g2: { name: "Helping Paws", gives: ["helpFaster", 4], about: "Help friends up {n}% faster.", cheer: "You help friends up faster!" },
    s2: { name: "Protective Fur", gives: ["bearShield", 2], about: "The shield from Bramble is worth {n}% more of your health.", cheer: "Bramble brings a bigger shield!" },
    g3: { name: "Steady Friend", gives: ["speedAfter", 4], about: "After your special, run {n}% faster for 4 seconds.", cheer: "You run faster after your special!" },
    s3: { name: "Powerful Paw", gives: ["petDamage", 12], about: "Bramble hits {n}% harder.", cheer: "Bramble hits harder!" },
    cap: { name: "Big Brave Bear", gives: ["petBig", 1], about: "Bramble gets even bigger, and slams the floor once. Friends close by get a shield.", cheer: "Bramble is a Big Brave Bear now!" },
  },
  bloombond: {
    g1: { name: "Soft Landing", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Bunny Festival", gives: ["petSeconds", 1], about: "Blossom stays big {n} seconds longer.", cheer: "Blossom stays big longer!" },
    g2: { name: "Sweet Carrot", gives: ["healedMore", 4], about: "Everything that heals you heals {n}% more.", cheer: "Healing works better on you!" },
    s2: { name: "Big Blossoms", gives: ["bunnyHeal", 0.5], about: "Each heal from Blossom gives {n}% more health.", cheer: "Blossom heals more!" },
    g3: { name: "Playful Friend", gives: ["hasteAfter", 3], about: "After your special, attack {n}% faster for 4 seconds.", cheer: "You attack faster after your special!" },
    s3: { name: "Magic Pollen", gives: ["petDamage", 15], about: "Blossom's pollen hits {n}% harder.", cheer: "Blossom's pollen hits harder!" },
    cap: { name: "Fairy Garden", gives: ["petBig", 1], about: "Blossom gets even bigger. Its first heal grows a garden that heals friends and slows monsters.", cheer: "Blossom can grow a garden now!" },
  },
};
// What the game picks when it chooses for you (Guided). One place for each point, from level 3 to 20.
// A track can have its own "plan" in specs if a different order is more fun. The tests check every step.
const usualPlan = ["s1", "s1", "s1", "g1", "g1", "g1", "s2", "s2", "s2", "g2", "g2", "g2", "cap", "s3", "s3", "s3", "g3", "g3"];

// One flat list, so everything can look a talent up by its id.
const talents = {};
for (const [spec, list] of Object.entries(talentLists)) for (const [place, about] of Object.entries(list)) {
  const id = `${spec}-${place}`, only = place[0] !== "g";
  talents[id] = { id, spec, place, tier: talentPlaces[place], ranks: place === "cap" ? 1 : 3, only, ...about };
}
const talentOrder = Object.keys(talents);
