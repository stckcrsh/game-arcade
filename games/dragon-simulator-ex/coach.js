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
let practiceSpot = null;   // where the dragon was when a lesson began
let practiceCoins = 0;     // how many coins you had when a lesson began
const isPlaying = () => mode === "playing";

startCoach([
  { words: "Slide your thumb, or use the arrows or WASD, to fly around.",
    when: isPlaying,
    start: () => { practiceSpot = null; },
    done: () => {
      if (!practiceSpot) practiceSpot = { x: dragon.x, z: dragon.z };
      return Math.hypot(dragon.x - practiceSpot.x, dragon.z - practiceSpot.z) > 8;
    } },
  { words: "Hold Space or the breath button to breathe on enemies! 🔥",
    when: isPlaying, done: () => dragon.breathing },
  { words: "Press E or TAIL to whip your tail. It knocks enemy shots away!",
    when: isPlaying, done: () => dragon.tailTimer > 0 },
  { words: "Press Q or LAND to land with a STOMP. Press it again to fly.",
    when: isPlaying, done: () => !dragon.flying },
  { words: "Beat enemies and grab their coins. Spend them on new breaths in the SHOP (Esc)! 🪙",
    when: isPlaying,
    start: () => { practiceCoins = treasure.coins; },
    done: () => treasure.coins > practiceCoins },
], "dragonSimulatorPractice", "top: 60px;");
