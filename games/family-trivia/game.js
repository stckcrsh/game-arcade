// ===== SETTINGS: change these numbers and see what happens! =====
const answerSeconds = 30; // how long you get to answer
const stealSeconds = 10;  // how long a stealer gets
const points = { easy: 1, medium: 2, hard: 3 };
const stealPoints = 1;
const bossPrize = 5;   // points for beating the boss at the end
const bossPenalty = 3; // points you lose if the boss wins
// Which questions a grown-up really gets when they pick a level. Kids get just what they pick.
const grownUpLevels = { easy: "medium", medium: "hard", hard: "expert" };
const streakLength = 2; // Hot Streak mode: how many right in a row to catch fire
const streakBonus = 2;  // extra points for each right answer while on fire
const speedSeconds = 10; // Speed Race mode: answer this fast for a bonus
const speedBonus = 2;    // how big that bonus is
const spinSeconds = 3;   // Spin the Wheel mode: how long the wheel spins
const roundChoices = [2, 3, 5]; // each round, everybody gets one turn
const fewestPlayers = 3;
const mostPlayers = 10;
const confettiPieces = 80; // how many fall when someone wins

// ===== SETUP =====
const screen = document.getElementById("screen");
// Typed names stay in this list only. They are never saved or sent anywhere.
const seats = []; // who sits where when you share one screen
for (let i = 0; i < mostPlayers; i++) seats.push({ character: i, typedName: "", isGrownUp: false });
let playerCount = 4;
let rounds = 3;
let players = [];
let turn = 0; // counts every turn in the game: 0, 1, 2...
let timerId = null;
const decks = new Map(); // questions waiting to be asked, for each topic and level
let screenName = ""; // so we know when the same screen is only being updated

// ===== HELPERS =====
// Make one piece of the page, like a button or a heading.
function make(tag, className, text) {
  const piece = document.createElement(tag);
  if (className) piece.className = className;
  if (text !== undefined) piece.textContent = text;
  return piece;
}

function makeButton(text, className, whenClicked) {
  const button = make("button", className, text);
  button.addEventListener("click", whenClicked);
  return button;
}

function showScreen(...pieces) {
  clearInterval(timerId);
  screenName = "";
  screen.classList.remove("still");
  screen.replaceChildren(...pieces);
  window.scrollTo(0, 0);
}

// Redraw a screen you are already looking at, without jumping to the top.
function refreshScreen(name, draw) {
  const isSame = screenName === name;
  const spot = window.scrollY;
  draw();
  screenName = name;
  if (!isSame) return;
  screen.classList.add("still");
  window.scrollTo(0, spot);
}

function shuffle(list) {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[other]] = [mixed[other], mixed[i]];
  }
  return mixed;
}

function pointWord(number) {
  return number === 1 ? "1 point" : number + " points";
}

function throwConfetti(howMany) {
  const colors = ["#ffd23f", "#5fe08a", "#ff8fa8", "#6cc8ff", "#ffffff"];
  for (let i = 0; i < howMany; i++) {
    const piece = make("div", "confetti");
    piece.style.left = Math.random() * 100 + "%";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = Math.random() + "s";
    piece.addEventListener("animationend", () => piece.remove()); // tidy up
    screen.append(piece);
  }
}

