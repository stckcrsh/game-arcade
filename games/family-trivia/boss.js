// ===== THE BRAIN BOSS =====
// After the last round, whoever is winning gets one tough question.
// If people are tied for first, they all have to fight the boss.
// (The numbers bossPrize and bossPenalty are in the settings in game.js.)

function findLeaders(list) {
  const best = Math.max(...list.map((player) => player.score));
  // Nobody has any points? Then nobody is winning, so the boss stays home.
  return best > 0 ? list.filter((player) => player.score === best) : [];
}

// Change the score and say how much it changed. A score never goes below zero.
function scoreBoss(player, beatIt) {
  const before = player.score;
  player.score = Math.max(0, before + (beatIt ? bossPrize : -bossPenalty));
  return player.score - before;
}

function makeBossIntro(names) {
  return [
    make("div", "logo boss-face", "👾"),
    make("h1", "", "Boss question!"),
    make("h2", "", names.join(" and ") + (names.length === 1 ? " is" : " are") + " winning!"),
    make("p", "", "Beat the Brain Boss: +" + bossPrize + " points. Miss: −" + bossPenalty + " points!"),
  ];
}

// ----- Sharing one screen -----
function showBossFight(fighters) {
  const [fighter, ...others] = fighters; // with a tie, they go one at a time
  if (!fighter) { showLocalWinner(); return; }
  showScreen(
    ...makeBossIntro([fighter.name]),
    makeButton("Fight the boss!", "big", () => askBossQuestion(fighter, others)),
  );
}

function askBossQuestion(fighter, others) {
  const topic = shuffle(mode.topics)[0];
  const { text, choices, fact } = readQuestion(drawQuestion(findPile(topic, "hard", fighter.isGrownUp)));
  const question = { text, right: choices[0], fact, answers: mixChoices(choices).map((n) => choices[n]), missed: null };
  const bar = make("div", "timer");
  const barFill = make("div");
  bar.append(barFill);

  function finish(answer) {
    clearInterval(timerId);
    const beatIt = answer === question.right;
    const change = scoreBoss(fighter, beatIt);
    playNotes(beatIt ? [523, 659, 784, 1047] : [220, 165, 110]);
    const message = beatIt
      ? "🎉 " + fighter.name + " beat the boss! +" + pointWord(change)
      : "👾 The boss wins! " + fighter.name + " loses " + pointWord(-change);
    const next = makeButton(others.length ? "Next fighter" : "See who won!", "big", () => showBossFight(others));
    showResult(question, message, next, players.indexOf(fighter));
  }

  showScreen(
    make("p", "", "👾 BOSS QUESTION • " + topic.name),
    make("h2", "", fighter.name + " against the boss"),
    bar, makeQuestionCard(question.text), makeAnswers(question, finish),
  );
  startTimer(answerSeconds, barFill, () => finish(null));
}
