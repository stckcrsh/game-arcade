// ===== DRAWING SAFE ROOMS: the shop, the shrine and the mystery chest =====
// images/events.png has eight squares, each 176 wide and 160 tall:
// 0 and 1 shops, 2 and 3 Magic Chest, 4 and 5 Mimic, 6 and 7 shrines. data/events.js says which place has which.
const eventLook = (view) => events[view.type][view.dungeon.biome];
function drawEventPicture(c, cell, x, y, size = 1) { if (art.events) c.drawImage(art.events, cell * 176, 0, 176, 160, x - 88 * size, y - 154 * size, 176 * size, 160 * size); }

// What I can buy here. Friends have their own things, and I can't see those.
const myStock = (view) => (view.event && view.event.stocks[view.mySlot]) || [];
function offerNear(view) { // the one I'm standing at, or nothing
  const { me } = view, stock = myStock(view);
  if (!me || me.down || !stock.length || view.phase !== "clear") return null;
  const spots = wareSpots(view.room, stock.length), number = spots.findIndex((spot) => farApart(spot, me) < tune.shop.reach);
  return number < 0 ? null : { ...stock[number], number };
}

function drawEventFloor(c, view, time) { // little rugs under the things to buy
  const stock = myStock(view), near = offerNear(view);
  if (!stock.length) return;
  wareSpots(view.room, stock.length).forEach(({ x, y }, i) => {
    const color = stock[i].juice ? "#ff8ac2" : rarities[stock[i].item.r].color, here = near && near.number === i;
    c.fillStyle = ink; roundBox(c, x - 45, y - 25, 90, 54, 12); c.fill();
    c.fillStyle = color; roundBox(c, x - 42, y - 22, 84, 48, 10); c.fill();
    c.fillStyle = "rgba(60,30,110,.5)"; roundBox(c, x - 35, y - 15, 70, 34, 7); c.fill();
    if (here) { c.strokeStyle = "#ffffff"; c.lineWidth = 4 + Math.sin(time * 8); roundBox(c, x - 49, y - 29, 98, 62, 14); c.stroke(); }
  });
}
function drawWare(c, { x, y }, offer, time, here) {
  const lift = here ? 12 + Math.sin(time * 6) * 3 : Math.sin(time * 2.5 + x) * 2, about = offer.juice ? { icon: "🧃" } : items[offer.item.b];
  c.save();
  c.translate(x, y);
  if (offer.sold) c.globalAlpha = 0.35;
  shadow(c, 17);
  if (about.kind && !offer.juice) { c.save(); c.translate(0, -20 - lift); c.rotate(0.35); drawWeapon(c, cellOf(offer.item.b), 32, 32, 0.95); c.restore(); }
  else { c.font = `36px ${letters}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText(about.icon, 0, -17 - lift); }
  c.globalAlpha = 1;
  const words = offer.sold ? "✓ Yours" : String(offer.price), poor = !offer.sold && offer.price > myHero().coins;
  c.font = `900 16px ${letters}`; c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.lineWidth = 5; c.lineJoin = "round"; c.strokeStyle = ink; if (!offer.sold) { blob(c, -20, 19, 8, 8, "#ffd24a", 3); c.fillStyle = "#fff1b0"; c.fillRect(-22, 15, 3, 8); } // a coin
  c.strokeText(words, offer.sold ? 0 : 6, 25); c.fillStyle = offer.sold ? "#9cffb0" : poor ? "#d5cbe8" : "#ffe14a"; c.fillText(words, offer.sold ? 0 : 6, 25);
  c.restore();
}
// The two chests before anybody picks one
function drawPickChest(c, option, time, lit) {
  const { x, y } = option, { cell } = picks[option.pick];
  c.save();
  if (cell) { c.fillStyle = `rgba(200,140,255,${0.3 + Math.sin(time * 4) * 0.12})`; c.beginPath(); c.arc(x, y - 72, 58, 0, 7); c.fill(); drawEventPicture(c, cell, x, y - 46 - (lit ? Math.abs(Math.sin(time * 9)) * 6 : 0)); }
  else drawChest(c, { x, y: y - 46, open: false }, time);
  c.restore();
}
// The chest we picked: it wobbles, and then it opens, or it grins.
function drawPickedChest(c, { x, y, state, part, picked, mimic }, time) {
  const shaky = state === "wobble" ? Math.sin(time * 34) * (2 + part * 5) : state === "teeth" ? Math.sin(time * 50) * 2 : 0, magic = picked === "magicChest";
  if (state === "teeth") { drawEventPicture(c, Math.sin(time * 14) > 0 ? 5 : 4, x + shaky, y, 1 + part * 0.35); return; } // growing to its real size
  if (mimic) { drawEventPicture(c, 3, x, y); return; }
  if (magic) drawEventPicture(c, state === "done" ? 3 : 2, x + shaky, y);
  else drawChest(c, { x: x + shaky, y, open: state === "done" }, time);
}
function eventThings(view, time) { // for the list in drawScene, so things in front are drawn last
  const { event, room } = view, near = offerNear(view);
  if (!event) return [];
  const things = [], add = (y, draw) => things.push({ y, draw });
  if (view.type === "merchant") {
    const [x, y] = room.stall, stock = myStock(view), spots = wareSpots(room, stock.length);
    add(y, (c = pen) => { c.save(); c.translate(x, y); shadow(c, 84); c.restore(); drawEventPicture(c, eventLook(view).cell, x, y); });
    stock.forEach((offer, i) => add(spots[i].y - 8, () => drawWare(pen, spots[i], offer, time, near && near.number === i)));
  }
  if (view.type === "shrine") for (const side of [-1, 1]) {
    const x = room.w / 2 + side * 130, y = room.h * 0.36;
    add(y, () => { pen.fillStyle = `rgba(190,130,255,${0.2 + Math.sin(time * 3 + side) * 0.07})`; pen.beginPath(); pen.arc(x, y - 88, 52, 0, 7); pen.fill(); pen.save(); pen.translate(x, y); shadow(pen, 30); pen.restore(); drawEventPicture(pen, eventLook(view).cell, x, y, 0.8); });
  }
  if (event.picked && event.picked !== "noThanks" && event.state !== "fight") add(event.y, () => drawPickedChest(pen, event, time));
  return things;
}
