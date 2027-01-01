// ===== BAKE WITH A FRIEND: online play with Trystero =====
// Two computers join the same room code. One is the "host": its bakery is the one you
// both play in, and it runs everything (ovens, customers, helpers, coins).
// It sends a "snapshot" (the bakery squashed into numbers) to the friend many times a second.
// The friend (the "guest") only sends where their elf is and what they want to buy.
// Only game moves are sent: no names, no chat.
const sendsPerSecond = 15;
const customerKindList = ["snowman", "penguin", "kid", "reindeer", "santa", "grownup", "cat"]; // new kinds go at the end

// Round numbers so messages stay small.
function round1(n) { return Math.round(n * 10) / 10; }
function round2(n) { return Math.round(n * 100) / 100; }

const online = {
  room: null,
  mode: "solo",   // "solo" (no room), "host" (your bakery) or "guest" (your friend's bakery)
  code: "",
  locked: false,  // true when a password is used
  myId: "",
  friendId: "",
  ping: "-",
  snapsThisSecond: 0,
  snapsPerSecond: 0,
  friendElf: null, // the host's copy of the guest's elf (it can carry and sell cookies)
  otherElf: null,  // the other player's elf, for drawing
  sales: [],       // recent sales, so the friend can see "+5" pop up too
  saleNumber: 0,
  lastSaleSeen: 0,
  lastShape: "",   // how many sections/ovens/helpers, to notice when something is bought
  sendSnapshot: null, sendMove: null, sendCommandAction: null,

  async join(code, password) {
    this.code = code;
    // identity "none" gives every tab its own player, so two tabs on one computer can test it.
    const settings = { appId: "game-workshop/jingle-bakery", identity: "none", maxUsers: 2 };
    if (password) settings.password = password; // only players with the same password find the room
    this.locked = Boolean(password);
    this.room = window.joinRoom(settings, "room-" + code);
    this.myId = (await this.room.getSelf()).peerId;

    const snapshot = this.room.makeAction("snap");
    const move = this.room.makeAction("move");
    const command = this.room.makeAction("cmd");
    this.sendSnapshot = snapshot.send;
    this.sendMove = move.send;
    this.sendCommandAction = command.send;
    snapshot.onMessage((data) => this.receiveSnapshot(data));
    move.onMessage((data) => this.receiveMove(data));
    command.onMessage((data) => { if (this.mode === "host") doCommand(data, this.friendElf || player); });

    this.room.onPeerJoin(({ peerId }) => this.friendJoined(peerId));
    this.room.onPeerLeave(() => this.friendLeft());
    this.room.onError((error) => {
      if (error.code === "room-full") showOnlineMessage("That room already has two bakers. Try another code.");
    });
    this.mode = "host"; // wait in your own bakery until a friend shows up
    showOnlineStatus();
  },

  async leave() {
    if (!this.room) return;
    const wasGuest = this.mode === "guest";
    await this.room.leave();
    this.room = null;
    this.mode = "solo";
    this.friendId = "";
    this.friendElf = null;
    this.otherElf = null;
    if (wasGuest) restoreOwnBakery();
    showOnlineStatus();
  },

  friendJoined(peerId) {
    this.friendId = peerId;
    // Both computers do the same comparison, so they always agree who is the host.
    if (this.myId < peerId) {
      this.mode = "host";
      this.friendElf = { x: player.x + 1.5, z: player.z, targetX: player.x + 1.5, targetZ: player.z, facing: 0, walkTime: 0, carrying: [], floor: player.floor };
      this.otherElf = this.friendElf;
      popUp("A friend joined! " + helperEmoji, player.x, 3.5, player.z);
    } else {
      saveGame(); // keep your own bakery safe before visiting your friend's
      this.mode = "guest";
      this.lastShape = "";
      this.lastSaleSeen = Infinity; // don't pop up old sales from before you came
      player.carrying = [];
      player.floor = 0; // start on your friend's ground floor
      player.x = 0;
      player.z = -1;
      this.otherElf = { x: 0, z: 0, targetX: 0, targetZ: 0, facing: 0, walkTime: 0, carrying: [], floor: 0 };
    }
    showOnlineStatus();
  },

  friendLeft() {
    const wasGuest = this.mode === "guest";
    this.friendId = "";
    this.friendElf = null;
    this.otherElf = null;
    this.mode = this.room ? "host" : "solo";
    if (wasGuest) restoreOwnBakery();
    showOnlineStatus();
  },

  sendCommand(command) {
    if (this.sendCommandAction) this.sendCommandAction(command);
  },

  // The host remembers each sale for a little while, so it goes into the next snapshots.
  noteSale(price, section) {
    if (this.mode !== "host" || !this.friendId) return;
    this.saleNumber += 1;
    this.sales.push([this.saleNumber, price, section]);
    if (this.sales.length > 12) this.sales.shift();
  },

  // ----- The host -----
  makeSnapshot() {
    const packCustomer = (c) => [c.id, customerKindList.indexOf(c.kind), kidCoats.indexOf(c.coat),
      round1(c.x), round1(c.z), round2(c.facing), c.cookie === null ? -1 : c.cookie, c.floor];
    return {
      co: coins, so: cookiesSold, k: cookiesKnown,
      fl: floors.map((f) => [f.kind, f.building]),
      de: decorOwned,
      se: counters.map((c) => [c.floor, c.cookie]),
      ov: ovens.map((o) => [o.section, o.readyCookie === null ? -1 : o.readyCookie, round1(o.bakeTimer)]),
      he: helpers.map((h) => [h.section, round1(h.x), round1(h.z), round2(h.facing), h.carrying.length ? h.carrying[0] : -1]),
      li: counters.map((c) => c.line.map(packCustomer)),
      gl: counters.map((c) => c.glass), // what is in each glass case
      le: leavingCustomers.map(packCustomer),
      me: [round1(player.x), round1(player.z), round2(player.facing), player.carrying, player.floor],
      fc: this.friendElf ? this.friendElf.carrying : [],
      sa: this.sales,
    };
  },

  receiveMove([x, z, facing, floor]) {
    if (this.mode !== "host" || !this.friendElf) return;
    this.friendElf.targetX = x;
    this.friendElf.targetZ = z;
    this.friendElf.facing = facing;
    if (this.friendElf.floor !== floor) { this.friendElf.x = x; this.friendElf.z = z; } // rode the elevator: jump there
    this.friendElf.floor = floor;
  },

  // The friend's elf glides toward where their computer says it is.
  moveFriendElf(seconds) {
    if (this.friendElf) glide(this.friendElf, seconds);
  },

  // ----- The guest -----
  receiveSnapshot(data) {
    if (this.mode !== "guest") return;
    this.snapsThisSecond += 1;
    coins = data.co;
    cookiesSold = data.so;
    decorOwned = data.de || [];

    // If the floors, sections, ovens or helpers changed, build them again to match.
    const shape = data.fl.join(",") + "|" + data.se.join(";") + "|" + data.ov.map((o) => o[0]).join(",") + "|" + data.he.map((h) => h[0]).join(",");
    if (shape !== this.lastShape) {
      if (this.lastShape) playBuySound(); // something was bought
      this.lastShape = shape;
      cookiesKnown = data.k;
      floors.length = 0;
      data.fl.forEach(([kind, building]) => addFloor(kind, building));
      if (!floors[player.floor]) player.floor = 0;
      counters.length = 0;
      for (const [floor, cookie] of data.se) addSection(floor, cookie);
      if (elevatorWasShown) fillElevatorPanel();
      if (doorWasShown) fillDoorPanel();
      ovens.length = 0;
      for (const [section] of data.ov) addOven(section);
      helpers.length = 0;
      for (const [section, x, z] of data.he) { addHelper(section); helpers[helpers.length - 1].x = x; helpers[helpers.length - 1].z = z; }
      if (!elvesPanel.hidden) fillElvesPanel();
    }
    data.ov.forEach(([section, ready, timer], i) => {
      ovens[i].readyCookie = ready === -1 ? null : ready;
      ovens[i].bakeTimer = timer;
    });
    data.he.forEach(([section, x, z, facing, carry], i) => {
      Object.assign(helpers[i], { targetX: x, targetZ: z, facing, carrying: carry === -1 ? [] : [carry] });
    });

    // Customers: keep the ones we already have (so they glide), add new ones.
    const known = {};
    for (const counter of counters) for (const c of counter.line) known[c.id] = c;
    for (const c of leavingCustomers) known[c.id] = c;
    const unpack = ([id, kind, coat, x, z, facing, cookie, floor]) => {
      const c = known[id] || { id, x, z, walkTime: 0 };
      return Object.assign(c, { targetX: x, targetZ: z, facing, floor, kind: customerKindList[kind], coat: kidCoats[coat] || kidCoats[0], cookie: cookie === -1 ? null : cookie, here: true });
    };
    data.li.forEach((line, i) => { if (counters[i]) counters[i].line = line.map(unpack); });
    (data.gl || []).forEach((glass, i) => { if (counters[i]) counters[i].glass = glass; });
    leavingCustomers.length = 0;
    leavingCustomers.push(...data.le.map(unpack));

    // The host's elf, and the cookies our elf is carrying (the host decides those).
    const [x, z, facing, carrying, floor] = data.me;
    if (this.otherElf.floor !== floor) Object.assign(this.otherElf, { x, z }); // rode the elevator: jump there
    Object.assign(this.otherElf, { targetX: x, targetZ: z, facing, carrying, floor });
    player.carrying = data.fc;

    // Pop up "+5" for new sales, with a jingle.
    for (const [number, price, section] of data.sa) {
      if (number > this.lastSaleSeen && counters[section] && counters[section].floor === player.floor) {
        popUp("+" + price, counters[section].x + (Math.random() - 0.5) * 2, 3, counters[section].z);
        playSaleSound();
      }
    }
    const newest = data.sa.length ? data.sa[data.sa.length - 1][0] : 0;
    this.lastSaleSeen = this.lastSaleSeen === Infinity ? newest : Math.max(this.lastSaleSeen, newest);
    refreshShop();
  },

  // Between snapshots, everything glides toward where the host said it is.
  smoothFromHost(seconds) {
    for (const helper of helpers) glide(helper, seconds);
    for (const counter of counters) counter.line.forEach((c) => glide(c, seconds));
    leavingCustomers.forEach((c) => glide(c, seconds));
    if (this.otherElf) glide(this.otherElf, seconds);
    for (const oven of ovens) if (oven.readyCookie === null) oven.bakeTimer += seconds; // keep the bars filling
  },
};

