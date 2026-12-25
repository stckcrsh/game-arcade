// ===== PLAY WITH FRIENDS: online play with Trystero =====
// One player is the host. The host's computer runs the whole game and sends everybody
// a "snapshot" (where everyone is) many times a second. Friends only send their buttons.
// No names and no chat.

const snapshotsPerSecond = 20;
const mostPlayers = playersPerTeam * 2;
const playerAnimals = ["🐯", "🐸", "🦊", "🐼", "🐵", "🐙", "🦁", "🐧", "🐨", "🐲"];
// Friends are dealt out one to each team: red, blue, red, blue...
const joinOrder = Array.from({ length: mostPlayers }, (_, k) => (k % 2) * playersPerTeam + Math.floor(k / 2));

const online = {
  room: null, code: "", locked: false, isHost: false, hostLeft: false,
  myId: "", hostId: "", hostStart: 0,
  peers: [],        // the other computers in the room
  phase: "lobby",   // lobby or play
  match: 0,         // goes up by 1 every time the host starts a game
  myMatch: 0,       // the last game I joined
  slots: [],        // who is each player on the court? "" means the computer
  pings: {}, updates: 0, updatesPerSecond: 0,
  sendRoom: null, sendSnap: null, sendButtons: null,

  async join(code, password, asHost) {
    // identity "none" gives every tab its own player, so two tabs on one computer can test it.
    const settings = { appId: "game-workshop/full-court", identity: "none", maxUsers: mostPlayers };
    if (password) settings.password = password; // only people with the same password find the room
    const room = window.joinRoom(settings, "room-" + code);
    Object.assign(this, {
      room, code, isHost: asHost, locked: Boolean(password), hostLeft: false, myId: "", hostId: "", hostStart: performance.now(),
      peers: [], phase: "lobby", match: 0, myMatch: 0, slots: [], pings: {}, updates: 0,
    });
    const roomNews = room.makeAction("room"), snaps = room.makeAction("snap"), buttons = room.makeAction("buttons");
    this.sendRoom = roomNews.send;
    this.sendSnap = snaps.send;
    this.sendButtons = buttons.send;
    const still = () => this.room === room; // ignore late messages after leaving
    roomNews.onMessage((data, from) => { if (still()) this.hearRoom(data, from.peerId); });
    snaps.onMessage((data, from) => { if (still() && from.peerId === this.hostId) this.hearSnapshot(data); });
    buttons.onMessage((data, from) => { if (still()) this.hearButtons(data, from.peerId); });
    room.onPeerJoin(({ peerId }) => {
      if (!still()) return;
      if (!this.peers.includes(peerId)) this.peers.push(peerId);
      this.updateSlots();
    });
    room.onPeerLeave(({ peerId }) => {
      if (!still()) return;
      this.peers = this.peers.filter((id) => id !== peerId);
      if (peerId === this.hostId) { this.hostLeft = true; if (isPlaying()) mode = "lobby"; }
      this.updateSlots();
    });
    room.onError((error) => {
      if (error.code === "room-full") this.leave("That room is full. It already has " + mostPlayers + " players.");
    });
    mode = "lobby";
    showOnlineStatus();
    const self = await room.getSelf();
    if (this.room !== room) return; // you left while it was still connecting
    this.myId = self.peerId;
    if (asHost) this.hostId = this.myId;
    this.updateSlots();
  },

  async leave(reason = "") {
    const oldRoom = this.room;
    if (!oldRoom) return;
    if (document.activeElement) document.activeElement.blur();
    Object.assign(this, { room: null, slots: [], hostLeft: false });
    mode = "title";
    showOnlineStatus();
    showOnlineNote(reason);
    await oldRoom.leave();
  },

  isHere(id) { return id === this.myId || this.peers.includes(id); },
  animalFor(i) { return playerAnimals[i] || "🏀"; },
  tagFor(i) { return this.room && this.slots[i] ? this.animalFor(i) : ""; },

  // ----- The host decides who is which player -----
  updateSlots() {
    if (this.isHost && this.myId) {
      const slots = Array.from({ length: mostPlayers }, (_, i) => (this.isHere(this.slots[i]) ? this.slots[i] : ""));
      for (const id of [this.myId, ...this.peers]) {
        if (slots.includes(id)) continue;
        const open = joinOrder.find((i) => !slots[i]);
        if (open !== undefined) slots[open] = id;
      }
      this.slots = slots;
      if (isPlaying()) this.updateHumans();
      this.shareRoom();
    }
    showOnlineStatus();
  },
  // The computer takes over for anybody who leaves. New friends can hop in mid-game.
  updateHumans() {
    this.slots.forEach((id, i) => {
      if (!id) delete humans[i];
      else if (!humans[i] || humans[i].id !== id) { addHuman(i); humans[i].id = id; }
    });
  },
  hostAge() { return Math.round((performance.now() - this.hostStart) / 1000); },
  shareRoom() {
    if (!this.room || !this.isHost || !this.myId || !this.peers.length) return;
    this.sendRoom({ phase: this.phase, match: this.match, slots: this.slots, age: this.hostAge() });
  },

  // What Space or a tap does in the lobby and at the end.
  press() {
    if (this.hostLeft) { this.leave("The host left, so the room closed."); return; }
    if (!this.isHost || !this.myId) return;
    if (mode === "lobby") {
      this.phase = "play";
      this.match++;
      startGame();
      this.updateHumans();
      this.enterMatch();
      this.shareRoom();
    } else if (mode === "over") {
      this.phase = "lobby";
      mode = "lobby";
      this.updateSlots();
    }
  },
  enterMatch() {
    this.myMatch = this.match;
    myPlayer = this.slots.indexOf(this.myId);
    resetMyInput();
  },

  // ----- Everyone else listens to the host -----
  hearRoom(data, from) {
    if (!data || !Array.isArray(data.slots)) return;
    if (this.isHost) { // two hosts picked the same code, so the newer one has to pick again
      const mine = this.hostAge(), theirs = Number(data.age) || 0;
      if (mine < theirs || (mine === theirs && this.myId > from)) this.leave("Somebody is already hosting that code. Pick a different one!");
      return;
    }
    if (this.hostId && this.hostId !== from) return; // only listen to our own host
    this.hostId = from;
    this.phase = data.phase === "play" ? "play" : "lobby";
    this.match = Number(data.match) || 0;
    this.slots = Array.from({ length: mostPlayers }, (_, i) => (typeof data.slots[i] === "string" ? data.slots[i] : ""));
    if (this.phase === "play" && this.myMatch !== this.match && this.slots.includes(this.myId)) {
      setUpCourt();
      seenNews = -1;
      mode = "play";
      this.enterMatch();
    }
    if (this.phase === "lobby") mode = "lobby";
    showOnlineStatus();
  },

  // ----- Snapshots: small lists of rounded numbers -----
  shareSnapshot() {
    if (!this.room || !this.isHost || !this.peers.length || this.phase !== "play") return;
    const short = (number) => Math.round(number * 100) / 100;
    this.sendSnap({
      match: this.match, mode, time: short(timeLeft), overtime: overtime ? 1 : 0, score, offense,
      players: players.map((p) => [short(p.x), short(p.z), short(p.face), p.charging ? 1 : 0, short(p.hop)]),
      ball: [short(ball.x), short(ball.y), short(ball.z)], holder: ball.holder, state: ball.state,
      news: [news.count, news.kind, news.team, news.points],
    });
  },
  hearSnapshot(data) {
    if (this.isHost || !data || data.match !== this.myMatch || this.phase !== "play") return;
    if (!["play", "basket", "over"].includes(data.mode) || !Array.isArray(data.players) || data.players.length !== players.length) return;
    this.updates++;
    mode = data.mode;
    timeLeft = data.time;
    overtime = Boolean(data.overtime);
    score = [Number(data.score[0]), Number(data.score[1])];
    offense = data.offense === 1 ? 1 : 0;
    data.players.forEach(([x, z, face, charging, hop], i) => {
      Object.assign(players[i], { wantX: x, wantZ: z, wantFace: face, charging: charging === 1, hop });
    });
    ball.want = data.ball;
    ball.holder = data.holder;
    ball.state = data.state;
    const [count, kind, team, points] = data.news;
    news = { count, kind, team: team === 1 ? 1 : 0, points: Number(points) };
  },
  // Snapshots arrive in jumps, so slide everything toward the newest one.
  smoothGuest(seconds) {
    if (!isPlaying()) return;
    gameClock += seconds;
    const slide = Math.min(1, seconds * 16);
    for (const p of players) {
      if (p.wantX === undefined) continue;
      p.x += (p.wantX - p.x) * slide;
      p.z += (p.wantZ - p.z) * slide;
      const turn = p.wantFace - p.face;
      p.face += Math.atan2(Math.sin(turn), Math.cos(turn)) * slide; // turn the short way around
    }
    if (ball.state === "held") placeHeldBall();
    else if (ball.want) {
      ball.x += (ball.want[0] - ball.x) * slide;
      ball.y += (ball.want[1] - ball.y) * slide;
      ball.z += (ball.want[2] - ball.z) * slide;
    }
  },

  // ----- Buttons -----
  shareButtons() {
    if (!this.room || !isPlaying()) return;
    const me = myInput;
    if (this.isHost) { if (humans[myPlayer]) humans[myPlayer].input = me; return; }
    const short = (number) => Math.round(number * 100) / 100;
    this.sendButtons([this.myMatch, short(me.x), short(me.z), me.run ? 1 : 0, me.hold ? 1 : 0, me.passes, me.shots, me.good ? 1 : 0]);
  },
  hearButtons(data, from) {
    if (!this.isHost || !Array.isArray(data) || !data.every((n) => Number.isFinite(n)) || data[0] !== this.match) return;
    const human = humans[this.slots.indexOf(from)];
    if (!human) return;
    const [, x, z, run, hold, passes, shots, good] = data;
    human.input = { x, z, run: run === 1, hold: hold === 1, passes, shots, good: good === 1 };
  },
};

