// ===== SHOP SETTINGS: change these numbers and see what happens! =====
const coinsPerBonk = 2;    // coins for every hit you land
const coinsPerWin = 10;    // coins for winning fight 1. Fight 2 pays double, and so on
const jumpPrices = [25, 50, 100]; // each one lets you jump 1 square farther
const incomePrices = [40, 120, 250]; // first one pays 2 times the coins, then 3 times, then 4
const rebirthPrice = 500;  // the 1st rebirth. The 2nd costs double, the 3rd costs triple...
const mostExtraHearts = 3; // each rebirth gives 1 extra heart, up to this many

// reach = how many squares away it can hit. power = hearts it takes away.
// Some have a special trick:
//   overRocks = shoots over rocks          freezes = the monster can't move away
//   coinTimes = more coins for each hit    splash = also hits monsters touching the one you hit
//   hitsAll = hits every monster it can reach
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

  // Silly blasters. "blaster: true" puts them in their own part of the shop.
  { blaster: true, id: "bubble",   name: "Bubble Blaster",       icon: "🧼", price: 35,   reach: 4, power: 1, hit: "BLOOP!" },
  { blaster: true, id: "water",    name: "Water Blaster",        icon: "🔫", price: 45,   reach: 3, power: 1, hit: "SPLASH!", splash: true, trick: "Splash" },
  { blaster: true, id: "foam",     name: "Foam Blaster",         icon: "🧽", price: 55,   reach: 5, power: 1, hit: "FWOOMP!" },
  { blaster: true, id: "popcorn",  name: "Popcorn Popper",       icon: "🍿", price: 90,   reach: 2, power: 1, hit: "POP POP POP!", hitsAll: true, trick: "Hits everyone" },
  { blaster: true, id: "paint",    name: "Paint Blaster",        icon: "🎨", price: 110,  reach: 3, power: 2, hit: "SPLOTCH!", splash: true, trick: "Splash" },
  { blaster: true, id: "marsh",    name: "Marshmallow Launcher", icon: "🍡", price: 130,  reach: 5, power: 2, hit: "FLUFF!" },
  { blaster: true, id: "hotdog",   name: "Hot Dog Launcher",     icon: "🌭", price: 160,  reach: 4, power: 2, hit: "MUSTARD!", overRocks: true, trick: "Over rocks" },
  { blaster: true, id: "coin",     name: "Coin Cannon",          icon: "💸", price: 180,  reach: 4, power: 1, hit: "CHA-CHING!", coinTimes: 5, trick: "5 times the hit coins" },
  { blaster: true, id: "blizzard", name: "Blizzard Blaster",     icon: "❄️", price: 220,  reach: 4, power: 1, hit: "FREEEEZE!", hitsAll: true, freezes: true, trick: "Freezes everyone" },
  { blaster: true, id: "confetti", name: "Confetti Cannon",      icon: "🎉", price: 240,  reach: 3, power: 2, hit: "PARTY!", hitsAll: true, trick: "Hits everyone" },
  { blaster: true, id: "pizza",    name: "Pizza Launcher",       icon: "🍕", price: 280,  reach: 5, power: 3, hit: "EXTRA CHEESE!", splash: true, trick: "Splash" },
  { blaster: true, id: "zapper",   name: "Lightning Blaster",    icon: "⚡", price: 350,  reach: 6, power: 2, hit: "KA-ZAP!", hitsAll: true, trick: "Hits everyone" },
  { blaster: true, id: "donut",    name: "Donut Blaster",        icon: "🍩", price: 400,  reach: 7, power: 4, hit: "SPRINKLES!", splash: true, trick: "Splash" },
  { blaster: true, id: "galaxy",   name: "Galaxy Blaster",       icon: "🌌", price: 1000, reach: 7, power: 5, hit: "GALAXY BLAST!", hitsAll: true, overRocks: true, trick: "Hits everyone, over rocks" },
];

// ===== SAVING: coins stay in this browser, even after you lose =====
const saveName = "one-move-duel-save";
const saved = { coins: 0, jumps: 0, income: 0, rebirths: 0, owned: ["hammer"], weapon: "hammer" };

