// ===== COOKIES: every kind of cookie the bakery can make =====
// price = coins you get for selling one.
// unlockCost = coins to learn the recipe (the first one is free).
// shine = how much it glows (0 = not at all, 1 = a lot).
// The ground floor fits 5 cookie shops. The rest need a Cookie floor upstairs.
// A drink also has unlockCost: you buy it in the Café building.
// Try adding your own cookie to the list! (Put it at the very end.)
const cookieKinds = [
  { name: "Chocolate Chip", emoji: "🍪", price: 5, unlockCost: 0, color: "#c68642", dotColor: "#3b2314" },
  { name: "Peanut Butter", emoji: "🥜", price: 15, unlockCost: 60, color: "#d9a05b", dotColor: "#8b4513" },
  { name: "Strawberry", emoji: "🍓", price: 40, unlockCost: 300, color: "#ffb3c6", dotColor: "#e01b24" },
  { name: "Blueberry", emoji: "🫐", price: 100, unlockCost: 1200, color: "#cfdcff", dotColor: "#3b4cc0" },
  { name: "Golden Star", emoji: "⭐", price: 300, unlockCost: 5000, color: "#ffd700", dotColor: "#fff6b0", shine: 0.5 },
  { name: "Mint Chip", emoji: "🍃", price: 800, unlockCost: 15000, color: "#b8f0d0", dotColor: "#3b2314" },
  { name: "Rainbow Sprinkle", emoji: "🌈", price: 2000, unlockCost: 40000, color: "#ffd6ec", dotColor: "#3bb4ff" },
  { name: "Matcha", emoji: "🍵", price: 5000, unlockCost: 100000, color: "#9bb84f", dotColor: "#ffffff" },
  { name: "Northern Lights", emoji: "✨", price: 12000, unlockCost: 250000, color: "#7fffd4", dotColor: "#b84bff", shine: 0.7 },
  // Drinks for the café. They can't be learned with the cookie button.
  { name: "Hot Cocoa", emoji: "☕", price: 25, drink: true, mugColor: "#e01b24", drinkColor: "#6b3e1f" },
  { name: "Apple Cider", emoji: "🍎", price: 60, drink: true, big: true, mugColor: "#2aa847", drinkColor: "#e0a030" },
  // Gifts for the Gift Shop, made at workbenches.
  { name: "Giant Lollipop", emoji: "🍭", price: 80, gift: "lollipop" },
  { name: "Teddy Bear", emoji: "🧸", price: 200, gift: "teddy" },
  { name: "Toy Robot", emoji: "🤖", price: 500, gift: "robot" },
  // More cookies! (Saves remember cookies by their number in this list, so new ones go at the end.)
  { name: "Grape Jelly", emoji: "🍇", price: 30000, unlockCost: 600000, color: "#8e44ad", dotColor: "#e0b3ff" },
  { name: "Watermelon", emoji: "🍉", price: 70000, unlockCost: 1500000, color: "#ff6b7d", dotColor: "#1c1c24" },
  { name: "Coconut", emoji: "🥥", price: 150000, unlockCost: 3500000, color: "#ffffff", dotColor: "#d8b98a", shine: 0.2 },
  { name: "Rocky Road", emoji: "🪨", price: 350000, unlockCost: 8000000, color: "#6b3e1f", dotColor: "#fff3e0" },
  // More drinks, bought in the Café building.
  { name: "Vanilla Milkshake", emoji: "🥛", price: 150, unlockCost: 4000, drink: true, mugColor: "#ffd6e0", drinkColor: "#fff6e0" },
  { name: "Mocha", emoji: "🍫", price: 400, unlockCost: 12000, drink: true, mugColor: "#ffffff", drinkColor: "#4a2a12" },
  { name: "Honey Latte", emoji: "🍯", price: 1000, unlockCost: 35000, drink: true, mugColor: "#f4a261", drinkColor: "#d9a066" },
  { name: "Sparkling Berry Soda", emoji: "🥤", price: 2500, unlockCost: 90000, drink: true, big: true, mugColor: "#b388ff", drinkColor: "#ffd6f5" },
];

// At Christmas, some of them change into a Christmas treat. The number in the list and the
// price stay the same, so your saved bakery still works.
const christmasTreats = {
  "Peanut Butter": { name: "Gingerbread", emoji: "🤎", color: "#8b4513", dotColor: "#ffffff" },
  "Strawberry": { name: "Candy Cane", emoji: "🍬", color: "#ffffff", dotColor: "#e01b24" },
  "Blueberry": { name: "Snowflake Sugar", emoji: "❄️", color: "#bfe8ff", dotColor: "#ffffff" },
  "Mint Chip": { name: "Peppermint Swirl", emoji: "🌀", color: "#ffffff", dotColor: "#2aa847" },
  "Matcha": { name: "Frosted Pinecone", emoji: "🌲", color: "#6b8e23", dotColor: "#ffffff" },
  "Giant Lollipop": { name: "Giant Candy Cane", emoji: "🍭", gift: "candyCane" },
  "Teddy Bear": { name: "Stocking", emoji: "🧦", gift: "stocking" },
  "Toy Robot": { name: "Nutcracker", emoji: "💂", gift: "nutcracker" },
  "Grape Jelly": { name: "Sugar Plum", emoji: "🍇", color: "#8e44ad", dotColor: "#ffffff" },
  "Watermelon": { name: "Holly Berry", emoji: "🌿", color: "#2aa847", dotColor: "#e01b24" },
  "Coconut": { name: "Snowball", emoji: "⚪", color: "#ffffff", dotColor: "#bfe8ff", shine: 0.2 },
  "Rocky Road": { name: "Reindeer Rocky Road", emoji: "🦌", color: "#6b3e1f", dotColor: "#ff6a6a" },
  "Vanilla Milkshake": { name: "Eggnog", emoji: "🥛", mugColor: "#fff3d6", drinkColor: "#f5e2a0" },
  "Mocha": { name: "Peppermint Mocha", emoji: "🍫", mugColor: "#ffffff", drinkColor: "#4a2a12" },
  "Honey Latte": { name: "Gingerbread Latte", emoji: "🍯", mugColor: "#8b4513", drinkColor: "#d9a066" },
  "Sparkling Berry Soda": { name: "Sparkling Snow Soda", emoji: "🥤", mugColor: "#3bb4ff", drinkColor: "#dff3ff" },
};
if (christmas) {
  for (const cookie of cookieKinds) Object.assign(cookie, christmasTreats[cookie.name]);
}

// Find things in the list by name, so adding a cookie never breaks these.
function kindNamed(name) { return cookieKinds.findIndex((k) => k.name === name); }
const cocoaKind = kindNamed("Hot Cocoa");
const ciderKind = kindNamed("Apple Cider");
const giftKinds = cookieKinds.map((k, i) => i).filter((i) => cookieKinds[i].gift);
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
  // The everyday toys are drawn in everyday.js.
  if (gift === "lollipop") drawLollipop(x, y, z, s);
  if (gift === "teddy") drawTeddy(x, y, z, s);
  if (gift === "robot") drawRobot(x, y - s * 0.9, z, s * 0.9);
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
