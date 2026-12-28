// ===== PLAY ON DIFFERENT DEVICES: online play with Trystero =====
// One player is the "host". Their device makes the room code and runs the rules.
// Everyone else's device sends only its moves (like a pick or an answer) to the host.
// The host sends back the "state": a small list of everything happening right now.
// No typed names or chat are ever sent. A character and a silly word travel as numbers.

// ===== ONLINE SETTINGS =====
const fewestOnline = 2; // how many people you need before the host can start
const levels = ["easy", "medium", "hard"];

const online = {
  room: null, code: "", locked: false, isHost: false,
  myId: "", hostId: "", hostStart: 0,
  peers: [], // the other devices connected to us
  state: null, // what is happening in the game (the host's copy is the real one)
  pickingLook: false, // true while you are choosing your character
  sentLook: false, // true after we told the host our saved character
  shownQuestion: "", // which question is on my screen now
  spinFor: "", // which turn I spun the wheel for
  hostDeadline: 0, soundFor: "",
  questionTimer: null, pingTimer: null, wakeLock: null,
  sendState: null, sendMove: null,
};

function newState() {
  return {
    phase: "lobby", // lobby, who, board, question, result, boss or end
    boss: false, // true from the boss's entrance until the game ends
    mode: modes.indexOf(mode), // which game mode, as a number
    game: 0, round: 1, rounds: 3, picker: 0,
    question: null, // { topic, level, times, kid: { index, order }, adult: { index, order } }
    left: 0, // milliseconds left to answer
    age: 0, // how long the host has been hosting
    players: [], // { id, animal, word, group, boss, score, streak, earned, cardsUsed, isQuick, here, answer }  answer: -1 = none yet, -2 = secret
  };
}

// ===== JOINING AND LEAVING =====
async function goOnline(asHost, code, password) {
  if (online.room) return;
  if (window.trysteroStatus !== "ready") {
    showNote(window.trysteroStatus === "failed"
      ? "Room codes need the internet. You can still share one screen!"
      : "Still loading. Try again in a second.");
    return;
  }
  if (!asHost && code.length !== 4) { showNote("Type the 4-letter room code first."); return; }

  // identity "none" lets two tabs on one computer be two players, which is great for testing.
  const settings = { appId: "game-workshop/family-trivia", identity: "none", maxUsers: mostPlayers };
  if (password) settings.password = password;
  let room;
  try {
    room = window.joinRoom(settings, "room-" + code);
  } catch (error) {
    console.error(error);
    showNote("That didn't work. Wait a second and try again.");
    return;
  }
  Object.assign(online, {
    room, code, isHost: asHost, locked: Boolean(password), myId: "", hostId: "",
    hostStart: performance.now(), peers: [], state: asHost ? newState() : null, shownQuestion: "",
    pickingLook: false, sentLook: false,
  });

  const stateNews = room.makeAction("state");
  const moveNews = room.makeAction("move");
  online.sendState = stateNews.send;
  online.sendMove = moveNews.send;
  stateNews.onMessage((data, from) => hearState(data, from.peerId));
  moveNews.onMessage((data, from) => { if (online.isHost) handleMove(from.peerId, data); });
  room.onPeerJoin(({ peerId }) => {
    if (!online.peers.includes(peerId)) online.peers.push(peerId);
    if (online.isHost) updatePlayers();
    updateStatus();
  });
  room.onPeerLeave(({ peerId }) => {
    online.peers = online.peers.filter((id) => id !== peerId);
    if (online.isHost) updatePlayers();
    else if (peerId === online.hostId) showHostLeft();
    updateStatus();
  });
  room.onError((error) => {
    if (error.code === "room-full") leaveRoom("That room is full. It already has " + mostPlayers + " players.");
  });

  online.pingTimer = setInterval(updateStatus, 3000);
  keepScreenOn();
  showLooking();
  setTimeout(() => {
    if (online.room === room && !online.state) showNote("Still looking? Press Leave, then Join to try again.");
  }, 15000);
  const self = await room.getSelf();
  if (online.room !== room) return; // you left while it was connecting
  online.myId = self.peerId;
  if (asHost) {
    online.hostId = online.myId;
    updatePlayers();
  }
}