// Slide something a little toward its target spot, and make its legs walk if it moved.
function glide(thing, seconds) {
  if (thing.targetX === undefined) return;
  const blend = Math.min(1, seconds * 10);
  const dx = (thing.targetX - thing.x) * blend, dz = (thing.targetZ - thing.z) * blend;
  thing.x += dx;
  thing.z += dz;
  if (Math.hypot(dx, dz) > 0.002) thing.walkTime += seconds;
}

// After visiting a friend's bakery, load your own again from your save.
function restoreOwnBakery() {
  floors.length = 0;
  counters.length = 0;
  player.floor = 0;
  ovens.length = 0;
  helpers.length = 0;
  leavingCustomers.length = 0;
  smokePuffs.length = 0;
  player.carrying = [];
  loadGame();
  refreshShop();
  if (!elvesPanel.hidden) fillElvesPanel();
}

// Send snapshots (host) or our elf's spot (guest), many times a second.
setInterval(() => {
  if (!online.friendId) return;
  if (online.mode === "host") online.sendSnapshot(online.makeSnapshot());
  if (online.mode === "guest") online.sendMove([round1(player.x), round1(player.z), round2(player.facing), player.floor]);
}, 1000 / sendsPerSecond);

// Once a second: measure the ping (how long a message takes to get there and back).
setInterval(async () => {
  online.snapsPerSecond = online.snapsThisSecond;
  online.snapsThisSecond = 0;
  if (online.room && online.friendId) {
    try { online.ping = Math.round(await online.room.ping(online.friendId)) + " ms"; } catch (oops) { online.ping = "?"; }
  }
  showOnlineStatus();
}, 1000);

