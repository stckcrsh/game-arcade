// ===== SHOP: spend coins to grow your bakery =====
const firstOvenPrice = 25;   // the 2nd oven costs this
const firstHelperPrice = 40; // the 1st helper costs this
const maxHelpers = 5;
const saveName = "jingle-bakery-save"; // where the browser keeps your bakery

// Each one costs double the one before, so the game keeps getting bigger.
function ovenPrice() { return firstOvenPrice * 2 ** (ovens.length - 1); }
function helperPrice() { return firstHelperPrice * 2 ** helpers.length; }

function buyOven() {
  if (ovens.length >= ovenSpots.length || coins < ovenPrice()) return;
  coins -= ovenPrice();
  addOven();
  afterBuying("New oven! 🔥");
}

function buyHelper() {
  if (helpers.length >= maxHelpers || coins < helperPrice()) return;
  coins -= helperPrice();
  addHelper();
  afterBuying("New helper! 🧝");
}

function buyCookie() {
  if (cookiesKnown >= cookieKinds.length) return;
  const next = cookieKinds[cookiesKnown];
  if (coins < next.unlockCost) return;
  coins -= next.unlockCost;
  cookiesKnown += 1;
  afterBuying(next.emoji + " " + next.name + "!");
}

function afterBuying(message) {
  popUp(message, player.x, 3.5, player.z);
  saveGame();
  refreshShop();
}

// Update the coin count and the words and prices on the shop buttons.
function refreshShop() {
  document.getElementById("coins").textContent = "🪙 " + coins;
  document.getElementById("sold").textContent = "Cookies sold: " + cookiesSold;

  setButton("ovenButton", "🔥 Oven", ovens.length >= ovenSpots.length ? null : ovenPrice());
  setButton("helperButton", "🧝 Helper", helpers.length >= maxHelpers ? null : helperPrice());
  const next = cookieKinds[cookiesKnown];
  setButton("cookieButton", next ? next.emoji + " " + next.name : "All cookies", next ? next.unlockCost : null);
}

// price null means you already have them all.
function setButton(id, words, price) {
  const button = document.getElementById(id);
  button.textContent = price === null ? words + " (MAX)" : words + " 🪙" + price;
  button.disabled = price === null || coins < price;
}

// ===== SAVING: the browser remembers your bakery (only on this device) =====
function saveGame() {
  const save = { coins, cookiesSold, ovens: ovens.length, helpers: helpers.length, cookiesKnown };
  localStorage.setItem(saveName, JSON.stringify(save));
}

function loadGame() {
  let save = {};
  try { save = JSON.parse(localStorage.getItem(saveName)) || {}; } catch (oops) { save = {}; }
  coins = save.coins || 0;
  cookiesSold = save.cookiesSold || 0;
  cookiesKnown = keepBetween(save.cookiesKnown || 1, 1, cookieKinds.length);
  const ovenCount = keepBetween(save.ovens || 1, 1, ovenSpots.length);
  while (ovens.length < ovenCount) addOven();
  const helperCount = keepBetween(save.helpers || 0, 0, maxHelpers);
  while (helpers.length < helperCount) addHelper();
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
