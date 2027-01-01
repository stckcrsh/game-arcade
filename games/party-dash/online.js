// ===== ONLINE PLAY with Trystero =====
// Each device is one player. The "host" runs the real game and sends a
// "snapshot" (the whole board, squashed into numbers) to everyone many times
// a second. Guests only send button presses. Only game moves are sent:
// no names, no chat.

// ===== ONLINE SETTINGS =====
const snapshotsPerSecond = 15;
const autoPlaySeconds = 1.2; // if someone leaves, the game presses A for them this often

const net = {
  room: null,
  roomCode: "",
  locked: false,      // true if there's a password
  myId: "",
  peers: [],          // the other devices in the room right now
  isHost: false,
  slotPeers: [],      // which device is player 1, 2, 3, 4 (set when the game starts)
  mySlot: -1,         // which player I am (-1 = just watching)
  remote: {},         // button presses from guests, waiting for the host to use them
  pings: {},
  updates: 0,
  updatesPerSecond: 0,
  autoTimer: 0,
  sendSnap: null,
  sendPress: null,

  async join(code, password) {
    this.roomCode = code;
    // identity "none" gives every tab its own player, so two tabs on one computer can test.
    const settings = { appId: "game-workshop/party-dash", identity: "none", maxUsers: 4 };
    // A password scrambles the "where are you?" messages, so only players
    // who know it can find this room. Blank means no password.
    if (password) settings.password = password;
    this.locked = Boolean(password);
    this.room = window.joinRoom(settings, "room-" + code);
    this.myId = (await this.room.getSelf()).peerId;

    const snap = this.room.makeAction("snap");
    const press = this.room.makeAction("press");
    this.sendSnap = snap.send;
    this.sendPress = press.send;
    snap.onMessage((data) => this.receiveSnapshot(data));
    press.onMessage((data, from) => {
      // Add up presses until the host's next frame uses them.
      const old = this.remote[from.peerId] || [0, 0, 0, 0];
      this.remote[from.peerId] = old.map((n, i) => n || data[i]);
    });

    this.room.onPeerJoin(({ peerId }) => {
      if (!this.peers.includes(peerId)) this.peers.push(peerId);
      this.pickHost();
    });
    this.room.onPeerLeave(({ peerId }) => {
      this.peers = this.peers.filter((p) => p !== peerId);
      this.pickHost();
    });
    this.room.onError((error) => {
      if (error.code === "room-full") onlineMessage("That room already has 4 players. Try another code.");
    });

    this.pickHost();
    state = "lobby";
  },

  // Everyone compares ids the same way, so they always agree on who's host.
  pickHost() {
    this.isHost = this.peers.every((p) => this.myId < p);
    this.mySlot = this.slotPeers.indexOf(this.myId);
  },

  // Who is in the room, sorted so every device lists them the same way.
  everyone() {
    return [this.myId, ...this.peers].sort();
  },

  isHere(peerId) {
    return peerId === this.myId || this.peers.includes(peerId);
  },

  makeSnapshot() {
    const round2 = (n) => Math.round(n * 100) / 100;
    return {
      s: state, sl: this.slotPeers, t: turn, r: round, st: starSpaces, d: diceNumber,
      k: stepsLeft, c: choice, ti: round2(timer), m: message,
      p: players.map((p) => [p.space, p.coins, p.stars, p.from === undefined ? -1 : p.from, round2(p.hop), p.character, p.locked ? 1 : 0]),
      mi: mini ? [miniGameList.indexOf(mini.game), mini.phase, round2(mini.time), mini.scores.map(round2),
        mini.done, mini.notes, mini.prizes, mini.data] : 0, // data = each mini-game's own things
    };
  },

  receiveSnapshot(data) {
    if (this.isHost) return;
    this.updates++;
    state = data.s;
    this.slotPeers = data.sl;
    this.mySlot = data.sl.indexOf(this.myId);
    turn = data.t; round = data.r; starSpaces = data.st; diceNumber = data.d;
    stepsLeft = data.k; choice = data.c; timer = data.ti; message = data.m;
    players = data.p.map(([space, coins, stars, from, hop, character, locked]) =>
      ({ space, coins, stars, from: from < 0 ? undefined : from, hop, character, locked: Boolean(locked) }));
    playerCount = players.length || playerCount;
    if (data.mi) {
      const [g, phase, time, scores, done, notes, prizes, miniData] = data.mi;
      mini = { game: miniGameList[g], phase, time, scores, done, notes, prizes, data: miniData };
    } else {
      mini = null;
    }
  },
};

