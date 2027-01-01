// ===== SOUNDS (made by the computer, no sound files) =====
let speaker = null, soundsNow = 0;
function wakeSpeaker() { // phones only allow sound after a tap
  try {
    speaker = speaker || new (window.AudioContext || window.webkitAudioContext)();
    if (speaker.state !== "running") speaker.resume();
  } catch (error) { /* no sound is okay */ }
}
function playSound(from, to, seconds, shape = "sine", loud = 0.1, wait = 0) {
  if (!saved.options.sound || !speaker || speaker.state !== "running" || soundsNow > 14) return;
  const start = speaker.currentTime + wait, note = speaker.createOscillator(), volume = speaker.createGain();
  soundsNow++;
  note.onended = () => { soundsNow--; };
  note.type = shape;
  note.frequency.setValueAtTime(from, start);
  note.frequency.exponentialRampToValueAtTime(to, start + seconds);
  volume.gain.setValueAtTime(loud, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  note.connect(volume).connect(speaker.destination);
  note.start(start);
  note.stop(start + seconds);
}
const playTune = (notes, gap = 0.1, loud = 0.11) => notes.forEach((pitch, i) => playSound(pitch, pitch, 0.24, "triangle", loud, i * gap));
const buzz = (pattern) => { if (navigator.vibrate && saved.options.sound) try { navigator.vibrate(pattern); } catch (error) { /* fine */ } };

// "mine" sounds are louder than friends' sounds.
const newsSounds = {
  hit: (m) => { playSound(260, 80, 0.1, "square", m ? 0.07 : 0.025); playSound(900, 260, 0.05, "triangle", m ? 0.08 : 0.03); },
  block: () => { playSound(1500, 900, 0.12, "triangle", 0.07); playSound(2100, 1500, 0.09, "sine", 0.05); },
  swing: (m) => playSound(520, 200, 0.09, "sine", m ? 0.05 : 0.02),
  thrust: (m) => playSound(900, 330, 0.08, "sine", m ? 0.06 : 0.02),
  slam: (m) => { playSound(170, 45, 0.2, "square", m ? 0.1 : 0.035); playSound(520, 140, 0.08, "triangle", m ? 0.08 : 0.03); },
  bolt: (m) => { playSound(260, 120, 0.07, "square", m ? 0.06 : 0.02); playSound(1500, 500, 0.12, "triangle", m ? 0.06 : 0.02); },
  dart: (m) => playSound(980, 1500, 0.06, "sine", m ? 0.045 : 0.015),
  quake: (m) => { playSound(110, 32, 0.45, "sawtooth", m ? 0.11 : 0.05); playSound(1600, 300, 0.16, "sawtooth", m ? 0.04 : 0.02); },
  frostPop: (m) => playTune([1568, 2093], 0.05, m ? 0.07 : 0.03),
  bark: (m) => m && playTune([196, 262], 0.07, 0.1),
  finder: (m) => m && playTune([659, 880, 1175], 0.07, 0.1),
  arrow: (m) => playSound(1100, 420, 0.08, "triangle", m ? 0.06 : 0.02),
  spark: (m) => playSound(620, 1150, 0.12, "sine", m ? 0.055 : 0.02),
  pop: () => { playSound(420, 1100, 0.1, "sine", 0.09); playSound(180, 60, 0.14, "square", 0.04); },
  bossPop: () => { playSound(200, 35, 1.1, "sawtooth", 0.12); playTune([523, 659, 784, 1046, 1318], 0.13); },
  ouch: (m) => { playSound(300, 110, 0.18, "sawtooth", m ? 0.09 : 0.03); if (m) buzz(40); },
  heal: (m) => m && playTune([660, 880], 0.07, 0.07),
  down: (m) => { playTune([392, 330, 262, 196], 0.13, 0.12); if (m) buzz([80, 60, 160]); },
  up: () => playTune([392, 523, 659, 784], 0.08, 0.12),
  heart: () => playTune([784, 1046], 0.07),
  throw: () => playSound(300, 760, 0.25, "sine", 0.05),
  boom: () => { playSound(130, 35, 0.4, "square", 0.11); playSound(420, 60, 0.2, "sawtooth", 0.05); },
  plop: () => playSound(240, 90, 0.14, "sine", 0.09),
  chant: () => playTune([300, 360, 300, 400], 0.16, 0.05),
  volleyUp: () => { playSound(500, 1500, 0.2, "triangle", 0.07); playSound(700, 1900, 0.2, "triangle", 0.05, 0.06); },
  rain: (m) => { for (let i = 0; i < 3; i++) playSound(1300 - i * 150, 300, 0.09, "triangle", m ? 0.06 : 0.025, i * 0.05); },
  hawk: () => { playSound(1900, 1200, 0.28, "sawtooth", 0.035); playSound(2100, 1400, 0.2, "sine", 0.05, 0.05); },
  trapSet: () => playTune([330, 294], 0.07, 0.07),
  trapBoom: (m) => { playSound(150, 38, 0.35, "square", m ? 0.1 : 0.05); playSound(700, 90, 0.16, "sawtooth", 0.05); },
  meteorUp: () => playSound(1400, 180, 0.95, "sine", 0.07),
  impact: (m) => { playSound(110, 26, 0.6, "sawtooth", m ? 0.13 : 0.06); playSound(380, 50, 0.25, "square", m ? 0.09 : 0.04); if (m) buzz(60); },
  blizzard: () => { playTune([1568, 1318, 1760, 2093], 0.06, 0.06); playSound(300, 700, 0.7, "sine", 0.04); },
  shatter: () => playTune([2093, 1760, 2349], 0.04, 0.07),
  thunder: (m) => { playSound(1800, 90, 0.25, "sawtooth", m ? 0.09 : 0.04); playSound(90, 40, 0.4, "square", m ? 0.08 : 0.03, 0.06); },
  seed: () => playSound(1500, 200, 0.18, "sawtooth", 0.05),
  pulse: (m) => m && playSound(700, 1500, 0.12, "sine", 0.05),
  nobody: (m) => m && playSound(300, 240, 0.12, "sine", 0.06),
  bastion: () => playTune([392, 523, 784], 0.06, 0.1),
  seismic: (m) => { playSound(120, 28, 0.55, "sawtooth", m ? 0.13 : 0.06); playSound(420, 60, 0.2, "square", m ? 0.09 : 0.04); if (m) buzz(60); },
  shock: () => playSound(100, 35, 0.3, "sawtooth", 0.06),
  spirit: () => playTune([587, 784, 1175, 1568], 0.06, 0.07),
  oath: () => playSound(1300, 900, 0.14, "triangle", 0.06),
  shieldUp: (m) => m && playSound(500, 950, 0.14, "triangle", 0.06),
  soak: (m) => playSound(1100, 700, 0.1, "triangle", m ? 0.07 : 0.02),
  hazardWarn: () => playSound(520, 700, 0.09, "square", 0.025),
  hazardOn: () => { playSound(900, 300, 0.1, "triangle", 0.05); playSound(200, 90, 0.12, "square", 0.03); },
  splat: () => playSound(500, 120, 0.16, "sine", 0.07),
  guard: () => playSound(1300, 1000, 0.09, "triangle", 0.05),
  linked: () => playTune([392, 494], 0.07, 0.05),
  bubblePop: () => { playSound(500, 1700, 0.09, "sine", 0.1); playSound(1200, 2200, 0.06, "triangle", 0.05, 0.05); },
  armorHit: (m) => { playSound(620, 420, 0.1, "triangle", m ? 0.09 : 0.03); playSound(1900, 1500, 0.06, "square", m ? 0.025 : 0.01); },
  armorBreak: () => { playSound(240, 50, 0.3, "square", 0.1); playSound(2200, 500, 0.22, "sawtooth", 0.06); playTune([1175, 1568], 0.07, 0.07); },
  locked: () => playSound(880, 1320, 0.07, "square", 0.035),
  rush: () => playSound(90, 220, 0.4, "sawtooth", 0.08),
  bonk: () => { playSound(200, 60, 0.25, "square", 0.1); playSound(900, 400, 0.15, "triangle", 0.06); },
  bone: () => playSound(700, 300, 0.12, "triangle", 0.05),
  thorn: () => playSound(1200, 500, 0.1, "triangle", 0.045),
  bossHere: () => { playSound(70, 45, 1, "sawtooth", 0.14); playSound(110, 60, 0.8, "square", 0.06, 0.2); },
  roar: () => playSound(150, 55, 0.6, "sawtooth", 0.1),
  room: () => playTune([262, 330, 392], 0.12, 0.09),
  clear: () => playTune([523, 659, 784, 1046], 0.1),
  zap: () => playSound(1800, 300, 0.14, "sawtooth", 0.04),
  echo: (m) => m && playTune([1046, 1318, 1046, 1318], 0.05, 0.08),
  wave: () => playTune([523, 659, 784, 1046], 0.06, 0.08),
  levelUp: (m) => playTune([523, 659, 784, 1046, 1318], 0.09, m ? 0.15 : 0.05),
  loot: (m) => m && playTune([784, 988, 1318], 0.07, 0.11),
  doors: () => playTune([392, 523, 784], 0.1, 0.08),
  stones: () => playTune([523, 698, 880, 1046], 0.1, 0.08),
  nextWave: () => playTune([330, 330, 440], 0.09, 0.09),
  stoneLit: () => { playTune([659, 988, 1318], 0.07, 0.12); buzz(40); },
  crystalHit: () => { playSound(1900, 1200, 0.14, "triangle", 0.09); playSound(300, 160, 0.1, "square", 0.04); },
  crystalBroke: () => playTune([1568, 1318, 1046, 784, 523], 0.07, 0.1),
  runAway: () => playSound(700, 1500, 0.16, "sine", 0.03),
  bought: (m) => playTune([1046, 1318, 1568], 0.06, m ? 0.12 : 0.04),
  noThanks: () => playTune([523, 440], 0.1, 0.07),
  wobble: () => { for (let i = 0; i < 5; i++) playSound(220 + i * 40, 160, 0.1, "square", 0.05, i * 0.28); },
  mimic: () => { playSound(140, 50, 0.7, "sawtooth", 0.12); playTune([330, 262], 0.12, 0.1); buzz([60, 40, 60]); },
  zoneOn: () => playSound(330, 440, 0.12, "triangle", 0.07),
  boon: () => playTune([659, 784, 988, 1318], 0.09, 0.12),
  lucky: (m) => m && playSound(1200, 1900, 0.09, "triangle", 0.06),
  frostWave: () => playTune([1760, 1318], 0.08, 0.04),
  shieldWave: () => playTune([523, 784, 1046], 0.06, 0.08),
  zoneWon: () => { playTune([523, 784, 1046], 0.07, 0.12); buzz(60); },
  chest: () => playTune([523, 659, 784, 1046, 1318, 1568], 0.07, 0.11),
  bossHurt: () => playSound(110, 40, 0.9, "sawtooth", 0.13),
  contract: () => playTune([659, 784, 1046, 1318], 0.08, 0.1),
  won: () => playTune([523, 523, 523, 659, 784, 659, 784, 1046], 0.14, 0.13),
  lost: () => playTune([392, 349, 311, 262], 0.22, 0.12),
  map: () => playTune([392, 523, 659, 784], 0.08, 0.1),
  leaving: () => playTune([523, 523, 784], 0.16, 0.1),
  lesson: () => playTune([523, 659, 784], 0.08),
};
function soundNews(n, mySlot) {
  if (n.type === "zoneTick") { const pitch = 300 + n.v * 5; playSound(pitch, pitch * 1.2, 0.1, "triangle", n.v >= 80 ? 0.1 : 0.06); return; } // higher when it's nearly full
  if (newsSounds[n.type]) newsSounds[n.type](n.who === mySlot); }
