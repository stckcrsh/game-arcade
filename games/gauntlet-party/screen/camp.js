// ===== THE ADVENTURE BOARD: getting a party together, picking a place, and what you see after an adventure =====
// The code calls this "camp". On the screen, it's the board in town.
let campNews = "";
const waitForTrystero = () => new Promise((done) => {
  if (window.trysteroStatus) { done(window.trysteroStatus); return; }
  window.addEventListener("trystero-loaded", () => done(window.trysteroStatus), { once: true });
  setTimeout(() => done(window.trysteroStatus || "failed"), 12000);
});
const noInternet = "Couldn't reach the internet. You can still play alone!";

// ----- Playing alone, or being the host -----
press("goButton", () => { useSession(createHost({ person: personOf(myHero()), dungeon: adventures[0] })); campNews = ""; showTown(); });
press("inviteButton", async () => {
  const host = session;
  $("inviteButton").disabled = true;
  $("inviteButton").textContent = "One moment...";
  const status = await waitForTrystero();
  if (session !== host) return;
  try {
    if (status !== "ready") throw new Error(status);
    await host.openRoom(makeCode());
  } catch (error) { campNews = noInternet; }
  $("inviteButton").disabled = false;
  $("inviteButton").textContent = "📡 Invite friends";
  drawCamp();
});
const roomLink = () => `${location.href.split("?")[0]}?room=${session.code}`;
press("shareButton", async () => {
  try {
    if (navigator.share) await navigator.share({ title: "Gauntlet Party", text: "Join my party!", url: roomLink() });
    else { await navigator.clipboard.writeText(roomLink()); campNews = "Link copied!"; drawCamp(); }
  } catch (error) { if (error.name !== "AbortError") { campNews = "Friends can type the code: " + session.code; drawCamp(); } }
});
press("startButton", () => { session.launch(); if (session.phase === "camp") showScreen(""); });
press("readyButton", () => { const me = session.seats.find((s) => s.slot === session.mySlot); session.setReady(!(me && me.ready)); });
press("campLeave", () => showScreen(""));

function showTown() { enterMatch(); }
function showCamp() { showScreen("campScreen"); drawCamp(); }
function drawCamp() {
  if (!session || (nowShowing !== "campScreen" && nowShowing !== "findingScreen")) return;
  if (nowShowing === "findingScreen") { if (session.phase === "camp") showTown(); return; }
  const { isHost, seats } = session, online = !!session.transport;
  $("inviteButton").hidden = !isHost || online;
  $("codeLine").hidden = !online;
  $("roomCode").textContent = session.code;
  $("roster").innerHTML = "";
  for (const seat of seats) {
    const card = document.createElement("div"), picture = document.createElement("canvas"), words = document.createElement("span");
    card.className = "heroCard" + (seat.slot === session.mySlot ? " chosen" : "") + (seat.here ? "" : " gone");
    heroPicture(picture, seat.person, 84);
    const state = !seat.here ? "📶 lost signal" : seat.slot === 0 ? "👑 host" : seat.ready ? "✅ ready" : "⏳ not ready";
    words.innerHTML = `<b><i style="color:${slotColors[seat.slot]}">${slotShapes[seat.slot]}</i> ${heroNames[seat.person.name]}</b><small>${classes[seat.person.cls].name}, level ${seat.person.level}${online ? "<br>" + state : ""}</small>`;
    card.append(picture, words);
    if (isHost && seat.slot !== 0) {
      const out = document.createElement("button");
      out.className = "kick"; out.textContent = "✕"; out.setAttribute("aria-label", "Take out of the party");
      out.addEventListener("click", () => { if (window.confirm(`Take ${heroNames[seat.person.name]} out of the party?`)) session.kick(seat.slot); });
      card.append(out);
    }
    $("roster").append(card);
  }
  const pick = (box, items, chosen, choose) => {
    $(box).innerHTML = "";
    items.forEach((item, i) => {
      const button = document.createElement("button");
      button.className = "pick" + (chosen === item.key ? " chosen" : "");
      button.innerHTML = `<b>${item.icon} ${item.name}</b><small>${item.about}</small>`;
      button.disabled = !isHost || !!item.locked;
      button.classList.toggle("locked", !!item.locked);
      button.addEventListener("click", () => choose(item.key));
      $(box).append(button);
    });
  };
  pick("adventureList", adventures.map((id) => {
    const place = dungeons[id], people = seats.map((s) => s.person);
    if (placeOpen(id, people)) return { key: id, ...place };
    const before = Object.values(dungeons).find((d) => d.tier === place.tier - 1), mine = people[seats.findIndex((s) => s.slot === session.mySlot)];
    return { key: id, ...place, icon: "🔒", locked: true, about: mine && placeOpen(id, [mine]) ? `A friend still has to finish the ${before.name}. Go there together!` : `Finish the ${before.name} to open this place.` };
  }), session.dungeon, (id) => session.choose(id, session.difficulty));
  pick("levelList", difficulties.map((d, i) => ({ ...d, key: i })), session.difficulty, (i) => session.choose(session.dungeon, i));
  const waiting = seats.filter((s) => s.here && !s.ready).length, me = seats.find((s) => s.slot === session.mySlot);
  $("startButton").hidden = !isHost;
  $("startButton").textContent = waiting ? `Start anyway (${waiting} not ready)` : seats.length > 1 ? "Go together!" : "Go!";
  $("readyButton").hidden = isHost;
  $("readyButton").textContent = me && me.ready ? "Ready! (tap to change)" : "I'm ready!";
  const level = difficulties[session.difficulty];
  $("boardWords").innerHTML = `<b>${dungeons[session.dungeon].icon} ${dungeons[session.dungeon].name}</b> ${level.icon} ${level.name}<br>Treasure with power ${level.itemLevel} to ${Math.min(topLevel, level.itemLevel + 2)}${level.reward > 1 ? `, and ${level.reward} times the XP and coins` : ""}`;
  $("campNote").textContent = campNews || (online && seats.length < 2 ? "Friends tap “Join a friend” and type the code. In the car, use one hotspot for everybody." : !isHost ? "The host picks where to go." : "");
}

