// ===== THE SHOP CARD: what am I looking at, and do I want it? =====
// Walk up to something and the card opens. Tap once to choose, and once more to be sure.
// The phone only asks. The host answers with one reward that has the thing and its price in it.
let sureAbout = ""; // which thing got its first tap
const sorryWords = { coins: "Not enough coins yet!", full: "You already have all your health!", closed: "The shop is closed." };
function hearSorry(why) { toast(sorryWords[why] || "That didn't work. Try again!", "#ffb13d"); playTune([330, 262], 0.09, 0.08); }

function drawShop(view) {
  const offer = offerNear(view), key = offer ? `${view.event.id}-${offer.number}` : "";
  if (key !== sureAbout.split("!")[0]) sureAbout = ""; // walked away, so it isn't a yes any more
  put("offer", "hidden", !offer);
  put("playing", "shopping", !!offer);
  if (!offer) return;
  const hero = myHero(), waiting = !!(session.buying && session.buying.offer === offer.number), poor = offer.price > hero.coins, healthy = offer.juice && view.me.hp >= view.me.maxHp;
  put("offerWords", "html", offer.juice ? `<b>🧃 Healing Juice</b><small>Fills up all of your health right now.</small>` : offerWords(hero, offer.item));
  put("buyButton", "text", offer.sold ? "✓ It's yours!" : waiting ? "One moment..." : healthy ? "You feel great!" : poor ? `🪙 ${offer.price} (you have ${hero.coins})` : sureAbout ? `Yes! Pay 🪙 ${offer.price}` : `Buy for 🪙 ${offer.price}`);
  put("buyButton", "sure", !!sureAbout);
  put("buyButton", "off", offer.sold || waiting || poor || healthy);
}
function offerWords(hero, item) {
  const about = items[item.b], rarity = rarities[item.r], stats = itemStats(item), worn = hero.bag.find((i) => i.u === hero.worn[about.slot]), old = worn ? itemStats(worn) : {};
  const words = [...new Set([...Object.keys(stats), ...Object.keys(old)])].map((s) => { const change = (stats[s] || 0) - (old[s] || 0); return `<span>${stats[s] || 0}% ${statNames[s]}${change ? ` <u class="${change > 0 ? "better" : "worse"}">${change > 0 ? "▲" : "▼"}${Math.abs(change)}</u>` : ""}</span>`; }).join("");
  return `<b>${itemPicture(item)} ${about.name}</b><small style="color:${rarity.color}">${rarity.mark} ${rarity.name} ${gearSlots[about.slot].toLowerCase()} · power ${item.l}</small><div class="stats">${words}</div>${about.effect ? `<p>${gearEffects[about.effect].about}</p>` : ""}${hero.bag.length >= bagSize ? "<p>Your bag is full, so the weakest thing in it gets sold.</p>" : ""}`;
}
function pressBuy() {
  if (!session || nowShowing) return;
  const view = session.getView(), offer = view && offerNear(view);
  if (!offer || offer.sold || session.buying) return;
  const { coins } = myHero();
  if (offer.price > coins) { hearSorry("coins"); return; }
  if (offer.juice && view.me.hp >= view.me.maxHp) { hearSorry("full"); return; }
  if (!sureAbout) { sureAbout = `${view.event.id}-${offer.number}!`; return; }
  sureAbout = "";
  session.buy(view.event.id, offer.number, coins);
}
press("buyButton", pressBuy);
window.addEventListener("keydown", (event) => { if (event.code === "KeyE" && !event.repeat && !$("offer").hidden && !$("playing").hidden) pressBuy(); });