async function leaveRoom(reason) {
  const oldRoom = online.room;
  if (!oldRoom) return;
  clearInterval(online.pingTimer);
  clearTimeout(online.questionTimer);
  if (online.wakeLock) online.wakeLock.release().catch(() => {});
  Object.assign(online, { room: null, state: null, wakeLock: null });
  // Joining the same room twice from one page sometimes gets stuck, so start with a fresh page.
  // sessionStorage remembers the message for this tab while the page reloads.
  try {
    sessionStorage.setItem("trivia-note", reason || "");
    if (!online.isHost) sessionStorage.setItem("trivia-code", online.code); // so you don't have to type it again
  } catch (error) { /* it's only a message */ }
  const waitASecond = new Promise((done) => setTimeout(done, 1000));
  try { await Promise.race([oldRoom.leave(), waitASecond]); } catch (error) { console.error(error); }
  location.reload();
}

// A sleeping phone drops out of the room, so ask the screen to stay on.
async function keepScreenOn() {
  try { online.wakeLock = await navigator.wakeLock.request("screen"); } catch (error) { /* Not every device can. */ }
}
document.addEventListener("visibilitychange", () => {
  if (online.room && document.visibilityState === "visible") keepScreenOn();
});

// ===== THE HOST RUNS THE RULES =====
function updatePlayers() {
  const state = online.state;
  if (!state || !online.myId) return;
  const isHere = (id) => id === online.myId || online.peers.includes(id);
  for (const player of state.players) player.here = isHere(player.id);
  // In the lobby, people who left lose their spot. During a game we keep it in case they come back.
  if (state.phase === "lobby") state.players = state.players.filter((player) => player.here);

  for (const id of [online.myId, ...online.peers]) {
    if (state.players.some((player) => player.id === id)) continue;
    const newcomer = { id, animal: 0, word: 0, group: "", boss: false, score: 0, streak: 0, earned: 0, cardsUsed: newCards(), isQuick: false, here: true, answer: -1 };
    if (state.players.length < mostPlayers) {
      newcomer.animal = characters.findIndex((_, i) => !state.players.some((player) => player.animal === i));
      state.players.push(newcomer);
    } else {
      const empty = state.players.findIndex((player) => !player.here);
      if (empty < 0) continue;
      newcomer.animal = state.players[empty].animal;
      state.players[empty] = newcomer;
    }
  }
  if (state.phase === "who" && everyoneChose()) startPicking();
  else if (state.phase === "board" && !state.players[state.picker].here) nextPicker();
  else if (state.phase === "question" && everyoneAnswered()) showAnswer();
  else if (state.phase === "boss" && !state.players.some(isFighting)) endGame();
  else shareState();
}

function startOnlineGame() {
  const state = online.state;
  state.players = state.players.filter((player) => player.here);
  for (const player of state.players) Object.assign(player, { group: "", boss: false, score: 0, streak: 0, earned: 0, cardsUsed: newCards(), isQuick: false, answer: -1 });
  Object.assign(state, { phase: "who", boss: false, game: state.game + 1, round: 1, picker: 0, question: null });
  shareState();
}

// Before the first question, everyone says if they are a kid or a grown-up.
function everyoneChose() {
  return online.state.players.every((player) => player.group || !player.here);
}
function startPicking() {
  // If the host didn't wait for someone, they get kid questions.
  for (const player of online.state.players) player.group = player.group || "kid";
  online.state.phase = "board";
  shareState();
}

// Every move comes through here, even the host's own.
function handleMove(id, move) {
  const state = online.state;
  if (!state || !Array.isArray(move)) return;
  const player = state.players.find((one) => one.id === id);
  if (!player) return;
  const [kind, first, second] = move;

  if (kind === "look") {
    const isTaken = state.players.some((one) => one !== player && one.animal === first);
    if (characters[first] && !isTaken) player.animal = first;
    if (sillyWords[second] !== undefined) player.word = second;
    shareState();
  }
  if (kind === "group" && !player.group && ["kid", "adult"].includes(first)) {
    player.group = first;
    if (state.phase === "who" && everyoneChose()) startPicking();
    else shareState();
  }
  if (kind === "pick" && state.phase === "board" && state.players[state.picker] === player) {
    // On the wheel, the second number is the space it stopped on. Otherwise it's the level.
    const space = mode.wheel ? wheelSpaces[second] : { level: levels[second], times: 1 };
    if (mode.topics[first] && space && space.level) askEveryone(first, levels.indexOf(space.level), space.times);
  }
  if (kind === "card" && mode.cards && state.phase === "question" && !state.boss && player.answer === -1) {
    if (first !== questionName(state) || player.cardsUsed[second] !== "") return; // each card works once
    player.cardsUsed[second] = first;
    shareState();
  }
  if (kind === "answer" && state.phase === "question" && player.group && player.answer === -1 && canAnswer(player)) {
    // "first" says which question this is for, so a late tap can't answer the next one.
    if (first !== questionName(state) || !state.question[player.group].order.includes(second)) return;
    player.answer = second;
    player.isQuick = online.hostDeadline - Date.now() >= (answerSeconds - speedSeconds) * 1000;
    if (everyoneAnswered()) showAnswer();
    else shareState();
  }
}

