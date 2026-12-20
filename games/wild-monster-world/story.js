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
  pen.fillStyle = "#1b2148";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 40; i++) circle((i * 197) % 800, (i * 89) % 300, 2, "white");
  oval(400, 430, 600, 100, "#2f5d46");

  if (scene < 2) drawLibrary();
  if (scene === 1) {
    const part = Math.min(1, sceneTime / 1.2);
    const x = 60 + 340 * part;
    const y = 30 + 170 * part;
    shape([[x - 110, y - 60], [x + 8, y - 12], [x - 8, y + 12]], "#ff9b3d");
    circle(x, y, part === 1 ? 45 + Math.sin(sceneTime * 8) * 8 : 18, "#ffe66d");
  }
  if (scene === 2) {
    shape([[400, 355], [230, 325], [230, 385], [400, 415], [570, 385], [570, 325]], "#f5efe0");
    const rise = Math.min(1, sceneTime / 1.2);
    starters.forEach((monster, i) => {
      const x = 400 + (i - 1.5) * 165 * rise;
      const y = 340 - 160 * rise + Math.sin(sceneTime * 4 + i) * 10;
      drawMonster(monster, x, y, 0.3 + rise);
    });
  }
  if (scene === 3) {
    Object.values(wildMonsters).forEach((monster, i) => {
      const hop = Math.abs(Math.sin(sceneTime * 4 + i)) * 14;
      drawMonster(monster, 90 + i * 100 + (i > 2 ? 120 : 0), 290 - hop, 0.9);
    });
    drawPlayer();
  }

  pen.fillStyle = "#10181f";
  pen.fillRect(0, 410, canvas.width, 90);
  words(storyWords[scene], 400, 448, 28, "white");
  words("Tap or press Space", 400, 482, 18, "#ffd166");
}

function drawLibrary() {
  pen.fillStyle = "#a9755a";
  pen.fillRect(280, 230, 240, 130);
  shape([[260, 230], [400, 160], [540, 230]], "#71404a");
  pen.fillStyle = "#ffd166";
  for (const x of [305, 450]) pen.fillRect(x, 265, 45, 45);
  pen.fillStyle = "#4b2c33";
  pen.fillRect(378, 290, 44, 70);
  words("LIBRARY", 400, 218, 20, "white");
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
