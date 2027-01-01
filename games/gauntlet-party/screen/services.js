// ===== THE BLACKSMITH AND BOO'S SHOP =====
// Both only change your own hero, on your own phone, so nobody has to wait and nobody can spend your coins.
// Every button that costs something asks twice: the first tap changes the words, the second tap does it.
let service = "smith", serviceTab = "weapon", serviceFrom = "", servicePick = 0;
const services = {
  smith: { title: "🔨 Blacksmith", words: "Every upgrade works, every time. Nothing ever breaks!", tabs: () => slotOrder.map((slot) => [slot, gearSlots[slot]]), draw: drawSmith },
  shop: { title: "🛒 Boo's Shop", words: "New things come after every adventure.", tabs: () => [["buy", "Buy"], ["sell", "Sell"]], draw: drawTownShop },
};
function openService(name, item = null) {
  letGoOfEverything();
  serviceFrom = nowShowing;
  service = name;
  serviceTab = item ? items[item.b].slot : services[name].tabs()[0][0];
  servicePick = item ? item.u : 0;
  asking = "";
  showScreen("serviceScreen");
  drawService();
}
function drawService() {
  const hero = myHero(), { title, words, tabs, draw } = services[service];
  $("serviceTitle").textContent = title;
  $("serviceCoins").textContent = `🪙 ${hero.coins}`;
  $("serviceWords").textContent = words;
  $("serviceTabs").innerHTML = "";
  for (const [id, name] of tabs()) {
    const button = document.createElement("button");
    button.className = "pick" + (id === serviceTab ? " chosen" : "");
    button.textContent = name;
    button.addEventListener("click", () => { serviceTab = id; servicePick = 0; asking = ""; drawService(); });
    $("serviceTabs").append(button);
  }
  $("serviceList").innerHTML = "";
  draw(hero, $("serviceList"));
}
function emptyList(words) { const p = document.createElement("p"); p.className = "sub"; p.textContent = words; return p; }
const pips = (item) => `<span class="pips" aria-label="${rankOf(item)} of ${tune.smith.most} upgrades">${"●".repeat(rankOf(item))}${"○".repeat(tune.smith.most - rankOf(item))}</span>`;

function drawSmith(hero, box) {
  const list = hero.bag.filter((i) => items[i.b].slot === serviceTab).sort((a, b) => (hero.worn[serviceTab] === b.u) - (hero.worn[serviceTab] === a.u) || itemScore(b) - itemScore(a));
  if (!list.length) box.append(emptyList(`No ${gearSlots[serviceTab].toLowerCase()} yet. Monsters, chests and Boo's Shop have them!`));
  if (!list.some((i) => i.u === servicePick)) servicePick = list.length ? list[0].u : 0; // the first one is already open
  for (const item of list) {
    const open = servicePick === item.u, worn = hero.worn[serviceTab] === item.u, full = rankOf(item) >= tune.smith.most, price = upgradePrice(item), next = { ...item, up: rankOf(item) + 1 };
    const now = itemStats(item), then = full ? now : itemStats(next);
    const words = Object.keys(now).map((s) => `<span>${now[s]}%${then[s] > now[s] ? ` <u class="better">➜ ${then[s]}%</u>` : ""} ${statNames[s]}</span>`).join("");
    const row = itemRow(item, { worn, open, extra: pips(item), stats: open ? words : statWords(now) });
    row.addEventListener("click", () => { servicePick = item.u; asking = ""; drawService(); });
    if (open) row.append(toolRow(hero, drawService, item.u, [
      full ? { words: "⭐ As strong as it gets!", off: true }
        : { words: hero.coins < price ? `⬆ Upgrade: 🪙 ${price} (you have ${hero.coins})` : `⬆ Upgrade to +${next.up}: 🪙 ${price}`, sure: `Yes! Pay 🪙 ${price}`, main: true, off: hero.coins < price, run: () => { if (upgradeItem(hero, item)) playTune([523, 784, 1046], 0.07); } },
      keepTool(item),
      sellTool(hero, item, "♻ Take apart"),
    ]));
    box.append(row);
  }
}
// Used by the bag, the Blacksmith and the shop, so the rules are the same everywhere.
const keepTool = (item) => ({ words: item.fav ? "💛 Keeping it" : "🤍 Keep it safe", run: () => { item.fav = !item.fav; } });
function sellTool(hero, item, words) {
  if (isKept(hero, item)) return { words: item.fav ? `${words}: you're keeping it 💛` : `${words}: take it off first`, off: true };
  const pay = sellPrice(item), special = item.r >= 2 ? `It's ${rarities[item.r].name}! ` : "";
  return { words: `${words}: +${pay} 🪙`, sure: `${special}Sure? +${pay} 🪙`, run: () => { if (sellItem(hero, item)) playTune([784, 1046], 0.06, 0.08); } };
}

