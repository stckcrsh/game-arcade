// ===== SPECIALIZATIONS: your one special move, and the talents that go with it =====
// At level 2 a hero gets ONE special move from this list, and it goes on the special button.
// From level 3 on, every level gives one point to spend on talents.
//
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
  // These two classes still have the special they always had. They get their own three later,
  // so they have no "track" yet, and their points are saved up.
  volley: {
    cls: "ranger", name: "Piercing Volley", role: "Shoot", easy: "Easy",
    about: "One giant arrow that goes through everybody in its way.",
    special: { kind: "pierce", shot: "volley", cooldown: 6, windup: 0.22, length: 0.4, damage: 38, range: 720, speed: 950, push: 260 },
  },
  frost: {
    cls: "elementalist", name: "Frost Burst", role: "Freeze", easy: "Easy",
    about: "Freeze a whole group of monsters.",
    special: { kind: "frost", cooldown: 8, windup: 0.25, length: 0.45, damage: 20, range: 360, radius: 135, freeze: 1.7, slow: 3.5 },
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
