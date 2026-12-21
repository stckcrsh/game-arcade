// ===== BATTLE SETTINGS: change these numbers and see what happens! =====
const startBeatsPerMinute = 90; // how fast the beat is on level 1
const fasterEachLevel = 10;     // beats per minute added every level
const battleLength = 32;        // how many beats one battle lasts
const noteSpeed = 260;          // how fast the move bubbles fall
const perfectPoints = 3;        // hit right on the button
const goodPoints = 1;           // hit close to the button
const rivalSkill = 0.6;         // 0 to 1: how often the rival gets it right on level 1
const winBonus = 10;            // extra points for winning a battle

// ===== BATTLE SETUP =====
const hitY = buttonY;   // the bubbles should be on the buttons when you tap
const perfectRange = 18; // how close counts as PERFECT
const goodRange = 45;    // how close counts as Good
const laneColors = ["#ff4fa3", "#4fc3ff", "#ffe04f", "#c77dff"];

const rival = {
  homeX: 600, x: 600, facing: -1, kickTimer: 0, walkTime: 0, move: null, moveTimer: 0,
  colors: { hair: "black", skin: "#c68642", shirt: "turquoise", pants: "#222", shoes: "gold" },
};
let rivalIdleTimer = 2;

let battle = null; // everything about the battle that is happening right now

// Each level the beat gets faster and the rival gets better.
function beatsPerMinute() {
  return startBeatsPerMinute + (level - 1) * fasterEachLevel;
}
function rivalChance() {
  return Math.min(0.95, rivalSkill + (level - 1) * 0.05);
}

function startBattle() {
  const secondsPerBeat = 60 / beatsPerMinute();
  const notes = [];
  // The first 4 beats are empty, so you can get ready.
  for (let beat = 4; beat < battleLength; beat++) {
    if (Math.random() < 0.2) continue; // some empty beats make it feel like a rhythm
    notes.push({
      time: beat * secondsPerBeat,
      lane: Math.floor(Math.random() * danceMoves.length),
      done: false,       // true once you hit it or miss it
      rivalDone: false,
      rivalHits: Math.random() < rivalChance(),
    });
  }
  // The clock starts below 0, so there's a moment before the music starts.
  battle = { time: -1, secondsPerBeat, notes, lastBeat: -1, you: 0, them: 0, over: false, overTimer: 0 };
  scene = "battle";
  touchSpot = null;
  player.x = 110;
  player.facing = 1;
  rival.x = 690;
  rival.facing = -1;
  startSound();
  say("Hit each move when it reaches its button!");
}

// How far down the screen a note is. It reaches the button right on its beat.
function noteY(note) {
  return hitY - (note.time - battle.time) * noteSpeed;
}

// Makes a dancer (you or the rival) do a move in time with the beat.
function danceAnimation(dancer, name) {
  if (name === "kick") {
    dancer.kickTimer = kickTime;
    dancer.moveTimer = 0;
  } else {
    dancer.kickTimer = 0;
    dancer.move = name;
    dancer.moveLength = Math.min(moveTime, battle.secondsPerBeat * 0.9);
    dancer.moveTimer = dancer.moveLength;
  }
}

// You pressed a move key or button during a battle.
function battleMove(name) {
  if (battle.over) {
    if (battle.overTimer > 1) leaveBattle();
    return;
  }
  danceAnimation(player, name);
  const lane = danceMoves.findIndex((move) => move.name === name);
  const x = danceMoves[lane].battleX;

  // Find the closest note in this lane that hasn't been hit yet.
  let best = null;
  for (const note of battle.notes) {
    if (note.done || note.lane !== lane) continue;
    const distance = Math.abs(noteY(note) - hitY);
    if (distance < goodRange && (best === null || distance < Math.abs(noteY(best) - hitY))) best = note;
  }
  if (best === null) return; // nothing there to hit

  best.done = true;
  playNote(lane);
  if (Math.abs(noteY(best) - hitY) <= perfectRange) {
    battle.you += perfectPoints;
    addPopup("PERFECT!", x, hitY - 60, "gold");
  } else {
    battle.you += goodPoints;
    addPopup("Good", x, hitY - 60, "white");
  }
}

