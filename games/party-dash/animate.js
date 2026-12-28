// ===== ANIMATION: helpers that make everything bounce, spin and fly =====
// Like effects3d.js, this only changes how things LOOK, never the rules.
// Each device works it out from what it sees, so online guests get it too.

// ===== ANIMATION SETTINGS =====
let animationPower = 1;   // how wild everything moves: 0.5 = calm, 1 = normal, 2 = super silly!
const wipeSeconds = 0.6;  // how long the circle takes to open on a new screen
const flySeconds = 0.8;   // how long a coin or star takes to fly up to your score

// Some people feel sick from lots of movement. Their device tells us, so we calm down.
if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) animationPower = Math.min(animationPower, 0.3);

// ----- Easing: turns a plain 0 to 1 into a nicer 0 to 1 -----
function clamp01(t) { return Math.max(0, Math.min(1, t)); }
function easeOut(t) { return 1 - Math.pow(1 - clamp01(t), 3); } // fast, then slow
// Goes a bit too far, then comes back. That's what makes things "pop"!
function popOut(t) {
  const k = clamp01(t) - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
}

// ----- Noticing changes -----
// screenAge = seconds since this screen appeared. stateAge = seconds since the state changed.
const watch = { screen: "", screenAt: 0, state: "", stateAt: 0, turnAt: -9, turnKey: "" };
function screenAge(now) { return now - watch.screenAt; }
function stateAge(now) { return now - watch.stateAt; }
function watchScreens(now) {
  const screen = ["menu", "lobby", "pick", "mini", "gameover"].includes(state) ? state : "board";
  if (screen !== watch.screen) { watch.screen = screen; watch.screenAt = now; flyers.length = 0; }
  if (state !== watch.state) { watch.state = state; watch.stateAt = now; }
  const turnKey = round + "-" + turn;
  if (state === "rolling" && turnKey !== watch.turnKey) { watch.turnKey = turnKey; watch.turnAt = now; }
}

// ----- Moods: what a character does when something happens -----
const moods = [];      // like { kind: "star", at: when it started }
const moodSeconds = { star: 1.8, happy: 0.9, sad: 1.2 };
const faceNow = [0, 0, 0, 0]; // which way each character is facing
function setMood(i, kind, now) { moods[i] = { kind, at: now }; }

// Works out how a character should stand, tip, spin and stretch right now.
function playerPose(i, now, hopping, facing) {
  const P = animationPower, player = players[i];
  const pose = {
    up: 0, spin: 0, flip: 0,
    tip: 0,                                      // leaning forward
    lean: Math.sin(now * 1.6 + i * 2) * 0.06 * P,  // rocking side to side
    tall: 1 + Math.sin(now * 3 + i) * 0.03 * P,    // breathing
  };
  const mood = moods[i], age = mood ? (now - mood.at) / moodSeconds[mood.kind] : 1;
  if (hopping) {
    const air = Math.sin(player.hop * Math.PI);
    pose.lean = 0;
    pose.tall = 1 + air * 0.22 * P; // stretch in the air
    pose.tip = air * 0.25 * P;
    // The very last hop is a somersault!
    if (i === turn && stepsLeft === 1 && P >= 0.5) { pose.flip = player.hop * Math.PI * 2; pose.tip = 0; }
  } else if (age < 1 && mood.kind === "star") {
    pose.up = Math.abs(Math.sin(age * Math.PI * 3)) * 1.1 * P * (1 - age * 0.5);
    pose.spin = easeOut(age) * Math.PI * 6;
  } else if (age < 1 && mood.kind === "happy") {
    pose.up = Math.abs(Math.sin(age * Math.PI * 2)) * 0.5 * P;
    pose.lean = Math.sin(age * Math.PI * 4) * 0.25 * P;
  } else if (age < 1 && mood.kind === "sad") {
    const droop = Math.sin(age * Math.PI);
    pose.tall = 1 - droop * 0.25 * P;
    pose.tip = droop * 0.25 * P;
    pose.spin = Math.sin(now * 14) * 0.35 * droop * P; // shaking their head "no"
  } else if (i === turn && state === "rolling") {
    const bounce = Math.abs(Math.sin(now * 5));
    pose.up = bounce * 0.35 * P;
    pose.tall = 1 + (bounce - 0.5) * 0.2 * P;
  }
  // Turn a bit each frame instead of snapping. (atan2 finds the short way around.)
  const gap = Math.atan2(Math.sin(facing - faceNow[i]), Math.cos(facing - faceNow[i]));
  faceNow[i] += gap * 0.25;
  return pose;
}

