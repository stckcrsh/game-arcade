// ===== PRACTICE COACH: the tutorial! =====
// A yellow box shows one lesson at a time. Each lesson has:
//   words: what the box says
//   done:  a check. When it says true, the coach moves on to the next lesson.
//   start: (you can leave it out) runs when the lesson begins, to remember things
//   when:  (you can leave it out) the box only shows while this says true
// After the last lesson, this browser remembers it (localStorage), so it won't
// show again. Tap ✕ to skip. To see it again, change the saveName below.

function startCoach(lessons, saveName, where) {
  if (localStorage.getItem(saveName) === "done") return;

  const box = document.createElement("div");
  box.style.cssText = "position: fixed; left: 50%; transform: translateX(-50%); z-index: 1000;" +
    "max-width: 90vw; box-sizing: border-box; padding: 10px 46px 10px 16px; border: 3px solid #1b1440;" +
    "border-radius: 14px; background: #ffe14d; color: #1b1440; text-align: center;" +
    "font: bold 18px system-ui, sans-serif; box-shadow: 0 4px 0 #1b1440;" + where;
  const words = document.createElement("span");
  const skip = document.createElement("button");
  skip.textContent = "✕";
  skip.title = "Skip practice";
  skip.style.cssText = "position: absolute; right: 6px; top: 50%; transform: translateY(-50%);" +
    "width: 32px; height: 32px; border: 0; border-radius: 50%; background: #1b1440; color: white;" +
    "font: bold 16px system-ui, sans-serif; cursor: pointer; touch-action: manipulation;";
  box.append(words, skip);
  document.body.append(box);
  // Taps on the box shouldn't also jump, steer or shoot in the game.
  for (const name of ["pointerdown", "mousedown", "touchstart"]) {
    box.addEventListener(name, (event) => event.stopPropagation());
  }

  let step = -1;
  let finished = false;
  function finish() {
    finished = true;
    localStorage.setItem(saveName, "done");
    box.remove();
  }
  skip.addEventListener("click", finish);

  function nextLesson() {
    step += 1;
    if (step >= lessons.length) {
      words.textContent = "🎓 Practice done! Have fun!";
      setTimeout(finish, 3000);
      return;
    }
    if (lessons[step].start) lessons[step].start();
    words.textContent = "🎓 " + lessons[step].words + " (" + (step + 1) + "/" + lessons.length + ")";
  }
  nextLesson();

  // 5 times a second, check if the lesson is done.
  // "try" means: if the check breaks, don't stop the whole game, just try again later.
  function check() {
    if (finished) return;
    const lesson = lessons[step];
    if (lesson) {
      try {
        box.hidden = lesson.when ? !lesson.when() : false;
        if (lesson.done()) nextLesson();
      } catch (problem) { /* the game isn't ready yet */ }
    }
    setTimeout(check, 200);
  }
  check();
}

// ===== THIS GAME'S LESSONS: change the words or add your own! =====
const inAMatch = () => mode !== "menu";

startCoach([
  { words: "Pick a toy card (1-5). Then HOLD your finger on a lane (or hold Space) to wind it up. Let go to send it marching! Toys cost army points ⚙️.",
    when: inAMatch, done: () => match.toys.some((toy) => toy.side === mySide) },
  { words: "Hold longer = more spring 🔑 = the toy walks farther before it falls over. Try a big wind-up!",
    // Done when one of your toys has almost a full spring (it was wound up a lot).
    when: inAMatch, done: () => match.toys.some((toy) =>
      toy.side === mySide && toy.wind / toyKinds[toy.kind].wind > 0.85) },
  { words: "Toys unwind and fall over when their spring runs out. Get one all the way across for a point!",
    when: inAMatch, done: () => match.score[mySide] > 0 },
  { words: "First to 10 points wins! Watch out for toys with special tricks, like one that destroys whatever it touches. 💥",
    when: inAMatch, done: () => match.phase === "over" },
], "windupClashPractice", "top: 10px;");
