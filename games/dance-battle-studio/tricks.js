// ===== TRICK SETTINGS: change these and see what happens! =====
// Every trick in the game. price 0 means you know it from the start.
// Want a new trick? Add a line here, then give it a look in dancers3d.js (trickLooks).
const allTricks = [
  { name: "kick",      button: "🦵", price: 0 },
  { name: "spin",      button: "🌀", price: 0 },
  { name: "jump",      button: "⬆️", price: 0 },
  { name: "disco",     button: "🕺", price: 0 },
  { name: "moonwalk",  button: "🌙", price: 15 },
  { name: "robot",     button: "🤖", price: 20 },
  { name: "wave",      button: "🌊", price: 25 },
  { name: "floss",     button: "💃", price: 30 },
  { name: "split",     button: "🩰", price: 40 },
  { name: "cartwheel", button: "🤸", price: 50 },
  { name: "backflip",  button: "🔄", price: 75 },
  { name: "headspin",  button: "🙃", price: 100 },
];

// ===== YOUR BAG =====
// The bag holds every trick you know, as many as you like.
// Only 4 of them are on your buttons at a time.
const bag = allTricks.filter((trick) => trick.price === 0).map((trick) => trick.name);

function findTrick(name) {
  return allTricks.find((trick) => trick.name === name);
}

// Put a trick on one of the 4 buttons (slot 0, 1, 2 or 3).
function equipTrick(name, slot) {
  const already = danceMoves.findIndex((move) => move.name === name);
  if (already >= 0) {
    // It's already on another button, so swap the two buttons.
    danceMoves[already].name = danceMoves[slot].name;
    danceMoves[already].button = danceMoves[slot].button;
  }
  danceMoves[slot].name = name;
  danceMoves[slot].button = findTrick(name).button;
}

// ===== THE TRICK SHOP =====
const trickShop = { x: 60 };
const shopTricks = allTricks.filter((trick) => trick.price > 0);

function buyTrick(trick) {
  if (bag.includes(trick.name)) {
    say("You already know " + trick.name.toUpperCase() + "!");
  } else if (money < trick.price) {
    say("You need $" + trick.price + " for " + trick.name.toUpperCase());
  } else {
    money -= trick.price;
    bag.push(trick.name);
    say("You learned " + trick.name.toUpperCase() + "! Open your bag 🎒 to use it.");
  }
}

// ===== MENUS: the shop and the bag =====
let menu = null;  // null (no menu), "shop" or "bag"
let menuPick = 0; // which card is picked

function menuOpen() {
  return menu !== null;
}
function openMenu(which) {
  menu = which;
  menuPick = 0;
  touchSpot = null;
}

// Where each card goes on the screen.
function shopCardSpot(i) {
  return { x: 130 + (i % 4) * 140, y: 120 + Math.floor(i / 4) * 130, w: 120, h: 115 };
}
// The bag can hold any number of tricks. It shows 12 at a time, on pages.
const perPage = 12;
function bagPage() {
  return Math.floor(menuPick / perPage);
}
function bagCardSpot(i) {
  const spotOnPage = i % perPage;
  return { x: 115 + (spotOnPage % 6) * 95, y: 115 + Math.floor(spotOnPage / 6) * 95, w: 80, h: 80 };
}
const pageBack = { x: 92, y: 140, w: 24, h: 120 };
const pageNext = { x: 684, y: 140, w: 24, h: 120 };
function pageCount() {
  return Math.ceil(bag.length / perPage);
}
function slotSpot(slot) {
  return { x: 215 + slot * 100, y: 355, w: 80, h: 80 };
}
const closeSpot = { x: 660, y: 62, w: 36, h: 36 };
const bagButton = { x: 740, y: 48, w: 44, h: 44 };

function isInside(spot, box) {
  return spot.x > box.x && spot.x < box.x + box.w && spot.y > box.y && spot.y < box.y + box.h;
}

// Tapping or clicking while a menu is open.
function menuTap(spot) {
  if (isInside(spot, closeSpot)) { menu = null; return; }
  if (menu === "shop") {
    shopTricks.forEach((trick, i) => {
      if (isInside(spot, shopCardSpot(i))) { menuPick = i; buyTrick(trick); }
    });
  } else {
    const first = bagPage() * perPage;
    const onPage = bag.slice(first, first + perPage);
    let picked = null;
    onPage.forEach((name, i) => {
      if (isInside(spot, bagCardSpot(i))) picked = first + i;
    });
    if (picked !== null) menuPick = picked;
    if (isInside(spot, pageBack) && bagPage() > 0) menuPick = (bagPage() - 1) * perPage;
    if (isInside(spot, pageNext) && bagPage() < pageCount() - 1) menuPick = (bagPage() + 1) * perPage;
    for (let slot = 0; slot < 4; slot++) {
      if (isInside(spot, slotSpot(slot))) equipTrick(bag[menuPick], slot);
    }
  }
}

