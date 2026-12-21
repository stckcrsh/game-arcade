// ===== TEACHING SETTINGS: change these numbers and see what happens! =====
const moneyPerKid = 2;      // dollars each kid pays for one lesson
const kidSize = 0.65;       // how big the kids are next to you (1 = same size)
const handWaitShortest = 1; // seconds before the next kid raises their hand...
const handWaitLongest = 3;  // ...somewhere between these two

// ===== THE KIDS =====
// They are dancers too, just smaller, so drawDancer can draw them.
function makeKid(x, hair, skin, shirt) {
  return {
    x, facing: -1, kickTimer: 0, walkTime: 0, move: null, moveTimer: 0,
    colors: { hair, skin, shirt, pants: "#333", shoes: "white" },
    handUp: false,
  };
}
const kids = [
  makeKid(330, "orange", "#ffdbac", "limegreen"),
  makeKid(430, "black", "#8d5524", "gold"),
  makeKid(530, "#f5deb3", "#f1c27d", "deepskyblue"),
  makeKid(630, "#5a3214", "#c68642", "tomato"),
];

// What is happening in the class right now:
//   "waiting" - nobody has their hand up yet
//   "hand"    - a kid has their hand up; call on them!
//   "move"    - the kid said which move they want; do it!
//   "copying" - all the kids are copying your move
let classStage = "waiting";
let classTimer = 2;
let chosenKid = null;
let wantedMove = null;
let kidWords = "";   // what the chosen kid is saying
let kidWordsTimer = 0;

function randomBetween(smallest, biggest) {
  return smallest + Math.random() * (biggest - smallest);
}

// Call on the kid with their hand up. They pick a move to learn.
function callOnKid() {
  if (classStage !== "hand") return;
  chosenKid.handUp = false;
  wantedMove = danceMoves[Math.floor(Math.random() * danceMoves.length)];
  kidWords = wantedMove.button + " Teach me " + wantedMove.name.toUpperCase() + "!";
  kidWordsTimer = 99; // keep saying it until you do the move
  classStage = "move";
}

// You did a dance move inside the studio. Is it the one the kid wanted?
function teachMove(name) {
  if (classStage !== "move") return;
  if (name !== wantedMove.name) {
    kidWords = "No, " + wantedMove.button + " " + wantedMove.name.toUpperCase() + "!";
    return;
  }
  // Right move! Everyone copies you, and every kid pays for the lesson.
  for (const kid of kids) {
    kid.move = name === "kick" ? null : name;
    kid.kickTimer = name === "kick" ? kickTime : 0;
    kid.moveLength = moveTime;
    kid.moveTimer = name === "kick" ? 0 : moveTime;
  }
  const earned = moneyPerKid * kids.length;
  money += earned;
  addPopup("+$" + earned, chosenKid.x, groundY - 150, "lime");
  kidWords = "Yay! Thank you!";
  kidWordsTimer = 1.2;
  classStage = "copying";
  classTimer = moveTime + 0.4;
}

// Tapping a kid with their hand up calls on them.
function tapKid(spot) {
  if (classStage !== "hand") return false;
  if (Math.abs(spot.x - chosenKid.x) < 35 && spot.y > groundY - 110 && spot.y < groundY) {
    callOnKid();
    return true;
  }
  return false;
}

function updateKids(seconds) {
  for (const kid of kids) {
    kid.kickTimer -= seconds;
    kid.moveTimer -= seconds;
    kid.facing = player.x < kid.x ? -1 : 1; // kids always look at their teacher
  }
  kidWordsTimer -= seconds;
  classTimer -= seconds;

  if (classStage === "waiting" && classTimer <= 0) {
    chosenKid = kids[Math.floor(Math.random() * kids.length)];
    chosenKid.handUp = true;
    classStage = "hand";
  }
  if (classStage === "hand" && keysDown.ArrowUp) callOnKid();
  if (classStage === "copying" && classTimer <= 0) {
    classStage = "waiting";
    classTimer = randomBetween(handWaitShortest, handWaitLongest);
  }
}

function drawKids() {
  for (const kid of kids) {
    if (!has3D) { // with 3D, the kids are drawn in world3d.js instead
      // Shrink each kid toward their own feet, so they still stand on the floor.
      pen.save();
      pen.translate(kid.x, groundY);
      pen.scale(kidSize, kidSize);
      pen.translate(-kid.x, -groundY);
      drawDancer(kid);
      pen.restore();
    }

    if (kid.handUp) {
      const bob = Math.sin(discoSpin * 10) * 4;
      pen.font = "28px system-ui";
      pen.textAlign = "center";
      pen.fillText("✋", kid.x, groundY - 100 + bob);
    }
  }
  if (kidWordsTimer > 0 && chosenKid) drawSpeechBubble(kidWords, chosenKid.x, groundY - 120);
  drawClassHint();
}

function drawSpeechBubble(words, x, y) {
  pen.font = "bold 16px system-ui";
  const width = pen.measureText(words).width + 20;
  const left = keepBetween(x - width / 2, 5, canvas.width - width - 5);
  pen.fillStyle = "white";
  pen.beginPath();
  pen.roundRect(left, y - 26, width, 34, 10);
  pen.fill();
  pen.strokeStyle = "#6a1b9a";
  pen.lineWidth = 2;
  pen.stroke();
  pen.fillStyle = "#222";
  pen.textAlign = "center";
  pen.fillText(words, left + width / 2, y - 4);
}

// A little line above the mirror telling you what to do next.
function drawClassHint() {
  const hints = {
    waiting: "Wait for a hand to go up...",
    hand: "Call on them: press ↑ or tap them",
    move: "Do the move they asked for!",
    copying: "Everyone is copying you!",
  };
  pen.font = "bold 18px system-ui";
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.fillText(hints[classStage], 480, 205);
}