// ===== THE PART UNDER THE GAME =====
const codeBox = document.getElementById("roomCode");
const passwordBox = document.getElementById("roomPassword");
let onlineNote = ""; // also shown on the first screen
function showOnlineNote(text) { onlineNote = text; document.getElementById("onlineNote").textContent = text; }

function makeRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

async function goOnline(asHost) {
  if (document.activeElement) document.activeElement.blur(); // so Space plays the game, not the button
  if (online.room) return;
  if (window.trysteroStatus !== "ready") {
    showOnlineNote(window.trysteroStatus === "failed" ? "Playing with friends needs the internet." : "Still loading. Try again in a second.");
    return;
  }
  const typed = codeBox.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  const code = typed || (asHost ? makeRoomCode() : "");
  if (code.length < 3) { showOnlineNote("Type the room code first. It needs 3 letters or more."); return; }
  codeBox.value = code;
  showOnlineNote("");
  document.getElementById("stage").scrollIntoView({ block: "center" });
  try {
    await online.join(code, passwordBox.value, asHost);
  } catch (error) {
    console.error(error);
    online.leave();
    showOnlineNote("That didn't work. Try again!");
  }
}
document.getElementById("hostButton").addEventListener("click", () => goOnline(true));
document.getElementById("joinButton").addEventListener("click", () => goOnline(false));
document.getElementById("leaveButton").addEventListener("click", (event) => { event.target.blur(); online.leave(); });
// A link like index.html?room=ABCD fills in the code.
codeBox.value = (new URLSearchParams(location.search).get("room") || "").slice(0, 8);

