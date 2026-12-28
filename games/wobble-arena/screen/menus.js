// ===== MENUS: title, friends, lobby and results =====
const el = (id) => document.getElementById(id);
const screens = ["titleScreen", "friendsScreen", "findingScreen", "lobbyScreen", "resultScreen"];
let shownScreen = "";
function showScreen(name) { // null means no menu: we're playing
  if (name === shownScreen) return;
  shownScreen = name;
  el("menu").hidden = !name;
  for (const id of screens) el(id).hidden = id !== name;
  el("menu").scrollTop = 0;
}

// Your look is saved only in this browser.
let myLook = cleanLook(null);
try {
  const saved = JSON.parse(localStorage.getItem("wobble-arena-look"));
  myLook = saved ? cleanLook(saved) : {
    name: Math.floor(Math.random() * fighterNames.length), color: Math.floor(Math.random() * fighterColors.length), hat: Math.floor(Math.random() * fighterHats.length),
  };
} catch (error) { /* private windows may not save, and that's okay */ }

function buildPickers() {
  const kinds = [["name", fighterNames], ["color", fighterColors.map((c) => c.name)], ["hat", fighterHats]];
  el("pickers").replaceChildren(...kinds.map(([kind, words]) => {
    const row = document.createElement("div");
    row.className = "picker";
    const word = document.createElement("span");
    const arrow = (text, move) => {
      const button = document.createElement("button");
      button.className = "chip";
      button.textContent = text;
      button.setAttribute("aria-label", (move > 0 ? "Next " : "Last ") + kind);
      button.addEventListener("click", () => {
        myLook[kind] = (myLook[kind] + move + words.length) % words.length;
        word.textContent = words[myLook[kind]];
        try { localStorage.setItem("wobble-arena-look", JSON.stringify(myLook)); } catch (error) { /* okay */ }
      });
      return button;
    };
    word.textContent = words[myLook[kind]];
    row.append(arrow("◀", -1), word, arrow("▶", 1));
    return row;
  }));
}

function portrait(look) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 92;
  drawPortrait(canvas, look);
  return canvas;
}
function line(className, ...parts) {
  const row = document.createElement("div");
  row.className = className;
  row.append(...parts);
  return row;
}
function tag(kind, text) { const t = document.createElement(kind); t.textContent = text; return t; }

let shownLobby = "";
function showLobby(session) {
  const people = session.people, mode = modes[session.modeId];
  const problem = session.isHost ? session.whyNotStart() : "";
  // Only rebuild the page when something changed, so taps don't get lost.
  const now = JSON.stringify([session.seats, people.map((p) => p.ready), session.modeId, session.robots, problem, session.problem, session.phase, session.offline, session.charging, roomInfo.code]);
  if (now === shownLobby) return;
  shownLobby = now;
  el("roomLine").hidden = session.offline;
  el("roomCode").textContent = roomInfo.code;
  el("roster").replaceChildren(...session.seats.map((seat) => {
    const person = people.find((p) => p.id === seat.id);
    const name = fighterNames[seat.look.name] + (seat.id === session.id ? " (you)" : "");
    const state = seat.robot ? "🤖" : session.offline ? "" : person && person.ready ? "✅ ready" : "⏳ not ready";
    const row = line("person" + (mode.teams ? [" sun", " moon"][seat.team] : ""), portrait(seat.look), tag("span", name), tag("span", state));
    row.lastChild.className = "tag";
    if (mode.teams) row.children[1].textContent = teamColors[seat.team].mark + " " + name;
    return row;
  }));
  el("hostTools").hidden = !session.isHost;
  if (session.isHost) el("robotCount").textContent = session.seats.filter((s) => s.robot).length;
  el("holdButton").textContent = "Hold moves: " + (session.charging ? "on" : "off");
  el("mixButton").hidden = !(mode.teams && session.seats.length === 4);
  el("modeList").replaceChildren(...modeOrder.map((id) => {
    const button = document.createElement("button");
    button.className = "mode" + (id === session.modeId ? " picked" : "");
    button.append(tag("b", modes[id].emoji), modes[id].name);
    button.disabled = !session.isHost;
    button.addEventListener("click", () => session.setMode(id));
    return button;
  }));
  el("modeHow").textContent = mode.how;
  el("lobbyNote").textContent = session.problem || problem || (session.isHost ? "" : session.amReady() ? "Waiting for the host to start..." : "Press Ready when you are!");
  el("startButton").textContent = session.isHost ? (session.phase === "starting" ? "Starting..." : "Start!") : session.amReady() ? "Not ready" : "I'm ready!";
  el("startButton").disabled = session.isHost && Boolean(problem);
}

