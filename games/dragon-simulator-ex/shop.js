// ============================================================
//  COINS AND THE BREATH SHOP
//  Your coins and breaths are saved only in this browser.
// ============================================================

const treasureSpot = "dragon-simulator-ex-treasure";
const treasure = { coins: 0, owned: [], using: "", rebirths: 0, stars: 0, levels: {} };
let coins = []; // coins lying on the ground

// ===== SAVING =====
function loadTreasure() {
  try {
    const saved = JSON.parse(localStorage.getItem(treasureSpot)) || {};
    if (saved.coins > 0) treasure.coins = Math.floor(saved.coins);
    if (Array.isArray(saved.owned)) treasure.owned = saved.owned;
    if (typeof saved.using === "string") treasure.using = saved.using;
    if (saved.rebirths > 0) treasure.rebirths = Math.floor(saved.rebirths);
    if (saved.stars > 0) treasure.stars = Math.floor(saved.stars);
    if (saved.levels && typeof saved.levels === "object") {
      for (const id in UPGRADES) {
        if (saved.levels[id] > 0) treasure.levels[id] = Math.min(UPGRADE_RULES.maxLevel, Math.floor(saved.levels[id]));
      }
    }
  } catch {
    // Nothing saved yet, so start with an empty treasure chest.
  }
  if (!BREATHS[treasure.using] || !ownsBreath(treasure.using)) treasure.using = Object.keys(BREATHS)[0];
}
function saveTreasure() {
  try {
    localStorage.setItem(treasureSpot, JSON.stringify(treasure));
  } catch {
    // Some browsers block saving. The game still works.
  }
}

// ===== BREATHS YOU OWN =====
function currentBreath() { return BREATHS[treasure.using]; }
function ownsBreath(id) {
  return COINS.everythingFree || BREATHS[id].price === 0 || treasure.owned.includes(id);
}
function ownedBreaths() { return Object.keys(BREATHS).filter(ownsBreath); }

function useBreath(id) {
  treasure.using = id;
  saveTreasure();
}
function buyBreath(id) {
  const price = BREATHS[id].price;
  if (ownsBreath(id) || treasure.coins < price) return;
  treasure.coins -= price;
  treasure.owned.push(id);
  useBreath(id);
}
function swapBreath() {
  if (mode !== "playing") return;
  const list = ownedBreaths();
  if (list.length < 2) return;
  useBreath(list[(list.indexOf(treasure.using) + 1) % list.length]);
  showBanner(currentBreath().emoji + " " + currentBreath().name);
}

// ===== COINS =====
function earnCoins(amount) {
  treasure.coins += amount;
  saveTreasure();
}

function dropCoins(enemy, amount) {
  const pieces = Math.min(amount, 12); // big treasures use coins that are worth more
  for (let i = 0; i < pieces; i++) {
    const angle = randomBetween(0, Math.PI * 2);
    const fast = randomBetween(1, 5);
    const worth = Math.floor(amount / pieces) + (i < amount % pieces ? 1 : 0);
    coins.push({
      x: enemy.x, y: enemy.y + 1, z: enemy.z, worth, age: 0,
      speedX: Math.sin(angle) * fast, speedY: 7, speedZ: Math.cos(angle) * fast,
    });
  }
}

function updateCoins(seconds) {
  const flySpeed = DRAGON.flySpeed * upgradeBonus("speed") * 2; // always faster than the dragon, so they catch up
  for (const coin of coins) {
    coin.age += seconds;
    // Coins close to you fly to you. When a wave is over, they all do.
    const pulled = coin.age > 0.5 && (waveBreak > 0 || flatDistance(coin, dragon) < COINS.magnet);
    if (pulled) {
      const dx = dragon.x - coin.x, dy = dragon.y + 1.4 - coin.y, dz = dragon.z - coin.z;
      const distance = Math.hypot(dx, dy, dz);
      const step = flySpeed * seconds;
      if (distance < step + 1.2) {
        coin.taken = true;
        earnCoins(coin.worth);
      } else {
        coin.x += dx / distance * step;
        coin.y += dy / distance * step;
        coin.z += dz / distance * step;
      }
    } else if (coin.y > 0.5 || coin.speedY > 0) {
      coin.speedY -= 22 * seconds; // gravity
      coin.x += coin.speedX * seconds;
      coin.y = Math.max(0.5, coin.y + coin.speedY * seconds);
      coin.z += coin.speedZ * seconds;
      stayInWorld(coin);
    }
  }
  coins = coins.filter((coin) => !coin.taken);
}

