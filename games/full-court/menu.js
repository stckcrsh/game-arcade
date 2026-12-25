// ===== THE FIRST SCREEN: play the computer, host a room, or join a friend's room =====
const menuButtons = {
  title: [
    { label: "🤖 PLAY COMPUTER", x: 170, y: 335, wide: 300, tall: 64, color: "#f07818", press: () => startSolo() },
    { label: "🏠 HOST A ROOM", x: 490, y: 335, wide: 300, tall: 64, color: "#2a6ff0", press: () => goOnline(true) },
    { label: "🔑 JOIN WITH A CODE", x: 250, y: 415, wide: 460, tall: 64, color: "#1f9d6b", press: () => openJoinScreen() },
  ],
  join: [
    { label: "BACK", x: 150, y: 478, wide: 150, tall: 60, color: "#4a5478", press: () => { mode = "title"; } },
    { label: "ERASE", x: 320, y: 478, wide: 150, tall: 60, color: "#c2412d", press: () => { joinCode = joinCode.slice(0, -1); } },
    { label: "JOIN!", x: 490, y: 478, wide: 320, tall: 60, color: "#1f9d6b", press: () => joinTypedCode() },
  ],
  lobby: [
    { label: "LEAVE", x: 110, y: 58, wide: 120, tall: 46, color: "#c2412d", press: () => online.leave() },
  ],
};
// One button for every letter a made-up room code can have.
[..."ABCDEFGHJKLMNPQRSTUVWXYZ"].forEach((letter, i) => {
  menuButtons.join.push({
    label: letter, x: 150 + (i % 8) * 83, y: 262 + Math.floor(i / 8) * 68, wide: 76, tall: 60, color: "#2f3d78",
    press: () => addToCode(letter),
  });
});

// A link like index.html?room=ABCD already put the code in the box, so use it.
let joinCode = codeBox.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
if (joinCode) mode = "join";

function openJoinScreen() {
  joinCode = "";
  showOnlineNote("");
  mode = "join";
}
function addToCode(letter) { if (joinCode.length < 8) joinCode += letter; }
function joinTypedCode() {
  codeBox.value = joinCode;
  goOnline(false);
}

// Returns true if the tap landed on a button.
function tapMenu(spot) {
  const button = (menuButtons[mode] || []).find((b) => spot.x > b.x && spot.x < b.x + b.wide && spot.y > b.y && spot.y < b.y + b.tall);
  if (button) button.press();
  return Boolean(button);
}
// Typing a code on a real keyboard works too.
function typeCode(key) {
  if (/^[a-z0-9]$/.test(key)) addToCode(key.toUpperCase());
  if (key === "Backspace") joinCode = joinCode.slice(0, -1);
  if (key === "Enter") joinTypedCode();
  if (key === "Escape") mode = "title";
}

function drawMenuButtons() {
  for (const b of menuButtons[mode] || []) {
    panel(b.color, b.x, b.y, b.wide, b.tall);
    words(b.label, b.x + b.wide / 2, b.y + b.tall / 2 + 9, 25);
  }
}

function drawTitle() {
  panel("rgba(11,16,36,0.87)", 130, 50, 700, 500);
  words("🏀 FULL COURT", 480, 122, 58, "#ffb703");
  words("Arrows = move anywhere      A = run", 480, 175, 23);
  words("Hold S = shoot. Let go in the GREEN!", 480, 211, 23, "#2bdc5a");
  words("D = pass, steal, or call for the ball", 480, 247, 23);
  words("On a phone: joystick and buttons", 480, 282, 19, "#b8c4ee");
  words("Host a room to get a code. Tell your friends the code!", 480, 515, 20, "#80ffdb");
  if (onlineNote) words(onlineNote, 480, 318, 19, "#ffe066");
}

function drawJoin() {
  panel("rgba(11,16,36,0.93)", 110, 30, 740, 530);
  words("TYPE YOUR FRIEND'S ROOM CODE", 480, 80, 28);
  const boxes = Math.max(4, joinCode.length);
  for (let i = 0; i < boxes; i++) {
    const x = 480 + (i - boxes / 2) * 78;
    panel(joinCode[i] ? "#ffffff" : "rgba(255,255,255,0.2)", x + 4, 105, 70, 84);
    if (joinCode[i]) words(joinCode[i], x + 39, 166, 50, "#ffb703");
  }
  words(onlineNote || "Tap the letters or use your keyboard", 480, 232, 20, onlineNote ? "#ffe066" : "#b8c4ee");
}
