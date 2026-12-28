// ===== SOUNDS (made by the computer, no sound files) =====
let speaker = null;
function wakeSpeaker() { // phones only allow sound after a tap
  try {
    speaker = speaker || new (window.AudioContext || window.webkitAudioContext)();
    if (speaker.state !== "running") speaker.resume();
  } catch (error) { /* no sound is okay */ }
}
function playSound(from, to, seconds, shape = "sine", loud = 0.1, wait = 0) {
  if (!speaker || speaker.state !== "running") return;
  const start = speaker.currentTime + wait;
  const note = speaker.createOscillator(), volume = speaker.createGain();
  note.type = shape;
  note.frequency.setValueAtTime(from, start);
  note.frequency.exponentialRampToValueAtTime(to, start + seconds);
  volume.gain.setValueAtTime(loud, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  note.connect(volume).connect(speaker.destination);
  note.start(start);
  note.stop(start + seconds);
}
const tune = (notes, gap = 0.1) => notes.forEach((pitch, i) => playSound(pitch, pitch, 0.22, "triangle", 0.12, i * gap));

const newsSounds = {
  Swing: () => playSound(500, 220, 0.09, "sine", 0.05),
  Impact: (n) => { // stronger hits sound deeper
    const strong = Math.min(1, n.size / 1000);
    playSound(300 - strong * 160, 60, 0.12 + strong * 0.15, "square", 0.05 + strong * 0.08);
    playSound(900, 200, 0.05, "triangle", 0.08);
  },
  Knockdown: () => playSound(700, 90, 0.5, "sawtooth", 0.06),
  Missed: () => playSound(300, 160, 0.12, "sine", 0.04),
  Charged: () => playSound(300, 1000, 0.2, "triangle", 0.09),
  ChargeLost: () => playSound(420, 200, 0.14, "sine", 0.06),
  Fizzle: () => playSound(500, 120, 0.25, "sine", 0.07),
  Stepped: () => tune([880, 1320], 0.05),
  Sprung: () => playSound(200, 1200, 0.25, "sawtooth", 0.05),
  Dodged: () => playSound(700, 1500, 0.1, "sine", 0.07),
  Slam: () => playSound(140, 50, 0.18, "square", 0.1),
  Dash: () => playSound(260, 900, 0.13, "sine", 0.05),
  Grabbed: () => tune([440, 660], 0.06),
  Thrown: () => playSound(300, 700, 0.12, "triangle", 0.08),
  Dropped: () => playSound(500, 160, 0.18, "triangle", 0.1),
  Equipped: () => tune([523, 784, 1046], 0.06),
  Power: () => { playSound(200, 800, 0.22, "sawtooth", 0.05); playSound(600, 1200, 0.2, "triangle", 0.06, 0.05); },
  Shot: () => playSound(900, 350, 0.15, "sine", 0.07),
  Spring: () => playSound(180, 900, 0.3, "sine", 0.12),
  FellOut: () => playSound(420, 60, 0.45, "sine", 0.14),
  Respawned: () => tune([330, 500], 0.07),
  Goblin: () => tune([300, 260, 340], 0.08),
  Claimed: () => tune([392, 523, 659], 0.08),
  Delivered: () => tune([523, 659, 784, 1046], 0.09),
  Lesson: () => tune([523, 784], 0.09),
  Go: () => playSound(880, 880, 0.35, "square", 0.05),
  Sudden: () => tune([880, 660, 880, 660], 0.1),
  Over: () => tune([523, 523, 784, 1046], 0.13),
};
