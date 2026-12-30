// ===== THE BACKPACK: an inventory, which means a list of things you carry =====
// "found" is the place where each item hides. "use" is what happens when you tap it.
const items = [
  { id: "mitten",   icon: "🧤", name: "Lost mitten",   found: "station", about: "Give it back for 8 coins",
    use() { saved.coins += 8; message = "Someone's hand is warm again! +8 coins."; } },
  { id: "chestnut", icon: "🌰", name: "Hot chestnut",  found: "hills",   about: "Warms up every waiting rider", rideOnly: true,
    use() { riders.forEach((rider) => { rider.warmth = 1; }); message = "Toasty! Every rider is warm."; } },
  { id: "crystal",  icon: "💎", name: "Time crystal",  found: "cave",    about: "Nobody gets colder for a while", rideOnly: true,
    use() { crystalLeft = powerSeconds; message = "Time crystal! Nobody gets colder."; } },
  { id: "teapot",   icon: "🫖", name: "Endless teapot", found: "lake",  about: "Your tray never runs out for a while", rideOnly: true,
    use() { teapotLeft = powerSeconds; mugs = mugsOnTray; refillLeft = 0; message = "Endless teapot! Serve as fast as you can!"; } },
  { id: "bell",     icon: "🔔", name: "Jolly bell",    found: "town",    about: "Every rider gives you 1 coin", rideOnly: true,
    use() { saved.coins += riders.length; cheerTime = 2; message = "Jingle! Every rider gave you a coin. +" + riders.length; } },
  { id: "gumdrop",  icon: "🍬", name: "Magic gumdrop", found: "candy",   about: "Double tips for a while", rideOnly: true,
    use() { gumdropLeft = powerSeconds; message = "Magic gumdrop! Double tips!"; } },
];

let backpackOpen = false; // the game waits while you look inside
let crystalLeft = 0;      // seconds of power left
let gumdropLeft = 0;
let teapotLeft = 0;
const backpackButton = document.getElementById("backpackButton");
const backpackPanel = document.getElementById("backpackPanel");

function countItem(id) { return saved.bag[id] || 0; }

function putInBackpack(id) {
  saved.bag[id] = countItem(id) + 1;
  saveGame();
  showBackpackCount();
}

function showBackpackCount() {
  const total = items.reduce((sum, item) => sum + countItem(item.id), 0);
  document.getElementById("backpackCount").textContent = total;
}

// Make the backpack bounce when an item lands in it.
function bounceBackpack() {
  backpackButton.classList.remove("bounce");
  void backpackButton.offsetWidth; // this makes the browser start the bounce again
  backpackButton.classList.add("bounce");
}

function toggleBackpack() {
  if (buildOpen) toggleBuild();
  backpackOpen = !backpackOpen;
  fillBackpackPanel();
  beep(backpackOpen ? 520 : 390, 0.1);
}

function useItem(item) {
  if (countItem(item.id) === 0) return;
  if (item.rideOnly && mode !== "riding") return;
  saved.bag[item.id]--;
  item.use();
  messageLeft = 3;
  [600, 800, 1000].forEach((pitch, i) => beep(pitch, 0.2, 0.07, i * 0.08));
  saveGame();
  showBackpackCount();
  toggleBackpack(); // close it, so you can see what happened
}

function fillBackpackPanel() {
  backpackPanel.hidden = !backpackOpen;
  backpackPanel.innerHTML = "<h2>🎒 Your backpack</h2>";
  for (const item of items) {
    const count = countItem(item.id);
    const waiting = item.rideOnly && mode !== "riding"; // some items only work on a ride
    const card = document.createElement("button");
    card.className = "card item" + (count === 0 || waiting ? " tooMuch" : "");
    card.innerHTML = `<span class="icon">${item.icon}</span><b>${item.name} × ${count}</b><br>${item.about}` +
                     (waiting ? " (use on a ride)" : "");
    card.addEventListener("click", () => useItem(item));
    backpackPanel.append(card);
  }
  const close = document.createElement("button");
  close.className = "card";
  close.textContent = "✖ Close (I)";
  close.addEventListener("click", toggleBackpack);
  backpackPanel.append(close);
}

// ----- What the items look like in the snow. 0, 0, 0 is the middle of the item. -----
const itemDrawings = {
  mitten() {
    shape3D("ball", 0, 0.1, 0, 0.32, 0.4, 0.18, "#ff5f7e");
    shape3D("ball", 0.32, 0.02, 0, 0.14, 0.2, 0.13, "#ff5f7e");
    shape3D("box", 0, -0.3, 0, 0.5, 0.22, 0.34, "#ffffff");
  },
  chestnut() {
    shape3D("ball", 0, 0, 0, 0.42, 0.36, 0.36, "#8a4420");
    shape3D("ball", 0, -0.14, 0, 0.36, 0.26, 0.33, "#e2b98a");
    shape3D("cone", 0, 0.28, 0, 0.1, 0.24, 0.1, "#8a4420");
  },
  crystal() {
    shape3D("cone", 0, 0, 0, 0.34, 0.55, 0.34, "#7ff0ff", 0.6);
    shape3D("cone", 0, 0, 0, 0.34, -0.55, 0.34, "#5fb8ff", 0.6);
  },
  teapot() {
    shape3D("ball", 0, 0, 0, 0.42, 0.36, 0.42, "#4fb8c9");
    shape3D("drum", 0, 0.3, 0, 0.2, 0.08, 0.2, gold);
    shape3D("ball", 0, 0.45, 0, 0.09, 0.09, 0.09, gold);
    shape3D("ball", 0.48, 0.1, 0, 0.2, 0.09, 0.09, "#4fb8c9");
    shape3D("box", -0.5, 0.05, 0, 0.1, 0.4, 0.1, gold);
  },
  bell() {
    shape3D("ball", 0, 0.1, 0, 0.32, 0.34, 0.32, gold, 0.3);
    shape3D("drum", 0, -0.28, 0, 0.42, 0.14, 0.42, gold, 0.3);
    shape3D("ball", 0, -0.32, 0, 0.13, 0.13, 0.13, "#8a5a20");
    shape3D("ball", 0, 0.48, 0, 0.1, 0.1, 0.1, "#ff5f7e");
  },
  gumdrop() {
    shape3D("ball", 0, 0, 0, 0.36, 0.42, 0.36, "#ff5fc0", 0.4);
    shape3D("ball", 0, -0.25, 0, 0.42, 0.16, 0.42, "#ffb0e2", 0.4);
  },
};