function askEveryone(topic, level, times = 1) {
  const state = online.state;
  // Kids and grown-ups get different questions, but on the same topic and for the same points.
  const pickOne = (isGrownUp) => {
    const pile = findPile(mode.topics[topic], levels[level], isGrownUp);
    const index = pile.indexOf(drawQuestion(pile));
    return { index, order: mixChoices(readQuestion(pile[index]).choices) };
  };
  for (const player of state.players) player.answer = -1;
  state.question = { topic, level, times, kid: pickOne(false), adult: pickOne(true) };
  state.phase = "question";
  online.hostDeadline = Date.now() + answerSeconds * 1000;
  clearTimeout(online.questionTimer);
  online.questionTimer = setTimeout(showAnswer, answerSeconds * 1000);
  shareState();
}

// In the boss question only the leaders answer. Everyone else watches.
function canAnswer(player) {
  return !online.state.boss || player.boss;
}
function isFighting(player) {
  return player.boss && player.here;
}

function everyoneAnswered() {
  return online.state.players.every((player) => player.answer !== -1 || !player.here || !player.group || !canAnswer(player));
}

function showAnswer() {
  const state = online.state;
  clearTimeout(online.questionTimer);
  if (!state || state.phase !== "question") return;
  for (const player of state.players) {
    // Answer 0 is right, because the right answer is always first in "choices".
    player.earned = 0;
    if (state.boss) {
      if (player.boss) player.earned = scoreBoss(player, player.answer === 0);
    } else if (player.answer === 0) {
      const cardTimes = isCardOn(player, DOUBLE, questionName(state)) ? 2 : 1;
      const basePoints = points[levels[state.question.level]] * state.question.times * cardTimes;
      player.earned = givePoints(player, basePoints, state.round === state.rounds, player.isQuick);
    }
    else player.streak = 0;
  }
  state.phase = "result";
  shareState();
}

function endGame() {
  online.state.phase = "end";
  shareState();
}

function startBoss() {
  const state = online.state;
  const leaders = findLeaders(state.players.filter((player) => player.here));
  if (leaders.length === 0) { endGame(); return; }
  for (const player of state.players) player.boss = leaders.includes(player);
  state.boss = true;
  state.phase = "boss";
  shareState();
}

function nextPicker() {
  const state = online.state;
  if (state.boss) { endGame(); return; }
  // Go to the next person who is still here. After the last one, a new round starts.
  do {
    state.picker++;
    if (state.picker >= state.players.length) { state.picker = 0; state.round++; }
  } while (!state.players[state.picker].here);
  if (state.round > state.rounds) { startBoss(); return; }
  state.phase = "board";
  shareState();
}

function backToLobby() {
  online.state.phase = "lobby";
  online.state.boss = false;
  updatePlayers();
}

function shareState() {
  const state = online.state;
  state.left = state.phase === "question" ? Math.max(0, online.hostDeadline - Date.now()) : 0;
  state.age = Math.round(performance.now() - online.hostStart);
  // Keep answers secret until the question is over. -2 means "answered, but I won't say what".
  const hidden = state.players.map((player) => (
    { ...player, answer: state.phase === "question" && player.answer >= 0 ? -2 : player.answer }
  ));
  if (online.peers.length) online.sendState({ ...state, players: hidden });
  showState();
}

// ===== EVERYONE ELSE LISTENS TO THE HOST =====
function hearState(data, from) {
  if (!online.room || !isGoodState(data)) return;
  if (online.isHost) { // two hosts got the same code, so the newer one has to leave
    const mine = performance.now() - online.hostStart;
    if (mine < data.age) leaveRoom("Somebody is already using that code. Make a new room!");
    return;
  }
  if (online.hostId && online.hostId !== from && online.peers.includes(online.hostId)) return;
  online.hostId = from;
  online.state = data;
  showState();
}

