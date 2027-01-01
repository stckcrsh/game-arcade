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
    special: { kind: "seismic", cooldown: 28, windup: 0.22, length: 0.5, reach: 120, radius: 125, power: 1.8, stun: 0.6, push: 260, crack: 2 },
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
    special: { kind: "traps", cooldown: 32, windup: 0.18, length: 0.4, range: 300, power: 1.1, count: 3, seconds: 9, arm: 0.4, step: 26, radius: 90, crack: 1.5 },
  },
  pyromancer: {
    cls: "elementalist", name: "Meteor Strike", track: "Pyromancer", role: "Smash", easy: "Easy",
    about: "A big rock falls on a crowd of monsters and leaves a fire.",
    special: { kind: "meteor", cooldown: 34, windup: 0.25, length: 0.5, aims: true, range: 400, radius: 115, power: 2, crack: 2, falls: 0.9, fireSize: 85, fireSeconds: 4, firePower: 0.25 },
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
  lifegiver: {
    cls: "warden", name: "Healing Grove", track: "Lifegiver", role: "Heal", easy: "Easy",
    about: "Grow a little forest around you. It heals friends and pokes monsters.",
    special: { kind: "grove", cooldown: 40, windup: 0.18, length: 0.45, radius: 140, seconds: 8, heal: 0.02, power: 0.25 },
  },
  thornkeeper: {
    cls: "warden", name: "Living Vines", track: "Thornkeeper", role: "Slow", easy: "Easy",
    about: "Vines burst out under a crowd of monsters, and hold them back.",
    special: { kind: "vines", cooldown: 30, windup: 0.2, length: 0.45, aims: true, range: 400, radius: 125, seconds: 6, burst: 1.2, power: 0.2, slow: 0.3 },
  },
  grovekeeper: {
    cls: "warden", name: "Ancient Treant", track: "Grovekeeper", role: "Helper", easy: "Easy",
    about: "Call a walking tree. It swings its branches, and monsters look at it first.",
    special: { kind: "treant", cooldown: 39, windup: 0.18, length: 0.45, seconds: 10, power: 0.6, every: 1.4, reach: 230, distract: 2 },
  },
  machinist: {
    cls: "engineer", name: "Battle Turret", track: "Machinist", role: "Shoot", easy: "Easy",
    about: "Build a turret. It stands still and shoots monsters all by itself.",
    special: { kind: "turret", cooldown: 34, windup: 0.18, length: 0.45, seconds: 10, power: 0.45, every: 1, range: 340 },
  },
  robotics: {
    cls: "engineer", name: "Combat Drone", track: "Robotics", role: "Helper", easy: "Easy",
    about: "A flying robot comes along with you and zaps monsters.",
    special: { kind: "drone", cooldown: 33, windup: 0.15, length: 0.4, seconds: 10, power: 0.45, every: 1, range: 300 },
  },
  demolition: {
    cls: "engineer", name: "Minefield", track: "Demolition", role: "Smash", easy: "Medium",
    about: "Three mines land around you. They go boom when a monster comes close.",
    special: { kind: "mines", cooldown: 32, windup: 0.18, length: 0.4, range: 300, power: 1.1, seconds: 9, arm: 0.5, step: 28, radius: 88, crack: 1.5 },
  },
  summoner: {
    cls: "spiritbinder", name: "Spirit Horde", track: "Summoner", role: "Helper", easy: "Easy",
    about: "Three little ghosts fly out and each one finds a monster. Boo!",
    special: { kind: "ghosts", cooldown: 36, windup: 0.18, length: 0.45, aims: true, range: 400, seconds: 8, power: 0.25, every: 1, count: 3 },
  },
  soulkeeper: {
    cls: "spiritbinder", name: "Soul Guardian", track: "Soulkeeper", role: "Protect", easy: "Easy",
    about: "One big ghost fights next to you and brings you a shield.",
    special: { kind: "soulGuard", cooldown: 38, windup: 0.18, length: 0.45, seconds: 11, power: 0.65, every: 1.2, shield: 0.08, reach: 230, distract: 2 },
  },
  vessel: {
    cls: "spiritbinder", name: "Spirit Possession", track: "Vessel", role: "Power up", easy: "Medium",
    about: "A ghost flies into you! You glow and hit harder, and every third hit bursts.",
    special: { kind: "possess", cooldown: 34, windup: 0.15, length: 0.4, seconds: 9, might: 25, power: 0.5, radius: 80 },
  },
  ravager: {
    cls: "berserker", name: "Rampage", track: "Ravager", role: "Power up", easy: "Easy",
    about: "ROAR! For a while you hit harder and run faster.",
    special: { kind: "rampage", cooldown: 32, windup: 0.12, length: 0.35, seconds: 8, might: 25, speed: 12 },
  },
  whirlblade: {
    cls: "berserker", name: "Whirlwind", track: "Whirlblade", role: "Smash", easy: "Easy",
    about: "Spin, spin, spin! Everybody close to you gets hit, and you can still walk.",
    special: { kind: "whirlwind", cooldown: 28, windup: 0.1, length: 0.25, seconds: 4, radius: 112, power: 0.5, every: 0.5, slower: 0.1 },
  },
  earthshaker: {
    cls: "berserker", name: "Earthbreaker", track: "Earthshaker", role: "Smash", easy: "Easy",
    about: "Jump at a monster and land with a huge BOOM. A wave rolls out from it.",
    special: { kind: "earthbreaker", cooldown: 34, windup: 0.12, length: 0.6, aims: true, range: 330, power: 2, radius: 105, wave: 0.6, waveRadius: 190, crack: 2 },
  },
  illusionist: {
    cls: "trickster", name: "Shadow Clones", track: "Illusionist", role: "Helper", easy: "Easy",
    about: "Two shadow copies of you jump out and fight too.",
    special: { kind: "clones", cooldown: 35, windup: 0.15, length: 0.4, seconds: 8, power: 0.35, every: 1, count: 2, reach: 230, distract: 0.75 },
  },
  assassin: {
    cls: "trickster", name: "Phantom Strike", track: "Assassin", role: "Smash", easy: "Medium",
    about: "Zip! You are behind the monster, and it gets one huge hit.",
    special: { kind: "phantom", cooldown: 25, windup: 0.1, length: 0.35, aims: true, range: 340, power: 2 },
  },
  saboteur: {
    cls: "trickster", name: "Smoke Ambush", track: "Saboteur", role: "Slow", easy: "Medium",
    about: "Poof! Smoke slows monsters and hides friends from shots. Your next hit is a big one.",
    special: { kind: "smoke", cooldown: 32, windup: 0.12, length: 0.35, seconds: 7, radius: 135, slow: 0.2, cover: 0.15, power: 0.8 },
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
    g2: { name: "Armor Breaker", gives: ["crackShields", 6], about: "Normal attacks hit shields {n}% harder, and crack armor faster too.", cheer: "You hit shields and armor harder!" },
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
  lifegiver: {
    g1: { name: "Rooted Health", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Growing Season", gives: ["fieldSeconds", 1], about: "Healing Grove stays {n} seconds longer.", cheer: "Your Grove stays longer!" },
    g2: { name: "Kind Hands", gives: ["healedMore", 4], about: "Everything that heals you heals {n}% more.", cheer: "Healing works better on you!" },
    s2: { name: "Spring Bloom", gives: ["fieldHeal", 0.5], about: "Each heal from the Grove gives {n}% more health.", cheer: "Your Grove heals more!" },
    g3: { name: "Thorn Heart", gives: ["crystalEdge", 5], about: "Hit slowed monsters {n}% harder.", cheer: "You hit slowed monsters harder!" },
    s3: { name: "Briar Border", gives: ["fieldDamage", 15], about: "The Grove pokes monsters {n}% harder.", cheer: "Your Grove is pokier!" },
    cap: { name: "Renewal", gives: ["renewal", 1], about: "When the Grove is done, it gives everybody inside one big heal and a shield.", cheer: "Your Grove ends with a big heal!" },
  },
  thornkeeper: {
    g1: { name: "Briar Weapons", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s1: { name: "Powerful Roots", gives: ["burstDamage", 12], about: "The vines hit {n}% harder when they burst out.", cheer: "Your vines hit harder!" },
    g2: { name: "Ironleaf", gives: ["verdantHeart", 0.5], about: "Your Verdant Heart leaf heals {n}% more of your health.", cheer: "Your leaves heal more!" },
    s2: { name: "Wide Roots", gives: ["fieldSize", 10], about: "The vines are {n}% wider.", cheer: "Your vines are wider!" },
    g3: { name: "Patient Growth", gives: ["growth", 15], about: "Your first three hits after a special are {n}% harder.", cheer: "You hit harder after your special!" },
    s3: { name: "Persistent Vines", gives: ["fieldSeconds", 1], about: "The vines stay {n} seconds longer.", cheer: "Your vines stay longer!" },
    cap: { name: "Grasping Bloom", gives: ["grasping", 1], about: "The vines grab two monsters and hold them for a moment. Champions and bosses get hurt more instead.", cheer: "Your vines grab monsters now!" },
  },
  grovekeeper: {
    g1: { name: "Firm Roots", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Old Growth", gives: ["petSeconds", 1], about: "The treant stays {n} seconds longer.", cheer: "Your treant stays longer!" },
    g2: { name: "Green Path", gives: ["speed", 2], about: "Run {n}% faster.", cheer: "You run faster!" },
    s2: { name: "Branch Sweep", gives: ["petDamage", 12], about: "The treant hits {n}% harder.", cheer: "Your treant hits harder!" },
    g3: { name: "Resilient Bark", gives: ["shieldAfter", 2], about: "Your special also gives you a shield worth {n}% of your health.", cheer: "Your special gives you a shield!" },
    s3: { name: "Shelter", gives: ["shelter", 2], about: "The treant brings friends close by a shield worth {n}% of their health.", cheer: "Your treant shields your friends!" },
    cap: { name: "Forest Guardian", gives: ["petBig", 1], about: "The treant is even bigger, and plants a healing garden when it leaves.", cheer: "Your treant plants a garden now!" },
  },
  machinist: {
    g1: { name: "Reinforced Armor", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Extended Deployment", gives: ["petSeconds", 1], about: "The turret stays {n} seconds longer.", cheer: "Your turret stays longer!" },
    g2: { name: "Toolbelt", gives: ["handywork", 10], about: "Handywork zaps {n}% harder.", cheer: "Your gadget zaps harder!" },
    s2: { name: "Rapid Fire", gives: ["petHaste", 8], about: "The turret shoots {n}% faster.", cheer: "Your turret shoots faster!" },
    g3: { name: "Quick Assembly", gives: ["cool", 4], about: "Your special comes back {n}% sooner.", cheer: "Your special comes back sooner!" },
    s3: { name: "Shock Shells", gives: ["shockShells", 10], about: "Every third shot from the turret bursts with {n}% power.", cheer: "Your turret shoots bursting shells!" },
    cap: { name: "Twin Turrets", gives: ["twinTurret", 1], about: "Build a second, smaller turret too.", cheer: "You build two turrets now!" },
  },
  robotics: {
    g1: { name: "Lightweight Parts", gives: ["speed", 2], about: "Run {n}% faster.", cheer: "You run faster!" },
    s1: { name: "Battery Pack", gives: ["petSeconds", 1], about: "The drone stays {n} seconds longer.", cheer: "Your drone stays longer!" },
    g2: { name: "Quick Reload", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You attack faster!" },
    s2: { name: "Tracking Systems", gives: ["petDamage", 12], about: "The drone zaps {n}% harder.", cheer: "Your drone zaps harder!" },
    g3: { name: "Emergency Shield", gives: ["shieldAfter", 2], about: "Your special also gives you a shield worth {n}% of your health.", cheer: "Your special gives you a shield!" },
    s3: { name: "Support Drone", gives: ["supportDrone", 3], about: "The drone brings the closest friend a shield worth {n}% of their health.", cheer: "Your drone shields a friend!" },
    cap: { name: "Drone Escort", gives: ["petBig", 1], about: "The drone is bigger. Two times, it stops a monster's shot and zaps back.", cheer: "Your drone stops shots now!" },
  },
  demolition: {
    g1: { name: "Explosive Rounds", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s1: { name: "Blast Radius", gives: ["trapSize", 10], about: "The booms are {n}% bigger.", cheer: "Your mines make bigger booms!" },
    g2: { name: "Shrapnel Kit", gives: ["shrapnel", 10], about: "Handywork also hits monsters next to its target, with {n}% power.", cheer: "Your gadget hits more monsters!" },
    s2: { name: "Heavy Charge", gives: ["trapDamage", 12], about: "Mines hit {n}% harder.", cheer: "Your mines hit harder!" },
    g3: { name: "Safety Goggles", gives: ["goggles", 3], about: "Spikes, rocks and other floor dangers hurt you {n}% less.", cheer: "Floor dangers hurt you less!" },
    s3: { name: "Extra Time", gives: ["trapSeconds", 1], about: "Mines wait {n} seconds longer.", cheer: "Your mines wait longer!" },
    cap: { name: "Mega Mine", gives: ["megaMine", 1], about: "The mine in front is a MEGA mine. It is much bigger and stronger.", cheer: "You have a MEGA mine now!" },
  },
  summoner: {
    g1: { name: "Soul Conduit", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s1: { name: "Lingering Souls", gives: ["petSeconds", 1], about: "The ghosts stay {n} seconds longer.", cheer: "Your ghosts stay longer!" },
    g2: { name: "Echo Strength", gives: ["soulEcho", 10], about: "Soul Echo hits {n}% harder.", cheer: "Your Soul Echo hits harder!" },
    s2: { name: "Fierce Spirits", gives: ["petDamage", 12], about: "The ghosts hit {n}% harder.", cheer: "Your ghosts hit harder!" },
    g3: { name: "Spirit Flow", gives: ["speedAfter", 4], about: "After your special, run {n}% faster for 4 seconds.", cheer: "You run faster after your special!" },
    s3: { name: "Gathered Souls", gives: ["gathered", 20], about: "The first ghost hit makes a burst with {n}% power.", cheer: "Your ghosts start with a burst!" },
    cap: { name: "Grand Procession", gives: ["fourthGhost", 1], about: "A fourth, smaller ghost comes along.", cheer: "You have four ghosts now!" },
  },
  soulkeeper: {
    g1: { name: "Spirit Armor", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Unbroken Bond", gives: ["petSeconds", 1], about: "The big ghost stays {n} seconds longer.", cheer: "Your big ghost stays longer!" },
    g2: { name: "Soul Recovery", gives: ["healedMore", 4], about: "Everything that heals you heals {n}% more.", cheer: "Healing works better on you!" },
    s2: { name: "Wraith Strength", gives: ["petDamage", 12], about: "The big ghost hits {n}% harder.", cheer: "Your big ghost hits harder!" },
    g3: { name: "Protective Echo", gives: ["echoShield", 1], about: "Soul Echo also gives you a shield worth {n}% of your health.", cheer: "Your Soul Echo shields you!" },
    s3: { name: "Soul Barrier", gives: ["bearShield", 2], about: "The shield from the big ghost is worth {n}% more of your health.", cheer: "Your big ghost brings a bigger shield!" },
    cap: { name: "Guardian's Farewell", gives: ["petBig", 1], about: "The ghost is even bigger. When it leaves, a wave hits monsters and shields friends.", cheer: "Your big ghost says goodbye with a wave!" },
  },
  vessel: {
    g1: { name: "Swift Soul", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You attack faster!" },
    s1: { name: "Possession Mastery", gives: ["buffSeconds", 1], about: "The ghost stays in you {n} seconds longer.", cheer: "Your ghost stays in you longer!" },
    g2: { name: "Spectral Reach", gives: ["range", 4], about: "Your attacks reach {n}% farther.", cheer: "Your attacks reach farther!" },
    s2: { name: "Spirit-Forged", gives: ["buffMight", 5], about: "While you glow, you hit {n}% harder than before.", cheer: "You hit even harder while you glow!" },
    g3: { name: "Renewing Echo", gives: ["healAfter", 1], about: "Your special also heals {n}% of your health.", cheer: "Your special heals you a little!" },
    s3: { name: "Spectral Burst", gives: ["burstDamage", 12], about: "The bursts hit {n}% harder.", cheer: "Your bursts hit harder!" },
    cap: { name: "Transcendent Form", gives: ["transcend", 1], about: "The first burst also sends out a wave that hits monsters and slows them.", cheer: "Your first burst makes a wave!" },
  },
  ravager: {
    g1: { name: "Power Strike", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s1: { name: "Frenzy", gives: ["buffSeconds", 1], about: "Rampage lasts {n} seconds longer.", cheer: "Your Rampage lasts longer!" },
    g2: { name: "Battle Rhythm", gives: ["momentum", 0.5], about: "Each step of Momentum gives {n}% more power.", cheer: "Your Momentum is stronger!" },
    s2: { name: "Reckless Rush", gives: ["rageSpeed", 3], about: "Run {n}% faster than before in a Rampage.", cheer: "Your Rampage is faster!" },
    g3: { name: "Recovery", gives: ["healAfter", 1], about: "Your special also heals {n}% of your health.", cheer: "Your special heals you a little!" },
    s3: { name: "Raging Blows", gives: ["buffMight", 5], about: "Hit {n}% harder than before in a Rampage.", cheer: "Your Rampage hits harder!" },
    cap: { name: "Unstoppable Momentum", gives: ["unstoppable", 1], about: "In a Rampage, your first hit with full Momentum makes a big wave and gives you a shield.", cheer: "Your Rampage makes a big wave!" },
  },
  whirlblade: {
    g1: { name: "Swift Swing", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You attack faster!" },
    s1: { name: "Wide Sweep", gives: ["whirlSize", 10], about: "Whirlwind is {n}% wider.", cheer: "Your Whirlwind is wider!" },
    g2: { name: "Fast Feet", gives: ["speed", 2], about: "Run {n}% faster.", cheer: "You run faster!" },
    s2: { name: "Long Spin", gives: ["whirlSeconds", 0.5], about: "Spin {n} seconds longer.", cheer: "You spin longer!" },
    g3: { name: "Weapons Ready", gives: ["crystalEdge", 4], about: "Hit slowed monsters {n}% harder.", cheer: "You hit slowed monsters harder!" },
    s3: { name: "Cutting Wind", gives: ["whirlDamage", 12], about: "Whirlwind hits {n}% harder.", cheer: "Your Whirlwind hits harder!" },
    cap: { name: "Cyclone Finish", gives: ["cyclone", 1], about: "Your spin ends with a big ring of wind that makes monsters wobble.", cheer: "Your spin ends with a big ring!" },
  },
  earthshaker: {
    g1: { name: "Tough Hide", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Heavy Landing", gives: ["slamDamage", 12], about: "Your landing hits {n}% harder.", cheer: "You land harder!" },
    g2: { name: "Brute Force", gives: ["crackShields", 5], about: "Hit shields {n}% harder, and crack armor faster too.", cheer: "You hit shields and armor harder!" },
    s2: { name: "Cracked Earth", gives: ["slamSize", 10], about: "The BOOM is {n}% wider.", cheer: "Your BOOM is wider!" },
    g3: { name: "Second Wind", gives: ["momentumHold", 0.5], about: "Momentum stays {n} seconds longer.", cheer: "Your Momentum stays longer!" },
    s3: { name: "Rolling Wave", gives: ["waveDamage", 12], about: "The wave hits {n}% harder.", cheer: "Your wave hits harder!" },
    cap: { name: "Tremor Chain", gives: ["tremor", 1], about: "A moment after you land, the floor goes BOOM one more time.", cheer: "The floor shakes twice now!" },
  },
  illusionist: {
    g1: { name: "Fleetfoot", gives: ["speed", 2], about: "Run {n}% faster.", cheer: "You run faster!" },
    s1: { name: "Lasting Reflection", gives: ["petSeconds", 1], about: "Your copies stay {n} seconds longer.", cheer: "Your copies stay longer!" },
    g2: { name: "Quick Hands", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You attack faster!" },
    s2: { name: "Sharper Shadows", gives: ["petDamage", 12], about: "Your copies hit {n}% harder.", cheer: "Your copies hit harder!" },
    g3: { name: "Escape Artist", gives: ["sneakSeconds", 0.3], about: "Opportunist makes you fast for {n} seconds longer.", cheer: "You stay fast for longer!" },
    s3: { name: "False Target", gives: ["falseTarget", 0.25], about: "Monsters look at your copies {n} seconds longer.", cheer: "Your copies fool monsters longer!" },
    cap: { name: "Mirror Troupe", gives: ["thirdClone", 1], about: "A third, weaker copy comes along.", cheer: "You have three copies now!" },
  },
  assassin: {
    g1: { name: "Sharp Edge", gives: ["might", 4], about: "Normal attacks hit {n}% harder.", cheer: "Your attacks hit harder!" },
    s1: { name: "Precision Strike", gives: ["burstDamage", 12], about: "Phantom Strike hits {n}% harder.", cheer: "Your Phantom Strike hits harder!" },
    g2: { name: "Momentum Step", gives: ["speedAfter", 4], about: "After your special, run {n}% faster for 4 seconds.", cheer: "You run faster after your special!" },
    s2: { name: "Shadow Exit", gives: ["exitShield", 3], about: "Phantom Strike gives you a shield worth {n}% of your health.", cheer: "Your Phantom Strike shields you!" },
    g3: { name: "Ambusher", gives: ["ignition", 25], about: "Your first hit after a special is {n}% harder.", cheer: "Your first hit after a special is big!" },
    s3: { name: "Phantom Echo", gives: ["phantomEcho", 20], about: "A shadow stays where you started, and bursts with {n}% power.", cheer: "You leave a bursting shadow behind!" },
    cap: { name: "Marked for Return", gives: ["markedReturn", 1], about: "Hit the same monster again, and a shadow hits it too.", cheer: "A shadow helps you hit again!" },
  },
  saboteur: {
    g1: { name: "Slippery", gives: ["health", 3], about: "{n}% more health.", cheer: "You have more health!" },
    s1: { name: "Dense Smoke", gives: ["fieldSeconds", 1], about: "The smoke stays {n} seconds longer.", cheer: "Your smoke stays longer!" },
    g2: { name: "Nimble Weapon", gives: ["haste", 3], about: "Attack {n}% faster.", cheer: "You attack faster!" },
    s2: { name: "Wider Cover", gives: ["fieldSize", 10], about: "The smoke is {n}% wider.", cheer: "Your smoke is wider!" },
    g3: { name: "Uncatchable", gives: ["uncatchable", 5], about: "Webs and other sticky things let go of you {n}% sooner.", cheer: "Sticky things let go of you sooner!" },
    s3: { name: "Surprise Cut", gives: ["surprise", 20], about: "Your big hit from the smoke gets {n}% more power.", cheer: "Your surprise hit is bigger!" },
    cap: { name: "Hidden Exit", gives: ["hiddenExit", 1], about: "When the smoke is done, it goes BOOM and shields friends inside.", cheer: "Your smoke ends with a BOOM!" },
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
