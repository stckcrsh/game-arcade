// ===== THE GET OUT BUTTON: a quick way out of the train, the maze or the station =====
const outButton = document.getElementById("outButton");

// What are you inside right now? An empty answer means you're already outside.
function whereAreYou() {
  if (aboard) return "train";
  if (mode === "walking" && insideMaze(explorer.x, explorer.z)) return "maze";
  if (youAreInHall()) return "station";
  return "";
}

function getOut() {
  const place = whereAreYou();
  if (place === "train") {
    if (mode === "station" || mode === "riding") hopOffOrOn(); // a moving train stops first
    else if (mode !== "stopping") {
      message = "Wait a moment, then try again!";
      messageLeft = 2;
    }
    return;
  }
  if (place === "maze") popOutTo(mazeMiddle.x, mazeMiddle.z - mazeHalf - 4, "You're out of the maze!");
  if (place === "station") popOutTo(0, -5, "You're outside the station!");
}

function popOutTo(x, z, words) {
  Object.assign(explorer, { x, z, facing: Math.PI, jump: floorAt(x, z), jumpSpeed: 4 }); // land with a little hop
  camera.yaw = 0;
  touchSpot = null;
  message = words;
  messageLeft = 3;
  beep(520, 0.1); beep(780, 0.2, 0.08, 0.08);
}

// Only show the button when there is something to get out of.
function updateOutButton() {
  outButton.hidden = whereAreYou() === "";
}
