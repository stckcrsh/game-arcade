// ===== SOUNDS (made by the computer, no sound files) =====
let speaker = null;
function playSound(pitch, seconds, shape = "sine", loud = 0.1, wait = 0) {
  try {
    speaker = speaker || new AudioContext();
    if (speaker.state === "suspended") speaker.resume();
    const start = speaker.currentTime + wait;
    const note = speaker.createOscillator();
    const volume = speaker.createGain();
    note.type = shape;
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(loud, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    note.connect(volume).connect(speaker.destination);
    note.start(start);
    note.stop(start + seconds);
  } catch (error) { /* no sound is okay */ }
}

const newsSounds = {
  start: () => playSound(1800, 0.4, "square", 0.04),
  shot: () => playSound(320, 0.12),
  pass: () => playSound(240, 0.08, "triangle"),
  rim: () => playSound(170, 0.15, "triangle", 0.2),
  steal: () => { playSound(600, 0.08, "square", 0.05); playSound(900, 0.1, "square", 0.05, 0.08); },
  basket: () => [520, 660, 780].forEach((pitch, i) => playSound(pitch, 0.25, "sine", 0.12, i * 0.1)),
  overtime: () => playSound(1800, 0.6, "square", 0.04),
  over: () => playSound(150, 0.9, "sawtooth", 0.08),
};