// While they wait, everyone watches the player whose turn it is (without turning their back to you).
function lookToward(i) {
  if (i === turn) return 0;
  const me = spaces[players[i].space], them = spaces[players[turn].space];
  if (me === them) return 0;
  return Math.max(-0.9, Math.min(0.9, Math.atan2(them.x - me.x, Math.abs(them.y - me.y) + 1)));
}

// ----- Tiles and plants that react when someone lands -----
let thumps = []; // landings from the last moment: { space, at }
function addThump(space, now) { thumps.push({ space, at: now }); }

// How far up or down a tile is. A gentle wave rolls along the road, and landing pushes a tile down.
function tileLift(index, now) {
  const hit = thumps.find((t) => t.space === index);
  if (hit) return -Math.cos((now - hit.at) * 16) * 0.09 * Math.max(0, 1 - (now - hit.at) / 0.7);
  if (players.some((p) => p.space === index)) return 0; // don't poke up through feet
  return Math.pow(Math.max(0, Math.sin(now * 2.2 - index * 0.45)), 6) * 0.14 * animationPower;
}
// A ring that spreads out from a landing.
function drawThumps3D(now) {
  thumps = thumps.filter((t) => now - t.at < 0.7);
  thumps.forEach((t) => {
    const age = (now - t.at) / 0.7, s = spaces[t.space], r = 0.8 + easeOut(age) * 1.3;
    shape3D("disc", to3D(s.x), 0.235, to3D(s.y), r, 1, r, "#ffffff", 1, 0.3 * (1 - age));
  });
}

// Plants squash and wobble in the wind, and shake when someone lands close by.
const plants = new Set(["🌳", "🌲", "🍄", "🌼", "🌷", "🌸", "🌻", "🌴", "bush", "tuft", "pumpkin"]);
function drawMovingThing3D(thing, now) {
  if (!plants.has(thing.emoji)) return drawThing3D(thing, now);
  let wobble = Math.sin(now * 2 + thing.x) * 0.025;
  thumps.forEach((t) => {
    const s = spaces[t.space];
    if (Math.hypot(s.x - thing.x, s.y - thing.y) > 190) return;
    wobble += Math.sin((now - t.at) * 24) * 0.18 * (1 - (now - t.at) / 0.7);
  });
  wobble *= animationPower;
  const x = to3D(thing.x), z = to3D(thing.y);
  save3D();
  move3D(x, 0, z);
  turnZ(Math.sin(now * 1.4 + thing.x * 0.01) * 0.05 * animationPower); // a gust of wind rolling across
  stretch3D(1 + wobble, 1 - wobble, 1 + wobble);
  move3D(-x, 0, -z);
  drawThing3D(thing, now);
  restore3D();
}

// Puffy clouds floating past the mountains.
function drawClouds3D(now) {
  for (let i = 0; i < 9; i++) {
    const px = ((fixedRandom(i + 210) * 4200 + now * (18 + i * 3)) % 4200) - 600, py = -70 + (i % 3) * 25;
    if (!onCamera(px, py, 200)) continue;
    const x = to3D(px), z = to3D(py) + 3.5, y = 2 + (i % 3) * 0.4 + Math.sin(now * 0.8 + i) * 0.15;
    shape3D("ball", x, y, z, 1.3, 0.55, 0.7, "#ffffff", 0.35);
    shape3D("ball", x - 0.9, y - 0.12, z, 0.8, 0.4, 0.5, "#ffffff", 0.35);
    shape3D("ball", x + 0.9, y - 0.1, z, 0.9, 0.42, 0.5, "#ffffff", 0.35);
  }
}

// Glowing dots that show where you're about to go, with a ring where you'll stop.
function drawTrail3D(now) {
  if (state !== "showRoll" && state !== "moving") return;
  let at = players[turn].space, left = state === "moving" ? stepsLeft - 1 : stepsLeft;
  for (let k = 0; left > 0 && spaces[at].next.length === 1; k++, left--) {
    at = spaces[at].next[0];
    const r = 0.13 + Math.max(0, Math.sin(now * 9 - k)) * 0.09;
    shape3D("ball", to3D(spaces[at].x), 0.75 + Math.sin(now * 9 - k) * 0.12, to3D(spaces[at].y), r, r, r, playerColors[turn], 0.8);
  }
  if (left > 0) return; // there's a fork first, so we don't know yet
  const r = 1 + Math.sin(now * 8) * 0.12;
  shape3D("disc", to3D(spaces[at].x), 0.24, to3D(spaces[at].y), r, 1, r, playerColors[turn], 1, 0.6);
}

