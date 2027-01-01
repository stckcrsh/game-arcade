// ===== DRAWING THE WORLD MAP =====
// The land is painted from data/map.js, on a tiny canvas that gets stretched, so it looks like pixel art.
// The places are real buttons on top of it. That makes them easy to tap, and they work with a keyboard.
let mapPainted = false;
function paintMap() {
  if (mapPainted) return;
  mapPainted = true;
  const canvas = $("mapPicture"), c = canvas.getContext("2d"), { width: w, height: h } = canvas, road = mapRoad();
  const at = ({ x, y }) => [x / 100 * w, y / 100 * h], lands = [worldMap.town, ...Object.values(worldMap.places)], all = [...lands, ...worldMap.clouds];
  c.fillStyle = "#4fb4ec"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { c.fillStyle = "#8fd6fa"; c.fillRect((i * 97) % w, (i * 53) % h, 6, 1); } // little waves
  // A blob is a circle with a wobbly edge. "seed" makes every blob wobble in its own way.
  const blob = (x, y, r, color, seed) => {
    c.fillStyle = color; c.beginPath();
    for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, far = r * (1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2)); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.86); }
    c.fill();
  };
  const alongRoad = (draw) => road.slice(1).forEach((to, i) => { const [ax, ay] = at(road[i]), [bx, by] = at(to), steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 7); for (let n = 0; n <= steps; n++) draw(ax + (bx - ax) * n / steps, ay + (by - ay) * n / steps, n); });
  // The same shapes three times, smaller each time: shallow water, a beach, then grass
  for (const [more, color] of [[7, "#7fd0f5"], [3, "#ffe3a0"], [0, "#9fdc6c"]]) {
    all.forEach((spot, i) => blob(...at(spot), 33 + more, color, i * 2));
    alongRoad((x, y) => blob(x, y, 15 + more, color, 1));
    const [ax, ay] = at(worldMap.places.ambush), [tx, ty] = at(worldMap.town); blob((ax + tx) / 2, (ay + ty) / 2, 20 + more, color, 4);
  }
  lands.forEach((spot, i) => blob(...at(spot), 26, spot.land, i * 2 + 1));
  alongRoad((x, y, n) => { if (n % 2) return; c.fillStyle = "#8a5a2b"; c.fillRect(x - 3, y - 2, 6, 4); c.fillStyle = "#ffe9b0"; c.fillRect(x - 2, y - 1, 4, 2); });
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.font = `12px ${letters}`;
  lands.forEach((spot) => { const [x, y] = at(spot); [[-24, -8], [24, -5], [-20, 14], [21, 15]].forEach(([dx, dy], i) => c.fillText(spot.bits[i % spot.bits.length], x + dx, y + dy)); });
  worldMap.clouds.forEach((spot) => { const [x, y] = at(spot); for (const [dx, dy, r, color] of [[0, 4, 24, "#c9d8f5"], [-17, 2, 15, "#e6eefc"], [17, 2, 15, "#e6eefc"], [-7, -6, 17, "#ffffff"], [10, -4, 16, "#ffffff"], [0, 5, 17, "#ffffff"]]) { c.fillStyle = color; c.beginPath(); c.arc(x + dx, y + dy, r, 0, 7); c.fill(); } });
}