// Never trust a message from another device without checking it first.
function isGoodState(data) {
  if (!data || !modes[data.mode] || !["lobby", "who", "board", "question", "result", "boss", "end"].includes(data.phase)) return false;
  if (![data.game, data.round, data.rounds, data.picker, data.left, data.age].every(Number.isFinite)) return false;
  if (!Array.isArray(data.players) || data.players.length > mostPlayers) return false;
  if (!data.players.every((player) => player && characters[player.animal] && sillyWords[player.word] !== undefined && ["", "kid", "adult"].includes(player.group) && [player.score, player.streak, player.earned].every(Number.isFinite) && Array.isArray(player.cardsUsed) && player.cardsUsed.length === cards.length)) return false;
  if (data.phase !== "lobby" && !data.players[data.picker]) return false;
  if (data.phase !== "question" && data.phase !== "result") return true;
  const asked = data.question;
  const topic = asked && modes[data.mode].topics[asked.topic];
  if (!topic || !levels[asked.level] || !Number.isFinite(asked.times)) return false;
  return ["kid", "adult"].every((group) => {
    const one = asked[group];
    const pile = findPile(topic, levels[asked.level], group === "adult");
    return one && pile[one.index] && Array.isArray(one.order) && ["0,1", "0,1,2,3"].includes([...one.order].sort().join());
  });
}

function makeMove(move) {
  if (online.isHost) handleMove(online.myId, move);
  else online.sendMove(move, { target: online.hostId });
}

// ===== ONLINE SCREENS =====
function animalName(player) {
  return characters[player.animal][0] + " " + characterName(player.animal, player.word) + (player.id === online.myId ? " (you)" : "");
}
function questionName(state) {
  return [state.game, state.round, state.picker].join("-");
}
function showNote(text) {
  const note = document.getElementById("note");
  if (note) note.textContent = text;
}

function makeRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, they look like 1 and 0
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

function showOnlineSetup(reason) {
  let lastCode = "";
  try { lastCode = sessionStorage.getItem("trivia-code") || ""; } catch (error) { /* then type it */ }
  const linkCode = lastCode || new URLSearchParams(location.search).get("room") || "";
  const codeBox = make("input", "code-box");
  codeBox.placeholder = "ABCD";
  codeBox.autocomplete = "off";
  codeBox.setAttribute("aria-label", "Room code");
  const cleanCode = () => codeBox.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  codeBox.value = linkCode;
  codeBox.value = cleanCode();
  codeBox.addEventListener("input", () => { codeBox.value = cleanCode(); });

  const passwordBox = make("input");
  passwordBox.placeholder = "Password (if you want one)";
  passwordBox.autocomplete = "off";
  passwordBox.maxLength = 30;
  passwordBox.setAttribute("aria-label", "Password, if you want one");

  const joinIt = () => goOnline(false, codeBox.value, passwordBox.value);
  codeBox.addEventListener("keydown", (event) => { if (event.key === "Enter") joinIt(); });
  const joinRow = make("div", "row");
  joinRow.append(codeBox, makeButton("Join", "picked", joinIt));
  const passwordRow = make("div", "row");
  passwordRow.append(passwordBox);
  const note = make("p", "note", typeof reason === "string" ? reason : "");
  note.id = "note";
  note.setAttribute("role", "status");

  showScreen(
    make("h1", "", "Use our own devices"),
    make("p", "", "One person makes a room. Everyone else types the code. Only play with people you know!"),
    makeButton("Make a room", "big", () => goOnline(true, makeRoomCode(), passwordBox.value)),
    make("p", "", "or join one:"),
    joinRow, passwordRow, note,
    makeButton("Back", "small", showMenu),
  );
}

// Every online screen gets a status line and a way out at the bottom.
function showOnlineScreen(...pieces) {
  const footer = make("div", "footer");
  const status = make("span", "", "Room " + online.code);
  status.id = "status";
  footer.append(status, makeButton("Leave", "small", () => {
    const midGame = online.state && !["lobby", "end"].includes(online.state.phase);
    if (!midGame || confirm("Leave the game?")) leaveRoom("");
  }));
  showScreen(...pieces, footer);
  updateStatus();
}

