// ===== GEAR: what your hero wears, the bag, and talents =====
// Only open at home or in town, so nobody has to wait in the middle of a fight.
let gearFrom = "homeScreen", gearSlot = "weapon", gearPick = 0;
// Weapons have their own pixel pictures. Everything else has an emoji.
const itemPicture = (item) => (items[item.b].kind ? `<span class="pic" style="--weapon:${cellOf(item.b)}"></span>` : items[item.b].icon);
const itemChip = (item) => `<span class="chip" style="border-color:${rarities[item.r].color}">${itemPicture(item)} ${items[item.b].name}<small style="color:${rarities[item.r].color}">${rarities[item.r].mark} ${rarities[item.r].name}</small></span>`;

function openGear() { gearFrom = nowShowing; gearPick = 0; asking = ""; drawGear(); }
function drawGear() {
  const hero = myHero(), stats = heroStats(personOf(hero), hero.level);
  if (nowShowing !== "gearScreen") showScreen("gearScreen");
  $("gearHero").innerHTML = `<b>${heroNames[hero.name]}</b> level ${hero.level} · 🪙 ${hero.coins}<br><small>❤️ ${stats.health} · ⚔️ ${Math.round(stats.attack.damage * stats.damage)} · 👟 ${Math.round(stats.speed)}${hero.level < topLevel ? ` · next level in ${xpForLevel(hero.level + 1) - hero.xp} XP` : " · top level!"}</small>`;
  drawTalents(hero);
  $("slotList").innerHTML = "";
  for (const slot of slotOrder) {
    const button = document.createElement("button"), item = hero.bag.find((i) => i.u === hero.worn[slot]), fresh = hero.bag.some((i) => i.fresh && items[i.b].slot === slot && goodItem(i, hero.cls));
    button.className = "pick slot" + (slot === gearSlot ? " chosen" : "");
    button.innerHTML = item ? `<b>${itemPicture(item)} ${itemName(item)}</b><small style="color:${rarities[item.r].color}">${gearSlots[slot]} · ${rarities[item.r].name}</small>` : `<b>${gearSlots[slot]}</b><small>nothing yet</small>`;
    if (fresh) button.innerHTML += "<i>NEW</i>";
    button.addEventListener("click", () => { gearSlot = slot; gearPick = 0; asking = ""; drawGear(); });
    $("slotList").append(button);
  }
  drawBag(hero);
}
// How a weapon would feel in this hero's hand: how hard it hits, and how often.
function weaponWords(hero, item) {
  const { cls, kind } = items[item.b], { name, icon, feel, about } = weaponKinds[kind];
  if (cls !== hero.cls) return `<div class="kind">${icon} ${name} · only for ${classes[cls].name}s</div>`;
  const others = wornItems(hero).filter((i) => items[i.b].slot !== "weapon"), stats = heroStats({ ...personOf(hero), worn: [...others, item] }, hero.level);
  return `<div class="kind">${icon} <b>${name}</b> · ${feel} · hits for ${Math.round(stats.attack.damage * stats.damage)}, every ${(stats.attack.every * stats.hurry).toFixed(1)} seconds<br>${about}</div>`;
}
// "12% damage ▲3": what it does, and how that compares with "old". Arrows and words, not only colors.
function statWords(stats, old = null) {
  return [...new Set([...Object.keys(stats), ...Object.keys(old || {})])].map((s) => {
    const now = stats[s] || 0, change = old ? now - (old[s] || 0) : 0;
    return `<span>${now}% ${statNames[s]}${change ? ` <u class="${change > 0 ? "better" : "worse"}">${change > 0 ? "▲" : "▼"}${Math.abs(change)}</u>` : ""}</span>`;
  }).join("");
}
// One thing in a list. The bag, the Blacksmith and Boo's Shop all use it.
function itemRow(item, { worn = false, open = false, stats = "", kind = "", extra = "" }) {
  const about = items[item.b], rarity = rarities[item.r], row = document.createElement("div");
  row.className = "item" + (worn ? " worn" : "") + (open ? " open" : "");
  row.style.borderColor = rarity.color;
  row.innerHTML = `<div class="itemTop"><b>${itemPicture(item)} ${itemName(item)}${item.fav ? " 💛" : ""}${item.fresh ? " <i>NEW</i>" : ""}</b><small style="color:${rarity.color}">${rarity.mark} ${rarity.name} · power ${item.l}${extra ? ` · ${extra}` : ""}</small></div>${kind}<div class="stats">${stats}</div>${about.effect ? `<p>${rarity.mark} ${gearEffects[about.effect].about}</p>` : ""}`;
  return row;
}
// Buttons under a thing: { words, run, off, main, sure }. With "sure", the first tap only asks.
let asking = ""; // which button got its first tap
function toolRow(hero, redraw, id, tools) {
  const box = document.createElement("div");
  box.className = "row";
  for (const { words, run, off = false, main = false, sure = "" } of tools) {
    const button = document.createElement("button"), key = `${id} ${words}`, second = sure && asking === key;
    button.className = "plain" + (main ? " main" : "") + (second ? " sure" : "");
    button.textContent = second ? sure : words;
    button.disabled = off;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (sure && !second) { asking = key; redraw(); return; }
      asking = "";
      run(); saveHero(hero); tellParty(); redraw();
    });
    box.append(button);
  }
  return box;
}
function drawBag(hero) {
  const worn = hero.bag.find((i) => i.u === hero.worn[gearSlot]), box = $("bagList");
  const list = hero.bag.filter((i) => items[i.b].slot === gearSlot).sort((a, b) => (b === worn) - (a === worn) || goodItem(b, hero.cls) - goodItem(a, hero.cls) || itemScore(b) - itemScore(a));
  box.innerHTML = list.length ? "" : `<p class="sub">No ${gearSlots[gearSlot].toLowerCase()} yet. Monsters and chests have them!</p>`;
  for (const item of list) {
    const about = items[item.b], mine = goodItem(item, hero.cls), open = gearPick === item.u;
    const row = itemRow(item, { worn: item === worn, open, stats: statWords(itemStats(item), worn && worn !== item ? itemStats(worn) : null), kind: about.kind ? weaponWords(hero, item) : "" });
    row.addEventListener("click", () => { gearPick = open ? 0 : item.u; asking = ""; if (item.fresh) { item.fresh = false; saveHero(hero); } drawGear(); });
    if (open) {
      const tools = toolRow(hero, drawGear, item.u, [
        item === worn ? { words: "Take off", run: () => { delete hero.worn[gearSlot]; } } : { words: mine ? "Wear it" : `Only for ${classes[about.cls].name}s`, off: !mine, main: true, run: () => wearItem(hero, item) },
        keepTool(item),
        ...(item === worn ? [] : [sellTool(hero, item, "Sell")]),
      ]);
      const smith = document.createElement("button");
      smith.className = "plain"; smith.textContent = "🔨 Upgrade";
      smith.addEventListener("click", (event) => { event.stopPropagation(); openService("smith", item); });
      tools.append(smith);
      row.append(tools);
    }
    box.append(row);
  }
}
function drawTalents(hero) {
  const box = $("talentRow");
  box.innerHTML = "";
  if (hero.level < tune.talentLevel) { box.innerHTML = `<p class="small">Reach level ${tune.talentLevel} to pick a talent.</p>`; return; }
  talents[hero.cls].forEach((talent, i) => {
    const button = document.createElement("button");
    button.className = "pick" + (hero.talent === i ? " chosen" : "");
    button.innerHTML = `<b>${talent.icon} ${talent.name}</b><small>${talent.about}</small>`;
    button.addEventListener("click", () => { hero.talent = i; saveHero(hero); tellParty(); playTune([659, 988], 0.07); drawGear(); });
    box.append(button);
  });
}
function tellParty() { if (session) session.setPerson(personOf(myHero())); }
press("homeGear", openGear);
press("campGear", openGear);
press("bestButton", () => { const hero = myHero(); wearBest(hero); saveHero(hero); tellParty(); drawGear(); });
press("gearBack", () => { if (!session) showHome(); else if (gearFrom === "campScreen") showCamp(); else showScreen(""); });
