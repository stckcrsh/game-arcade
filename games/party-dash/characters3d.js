// ===== THE CHARACTERS =====
// Players pick their animal (the list is in game.js). Each body is in
// the player's color, so you can match them to the scoreboard.
// The front of a character points toward +z (toward the camera).
// crown is how high the crown sits on that animal's head.

// How much each player is squished right now (from landing a hop).
const squish = [0, 0, 0, 0];

function drawPlayer3D(i, now) {
  const player = players[i];
  const spot = playerSpot(i);
  const x = to3D(spot.x), z = to3D(spot.y + 10 + spot.height), up = spot.height / 30;
  const hopping = player.hop < 1 && player.from !== undefined;

  // While hopping, turn to face the way you're going. Otherwise face the camera.
  let facing = lookToward(i);
  if (hopping) {
    const from = spaces[player.from], to = spaces[player.space];
    facing = Math.atan2(to.x - from.x, to.y - from.y);
  }
  // playerPose (animate.js) says how to bounce, lean, flip and spin right now.
  const pose = playerPose(i, now, hopping, facing);
  // Squish when you land.
  squish[i] = Math.max(0, squish[i] - 0.05);
  const squash = squish[i], wide = 1 / Math.sqrt(pose.tall); // taller means thinner, like jelly

  shape3D("disc", x, 0.27, z, 0.5 - up * 0.1, 1, 0.35, "#000000", 0, 0.3); // shadow on the ground
  save3D();
  move3D(x, 0.26 + up + pose.up, z);
  turnY(faceNow[i] + pose.spin);
  move3D(0, 0.7, 0); // somersault around your middle, not your feet
  turnX(pose.flip);
  move3D(0, -0.7, 0);
  turnX(pose.tip);
  turnZ(pose.lean);
  stretch3D((1 + squash * 0.3) * wide, (1 - squash * 0.35) * pose.tall, (1 + squash * 0.3) * wide);
  const blink = (now + i * 1.3) % 3.5 < 0.12; // everyone blinks now and then
  const walk = hopping ? Math.sin(player.hop * Math.PI) : 0;
  const model = characterModels[characters[player.character].name];
  model.draw(playerColors[i], blink, walk, now);
  if (isLeader(i)) drawCrown(model.crown, now);
  restore3D();
  label3D(x, 2.3 + up + pose.up, z, emojiOf(i), 22, "white", false);
}

// The leader is whoever has the most stars (and at least one).
function isLeader(i) {
  const most = Math.max(...players.map((p) => p.stars));
  return most > 0 && players[i].stars === most;
}

// Two eyes: white, a black middle and a tiny shine. Blinking squashes them flat.
function drawEyes(spread, y, z, size, blink) {
  const tall = blink ? 0.15 : 1;
  for (const side of [-1, 1]) {
    shape3D("ball", side * spread, y, z, size, size * 1.25 * tall, size * 0.6, "#ffffff");
    if (!blink) {
      shape3D("ball", side * spread, y - size * 0.1, z + size * 0.45, size * 0.55, size * 0.7, size * 0.3, "#111111");
      shape3D("ball", side * spread + size * 0.2, y + size * 0.25, z + size * 0.6, size * 0.18, size * 0.18, size * 0.1, "#ffffff");
    }
  }
}

function drawFrog(color, blink, walk, now) {
  shape3D("ball", 0, 0.45, 0, 0.58, 0.45, 0.52, color); // round body
  shape3D("ball", 0, 0.38, 0.25, 0.42, 0.32, 0.32, "#c8f7a8"); // light belly
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.24, 0.88, 0.08, 0.2, 0.2, 0.2, color); // eye bumps on top
    shape3D("ball", side * 0.33, 0.55, 0.44, 0.07, 0.05, 0.03, "#ff8fb1"); // pink cheeks
    shape3D("ball", side * 0.3, 0.06 + walk * 0.2, 0.25, 0.22, 0.08, 0.28, "#22a322"); // big feet
    shape3D("ball", side * 0.5, 0.3, 0.25, 0.1, 0.12, 0.1, color); // hands
  }
  drawEyes(0.24, 0.92, 0.2, 0.13, blink);
  shape3D("box", 0, 0.52, 0.5, 0.38, 0.035, 0.03, "#1d6b1d"); // a wide smile
}