// Tapping the screen (not a button) after the battle ends takes you back.
function battleTap() {
  if (battle.over && battle.overTimer > 1) leaveBattle();
}

function updateBattle(seconds) {
  for (const dancer of [player, rival]) {
    dancer.kickTimer -= seconds;
    dancer.moveTimer -= seconds;
  }
  discoSpin += seconds;
  if (battle.over) {
    battle.overTimer += seconds;
    if (battle.overTimer > 1 && keysDown.Enter) leaveBattle();
    return;
  }
  battle.time += seconds;

  // A drum sound on every beat.
  const beat = Math.floor(battle.time / battle.secondsPerBeat);
  if (battle.time >= 0 && beat > battle.lastBeat) {
    battle.lastBeat = beat;
    playDrum(beat);
  }

  for (const note of battle.notes) {
    // The rival dances right on the beat... unless she messes up.
    if (!note.rivalDone && battle.time >= note.time) {
      note.rivalDone = true;
      if (note.rivalHits) {
        battle.them += Math.random() < 0.5 ? perfectPoints : goodPoints;
        danceAnimation(rival, danceMoves[note.lane].name);
      }
    }
    // Too late: the note fell past the button.
    if (!note.done && noteY(note) > hitY + goodRange) {
      note.done = true;
      addPopup("Miss", danceMoves[note.lane].battleX, hitY - 60, "tomato");
    }
  }

  const lastNote = battle.notes[battle.notes.length - 1];
  if (battle.time > lastNote.time + 1) endBattle();
}

function endBattle() {
  battle.over = true;
  points += battle.you; // your battle points go in your pocket, to sell at the shelter
  if (battle.you > battle.them) {
    points += winBonus;
    battle.result = "YOU WIN! 🏆";
  } else if (battle.you < battle.them) {
    battle.result = "Rival wins!";
  } else {
    battle.result = "It's a tie!";
  }
}

function leaveBattle() {
  scene = "outside";
  rival.x = rival.homeX;
  player.x = rival.homeX - 80; // step back so you don't start another battle right away
  player.facing = 1;
  if (battle.you > battle.them) say("+" + (battle.you + winBonus) + " points! Sell them at the shelter.");
  else say("+" + battle.you + " points. Try again!");
  battle = null;
}

// Outside, the rival dances by herself now and then, waiting for you.
function updateRivalOutside(seconds) {
  rival.kickTimer -= seconds;
  rival.moveTimer -= seconds;
  rivalIdleTimer -= seconds;
  if (rivalIdleTimer <= 0) {
    rivalIdleTimer = 2 + Math.random() * 2;
    rival.move = ["spin", "jump", "disco"][Math.floor(Math.random() * 3)];
    rival.moveLength = moveTime;
    rival.moveTimer = moveTime;
  }
}

function drawRivalOutside() {
  drawDancer(rival);
  pen.textAlign = "center";
  pen.font = "bold 14px system-ui";
  pen.fillStyle = "#222";
  const near = Math.abs(player.x - rival.x) < 35;
  pen.fillText(near ? "Press ↑ or tap to BATTLE!" : "⚔️ RIVAL", rival.x, groundY - 125);
}

// ===== DRAW THE BATTLE =====
function drawBattle() {
  if (has3D) {
    // The 3D stage and dancers are drawn on the layer behind (see dancers3d.js).
    // Here we wipe the flat layer clear, so we can see through it, and draw the notes on top.
    pen.clearRect(0, 0, canvas.width, canvas.height);
    drawBattle3D();
  } else {
    drawFlatStage();
  }
  drawBattleNotesAndScores();
}

// The old flat stage, for browsers that can't do 3D.
function drawFlatStage() {
  // A dark stage with spotlights.
  pen.fillStyle = "#1a0b2e";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.globalAlpha = 0.15;
  for (const spot of [player, rival]) {
    pen.fillStyle = spot === player ? "hotpink" : "turquoise";
    pen.beginPath();
    pen.moveTo(spot.x - 20, 0);
    pen.lineTo(spot.x + 20, 0);
    pen.lineTo(spot.x + 90, groundY);
    pen.lineTo(spot.x - 90, groundY);
    pen.fill();
  }
  pen.globalAlpha = 1;
  pen.fillStyle = "#3b2416";
  pen.fillRect(0, groundY, canvas.width, canvas.height - groundY);
  drawDancer(player);
  drawDancer(rival);
}