let shownResult = "";
function showResult(session, view) {
  const ready = session.people.filter((p) => p.ready).length;
  const now = JSON.stringify([session.result, session.match, ready, session.people.length]);
  if (now === shownResult) return;
  shownResult = now;
  const result = session.result || { winner: -1 }, { mode, seats, mySeat, scores } = view;
  const mine = mode.teams ? (seats[mySeat] || {}).team : mySeat;
  let title = "It's a draw!";
  if (result.reason) title = result.reason;
  else if (result.winner >= 0 && result.winner === mine) title = mode.teams ? "Your team wins! 🎉" : "You win! 🎉";
  else if (result.winner >= 0) title = (mode.teams ? teamColors[result.winner].name : fighterNames[seats[result.winner].look.name]) + " wins!";
  el("resultTitle").textContent = title;
  const rows = scores.map((score, slot) => ({ score: Math.floor(score), slot })).sort((a, b) => b.score - a.score);
  el("resultScores").replaceChildren(...rows.map(({ score, slot }) => (mode.teams
    ? line("resultRow", ...seats.filter((s) => s.team === slot).map((s) => portrait(s.look)), tag("span", teamColors[slot].mark + " " + teamColors[slot].name), tag("b", score))
    : line("resultRow", portrait(seats[slot].look), tag("span", fighterNames[seats[slot].look.name] + (slot === mySeat ? " (you)" : "")), tag("b", score)))));
  const waiting = session.people.length - ready;
  el("againButton").textContent = "Play again";
  el("againButton").disabled = session.isHost ? waiting > 0 : session.amReady();
  el("lobbyButton").hidden = !session.isHost;
  el("resultNote").textContent = session.isHost ? (waiting > 0 ? "Waiting for friends to press Play again..." : "") : session.amReady() ? "Waiting for the host..." : "";
}

// When you pick up gear, a note says what it does for a few seconds.
const gearNote = { text: "", until: 0 };
function explainGear(id) {
  const { name, about, power, charge } = gearInfo(id);
  gearNote.text = name + ": " + about + (charge ? " Hold ACTION: " + charge.name + "." : "") + (power ? " POWER: " + power.name + "." : "");
  gearNote.until = performance.now() + 5000;
}