function collectAllCoins() {
  earnCoins(coins.reduce((total, coin) => total + coin.worth, 0));
  coins = [];
}

// ===== THE SHOP SCREEN =====
function openShop() {
  drawShop();
  showScreen("shop");
}
// Go back to a paused game, or start a new one.
function playFromShop() {
  if (mode === "paused") resumeGame();
  else startGame();
}
function closeShop() {
  if (mode === "paused") showScreen("paused");
  else showScreen(mode === "over" ? "over" : "title");
}

function drawShop() {
  find("shopCoins").textContent = "🪙 " + treasure.coins + "   ⭐ " + treasure.stars;
  drawUpgrades();
  find("shopNote").textContent = mode === "over" ? find("finalScore").textContent : "";
  find("backButton").textContent = mode === "over" ? "SCORES" : "BACK";
  const shelf = find("shelf");
  shelf.textContent = "";
  for (const id in BREATHS) shelf.append(makeShopCard(id));
  shelf.append(makeRebirthCard());
}

function makeShopCard(id) {
  const breath = BREATHS[id];
  const card = document.createElement("div");
  card.className = "breathCard";
  const name = document.createElement("b");
  name.textContent = breath.emoji + " " + breath.name;
  const about = document.createElement("p");
  about.textContent = breath.about + " Power " + breath.damage + ".";

  const button = document.createElement("button");
  if (treasure.using === id) {
    button.textContent = "USING";
    button.disabled = true;
  } else if (ownsBreath(id)) {
    button.textContent = "USE";
    button.addEventListener("click", () => { useBreath(id); drawShop(); });
  } else {
    button.textContent = "🪙 " + breath.price;
    button.disabled = treasure.coins < breath.price;
    button.addEventListener("click", () => { buyBreath(id); drawShop(); });
  }
  card.append(name, about, button);
  return card;
}

// ===== REBIRTH: start over, but stronger =====
function rebirthCoins(amount) { return Math.round(amount * (1 + treasure.rebirths * REBIRTH.coinBonus)); }
function rebirthPower() { return 1 + treasure.rebirths * REBIRTH.powerBonus; }

// You can rebirth once you own the breath named in REBIRTH.needs.
function canRebirth() {
  const needed = BREATHS[REBIRTH.needs];
  return !needed || needed.price === 0 || treasure.owned.includes(REBIRTH.needs);
}

function rebirth() {
  if (!canRebirth()) return;
  treasure.rebirths++;
  treasure.coins = 0;
  treasure.owned = [];
  treasure.using = Object.keys(BREATHS)[0];
  saveTreasure();
}

function makeRebirthCard() {
  const card = document.createElement("div");
  card.className = "breathCard rebirthCard";
  const title = document.createElement("b");
  title.textContent = "🔁 Rebirth (you have " + treasure.rebirths + ")";
  const about = document.createElement("p");
  about.textContent = `Start over with 0 coins and only your first breath, but get +${REBIRTH.coinBonus * 100}% coins ` +
    `and +${REBIRTH.powerBonus * 100}% power forever. Each rebirth adds more! You need ${BREATHS[REBIRTH.needs].emoji} ${BREATHS[REBIRTH.needs].name} first.`;
  const button = document.createElement("button");
  button.textContent = "REBIRTH";
  button.disabled = !canRebirth();
  // Ask twice, so nobody restarts by accident.
  button.addEventListener("click", () => {
    if (button.textContent === "REBIRTH") {
      button.textContent = "ARE YOU SURE?";
      return;
    }
    rebirth();
    drawShop();
  });
  card.append(title, about, button);
  return card;
}