function loadSave() {
  try {
    const old = JSON.parse(localStorage.getItem(saveName)) || {};
    // Check everything, in case the save is broken or from an older version.
    if (old.coins > 0) saved.coins = Math.floor(old.coins);
    if (old.jumps > 0) saved.jumps = Math.min(jumpPrices.length, Math.floor(old.jumps));
    if (old.rebirths > 0) saved.rebirths = Math.floor(old.rebirths);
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
function coinTimes() { return (1 + saved.income) * (1 + saved.rebirths); }
function maxHearts() { return heroHearts + Math.min(saved.rebirths, mostExtraHearts); }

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

// ===== REBIRTH: start over, but stronger forever =====
let rebirthSure = false; // true after the first press, so nobody does it by accident

function nextRebirthPrice() { return rebirthPrice * (saved.rebirths + 1); }
function pressRebirth() {
  if (saved.coins < nextRebirthPrice()) return;
  if (!rebirthSure) {
    rebirthSure = true;
    shopOpenedAt = performance.now(); // a fast double tap does not count as "sure"
    return;
  }
  rebirthSure = false;
  Object.assign(saved, { coins: 0, jumps: 0, income: 0, owned: ["hammer"], weapon: "hammer", rebirths: saved.rebirths + 1 });
  writeSave();
  shopLevel = 0; // back to the first fight
  playSound(520, 0.2);
  setTimeout(() => playSound(780, 0.2), 150);
  setTimeout(() => playSound(1040, 0.4), 300);
}

// ===== SHOWING THE SHOP =====
const shopScreen = document.getElementById("shop");
const shopList = document.getElementById("shopList");
let shopOpenedAt = 0;
let afterShop = null; // what to do when you press Fight

function openShop(whenDone) {
  afterShop = whenDone;
  rebirthSure = false;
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
    if (action !== pressRebirth) rebirthSure = false; // changed your mind
    action();
    drawShop();
    // The buttons were made again, so put the keyboard back where it was.
    const again = shopList.children[spot].querySelector("button");
    (again.disabled ? document.getElementById("fight") : again).focus();
  };
  row.append(label, button);
  shopList.append(row);
}

function addShopTitle(text) {
  const title = document.createElement("h3");
  title.textContent = text;
  shopList.append(title);
}

function drawShop() {
  document.getElementById("coins").textContent = "🪙 " + saved.coins + " coins" + (saved.rebirths ? "  ·  🔄 " + saved.rebirths : "");
  document.getElementById("fight").textContent = "Start fight " + (nextLevel() + 1) + "!";
  shopList.replaceChildren();
  addShopTitle("Upgrades");
  const price = jumpPrices[saved.jumps];
  const about = "You jump " + jumpDistance() + " squares now";
  if (price === undefined) addShopRow("🦘", "Longer Jump", about, "Max!", false);
  else addShopRow("🦘", "Longer Jump", about, "🪙 " + price, saved.coins >= price, buyJump);
  const incomePrice = incomePrices[saved.income];
  const incomeAbout = coinTimes() === 1 ? "Earn 2 times the coins" : "You earn " + coinTimes() + " times the coins now";
  if (incomePrice === undefined) addShopRow("💰", "More Income", incomeAbout, "Max!", false);
  else addShopRow("💰", "More Income", incomeAbout, "🪙 " + incomePrice, saved.coins >= incomePrice, buyIncome);
  const rebirthAbout = rebirthSure
    ? "You lose your coins and everything you bought!"
    : "Start over. Forever: coins times " + (saved.rebirths + 2) + (saved.rebirths < mostExtraHearts ? ", +1 heart" : "");
  addShopRow("🔄", "Rebirth", rebirthAbout, rebirthSure ? "Do it!" : "🪙 " + nextRebirthPrice(), saved.coins >= nextRebirthPrice(), pressRebirth);
  addShopTitle("Weapons");
  addWeaponRows(weapons.filter((weapon) => !weapon.blaster));
  addShopTitle("Blasters");
  addWeaponRows(weapons.filter((weapon) => weapon.blaster));
}

function addWeaponRows(list) {
  for (const weapon of list) {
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