// The host uses this to turn everyone's buttons into one list, one per player.
// A guest sends its presses to the host and gets back null (it doesn't run the rules).
function onlinePresses(localPads, seconds) {
  const any = (name) => localPads.some((p) => p && p[name]);
  // On the choosing screens a tap means "this card", so it isn't an A press.
  const cards = ["pick", "choosing", "buying"].includes(state);
  const picked = cards ? localPick() : -1;
  const letterKey = [...keysPressed].some((k) => k.length === 1 && !(cards && k >= "0" && k <= "9"));
  const mine = {
    A: any("A") || keysPressed.has("Enter") || letterKey || (!cards && taps.length > 0),
    left: any("left") || keysPressed.has("ArrowLeft") || keysPressed.has("ArrowUp"),
    right: any("right") || keysPressed.has("ArrowRight") || keysPressed.has("ArrowDown"),
    pick: picked + 1, // 0 = no card, 1 = the first card
  };
  keysPressed.clear(); // so the keyboard and taps only count for this device's player
  taps = [];

  if (!net.isHost) {
    if (mine.A || mine.left || mine.right || mine.pick) net.sendPress([mine.A ? 1 : 0, mine.left ? 1 : 0, mine.right ? 1 : 0, mine.pick]);
    return null;
  }
  // In the lobby there are no players yet, so the host's presses go in spot 0.
  if (state === "lobby") return [mine];

  const all = [];
  if (net.mySlot >= 0) all[net.mySlot] = mine;
  for (const peerId in net.remote) {
    const slot = net.slotPeers.indexOf(peerId);
    const [A, left, right, pick] = net.remote[peerId];
    if (slot >= 0) all[slot] = { A: Boolean(A), left: Boolean(left), right: Boolean(right), pick };
  }
  net.remote = {};
  // Anyone who left gets their A button pressed for them, so the game keeps going.
  net.autoTimer += seconds;
  if (net.autoTimer > autoPlaySeconds) {
    net.autoTimer = 0;
    net.slotPeers.forEach((peerId, slot) => { if (!net.isHere(peerId)) all[slot] = { A: true }; });
  }
  return all;
}

// The host starts the game with everyone in the room.
function startOnlineGame() {
  net.slotPeers = net.everyone().slice(0, 4);
  net.mySlot = net.slotPeers.indexOf(net.myId);
  playerCount = net.slotPeers.length;
  startGame();
}

// A guest moves things smoothly between snapshots.
function guestSmooth(seconds) {
  timer += seconds;
  if (state === "moving" && players[turn]) players[turn].hop = Math.min(1, players[turn].hop + seconds / hopTime);
  if (state === "rolling") diceNumber = 1 + (Math.floor(timer * 15) % diceSides);
  if (mini) mini.time += seconds;
}

