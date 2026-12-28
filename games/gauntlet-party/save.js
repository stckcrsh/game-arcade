// ===== SAVE: heroes live in this browser only =====
// Each hero is { id, name, color, face, cls, level, xp, coins, bag, worn, talent, got }.
// Clearing the browser's data erases them, and they don't travel to other phones.
const saveKey = "gauntlet-party-save", saveVersion = 1, mostHeroes = 6;

function newSave() { return { version: saveVersion, heroes: [], current: "", options: { auto: false, easy: false, big: false, sound: true } }; }
function newHero({ name = 0, color = 0, face = 0, cls = "guardian" }) {
  const id = Array.from({ length: 12 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
  return tidyHero({ id, name, color, face, cls });
}
const wholeOr = (value, low, high, other) => (Number.isInteger(value) && value >= low && value <= high ? value : other);

// Fix anything missing or strange, so an old or broken save can't crash the game.
function tidyHero(h) {
  if (!h || typeof h !== "object" || typeof h.id !== "string" || !/^[a-z0-9]{6,20}$/.test(h.id)) return null;
  return {
    id: h.id, name: wholeOr(h.name, 0, heroNames.length - 1, 0), color: wholeOr(h.color, 0, heroColors.length - 1, 0), face: wholeOr(h.face, 0, heroFaces.length - 1, 0),
    cls: classes[h.cls] ? h.cls : "guardian", level: 1, xp: Number.isFinite(h.xp) && h.xp > 0 ? h.xp : 0,
  };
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
    return tidySave(text ? JSON.parse(text) : null);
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
  saved.heroes = fresh.heroes;
  saved.current = hero.id;
  return writeSave(fresh);
}
function removeHero(id) {
  const fresh = readSave();
  fresh.heroes = fresh.heroes.filter((h) => h.id !== id);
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
function personOf(hero) { return { pid: hero.id, name: hero.name, color: hero.color, face: hero.face, cls: hero.cls, level: hero.level }; }
