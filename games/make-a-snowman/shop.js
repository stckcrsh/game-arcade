// ===== SHOP SETTINGS: change prices, or add your own toppings! =====
const coinsPerPoint = 0.5; // coins you get for each point your snowman scores
const styleBonus = 20;     // extra points for each kind of topping your snowman wears

const shopItems = [
  { id: "arms",       name: "Stick Arms", emoji: "🌿", price: 50 },
  { id: "scarf",      name: "Red Scarf",  emoji: "🧣", price: 80 },
  { id: "earmuffs",   name: "Earmuffs",   emoji: "🎧", price: 100 },
  { id: "sunglasses", name: "Sunglasses", emoji: "🕶️", price: 150 },
  { id: "tophat",     name: "Top Hat",    emoji: "🎩", price: 200 },
  { id: "crown",      name: "Gold Crown", emoji: "👑", price: 400 },
];

// ===== SAVING =====
// localStorage keeps things in this browser, so your coins are still
// there after you close the game.
function loadSaved(name, startValue) {
  try {
    const text = localStorage.getItem("makeASnowman." + name);
    return text === null ? startValue : JSON.parse(text);
  } catch (problem) {
    return startValue; // some browsers block saving; just start fresh
  }
}

function saveAll() {
  try {
    localStorage.setItem("makeASnowman.coins", JSON.stringify(coins));
    localStorage.setItem("makeASnowman.owned", JSON.stringify(owned));
    localStorage.setItem("makeASnowman.placed", JSON.stringify(placed));
  } catch (problem) {
    // Can't save here. The game still works, it just forgets later.
  }
}

let coins = loadSaved("coins", 0);
let owned = loadSaved("owned", []);   // ids of toppings you bought
let placed = loadSaved("placed", []); // decorations stuck on the snowman (see toppings.js)
let holding = null;                   // the topping in your hand, waiting to be put on

// How many different kinds of toppings are on the snowman. Each kind gives style points.
function styleCount() {
  return new Set(placed.map((deco) => deco.id)).size;
}

// ===== THE SHOP PANEL =====
const shopPanel = document.getElementById("shop");
const shopButton = document.getElementById("shopButton");
let shopOpen = false;

function toggleShop() {
  if (!shopOpen && upgradesOpen) toggleUpgrades(); // only one panel at a time
  shopOpen = !shopOpen;
  shopPanel.hidden = !shopOpen;
  holding = null;
  showShop();
}
shopButton.addEventListener("click", toggleShop);

function addLine(text, className) {
  const line = document.createElement("p");
  line.textContent = text;
  if (className) line.className = className;
  shopPanel.append(line);
}

function addButton(html, className, whenClicked) {
  const button = document.createElement("button");
  button.className = className;
  button.innerHTML = html;
  button.addEventListener("click", whenClicked);
  shopPanel.append(button);
}

// Build the panel again, so it always shows the latest coins.
function showShop() {
  shopPanel.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "Shop & Decorate";
  shopPanel.append(title);
  addLine("🪙 " + coins + " coins. Each kind of topping on your snowman = +" + styleBonus + " points next time!");
  if (holding) addLine("✋ Now tap your snowman where you want it!", "hint");
  else addLine("Pick up a topping, then tap your snowman to stick it on. Tap a topping on the snowman to take it off.");

  for (const item of shopItems) {
    let words;
    let className = "card";
    const onSnowman = placed.filter((deco) => deco.id === item.id).length;
    if (holding === item.id) {
      words = "✋ In your hand! (tap again to put it back)";
      className += " on";
    } else if (owned.includes(item.id)) {
      words = "Tap to pick up" + (onSnowman > 0 ? " another (" + onSnowman + " on now)" : "");
    } else if (coins >= item.price) {
      words = "Buy for 🪙 " + item.price;
    } else {
      words = "🪙 " + item.price + " (need " + (item.price - coins) + " more)";
      className += " tooMuch";
    }
    addButton("<b>" + item.emoji + " " + item.name + "</b><br>" + words, className, () => clickItem(item));
  }

  if (placed.length > 0) addButton("Take everything off", "card", takeAllOff);
  addButton("Done", "card done", toggleShop);
}

function clickItem(item) {
  if (holding === item.id) {
    holding = null; // put it back
  } else if (owned.includes(item.id)) {
    holding = item.id;
  } else if (coins >= item.price) {
    coins -= item.price;
    owned.push(item.id);
    holding = item.id; // new stuff goes straight into your hand
  }
  saveAll();
  showShop();
}

function takeAllOff() {
  placed = [];
  saveAll();
  showShop();
}

function earnCoins(points) {
  const earned = Math.round(points * coinsPerPoint * incomeBoost()); // income upgrades give more
  coins += earned;
  saveAll();
  return earned;
}
