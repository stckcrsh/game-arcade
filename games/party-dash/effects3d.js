// ===== EFFECTS: coins, confetti, sparkles and dust =====
// Effects aren't part of the rules. Each device watches the players and makes
// its own effects when something changes, so online guests see them too.

// ===== EFFECT SETTINGS =====
const gravity = 9;          // how fast bits fall back down
const confettiCount = 60;   // bits of confetti when someone gets a star

const bits = [];    // tiny flying things: coins, confetti, dust, sparkles
const floaters = []; // words that float up, like "+6"
const seen = { coins: [], stars: [], hop: [], message: "", lastTime: 0 };

// Throw a bunch of bits out from one spot.
function burst(x, y, z, count, colors, speed, glow = 0, size = 0.1, life = 1.2) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6);
    bits.push({
      x, y, z, vx: Math.cos(a) * s, vy: speed * (0.8 + Math.random()), vz: Math.sin(a) * s,
      color: colors[i % colors.length], glow, size, life, maxLife: life, spin: Math.random() * 6,
    });
  }
}

function floatText(x, y, z, text, color) {
  floaters.push({ x, y, z, text, color, life: 1.6 });
}

// Where a player's feet are, in 3D.
function feet3D(i) {
  const spot = playerSpot(i);
  return { x: to3D(spot.x), y: 0.3 + spot.height / 30, z: to3D(spot.y + 10 + spot.height) };
}

function watchForEffects(now) {
  // If we weren't looking at the board for a bit (menu, mini-game), just catch up quietly.
  const quiet = now - seen.lastTime > 0.5 || seen.coins.length !== players.length;
  seen.lastTime = now;
  players.forEach((player, i) => {
    if (!quiet) {
      const f = feet3D(i);
      const coinChange = player.coins - seen.coins[i];
      if (coinChange > 0) {
        burst(f.x, f.y + 1, f.z, Math.min(20, coinChange * 2), ["#ffd700", "#ffea70"], 3, 0.4, 0.12);
        floatText(f.x, f.y + 2.4, f.z, "+" + coinChange + " 🪙", "#ffe066");
        setMood(i, "happy", now);
        flyToScore(i, "🪙", Math.min(6, coinChange), f, now);
      }
      if (coinChange < 0) {
        burst(f.x, f.y + 1, f.z, 8, ["#9a8a5a", "#ffd700"], 1.5, 0, 0.1);
        floatText(f.x, f.y + 2.4, f.z, coinChange + " 🪙", "#ff6b6b");
        setMood(i, "sad", now);
        if (i === turn) shakeCamera(0.12, now);
      }
      if (player.stars > seen.stars[i]) {
        burst(f.x, f.y + 1.5, f.z, confettiCount, ["#ff3b6b", "#ffd700", "#2f7bff", "#22b866", "#b05cff", "#ffffff"], 5, 0.2, 0.12, 2.2);
        floatText(f.x, f.y + 3, f.z, "⭐ STAR! ⭐", "#ffd700");
        setMood(i, "star", now);
        flyToScore(i, "⭐", 1, f, now);
        shakeCamera(0.2, now);
      }
      // Hopping leaves a sparkly trail in your color.
      if (player.hop < 1 && player.from !== undefined) {
        bits.push({ x: f.x, y: f.y + 0.5, z: f.z, vx: 0, vy: 1, vz: 0, color: playerColors[i], glow: 0.7, size: 0.12, life: 0.5, maxLife: 0.5, spin: Math.random() * 6 });
      }
      // Just landed a hop: a little puff of dust and a squish.
      if (seen.hop[i] < 1 && player.hop >= 1) {
        burst(f.x, 0.35, f.z, 6, ["#e8d6a8", "#d9c28f"], 1.2, 0, 0.09, 0.6);
        squish[i] = 0.9;
        addThump(player.space, now);
      }
    }
    seen.coins[i] = player.coins;
    seen.stars[i] = player.stars;
    seen.hop[i] = player.hop;
  });
  // Something lucky happened: purple and green sparkles.
  if (!quiet && message !== seen.message && message.startsWith("❓") && players[turn]) {
    const f = feet3D(turn);
    burst(f.x, f.y + 1, f.z, 30, ["#b05cff", "#22b866", "#ffffff"], 3.5, 1, 0.09, 1.4);
  }
  seen.message = message;
}

function drawEffects3D(now) {
  const seconds = 1 / 60; // effects just move a little each frame
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.life -= seconds;
    if (b.life <= 0) { bits.splice(i, 1); continue; }
    b.vy -= gravity * seconds;
    b.x += b.vx * seconds; b.y += b.vy * seconds; b.z += b.vz * seconds;
    if (b.y < 0.3) { b.y = 0.3; b.vy *= -0.4; b.vx *= 0.7; b.vz *= 0.7; } // bounce on the ground
    const s = b.size * Math.min(1, (b.life / b.maxLife) * 2);
    save3D();
    move3D(b.x, b.y, b.z);
    turnY(b.spin + now * 4); // spinning, like coins and confetti do
    shape3D("box", 0, 0, 0, s * 1.6, s * 0.4, s * 1.6, b.color, b.glow);
    restore3D();
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= seconds;
    if (f.life <= 0) { floaters.splice(i, 1); continue; }
    label3D(f.x, f.y + (1.6 - f.life) * 1.2, f.z, f.text, 30, f.color, true, f.life);
  }
}
