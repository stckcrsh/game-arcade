// ===== SOUNDS: made from beeps and noise, no sound files =====
// The browser's "Web Audio" lets us make sounds from math:
//   tone  = a note that can slide up or down (like "boing")
//   noise = a burst of hiss (like a clank or a boom)
// Browsers only allow sound after you tap or press a key, so it starts then.

const soundVolume = 0.35; // 0 = silent, 1 = loudest. Try changing it!

const sounds = {
  on: localStorage.getItem("windupClashSound") !== "off",
  player: null, // the browser's sound maker, made on the first tap

  start() {
    if (!this.player) {
      const Maker = window.AudioContext || window.webkitAudioContext;
      if (!Maker) return;
      this.player = new Maker();
    }
    if (this.player.state === "suspended") this.player.resume();
  },

  toggle() {
    this.on = !this.on;
    localStorage.setItem("windupClashSound", this.on ? "on" : "off");
  },

  ready() {
    return this.on && this.player && this.player.state === "running";
  },

  // A note that slides from startPitch to endPitch.
  tone(startPitch, endPitch, seconds, shape = "square", loudness = 0.3, delay = 0) {
    if (!this.ready()) return;
    const now = this.player.currentTime + delay;
    const note = this.player.createOscillator();
    const volume = this.player.createGain();
    note.type = shape;
    note.frequency.setValueAtTime(startPitch, now);
    note.frequency.exponentialRampToValueAtTime(Math.max(20, endPitch), now + seconds);
    volume.gain.setValueAtTime(loudness * soundVolume, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    note.connect(volume).connect(this.player.destination);
    note.start(now);
    note.stop(now + seconds + 0.02);
  },

  // A burst of hiss. "pitch" makes it lower (boom) or higher (clink).
  noise(seconds, pitch, loudness = 0.3) {
    if (!this.ready()) return;
    const now = this.player.currentTime;
    const length = Math.floor(this.player.sampleRate * seconds);
    const buffer = this.player.createBuffer(1, length, this.player.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const hiss = this.player.createBufferSource();
    hiss.buffer = buffer;
    const filter = this.player.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = pitch;
    const volume = this.player.createGain();
    volume.gain.setValueAtTime(loudness * soundVolume, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    hiss.connect(filter).connect(volume).connect(this.player.destination);
    hiss.start(now);
  },

  // ----- The game's sounds -----
  tick(amount) { this.tone(1800 + amount * 900, 1200, 0.025, "square", 0.12); },
  launch(mine) { this.tone(mine ? 220 : 180, mine ? 660 : 480, 0.18, "triangle", mine ? 0.5 : 0.25); },
  clank() { this.noise(0.06, 3500, 0.18); this.tone(700 + Math.random() * 300, 400, 0.05, "square", 0.06); },
  knockOut() { this.tone(900, 120, 0.25, "square", 0.25); this.noise(0.12, 2500, 0.25); },
  windDown() { this.tone(500, 90, 0.5, "triangle", 0.25); },
  boom() { this.noise(0.6, 700, 0.9); this.tone(140, 40, 0.5, "sine", 0.7); },
  score(mine) {
    const notes = mine ? [660, 880, 1320] : [440, 330];
    notes.forEach((pitch, i) => this.tone(pitch, pitch, 0.14, "triangle", 0.35, i * 0.09));
  },
  gameOver(won) {
    const notes = won ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262, 196];
    notes.forEach((pitch, i) => this.tone(pitch, pitch, 0.22, "triangle", 0.4, i * 0.14));
  },
};

window.addEventListener("pointerdown", () => sounds.start());
window.addEventListener("keydown", () => sounds.start());