async function updateStatus() {
  if (!online.room) return;
  let text = "Room " + online.code + (online.locked ? " 🔒" : "") + " • ";
  if (online.isHost) text += "🟢 " + online.peers.length + " connected";
  else if (!online.peers.includes(online.hostId)) text += "🟡 connecting";
  else {
    text += "🟢 connected";
    try { text += " • ping " + Math.round(await online.room.ping(online.hostId)) + " ms"; } catch (error) { /* try again soon */ }
  }
  const status = document.getElementById("status");
  if (status && online.room) status.textContent = text;
}

function showLooking() {
  const note = make("p", "note");
  note.id = "note";
  showOnlineScreen(
    make("div", "logo", "🔎"),
    make("h2", "", online.isHost ? "Making your room..." : "Looking for room " + online.code + "..."),
    make("p", "", online.isHost ? "" : "This can take a few seconds. Check the code. If the room has a password, everyone must type the same one."),
    note,
  );
}
function showHostLeft() {
  online.shownQuestion = "";
  online.spinFor = "";
  showOnlineScreen(
    make("div", "logo", "👋"),
    make("h2", "", "The host is gone"),
    make("p", "", "Wait here if they might come back, or press Leave."),
  );
}

function showState() {
  const state = online.state;
  mode = modes[state.mode];
  // The score list and winner screen are shared with one-screen games, so fill in their players.
  players = state.players.map((player) => ({ name: animalName(player) + (player.here ? "" : " 💤"), score: player.score, streak: player.streak }));
  if (state.phase !== "question") online.shownQuestion = "";
  if (state.phase !== "lobby") online.pickingLook = false;
  const me = state.players.find((player) => player.id === online.myId);
  if (me && !online.sentLook) { // use the character you picked last time
    online.sentLook = true;
    const saved = loadMyLook();
    if (saved) makeMove(["look", saved.character, saved.word]);
  }
  if (me && online.pickingLook) refreshScreen("look", () => showLookPicker(state, me));
  else if (state.phase === "lobby") refreshScreen("lobby", () => showLobby(state));
  const needsToChoose = me && !me.group && !state.boss && !["lobby", "end"].includes(state.phase);
  if (needsToChoose) { // also catches people who join in the middle
    online.shownQuestion = "";
    if (screenName !== "ask") refreshScreen("ask", showAskGroup);
    return;
  }
  if (state.phase === "who") showWaitingForGroups(state);
  if (state.phase === "board") showOnlineBoard(state);
  if (state.phase === "question") showOnlineQuestion(state);
  if (state.phase === "result") showOnlineResult(state);
  if (state.phase === "boss") showOnlineBoss(state);
  if (state.phase === "end") showOnlineEnd();
}

function showLookPicker(state, me) {
  const taken = state.players.filter((player) => player !== me).map((player) => player.animal);
  const change = (character, word) => {
    saveMyLook(character, word);
    makeMove(["look", character, word]);
  };
  showOnlineScreen(
    make("div", "logo", characters[me.animal][0]),
    make("h2", "", characterName(me.animal, me.word)),
    makeCharacterGrid(me.animal, taken, (character) => change(character, me.word)),
    make("p", "", "Pick a silly name:"),
    makeWordPicker(me.animal, me.word, (word) => change(me.animal, word)),
    makeButton("Done", "big", () => { online.pickingLook = false; showState(); }),
  );
}

function showLobby(state) {
  const list = make("div", "lobby");
  for (const player of state.players) {
    const spot = make("div", player.id === online.myId ? "spot me" : "spot");
    spot.append(make("div", "face", characters[player.animal][0]), make("div", "", characterName(player.animal, player.word)));
    if (player.id === online.myId) spot.append(make("small", "", "You!"));
    list.append(spot);
  }
  const pieces = [make("p", "", "Room code"), make("div", "room-code", online.code)];
  if (online.isHost && location.protocol.startsWith("http")) {
    const link = location.origin + location.pathname + "?room=" + online.code;
    const copy = makeButton("Copy a link to this room", "small", async () => {
      try { await navigator.clipboard.writeText(link); copy.textContent = "Copied!"; } catch (error) { copy.textContent = link; }
    });
    pieces.push(copy);
  }
  pieces.push(make("p", "", state.players.length + " of " + mostPlayers + " players"), list);
  pieces.push(makeButton("Change my character and name", "small", () => { online.pickingLook = true; showState(); }));
  if (online.isHost) {
    pieces.push(makeModePicker((choice) => { state.mode = modes.indexOf(choice); shareState(); }));
    pieces.push(makeRoundPicker(state.rounds, (choice) => { state.rounds = choice; shareState(); }));
    const start = makeButton("Start!", "big", startOnlineGame);
    start.disabled = state.players.length < fewestOnline;
    if (start.disabled) start.textContent = "Waiting for players...";
    pieces.push(start);
  } else {
    pieces.push(make("h2", "", mode.icon + " " + mode.name), make("p", "", mode.about));
    pieces.push(make("p", "", state.rounds + " rounds. Waiting for the host to start..."));
  }
  showOnlineScreen(...pieces);
}

