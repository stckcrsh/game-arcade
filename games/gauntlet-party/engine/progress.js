// ===== LEVELS, SPECIALS AND TALENTS: the rules =====
// The menus, the save and the host's phone all use this one file, so they always agree.
// A "build" is { cls, level, spec, ranks }. "ranks" says how many points each talent has: { "protector-s1": 3 }.
// Nothing here remembers how many points are left. It's always worked out: earned minus spent.
const earnedPoints = (level) => limit(level - tune.talents.from + 1, 0, tune.talents.most);
const spentPoints = (ranks) => Object.values(ranks).reduce((sum, n) => sum + n, 0);
const freePoints = ({ level, ranks }) => earnedPoints(level) - spentPoints(ranks);

const specsFor = (cls) => specOrder.filter((id) => specs[id].cls === cls);
const hasTalents = (cls) => specsFor(cls).some((id) => talentLists[id]);
const isSpecFor = (id, cls) => typeof id === "string" && Object.hasOwn(specs, id) && specs[id].cls === cls;
const defaultSpec = (cls) => specsFor(cls)[0];
// Which special a hero has right now: "" at level 1, and never something from another class.
const specIdOf = ({ cls, level, spec }) => (level < tune.talents.special ? "" : isSpecFor(spec, cls) ? spec : defaultSpec(cls));

const talentsIn = (spec) => talentOrder.filter((id) => talents[id].spec === spec);
// Points in the tiers above this one, in the same track. Only those open the next tier.
const pointsAbove = (ranks, spec, tier) => talentsIn(spec).reduce((sum, id) => sum + (talents[id].tier < tier ? ranks[id] || 0 : 0), 0);

// Why can't this talent have points? "" means it can. The menu shows these words.
function talentLocked({ cls, level, spec, ranks }, id) {
  const talent = talents[id], tier = talentTiers[talent.tier], need = tier.before - pointsAbove(ranks, talent.spec, talent.tier);
  if (specs[talent.spec].cls !== cls) return `Only for ${classes[specs[talent.spec].cls].name}s`;
  if (talent.only && talent.spec !== spec) return `Only with ${specs[talent.spec].name}`;
  if (level < tier.level) return `Opens at level ${tier.level}`;
  if (need > 0) return `Needs ${need} more point${need > 1 ? "s" : ""} above`;
  return "";
}
function whyNoMore(build, id) { // why can't it get one more point?
  const locked = talentLocked(build, id);
  if (locked) return locked;
  if ((build.ranks[id] || 0) >= talents[id].ranks) return "Full";
  return freePoints(build) > 0 ? "" : "No points left";
}
// Is the whole build allowed? "" means yes. Every way of changing a build ends here.
function buildProblem(build) {
  const { cls, level, spec, ranks } = build;
  if (spec !== specIdOf(build)) return "That special doesn't fit this hero";
  for (const [id, n] of Object.entries(ranks)) {
    if (!Object.hasOwn(talents, id)) return "Unknown talent";
    if (!Number.isInteger(n) || n < 1 || n > talents[id].ranks) return `${talents[id].name} can't have ${n} points`;
    const locked = talentLocked(build, id);
    if (locked) return `${talents[id].name}: ${locked}`;
  }
  return spentPoints(ranks) > earnedPoints(level) ? "Too many points" : "";
}
// The build with one point more or less, or the reason why not.
function changeRank(build, id, by) {
  const why = by > 0 ? whyNoMore(build, id) : build.ranks[id] ? "" : "No points in it";
  if (why) return { why };
  const ranks = { ...build.ranks, [id]: (build.ranks[id] || 0) + by };
  if (!ranks[id]) delete ranks[id];
  // Taking a point away could close a lower tier that still has points in it.
  return buildProblem({ ...build, ranks }) ? { why: "Take points out of the lower tiers first" } : { ranks };
}

// ----- Guided: the game picks, always in the same order -----
const planOf = (spec) => (talentLists[spec] ? (specs[spec].plan || usualPlan).map((place) => `${spec}-${place}`) : []);
function guidedRanks(spec, level) {
  const ranks = {};
  for (const id of planOf(spec).slice(0, earnedPoints(level))) ranks[id] = (ranks[id] || 0) + 1;
  return ranks;
}
// Make a broken or old build allowed again: put the points back one by one, and keep the ones that fit.
// Points that don't fit aren't lost. They are just free again.
function repairRanks({ cls, level, spec, ranks }) {
  const build = { cls, level, spec, ranks: {} }, wanted = ranks && typeof ranks === "object" ? ranks : {};
  for (const id of [...talentOrder].sort((a, b) => talents[a].tier - talents[b].tier)) {
    const n = Object.hasOwn(wanted, id) && Number.isInteger(wanted[id]) ? Math.min(wanted[id], talents[id].ranks) : 0;
    for (let i = 0; i < n && !whyNoMore(build, id); i++) build.ranks[id] = (build.ranks[id] || 0) + 1;
  }
  return build.ranks;
}

// ----- What a build does in a fight -----
// Everything the talents give, added up: { health: 9, bastionSeconds: 3 }. Talents for another special don't count.
function talentBonus({ cls, level, spec, ranks = {} }) {
  const bonus = {}, mine = specIdOf({ cls, level, spec });
  for (const [id, n] of Object.entries(ranks)) {
    const talent = talents[id];
    if (!talent || specs[talent.spec].cls !== cls || (talent.only && talent.spec !== mine)) continue;
    const [what, much] = talent.gives;
    bonus[what] = (bonus[what] || 0) + much * n;
  }
  return bonus;
}
const talentWords = (id, rank) => talents[id].about.replace("{n}", talents[id].gives[1] * rank);
// What is new in "after" compared with "before", for messages: { special, talents: [ids] }
function whatsNew(before, after) {
  return { special: after.spec && after.spec !== before.spec ? after.spec : "", talents: talentOrder.filter((id) => (after.ranks[id] || 0) > (before.ranks[id] || 0)) };
}
