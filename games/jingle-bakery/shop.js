// ===== SHOP: spend coins to grow your bakery =====
const firstOvenPrice = 25;   // the first extra oven costs this
const firstHelperPrice = 40; // the first helper costs this
const priceGrowth = 1.7;     // each one costs this many times more than the one before
const maxHelpers = 15;
const saveName = "jingle-bakery-save"; // where the browser keeps your bakery

// Every section comes with one free oven, so only count the extra ones.
function ovenPrice() {
  const extraOvens = ovens.length - counters.length;
  return Math.round(firstOvenPrice * priceGrowth ** extraOvens);
}
function helperPrice() { return Math.round(firstHelperPrice * priceGrowth ** helpers.length); }

// Buy an oven for a section (the one the buyer is standing in).
// who is the elf that bought it, so the "New oven!" pops up over them.
function buyOven(section, who = player) {
  if (section === null || ovensIn(section) >= ovensPerSection || coins < ovenPrice()) return;
  coins -= ovenPrice();
  addOven(section);
  const what = counters[section].cafe ? "New drink machine! ☕" : counters[section].gift ? "New workbench! 🔨" : "New oven! 🔥";
  afterBuying(what, who);
}

// Hire a helper. It works in the section the buyer is standing in.
function buyHelper(section, who = player) {
  if (section === null || helpers.length >= maxHelpers || coins < helperPrice()) return;
  coins -= helperPrice();
  addHelper(section);
  afterBuying("New helper for " + cookieKinds[counters[section].cookie].emoji + "! " + helperEmoji, who);
}

// Learn a new cookie: it gets a new shop, with its own oven and counter,
// on the first cookie floor that has room.
function buyCookie(who = player) {
  const next = nextCookie();
  const floor = floorWithRoom(); // in floors.js
  if (!next || floor === null || coins < next.unlockCost) return;
  coins -= next.unlockCost;
  addOven(addSection(floor, cookieOrder[cookiesKnown]));
  cookiesKnown += 1;
  afterBuying(next.emoji + " New " + next.name + " shop on " + floorName(floor) + "!", who);
}

// Learn a new drink: the Café building gets a new drink counter with its own machine.
function buyDrink(who = player) {
  const next = nextDrink(); // in buildings.js
  if (next === null || coins < cookieKinds[next].unlockCost) return;
  coins -= cookieKinds[next].unlockCost;
  addOven(addSection(groundOf("cafe"), next));
  afterBuying(cookieKinds[next].emoji + " New " + cookieKinds[next].name + " in the Café!", who);
}

// Build a new bakery floor of this kind ("copy", "cookies" or "cafe").
function buyFloor(kind, who = player) {
  if (!floorKinds[kind] || kind === "gift" || bakeryFloors().length >= maxFloors || coins < floorPrice(kind)) return;
  coins -= floorPrice(kind);
  buildFloor(kind);
  afterBuying(floorKinds[kind].emoji + " New " + floorKinds[kind].name + "! Take the elevator ↖", who);
  if (elevatorWasShown) fillElevatorPanel();
}

// Build a whole new building next door ("cafe" or "gift"), in buildings.js.
function buyBuilding(building, who = player) {
  const info = buildingKinds[building];
  if (!info || !info.price || hasBuilding(building) || coins < info.price) return;
  coins -= info.price;
  buildBuilding(building);
  afterBuying(info.emoji + " " + info.name + " built! Walk to the 🚪 side door ←", who);
  if (doorWasShown) fillDoorPanel();
}

// Buy a decoration for the front of the bakery. Customers come faster.
function buyDecor(decor, who = player) {
  const info = decorKinds[decor];
  if (!info || decorOwned.includes(decor) || coins < info.price) return;
  coins -= info.price;
  decorOwned.push(decor);
  afterBuying(info.emoji + " " + info.name + "! Customers come faster", who);
}

function afterBuying(message, who = player) {
  popUpOn(who.floor, message, who.x, 3.5, who.z);
  playBuySound(); // in christmas.js
  saveGame();
  refreshShop();
  if (!elvesPanel.hidden) fillElvesPanel(); // show the new helper or shop in the panel
}

// Do a shop command: from your own buttons, or from your friend's computer (online.js).
// k says what to do, s is the section, f is a floor kind, b a building, d a decoration.
function doCommand(command, who = player) {
  if (command.k === "oven") buyOven(command.s, who);
  if (command.k === "helper") buyHelper(command.s, who);
  if (command.k === "cookie") buyCookie(who);
  if (command.k === "drink") buyDrink(who);
  if (command.k === "floor") buyFloor(command.f, who);
  if (command.k === "building") buyBuilding(command.b, who);
  if (command.k === "decor") buyDecor(command.d, who);
  if (command.k === "assign" && helpers[command.i] && counters[command.s]) {
    assignHelper(helpers[command.i], command.s);
    if (!elvesPanel.hidden) fillElvesPanel();
  }
}

// A shop button was pressed. In a friend's bakery, ask their computer to buy it.
function pressShopButton(kind) {
  const command = { k: kind, s: sectionAt(player.x) };
  if (online.mode === "guest") online.sendCommand(command);
  else doCommand(command);
}

// Something was picked in the Build panel (buildings.js).
function pressCommand(command) {
  if (online.mode === "guest") online.sendCommand(command);
  else doCommand(command);
}

