// ===== PLAY WITH FRIENDS: online play with Trystero =====
// One player is the "host". They make a room code, and up to 10 players can be in the room.
// Everybody plays their OWN game at the same time, so a slow internet can't ruin your timing.
// The computers only tell each other the scores. No names, no chat.

// ===== ONLINE SETTINGS =====
const mostPlayers = 10; // counting the host
const playerAnimals = ["🐯", "🐸", "🦊", "🐼", "🐵", "🐙", "🦁", "🐧", "🐨", "🐲"];

const online = {
  room: null,
  code: "",
  locked: false, // true when there is a password
  isHost: false,
  hostLeft: false,
  myId: "",
  hostId: "",
  hostStart: 0, // when I started hosting
  peers: [], // the other computers in the room right now
  phase: "lobby", // "lobby" or "play"
  match: 0, // goes up by 1 every time the host starts a game
  myMatch: 0, // the last game I started playing
  players: [], // everyone's id in order: first is Player 1 (the host)
  scores: {}, // for each id: { match, runs, inning, theirs, done }
  pings: {},
  sendRoom: null,
  sendScore: null,

  async join(code, password, asHost) {
    // identity "none" gives every tab its own player, so tabs on one computer can test it.
    const settings = { appId: "game-workshop/home-run-hero", identity: "none", maxUsers: mostPlayers };
    if (password) settings.password = password; // only people with the same password find the room
    const room = window.joinRoom(settings, "room-" + code);
    Object.assign(this, {
      room, code, isHost: asHost, locked: Boolean(password), hostLeft: false, hostId: "", hostStart: performance.now(), peers: [],
      phase: "lobby", match: 0, myMatch: 0, players: [], scores: {}, pings: {},
    });
    const roomNews = room.makeAction("room");
    const scoreNews = room.makeAction("score");
    this.sendRoom = roomNews.send;
    this.sendScore = scoreNews.send;
    roomNews.onMessage((data, from) => this.hearRoom(data, from.peerId));
    scoreNews.onMessage((data, from) => this.hearScore(data, from.peerId));
    room.onPeerJoin(({ peerId }) => {
      if (!this.peers.includes(peerId)) this.peers.push(peerId);
      this.updateLobby();
      this.shareScore();
    });
    room.onPeerLeave(({ peerId }) => {
      this.peers = this.peers.filter((id) => id !== peerId);
      if (peerId === this.hostId) this.hostLeft = true;
      this.updateLobby();
    });
    room.onError((error) => {
      if (error.code === "room-full") this.leave("That room is full. It already has " + mostPlayers + " players.");
    });
    goToMenu();
    setMode("lobby");
    const self = await room.getSelf();
    if (this.room !== room) return; // you left while it was still connecting
    this.myId = self.peerId;
    if (asHost) this.hostId = this.myId;
    this.updateLobby();
  },

  async leave(reason) {
    const oldRoom = this.room;
    if (!oldRoom) return;
    this.room = null;
    this.players = [];
    goToMenu();
    showOnlineStatus();
    if (reason) showOnlineNote(reason);
    await oldRoom.leave();
  },

  // ----- The host is in charge of who is playing and when it starts -----
  updateLobby() {
    if (this.isHost && this.myId && this.phase === "lobby") {
      // Keep everyone in the same order, and add new players at the end.
      const stillHere = this.players.filter((id) => this.isHere(id));
      const newPlayers = [this.myId, ...this.peers].filter((id) => !stillHere.includes(id));
      this.players = [...stillHere, ...newPlayers].slice(0, mostPlayers);
    }
    this.shareRoom();
    showOnlineStatus();
  },
  shareRoom() {
    if (this.room && this.isHost && this.myId) this.sendRoom({ phase: this.phase, match: this.match, players: this.players, age: this.hostAge() });
  },
  hostAge() { return Math.round((performance.now() - this.hostStart) / 1000); },
  startMatch() {
    this.phase = "play";
    this.match++;
    this.shareRoom();
    this.playMatch();
  },
  backToLobby() {
    this.phase = "lobby";
    this.updateLobby();
    goToMenu();
    setMode("lobby");
  },

  // ----- Everyone else listens to the host -----
  hearRoom(data, from) {
    if (!data || !Array.isArray(data.players)) return;
    if (this.isHost) { // two hosts picked the same code, so the newer one has to pick again
      const mine = this.hostAge(), theirs = Number(data.age) || 0;
      if (mine < theirs || (mine === theirs && this.myId > from)) this.leave("Somebody is already hosting that code. Pick a different one!");
      return;
    }
    if (this.hostId && this.hostId !== from) return; // only listen to our own host
    this.hostId = from;
    this.phase = data.phase === "play" ? "play" : "lobby";
    this.match = Number(data.match) || 0;
    this.players = data.players.filter((id) => typeof id === "string").slice(0, mostPlayers);
    const amPlaying = this.players.includes(this.myId);
    if (this.phase === "play" && amPlaying && this.myMatch !== this.match) this.playMatch();
    if (this.phase === "lobby" && mode !== "lobby") { goToMenu(); setMode("lobby"); }
    showOnlineStatus();
  },

  playMatch() {
    this.myMatch = this.match;
    startGame();
    this.shareScore();
  },

  // ----- Scores -----
  myScore() {
    return { match: this.myMatch, runs: score, inning, theirs: theirTotal, done: mode === "fieldOver" };
  },
  shareScore() {
    if (!this.room || !this.myId || !this.myMatch) return;
    const mine = this.myScore();
    this.scores[this.myId] = mine;
    if (this.peers.length) this.sendScore([mine.match, mine.runs, mine.inning, mine.theirs, mine.done ? 1 : 0]);
    showLiveScores();
  },
  hearScore(data, from) {
    if (!Array.isArray(data) || !data.every((n) => Number.isFinite(n))) return;
    const [match, runs, theirInning, theirs, done] = data;
    this.scores[from] = { match, runs, inning: theirInning, theirs, done: Boolean(done) };
    showLiveScores();
  },

  isHere(id) { return id === this.myId || this.peers.includes(id); },

  // One row for each player, with the most runs first.
  standings() {
    const rows = this.players.map((id, i) => {
      const found = this.scores[id];
      const now = found && found.match === this.match ? found : { runs: 0, inning: 1, theirs: 0, done: false };
      return { ...now, id, number: i + 1, animal: playerAnimals[i], isMe: id === this.myId, here: this.isHere(id) };
    });
    // Same runs? Then whoever let the other team score less is ahead.
    return rows.sort((a, b) => b.runs - a.runs || a.theirs - b.theirs);
  },
  everyoneIsDone() {
    return this.standings().every((row) => row.done || !row.here);
  },

  // What Space or a tap does in the lobby and at the end.
  press() {
    if (this.hostLeft) this.leave("The host left, so the room closed.");
    else if (!this.isHost || !this.myId) return;
    else if (mode === "lobby") this.startMatch();
    else if (mode === "fieldOver" && this.everyoneIsDone()) this.backToLobby();
  },
};

