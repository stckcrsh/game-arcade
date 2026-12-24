// ===== COOKIES: every kind of cookie the bakery can make =====
// price = coins you get for selling one.
// unlockCost = coins to learn the recipe (the first one is free).
// shine = how much it glows (0 = not at all, 1 = a lot).
// The ground floor fits 5 cookie shops. The rest need a Cookie floor upstairs.
// A drink also has unlockCost: you buy it in the Café building.
// Try adding your own cookie to the list! (Put it at the very end.)
const cookieKinds = [
  { name: "Chocolate Chip", emoji: "🍪", price: 5, unlockCost: 0, color: "#c68642", dotColor: "#3b2314" },
  { name: "Gingerbread", emoji: "🤎", price: 15, unlockCost: 60, color: "#8b4513", dotColor: "#ffffff" },
  { name: "Candy Cane", emoji: "🍬", price: 40, unlockCost: 300, color: "#ffffff", dotColor: "#e01b24" },
  { name: "Snowflake Sugar", emoji: "❄️", price: 100, unlockCost: 1200, color: "#bfe8ff", dotColor: "#ffffff" },
  { name: "Golden Star", emoji: "⭐", price: 300, unlockCost: 5000, color: "#ffd700", dotColor: "#fff6b0", shine: 0.5 },
  { name: "Peppermint Swirl", emoji: "🌀", price: 800, unlockCost: 15000, color: "#ffffff", dotColor: "#2aa847" },
  { name: "Rainbow Sprinkle", emoji: "🌈", price: 2000, unlockCost: 40000, color: "#ffd6ec", dotColor: "#3bb4ff" },
  { name: "Frosted Pinecone", emoji: "🌲", price: 5000, unlockCost: 100000, color: "#6b8e23", dotColor: "#ffffff" },
  { name: "Northern Lights", emoji: "✨", price: 12000, unlockCost: 250000, color: "#7fffd4", dotColor: "#b84bff", shine: 0.7 },
  // Drinks for the café. They can't be learned with the cookie button.
  { name: "Hot Cocoa", emoji: "☕", price: 25, drink: true, mugColor: "#e01b24", drinkColor: "#6b3e1f" },
  { name: "Apple Cider", emoji: "🍎", price: 60, drink: true, big: true, mugColor: "#2aa847", drinkColor: "#e0a030" },
  // Gifts for the Gift Shop, made at workbenches.
  { name: "Giant Candy Cane", emoji: "🍭", price: 80, gift: "candyCane" },
  { name: "Stocking", emoji: "🧦", price: 200, gift: "stocking" },
  { name: "Nutcracker", emoji: "💂", price: 500, gift: "nutcracker" },
  // More cookies! (Saves remember cookies by their number in this list, so new ones go at the end.)
  { name: "Sugar Plum", emoji: "🍇", price: 30000, unlockCost: 600000, color: "#8e44ad", dotColor: "#ffffff" },
  { name: "Holly Berry", emoji: "🌿", price: 70000, unlockCost: 1500000, color: "#2aa847", dotColor: "#e01b24" },
  { name: "Snowball", emoji: "⚪", price: 150000, unlockCost: 3500000, color: "#ffffff", dotColor: "#bfe8ff", shine: 0.2 },
  { name: "Reindeer Rocky Road", emoji: "🦌", price: 350000, unlockCost: 8000000, color: "#6b3e1f", dotColor: "#ff6a6a" },
  // More drinks, bought in the Café building.
  { name: "Eggnog", emoji: "🥛", price: 150, unlockCost: 4000, drink: true, mugColor: "#fff3d6", drinkColor: "#f5e2a0" },
  { name: "Peppermint Mocha", emoji: "🍫", price: 400, unlockCost: 12000, drink: true, mugColor: "#ffffff", drinkColor: "#4a2a12" },
  { name: "Gingerbread Latte", emoji: "🍯", price: 1000, unlockCost: 35000, drink: true, mugColor: "#8b4513", drinkColor: "#d9a066" },
  { name: "Sparkling Snow Soda", emoji: "🥤", price: 2500, unlockCost: 90000, drink: true, big: true, mugColor: "#3bb4ff", drinkColor: "#dff3ff" },
];
// Find things in the list by name, so adding a cookie never breaks these.
function kindNamed(name) { return cookieKinds.findIndex((k) => k.name === name); }
const cocoaKind = kindNamed("Hot Cocoa");
const ciderKind = kindNamed("Apple Cider");
const giftKinds = [kindNamed("Giant Candy Cane"), kindNamed("Stocking"), kindNamed("Nutcracker")];
// The cookies and the drinks, in the order you learn them.
const cookieOrder = cookieKinds.map((k, i) => i).filter((i) => !cookieKinds[i].drink && !cookieKinds[i].gift);
const drinkOrder = cookieKinds.map((k, i) => i).filter((i) => cookieKinds[i].drink);
const cookieCount = cookieOrder.length;

// How many cookie recipes you know. They're learned in order.
let cookiesKnown = 1;

// The next cookie you can learn, or null if you know them all.
function nextCookie() {
  const next = cookieKinds[cookieOrder[cookiesKnown]];
  return cookiesKnown < cookieCount ? next : null;
}

