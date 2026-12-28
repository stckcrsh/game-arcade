// ===== MAIN: starts games and runs the loop =====
let session = null; // the host or guest we're using right now
const roomInfo = { code: "", secret: "", ping: null, sending: false };
let place = "title"; // title, friends or game

// ----- Starting and leaving -----
function listenToNews() {
  session.listeners.push((news) => {
    const view = session.getView();
    const me = view && view.fighters.find((f) => f.seat === view.mySeat && view.mySeat >= 0);
    if (newsSounds[news.type]) newsSounds[news.type](news);
    if (news.type === "Equipped" && me && me.id === news.who) explainGear(news.gear);
    if (newsEffects[news.type]) newsEffects[news.type](news, Boolean(me && me.id === news.who));
  });
}
function startOffline(modeId, robots) {
  session = createHost({ look: myLook, robots, modeId, offline: true });
  session.attach(openNothing());
  listenToNews();
  place = "game";
}

function trysteroReady(noteId) {
  if (window.trysteroStatus === "ready") return true;
  el(noteId).textContent = window.trysteroStatus === "failed" ? "Playing with friends needs the internet. Robots work without it!" : "Still loading. Try again in a second.";
  return false;
}
function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
}
async function goOnline(asHost, code) {
  if (session || !trysteroReady("friendsNote")) return;
  if (!/^[A-Z]{4}$/.test(code)) { el("friendsNote").textContent = "A room code is 4 letters."; return; }
  const mine = asHost ? createHost({ look: myLook }) : createGuest({ look: myLook });
  session = mine;
  Object.assign(roomInfo, { code, secret: el("secretBox").value, ping: null });
  place = "game";
  listenToNews();
  keepScreenOn();
  try {
    const transport = await openTrystero(code, roomInfo.secret, {
      onMessage: (channel, data, from) => mine.onMessage(channel, data, from),
      onJoin: (id) => mine.onJoin(id),
      onLeave: (id) => mine.onLeave(id),
      onProblem: (problem) => hearProblem(mine, problem),
    });
    mine.attach(transport);
    if (!asHost && mine.connected) mine.sayHello();
  } catch (error) {
    console.error(error);
    mine.problem = "That didn't work. Leave and try again.";
    mine.phase = "lost";
  }
}
function hearProblem(mine, problem) {
  if (problem === "room-full" && !mine.isHost) mine.lose("That room is full. 4 phones is the most.");
  if (problem !== "peer-connect-failed") return;
  mine.problem = "A phone found this room, but the network wouldn't let it connect. Try putting everyone on the same Wi-Fi.";
}

// Joining the same room twice from one page can get stuck, so online games leave with a fresh page.
async function leave(note = "", joinAgain = false) {
  const old = session;
  if (!old) return;
  session = null;
  forgetScreens();
  clearEffects();
  if (old.offline) { place = "title"; return; }
  try {
    sessionStorage.setItem("wobble-note", note);
    if (!old.isHost) sessionStorage.setItem("wobble-code", roomInfo.code);
    if (joinAgain) sessionStorage.setItem("wobble-again", "yes");
  } catch (error) { /* only a message */ }
  const aSecond = new Promise((done) => setTimeout(done, 1000));
  try { await Promise.race([old.leave(), aSecond]); } catch (error) { console.error(error); }
  location.reload();
}

// Closing the page tells friends right away, so they don't wait for us.
window.addEventListener("pagehide", () => { if (session && !session.offline) session.leave(); });
window.addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); });

// A sleeping phone drops out, so ask the screen to stay on.
let wakeLock = null;
async function keepScreenOn() {
  try { wakeLock = await navigator.wakeLock.request("screen"); } catch (error) { /* not every phone can */ }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && session) keepScreenOn(); });