// ===== WHAT YOU SEE ON THE GAME =====
function drawLobby() {
  panel("rgba(11, 29, 56, 0.94)", 60, 60, 680, 390);
  words("ROOM CODE", 400, 92, 20);
  words(online.code + (online.locked ? " 🔒" : ""), 400, 142, 50, "#ffe066");
  if (!online.players.length) {
    words("Looking for the host" + ".".repeat(1 + Math.floor(clock() * 2) % 3), 400, 240, 28);
    words("Check that the code is right. If there is a", 400, 290, 20);
    words("password, everybody has to type the same one.", 400, 316, 20);
    return;
  }
  words("Players: " + online.players.length + " of " + mostPlayers, 400, 176, 21);
  for (let i = 0; i < mostPlayers; i++) drawLobbySpot(i);
  let text = "Waiting for the host to start...";
  if (online.hostLeft) text = "The host left. Press Space or tap to go back";
  else if (online.isHost) text = "Press Space or tap to START!";
  else if (online.phase === "play") text = "A game is going on. You can play in the next one!";
  words(text, 400, 418, 25, "#80ffdb");
}
function drawLobbySpot(i) {
  const x = 144 + (i % 5) * 128, y = 236 + Math.floor(i / 5) * 92;
  const id = online.players[i];
  box(id ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.25)", x - 56, y - 42, 112, 82);
  if (!id) { words("...", x, y + 6, 24, "#6c7f9e"); return; }
  words(playerAnimals[i], x, y - 2 - Math.abs(Math.sin(clock() * 3 + i)) * 5, 32);
  let label = "Player " + (i + 1);
  if (id === online.myId) label = "YOU";
  words(label + (i === 0 ? " (host)" : ""), x, y + 30, 14, id === online.myId ? "#80ffdb" : "white");
}

