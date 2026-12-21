// ===== SHOP SETTINGS: change prices, or add your own toppings! =====
const coinsPerPoint = 0.5; // coins you get for each point your snowman scores
const styleBonus = 20;     // extra points for each topping your snowman wears

// "spot" is where it goes. A snowman can only wear one thing in each spot,
// so the top hat and the crown take turns.
const shopItems = [
  { id: "arms",       name: "Stick Arms", emoji: "🌿", price: 50,  spot: "arms" },
  { id: "scarf",      name: "Red Scarf",  emoji: "🧣", price: 80,  spot: "neck" },
  { id: "earmuffs",   name: "Earmuffs",   emoji: "🎧", price: 100, spot: "ears" },
  { id: "sunglasses", name: "Sunglasses", emoji: "🕶️", price: 150, spot: "eyes" },
  { id: "tophat",     name: "Top Hat",    emoji: "🎩", price: 200, spot: "hat" },
  { id: "crown",      name: "Gold Crown", emoji: "👑", price: 400, spot: "hat" },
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
    localStorage.setItem("makeASnowman.wearing", JSON.stringify(wearing));
  } catch (problem) {
    // Can't save here. The game still works, it just forgets later.
  }
}

let coins = loadSaved("coins", 0);
let owned = loadSaved("owned", []);     // ids of toppings you bought
let wearing = loadSaved("wearing", []); // ids of toppings the snowman has on

// ===== THE SHOP PANEL =====
const shopPanel = document.getElementById("shop");
const shopButton = document.getElementById("shopButton");
let shopOpen = false;

function toggleShop() {
  shopOpen = !shopOpen;
  shopPanel.hidden = !shopOpen;
  showShop();
}
shopButton.addEventListener("click", toggleShop);

// Build the list of toppings again, so it always shows the latest coins.
function showShop() {
  shopPanel.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "Shop & Decorate";
  const wallet = document.createElement("p");
  wallet.textContent = "🪙 " + coins + " coins. Each topping worn = +" + styleBonus + " points on your next snowman!";
  shopPanel.append(title, wallet);

  for (const item of shopItems) {
    const card = document.createElement("button");
    card.className = "card";
    let words;
    if (wearing.includes(item.id)) {
      words = "✅ Wearing (tap to take off)";
      card.classList.add("on");
    } else if (owned.includes(item.id)) {
      words = "Tap to put on";
    } else if (coins >= item.price) {
      words = "Buy for 🪙 " + item.price;
    } else {
      words = "🪙 " + item.price + " (need " + (item.price - coins) + " more)";
      card.classList.add("tooMuch");
    }
    card.innerHTML = "<b>" + item.emoji + " " + item.name + "</b><br>" + words;
    card.addEventListener("click", () => clickItem(item));
    shopPanel.append(card);
  }

  const close = document.createElement("button");
  close.textContent = "Done";
  close.className = "card done";
  close.addEventListener("click", toggleShop);
  shopPanel.append(close);
}

function clickItem(item) {
  if (wearing.includes(item.id)) {
    wearing = wearing.filter((id) => id !== item.id); // take it off
  } else if (owned.includes(item.id)) {
    putOn(item);
  } else if (coins >= item.price) {
    coins -= item.price;
    owned.push(item.id);
    putOn(item); // new stuff goes straight on, so you can see it
  }
  saveAll();
  showShop();
}

// Take off anything else in the same spot first, then put this on.
function putOn(item) {
  wearing = wearing.filter((id) => {
    const other = shopItems.find((thing) => thing.id === id);
    return other && other.spot !== item.spot;
  });
  wearing.push(item.id);
}

function earnCoins(points) {
  const earned = Math.round(points * coinsPerPoint);
  coins += earned;
  saveAll();
  return earned;
}