// ----- Buttons -----
el("friendsButton").addEventListener("click", () => { place = "friends"; el("friendsNote").textContent = ""; });
el("friendsBack").addEventListener("click", () => { place = "title"; });
el("robotsButton").addEventListener("click", () => startOffline("orb", 3));
el("learnButton").addEventListener("click", () => { startOffline("play", 1); session.start(); });
el("createButton").addEventListener("click", () => goOnline(true, makeCode()));
el("joinButton").addEventListener("click", () => goOnline(false, el("codeBox").value.trim().toUpperCase()));
el("codeBox").addEventListener("keydown", (event) => { if (event.key === "Enter") el("joinButton").click(); });
el("startButton").addEventListener("click", () => { if (session.isHost) session.start(); else session.setReady(!session.amReady()); });
el("againButton").addEventListener("click", () => { if (session.isHost) session.start(); else session.setReady(true); });
el("lobbyButton").addEventListener("click", () => session.backToLobby());
el("fewerRobots").addEventListener("click", () => session.setRobots(session.seats.filter((s) => s.robot).length - 1 - (modes[session.modeId].teams ? 1 : 0)));
el("moreRobots").addEventListener("click", () => session.setRobots(session.seats.filter((s) => s.robot).length + 1));
el("mixButton").addEventListener("click", () => session.mixTeams());
el("holdButton").addEventListener("click", () => session.setCharging(!session.charging));
for (const id of ["lobbyLeave", "resultLeave", "findingBack"]) el(id).addEventListener("click", () => leave());
el("retryButton").addEventListener("click", () => leave("", true));
el("clock").addEventListener("click", () => { el("numbers").hidden = !el("numbers").hidden; }); // tap the clock to see the speed numbers
el("quitButton").addEventListener("click", () => {
  if (session.offline || !session.isHost) { leave(); return; }
  if (confirm("Stop the match for everyone?")) session.backToLobby();
});
el("shareButton").addEventListener("click", async () => {
  const link = location.href.split(/[?#]/)[0] + "?room=" + roomInfo.code;
  try {
    if (navigator.share) await navigator.share({ title: "Wobble Arena", text: "Play Wobble Arena with me! Room " + roomInfo.code, url: link });
    else { await navigator.clipboard.writeText(link); el("shareButton").textContent = "Link copied!"; }
  } catch (error) { if (error.name !== "AbortError") el("lobbyNote").textContent = link; }
});
window.addEventListener("pointerdown", wakeSpeaker, true);
window.addEventListener("pointerup", wakeSpeaker, true);
window.addEventListener("keydown", wakeSpeaker, true);

onPress = (what) => {
  if (!session || session.phase !== "playing") return;
  const view = session.getView();
  if (what === "action" && view) session.myInput.saw = [Math.max(0, actionLabels.indexOf(view.label)), view.target];
  session.myInput[what]++;
  if (!session.isHost) session.pressed();
};

onLetGo = (byAccident) => {
  if (!session) return;
  const { myInput } = session;
  if (byAccident) myInput.canceled = myInput.action; else myInput.letGo = myInput.action;
  if (!session.isHost && session.phase === "playing") session.pressed();
};

// ----- Which screen should we see? -----
function updateScreen(view) {
  const playing = session && session.phase === "playing" && view;
  if (el("playing").hidden === Boolean(playing)) {
    el("playing").hidden = !playing;
    letGoOfEverything(); // also puts the joystick back in its corner
  }
  if (!session) { showScreen(place === "friends" ? "friendsScreen" : "titleScreen"); return; }
  if (playing) { showScreen(null); showHud(view, session); return; }
  if (session.phase === "over" && view) { showScreen("resultScreen"); showResult(session, view); return; }
  if (session.phase === "finding" || session.phase === "lost" || !session.transport) { showScreen("findingScreen"); showFinding(); return; }
  if (session.phase === "playing") { showScreen("findingScreen"); setText("findingTitle", "Getting ready..."); return; }
  showScreen("lobbyScreen");
  showLobby(session);
  setText("lobbyStatus", roomInfo.ping === null ? (session.people.length > 1 ? "connected" : "waiting for friends") : "connected · " + roomInfo.ping + " ms");
}
function showFinding() {
  const lost = session.phase === "lost";
  const slow = !lost && !session.isHost && session.findingFor > online.findRoomSeconds;
  setText("findingTitle", lost ? "Oh no!" : session.isHost ? "Making your room..." : "Looking for room " + roomInfo.code + "...");
  let note = session.problem;
  if (!note && slow) {
    note = session.connected ? "Someone is here, but nobody made this room. Ask your friend to press Make a room."
      : "Can't find it yet. Check the 4 letters and the secret word, and that your friend's screen is on.";
  }
  setText("findingNote", note);
  el("retryButton").hidden = !(lost || slow) || session.isHost;
  document.querySelector(".spinner").hidden = lost;
}

// ----- The loop -----
const speed = { frames: 0, since: performance.now(), fps: 0, slowest: 0, snapshots: 0, snapshotRate: 0 };
let lastTime = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.max(0, (now - lastTime) / 1000);
  lastTime = now;
  speed.frames++;
  speed.slowest = Math.max(speed.slowest, seconds * 1000);

  if (session) {
    Object.assign(session.myInput, readMove());
    session.update(seconds);
  }
  const view = session ? session.getView() : null;
  updateScreen(view);
  updateEffects(Math.min(seconds, 0.05));
  if (view) drawMatch(view, Math.min(seconds, 0.1));
  else drawTitleScene(Math.min(seconds, 0.1));
  if (place === "title" && !session) drawPortrait(el("lookPicture"), myLook, now / 1000);
}

// Behind the menus, robots play a match just for show.
let show = null;
function drawTitleScene(seconds) {
  if (!show || show.result) {
    const seats = [0, 1, 2, 3].map((i) => ({ robot: true, team: i % 2, look: { name: i, color: i, hat: i } }));
    show = createWorld({ mode: modes.orb, seats, seed: Math.floor(Math.random() * 1e9) });
    show.countdown = 0;
    show.seats = seats;
    show.brains = createRobots(show);
    show.extra = 0;
    camera.ready = false;
  }
  show.extra = Math.min(show.extra + seconds, 0.05);
  while (show.extra >= tickSeconds && !show.result) { show.extra -= tickSeconds; runRobots(show, show.brains); stepWorld(show); show.news = []; }
  drawMatch({
    arena: show.arena, mode: show.mode, charging: true, time: show.time, walls: show.walls, seats: show.seats, mySeat: -1,
    fighters: show.fighters, items: show.items, ...movesView(show), modeInfo: show.mode.getPublicState(show.api), target: 0,
  }, seconds);
}

// How the fighting is going, for tuning the game. Only the host's phone knows this.
function matchStats() {
  const { world, stats, seats } = session;
  return world ? "\n" + describeStats(stats, world, (f) => fighterNames[seats[f.seat].look.name]) : "";
}
setInterval(async () => {
  const now = performance.now();
  Object.assign(speed, { fps: Math.round(speed.frames * 1000 / (now - speed.since)), frames: 0, since: now });
  if (session && !session.offline && session.transport) {
    if (!session.isHost) { speed.snapshotRate = session.snapshotCount - speed.snapshots; speed.snapshots = session.snapshotCount; }
    const friend = session.isHost ? (session.people[1] || {}).id : session.hostId;
    if (friend) { try { roomInfo.ping = Math.round(await session.transport.ping(friend)); } catch (error) { roomInfo.ping = null; } }
  }
  if (session && !el("numbers").hidden) {
    setText("numbers", `${speed.fps} frames a second (slowest ${Math.round(speed.slowest)} ms)\nping ${roomInfo.ping === null ? "-" : roomInfo.ping + " ms"}` +
      (session.isHost ? "\nyou are the host" + matchStats() : `\n${speed.snapshotRate} updates a second\nguess was off by ${Math.round(Math.hypot(session.fixX, session.fixY))}`));
  }
  speed.slowest = 0;
}, 1000);

// ----- Opening the page -----
buildPickers();
showStick();
const invited = new URLSearchParams(location.search).get("room");
if (invited) { place = "friends"; el("codeBox").value = invited.toUpperCase().slice(0, 4); el("friendsNote").textContent = "You're invited! Press Join."; }
try { // messages from before the page refreshed
  const note = sessionStorage.getItem("wobble-note"), code = sessionStorage.getItem("wobble-code");
  if (code) { place = "friends"; el("codeBox").value = code; }
  if (note) el("friendsNote").textContent = note;
  if (sessionStorage.getItem("wobble-again")) {
    const again = () => goOnline(false, el("codeBox").value);
    if (window.trysteroStatus) again(); else window.addEventListener("trystero-loaded", again, { once: true });
  }
  for (const key of ["wobble-note", "wobble-code", "wobble-again"]) sessionStorage.removeItem(key);
} catch (error) { /* private window */ }
requestAnimationFrame(frame);
