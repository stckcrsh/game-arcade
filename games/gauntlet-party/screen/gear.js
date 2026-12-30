// ===== GEAR: what your hero wears, the bag, and talents =====
// Only open at home or at camp, so nobody has to wait in the middle of a fight.
let gearFrom = "homeScreen", gearSlot = "weapon", gearPick = 0;
// Weapons have their own pixel pictures. Everything else has an emoji.
const itemPicture = (item) => (items[item.b].kind ? `<span class="pic" style="--weapon:${cellOf(item.b)}"></span>` : items[item.b].icon);
const itemChip = (item) => `<span class="chip" style="border-color:${rarities[item.r].color}">${itemPicture(item)} ${items[item.b].name}<small style="color:${rarities[item.r].color}">${rarities[item.r].mark} ${rarities[item.r].name}</small></span>`;

function openGear() { gearFrom = nowShowing; gearPick = 0; drawGear(); }
function drawGear() {
  const hero = myHero(), stats = heroStats(personOf(hero), hero.level);
  if (nowShowing !== "gearScreen") showScreen("gearScreen");
  $("gearHero").innerHTML = `<b>${heroNames[hero.name]}</b> level ${hero.level} · 🪙 ${hero.coins}<br><small>❤️ ${stats.health} · ⚔️ ${Math.round(stats.attack.damage * stats.damage)} · 👟 ${Math.round(stats.speed)}${hero.level < topLevel ? ` · next level in ${xpForLevel(hero.level + 1) - hero.xp} XP` : " · top level!"}</small>`;
  drawTalents(hero);
  $("slotList").innerHTML = "";
  for (const slot of slotOrder) {
    const button = document.createElement("button"), item = hero.bag.find((i) => i.u === hero.worn[slot]), fresh = hero.bag.some((i) => i.fresh && items[i.b].slot === slot && goodItem(i, hero.cls));
    button.className = "pick slot" + (slot === gearSlot ? " chosen" : "");
    button.innerHTML = item ? `<b>${itemPicture(item)} ${items[item.b].name}</b><small style="color:${rarities[item.r].color}">${gearSlots[slot]} · ${rarities[item.r].name}</small>` : `<b>${gearSlots[slot]}</b><small>nothing yet</small>`;
    if (fresh) button.innerHTML += "<i>NEW</i>";
    button.addEventListener("click", () => { gearSlot = slot; gearPick = 0; drawGear(); });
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
function drawBag(hero) {
  const worn = hero.bag.find((i) => i.u === hero.worn[gearSlot]), box = $("bagList");
  const list = hero.bag.filter((i) => items[i.b].slot === gearSlot).sort((a, b) => (b === worn) - (a === worn) || goodItem(b, hero.cls) - goodItem(a, hero.cls) || itemScore(b) - itemScore(a));
  box.innerHTML = list.length ? "" : `<p class="sub">No ${gearSlots[gearSlot].toLowerCase()} yet. Monsters and chests have them!</p>`;
  for (const item of list) {
    const about = items[item.b], rarity = rarities[item.r], mine = goodItem(item, hero.cls), row = document.createElement("div"), stats = itemStats(item), old = worn && worn !== item ? itemStats(worn) : {};
    // Compare with what you wear now. Arrows and words, not only colors.
    const names = [...new Set([...Object.keys(stats), ...Object.keys(old)])];
    const words = names.map((s) => { const now = stats[s] || 0, change = now - (old[s] || 0); return `<span>${now}% ${statNames[s]}${worn && worn !== item && change ? ` <u class="${change > 0 ? "better" : "worse"}">${change > 0 ? "▲" : "▼"}${Math.abs(change)}</u>` : ""}</span>`; }).join("");
    row.className = "item" + (item === worn ? " worn" : "") + (gearPick === item.u ? " open" : "");
    row.style.borderColor = rarity.color;
    row.innerHTML = `<div class="itemTop"><b>${itemPicture(item)} ${about.name}${item.fresh ? " <i>NEW</i>" : ""}</b><small style="color:${rarity.color}">${rarity.mark} ${rarity.name} · power ${item.l}</small></div>${about.kind ? weaponWords(hero, item) : ""}<div class="stats">${words}</div>${about.effect ? `<p>${rarity.mark} ${gearEffects[about.effect].about}</p>` : ""}`;
    row.addEventListener("click", () => { gearPick = gearPick === item.u ? 0 : item.u; if (item.fresh) { item.fresh = false; saveHero(hero); } drawGear(); });
    if (gearPick === item.u) {
      const tools = document.createElement("div");
      tools.className = "row";
      const tool = (text, run, off = false) => { const b = document.createElement("button"); b.className = "plain"; b.textContent = text; b.disabled = off; b.addEventListener("click", (event) => { event.stopPropagation(); run(); saveHero(hero); tellParty(); drawGear(); }); tools.append(b); };
      if (item !== worn) tool(mine ? "Wear it" : `Only for ${classes[about.cls].name}s`, () => wearItem(hero, item), !mine);
      else tool("Take off", () => { delete hero.worn[gearSlot]; });
      if (item.l < topLevel) tool(`⬆ Upgrade (${upgradePrice(item)} 🪙)`, () => { if (upgradeItem(hero, item)) playTune([523, 784, 1046], 0.07); }, hero.coins < upgradePrice(item));
      if (item !== worn) tool(`Sell (+${sellPrice(item)} 🪙)`, () => { if (item.r < 3 || window.confirm(`Sell ${about.name}? It's ${rarity.name}!`)) { sellItem(hero, item); gearPick = 0; } });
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
press("gearBack", () => { if (gearFrom === "campScreen" && session) showCamp(); else showHome(); });