// ----- The words and numbers over the match -----
let shownScores = "", shownBanner = "";
function showHud(view, session) {
  const { mode, seats, mySeat, scores } = view, me = view.fighters.find((f) => f.seat === mySeat && mySeat >= 0);
  const goal = view.modeInfo.goal;
  const list = !goal ? [] : scores.map((score, slot) => (mode.teams
    ? { name: teamColors[slot].mark + " " + teamColors[slot].name, color: teamColors[slot].color, score, mine: seats[mySeat] && seats[mySeat].team === slot }
    : { name: slot === mySeat ? "YOU" : fighterNames[seats[slot].look.name], color: fighterColors[seats[slot].look.color].body, score, mine: slot === mySeat }));
  const now = JSON.stringify(list.map((s) => [s.name, Math.floor(s.score)]));
  if (now !== shownScores) {
    shownScores = now;
    el("scores").replaceChildren(...list.map((s) => {
      const chip = line("score" + (s.mine ? " me" : ""), tag("span", s.name), tag("b", Math.floor(s.score)));
      chip.style.setProperty("--color", s.color);
      return chip;
    }));
  }
  const left = Math.ceil(view.clock.left);
  setText("clock", goal ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") : "");
  el("clock").classList.toggle("hurry", view.clock.phase === "sudden" || left <= 10);
  setText("tip", performance.now() < gearNote.until ? gearNote.text : mode.tip ? mode.tip(view.modeInfo) : "");

  let big = "", small = "";
  if (view.countdown > 0) { big = String(Math.ceil(view.countdown)); small = mode.how; }
  else if (view.time < countdownSeconds + 0.8) big = "GO!";
  else if (me && me.out > 0) big = "SPLOOP!";
  else if (view.clock.phase === "sudden" && view.clock.left > (mode.id === "orb" ? orbRush : goblinRush).suddenSeconds - 2) { big = "SUDDEN DEATH!"; small = "Next point wins"; }
  if (mySeat < 0) { big = ""; small = "Watching. You can play in the next match!"; }
  if (big + small !== shownBanner) {
    shownBanner = big + small;
    el("banner").replaceChildren(big, tag("small", small));
  }

  const waiting = !session.isHost && session.isWarning();
  el("warning").hidden = !waiting;
  if (waiting) setText("warning", "Waiting for the host's phone... " + Math.max(0, Math.ceil(online.giveUpAfter - session.sinceHost)));

  showAction(view, me);
  el("actionButton").classList.toggle("special", ["GRAB", "DELIVER", "PICK UP", "PASS", "EQUIP"].includes(view.label));
  if (me) showPower(mode, me);
  el("gearLine").hidden = !me || (me.weapon === emptySlot.weapon && me.relic === emptySlot.relic);
  if (me) setText("gearLine", [weapons[me.weapon], relics[me.relic]].filter((g) => g.id !== emptySlot[gearSlot(g.id)]).map((g) => g.icon + " " + g.name).join("   "));
  el("dashButton").style.setProperty("--wait", me ? (me.dashWait / movement.dashCooldown).toFixed(2) : 0);
}
// ACTION shows what it will do. While you hold it, a ring fills up. Green means let go!
let wasCharged = false;
function showAction(view, me) {
  const button = el("actionButton"), fighting = (view.label || "HIT") === "HIT", charge = me && view.charging ? chargeOf(me) : null;
  const charging = Boolean(charge) && isCharging(me), full = charging && isCharged(me), waiting = charge ? me.chargeWait : 0;
  setText("actionLabel", charging ? (full ? "LET GO!" : charge.icon) : view.label || "HIT");
  setText("holdNote", !charge || !fighting || charging ? "" : waiting > 0.05 ? charge.icon + " " + Math.ceil(waiting) : "hold " + charge.icon);
  button.classList.toggle("notYet", waiting > 0.05);
  button.classList.toggle("charging", charging);
  button.classList.toggle("full", full);
  button.style.setProperty("--charge", charging ? Math.min(1, me.hold / charge.hold).toFixed(2) : 0);
  // Dark while you can't hit: until your move, your recovery and your cooldown are all over.
  const busy = me && fighting ? Math.max(me.hitWait, me.recover, me.casting ? me.windup + me.swing + moveOf(me).recover : 0) : 0;
  button.style.setProperty("--wait", me ? Math.min(1, busy / weapons[me.weapon].hit.cooldown).toFixed(2) : 0);
  button.classList.toggle("busy", busy > 0.03);
  if (full && !wasCharged) playSound(700, 1400, 0.12, "triangle", 0.08);
  wasCharged = full;
}
// The POWER button shows your weapon, the seconds left, or why it can't be used.
function showPower(mode, me) {
  const problem = powerProblem(mode, me), { power, icon } = weapons[me.weapon], waiting = me.powerWait > 0.05;
  setText("powerIcon", power ? icon : "✦");
  setText("powerWord", problem || (waiting ? String(Math.ceil(me.powerWait)) : "POWER"));
  el("powerButton").classList.toggle("off", Boolean(problem));
  el("powerButton").classList.toggle("ready", !problem && !waiting);
  el("powerButton").style.setProperty("--wait", power ? Math.min(1, me.powerWait / power.cooldown).toFixed(2) : 0);
}
function setText(id, text) { if (el(id).textContent !== text) el(id).textContent = text; }
function forgetScreens() { gearNote.until = 0; shownLobby = shownResult = shownScores = shownBanner = ""; }
