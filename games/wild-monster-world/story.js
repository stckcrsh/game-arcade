// ===== CUTSCENE: the story at the start =====
// Change the words here to change the story!
const storyWords = [
  "Once, monsters only lived in storybooks.",
  "Then a falling star hit the old library...",
  "The books flew open. The monsters became REAL!",
  "Now they hide all over. Can you find them all?",
];
let scene = 0;
let sceneTime = 0; // seconds this scene has been showing, used to move things
let storySeen = false;

function startStory() {
  scene = 0;
  sceneTime = 0;
  screen = "story";
}

function nextScene() {
  scene += 1;
  sceneTime = 0;
  if (scene < storyWords.length) return;
  storySeen = true;
  screen = starter ? "walk" : "choose";
  saveGame();
}

function drawStory() {
  startFrame([0, 5, 20], [0, 2.5, 0], "#1b2148");
  for (let i = 0; i < 45; i++) { // stars
    shape3D("ball", ((i * 197) % 600) / 10 - 30, 5 + ((i * 89) % 160) / 10, -25, 0.1, 0.1, 0.1, "#ffffff", 1);
  }
  shape3D("box", 0, -0.5, 0, 400, 1, 400, "#2f5d46");

  if (scene < 2) drawLibrary();
  if (scene === 1) {
    const part = Math.min(1, sceneTime / 1.2);
    const size = part === 1 ? 1.7 + Math.sin(sceneTime * 8) * 0.3 : 0.6;
    for (let i = 0; i < 6; i++) { // the falling star and its tail
      const spot = Math.max(0, part - i * 0.06);
      const ball = size - i * 0.09;
      shape3D("ball", -14 + 14 * spot, 12 - 6.5 * spot, 0, ball, ball, ball, i ? "#ff9b3d" : "#ffe66d", 1);
    }
  }
  if (scene === 2) {
    for (const side of [-1, 1]) { // a big open book
      save3D();
      move3D(side * 2.2, 0.6, 2);
      turnZ(side * 0.2);
      shape3D("box", 0, 0, 0, 4.4, 0.3, 4, "#8a3b4a");
      shape3D("box", 0, 0.2, 0, 4.1, 0.25, 3.7, "#f5efe0", 0.5);
      restore3D();
    }
    const rise = Math.min(1, sceneTime / 1.2);
    starters.forEach((monster, i) => {
      const height = 1 + rise * 2.8 + Math.sin(sceneTime * 4 + i) * 0.25;
      drawMonster3D(monster, (i - 1.5) * 4.6 * rise, 0.5, Math.sin(sceneTime * 2 + i) * 0.4, 0.3 + rise * 0.8, height);
    });
  }
  if (scene === 3) {
    Object.values(wildMonsters).forEach((monster, i) => {
      const hop = Math.abs(Math.sin(sceneTime * 4 + i)) * 0.7;
      drawMonster3D(monster, (i - 2.5) * 3.1 + (i > 2 ? 1 : -1), 0, 0, 1, hop);
    });
    drawPlayer3D(0, 1.5, 0, false);
  }
  finishFrame();

  if (scene === 0) words("MONSTER BASH", 400, 75, 58, "#ffd166");
  pen.fillStyle = "#10181f";
  pen.fillRect(0, 410, canvas.width, 90);
  words(storyWords[scene], 400, 448, 28, "white");
  words("Tap or press Space", 400, 482, 18, "#ffd166");
}

function drawLibrary() {
  shape3D("box", 0, 1.6, -1, 8, 3.2, 4, "#a9755a");
  save3D();
  move3D(0, 3.2, -1);
  turnY(Math.PI / 14);
  shape3D("cone", 0, 0, 0, 5.6, 2.4, 4, "#71404a");
  restore3D();
  for (const x of [-2.5, 2.5]) shape3D("box", x, 1.7, 1.05, 1.4, 1.4, 0.1, "#ffd166", 1);
  shape3D("box", 0, 1.1, 1.05, 1.4, 2.2, 0.1, "#4b2c33");
  for (const x of [-1.1, 1.1]) shape3D("tube", x, 0, 1.4, 0.2, 2.8, 0.2, "#f5efe0");
  shape3D("box", 0, 2.9, 1.4, 3, 0.3, 0.6, "#f5efe0");
}

// ===== TUTORIAL: one little job at a time =====
const tutorial = [
  { job: "walk", text: "Walk with the arrow keys, or touch and drag" },
  { job: "coin", text: "Walk over a gold coin to pick it up" },
  { job: "buy", text: "Open the Shop and buy a Bubble" },
  { job: "catch", text: "Touch a wild monster, then throw a Bubble" },
  { job: "area", text: "Walk off the side to find a new area" },
  { job: "teleport", text: "Open the Map and teleport" },
  { job: "battle", text: "Find a battler, say Yes, and battle!" },
];
let tutorialStep = 0;

// Call this when the player does something. It only counts if it's the current job.
function finishStep(job) {
  const now = tutorial[tutorialStep];
  if (!now || now.job !== job) return;
  tutorialStep += 1;
  if (tutorialStep === tutorial.length) showMessage("Tutorial done! Find them all!");
  saveGame();
}

function drawTutorial() {
  const now = tutorial[tutorialStep];
  if (!now) return;
  pen.fillStyle = "#ffd166";
  pen.fillRect(110, 425, 580, 36);
  words(tutorialStep + 1 + "/" + tutorial.length + "  " + now.text, 400, 450, 20, "#222");
}