function drawTownShop(hero, box) {
  if (serviceTab === "sell") {
    const list = hero.bag.filter((i) => !isKept(hero, i)).sort((a, b) => itemScore(a) - itemScore(b));
    box.append(emptyList(list.length ? "Things you wear or keep safe 💛 aren't here." : "Nothing to sell. Things you wear or keep safe 💛 aren't here."));
    for (const item of list) {
      const row = itemRow(item, { stats: statWords(itemStats(item)) });
      row.append(toolRow(hero, drawService, item.u, [sellTool(hero, item, "Sell"), keepTool(item)]));
      box.append(row);
    }
    return;
  }
  const before = hero.stock, stock = stockInTown(hero);
  if (stock !== before) saveHero(hero); // so a refresh can't change what's on the shelf
  stock.offers.forEach(({ item, sold }, number) => {
    const price = shopPrice(item), worn = hero.bag.find((i) => i.u === hero.worn[items[item.b].slot]), poor = price > hero.coins;
    const row = itemRow(item, { extra: gearSlots[items[item.b].slot], stats: statWords(itemStats(item), worn ? itemStats(worn) : {}), kind: items[item.b].kind ? weaponWords(hero, item) : "" });
    row.classList.toggle("sold", sold);
    row.append(toolRow(hero, drawService, number, [{
      words: sold ? "✓ It's yours!" : poor ? `🪙 ${price} (you have ${hero.coins})` : `Buy for 🪙 ${price}`, sure: `Yes! Pay 🪙 ${price}`, main: true, off: sold || poor,
      run: () => {
        const got = buyInTown(hero, number);
        if (!got || got.refused) { smallNote(sorryWords[got && got.refused] || "It's already yours!"); return; }
        playTune([1046, 1318, 1568], 0.06, 0.12);
        smallNote(got.sold.length ? `Your bag was full, so ${got.sold.map(itemName).join(", ")} got sold.` : "It's in your bag! Tap 🎒 Gear to wear it.");
      },
    }]));
    box.append(row);
  });
}
press("serviceBack", () => { if (serviceFrom === "gearScreen") drawGear(); else if (serviceFrom === "campScreen") showCamp(); else if (session) showScreen(""); else showHome(); });

// ----- Walking up to a building: the same card as in the dungeon's shop -----
function drawTownCard(view) {
  const spot = spotNear(view);
  put("offer", "hidden", !spot);
  put("playing", "shopping", !!spot);
  if (!spot) return;
  put("offerWords", "html", `<b>${spot.icon} ${spot.name}</b><small>${spot.about}</small>`);
  put("buyButton", "text", spot.button);
  put("buyButton", "sure", true);
  put("buyButton", "off", false);
}
function openSpot(view) {
  const spot = spotNear(view);
  if (!spot) return;
  letGoOfEverything();
  if (spot.id === "board") showCamp(); else openService(spot.id);
}
press("townBoard", () => { letGoOfEverything(); showCamp(); });
press("townCode", () => { letGoOfEverything(); showCamp(); });
press("townGear", () => { letGoOfEverything(); openHero(!myHero().guided && freePoints(myHero()) ? "talents" : "hero"); });

// A message you can see on every screen, also when a menu is open
let noteTimer = 0;
function smallNote(words, seconds = 3) {
  $("smallNote").textContent = words;
  $("smallNote").hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { $("smallNote").hidden = true; }, seconds * 1000);
}
