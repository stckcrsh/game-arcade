// ===== COOKIES: every kind of cookie the bakery can make =====
// price = coins you get for selling one.
// unlockCost = coins to learn the recipe (the first one is free).
// Try adding your own cookie to the end of this list!
const cookieKinds = [
  { name: "Chocolate Chip", emoji: "🍪", price: 5, unlockCost: 0, color: "#c68642", dotColor: "#3b2314" },
  { name: "Gingerbread", emoji: "🧑‍🍳", price: 15, unlockCost: 60, color: "#8b4513", dotColor: "#ffffff" },
  { name: "Candy Cane", emoji: "🍬", price: 40, unlockCost: 300, color: "#ffffff", dotColor: "#e01b24" },
  { name: "Snowflake Sugar", emoji: "❄️", price: 100, unlockCost: 1200, color: "#bfe8ff", dotColor: "#ffffff" },
  { name: "Golden Star", emoji: "⭐", price: 300, unlockCost: 5000, color: "#ffd700", dotColor: "#fff6b0" },
];

// How many recipes you know. Ovens always bake the best one you know.
let cookiesKnown = 1;

function bestCookie() {
  return cookiesKnown - 1; // the number of the newest cookie in the list
}

// Draw one cookie. kind is its number in the list above.
function drawCookie(kind, x, y, z, size) {
  const cookie = cookieKinds[kind];
  const shine = kind === cookieKinds.length - 1 ? 0.5 : 0; // the best cookie glows
  shape3D("ball", x, y, z, size, size * 0.25, size, cookie.color, shine);
  // Chips, icing or sprinkles on top.
  for (const [cx, cz] of [[0.4, 0.2], [-0.3, 0.35], [0, -0.4], [-0.35, -0.2]]) {
    shape3D("ball", x + cx * size, y + size * 0.2, z + cz * size, size * 0.16, size * 0.1, size * 0.16, cookie.dotColor);
  }
}
