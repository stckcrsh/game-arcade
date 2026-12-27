// ===== ALL THE HEROES: names, powers and how to unlock them =====
// Power numbers: 1 is normal, 1.4 is a bit more, 2 is double.
// limb and glove are the colors of the arms and legs. body picks the drawing in people3d.js.
const heroes = [
  { name: "Midnight Swing", body: "midnight", limb: suitColor, glove: stripeColor,
    power: "Good at everything" },
  { name: "Loop Lemur", body: "lemur", limb: "#6d6780", glove: "#f3efe6",
    power: "Super fast climber", climb: 1.8, needBonks: 5 },
  { name: "Sir Toasty", body: "toasty", limb: "#8b93a8", glove: "#e0574f",
    power: "2 extra hearts", extraHearts: 2, needBonks: 15 },
  { name: "Moon Whisker", body: "cat", limb: "#e8e6f5", glove: "#7f8fe0",
    power: "Super high jumper", jump: 1.4, needCity: "Moonlight City" },
  { name: "Coconut Kid", body: "coconut", limb: "#8a5a38", glove: "#ff8fa8",
    power: "Super fast runner", run: 1.4, needCity: "Sunny Beach" },
  { name: "Frostbeak", body: "penguin", limb: "#2b4a78", glove: "#ffa03d",
    power: "Flies farther off balloons", fly: 1.8, needCity: "Snow Town" },
  { name: "Blip", body: "alien", limb: "#7fd65c", glove: "#c77dff",
    power: "Extra long yo-yo", reach: 1.6, needCity: "Star Station" },
  { name: "Captain Egg", body: "egg", limb: "#ffffff", glove: "#ffb62e",
    power: "One-bonk knockouts", bonk: 2, needAllCities: true },
];

// ===== PROGRESS: saved only in this browser =====
const saveName = "midnight-swing";
let progress = { bonked: 0, saved: [], hero: "Midnight Swing" };
let newHeroes = []; // names unlocked this round, so we can cheer

function loadProgress() {
  try {
    const old = JSON.parse(localStorage.getItem(saveName)) || {};
    if (Number.isFinite(old.bonked)) progress.bonked = old.bonked;
    if (Array.isArray(old.saved)) progress.saved = old.saved.filter((name) => cities.some((c) => c.name === name));
    if (heroes.some((h) => h.name === old.hero && isUnlocked(h))) progress.hero = old.hero;
  } catch { /* some browsers block saving. The game still works, it just forgets. */ }
}
function saveProgress() {
  try { localStorage.setItem(saveName, JSON.stringify(progress)); } catch { /* same here */ }
}

function isUnlocked(who) {
  if (who.needBonks) return progress.bonked >= who.needBonks;
  if (who.needCity) return progress.saved.includes(who.needCity);
  if (who.needAllCities) return cities.every((c) => progress.saved.includes(c.name));
  return true;
}
function howToUnlock(who) {
  if (who.needBonks) return `Beat ${who.needBonks} toasters (${progress.bonked} so far)`;
  if (who.needCity) return `Save ${who.needCity}`;
  return `Save all ${cities.length} cities (${progress.saved.length} so far)`;
}

// Change the progress, then see if anybody new got unlocked.
function addProgress(change) {
  const before = heroes.filter(isUnlocked);
  change();
  for (const who of heroes) {
    if (isUnlocked(who) && !before.includes(who)) newHeroes.push(who.name);
  }
  saveProgress();
}
function countToaster() { addProgress(() => { progress.bonked++; }); }
function countCity() {
  addProgress(() => { if (!progress.saved.includes(city.name)) progress.saved.push(city.name); });
}
