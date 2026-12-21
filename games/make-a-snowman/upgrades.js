// ===== UPGRADE SETTINGS: change these numbers and see what happens! =====
const maxLevel = 5;           // how many times you can buy each upgrade
const speedPerLevel = 0.25;   // each speed level rolls 25% faster
const incomePerLevel = 0.25;  // each income level gives 25% more coins
const speedPrice = 120;       // level 1 costs this, level 2 costs twice this, and so on
const incomePrice = 150;

let speedLevel = loadSaved("speedLevel", 0);
let incomeLevel = loadSaved("incomeLevel", 0);

// How much faster than normal you roll. 1 is normal, 1.5 is half again as fast.
// The hill gets longer by the same amount, so a roll takes the same time,
// but you zoom past more powder piles.
function speedBoost() {
  return 1 + speedLevel * speedPerLevel;
}

// How many times more coins you get.
function incomeBoost() {
  return 1 + incomeLevel * incomePerLevel;
}

// Each level costs more than the one before.
function priceOf(basePrice, level) {
  return basePrice * (level + 1);
}

function saveUpgrades() {
  try {
    localStorage.setItem("makeASnowman.speedLevel", JSON.stringify(speedLevel));
    localStorage.setItem("makeASnowman.incomeLevel", JSON.stringify(incomeLevel));
  } catch (problem) {
    // Can't save here. The game still works, it just forgets later.
  }
}

// ===== THE UPGRADES PANEL =====
const upgradesPanel = document.getElementById("upgrades");
const upgradesButton = document.getElementById("upgradesButton");
let upgradesOpen = false;

function toggleUpgrades() {
  if (shopOpen) toggleShop(); // only one panel at a time
  upgradesOpen = !upgradesOpen;
  upgradesPanel.hidden = !upgradesOpen;
  showUpgrades();
}
upgradesButton.addEventListener("click", toggleUpgrades);

function upgradeCard(emoji, name, level, basePrice, nowText, whenBought) {
  const card = document.createElement("button");
  card.className = "card";
  let words;
  if (level >= maxLevel) {
    words = "⭐ MAX level! " + nowText;
    card.classList.add("on");
  } else {
    const price = priceOf(basePrice, level);
    words = "Level " + level + " of " + maxLevel + ". " + nowText + "<br>";
    if (coins >= price) {
      words += "Upgrade for 🪙 " + price;
    } else {
      words += "🪙 " + price + " (need " + (price - coins) + " more)";
      card.classList.add("tooMuch");
    }
    card.addEventListener("click", () => {
      if (coins < price) return;
      coins -= price;
      whenBought();
      saveAll();
      saveUpgrades();
      showUpgrades();
    });
  }
  card.innerHTML = "<b>" + emoji + " " + name + "</b><br>" + words;
  upgradesPanel.append(card);
}

function showUpgrades() {
  upgradesPanel.innerHTML = "<h2>Upgrades</h2><p>🪙 " + coins + " coins</p>";
  upgradeCard("⚡", "Speed", speedLevel, speedPrice,
    "Rolling " + Math.round(speedBoost() * 100) + "% speed.", () => speedLevel++);
  upgradeCard("💰", "Income", incomeLevel, incomePrice,
    "Getting " + Math.round(incomeBoost() * 100) + "% coins.", () => incomeLevel++);

  const close = document.createElement("button");
  close.className = "card done";
  close.textContent = "Done";
  close.addEventListener("click", toggleUpgrades);
  upgradesPanel.append(close);
}
