// ===== EFFECTS: sparkles, bonk words and screen shake =====
// Effects only watch the news. They can never change the match.
const effects = { bits: [], words: [], flash: new Map(), shake: 0 };
function clearEffects() { Object.assign(effects, { bits: [], words: [], flash: new Map(), shake: 0 }); }

function burst(x, y, z, colors, count, speed, size = 6) {
  for (let i = 0; i < count && effects.bits.length < 160; i++) { // a limit, so phones stay fast
    const turn = Math.random() * Math.PI * 2, fast = speed * (0.4 + Math.random() * 0.6);
    effects.bits.push({
      x, y, z, goX: Math.cos(turn) * fast, goY: Math.sin(turn) * fast, goZ: 120 + Math.random() * 220,
      life: 0.5 + Math.random() * 0.3, size: size * (0.6 + Math.random() * 0.7), color: colors[i % colors.length],
    });
  }
}
function floatWord(x, y, text, color, size = 26) { effects.words.push({ x, y, z: 80, text, color, size, life: 0.9 }); }

const newsEffects = {
  Impact(n, mine) {
    effects.flash.set(n.who, 0.12);
    const big = n.size > combat.strongPush;
    burst(n.x, n.y, 24, ["#fff", "#ffd23f", "#ff9a3d"], big ? 12 : 6, big ? 330 : 190);
    if (big) floatWord(n.x, n.y, n.size > 800 ? "KA-BONK!" : "BONK!", "#ffd23f", n.size > 800 ? 34 : 26);
    if (mine) effects.shake = Math.min(12, n.size / 70);
  },
  Slam(n) { burst(n.x, n.y, 20, ["#fff", "#cfd6ff"], 7, 200); },
  Missed(n) { burst(n.x, n.y, 20, ["rgba(255,255,255,.6)"], 3, 70, 5); },
  Charged(n) { floatWord(n.x, n.y, weapons[n.gear].charge.name + "!", "#6fe0a5", 24); },
  ChargeLost(n, mine) {
    if (n.why === "hit") floatWord(n.x, n.y, "stopped!", "#ff8a2b", 20);
    else if (mine && n.why !== "stopped") floatWord(n.x, n.y, { early: "too early!", long: "too long!", wait: "not ready yet" }[n.why] || "", "#cfd6ff", 20);
  },
  Fizzle(n) { floatWord(n.x, n.y, "fizzle...", "#cfd6ff", 20); },
  Stepped(n) { for (const [x, y] of [[n.x, n.y], [n.toX, n.toY]]) burst(x, y, 24, ["#5b4a9c", "#b784ff"], 12, 150, 9); },
  Sprung(n) { burst(n.x, n.y, 10, ["#7ce7ff", "#fff"], 16, 300, 8); },
  Dodged(n) { floatWord(n.x, n.y, "dodged!", "#7cc7ff", 20); },
  Dash(n) { burst(n.x, n.y, 4, ["rgba(255,255,255,.8)"], 5, 90, 8); },
  Spring(n) { burst(n.x, n.y, 6, ["#ff8ad1", "#fff"], 8, 160); },
  FellOut(n) { burst(n.x, n.y, 0, ["#8a5bd6", "#b784ff", "#d9c2ff"], 14, 170, 9); floatWord(n.x, n.y, "SPLOOP!", "#d9c2ff"); },
  ItemLost(n) { burst(n.x, n.y, 0, ["#8a5bd6", "#b784ff"], 8, 130, 8); },
  ItemBack(n) { burst(n.x, n.y, 10, ["#fff"], 6, 110); },
  Respawned(n) { burst(n.x, n.y, 20, ["#fff", "#6fe0a5"], 10, 180); },
  Poof(n) { burst(n.x, n.y, 20, ["#fff", "#dfe5ff"], 12, 150, 10); },
  Equipped(n) { floatWord(n.x, n.y, gearInfo(n.gear).name + "!", "#ffd23f", 24); burst(n.x, n.y, 20, ["#ffd23f", "#fff"], 10, 170); },
  GearBack(n) { burst(n.x, n.y, 10, ["#ffd23f", "#6fe0a5"], 6, 110); },
  Power(n) { floatWord(n.x, n.y, weapons[n.gear].power.name + "!", "#ff8ad1", 24); },
  ShotGone(n) { burst(n.x, n.y, 20, ["#fff", "#7ce7ff"], 5, 110); },
  Boosted(n) { burst(n.x, n.y, 10, ["#bfefff", "#fff"], 5, 90); },
  Left(n) { burst(n.x, n.y, 20, ["#fff"], 14, 180, 10); },
  Goblin(n) { floatWord(n.x, n.y, "GOBLIN!", "#a6e36e"); burst(n.x, n.y, 10, ["#a6e36e", "#ffd23f"], 10, 170); },
  Claimed(n) { floatWord(n.x, n.y, "This way!", teamColors[n.team] ? teamColors[n.team].color : "#fff"); },
  Delivered(n) {
    const color = teamColors[n.team] ? teamColors[n.team].color : "#fff";
    floatWord(n.x, n.y, "+1", color, 48);
    burst(n.x, n.y, 30, [color, "#fff", "#ffd23f"], 26, 330, 8);
  },
};

function updateEffects(seconds) {
  for (const bit of effects.bits) {
    bit.life -= seconds;
    bit.x += bit.goX * seconds;
    bit.y += bit.goY * seconds;
    bit.goZ -= 700 * seconds;
    bit.z = Math.max(0, bit.z + bit.goZ * seconds);
  }
  effects.bits = effects.bits.filter((b) => b.life > 0);
  for (const word of effects.words) { word.life -= seconds; word.z += 60 * seconds; }
  effects.words = effects.words.filter((w) => w.life > 0);
  for (const [id, left] of effects.flash) if (left - seconds <= 0) effects.flash.delete(id); else effects.flash.set(id, left - seconds);
  effects.shake = Math.max(0, effects.shake - 40 * seconds);
}
