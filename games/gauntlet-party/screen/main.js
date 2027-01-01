// ===== MAIN: the loop that ties everything together =====
let session = null, clock = 0, lastFrame = 0, screenLock = null;

// "note" is where we were. "online" means a real room with other phones.
function useSession(next) {
  session = next;
  session.listeners.push(hearSession);
}
function playPractice() {
  useSession(createHost({ person: personOf(myHero()), dungeon: "yard" }));
  session.practice = true;
  session.start();
}
function enterMatch() {
  clearEffects();
  camera.ready = false;
  letGoOfEverything();
  readingBoons = false;
  showScreen("");
  keepScreenOn();
}
function hearSession(item) {
  if (item.news) {
    const view = session.getView();
    showNews(item, view);
    soundNews(item, session.mySlot);
    return;
  }
  if (item.type === "reward") hearReward(item.reward);
  if (item.type === "sorry") hearSorry(item.why);
  if (item.type === "start") { $("smallNote").hidden = true; startTally(); enterMatch(); }
  if (item.type === "party") drawCamp();
  if (item.type === "joined") { playTune([523, 784], 0.08); toast(`👋 ${heroNames[session.seats.find((s) => s.slot === item.slot).person.name]} is here!`); }
  if (item.type === "left") { campNews = `${item.name} left.`; toast(campNews); }
  if (item.type === "over") showResult(item.won);
  if (item.type === "lost") showLost(item.why);
}
// Leaving a real room loads the page again on purpose. Joining the same room twice from one page can get stuck.
async function leaveSession() {
  const old = session, online = old && old.transport;
  if (old && old.isHost) old.sendRewards();
  session = null;
  letScreenSleep();
  try { sessionStorage.removeItem("gauntlet-room"); } catch (error) { /* fine */ }
  showHome();
  if (!online) return;
  await Promise.race([old.leave().catch(() => {}), new Promise((done) => setTimeout(done, 900))]);
  location.href = location.pathname;
}

// Phones shouldn't fall asleep in the middle of a fight.
async function keepScreenOn() { try { if (navigator.wakeLock && !screenLock) { screenLock = await navigator.wakeLock.request("screen"); screenLock.addEventListener("release", () => { screenLock = null; }); } } catch (error) { /* not every phone can */ } }
function letScreenSleep() { if (screenLock) screenLock.release().catch(() => {}); screenLock = null; }
document.addEventListener("visibilitychange", () => { if (!document.hidden && session) keepScreenOn(); });

function loop(now) {
  requestAnimationFrame(loop);
  const seconds = Math.min(0.1, (now - lastFrame) / 1000 || 0);
  lastFrame = now;
  if (!session) return;
  clock += seconds;
  readControls(session.input);
  session.input.busy = !!nowShowing; // friends can see that you're reading something
  if (nowShowing || !session.input) Object.assign(session.input, { x: 0, y: 0, attack: false, help: false }); // a menu is open
  session.update(seconds);
  moveEffects(seconds);
  if (!session) return;
  if (nowShowing === "findingScreen") drawFinding();
  followHostMap(seconds);
  const quiet = !session.isHost && session.phase !== "finding" && session.sinceHost > guestTune.worry;
  put("signal", "hidden", !quiet);
  if (quiet) put("signal", "text", `📶 Waiting for the host's phone... ${Math.max(0, Math.ceil(guestTune.giveUp - session.sinceHost))}`);
  if (nowShowing) return;
  const view = session.getView();
  if (!view) return;
  drawScene(view, clock, seconds);
  drawHud(view, seconds);
}

press("boonRow", () => { readingBoons = !readingBoons; });
press("contractBadge", () => { const view = session.getView(); if (view && view.contract) toast(contractWords(view.contract)); });
press("practiceButton", playPractice);
press("leaveButton", () => { const friends = session.seats.length > 1, town = session.phase === "camp"; if (session.practice || (town && !friends) || window.confirm(session.isHost && friends ? "You are the host. If you leave, the game ends for everybody. Leave?" : town ? "Leave the party?" : "Leave this adventure?")) leaveSession(); });
window.addEventListener("pointerdown", wakeSpeaker);
window.addEventListener("pagehide", () => { if (session && session.isHost) session.sendRewards(); });

for (let slot = 0; slot < mostPlayers; slot++) {
  const card = document.createElement("div");
  card.id = "card" + slot;
  card.className = "card";
  card.hidden = true;
  card.style.setProperty("--slot", slotColors[slot]);
  $("party").append(card);
}
saved = readSave();
useOptions();
fitScreen();
loadArt().then(() => { showHome(); startFromLink(); requestAnimationFrame(loop); });