function drawCat(color, blink, walk, now) {
  shape3D("ball", 0, 0.42, 0, 0.42, 0.45, 0.4, color);
  shape3D("ball", 0, 0.38, 0.25, 0.28, 0.3, 0.2, "#ffffff"); // white tummy
  shape3D("ball", 0, 1.12, 0, 0.4, 0.37, 0.38, color); // head
  shape3D("ball", 0, 1.0, 0.3, 0.19, 0.12, 0.12, "#ffffff"); // muzzle
  shape3D("ball", 0, 1.08, 0.41, 0.06, 0.045, 0.04, "#ff7aa8"); // nose
  for (const side of [-1, 1]) {
    shape3D("cone", side * 0.23, 1.35, 0, 0.14, 0.32, 0.1, color); // ears
    shape3D("cone", side * 0.23, 1.37, 0.04, 0.07, 0.2, 0.05, "#ffb3c8"); // pink inside the ears
    shape3D("box", side * 0.3, 1.02, 0.33, 0.28, 0.015, 0.015, "#333333"); // whiskers
    shape3D("box", side * 0.3, 0.97, 0.33, 0.26, 0.015, 0.015, "#333333");
    shape3D("ball", side * 0.18, 0.06 + walk * 0.2, 0.12, 0.13, 0.08, 0.18, "#ffffff"); // paws
    shape3D("ball", side * 0.4, 0.45, 0.12, 0.1, 0.18, 0.1, color); // arms
  }
  drawEyes(0.15, 1.2, 0.3, 0.1, blink);
  // A tail that swishes back and forth.
  for (let k = 1; k <= 5; k++) {
    const wag = Math.sin(now * 4 - k * 0.5) * 0.07 * k;
    shape3D("ball", wag, 0.25 + k * 0.14, -0.35 - k * 0.07, 0.085, 0.085, 0.085, k === 5 ? "#ffffff" : color);
  }
}

function drawMonkey(color, blink, walk, now) {
  shape3D("ball", 0, 0.42, 0, 0.42, 0.45, 0.4, color);
  shape3D("ball", 0, 0.38, 0.25, 0.26, 0.28, 0.2, "#f1d2b0"); // belly
  shape3D("ball", 0, 1.12, 0, 0.4, 0.38, 0.38, color); // head
  shape3D("ball", 0, 1.05, 0.22, 0.3, 0.27, 0.22, "#f1d2b0"); // face
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.42, 1.18, 0, 0.16, 0.16, 0.08, color); // ears
    shape3D("ball", side * 0.43, 1.18, 0.04, 0.1, 0.1, 0.05, "#f1d2b0");
    shape3D("ball", side * 0.45, 0.5, 0.05, 0.1, 0.26, 0.1, color); // long arms
    shape3D("ball", side * 0.18, 0.06 + walk * 0.2, 0.12, 0.13, 0.08, 0.18, "#f1d2b0"); // feet
  }
  drawEyes(0.1, 1.15, 0.38, 0.08, blink);
  shape3D("ball", 0, 0.98, 0.43, 0.13, 0.04, 0.03, "#7a3b2e"); // big grin
  // A curly tail.
  for (let k = 0; k < 7; k++) {
    const a = k * 0.8 + Math.sin(now * 2) * 0.2;
    shape3D("ball", Math.sin(a) * 0.15, 0.35 + k * 0.08 + Math.cos(a) * 0.1, -0.4 - k * 0.03, 0.06, 0.06, 0.06, color);
  }
}

