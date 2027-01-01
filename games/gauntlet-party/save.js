// ===== SAVE: heroes live in this browser only =====
// Each hero is { id, name, color, face, cls, level, xp, coins, bag, worn, got, stock } and a build:
// { guided: does the game pick, want: the special to start with, spec: the special you have, ranks: talent points, rev }.
// "level" and the points that are left are never trusted. They are worked out from the XP every time.
// Clearing the browser's data erases them, and they don't travel to other phones.
const saveKey = "gauntlet-party-save", saveVersion = 2, mostHeroes = 6, bagSize = 60, rememberRewards = 400;

function newSave() { return { version: saveVersion, heroes: [], current: "", options: { auto: false, easy: false, big: false, sound: true } }; }
function newHero({ name = 0, color = 0, face = 0, cls = "guardian" }) {
  const id = Array.from({ length: 12 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
  return tidyHero({ id, name, color, face, cls });
}
const wholeOr = (value, low, high, other) => (Number.isInteger(value) && value >= low && value <= high ? value : other);

// Fix anything missing or strange, so an old or broken save can't crash the game.
function tidyHero(h) {
  if (!h || typeof h !== "object" || typeof h.id !== "string" || !/^[a-z0-9]{6,20}$/.test(h.id)) return null;
  const xp = Number.isFinite(h.xp) && h.xp > 0 ? Math.floor(h.xp) : 0, beaten = levelOf(xp) >= 4 ? 1 : 0, cls = Object.hasOwn(classes, h.cls) ? h.cls : "guardian";
  const level = levelOf(xp), build = tidyBuild(h, cls, level);
  // bag items are { u: its own number, b, r, l, up, fresh, fav }. "worn" says which number is in each place.
  // Saves from before the town have no "up" (Blacksmith upgrades) or "fav" (keep it safe), so those start at 0 and no.
  const bag = (Array.isArray(h.bag) ? h.bag : []).filter(Boolean).map((i) => ({ ...i, up: wholeOr(i.up, 0, tune.smith.most, 0) })).filter((i) => goodItem(i) && Number.isInteger(i.u)).slice(0, bagSize).map(({ u, b, r, l, up, fresh, fav }) => ({ u, b, r, l, up, fresh: !!fresh, fav: !!fav })), worn = {};
  for (const slot of slotOrder) { const item = h.worn && bag.find((i) => i.u === h.worn[slot]); if (item && items[item.b].slot === slot && goodItem(item, cls)) worn[slot] = item.u; }
  return {
    id: h.id, name: wholeOr(h.name, 0, heroNames.length - 1, 0), color: wholeOr(h.color, 0, heroColors.length - 1, 0), face: wholeOr(h.face, 0, heroFaces.length - 1, 0),
    cls, xp, level, ...build, coins: wholeOr(h.coins, 0, 1e9, 0),
    tier: wholeOr(h.tier, 0, lastTier, beaten), // older saves don't say who beat the king, so we guess from the level
    bag, worn, stock: tidyStock(h.stock), got: Array.isArray(h.got) ? h.got.filter((id) => typeof id === "string").slice(-rememberRewards) : [],
  };
}
// Saves from before the talents don't say anything about a build. Those heroes start with Guided, and with
// the special that is most like what they had. A build that isn't allowed keeps the parts that fit.
function tidyBuild(h, cls, level) {
  // Rangers and Elementalists had one special each, "volley" and "frost". New heroes at level 1 had none yet.
  const had = h.guided === undefined && level >= tune.talents.special ? { ranger: "volley", elementalist: "frost" }[cls] : h.spec;
  const old = cls === "guardian" ? oldGuardianTalents[h.talent] : had, like = specsFor(cls).find((id) => old && specs[id].was === old);
  const want = isSpecFor(h.want, cls) ? h.want : like || defaultSpec(cls), spec = specIdOf({ cls, level, spec: isSpecFor(h.spec, cls) ? h.spec : want });
  const guided = h.guided !== false, ranks = guided ? guidedRanks(spec, level) : repairRanks({ cls, level, spec, ranks: h.ranks });
  const lost = !guided && !!h.ranks && typeof h.ranks === "object" && spentPoints(ranks) < Object.values(h.ranks).reduce((sum, n) => sum + (Number(n) || 0), 0);
  return { guided, want, spec, ranks, rev: wholeOr(h.rev, 0, 1e9, 0), mended: lost || h.mended === true };
}
const oldGuardianTalents = ["protector", "cleave", "vanguard"]; // the order they had
// What Boo's Shop in town has for this hero: { n: which delivery this is, old: time for a new one?, offers }
function tidyStock(stock) {
  const good = stock && typeof stock === "object" && Array.isArray(stock.offers) && stock.offers.every((o) => o && goodItem(o.item));
  const n = wholeOr(stock && stock.n, 0, 1e9, 0);
  return good ? { n, old: !!stock.old, offers: stock.offers.slice(0, 9).map(({ item: { b, r, l }, sold }) => ({ item: { b, r, l }, sold: !!sold })) } : { n, old: true, offers: [] };
}
function tidySave(raw) {
  const save = newSave();
  if (!raw || typeof raw !== "object") return save;
  if (Array.isArray(raw.heroes)) save.heroes = raw.heroes.map(tidyHero).filter(Boolean).slice(0, mostHeroes);
  save.current = save.heroes.some((h) => h.id === raw.current) ? raw.current : save.heroes[0] ? save.heroes[0].id : "";
  for (const name of Object.keys(save.options)) if (raw.options && typeof raw.options[name] === "boolean") save.options[name] = raw.options[name];
  return save;
}
function readSave() {
  let text = null;
  try {
    text = localStorage.getItem(saveKey);
    const raw = text ? JSON.parse(text) : null;
    // Before a save from an older game gets changed, keep one copy of it, just in case.
    if (raw && (raw.version || 1) < saveVersion && !localStorage.getItem(saveKey + "-v1")) localStorage.setItem(saveKey + "-v1", text);
    return tidySave(raw);
  } catch (error) {
    // Keep the broken one to look at later, and start fresh.
    try { if (text) localStorage.setItem(saveKey + "-broken", text); } catch (e) { /* storage is off */ }
    return newSave();
  }
}
let saved = newSave();
const myHero = () => saved.heroes.find((h) => h.id === saved.current) || null;

function writeSave(save) {
  try { localStorage.setItem(saveKey, JSON.stringify(save)); return true; } catch (error) { return false; }
}
// Two tabs share one save. So read it again and change only this one hero.
function saveHero(hero) {
  const fresh = readSave(), at = fresh.heroes.findIndex((h) => h.id === hero.id);
  if (at >= 0) fresh.heroes[at] = hero; else if (fresh.heroes.length < mostHeroes) fresh.heroes.push(hero);
  fresh.current = hero.id;
  fresh.version = saveVersion;
  saved.heroes = fresh.heroes;
  saved.current = hero.id;
  return writeSave(fresh);
}
function removeHero(id) {
  const fresh = readSave();
  const tier = bestTier(fresh.heroes);
  fresh.heroes = fresh.heroes.filter((h) => h.id !== id);
  fresh.heroes.forEach((h) => { h.tier = tier; }); // the places you opened stay open
  fresh.current = fresh.heroes[0] ? fresh.heroes[0].id : "";
  saved.heroes = fresh.heroes;
  saved.current = fresh.current;
  writeSave(fresh);
}
function saveOptions() {
  const fresh = readSave();
  fresh.options = { ...saved.options };
  writeSave(fresh);
}
// What friends need to know about a hero. Only numbers and words from our own lists.
const wornItems = (hero) => slotOrder.map((slot) => hero.bag.find((i) => i.u === hero.worn[slot])).filter(Boolean);
// Opening a place counts for all the heroes on this phone.
const bestTier = (heroes) => Math.max(0, ...heroes.map((h) => h.tier));
function personOf(hero) {
  return cleanPerson({ tier: Math.max(hero.tier, bestTier(saved.heroes)), pid: hero.id, name: hero.name, color: hero.color, face: hero.face, cls: hero.cls, level: hero.level, spec: hero.spec, ranks: hero.ranks, rev: hero.rev, worn: wornItems(hero).map((i) => [itemOrder.indexOf(i.b), i.r, i.l, i.up]) });
}

// ----- Getting stronger -----
// Every reward has its own id. If we've seen it before, it changes nothing, so nothing is ever paid twice.
function takeReward(hero, reward) {
  if (reward.pid !== hero.id || hero.got.includes(reward.id)) return null;
  hero.got.push(reward.id);
  if (hero.got.length > rememberRewards) hero.got.shift();
  // From the shop: pay and get it in the same moment, or not at all.
  const price = reward.price || 0;
  const stuck = price && reward.items.length && hero.bag.length + reward.items.length > bagSize && hero.bag.filter((i) => !isKept(hero, i)).length < reward.items.length;
  if (price > hero.coins || stuck) return { ...reward, xp: 0, coins: 0, items: [], sold: [], opened: false, leveled: 0, refused: stuck ? "bag" : "coins" };
  hero.coins -= price;
  const before = hero.level, build = { spec: hero.spec, ranks: hero.ranks }, sold = [];
  hero.xp += reward.xp;
  if (reward.xp) hero.stock.old = true; // you went on an adventure, so the shop in town gets new things
  hero.level = levelOf(hero.xp);
  if (hero.level > before) growBuild(hero);
  hero.coins += reward.coins;
  const opened = (reward.beat || 0) > Math.max(hero.tier, bestTier(saved.heroes));
  hero.tier = Math.max(hero.tier, reward.beat || 0);
  for (const item of reward.items) {
    const mine = { u: 1 + Math.max(0, ...hero.bag.map((i) => i.u)), ...item, up: 0, fresh: true, fav: false };
    hero.bag.push(mine);
    if (hero.bag.length <= bagSize) continue;
    // No room! The least useful thing you aren't wearing turns into coins.
    const spare = hero.bag.filter((i) => !isKept(hero, i) && !(price && i === mine)).sort((a, b) => itemScore(a) - itemScore(b))[0];
    sellItem(hero, spare);
    sold.push(spare);
  }
  return { ...reward, sold, opened, leveled: hero.level > before ? hero.level : 0, learned: whatsNew(build, hero) };
}

// ----- The special and the talents -----
// The points come from the level, so a level can never pay twice, however many times this runs.
function growBuild(hero) {
  hero.spec = specIdOf({ ...hero, spec: hero.spec || hero.want });
  if (hero.guided) hero.ranks = guidedRanks(hero.spec, hero.level);
  hero.rev++;
}
// The only way a player's own change gets saved: all of it, or nothing.
function useBuild(hero, { guided = hero.guided, spec = hero.spec, ranks }) {
  const build = { cls: hero.cls, level: hero.level, spec, ranks: guided ? guidedRanks(spec, hero.level) : ranks };
  if (buildProblem(build)) return false;
  Object.assign(hero, { guided, spec, want: spec || hero.want, ranks: { ...build.ranks }, rev: hero.rev + 1, mended: false });
  return true;
}
function wantSpec(hero, spec) { if (isSpecFor(spec, hero.cls)) hero.want = spec; } // at level 1: which one you'd like first
function wearItem(hero, item) { if (goodItem(item, hero.cls)) { hero.worn[items[item.b].slot] = item.u; item.fresh = false; } }
// Things you wear, and things with a 💛, can't be sold or taken apart. Not even by accident.
const isKept = (hero, item) => !!item.fav || Object.values(hero.worn).includes(item.u);
function sellItem(hero, item) { // the Blacksmith's "take apart" is the same thing
  if (!hero.bag.includes(item) || isKept(hero, item)) return false;
  hero.coins += sellPrice(item);
  hero.bag = hero.bag.filter((i) => i !== item);
  return true;
}
function upgradeItem(hero, item) {
  const price = upgradePrice(item);
  if (!hero.bag.includes(item) || hero.coins < price || rankOf(item) >= tune.smith.most) return false;
  hero.coins -= price;
  item.up = rankOf(item) + 1;
  return true;
}
// Boo's Shop in town. New things come after an adventure, and stay the same until the next one.
function stockInTown(hero) {
  if (!hero.stock.old && hero.stock.offers.length) return hero.stock;
  const { offers: count, luck, younger } = tune.town, dice = makeDice(Math.floor(Math.random() * 1e9));
  const offers = rollOffers(dice, { cls: hero.cls, level: Math.max(1, hero.level - younger), luck, count }).map(({ item }) => ({ item, sold: false }));
  hero.stock = { n: hero.stock.n + 1, old: false, offers };
  return hero.stock;
}
// Buying is a reward with a price, like in the dungeon's shop. The delivery number and the place on the
// shelf make its id, so tapping twice (or a refresh in the middle) can't pay twice.
function buyInTown(hero, number) {
  const { n, offers } = hero.stock, offer = offers[number];
  if (!offer || offer.sold) return null;
  const got = takeReward(hero, { id: `town-${n}-${number}`, pid: hero.id, xp: 0, coins: 0, items: [offer.item], price: shopPrice(offer.item) });
  if (got && got.refused) hero.got.pop(); // nothing happened, so you may try again when you have the coins
  else offer.sold = true;
  return got;
}
// A rough guess of how useful an item is, for the "Wear the best" button.
const itemScore = (item) => { const s = itemStats(item), worth = { power: 1.2, health: 1, speed: 1.4, haste: 1.1, cool: 0.8, guard: 1.3 }; return Object.keys(s).reduce((sum, k) => sum + s[k] * worth[k], 0) + (rarities[item.r].effect || 0) * 15; };
function wearBest(hero) {
  const holds = hero.bag.find((i) => i.u === hero.worn.weapon), kind = holds && items[holds.b].kind; // if you like hammers, you keep a hammer
  for (const slot of slotOrder) {
    const best = hero.bag.filter((i) => items[i.b].slot === slot && goodItem(i, hero.cls) && (slot !== "weapon" || !kind || items[i.b].kind === kind)).sort((a, b) => itemScore(b) - itemScore(a))[0];
    if (best) wearItem(hero, best);
  }
}