// Keys while a menu is open: arrows pick a card, Enter buys, 1-4 puts a trick on a button.
function menuKey(key) {
  const count = menu === "shop" ? shopTricks.length : bag.length;
  const across = menu === "shop" ? 4 : 6;
  if (key === "ArrowRight") menuPick += 1;
  if (key === "ArrowLeft") menuPick -= 1;
  if (key === "ArrowDown") menuPick += across;
  if (key === "ArrowUp") menuPick -= across;
  menuPick = keepBetween(menuPick, 0, count - 1);

  if (key === "Escape" || key === "b" || key === "i" || key === "x") menu = null;
  if (menu === "shop" && (key === "Enter" || key === " ")) buyTrick(shopTricks[menuPick]);
  const slot = ["1", "2", "3", "4"].indexOf(key);
  if (menu === "bag" && slot >= 0) equipTrick(bag[menuPick], slot);
}

// ===== DRAWING THE MENUS =====
function drawCard(box, trick, picked, bottomText) {
  pen.fillStyle = picked ? "#ffe680" : "white";
  pen.strokeStyle = picked ? "gold" : "#6a1b9a";
  pen.lineWidth = picked ? 5 : 3;
  pen.beginPath();
  pen.roundRect(box.x, box.y, box.w, box.h, 12);
  pen.fill();
  pen.stroke();
  pen.textAlign = "center";
  pen.font = (box.h > 100 ? 40 : 30) + "px system-ui";
  pen.fillText(trick.button, box.x + box.w / 2, box.y + box.h * 0.45);
  pen.fillStyle = "#3a1a5e";
  pen.font = "bold 13px system-ui";
  pen.fillText(trick.name.toUpperCase(), box.x + box.w / 2, box.y + box.h * 0.7);
  if (bottomText) {
    pen.font = "bold 14px system-ui";
    pen.fillStyle = bottomText === "KNOWN" ? "seagreen" : "#b8860b";
    pen.fillText(bottomText, box.x + box.w / 2, box.y + box.h * 0.9);
  }
}

function drawMenu() {
  pen.fillStyle = "rgba(0, 0, 0, 0.5)";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = "#3a1a5e";
  pen.beginPath();
  pen.roundRect(90, 50, 620, 420, 20);
  pen.fill();

  pen.textAlign = "center";
  pen.fillStyle = "gold";
  pen.font = "bold 28px system-ui";
  pen.fillText(menu === "shop" ? "🛍️ TRICK SHOP" : "🎒 YOUR BAG", 400, 92);
  pen.fillStyle = "white";
  pen.font = "bold 18px system-ui";
  pen.fillText("✖", closeSpot.x + 18, closeSpot.y + 24);
  pen.textAlign = "left";
  pen.fillText("$" + money, 110, 92);
  if (menu === "bag") {
    pen.textAlign = "center";
    pen.fillStyle = "gold";
    pen.fillText("⭐ Combos found: " + foundCombos.length + " / " + combos.length, 400, 310);
  }

  if (menu === "shop") drawShopCards();
  else drawBagCards();
}

function drawShopCards() {
  shopTricks.forEach((trick, i) => {
    const price = bag.includes(trick.name) ? "KNOWN" : "$" + trick.price;
    drawCard(shopCardSpot(i), trick, i === menuPick, price);
  });
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.font = "16px system-ui";
  pen.fillText("Tap a trick to learn it (or arrows + Enter). New tricks go in your bag 🎒", 400, 405);
  pen.fillText("Close: ✖ or Esc", 400, 435);
}

function drawBagCards() {
  const first = bagPage() * perPage;
  bag.slice(first, first + perPage).forEach((name, i) => {
    drawCard(bagCardSpot(i), findTrick(name), first + i === menuPick, "");
  });
  // Page arrows, only when the bag is too full for one page.
  pen.fillStyle = "white";
  pen.font = "bold 22px system-ui";
  pen.textAlign = "center";
  if (bagPage() > 0) pen.fillText("◀", pageBack.x + 12, pageBack.y + 68);
  if (bagPage() < pageCount() - 1) pen.fillText("▶", pageNext.x + 12, pageNext.y + 68);
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.font = "bold 16px system-ui";
  pen.fillText("Your 4 buttons: pick a trick above, then tap a button below (or press 1-4)", 400, 340);
  for (let slot = 0; slot < 4; slot++) {
    const box = slotSpot(slot);
    drawCard(box, findTrick(danceMoves[slot].name), false, "");
    pen.fillStyle = "gold";
    pen.font = "bold 14px system-ui";
    pen.fillText(String(slot + 1), box.x + 10, box.y + 18);
  }
}

// The bag button in the top corner.
function drawBagButton() {
  pen.fillStyle = "rgba(255, 255, 255, 0.85)";
  pen.strokeStyle = "#6a1b9a";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.roundRect(bagButton.x, bagButton.y, bagButton.w, bagButton.h, 10);
  pen.fill();
  pen.stroke();
  pen.textAlign = "center";
  pen.font = "26px system-ui";
  pen.fillText("🎒", bagButton.x + bagButton.w / 2, bagButton.y + 32);
}