// Draw one cookie (or a drink, or a gift). kind is its number in the list above.
function drawCookie(kind, x, y, z, size) {
  const cookie = cookieKinds[kind];
  if (cookie.drink) { drawMug(x, y, z, cookie.big ? size * 1.3 : size, cookie.mugColor, cookie.drinkColor); return; }
  if (cookie.gift) { drawGift(cookie.gift, x, y, z, size); return; }
  shape3D("ball", x, y, z, size, size * 0.25, size, cookie.color, cookie.shine || 0);
  // Chips, icing or sprinkles on top.
  for (const [cx, cz] of [[0.4, 0.2], [-0.3, 0.35], [0, -0.4], [-0.35, -0.2]]) {
    shape3D("ball", x + cx * size, y + size * 0.2, z + cz * size, size * 0.16, size * 0.1, size * 0.16, cookie.dotColor);
  }
}

// A mug of something warm, with marshmallows. Apple Cider comes in a bigger green mug.
function drawMug(x, y, z, size, mugColor = "#e01b24", drinkColor = "#6b3e1f") {
  const s = size;
  shape3D("box", x, y, z, s * 1.1, s * 1.2, s * 1.1, mugColor);              // mug
  shape3D("box", x, y + s * 0.2, z, s * 1.12, s * 0.2, s * 1.12, "#ffffff"); // white stripe
  shape3D("box", x, y + s * 0.6, z, s * 0.95, s * 0.05, s * 0.95, drinkColor); // the drink on top
  shape3D("box", x + s * 0.2, y + s * 0.68, z + s * 0.1, s * 0.25, s * 0.15, s * 0.25, "#ffffff"); // marshmallows
  shape3D("box", x - s * 0.2, y + s * 0.68, z - s * 0.15, s * 0.25, s * 0.15, s * 0.25, "#ffffff");
  shape3D("box", x + s * 0.7, y, z, s * 0.25, s * 0.6, s * 0.2, mugColor);  // handle
}

// Gifts for the Gift Shop. y is the middle of the gift.
function drawGift(gift, x, y, z, size) {
  const s = size;
  if (gift === "candyCane") {
    // A striped stick with a hook on top.
    for (let i = 0; i < 6; i++) {
      shape3D("box", x, y - s * 0.9 + i * s * 0.3, z, s * 0.25, s * 0.3, s * 0.25, i % 2 ? "#ffffff" : "#e01b24");
    }
    shape3D("box", x + s * 0.2, y + s * 0.95, z, s * 0.5, s * 0.25, s * 0.25, "#ffffff");
    shape3D("box", x + s * 0.4, y + s * 0.75, z, s * 0.25, s * 0.35, s * 0.25, "#e01b24");
  }
  if (gift === "stocking") {
    shape3D("box", x, y + s * 0.6, z, s * 0.7, s * 0.35, s * 0.35, "#ffffff");   // fluffy top
    shape3D("box", x, y, z, s * 0.6, s * 0.9, s * 0.3, "#e01b24");             // leg
    shape3D("box", x + s * 0.25, y - s * 0.45, z, s * 1.0, s * 0.4, s * 0.3, "#e01b24"); // foot
    shape3D("ball", x - s * 0.1, y + s * 0.05, z + s * 0.16, s * 0.12, s * 0.12, s * 0.04, "#ffd700", 0.5); // gold star
  }
  if (gift === "nutcracker") drawNutcracker(x, y - s * 0.9, z, s * 0.9);
}

// A wooden toy soldier with a tall black hat and a big white beard. y is where his feet are.
function drawNutcracker(x, y, z, s) {
  shape3D("box", x - s * 0.15, y + s * 0.3, z, s * 0.22, s * 0.6, s * 0.25, "#1c1c24"); // legs
  shape3D("box", x + s * 0.15, y + s * 0.3, z, s * 0.22, s * 0.6, s * 0.25, "#1c1c24");
  shape3D("box", x, y + s * 0.9, z, s * 0.6, s * 0.65, s * 0.4, "#e01b24");          // red coat
  shape3D("box", x, y + s * 0.65, z, s * 0.62, s * 0.1, s * 0.42, "#ffd700");        // gold belt
  shape3D("box", x, y + s * 1.4, z, s * 0.45, s * 0.4, s * 0.4, "#f5c9a0");          // face
  shape3D("box", x, y + s * 1.25, z + s * 0.2, s * 0.4, s * 0.2, s * 0.05, "#ffffff"); // beard
  shape3D("box", x, y + s * 1.85, z, s * 0.48, s * 0.55, s * 0.45, "#1c1c24");       // tall hat
  shape3D("box", x, y + s * 1.62, z + s * 0.01, s * 0.5, s * 0.08, s * 0.46, "#ffd700"); // gold band
  shape3D("ball", x - s * 0.1, y + s * 1.47, z + s * 0.2, s * 0.05, s * 0.05, s * 0.02, "#111111"); // eyes
  shape3D("ball", x + s * 0.1, y + s * 1.47, z + s * 0.2, s * 0.05, s * 0.05, s * 0.02, "#111111");
}
