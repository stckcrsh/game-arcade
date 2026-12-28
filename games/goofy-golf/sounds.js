// ===== SOUNDS: made from beeps and hiss, no sound files =====
// The browser can make sounds from numbers. We have two building blocks:
//   tone(startPitch, endPitch, seconds)  a note that slides up or down
//   hiss(seconds, pitch)                 a burst of "shhh", low or high
// Mix them together and you get a boing, a splash or a cluck!

const soundVolume = 0.4; // 0 = silent, 1 = loudest

// One recipe for each sound. Change the numbers and listen to what happens!
const soundRecipes = {
  hit()    { tone(300, 120, 0.09, "triangle", 0.8); hiss(0.04, 3000, 0.3); },
  hop()    { tone(250, 700, 0.18, "triangle", 0.6); },
  wall()   { tone(220, 140, 0.06, "triangle", 0.5); },
  knock()  { tone(900, 500, 0.06, "triangle", 0.8); tone(700, 350, 0.08, "triangle", 0.5, 0.05); },
  boing()  { tone(140, 520, 0.12, "sine", 0.8); tone(520, 180, 0.14, "sine", 0.7, 0.12); tone(180, 380, 0.14, "sine", 0.4, 0.26); },
  slap()   { hiss(0.08, 2500, 0.8); tone(400, 90, 0.12, "triangle", 0.5); },
  cluck()  { tone(500, 900, 0.06, "sawtooth", 0.25); tone(500, 900, 0.06, "sawtooth", 0.25, 0.1); tone(600, 1300, 0.2, "sawtooth", 0.3, 0.2); },
  zwoop()  { tone(200, 1400, 0.22, "sine", 0.5); tone(1400, 300, 0.22, "sine", 0.4, 0.2); },
  splorch(){ hiss(0.25, 500, 0.8); tone(200, 60, 0.25, "sine", 0.6); },
  squish() { tone(500, 150, 0.15, "sine", 0.6); hiss(0.1, 900, 0.4); },
  whee()   { tone(300, 1200, 0.45, "sine", 0.6); },
  crunch() { hiss(0.05, 4000, 0.7); hiss(0.05, 3000, 0.7, 0.08); hiss(0.07, 2000, 0.6, 0.16); },
  stinky() { tone(160, 70, 0.4, "sawtooth", 0.3); },
  bonk()   { tone(260, 80, 0.18, "sine", 1); },
  quack()  { tone(520, 330, 0.12, "sawtooth", 0.35); tone(480, 280, 0.16, "sawtooth", 0.35, 0.16); },
  snap()   { hiss(0.04, 6000, 0.9); tone(1200, 200, 0.07, "square", 0.3); },
  slippy() { tone(500, 1500, 0.2, "triangle", 0.4); },
  splash() { hiss(0.5, 1400, 0.9); tone(500, 100, 0.25, "sine", 0.5); tone(300, 700, 0.1, "sine", 0.3, 0.35); },
  plop()   { tone(700, 200, 0.1, "sine", 0.7); [523, 659, 784].forEach((pitch, i) => tone(pitch, pitch, 0.15, "triangle", 0.5, 0.15 + i * 0.1)); },
  winner() { [523, 523, 659, 784, 659, 1047].forEach((pitch, i) => tone(pitch, pitch, 0.2, "triangle", 0.6, i * 0.13)); },
};

let soundMaker = null; // the browser's sound machine, made on your first tap
let soundOn = true;
const lastPlayed = {}; // when each sound was last heard
const soundBox = "goofyGolfSound"; // the name of our box in the browser's memory
try { soundOn = localStorage.getItem(soundBox) !== "off"; } catch { /* some browsers don't allow saving */ }

function playSound(name) {
  if (!soundOn || !soundMaker || soundMaker.state !== "running") return;
  // Not the same sound twice in a blink, or it turns into an ugly buzz.
  const now = soundMaker.currentTime;
  if (now - (lastPlayed[name] ?? -1) < 0.15) return;
  lastPlayed[name] = now;
  soundRecipes[name]();
}

// Makes a sound start at "loudness" and fade away.
function fadingVolume(loudness, start, seconds) {
  const volume = soundMaker.createGain();
  volume.gain.setValueAtTime(loudness * soundVolume, start);
  volume.gain.linearRampToValueAtTime(0, start + seconds);
  volume.connect(soundMaker.destination);
  return volume;
}

function tone(startPitch, endPitch, seconds, shape = "sine", loudness = 0.5, wait = 0) {
  const start = soundMaker.currentTime + wait;
  const note = soundMaker.createOscillator();
  note.type = shape;
  note.frequency.setValueAtTime(startPitch, start);
  note.frequency.exponentialRampToValueAtTime(endPitch, start + seconds);
  note.connect(fadingVolume(loudness, start, seconds));
  note.start(start);
  note.stop(start + seconds);
}

function hiss(seconds, pitch, loudness = 0.5, wait = 0) {
  const start = soundMaker.currentTime + wait;
  const length = Math.floor(soundMaker.sampleRate * seconds);
  const buffer = soundMaker.createBuffer(1, length, soundMaker.sampleRate);
  const dots = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) dots[i] = Math.random() * 2 - 1; // random dots sound like "shhh"
  const noise = soundMaker.createBufferSource();
  noise.buffer = buffer;
  const filter = soundMaker.createBiquadFilter(); // cuts off the high, scratchy part
  filter.type = "lowpass";
  filter.frequency.value = pitch;
  noise.connect(filter).connect(fadingVolume(loudness, start, seconds));
  noise.start(start);
}

// Browsers stay quiet until you tap or press a key, so wake the sound up then.
function wakeSound() {
  const Maker = window.AudioContext || window.webkitAudioContext;
  if (!Maker) return;
  if (!soundMaker) soundMaker = new Maker();
  if (soundMaker.state !== "running") soundMaker.resume().catch(() => {});
}
for (const kind of ["pointerdown", "pointerup", "click", "keydown"]) window.addEventListener(kind, wakeSound, true);

// The 🔊 button turns sound on and off, and remembers what you picked.
const soundButton = document.getElementById("soundButton");
function showSoundButton() {
  soundButton.textContent = soundOn ? "🔊" : "🔇";
  soundButton.setAttribute("aria-label", soundOn ? "Turn sound off" : "Turn sound on");
}
soundButton.addEventListener("click", () => {
  soundOn = !soundOn;
  try { localStorage.setItem(soundBox, soundOn ? "on" : "off"); } catch { /* it just won't remember */ }
  showSoundButton();
  soundButton.blur(); // so the space bar hits the ball, not this button
});
showSoundButton();