function showAskGroup() {
  const choose = (group) => makeMove(["group", group]);
  const buttons = make("div", "row");
  buttons.append(makeButton("🧒 Kid", "easy choice", () => choose("kid")), makeButton("🧑 Grown-up", "medium choice", () => choose("adult")));
  showOnlineScreen(
    make("h2", "", "Are you a kid or a grown-up?"),
    make("p", "", "Grown-ups get harder questions!"),
    buttons,
  );
}

function showWaitingForGroups(state) {
  const waiting = state.players.filter((player) => player.here && !player.group);
  const pieces = [make("h2", "", "Waiting for " + waiting.map((player) => characters[player.animal][0]).join(" "))];
  if (online.isHost) pieces.push(makeButton("Start without waiting", "small", startPicking));
  showOnlineScreen(...pieces);
}

function showOnlineBoard(state) {
  const picker = state.players[state.picker];
  const isMe = picker.id === online.myId;
  const turnName = questionName(state);
  if (isMe && online.spinFor === turnName) return; // don't redraw the wheel while it spins
  const pieces = [make("p", "", "Round " + state.round + " of " + state.rounds + " • " + starHint(state.round === state.rounds))];
  if (isMe && mode.wheel) {
    const landedOn = (space) => makeMove(["pick", Math.floor(Math.random() * mode.topics.length), space]);
    pieces.push(make("h2", "", "Your turn! Spin the wheel!"), makeWheel(landedOn, () => { online.spinFor = turnName; }));
  } else if (isMe) {
    pieces.push(
      make("h2", "", "Your turn! How hard should it be?"),
      makeBoard((topic, level) => makeMove(["pick", mode.topics.indexOf(topic), levels.indexOf(level)])),
    );
  } else {
    pieces.push(make("div", "logo", characters[picker.animal][0]), make("h2", "", characterName(picker.animal, picker.word) + (mode.wheel ? " is spinning the wheel..." : " is picking a question...")));
    if (online.isHost) pieces.push(makeButton("Skip their turn", "small", nextPicker));
  }
  showOnlineScreen(...pieces, makeScores(state.picker));
}

function showOnlineBoss(state) {
  const fighters = state.players.filter((player) => player.boss);
  const button = online.isHost
    ? makeButton("Start the boss question!", "big", () => askEveryone(Math.floor(Math.random() * mode.topics.length), levels.indexOf("hard")))
    : make("p", "", "The host will start the boss question.");
  showOnlineScreen(...makeBossIntro(fighters.map(animalName)), button);
}

// Turn the numbers in the state into the real words from questions.js.
function findQuestion(state) {
  const me = state.players.find((player) => player.id === online.myId);
  // People watching the boss fight see the fighter's question.
  const fighter = state.boss && !(me && me.boss) ? state.players.find((player) => player.boss) : me;
  const group = (fighter && fighter.group) || "kid";
  const { topic, level } = state.question;
  const { index, order } = state.question[group];
  const { text, choices, fact } = readQuestion(findPile(mode.topics[topic], levels[level], group === "adult")[index]);
  return {
    text, choices, fact, right: choices[0], answers: order.map((n) => choices[n]), gone: [],
    topic: mode.topics[topic].name, prize: worth(points[levels[level]] * state.question.times, state.round === state.rounds),
  };
}