function drawPenguin(color, blink, walk, now) {
  shape3D("ball", 0, 0.62, 0, 0.45, 0.66, 0.42, color); // tall body
  shape3D("ball", 0, 0.56, 0.2, 0.34, 0.52, 0.26, "#ffffff"); // white tummy
  drawEyes(0.13, 1.02, 0.33, 0.08, blink);
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.28, 0.9, 0.36, 0.06, 0.04, 0.03, "#ff8fb1"); // cheeks
    // Flippers flap faster while hopping.
    save3D();
    move3D(side * 0.43, 0.75, 0);
    turnZ(side * (0.3 + Math.abs(Math.sin(now * (walk ? 14 : 3))) * 0.35));
    shape3D("ball", 0, -0.2, 0, 0.08, 0.32, 0.15, color);
    restore3D();
    shape3D("ball", side * 0.16, 0.04 + walk * 0.2, 0.22, 0.14, 0.05, 0.22, "#ff9f1a"); // orange feet
  }
  // An orange beak pointing forward.
  save3D();
  move3D(0, 0.92, 0.36);
  turnX(Math.PI / 2);
  shape3D("cone", 0, 0, 0, 0.09, 0.22, 0.06, "#ff9f1a");
  restore3D();
}

function drawBunny(color, blink, walk, now) {
  shape3D("ball", 0, 0.42, 0, 0.42, 0.45, 0.4, color);
  shape3D("ball", 0, 0.38, 0.25, 0.28, 0.3, 0.2, "#ffffff"); // tummy
  shape3D("ball", 0, 1.1, 0, 0.38, 0.36, 0.36, color); // head
  shape3D("ball", 0, 1.0, 0.3, 0.17, 0.12, 0.1, "#ffffff"); // muzzle
  shape3D("ball", 0, 1.07, 0.39, 0.05, 0.04, 0.03, "#ff7aa8"); // nose
  shape3D("box", 0, 0.92, 0.37, 0.09, 0.08, 0.02, "#ffffff"); // two buck teeth
  for (const side of [-1, 1]) {
    // Long ears that flop a little.
    const flop = Math.sin(now * 3 + side) * 0.08;
    save3D(); move3D(side * 0.15, 1.35, 0); turnZ(-side * (0.15 + flop));
    shape3D("ball", 0, 0.35, 0, 0.1, 0.4, 0.07, color);
    shape3D("ball", 0, 0.35, 0.04, 0.05, 0.3, 0.04, "#ffb3c8");
    restore3D();
    shape3D("ball", side * 0.2, 0.06 + walk * 0.25, 0.15, 0.13, 0.08, 0.22, "#ffffff"); // big feet
    shape3D("ball", side * 0.38, 0.45, 0.15, 0.09, 0.14, 0.09, color);
    shape3D("ball", side * 0.25, 1.0, 0.3, 0.06, 0.04, 0.03, "#ff8fb1"); // cheeks
  }
  drawEyes(0.14, 1.17, 0.3, 0.09, blink);
  shape3D("ball", 0, 0.4, -0.42, 0.14, 0.14, 0.14, "#ffffff"); // fluffy tail
}

function drawBear(color, blink, walk, now) {
  shape3D("ball", 0, 0.45, 0, 0.5, 0.5, 0.46, color); // big round body
  shape3D("ball", 0, 0.4, 0.28, 0.32, 0.32, 0.2, "#f1d2b0"); // belly
  shape3D("ball", 0, 1.15, 0, 0.42, 0.4, 0.4, color); // head
  shape3D("ball", 0, 1.03, 0.3, 0.2, 0.15, 0.14, "#f1d2b0"); // muzzle
  shape3D("ball", 0, 1.1, 0.43, 0.08, 0.06, 0.04, "#2a1d1d"); // nose
  for (const side of [-1, 1]) {
    shape3D("ball", side * 0.3, 1.47, 0, 0.14, 0.14, 0.08, color); // round ears
    shape3D("ball", side * 0.3, 1.47, 0.04, 0.08, 0.08, 0.05, "#f1d2b0");
    shape3D("ball", side * 0.47, 0.5, 0.1, 0.13, 0.22, 0.13, color); // arms
    shape3D("ball", side * 0.22, 0.07 + walk * 0.2, 0.12, 0.16, 0.09, 0.2, color); // feet
  }
  drawEyes(0.15, 1.24, 0.33, 0.08, blink);
}

