// ===== SPIN THE WHEEL =====
// Each space is a level, and how many times the normal points it pays.
// Add your own space here! It needs a level: easy, medium or hard.
const wheelSpaces = [
  { level: "easy", times: 1, color: "#5fe08a" },
  { level: "hard", times: 2, color: "#ffd23f" },
  { level: "medium", times: 1, color: "#ffb03a" },
  { level: "easy", times: 3, color: "#6cc8ff" },
  { level: "hard", times: 1, color: "#ff8fa8" },
  { level: "medium", times: 2, color: "#d9b3ff" },
];

function spaceName(space) {
  const name = space.level[0].toUpperCase() + space.level.slice(1);
  return space.times > 1 ? name + " ×" + space.times : name;
}

function makeWheel(whenLanded, whenStarted = () => {}) {
  const holder = make("div", "wheel-holder");
  const wheel = make("div", "wheel");
  const slice = 360 / wheelSpaces.length; // a whole circle is 360 degrees
  const colors = wheelSpaces.map((space, i) => space.color + " " + i * slice + "deg " + (i + 1) * slice + "deg");
  wheel.style.background = "conic-gradient(" + colors.join(", ") + ")";
  wheelSpaces.forEach((space, i) => {
    const label = make("div", "wheel-label");
    label.style.transform = "rotate(" + (i + 0.5) * slice + "deg)";
    label.append(make("span", "", spaceName(space)), make("small", "", "★".repeat(points[space.level] * space.times)));
    wheel.append(label);
  });

  const news = make("p", "wheel-news", "");
  news.setAttribute("role", "status");
  const button = makeButton("🎡 Spin!", "big", () => {
    button.disabled = true;
    whenStarted();
    const landed = Math.floor(Math.random() * wheelSpaces.length);
    // Go around 5 times, then stop with the middle of the space under the arrow.
    wheel.style.transform = "rotate(" + (360 * 5 - (landed + 0.5) * slice) + "deg)";
    setTimeout(() => {
      const space = wheelSpaces[landed];
      news.textContent = spaceName(space) + " for " + pointWord(points[space.level] * space.times) + "!";
      playNotes([392, 523]);
    }, spinSeconds * 1000);
    setTimeout(() => whenLanded(landed), spinSeconds * 1000 + 1200); // time to read where it stopped
  });
  wheel.style.transitionDuration = spinSeconds + "s";
  holder.append(make("div", "wheel-arrow", "▼"), wheel, news, button);
  return holder;
}

// ===== POWER CARDS =====
// Everybody gets one of each card for the whole game.
const cards = [
  { icon: "✂️", name: "Snip", about: "Cut 2 wrong answers" },
  { icon: "✌️", name: "Double", about: "Double points if right" },
  { icon: "🛟", name: "Second Try", about: "Miss once and go again" },
];
const SNIP = 0;
const DOUBLE = 1;
const SECOND_TRY = 2;

// For each card we remember which question it was used on. "" means you still have it.
function newCards() {
  return cards.map(() => "");
}

function isCardOn(player, card, questionId) {
  return Boolean(mode.cards) && player.cardsUsed[card] === questionId;
}

function makeCardRow(player, answerBox, whenPlayed) {
  const row = make("div", "cards");
  cards.forEach((card, i) => {
    const button = makeButton("", "card", () => {
      if (answerBox.classList.contains("locked")) return; // too late, you answered
      button.disabled = true;
      button.classList.add("played");
      playNotes([659, 880]);
      whenPlayed(i);
    });
    button.disabled = player.cardsUsed[i] !== "";
    button.append(make("span", "", card.icon + " " + card.name), make("small", "", card.about));
    row.append(button);
  });
  return row;
}

// Cross out an answer so nobody can pick it.
function crossOut(answer, question, answerBox) {
  question.gone.push(answer);
  const button = answerBox.children[question.answers.indexOf(answer)];
  button.disabled = true;
  button.className = "wrong";
}

// Leave the right answer and just one wrong one.
function snipAnswers(question, answerBox) {
  const wrong = question.answers.filter((answer) => answer !== question.right && !question.gone.includes(answer));
  for (const answer of shuffle(wrong).slice(1)) crossOut(answer, question, answerBox);
}

// ===== SPEED RACE =====
// Draw a line on the timer. Answer before the gold gets there to win the bonus.
function addSpeedLine(bar) {
  const line = make("span", "speed-line", "⚡");
  line.style.left = (1 - speedSeconds / answerSeconds) * 100 + "%";
  bar.append(line);
}
function makeSpeedHint() {
  return make("p", "note", "⚡ Answer in " + speedSeconds + " seconds for +" + speedBonus + "!");
}