// ----- The camera -----
// It leans in for the dice, pulls back for forks, and shakes for big moments.
const cam = { zoom: 1.5, shakeAt: -9, shakeSize: 0 };
function shakeCamera(size, now) { cam.shakeAt = now; cam.shakeSize = size; }
function cameraMove(now) {
  const starTime = moods[turn] && moods[turn].kind === "star" && now - moods[turn].at < 1.6;
  const want = starTime ? 0.72 : { rolling: 0.88, showRoll: 0.94, choosing: 1.12, landed: 0.85 }[state] || 1;
  cam.zoom += (1 + (want - 1) * Math.min(1, animationPower) - cam.zoom) * 0.06;
  const shake = Math.max(0, 1 - (now - cam.shakeAt) / 0.45) * cam.shakeSize * animationPower;
  return {
    zoom: cam.zoom,
    x: Math.sin(now * 70) * shake + Math.sin(now * 0.5) * 0.25 * animationPower, // plus a slow drift
    z: Math.cos(now * 83) * shake,
  };
}

// ----- Coins and stars that fly up to your score card -----
const flyers = [];
function flyToScore(i, emoji, count, from, now) {
  const start = toScreen(from.x, from.y + 1, from.z);
  if (!start) return;
  for (let k = 0; k < count; k++) {
    flyers.push({ emoji, x: start.x, y: start.y, toX: i * (canvas.width / players.length) + 80, toY: 33,
      at: now + k * 0.07, bend: (Math.random() - 0.5) * 220, size: emoji === "⭐" ? 54 : 26 });
  }
}
function drawFlyers(now) {
  for (let k = flyers.length - 1; k >= 0; k--) {
    const f = flyers[k], t = (now - f.at) / flySeconds;
    if (t >= 1) { flyers.splice(k, 1); continue; }
    if (t < 0) continue;
    const go = t * t; // starts slow, then zooms
    pen.save();
    pen.translate(f.x + (f.toX - f.x) * go + Math.sin(t * Math.PI) * f.bend, f.y + (f.toY - f.y) * go);
    pen.rotate(t * 6);
    pen.font = Math.round(f.size * (1.3 - t * 0.5)) + "px serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = "white";
    pen.fillText(f.emoji, 0, 0);
    pen.restore();
  }
}

// ----- Big moments on the flat screen -----
// Your animal zooms across the screen when it's your turn.
function drawTurnSplash(now) {
  const t = (now - watch.turnAt) / 1.3;
  if (state !== "rolling" || t > 1) return;
  // Zoom in from the left, pause in the middle, zoom out to the right.
  const x = canvas.width / 2 + (t < 0.35 ? -(1 - easeOut(t / 0.35)) * 900 : t > 0.7 ? Math.pow((t - 0.7) / 0.3, 2) * 1000 : 0);
  pen.save();
  pen.translate(x, 175);
  pen.rotate(-0.05);
  roundBox(-250, -48, 500, 96, 24, playerColors[turn], "#ffffff", 5);
  bigText("Player " + (turn + 1) + "!", 45, 2, 54, "#ffffff");
  pen.fillStyle = "white";
  pen.font = "92px serif";
  pen.fillText(emojiOf(turn), -165, -12 - Math.abs(Math.sin(now * 9)) * 16);
  pen.restore();
}

// A new screen opens from a growing circle.
function drawWipe(now) {
  const t = screenAge(now) / wipeSeconds;
  if (t >= 1 || animationPower < 0.5) return;
  const r = t * t * 600;
  pen.fillStyle = "#2a1d3d";
  pen.beginPath();
  pen.rect(0, 0, canvas.width, canvas.height);
  pen.arc(canvas.width / 2, canvas.height / 2, r, 0, Math.PI * 2, true); // going backwards cuts a hole
  pen.fill();
  pen.strokeStyle = "#ffd24a";
  pen.lineWidth = 14;
  pen.beginPath();
  pen.arc(canvas.width / 2, canvas.height / 2, r, 0, Math.PI * 2);
  pen.stroke();
}
