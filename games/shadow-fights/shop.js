// ===== POWER SHOP: coins, buying powers, and picking your 3 =====
// Coins are pretend coins you earn by fighting. Nothing here costs real money.
// What you own is saved only in this browser (localStorage).

const maxEquipped = 3; // how many powers you can have at a time
const powerSaveName = "shadowFightsPowers";
let powerSave = loadPowerSave();
let shopPick = 0;       // which card is picked in the shop
let shopNote = "";      // a little message, like "Need more coins!"
let shopNoteTimer = 0;

function loadPowerSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(powerSaveName));
    if (saved && saved.owned) return saved;
  } catch (problem) { /* nothing saved yet */ }
  return { coins: 0, owned: [], equipped: [] };
}

function savePowers() {
  localStorage.setItem(powerSaveName, JSON.stringify(powerSave));
  refreshPowerButtons();
}

function giveCoins(amount) {
  powerSave.coins += amount;
  savePowers();
}

// Your 3 (or fewer) powers, in slot order.
function equippedPowers() {
  return powerSave.equipped.map(powerByName).filter((power) => power);
}

// Phone buttons for your equipped powers, in a row above JUMP and PUNCH.
function refreshPowerButtons() {
  for (let i = buttons.length - 1; i >= 0; i--) {
    if (buttons[i].slot !== undefined) buttons.splice(i, 1);
  }
  equippedPowers().forEach((power, slot) => {
    buttons.push({ name: "slot" + slot, slot: slot, label: power.icon, power: power,
      x: 600 + slot * 68, y: 290, size: 28 });
  });
}

function showShopNote(text) {
  shopNote = text;
  shopNoteTimer = 2.5;
}

// Buy it, or equip it, or unequip it, depending on what you have.
function shopAction(power) {
  const owned = powerSave.owned.includes(power.name);
  const slot = powerSave.equipped.indexOf(power.name);
  if (!owned) {
    if (powerSave.coins < power.price) {
      showShopNote("Need " + (power.price - powerSave.coins) + " more coins! Win fights to earn them.");
      return;
    }
    powerSave.coins -= power.price;
    powerSave.owned.push(power.name);
    showShopNote("You got " + power.title + "!");
    if (powerSave.equipped.length < maxEquipped) powerSave.equipped.push(power.name);
  } else if (slot >= 0) {
    powerSave.equipped.splice(slot, 1);
    showShopNote(power.title + " taken off.");
  } else if (powerSave.equipped.length < maxEquipped) {
    powerSave.equipped.push(power.name);
    showShopNote(power.title + " is on key " + powerSave.equipped.length + "!");
  } else {
    showShopNote("Only 3 powers at a time! Take one off first.");
  }
  savePowers();
}

function starterPowers() {
  return powerList.filter((power) => power.starter);
}

function pickStarter(power) {
  powerSave.owned = [power.name];
  powerSave.equipped = [power.name];
  savePowers();
  screen = "title";
}

// No powers yet? Then the very first thing is picking a starter power.
if (powerSave.owned.length === 0) screen = "starter";
window.addEventListener("load", refreshPowerButtons); // after every power has been added

// ----- Controls -----
const shopColumns = 7;
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (screen === "title" && key === "p") { screen = "shop"; return; }
  if (screen === "starter") {
    const choice = starterPowers()[Number(event.key) - 1];
    if (choice) pickStarter(choice);
    return;
  }
  if (screen !== "shop") return;
  if (key === "arrowleft" || key === "a") shopPick = Math.max(0, shopPick - 1);
  if (key === "arrowright" || key === "d") shopPick = Math.min(powerList.length - 1, shopPick + 1);
  if (key === "arrowup" || key === "w") shopPick = Math.max(0, shopPick - shopColumns);
  if (key === "arrowdown" || key === "s") shopPick = Math.min(powerList.length - 1, shopPick + shopColumns);
  if (key === "enter" || key === " ") shopAction(powerList[shopPick]);
  if (key === "escape" || key === "backspace" || key === "b") screen = "title";
});

// Where things are, so taps can find them.
function shopCard(i) {
  return { x: 22 + (i % shopColumns) * 110, y: 78 + Math.floor(i / shopColumns) * 86, width: 104, height: 80 };
}
const shopActionButton = { x: 600, y: 440, width: 180, height: 46 };
const shopBackButton = { x: 22, y: 20, width: 90, height: 40 };
const powersButton = { x: 410, y: 400, width: 240, height: 50 };
function starterCard(i) {
  return { x: 70 + i * 230, y: 160, width: 200, height: 230 };
}

function shopTap(spot) {
  if (inside(spot, shopBackButton)) { screen = "title"; return; }
  if (inside(spot, shopActionButton)) { shopAction(powerList[shopPick]); return; }
  for (let i = 0; i < powerList.length; i++) {
    if (inside(spot, shopCard(i))) {
      if (shopPick === i) shopAction(powerList[i]); // tap a picked card again to buy or equip it
      shopPick = i;
    }
  }
}

function starterTap(spot) {
  starterPowers().forEach((power, i) => {
    if (inside(spot, starterCard(i))) pickStarter(power);
  });
}