// ===== THE ONLINE PANEL =====
const onlinePanel = document.getElementById("onlinePanel");
const roomInput = document.getElementById("roomCode");

function randomRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

// A link like index.html?room=ABCD fills in the code for your friend.
const codeFromLink = new URLSearchParams(location.search).get("room");
roomInput.value = codeFromLink || randomRoomCode();
if (codeFromLink) onlinePanel.hidden = false;

function showOnlineMessage(text) {
  document.getElementById("onlineMessage").textContent = text;
}

function showOnlineStatus() {
  let text;
  if (window.trysteroStatus === "failed") text = "Online: couldn't load (no internet?). You can still bake by yourself!";
  else if (!window.trysteroStatus) text = "Online: loading…";
  else if (!online.room) text = "Online: ready. Not in a room.";
  else {
    const lock = online.locked ? " 🔒" : "";
    const friend = online.friendId ? "friend connected" : "waiting for a friend…";
    const who = online.mode === "guest" ? "you're in your friend's bakery" : "your bakery";
    const updates = online.mode === "guest" ? " · updates/sec: " + online.snapsPerSecond : "";
    text = "Room " + online.code + lock + " · " + friend + " · " + who + " · ping: " + online.ping + updates;
  }
  document.getElementById("onlineStatus").textContent = text;
  // A small line on the game screen too, while in a room.
  document.getElementById("netBadge").textContent = online.room ? "🌐 " + text : "";
  document.getElementById("joinButton").disabled = Boolean(online.room);
  document.getElementById("leaveButton").disabled = !online.room;
}

document.getElementById("onlineButton").addEventListener("click", (event) => {
  onlinePanel.hidden = !onlinePanel.hidden;
  event.target.blur();
});
document.getElementById("closeOnline").addEventListener("click", () => { onlinePanel.hidden = true; });

document.getElementById("joinButton").addEventListener("click", async () => {
  const code = roomInput.value.trim().toUpperCase();
  if (!code) { showOnlineMessage("Type a room code first."); return; }
  if (window.trysteroStatus !== "ready") {
    showOnlineMessage(window.trysteroStatus === "failed" ? "Online play needs the internet." : "Still loading, try again in a second.");
    return;
  }
  showOnlineMessage("Tell your friend the code: " + code);
  await online.join(code, document.getElementById("roomPassword").value);
});

document.getElementById("leaveButton").addEventListener("click", async () => {
  await online.leave();
  showOnlineMessage("You left the room.");
});

window.addEventListener("trystero-loaded", showOnlineStatus);
showOnlineStatus();