function showOnlineQuestion(state) {
  const name = questionName(state);
  // Already on screen? Then only change the count, so nobody's tap gets lost.
  if (online.shownQuestion !== name) {
    online.shownQuestion = name;
    const question = findQuestion(state);
    const bar = make("div", "timer");
    const barFill = make("div");
    bar.append(barFill);
    const count = make("p");
    count.id = "answered";
    let hasSecondTry = false;
    const answers = makeAnswers(question, (answer) => {
      if (answers.classList.contains("locked")) return;
      if (hasSecondTry && answer !== question.right) { // the card forgives one miss
        hasSecondTry = false;
        crossOut(answer, question, answers);
        playNotes([330, 392]);
        return;
      }
      answers.classList.add("locked");
      answers.children[question.answers.indexOf(answer)].classList.add("mine");
      makeMove(["answer", name, question.choices.indexOf(answer)]);
    });
    const me = state.players.find((player) => player.id === online.myId);
    const isWatching = state.boss && !(me && me.boss);
    if (isWatching) answers.classList.add("locked");
    let title = question.topic + " for " + pointWord(question.prize);
    if (state.boss) title = "👾 BOSS QUESTION • " + (isWatching ? "You're watching!" : "It's all up to you!");
    const extras = [];
    if (mode.speed && !state.boss) {
      addSpeedLine(bar);
      extras.push(makeSpeedHint());
    }
    if (mode.cards && !state.boss && me) {
      extras.push(makeCardRow(me, answers, (card) => {
        if (card === SNIP) snipAnswers(question, answers);
        if (card === SECOND_TRY) hasSecondTry = true;
        makeMove(["card", name, card]);
      }));
    }
    showOnlineScreen(
      make("p", "", title),
      bar, makeQuestionCard(question.text), answers, ...extras, count,
    );
    startTimer(answerSeconds, barFill, () => {}, state.left);
  }
  const here = state.players.filter((player) => player.here && canAnswer(player));
  const done = here.filter((player) => player.answer !== -1).length;
  const count = document.getElementById("answered");
  if (count) count.textContent = done + " of " + here.length + " answered";
}

function showOnlineResult(state) {
  const question = findQuestion(state);
  const me = state.players.find((player) => player.id === online.myId);
  let message = "Here's the answer!"; // you joined in the middle
  if (state.boss) message = describeBossFight(state);
  else if (me) {
    if (me.answer === 0) message = (me.earned > question.prize ? bonusIcon() : "🎉") + " You got " + pointWord(me.earned) + "!";
    else if (me.answer > 0) message = "❌ Not " + question.choices[me.answer] + "!";
    else message = "⏰ No answer from you!";
  }
  const winners = state.players.filter((player) => player.answer === 0).map((player) => characters[player.animal][0]);
  const pieces = [
    make("h2", "", message),
    makeQuestionCard(question.text),
    make("div", "right", "✅ " + question.right),
    make("p", "fact", question.fact),
    state.boss ? "" : make("p", "", winners.length ? "Got it right: " + winners.join(" ") : "Nobody got that one!"),
  ];
  if (online.isHost) pieces.push(makeButton("Next", "big", nextPicker));
  else pieces.push(make("p", "", "The host will press Next."));
  showOnlineScreen(...pieces, makeScores(state.boss ? state.players.findIndex((player) => player.boss) : state.picker));
  if (online.soundFor !== questionName(state)) { // play the sound once, not every time the screen updates
    online.soundFor = questionName(state);
    playNotes(state.players.some((player) => player.answer === 0 && (state.boss || player === me)) ? [523, 659, 784] : [220, 165]);
  }
}

function describeBossFight(state) {
  return state.players.filter((player) => player.boss).map((player) => (
    player.answer === 0
      ? "🎉 " + animalName(player) + " beat the boss! +" + pointWord(player.earned)
      : "👾 The boss beat " + animalName(player) + "! −" + pointWord(-player.earned)
  )).join(" ");
}

function showOnlineEnd() {
  const buttons = online.isHost
    ? makeButton("Play again", "big", backToLobby)
    : make("p", "", "Waiting for the host to play again...");
  showWinner(buttons, showOnlineScreen);
}

// ===== START =====
// A link with a code in it, like index.html?room=ABCD, goes straight to joining.
let leftNote = null; // not null means we just left a room
try {
  leftNote = sessionStorage.getItem("trivia-note");
  sessionStorage.removeItem("trivia-note");
} catch (error) { /* it's only a message */ }
if (leftNote !== null || new URLSearchParams(location.search).get("room")) showOnlineSetup(leftNote || "");