// ----- Drawing -----
// Writes words over more than one line if they don't fit.
function wrapWords(text, x, y, width, lineHeight) {
  let line = "";
  for (const word of text.split(" ")) {
    if (pen.measureText(line + word).width > width && line) {
      pen.fillText(line, x, y);
      line = "";
      y += lineHeight;
    }
    line += word + " ";
  }
  pen.fillText(line, x, y);
}

function drawShopFlat() {
  shopNoteTimer -= 1 / 60;
  pen.fillStyle = "rgba(10, 5, 25, 0.88)";
  pen.fillRect(0, 0, canvas.width, canvas.height);

  drawButton(shopBackButton, "◀ Back", "#3b1a66");
  pen.fillStyle = "white";
  pen.textAlign = "left";
  pen.font = "bold 26px system-ui";
  pen.fillText("⚡ POWERS", 130, 50);
  pen.textAlign = "right";
  pen.font = "bold 22px system-ui";
  pen.fillText("🪙 " + powerSave.coins, 780, 50);
  pen.textAlign = "center";
  pen.font = "16px system-ui";
  const slots = [0, 1, 2].map((i) => (i + 1) + (equippedPowers()[i] ? equippedPowers()[i].icon : "—")).join("   ");
  pen.fillText("Your 3 powers:  " + slots, 470, 48);

  powerList.forEach((power, i) => {
    const card = shopCard(i);
    const owned = powerSave.owned.includes(power.name);
    const slot = powerSave.equipped.indexOf(power.name);
    pen.fillStyle = slot >= 0 ? "#6a2bbf" : owned ? "#2e1a52" : "#1c1828";
    pen.fillRect(card.x, card.y, card.width, card.height);
    pen.strokeStyle = i === shopPick ? "#ffe14d" : "rgba(255,255,255,0.3)";
    pen.lineWidth = i === shopPick ? 3 : 1;
    pen.strokeRect(card.x, card.y, card.width, card.height);
    pen.globalAlpha = owned || powerSave.coins >= power.price ? 1 : 0.55;
    pen.fillStyle = "white";
    pen.font = "28px system-ui";
    pen.fillText(power.icon, card.x + card.width / 2, card.y + 34);
    pen.font = "bold 12px system-ui";
    pen.fillText(power.title, card.x + card.width / 2, card.y + 55);
    pen.font = "12px system-ui";
    pen.fillStyle = slot >= 0 ? "#ffe14d" : "white";
    pen.fillText(slot >= 0 ? "ON KEY " + (slot + 1) : owned ? "OWNED" : "🪙 " + power.price, card.x + card.width / 2, card.y + 72);
    pen.globalAlpha = 1;
  });

  // About the picked power, and what the button will do.
  const power = powerList[shopPick];
  const owned = powerSave.owned.includes(power.name);
  const equipped = powerSave.equipped.includes(power.name);
  pen.textAlign = "left";
  pen.fillStyle = "white";
  pen.font = "bold 18px system-ui";
  pen.fillText(power.icon + " " + power.title + "  (uses " + power.cost + " shadow energy)", 24, 445);
  pen.font = "16px system-ui";
  pen.fillStyle = shopNoteTimer > 0 ? "#ffe14d" : "#d9b3ff";
  pen.fillText(shopNoteTimer > 0 ? shopNote : power.about, 24, 472);
  const words = !owned ? "BUY 🪙 " + power.price : equipped ? "TAKE OFF" : "PUT ON";
  drawButton(shopActionButton, words, owned ? "#3b1a66" : "#1f8f4a");
  pen.fillStyle = "rgba(255,255,255,0.6)";
  pen.font = "12px system-ui";
  pen.textAlign = "center";
  pen.fillText("Arrows pick · Enter buys · B goes back", 690, 435);
}

function drawStarterFlat() {
  pen.fillStyle = "rgba(10, 5, 25, 0.8)";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  drawBigWords("PICK YOUR STARTER POWER", 80, 40);
  pen.fillStyle = "white";
  pen.font = "18px system-ui";
  pen.textAlign = "center";
  pen.fillText("Win fights for coins, then buy more powers. You can use 3 at a time!", 400, 125);

  starterPowers().forEach((power, i) => {
    const card = starterCard(i);
    pen.fillStyle = "#2e1a52";
    pen.fillRect(card.x, card.y, card.width, card.height);
    pen.strokeStyle = "#b36bff";
    pen.lineWidth = 3;
    pen.strokeRect(card.x, card.y, card.width, card.height);
    pen.fillStyle = "white";
    pen.textAlign = "center";
    pen.font = "60px system-ui";
    pen.fillText(power.icon, card.x + card.width / 2, card.y + 80);
    pen.font = "bold 22px system-ui";
    pen.fillText(power.title, card.x + card.width / 2, card.y + 125);
    pen.font = "16px system-ui";
    wrapWords(power.about, card.x + card.width / 2, card.y + 155, card.width - 20, 20);
    pen.font = "bold 16px system-ui";
    pen.fillStyle = "#ffe14d";
    pen.fillText("Press " + (i + 1) + " or tap", card.x + card.width / 2, card.y + 215);
  });
}
