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
let practiceSpot = null;  // where the creature stood when a lesson began
let practiceLevel = 0;    // which level you were on when a lesson began

startCoach([
  { words: "Move with the arrow keys. On a phone, touch and drag.",
    start: () => { practiceSpot = { x: player.x, y: player.y }; },
    done: () => Math.hypot(player.x - practiceSpot.x, player.y - practiceSpot.y) > 60 },
  { words: "Press Space (or JUMP) to jump. Press it again in the air to double jump!",
    done: () => player.up > 0 },
  { words: "You can't die! 😐 Touch a trap to grab it. It will float around you.",
    done: () => carrying.length > 0 },
  { words: "Walk into the green mixing pot with your traps. The RIGHT mix knocks you out!",
    done: () => tries > 0 },
  { words: "Wrong mix? It tells you how many were right. Keep trying until you fall asleep! 💤",
    start: () => { practiceLevel = levelNumber; },
    done: () => asleep > 0 || levelNumber !== practiceLevel },
], "cantDiePractice", "top: 10px;");
