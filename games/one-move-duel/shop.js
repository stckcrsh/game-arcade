// ===== SHOP SETTINGS: change these numbers and see what happens! =====
const coinsPerBonk = 2;    // coins for every hit you land
const coinsPerWin = 10;    // coins for beating enemy 1. Enemy 2 pays double, and so on
const jumpPrices = [25, 50, 100]; // each one lets you jump 1 square farther
const incomePrices = [40, 120, 250]; // first one pays 2 times the coins, then 3 times, then 4

// reach = how many squares away it can hit. power = hearts it takes away.
// Some weapons have a special trick: overRocks, freezes or coinTimes.
const weapons = [
  { id: "hammer", name: "Toy Hammer",    icon: "🔨", price: 0,   reach: 1, power: 1, hit: "BONK!" },
  { id: "snowball", name: "Snowball",    icon: "⚪", price: 15,  reach: 2, power: 1, hit: "SPLAT!" },
  { id: "bow",    name: "Sticky Bow",    icon: "🏹", price: 30,  reach: 3, power: 1, hit: "THWIP!" },
  { id: "glove",  name: "Boxing Glove",  icon: "🥊", price: 50,  reach: 1, power: 2, hit: "POW!" },
  { id: "boomerang", name: "Boomerang",  icon: "🪃", price: 60,  reach: 3, power: 1, hit: "WHOOSH!", overRocks: true, trick: "Flies over rocks" },
  { id: "chicken", name: "Rubber Chicken", icon: "🐔", price: 75, reach: 1, power: 3, hit: "SQUAWK!" },
  { id: "piggy",  name: "Piggy Popper",  icon: "🐷", price: 80,  reach: 2, power: 1, hit: "OINK!", coinTimes: 3, trick: "3 times the hit coins" },
  { id: "freeze", name: "Freeze Ray",    icon: "🧊", price: 100, reach: 3, power: 1, hit: "BRRR!", freezes: true, trick: "Enemy can't move after" },
  { id: "wand",   name: "Magic Wand",    icon: "🪄", price: 120, reach: 4, power: 2, hit: "ZAP!" },
  { id: "banana", name: "Banana Cannon", icon: "🍌", price: 200, reach: 5, power: 3, hit: "SPLOOSH!" },
  { id: "rainbow", name: "Rainbow Laser", icon: "🌈", price: 300, reach: 7, power: 4, hit: "SPARKLE BLAST!", overRocks: true, trick: "Goes over rocks" },
];

// ===== SAVING: coins stay in this browser, even after you lose =====
const saveName = "one-move-duel-save";
const saved = { coins: 0, jumps: 0, income: 0, owned: ["hammer"], weapon: "hammer" };

function loadSave() {
  try {
    const old = JSON.parse(localStorage.getItem(saveName)) || {};
    // Check everything, in case the save is broken or from an older version.
    if (old.coins > 0) saved.coins = Math.floor(old.coins);
    if (old.jumps > 0) saved.jumps = Math.min(jumpPrices.length, Math.floor(old.jumps));
    if (old.income > 0) saved.income = Math.min(incomePrices.length, Math.floor(old.income));
    if (Array.isArray(old.owned)) {
      saved.owned = weapons.map((w) => w.id).filter((id) => id === "hammer" || old.owned.includes(id));
    }
    if (saved.owned.includes(old.weapon)) saved.weapon = old.weapon;
  } catch (error) { /* no save yet, so start fresh */ }
}
function writeSave() {
  try { localStorage.setItem(saveName, JSON.stringify(saved)); } catch (error) { /* still playable */ }
}

function myWeapon() { return weapons.find((weapon) => weapon.id === saved.weapon); }
function jumpDistance() { return heroSteps + saved.jumps; }
function coinTimes() { return 1 + saved.income; }

// Gives you the coins, and tells the game how many you really got.
function earnCoins(amount) {
  const total = amount * coinTimes();
  saved.coins += total;
  writeSave();
  return total;
}

