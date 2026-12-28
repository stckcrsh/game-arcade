// ===== MAIN: the loop that ties everything together =====
let session = null, clock = 0, lastFrame = 0, screenLock = null;

function playPractice() {
  session = createHost({ person: personOf(myHero()), dungeon: "yard" });
  session.listeners.push(hearSession);
  session.start();
  enterMatch();
}
function enterMatch() {
  clearEffects();
  camera.ready = false;
  letGoOfEverything();
  showScreen("");
  keepScreenOn();
}
function hearSession(item) {
  if (!item.news) return;
  const view = session.getView();
  showNews(item, view);
  soundNews(item, session.mySlot);
}
function leaveMatch() {
  if (session) session.leave();
  session = null;
  letScreenSleep();
  showHome();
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
  if (nowShowing) Object.assign(session.input, { x: 0, y: 0, attack: false, help: false }); // a menu is open
  session.update(seconds);
  moveEffects(seconds);
  const view = session && session.getView();
  if (!view || nowShowing) return;
  drawScene(view, clock, seconds);
  drawHud(view, seconds);
}

press("practiceButton", playPractice);
press("leaveButton", leaveMatch);
window.addEventListener("pointerdown", wakeSpeaker);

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
showHome();
requestAnimationFrame(loop);