let audio = null;
function playNotes(notes) {
  try {
    audio = audio || new AudioContext();
    notes.forEach((note, i) => {
      const start = audio.currentTime + i * 0.12;
      const sound = audio.createOscillator();
      const volume = audio.createGain();
      sound.frequency.value = note;
      volume.gain.setValueAtTime(0.12, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      sound.connect(volume).connect(audio.destination);
      sound.start(start);
      sound.stop(start + 0.2);
    });
  } catch (error) { /* No sound here? The game still works. */ }
}

// ===== FIRST SCREEN =====
function showMenu() {
  showScreen(
    make("div", "logo", "🧠"),
    make("h1", "", "Crazy Trivia"),
    make("p", "", "A trivia game for the whole family. How do you want to play?"),
    makeButton("📺 Share one screen", "big", showSetup),
    makeButton("📱 Use our own devices", "big", () => showOnlineSetup()), // in online.js
  );
}

// ===== SETUP SCREEN (sharing one screen) =====
function showSetup() {
  const fewer = makeButton("−", "", () => changePlayerCount(-1));
  const more = makeButton("+", "", () => changePlayerCount(1));
  fewer.setAttribute("aria-label", "Fewer players");
  more.setAttribute("aria-label", "More players");
  fewer.disabled = playerCount === fewestPlayers;
  more.disabled = playerCount === mostPlayers;
  const countRow = make("div", "row");
  countRow.append(fewer, make("span", "count", playerCount + " players"), more);

  const names = make("div", "names");
  for (let i = 0; i < playerCount; i++) names.append(makeNameBox(i));

  const roundRow = makeRoundPicker(rounds, (choice) => {
    rounds = choice;
    showSetup();
  });

  const modePicker = makeModePicker((choice) => {
    mode = choice;
    showSetup();
  });

  refreshScreen("setup", () => showScreen(
    make("h1", "", "Pick a mode"), modePicker,
    make("h2", "", "Who's playing?"), countRow,
    make("p", "", "Tap a face to change it. Type a nickname next to it."), names, roundRow,
    makeButton("Play!", "big", showWhoIsWho),
    makeButton("Back", "small", showMenu),
  ));
}

function makeRoundPicker(current, whenPicked) {
  const row = make("div", "row");
  for (const choice of roundChoices) {
    const button = makeButton(choice + " rounds", choice === current ? "picked" : "", () => whenPicked(choice));
    button.setAttribute("aria-pressed", choice === current);
    row.append(button);
  }
  return row;
}

function changePlayerCount(change) {
  playerCount = Math.max(fewestPlayers, Math.min(mostPlayers, playerCount + change));
  showSetup();
}

function makeNameBox(i) {
  const seat = seats[i];
  const [emoji, plainName] = characters[seat.character];
  const holder = make("div", "seat");
  const face = makeButton(emoji, "face-button", () => showCharacterPicker(i));
  face.setAttribute("aria-label", "Change the character for player " + (i + 1) + ", now " + plainName);
  const box = make("input");
  box.maxLength = 12;
  box.placeholder = plainName;
  box.autocomplete = "off";
  box.value = seat.typedName;
  box.setAttribute("aria-label", "Nickname for player " + (i + 1));
  box.addEventListener("input", () => { seat.typedName = box.value; });
  holder.append(face, box);
  return holder;
}

function showCharacterPicker(i) {
  const taken = seats.slice(0, playerCount).filter((_, n) => n !== i).map((seat) => seat.character);
  showScreen(
    make("h2", "", "Player " + (i + 1) + ", pick your character!"),
    makeCharacterGrid(seats[i].character, taken, (character) => {
      // Someone not playing might have this one, so trade with them.
      const other = seats.find((seat) => seat.character === character);
      if (other) other.character = seats[i].character;
      seats[i].character = character;
      showSetup();
    }),
    makeButton("Back", "small", showSetup),
  );
}

// Kids and grown-ups get different questions, so ask before the game starts.
function showWhoIsWho() {
  const list = make("div", "who");
  for (let i = 0; i < playerCount; i++) {
    const seat = seats[i];
    const [emoji, plainName] = characters[seat.character];
    const row = make("div", "who-row");
    row.append(make("span", "who-name", emoji + " " + (seat.typedName.trim() || plainName)));
    for (const isGrownUp of [false, true]) {
      const button = makeButton(isGrownUp ? "🧑 Grown-up" : "🧒 Kid", seat.isGrownUp === isGrownUp ? "picked" : "", () => {
        seat.isGrownUp = isGrownUp;
        showWhoIsWho();
      });
      button.setAttribute("aria-pressed", seat.isGrownUp === isGrownUp);
      row.append(button);
    }
    list.append(row);
  }
  refreshScreen("who", () => showScreen(
    make("h2", "", "Who's a kid and who's a grown-up?"),
    make("p", "", "Grown-ups get harder questions!"),
    list,
    makeButton("Start!", "big", startGame),
    makeButton("Back", "small", showSetup),
  ));
}

function startGame() {
  players = [];
  for (let i = 0; i < playerCount; i++) {
    const [emoji, plainName] = characters[seats[i].character];
    players.push({ name: emoji + " " + (seats[i].typedName.trim() || plainName), score: 0, streak: 0, cardsUsed: newCards(), isGrownUp: seats[i].isGrownUp });
  }
  turn = 0;
  showBoard();
}

// ===== PICK A QUESTION =====
function currentPlayer() {
  // % gives the remainder, so after the last player we go back to the first.
  return players[turn % players.length];
}

function isLastRound() {
  return turn >= players.length * (rounds - 1);
}

function showBoard() {
  const round = Math.floor(turn / players.length) + 1;
  showScreen(
    make("p", "", "Round " + round + " of " + rounds + " • " + starHint(isLastRound())),
    make("h2", "", currentPlayer().name + (mode.wheel ? ", spin the wheel!" : ", how hard?")),
    mode.wheel ? makeWheel(startWheelQuestion) : makeBoard(startQuestion),
    makeScores(turn % players.length),
  );
}

function startWheelQuestion(landed) {
  const space = wheelSpaces[landed];
  startQuestion(shuffle(mode.topics)[0], space.level, space.times);
}

function starHint(lastRound) {
  if (mode.wheel) return "where will it stop?";
  if (mode.doubleLast && lastRound) return "💥 DOUBLE POINTS! Each ★ is 2 points";
  return "each ★ is 1 point";
}

function makeBoard(whenPicked) {
  const board = make("div", "board");
  for (const level of ["easy", "medium", "hard"]) {
    const text = level[0].toUpperCase() + level.slice(1);
    // The topic is a surprise: shuffle all the topics and take the first one.
    const button = makeButton(text, level, () => whenPicked(shuffle(mode.topics)[0], level));
    button.append(make("span", "stars", "★".repeat(points[level])));
    button.setAttribute("aria-label", level + ", " + pointWord(points[level]));
    board.append(button);
  }
  return board;
}

function makeScores(whoseTurn) {
  const list = make("ul", "scores");
  players.forEach((player, i) => {
    list.append(make("li", i === whoseTurn ? "now" : "", player.name + ": " + player.score + (isOnFire(player) ? " 🔥" : "")));
  });
  return list;
}

function findPile(topic, level, isGrownUp) {
  return topic[isGrownUp ? grownUpLevels[level] : level];
}

function drawQuestion(pile) {
  // Mix up the pile again only when every question in it has been used.
  if (!decks.has(pile) || decks.get(pile).length === 0) decks.set(pile, shuffle(pile));
  return decks.get(pile).pop();
}

// ===== ASK A QUESTION =====
function startQuestion(topic, level, times = 1) {
  const { text, choices, fact } = readQuestion(drawQuestion(findPile(topic, level, currentPlayer().isGrownUp)));
  const answers = mixChoices(choices).map((n) => choices[n]);
  const question = { text, right: choices[0], fact, level, times, topic: topic.name, answers, gone: [] };
  askQuestion(question, currentPlayer(), false);
}

function askQuestion(question, player, isSteal) {
  let basePoints = isSteal ? stealPoints : points[question.level] * question.times;
  const prize = worth(basePoints, isLastRound());
  const startTime = Date.now();
  const cardId = String(turn); // remembers which turn a card was used on
  let triedOnce = false;
  const bar = make("div", "timer");
  const barFill = make("div");
  bar.append(barFill);

  const answerBox = makeAnswers(question, (answer) => {
    // The Second Try card forgives one miss.
    if (!isSteal && !triedOnce && answer !== question.right && isCardOn(player, SECOND_TRY, cardId)) {
      triedOnce = true;
      crossOut(answer, question, answerBox);
      playNotes([330, 392]);
      return;
    }
    finish(answer);
  });

  function playCard(card) {
    player.cardsUsed[card] = cardId;
    if (card === SNIP) snipAnswers(question, answerBox);
    if (card === DOUBLE) basePoints *= 2;
  }

  function finish(answer) {
    clearInterval(timerId);
    if (answer === question.right) {
      // A steal is only a small prize, so it doesn't count toward a hot streak.
      let earned = prize;
      if (isSteal) player.score += prize;
      else earned = givePoints(player, basePoints, isLastRound(), Date.now() - startTime <= speedSeconds * 1000);
      playNotes([523, 659, 784]);
      showResult(question, (earned > prize ? bonusIcon() : "🎉") + " " + player.name + " gets " + pointWord(earned) + "!");
    } else {
      playNotes([220, 165]);
      const oops = answer === null ? "⏰ Time's up!" : "❌ Not " + answer + "!";
      if (!isSteal) player.streak = 0;
      if (answer !== null) question.gone.push(answer);
      // If only one answer is left, a miss gives it away. So no stealing.
      const isGivenAway = question.answers.length === 2 || question.answers.length - question.gone.length < 2;
      if (isSteal || isGivenAway) {
        showResult(question, oops + " No points this time.");
      } else {
        offerSteal(question, oops);
      }
    }
  }

  const extras = [];
  if (mode.speed && !isSteal) {
    addSpeedLine(bar);
    extras.push(makeSpeedHint());
  }
  if (mode.cards && !isSteal) extras.push(makeCardRow(player, answerBox, playCard));

  showScreen(
    make("p", "", question.topic + " for " + pointWord(prize)),
    make("h2", "", player.name + (isSteal ? " is stealing!" : "'s question")),
    bar, makeQuestionCard(question.text),
    answerBox, ...extras,
  );
  startTimer(isSteal ? stealSeconds : answerSeconds, barFill, () => finish(null));
}

// The little picture that shows you earned something extra.
function bonusIcon() {
  if (mode.speed) return "⚡";
  return mode.cards ? "✌️" : "🔥";
}

function makeQuestionCard(text) {
  return make("div", mode.topics === emojiTopics ? "question emojis" : "question", text);
}

function makeAnswers(question, whenPicked) {
  const box = make("div", "answers");
  question.answers.forEach((answer, i) => {
    const button = makeButton("", "", () => whenPicked(answer));
    button.append(make("span", "badge", i + 1), make("span", "words", answer));
    if (question.gone.includes(answer)) {
      button.disabled = true;
      button.className = "wrong";
    }
    box.append(button);
  });
  return box;
}

// timeLeft is only needed online, when you join in the middle of a question.
function startTimer(seconds, barFill, whenDone, timeLeft = seconds * 1000) {
  const endTime = Date.now() + timeLeft;
  timerId = setInterval(() => {
    const left = endTime - Date.now();
    barFill.style.width = Math.max(0, left / (seconds * 10)) + "%";
    if (left < 5000) barFill.className = "hurry"; // turns red for the last 5 seconds
    if (left <= 0) {
      clearInterval(timerId);
      whenDone();
    }
  }, 100);
}

// ===== STEALING =====
function offerSteal(question, oops) {
  const names = make("div", "stealers");
  for (const player of players) {
    if (player === currentPlayer()) continue;
    names.append(makeButton(player.name, "", () => askQuestion(question, player, true)));
  }
  showScreen(
    make("h2", "", oops),
    makeQuestionCard(question.text),
    make("p", "", "Know it? First to shout STEAL gets a try for " + pointWord(worth(stealPoints, isLastRound())) + ". Tap their name:"),
    names,
    makeButton("Nobody knows", "big", () => showResult(question, "Nobody got that one!")),
  );
}

// ===== RESULTS =====
// The boss fight brings its own button, and says whose score to light up.
function showResult(question, message, next = makeNextButton(), whoseTurn = turn % players.length) {
  const answer = make("div", "right", "✅ " + question.right);
  showScreen(make("h2", "", message), makeQuestionCard(question.text), answer, make("p", "fact", question.fact), next, makeScores(whoseTurn));
  next.focus(); // so the Enter key works
}

function makeNextButton() {
  let text = "Next player";
  if (turn + 1 >= players.length * rounds) text = findLeaders(players).length ? "👾 Boss time!" : "See who won!";
  return makeButton(text, "big", nextTurn);
}

function nextTurn() {
  turn++;
  if (turn >= players.length * rounds) showBossFight(findLeaders(players));
  else showBoard();
}

function showLocalWinner() {
  const buttons = make("div");
  buttons.append(makeButton("Play again", "big", startGame), makeButton("Change players", "big", showSetup));
  showWinner(buttons, showScreen);
}

// Online games use this too, with their own buttons and their own way to show a screen.
function showWinner(buttons, show) {
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const best = ranked[0].score;
  const winners = ranked.filter((player) => player.score === best).map((player) => player.name);
  const list = make("ul", "scores final");
  for (const player of ranked) {
    // Your place is 1 plus how many people beat you, so ties share a place.
    const place = 1 + ranked.filter((other) => other.score > player.score).length;
    const row = make("li", place === 1 ? "first" : "");
    row.append(make("span", "", (["🥇", "🥈", "🥉"][place - 1] || place + ".") + " " + player.name));
    row.append(make("span", "", player.score));
    list.append(row);
  }
  playNotes([523, 659, 784, 1047]);
  show(
    make("h1", "", winners.length === 1 ? "🏆 " + winners[0] + " wins!" : "🏆 It's a tie!"),
    make("p", "", winners.length > 1 ? winners.join(", ") + " share the win!" : "What a brain!"),
    list, buttons,
  );
  throwConfetti(confettiPieces);
}

// ===== KEYBOARD: press 1, 2, 3 or 4 to answer =====
window.addEventListener("keydown", (event) => {
  if (event.repeat || event.target.tagName === "INPUT" || !["1", "2", "3", "4"].includes(event.key)) return;
  const answers = screen.querySelectorAll(".answers button");
  const picked = answers[Number(event.key) - 1];
  if (picked) picked.click();
});

showMenu();
