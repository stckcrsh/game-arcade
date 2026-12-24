// ===== SHOP: spend coins to grow your bakery =====
const firstOvenPrice = 25;   // the first extra oven costs this
const firstHelperPrice = 40; // the first helper costs this
const priceGrowth = 1.7;     // each one costs this many times more than the one before
const maxHelpers = 8;
const saveName = "jingle-bakery-save"; // where the browser keeps your bakery

// Every section comes with one free oven, so only count the extra ones.
function ovenPrice() {
  const extraOvens = ovens.length - counters.length;
  return Math.round(firstOvenPrice * priceGrowth ** extraOvens);
}
function helperPrice() { return Math.round(firstHelperPrice * priceGrowth ** helpers.length); }

// Buy an oven for the section you're standing in.
function buyOven() {
  const section = sectionAt(player.x);
  if (ovensIn(section) >= ovensPerSection || coins < ovenPrice()) return;
  coins -= ovenPrice();
  addOven(section);
  afterBuying("New oven! 🔥");
}

// Hire a helper. It works in the section you're standing in.
function buyHelper() {
  if (helpers.length >= maxHelpers || coins < helperPrice()) return;
  coins -= helperPrice();
  const section = sectionAt(player.x);
  addHelper(section);
  afterBuying("New helper for " + cookieKinds[section].emoji + "! 🧝");
}

// Learn a new cookie: the bakery gets a new section for it, with its own oven and counter.
function buyCookie() {
  if (cookiesKnown >= cookieKinds.length) return;
  const next = cookieKinds[cookiesKnown];
  if (coins < next.unlockCost) return;
  coins -= next.unlockCost;
  cookiesKnown += 1;
  addSection();
  addOven(counters.length - 1);
  afterBuying(next.emoji + " New " + next.name + " shop! Walk right →");
}

function afterBuying(message) {
  popUp(message, player.x, 3.5, player.z);
  playBuySound(); // in christmas.js
  saveGame();
  refreshShop();
  if (!elvesPanel.hidden) fillElvesPanel(); // show the new helper or shop in the panel
}

// Update the coin count and the words and prices on the shop buttons.
function refreshShop() {
  document.getElementById("coins").textContent = "🪙 " + coins;
  document.getElementById("sold").textContent = "Cookies sold: " + cookiesSold;

  const section = sectionAt(player.x);
  const here = cookieKinds[section].emoji;
  setButton("ovenButton", "🔥 Oven for " + here, ovensIn(section) >= ovensPerSection ? null : ovenPrice());
  setButton("helperButton", "🧝 Helper for " + here, helpers.length >= maxHelpers ? null : helperPrice());
  const next = cookieKinds[cookiesKnown];
  setButton("cookieButton", next ? next.emoji + " " + next.name + " shop" : "All cookies", next ? next.unlockCost : null);
}

// price null means you already have them all.
function setButton(id, words, price) {
  const button = document.getElementById(id);
  button.textContent = price === null ? words + " (MAX)" : words + " 🪙" + price;
  button.disabled = price === null || coins < price;
}

// ===== SAVING: the browser remembers your bakery (only on this device) =====
function saveGame() {
  const save = {
    coins, cookiesSold, cookiesKnown,
    ovenSections: ovens.map((oven) => oven.section), // which section each oven is in
    helperSections: helpers.map((helper) => helper.section), // which section each helper works in
  };
  localStorage.setItem(saveName, JSON.stringify(save));
}

function loadGame() {
  let save = {};
  try { save = JSON.parse(localStorage.getItem(saveName)) || {}; } catch (oops) { save = {}; }
  coins = save.coins || 0;
  cookiesSold = save.cookiesSold || 0;
  cookiesKnown = keepBetween(save.cookiesKnown || 1, 1, cookieKinds.length);
  for (let i = 0; i < cookiesKnown; i++) addSection();

  // Older saves only counted ovens, so give each section one and put the rest in the first section.
  let ovenSections = save.ovenSections;
  if (!Array.isArray(ovenSections)) {
    ovenSections = counters.map((counter) => counter.section);
    for (let i = ovenSections.length; i < (save.ovens || 0); i++) ovenSections.push(0);
  }
  for (const section of ovenSections) {
    if (section < counters.length && ovensIn(section) < ovensPerSection) addOven(section);
  }
  // Every section needs at least one oven.
  for (const counter of counters) if (ovensIn(counter.section) === 0) addOven(counter.section);

  // Older saves only counted helpers, so spread them out over the sections.
  let helperSections = save.helperSections;
  if (!Array.isArray(helperSections)) {
    helperSections = [];
    for (let i = 0; i < (save.helpers || 0); i++) helperSections.push(i % counters.length);
  }
  for (const section of helperSections.slice(0, maxHelpers)) {
    addHelper(keepBetween(section, 0, counters.length - 1));
  }
}

// Start over from nothing (asks first, so you don't do it by accident).
function startOver() {
  if (!confirm("Start a brand new bakery? You will lose your coins and everything you bought.")) return;
  localStorage.removeItem(saveName);
  location.reload();
}

// Hook up the buttons. blur() lets go of the button, so the arrow keys still walk the elf.
function hookUp(id, action) {
  const button = document.getElementById(id);
  button.addEventListener("click", () => { action(); button.blur(); });
}
hookUp("ovenButton", buyOven);
hookUp("helperButton", buyHelper);
hookUp("cookieButton", buyCookie);
hookUp("startOverButton", startOver);

loadGame();
refreshShop();

// Start the game loop last, after every file has loaded.
requestAnimationFrame(gameLoop);