// Why can't we go there? Nothing, if we can.
function whyLocked(id) {
  const place = dungeons[id], people = session.seats.map((s) => s.person);
  if (placeOpen(id, people)) return "";
  const before = Object.values(dungeons).find((d) => d.tier === place.tier - 1), mine = people[session.seats.findIndex((s) => s.slot === session.mySlot)];
  return mine && placeOpen(id, [mine]) ? `A friend still has to finish the ${before.name}. Go there together!` : `Finish the ${before.name} to open this place.`;
}
// Fill a box with buttons, but only when something changed. The party list comes every two seconds,
// and a button that gets swapped in the middle of a tap doesn't hear the tap.
function fillButtons(box, list) {
  const same = JSON.stringify(list);
  if (box.dataset.shows === same) return;
  box.dataset.shows = same;
  box.innerHTML = "";
  for (const { look, words, off, style = "", label = "", run } of list) {
    const button = document.createElement("button");
    button.className = look; button.innerHTML = words; button.disabled = !!off; button.style.cssText = style;
    if (label) button.setAttribute("aria-label", label);
    button.addEventListener("click", () => mapTaps[run[0]](run[1]));
    box.append(button);
  }
}
// What a tap does. The host's tap picks a place for everybody. A friend's tap only reads about it.
let mapLook = "";
const mapTaps = {
  place: (id) => { mapLook = id; if (session.isHost) session.choose(id, session.difficulty); drawCamp(); },
  level: (i) => session.choose(session.dungeon, i),
  contract: (id) => session.pickContract(id),
  cloud: () => smallNote("☁️ Nobody knows what's there yet!", 2),
};
const placeShown = () => (mapLook && mapLook !== session.dungeon ? mapLook : session.dungeon);
function drawMap() {
  paintMap();
  const { isHost } = session, mine = session.seats.find((s) => s.slot === session.mySlot), shown = placeShown();
  const spot = ({ x, y }) => `left:${x}%;top:${y}%`;
  fillButtons($("mapSpots"), [
    { look: "spot home", words: "<i>🏡</i><b>Town</b>", style: spot(worldMap.town), off: true, run: [] },
    ...adventures.map((id) => {
      const { name, icon, tier } = dungeons[id], locked = whyLocked(id), going = session.dungeon === id, beaten = tier && mine && mine.person.tier >= tier;
      return { look: `spot${locked ? " locked" : ""}${going ? " going" : ""}${shown === id ? " shown" : ""}`, words: `${going ? "<u>📍</u>" : ""}<i>${locked ? "🔒" : icon}</i><b>${beaten ? "⭐ " : ""}${name}</b>`, style: spot(worldMap.places[id]), run: ["place", id] };
    }),
    ...worldMap.clouds.map((cloud) => ({ look: "spot cloud", words: "<i>❓</i>", label: "A place nobody has found yet", style: spot(cloud), run: ["cloud"] })),
  ]);
  const place = dungeons[shown], locked = whyLocked(shown), level = difficulties[session.difficulty];
  put("placeWords", "html", `<b>${locked ? "🔒" : place.icon} ${place.name}</b><small>${locked || place.about}</small>${!locked && shown !== session.dungeon ? "<small>👑 The host picks where to go.</small>" : ""}`);
  fillButtons($("levelList"), difficulties.map((d, i) => ({ look: "pick" + (session.difficulty === i ? " chosen" : ""), words: `<b>${d.icon} ${d.name}</b><small>${d.about}</small>`, off: !isHost, run: ["level", i] })));
  put("boardWords", "html", `Treasure with power ${level.itemLevel} to ${Math.min(topPower, level.itemLevel + 2)}${level.reward > 1 ? `, and ${level.reward} times the XP and coins` : ""}`);
  // Friends see the goals too, but only the host can tap them
  $("contractBox").hidden = !contractOrder.some((id) => contractFits(id, session.dungeon));
  const goals = [{ id: "", icon: "👋", name: "No bonus goal", about: "Just the adventure" }, ...contractOrder.map((id) => ({ id, ...contracts[id] }))];
  fillButtons($("contractList"), goals.map(({ id, icon, name, about }) => ({ look: "pick" + (session.contract === id ? " chosen" : ""), words: `<b>${icon} ${name}</b><small>${about}</small>`, off: !isHost, run: ["contract", id] })));
  $("startButton").disabled = !!locked;
}

// ----- The gate opens the map for everybody at once -----
// When the host closes the map, it closes for friends too, so they can walk again.
let mapTogether = false, hostGone = 0;
function openMapTogether() { if (nowShowing) return; letGoOfEverything(); showCamp(); mapTogether = true; hostGone = 0; }
function followHostMap(seconds) {
  if (!mapTogether || session.isHost) return;
  if (nowShowing !== "campScreen") { mapTogether = false; return; }
  const view = session.getView(), host = view && view.heroes.find((h) => h.id === 0);
  hostGone = host && !host.busy ? hostGone + seconds : 0;
  if (hostGone > 1) { mapTogether = false; showScreen(""); }
}