// The lobby: wait for friends, then the host presses A to start.
function drawLobby() {
  const now = performance.now() / 1000;
  drawPartyBackground("#1c4a8c", "#0a1a3a", now);
  bigText("🌐 Room " + net.roomCode + (net.locked ? " 🔒" : ""), canvas.width / 2, 95 + Math.sin(now * 2) * 5, 60, "#ffd24a");
  pen.fillStyle = "white";
  pen.font = "20px sans-serif";
  pen.fillText("Friends type the same room code on their own device to join.", canvas.width / 2, 160);

  // A spot for each of the 4 players. Empty spots wait with "...".
  const people = net.everyone().slice(0, 4);
  for (let i = 0; i < 4; i++) {
    const x = canvas.width / 2 + (i - 1.5) * 190, here = i < people.length;
    roundBox(x - 80, 200, 160, 200, 18, here ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.25)", here ? playerColors[i] : "rgba(255,255,255,0.2)", 4);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    if (here) {
      const hop = Math.abs(Math.sin(now * 3 + i)) * 16;
      pen.font = "70px serif";
      pen.fillText(emojiOf(i), x, 285 - hop);
      pen.font = "bold 18px sans-serif";
      pen.fillStyle = "white";
      pen.fillText("Player " + (i + 1), x, 350);
      if (people[i] === net.myId) bigText("You!", x, 380, 20, "#7dff9a");
      if (i === 0) { pen.font = "15px sans-serif"; pen.fillText("🎮 host", x, 222); }
    } else {
      pen.font = "bold 40px sans-serif";
      pen.fillStyle = "rgba(255,255,255,0.4)";
      pen.fillText(".".repeat(1 + Math.floor(now * 2 + i) % 3), x, 290);
    }
  }
  let text = "Waiting for friends to join...";
  if (people.length >= 2) text = net.isHost ? "Press A (or tap) to start!" : "Waiting for the host to start...";
  if (Math.floor(now * 2) % 2 === 0 || people.length < 2) bigText(text, canvas.width / 2, 460, 30, "#ffffff");
  pen.fillStyle = "rgba(255,255,255,0.8)";
  pen.font = "17px sans-serif";
  pen.fillText("Only play online with people you know.", canvas.width / 2, 545);
}

// ===== THE ONLINE BAR under the game =====
const roomInput = document.getElementById("roomCode");

function randomRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}
// A link like index.html?room=ABCD fills in the code for your friend.
roomInput.value = new URLSearchParams(location.search).get("room") || randomRoomCode();

function onlineMessage(text) {
  document.getElementById("netStatus").textContent = text;
}

document.getElementById("joinButton").addEventListener("click", async () => {
  const code = roomInput.value.trim().toUpperCase();
  if (!code) return onlineMessage("Type a room code first.");
  if (window.trysteroStatus !== "ready") {
    return onlineMessage(window.trysteroStatus === "failed" ? "Online play needs the internet." : "Still loading, try again in a second.");
  }
  if (net.room) return onlineMessage("Already in room " + net.roomCode + ". Refresh the page to change rooms.");
  document.getElementById("joinButton").blur(); // so Space doesn't press the button again
  await net.join(code, document.getElementById("roomPassword").value);
});

// Every second: send pings and update the status line.
setInterval(async () => {
  net.updatesPerSecond = net.updates;
  net.updates = 0;
  if (net.room) {
    for (const peerId of net.peers) {
      try { net.pings[peerId] = Math.round(await net.room.ping(peerId)); } catch { net.pings[peerId] = "?"; }
    }
  }
  showNetStatus();
}, 1000);

function showNetStatus() {
  if (window.trysteroStatus === "failed") return onlineMessage("Online: couldn't load Trystero (no internet?)");
  if (!window.trysteroStatus) return onlineMessage("Online: loading…");
  if (!net.room) return onlineMessage("Online: ready. Pick a code and press Join.");
  const who = net.mySlot >= 0 ? "you are " + emojiOf(net.mySlot) : state === "lobby" ? "in the lobby" : "watching";
  const pings = net.peers.map((p) => net.pings[p] === undefined ? "-" : net.pings[p] + " ms").join(", ");
  const role = net.isHost ? "host" : "guest · updates/sec: " + net.updatesPerSecond;
  onlineMessage("Room " + net.roomCode + (net.locked ? " 🔒" : "") + " · " + (net.peers.length + 1) +
    " here · " + who + " · " + role + " · ping: " + (pings || "-"));
}
window.addEventListener("trystero-loaded", showNetStatus);

// The host sends a snapshot many times a second.
setInterval(() => {
  if (net.room && net.isHost && net.peers.length) net.sendSnap(net.makeSnapshot());
}, 1000 / snapshotsPerSecond);

// Every game file is loaded now, so start the game loop (it lives in game.js).
requestAnimationFrame(gameLoop);