function showOnlineStatus() {
  const inRoom = Boolean(online.room);
  document.getElementById("joinRow").hidden = inRoom;
  document.getElementById("leaveButton").hidden = !inRoom;
  let text = "Online: loading...";
  if (window.trysteroStatus === "failed") text = "Online: couldn't load (no internet?). You can still play the computer!";
  if (window.trysteroStatus === "ready") text = "Online: ready";
  if (inRoom) {
    const pings = online.peers.map((id) => online.pings[id]).filter((ping) => Number.isFinite(ping));
    text = "Room " + online.code + " · you are " + (online.isHost ? "the host (keep this tab open!)" : "a guest") +
      " · connected to " + online.peers.length + " · slowest ping: " + (pings.length ? Math.max(...pings) + " ms" : "-") +
      (online.isHost ? "" : " · updates each second: " + online.updatesPerSecond);
  }
  document.getElementById("netStatus").textContent = text;
}

// Every second, repeat the room news in case somebody missed it, and check the pings.
setInterval(() => {
  online.updatesPerSecond = online.updates;
  online.updates = 0;
  const room = online.room;
  if (!room) return;
  online.shareRoom();
  for (const id of online.peers) {
    room.ping(id).then((ping) => { online.pings[id] = Math.round(ping); }).catch(() => { delete online.pings[id]; });
  }
  showOnlineStatus();
}, 1000);
setInterval(() => { online.shareSnapshot(); online.shareButtons(); }, 1000 / snapshotsPerSecond);
window.addEventListener("trystero-loaded", showOnlineStatus);
showOnlineStatus();
