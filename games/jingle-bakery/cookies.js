// ===== COOKIES: every kind of cookie the bakery can make =====
// price = coins you get for selling one.
// unlockCost = coins to learn the recipe (the first one is free).
// shine = how much it glows (0 = not at all, 1 = a lot).
// The ground floor fits 5 cookie shops. The rest need a Cookie floor upstairs.
// Try adding your own cookie to the list! (Put it before Hot Cocoa.)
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
  // Hot Cocoa is a drink for the café, not a cookie, so it can't be learned with the cookie button.
  { name: "Hot Cocoa", emoji: "☕", price: 25, drink: true, color: "#ffffff", dotColor: "#6b3e1f" },
];
const cocoaKind = cookieKinds.length - 1; // Hot Cocoa is the last one in the list

// How many cookie recipes you know. They're learned in order.
let cookiesKnown = 1;

// The next cookie you can learn, or null if you know them all.
function nextCookie() {
  const next = cookieKinds[cookiesKnown];
  return next && !next.drink ? next : null;
}

// Draw one cookie (or a mug of cocoa). kind is its number in the list above.
function drawCookie(kind, x, y, z, size) {
  const cookie = cookieKinds[kind];
  if (cookie.drink) { drawMug(x, y, z, size); return; }
  shape3D("ball", x, y, z, size, size * 0.25, size, cookie.color, cookie.shine || 0);
  // Chips, icing or sprinkles on top.
  for (const [cx, cz] of [[0.4, 0.2], [-0.3, 0.35], [0, -0.4], [-0.35, -0.2]]) {
    shape3D("ball", x + cx * size, y + size * 0.2, z + cz * size, size * 0.16, size * 0.1, size * 0.16, cookie.dotColor);
  }
}

// A red and white mug of hot cocoa with marshmallows.
function drawMug(x, y, z, size) {
  const s = size;
  shape3D("box", x, y, z, s * 1.1, s * 1.2, s * 1.1, "#e01b24");            // mug
  shape3D("box", x, y + s * 0.2, z, s * 1.12, s * 0.2, s * 1.12, "#ffffff"); // white stripe
  shape3D("box", x, y + s * 0.6, z, s * 0.95, s * 0.05, s * 0.95, "#6b3e1f"); // cocoa on top
  shape3D("box", x + s * 0.2, y + s * 0.68, z + s * 0.1, s * 0.25, s * 0.15, s * 0.25, "#ffffff"); // marshmallows
  shape3D("box", x - s * 0.2, y + s * 0.68, z - s * 0.15, s * 0.25, s * 0.15, s * 0.25, "#ffffff");
  shape3D("box", x + s * 0.7, y, z, s * 0.25, s * 0.6, s * 0.2, "#e01b24");  // handle
}
