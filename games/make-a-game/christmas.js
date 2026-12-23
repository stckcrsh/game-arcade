// ===== CHRISTMAS: snow, Santa hats and a night sky =====
// The on/off switch is christmasMode, at the top of game.js.

// ===== CHRISTMAS SETTINGS: change these and see what happens! =====
const christmasSky = "#1a2a5a"; // a dark blue night sky
const snowflakeCount = 80;      // how many snowflakes fall at once
const snowSpeed = 60;           // how fast they fall

// Make the snowflakes: each one has a spot, a size and its own speed.
const snowflakes = [];
for (let i = 0; i < snowflakeCount; i++) {
  snowflakes.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: 1 + Math.random() * 3,
    speed: 0.5 + Math.random(), // some fall fast, some slow
  });
}

// Every moment, move each snowflake down a bit and draw it.
function drawSnow(seconds) {
  pen.fillStyle = "rgba(255,255,255,0.85)";
  for (const flake of snowflakes) {
    flake.y += snowSpeed * flake.speed * seconds;
    flake.x += Math.sin(flake.y / 30) * 0.4; // a little wiggle side to side
    // Fell off the bottom? Start again at the top.
    if (flake.y > canvas.height) {
      flake.y = -5;
      flake.x = Math.random() * canvas.width;
    }
    pen.beginPath();
    pen.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
    pen.fill();
  }
}

// A red Santa hat with a white pom-pom, on top of the platformer runner.
function drawSantaHat(x, y) {
  pen.fillStyle = "white"; // the fluffy band
  pen.fillRect(x - 2, y - 4, playerSize + 4, 6);
  pen.fillStyle = "red";
  pen.beginPath();
  pen.moveTo(x, y - 4);
  pen.lineTo(x + playerSize, y - 4);
  pen.lineTo(x + playerSize + 8, y - 20); // the floppy tip
  pen.fill();
  pen.fillStyle = "white"; // the pom-pom
  pen.beginPath();
  pen.arc(x + playerSize + 8, y - 20, 4, 0, Math.PI * 2);
  pen.fill();
}

// The title gets Christmas emoji too.
if (christmasMode) document.querySelector("h1").textContent = "🎄 Make a Game 🎅";