function drawFox(color, blink, walk, now) {
  shape3D("ball", 0, 0.42, 0, 0.4, 0.45, 0.38, color);
  shape3D("ball", 0, 0.38, 0.24, 0.26, 0.3, 0.2, "#ffffff"); // white chest
  shape3D("ball", 0, 1.12, 0, 0.38, 0.35, 0.36, color); // head
  // A pointy white snout with a black nose.
  save3D(); move3D(0, 1.02, 0.25); turnX(Math.PI / 2);
  shape3D("cone", 0, 0, 0, 0.16, 0.3, 0.12, "#ffffff");
  restore3D();
  shape3D("ball", 0, 1.03, 0.56, 0.05, 0.04, 0.04, "#111111");
  for (const side of [-1, 1]) {
    shape3D("cone", side * 0.22, 1.35, 0, 0.15, 0.4, 0.1, color); // tall ears
    shape3D("cone", side * 0.22, 1.37, 0.04, 0.08, 0.25, 0.05, "#2a1d1d");
    shape3D("ball", side * 0.18, 0.06 + walk * 0.2, 0.12, 0.12, 0.08, 0.17, "#2a1d1d"); // dark paws
    shape3D("ball", side * 0.38, 0.45, 0.12, 0.09, 0.17, 0.09, color);
  }
  drawEyes(0.15, 1.2, 0.3, 0.085, blink);
  // A big bushy tail with a white tip.
  const wag = Math.sin(now * 3) * 0.15;
  shape3D("ball", wag, 0.5, -0.55, 0.2, 0.2, 0.35, color);
  shape3D("ball", wag * 1.5, 0.62, -0.85, 0.14, 0.14, 0.16, "#ffffff");
}

function drawPig(color, blink, walk, now) {
  shape3D("ball", 0, 0.48, 0, 0.52, 0.48, 0.5, color); // round body
  shape3D("ball", 0, 1.12, 0.05, 0.4, 0.37, 0.38, color); // head
  // A flat snout with two nostrils.
  shape3D("ball", 0, 1.03, 0.4, 0.16, 0.12, 0.08, "#ffb3c8");
  shape3D("ball", -0.06, 1.03, 0.47, 0.03, 0.04, 0.02, "#a84a6a");
  shape3D("ball", 0.06, 1.03, 0.47, 0.03, 0.04, 0.02, "#a84a6a");
  for (const side of [-1, 1]) {
    save3D(); move3D(side * 0.25, 1.42, 0.05); turnZ(side * 0.6); // floppy ears
    shape3D("cone", 0, 0, 0, 0.12, 0.22, 0.06, color);
    restore3D();
    shape3D("box", side * 0.22, 0.12 + walk * 0.2, 0.15, 0.12, 0.24, 0.12, "#ffb3c8"); // little legs
    shape3D("ball", side * 0.27, 0.98, 0.33, 0.06, 0.04, 0.03, "#ff8fb1"); // cheeks
  }
  drawEyes(0.15, 1.22, 0.32, 0.08, blink);
  // A curly tail.
  for (let k = 0; k < 5; k++) {
    const a = k * 1.2 + now * 2;
    shape3D("ball", Math.sin(a) * 0.08, 0.6 + Math.cos(a) * 0.08, -0.5 - k * 0.03, 0.045, 0.045, 0.045, "#ffb3c8");
  }
}

// Which drawing goes with which character name, and where its crown goes.
const characterModels = {
  Frog: { draw: drawFrog, crown: 1.25 },
  Cat: { draw: drawCat, crown: 1.66 },
  Monkey: { draw: drawMonkey, crown: 1.55 },
  Penguin: { draw: drawPenguin, crown: 1.5 },
  Bunny: { draw: drawBunny, crown: 1.5 },
  Bear: { draw: drawBear, crown: 1.62 },
  Fox: { draw: drawFox, crown: 1.55 },
  Pig: { draw: drawPig, crown: 1.55 },
};

// A little gold crown for whoever is winning.
function drawCrown(y, now) {
  shape3D("disc", 0, y, 0, 0.26, 1, 0.26, "#ffd700", 0.3);
  shape3D("ball", 0, y + 0.06, 0, 0.26, 0.08, 0.26, "#ffd700", 0.3);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + now;
    shape3D("cone", Math.cos(a) * 0.2, y + 0.08, Math.sin(a) * 0.2, 0.07, 0.22, 0.07, "#ffd700", 0.3);
  }
  shape3D("ball", 0, y + 0.12, 0.25, 0.05, 0.05, 0.03, "#ff3b6b", 0.5); // a ruby
}