// ===== BUYING =====
function pay(price) {
  if (saved.coins < price) return false;
  saved.coins -= price;
  playSound(780, 0.15);
  return true;
}
function useWeapon(weapon) {
  if (!saved.owned.includes(weapon.id)) {
    if (!pay(weapon.price)) return;
    saved.owned.push(weapon.id);
  }
  saved.weapon = weapon.id;
  writeSave();
}
function buyJump() {
  if (saved.jumps >= jumpPrices.length || !pay(jumpPrices[saved.jumps])) return;
  saved.jumps++;
  writeSave();
}

function buyIncome() {
  if (saved.income >= incomePrices.length || !pay(incomePrices[saved.income])) return;
  saved.income++;
  writeSave();
}

// ===== SHOWING THE SHOP =====
const shopScreen = document.getElementById("shop");
const shopList = document.getElementById("shopList");
let shopOpenedAt = 0;
let afterShop = null; // what to do when you press Fight

function openShop(whenDone) {
  afterShop = whenDone;
  shopOpenedAt = performance.now();
  shopScreen.hidden = false;
  drawShop();
  shopScreen.focus();
}

function addShopRow(icon, name, about, buttonText, canPress, action) {
  const row = document.createElement("div");
  row.className = "row";
  const label = document.createElement("span");
  label.textContent = icon + " " + name;
  const small = document.createElement("small");
  small.textContent = about;
  label.append(small);
  const button = document.createElement("button");
  button.textContent = buttonText;
  button.disabled = !canPress;
  const spot = shopList.children.length;
  button.onclick = () => {
    if (tooSoon()) return;
    action();
    drawShop();
    // The buttons were made again, so put the keyboard back where it was.
    const again = shopList.children[spot].querySelector("button");
    (again.disabled ? document.getElementById("fight") : again).focus();
  };
  row.append(label, button);
  shopList.append(row);
}

function drawShop() {
  document.getElementById("coins").textContent = "🪙 " + saved.coins + " coins";
  document.getElementById("fight").textContent = "Fight " + enemies[nextLevel()].name + "!";
  shopList.replaceChildren();
  const price = jumpPrices[saved.jumps];
  const about = "You jump " + jumpDistance() + " squares now";
  if (price === undefined) addShopRow("🦘", "Longer Jump", about, "Max!", false);
  else addShopRow("🦘", "Longer Jump", about, "🪙 " + price, saved.coins >= price, buyJump);
  const incomePrice = incomePrices[saved.income];
  const incomeAbout = saved.income === 0 ? "Earn 2 times the coins" : "You earn " + coinTimes() + " times the coins now";
  if (incomePrice === undefined) addShopRow("💰", "More Income", incomeAbout, "Max!", false);
  else addShopRow("💰", "More Income", incomeAbout, "🪙 " + incomePrice, saved.coins >= incomePrice, buyIncome);
  for (const weapon of weapons) {
    const about = "Reach " + weapon.reach + " · Power " + weapon.power + (weapon.trick ? " · " + weapon.trick : "");
    if (weapon.id === saved.weapon) addShopRow(weapon.icon, weapon.name, about, "Using", false);
    else if (saved.owned.includes(weapon.id)) addShopRow(weapon.icon, weapon.name, about, "Use", true, () => useWeapon(weapon));
    else addShopRow(weapon.icon, weapon.name, about, "🪙 " + weapon.price, saved.coins >= weapon.price, () => useWeapon(weapon));
  }
}

// The tap that opens the shop could also press a button by accident.
function tooSoon() { return performance.now() - shopOpenedAt < 400; }

document.getElementById("fight").onclick = () => {
  if (tooSoon()) return;
  shopScreen.hidden = true;
  document.activeElement.blur();
  afterShop();
};

// Up and down arrows go between the buttons.
shopScreen.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  const buttons = [...shopScreen.querySelectorAll("button:not(:disabled)")];
  const now = buttons.indexOf(document.activeElement);
  const next = event.key === "ArrowDown" ? now + 1 : Math.max(now, 0) - 1;
  buttons[(next + buttons.length) % buttons.length].focus();
});

loadSave();