// The lanes, falling move bubbles, buttons and scores. These stay flat, on top.
function drawBattleNotesAndScores() {
  // Lanes where the move bubbles fall.
  danceMoves.forEach((move, lane) => {
    pen.fillStyle = laneColors[lane];
    pen.globalAlpha = 0.12;
    pen.fillRect(move.battleX - 28, 50, 56, hitY - 50);
    pen.globalAlpha = 1;
  });

  // The falling move bubbles.
  pen.textAlign = "center";
  pen.font = "22px system-ui";
  for (const note of battle.notes) {
    const y = noteY(note);
    if (note.done || y < 30) continue;
    const move = danceMoves[note.lane];
    pen.fillStyle = laneColors[note.lane];
    pen.beginPath();
    pen.arc(move.battleX, y, 22, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "white";
    pen.fillText(move.button, move.battleX, y + 8);
  }

  drawMoveButtons();

  // Scores.
  pen.font = "bold 24px system-ui";
  pen.textAlign = "left";
  pen.fillStyle = "hotpink";
  pen.fillText("YOU: " + battle.you, 16, 34);
  pen.textAlign = "right";
  pen.fillStyle = "turquoise";
  pen.fillText("RIVAL: " + battle.them, canvas.width - 16, 34);
  pen.textAlign = "center";
  pen.fillStyle = "white";
  pen.font = "16px system-ui";
  pen.fillText("Level " + level + "  •  " + beatsPerMinute() + " beats a minute", canvas.width / 2, 30);

  drawPopupsAndMessage();
  if (battle.over) drawBattleResult();
}

function drawBattleResult() {
  pen.fillStyle = "rgba(0, 0, 0, 0.7)";
  pen.fillRect(200, 130, 400, 200);
  pen.textAlign = "center";
  pen.fillStyle = "gold";
  pen.font = "bold 40px system-ui";
  pen.fillText(battle.result, canvas.width / 2, 190);
  pen.fillStyle = "white";
  pen.font = "bold 22px system-ui";
  pen.fillText("You: " + battle.you + "    Rival: " + battle.them, canvas.width / 2, 235);
  const won = battle.you > battle.them ? battle.you + winBonus : battle.you;
  pen.fillText("+" + won + " points", canvas.width / 2, 270);
  if (battle.overTimer > 1) {
    pen.font = "16px system-ui";
    pen.fillText("Tap or press any move to go back", canvas.width / 2, 310);
  }
}

// ===== SOUND: a drum beat made by the browser, no sound files needed =====
let sound = null;

function startSound() {
  if (!sound) {
    const AudioMaker = window.AudioContext || window.webkitAudioContext;
    if (!AudioMaker) return; // this browser has no sound, but the game still works
    sound = new AudioMaker();
  }
  sound.resume();
}

// A short beep that slides down in pitch sounds like a drum.
function playTone(startPitch, endPitch, length, volume) {
  if (!sound) return;
  const now = sound.currentTime;
  const tone = sound.createOscillator();
  const loudness = sound.createGain();
  tone.frequency.setValueAtTime(startPitch, now);
  tone.frequency.exponentialRampToValueAtTime(endPitch, now + length);
  loudness.gain.setValueAtTime(volume, now);
  loudness.gain.exponentialRampToValueAtTime(0.001, now + length);
  tone.connect(loudness);
  loudness.connect(sound.destination);
  tone.start(now);
  tone.stop(now + length);
}

function playDrum(beat) {
  if (beat % 2 === 0) playTone(150, 40, 0.25, 0.6); // big BOOM
  else playTone(500, 250, 0.1, 0.25);               // little tick
}

// Each lane plays its own musical note when you hit it.
function playNote(lane) {
  const pitches = [523, 659, 784, 988];
  playTone(pitches[lane], pitches[lane], 0.15, 0.2);
}

// Phones and iPads only allow sound after a tap, so switch sound on at the first tap or key.
window.addEventListener("pointerup", startSound);
window.addEventListener("keydown", startSound);
