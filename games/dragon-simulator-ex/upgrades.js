// ============================================================
//  UPGRADES: earn stars when you die, spend them to get stronger.
//  Stars and upgrades are saved in this browser, and you keep them
//  even after a rebirth.
// ============================================================

function upgradeLevel(id) { return treasure.levels[id] || 0; }
function upgradeBonus(id) { return 1 + upgradeLevel(id) * UPGRADES[id].eachLevel; }
function upgradeCost(id) { return UPGRADES[id].firstCost * (upgradeLevel(id) + 1); }
function maxHealth() { return DRAGON.health * upgradeBonus("health"); }

function buyUpgrade(id) {
  if (upgradeLevel(id) >= UPGRADE_RULES.maxLevel || treasure.stars < upgradeCost(id)) return;
  treasure.stars -= upgradeCost(id);
  treasure.levels[id] = upgradeLevel(id) + 1;
  saveTreasure();
}

// Called when you die. Gives back how many stars you got.
function earnStars() {
  const stars = wave * UPGRADE_RULES.starsPerWave;
  treasure.stars += stars;
  saveTreasure();
  return stars;
}

function drawUpgrades() {
  const shelf = find("upgradeShelf");
  shelf.textContent = "";
  for (const id in UPGRADES) shelf.append(makeUpgradeCard(id));
}

function makeUpgradeCard(id) {
  const upgrade = UPGRADES[id];
  const level = upgradeLevel(id);
  const card = document.createElement("div");
  card.className = "breathCard upgradeCard";
  const name = document.createElement("b");
  name.textContent = `${upgrade.emoji} ${upgrade.name} (level ${level})`;
  const about = document.createElement("p");
  about.textContent = `${upgrade.about} +${Math.round(upgrade.eachLevel * 100)}% each level.`;
  const button = document.createElement("button");
  if (level >= UPGRADE_RULES.maxLevel) {
    button.textContent = "MAX";
    button.disabled = true;
  } else {
    button.textContent = "⭐ " + upgradeCost(id);
    button.disabled = treasure.stars < upgradeCost(id);
    button.addEventListener("click", () => { buyUpgrade(id); drawShop(); });
  }
  card.append(name, about, button);
  return card;
}
