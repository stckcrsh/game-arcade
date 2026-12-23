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
let practiceSpot = null; // where your ninja stood when a lesson began
const fighting = () => screen === "fight";

startCoach([
  { words: "Walk with the arrows or WASD. On a phone, drag on the left side.",
    when: fighting,
    start: () => { practiceSpot = null; },
    done: () => {
      if (!practiceSpot) practiceSpot = { x: player.x, z: player.z };
      return Math.hypot(player.x - practiceSpot.x, player.z - practiceSpot.z) > 1.5;
    } },
  { words: "Press Space (or JUMP) to jump!",
    when: fighting, done: () => player.y > 0.3 },
  { words: "Press F (or PUNCH) to punch. 👊",
    when: fighting, done: () => player.punchTimer > 0 },
  { words: "Get close and punch the other ninja! Hurt ninjas fly farther, so knock them off the edge!",
    when: fighting, done: () => enemy.health < startHealth },
  { words: "Your purple SHADOW bar fills up by itself. When 1👥 lights up, press 1 (or 👥) for a Shadow Clone!",
    when: fighting, done: () => clone !== null },
  { words: "Keys 2 to 6 are more shadow powers: 👻 🔮 💨 ⚡ 🌑. Try one!",
    when: fighting,
    done: () => player.invisibleTimer > 0 || shadowBalls.length > 0 || player.dashTimer > 0 ||
      player.beamTimer > 0 || player.sneakTimer > 0 },
], "shadowFightsPractice", "top: 100px;");