function drawStandings() {
  const rows = online.standings();
  const finished = online.everyoneIsDone();
  const best = rows[0];
  const isTie = rows.length > 1 && rows[1].runs === best.runs && rows[1].theirs === best.theirs;
  let title = "You finished!";
  if (finished) title = isTie ? "IT'S A TIE!" : best.isMe ? "YOU WIN!" : best.animal + " PLAYER " + best.number + " WINS!";
  panel("rgba(11, 29, 56, 0.94)", 110, 55, 580, 400);
  words(title, 400, 102, 38, "#ffe066");
  rows.forEach((row, i) => {
    const y = 138 + i * 27, color = row.isMe ? "#80ffdb" : "white";
    words((i + 1) + ".  " + row.animal + " " + (row.isMe ? "YOU" : "Player " + row.number), 150, y, 19, color, "left");
    words(row.runs + (row.runs === 1 ? " run" : " runs"), 430, y, 19, color, "right");
    const status = row.done ? "finished" : row.here ? "inning " + row.inning : "left";
    words(status, 650, y, 17, color, "right");
  });
  let text = "Waiting for everyone to finish...";
  if (online.hostLeft) text = "The host left. Press Space or tap for the menu";
  else if (finished) text = online.isHost ? "Press Space or tap to go to the lobby" : "Waiting for the host...";
  words(text, 400, 438, 21, "#80ffdb");
}

// ===== WHAT YOU SEE UNDER THE GAME =====
const codeBox = document.getElementById("roomCode");
const passwordBox = document.getElementById("roomPassword");

function showOnlineNote(text) { document.getElementById("onlineNote").textContent = text; }

function makeRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}
function readRoomCode() { return codeBox.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); }

async function goOnline(asHost) {
  if (document.activeElement) document.activeElement.blur(); // so Space plays the game, not the button
  if (online.room) return;
  if (window.trysteroStatus !== "ready") {
    showOnlineNote(window.trysteroStatus === "failed" ? "Playing with friends needs the internet." : "Still loading. Try again in a second.");
    return;
  }
  const code = readRoomCode() || (asHost ? makeRoomCode() : "");
  if (code.length < 3) { showOnlineNote("Type the room code first. It needs 3 letters or more."); return; }
  codeBox.value = code;
  showOnlineNote("");
  try {
    await online.join(code, passwordBox.value, asHost);
  } catch (error) {
    console.error(error);
    online.leave("That didn't work. Try again!");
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
  if (window.trysteroStatus === "failed") text = "Online: couldn't load (no internet?). You can still play by yourself!";
  if (window.trysteroStatus === "ready") text = "Online: ready";
  if (inRoom) {
    const pings = online.peers.map((id) => online.pings[id]).filter((ping) => Number.isFinite(ping));
    const slowest = pings.length ? Math.max(...pings) + " ms" : "-";
    text = "Room " + online.code + " · you are " + (online.isHost ? "the host" : "a guest") +
      " · connected to " + online.peers.length + " · slowest ping: " + slowest;
  }
  document.getElementById("netStatus").textContent = text;
  showLiveScores();
}

// Little score cards for every player while you play.
function showLiveScores() {
  const list = document.getElementById("liveScores");
  list.textContent = "";
  if (!online.room || online.phase !== "play") return;
  for (const row of online.standings()) {
    const card = document.createElement("span");
    const status = row.done ? "done" : row.here ? "inning " + row.inning : "left";
    card.textContent = row.animal + " " + (row.isMe ? "You" : "P" + row.number) + ": " + row.runs + " (" + status + ")";
    if (row.isMe) card.className = "me";
    list.append(card);
  }
}

async function checkPings() {
  const room = online.room;
  if (!room) return;
  await Promise.all(online.peers.map(async (id) => {
    try { online.pings[id] = Math.round(await room.ping(id)); } catch { online.pings[id] = undefined; }
  }));
}
// Every second, tell everyone the news again in case somebody missed it.
setInterval(() => {
  if (!online.room) return;
  online.shareRoom();
  online.shareScore();
  checkPings();
  showOnlineStatus();
}, 1000);
window.addEventListener("trystero-loaded", showOnlineStatus);
showOnlineStatus();