// Update the coin count and the words and prices on the shop buttons.
function refreshShop() {
  document.getElementById("coins").textContent = "🪙 " + coins;
  document.getElementById("sold").textContent = "Cookies sold: " + cookiesSold;
  document.getElementById("floorLabel").textContent = floors.length > 1 ? floorName(player.floor) : "";

  const section = sectionAt(player.x);
  if (section === null) {
    // An empty cookie floor: nothing to buy ovens or helpers for yet.
    setButton("ovenButton", "🔥 Oven: no shop here", null);
    setButton("helperButton", helperEmoji + " Helper: no shop here", null);
  } else {
    const here = cookieKinds[counters[section].cookie].emoji;
    const ovenWord = counters[section].cafe ? "☕ Machine" : counters[section].gift ? "🔨 Workbench" : "🔥 Oven for " + here;
    setButton("ovenButton", ovenWord, ovensIn(section) >= ovensPerSection ? null : ovenPrice());
    setButton("helperButton", helperEmoji + " Helper for " + here, helpers.length >= maxHelpers ? null : helperPrice());
  }
  const next = nextCookie();
  const drink = nextDrink();
  if (inCafeBuilding()) {
    if (drink === null) setButton("cookieButton", "All drinks", null);
    else setButton("cookieButton", cookieKinds[drink].emoji + " " + cookieKinds[drink].name, cookieKinds[drink].unlockCost);
  } else if (!next) setButton("cookieButton", "All cookies", null);
  else if (floorWithRoom() === null) setButton("cookieButton", next.emoji + " needs a 🆕 Cookie floor", null, true);
  else setButton("cookieButton", next.emoji + " " + next.name + " shop", next.unlockCost);
  // The Build button shows the cheapest thing you could build.
  const options = buildOptions(); // in buildings.js
  const cheapest = options.length ? Math.min(...options.map((o) => o.price)) : null;
  setButton("buildButton", "🏗️ Build", cheapest, false, true);
  for (const choice of document.querySelectorAll("#buildChoices button")) choice.disabled = coins < Number(choice.dataset.price);
  document.getElementById("bakeryName").textContent = shownName();
}

// price null means you already have them all (or can't buy it right now: plainWords).
// alwaysOn keeps a button pressable even without enough coins (it opens a panel).
function setButton(id, words, price, plainWords = false, alwaysOn = false) {
  const button = document.getElementById(id);
  if (price === null) button.textContent = plainWords ? words : words + " (MAX)";
  else button.textContent = words + " 🪙" + price;
  button.disabled = price === null || (!alwaysOn && coins < price);
}

// ===== SAVING: the browser remembers your bakery (only on this device) =====
function saveGame() {
  if (online.mode === "guest") return; // in a friend's bakery: keep your own save safe
  const save = {
    coins, cookiesSold, cookiesKnown,
    floors: floors.map((floor) => [floor.kind, floor.building]), // each floor: its kind and its building
    decor: decorOwned, // the decorations you bought
    sections: counters.map((c) => [c.floor, c.cookie]), // which floor each shop is on, and what it sells
    glass: counters.map((c) => c.glass), // the cookies waiting in each glass case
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
  cookiesKnown = keepBetween(save.cookiesKnown || 1, 1, cookieCount);
  decorOwned = Array.isArray(save.decor) ? save.decor.filter((d) => decorKinds[d]) : [];

  // Older saves had just one floor, with one shop per cookie. Then floors were just a kind (all in the bakery).
  const floorList = Array.isArray(save.floors) ? save.floors : ["cookies"];
  for (const item of floorList) {
    const [kind, building] = Array.isArray(item) ? item : [item, "bakery"];
    addFloor(floorKinds[kind] ? kind : "cookies", buildingKinds[building] ? building : "bakery");
  }
  let sections = save.sections;
  if (!Array.isArray(sections)) {
    sections = [];
    for (let i = 0; i < cookiesKnown; i++) sections.push([0, cookieOrder[i]]);
  }
  for (const [floor, cookie] of sections) {
    if (floors[floor] && cookieKinds[cookie]) addSection(floor, cookie);
  }

  // Fill the glass cases back up with what was in them.
  if (Array.isArray(save.glass)) {
    save.glass.forEach((glass, i) => {
      if (counters[i] && Array.isArray(glass)) counters[i].glass = glass.filter((kind) => cookieKinds[kind]).slice(0, glassCaseSize);
    });
  }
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
  if (online.room) { alert("Leave the room first (🌐 button), then you can start over."); return; }
  if (!confirm("Start a brand new bakery? You will lose your coins and everything you bought.")) return;
  localStorage.removeItem(saveName);
  location.reload();
}

// Hook up the buttons. blur() lets go of the button, so the arrow keys still walk the elf.
function hookUp(id, action) {
  const button = document.getElementById(id);
  button.addEventListener("click", () => { action(); button.blur(); });
}
hookUp("ovenButton", () => pressShopButton("oven"));
hookUp("helperButton", () => pressShopButton("helper"));
// In the Café building, the cookie button buys new drinks instead.
hookUp("cookieButton", () => pressShopButton(inCafeBuilding() ? "drink" : "cookie"));
hookUp("startOverButton", startOver);

loadGame();
refreshShop();

// Start the game loop last, after every file has loaded.
requestAnimationFrame(gameLoop);