// ----- Joining a friend -----
function showJoin(code = "") { showScreen("joinScreen"); $("codeBox").value = cleanCode(code); $("joinNote").textContent = ""; }
press("joinButton", () => { let old = ""; try { old = sessionStorage.getItem("gauntlet-room") || ""; } catch (error) { /* fine */ } showJoin(old); });
press("joinBack", () => showHome());
$("codeBox").addEventListener("input", () => { $("codeBox").value = cleanCode($("codeBox").value); });
$("codeBox").addEventListener("keydown", (event) => { if (event.key === "Enter") joinRoomNow(); });
async function joinRoomNow() {
  const code = cleanCode($("codeBox").value);
  if (code.length !== 5) { $("joinNote").textContent = "The code has 5 letters."; return; }
  $("codeBox").blur();
  const guest = createGuest({ code, person: personOf(myHero()) });
  useSession(guest);
  try { sessionStorage.setItem("gauntlet-room", code); } catch (error) { /* fine */ } // so a refresh can come back
  showScreen("findingScreen");
  const status = await waitForTrystero();
  if (session !== guest) return;
  try {
    if (status !== "ready") throw new Error(status);
    await guest.join();
  } catch (error) { showLost(noInternet); }
}
press("joinGo", joinRoomNow);
press("findingBack", () => leaveSession());
function drawFinding() {
  if (session.isHost) return;
  const time = session.findingFor;
  put("findingNote", "text", session.met ? "Found somebody! Saying hello..." : time < 12 ? "This can take a few seconds." : time < 30 ? "Still looking. Is the code right? Is your friend's phone awake?" : "Phones on different networks sometimes can't connect. Try one hotspot for everybody.");
}
function startFromLink() {
  const code = cleanCode(new URLSearchParams(location.search).get("room"));
  if (code.length === 5 && myHero()) showJoin(code);
  else if (code.length === 5) linkCode = code; // make a hero first
}
let linkCode = "";

// ----- After an adventure -----
function showResult(won) {
  letGoOfEverything();
  $("resultTitle").textContent = won ? "🏆 Victory!" : "Good try!";
  $("resultWords").textContent = won ? "Your party did it together." : "Everybody was down. Nothing is lost, so try again!";
  drawTally();
  showScreen("resultScreen");
}
// What this hero earned since the adventure began. The last rewards may arrive while you look.
let tally = { xp: 0, coins: 0, items: [], from: 1 };
function startTally() { tally = { xp: 0, coins: 0, items: [], from: myHero().level }; }
function drawTally() {
  const hero = myHero();
  $("resultLoot").innerHTML = (tally.opened ? `<p class="opened">${tally.opened.icon} New place open: <b>${tally.opened.name}</b>!</p>` : "") + `<p class="earned"><b>+${tally.xp}</b> XP <b>+${tally.coins}</b> coins ${hero.level > tally.from ? `<b class="up">Level ${hero.level}!</b>` : ""}</p>` +
    `<div class="finds">${tally.items.map((i) => itemChip(i)).join("") || "<span>No treasure this time.</span>"}</div>` + (hero.level >= tune.talentLevel && hero.talent < 0 ? "<p class='note'>You can pick a talent in 🎒 Gear!</p>" : "");
}
function hearReward(reward) {
  const hero = saved.heroes.find((h) => h.id === reward.pid), got = hero && takeReward(hero, reward);
  if (!got) return;
  saveHero(hero);
  if (got.refused) { hearSorry(got.refused); return; }
  tally.xp += got.xp;
  tally.coins += got.coins;
  tally.items.push(...got.items);
  for (const item of got.items) toast(`${itemPicture(item)} ${items[item.b].name} <small>${rarities[item.r].mark} ${rarities[item.r].name}</small>`, rarities[item.r].color);
  if (got.sold.length) toast(`Bag full! Sold ${got.sold.map(itemName).join(", ")}`);
  if (got.opened && dungeons.wilds.tier === got.beat + 1) { tally.opened = dungeons.wilds; toast(`${dungeons.wilds.icon} New place: ${dungeons.wilds.name}!`, "#8fe36b"); }
  if (got.opened && !got.leveled) session.setPerson(personOf(hero));
  if (got.leveled) { session.setPerson(personOf(hero)); if (nowShowing) playTune([523, 659, 784, 1046], 0.09); else if (got.leveled === tune.talentLevel) showBanner(`Level ${got.leveled}!`, "Pick a talent when you're back in town", 3); }
  if (nowShowing === "resultScreen") drawTally();
}
press("resultDone", showTown);
function showLost(why) {
  letGoOfEverything();
  $("lostWords").textContent = why;
  showScreen("lostScreen");
}
// A fresh page is the safest way to join again.
function againFromScratch(query) { const old = session; session = null; if (old && old.leave) old.leave().catch(() => {}); setTimeout(() => { location.href = location.pathname + query; }, 300); }
press("lostAgain", () => againFromScratch(session && session.code ? `?room=${session.code}` : ""));
press("lostHome", () => { try { sessionStorage.removeItem("gauntlet-room"); } catch (error) { /* fine */ } againFromScratch(""); });
