// ===== SETTINGS: change these numbers and see what happens! =====
const heroHearts = 5;     // how many hits you can take
const heroSteps = 2;      // how many squares you can go before buying longer jumps
const starPower = 2;      // extra power for your next hit after you grab a star
const prizeEvery = 4;     // a heart or star shows up after this many rounds
const wallCount = 5;      // how many rocks are on the board
const heroColor = "#3fa9f5";

const mostAttackers = 2;  // how many monsters can attack in the same round

// The kinds of monsters. Attacks can be "slam", "beam", "bomb" or "stripes".
const monsterKinds = {
  gloop:    { name: "Gloop",      color: "#6fd15a", hearts: 2, steps: 1, attacks: ["slam", "bomb"] },
  boltbot:  { name: "Boltbot",    color: "#f2a33a", hearts: 3, steps: 1, attacks: ["beam", "bomb"] },
  spookums: { name: "Spookums",   color: "#b58cf0", hearts: 4, steps: 2, attacks: ["stripes", "slam", "beam"] },
  king:     { name: "King Grump", color: "#ef5b6e", hearts: 7, steps: 2, attacks: ["stripes", "beam", "bomb", "slam"] },
};

// Who is in each fight. Add more names to make a fight harder! (6 is the most.)
const fights = [
  ["gloop", "gloop"],
  ["boltbot", "gloop", "gloop"],
  ["spookums", "boltbot", "boltbot"],
  ["king", "spookums", "boltbot", "gloop"],
];

// ===== SETUP =====
const canvas = document.getElementById("game"); // the clear layer on top, for words and taps
const pen = canvas.getContext("2d");
const columns = 8;
const rows = 6;

const hero = { x: 0, y: 0, hearts: 0, star: false };
let monsters = [];    // everyone you still have to beat
// Where the monsters stand when a fight starts.
const startSpots = [[7, 2], [6, 4], [6, 0], [7, 5], [5, 2], [7, 0]];
let level = 0;
let round = 1;
let walls = [];
let prize = null;
let cursor = { x: 0, y: 0 };
let message = "";
let phase = "title";  // title, choose, busy, won, lost or champion
const boomLength = 600; // how long an attack takes, in milliseconds
let boomTime = 0;     // when the last attack landed, for the flash
let winCoins = 0;     // what the last win paid
let shotStart = 0;    // when an arrow or zap started flying (0 means none)
let shotTargets = [];
const shotTime = 260; // how long it flies, in milliseconds

// ===== SQUARES: helpers for the board =====
function same(a, b) { return a.x === b.x && a.y === b.y; }
function isIn(list, spot) { return list.some((other) => same(other, spot)); }
function distance(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
// Touching counts corners too, like a king in chess.
function isTouching(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1; }
function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

function allSquares() {
  const list = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) list.push({ x, y });
  return list;
}

// Spread out one step at a time, so you can't walk through rocks or each other.
function squaresInReach(walker, others, steps) {
  const found = [{ x: walker.x, y: walker.y }];
  let edge = found.slice();
  for (let i = 0; i < steps; i++) {
    const nextEdge = [];
    for (const spot of edge) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = { x: spot.x + dx, y: spot.y + dy };
        const onBoard = next.x >= 0 && next.y >= 0 && next.x < columns && next.y < rows;
        if (!onBoard || isIn(walls, next) || isIn(others, next) || isIn(found, next)) continue;
        found.push(next);
        nextEdge.push(next);
      }
    }
    edge = nextEdge;
  }
  return found;
}
function heroChoices() { return squaresInReach(hero, monsters, jumpDistance()); }

// Every red square, from all the monsters together.
function dangerSquares() { return monsters.flatMap((monster) => monster.danger); }

// You can hit in a straight line or a diagonal line, as far as your weapon reaches. Rocks block it.
function canHit(spot, enemy) {
  const weapon = myWeapon();
  const across = Math.abs(enemy.x - spot.x);
  const down = Math.abs(enemy.y - spot.y);
  // On a diagonal, you go across and down by the same amount.
  if (across !== 0 && down !== 0 && across !== down) return false;
  const far = Math.max(across, down);
  if (far > weapon.reach) return false;
  if (weapon.overRocks) return true;
  const dx = Math.sign(enemy.x - spot.x);
  const dy = Math.sign(enemy.y - spot.y);
  for (let i = 1; i < far; i++) {
    if (isIn(walls, { x: spot.x + dx * i, y: spot.y + dy * i })) return false;
  }
  return true;
}

// You hit the closest monster. If two are just as close, you hit the weaker one.
function findTarget(spot) {
  const inReach = monsters.filter((monster) => canHit(spot, monster));
  inReach.sort((a, b) => distance(spot, a) - distance(spot, b) || a.hearts - b.hearts);
  return inReach[0];
}

// Most weapons hit one monster, but some hit a few at the same time.
function findAllTargets(spot) {
  const first = findTarget(spot);
  if (!first) return [];
  const weapon = myWeapon();
  if (weapon.hitsAll) return monsters.filter((monster) => canHit(spot, monster));
  if (weapon.splash) return monsters.filter((monster) => monster === first || isTouching(monster, first));
  return [first];
}

// ===== STARTING A FIGHT =====
function startFight(newLevel) {
  level = newLevel;
  round = 1;
  prize = null;
  Object.assign(hero, { x: 0, y: 3, hearts: maxHearts(), star: false });
  monsters = fights[level].map((id, i) => {
    const kind = monsterKinds[id];
    return { id, kind, x: startSpots[i][0], y: startSpots[i][1], hearts: kind.hearts, danger: [], frozen: false };
  });
  placeWalls();
  cursor = { x: hero.x, y: hero.y };
  planAttacks();
  message = "Dodge the red squares. Stop on a 🎯 to hit a monster!";
  phase = "choose";
}

function placeWalls() {
  // Try again if the rocks shut somebody in: every open square must be reachable.
  do {
    walls = [];
    while (walls.length < wallCount) {
      const spot = pick(allSquares());
      if (distance(spot, hero) > 1 && monsters.every((monster) => distance(spot, monster) > 1) && !isIn(walls, spot)) walls.push(spot);
    }
  } while (squaresInReach(hero, [], 99).length < columns * rows - wallCount);
}

// ===== THE MONSTERS' BRAINS =====
function attackSquares(enemy, kind) {
  const target = { x: hero.x, y: hero.y };
  const side = pick([0, 1]);
  return allSquares().filter((spot) => {
    if (isIn(monsters, spot) || isIn(walls, spot)) return false;
    if (kind === "slam") return Math.abs(spot.x - enemy.x) <= 1 && Math.abs(spot.y - enemy.y) <= 1;
    // Beams shoot over the squares right next to the enemy, so close up is safe!
    if (kind === "beam") return (spot.x === enemy.x || spot.y === enemy.y) && distance(spot, enemy) > 1;
    if (kind === "bomb") return Math.abs(spot.x - target.x) <= 1 && Math.abs(spot.y - target.y) <= 1;
    return spot.x % 2 === side; // stripes
  });
}

// Monsters show their attacks BEFORE you move. Skip any attack that would
// leave you with nowhere safe to go.
function planAttacks() {
  for (const monster of monsters) monster.danger = [];
  const choices = heroChoices();
  let attackers = 0;
  const mixedUp = monsters.slice().sort(() => Math.random() - 0.5); // so they take turns
  for (const monster of mixedUp) {
    if (attackers >= mostAttackers) return;
    for (let i = 0; i < 10 && monster.danger.length === 0; i++) {
      monster.attack = pick(monster.kind.attacks); // remembered, so the 3D picture can match
      monster.danger = attackSquares(monster, monster.attack);
      const danger = dangerSquares();
      if (choices.every((spot) => isIn(danger, spot))) monster.danger = [];
    }
    if (monster.danger.length) attackers++;
  }
}

function enemyMoveSpot(enemy, wasBonked) {
  const others = monsters.filter((monster) => monster !== enemy);
  if (wasBonked) {
    // Bounce away, so you have to chase it again.
    const far = allSquares().filter((spot) =>
      distance(spot, hero) >= 2 && !isTouching(spot, hero) && distance(spot, hero) <= 4 &&
      !isIn(walls, spot) && !isIn(others, spot));
    if (far.length) return pick(far);
  }
  const choices = squaresInReach(enemy, [hero, ...others], enemy.kind.steps);
  if (Math.random() < 0.3) return pick(choices);
  return choices.sort((a, b) => distance(a, hero) - distance(b, hero))[0];
}

// ===== ONE ROUND: you move and hit, the attacks land, the monsters move =====
async function playRound(spot) {
  phase = "busy";
  message = "";
  for (const monster of monsters) monster.frozen = false; // the ice melts after one round
  await hop(hero, spot);
  grabPrize();

  const targets = findAllTargets(hero);
  if (targets.length) {
    await bonk(targets);
    for (const target of targets) if (target.hearts <= 0) beatMonster(target);
    if (monsters.length === 0) return winFight();
  }

  await landAttacks();
  if (hero.hearts <= 0) {
    phase = "lost";
    playSound(150, 0.5);
    return;
  }

  await moveMonsters(targets);
  if (round % prizeEvery === 0 && !prize) addPrize();
  round++;
  planAttacks();
  cursor = { x: hero.x, y: hero.y };
  phase = "choose";
}

async function moveMonsters(targets) {
  // Each one picks a square after the one before it, so two never land together.
  const hops = [];
  for (const monster of monsters) {
    if (!monster.frozen) hops.push(hop(monster, enemyMoveSpot(monster, targets.includes(monster))));
  }
  await Promise.all(hops);
  if (prize && isIn(monsters, prize)) prize = null; // a monster squashed it
}

async function bonk(targets) {
  const weapon = myWeapon();
  hero.swingStart = performance.now();
  hero.lookAt = targets[0];
  if (weapon.blaster || targets.some((enemy) => !isTouching(hero, enemy))) {
    shotTargets = targets;
    shotStart = performance.now();
    await wait(shotTime);
    shotStart = 0;
  }
  const power = weapon.power + (hero.star ? starPower : 0);
  for (const enemy of targets) {
    enemy.hearts = Math.max(0, enemy.hearts - power);
    enemy.frozen = Boolean(weapon.freezes);
    addSparkles(enemy, "#ffe066", 14);
    addFloater(enemy, "-" + power, "#ffe066");
  }
  const coins = earnCoins(coinsPerBonk * (weapon.coinTimes || 1) * targets.length);
  message = (hero.star ? "⭐ SUPER " : "") + weapon.hit + " +" + coins + " coins";
  hero.star = false;
  playSound(520, 0.12);
  await Promise.all(targets.map(shake));
}

// Taking a monster out of the list also takes away its red squares.
function beatMonster(enemy) {
  monsters = monsters.filter((monster) => monster !== enemy);
  message = "POOF! " + enemy.kind.name + " is gone!";
  addSparkles(enemy, enemy.kind.color, 40);
  addSmoke(enemy);
  addFloater(enemy, "POOF!", "#ffffff");
  playSound(660, 0.15);
}

async function landAttacks() {
  const danger = dangerSquares();
  if (danger.length) {
    boomTime = performance.now();
    playSound(110, 0.2);
    await wait(boomLength / 2); // let the attack come down first
  }
  if (isIn(danger, hero)) {
    hero.hearts--;
    message = "Ouch! You lost a heart.";
    addSparkles(hero, "#ffffff", 10);
    addFloater(hero, "Ouch!", "#ff9aa8");
    await shake(hero);
  } else {
    if (!message) message = "Dodged!";
    await wait(boomLength / 2);
  }
  for (const monster of monsters) monster.danger = [];
}

function winFight() {
  winCoins = earnCoins(coinsPerWin * (level + 1));
  setTimeout(() => playSound(880, 0.3), 150);
  phase = level === fights.length - 1 ? "champion" : "won";
}

function addPrize() {
  const open = allSquares().filter((spot) =>
    !isIn(walls, spot) && !isIn(monsters, spot) && distance(spot, hero) >= 2);
  prize = { ...pick(open), kind: pick(["heart", "star"]) };
}

function grabPrize() {
  if (!prize || !same(prize, hero)) return;
  if (prize.kind === "star") hero.star = true;
  else hero.hearts = Math.min(maxHearts(), hero.hearts + 1);
  message = prize.kind === "star" ? "Your next bonk is super strong!" : "You got a heart back!";
  addSparkles(prize, "#ffe066", 20);
  prize = null;
  playSound(780, 0.15);
}

// ===== MOVING PICTURES AND SOUND =====
function wait(milliseconds) { return new Promise((done) => setTimeout(done, milliseconds)); }

async function hop(who, spot) {
  if (same(who, spot)) return;
  who.from = { x: who.x, y: who.y };
  who.hopStart = performance.now();
  who.x = spot.x;
  who.y = spot.y;
  await wait(300);
  who.from = null;
}

async function shake(who) {
  who.shaking = true;
  await wait(400);
  who.shaking = false;
}

let speaker = null;
function playSound(pitch, seconds) {
  try {
    speaker = speaker || new (window.AudioContext || window.webkitAudioContext)();
    const note = speaker.createOscillator();
    const volume = speaker.createGain();
    note.type = "triangle";
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(0.15, speaker.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, speaker.currentTime + seconds);
    note.connect(volume).connect(speaker.destination);
    note.start();
    note.stop(speaker.currentTime + seconds);
  } catch (error) { /* no sound is okay, the game still works */ }
}

// ===== CONTROLS =====
function choose(spot) {
  if (phase === "busy" || phase === "shop") return;
  if (phase === "choose") {
    if (isIn(heroChoices(), spot)) playRound(spot);
    else message = "Too far! Pick a glowing square.";
    return;
  }
  // A brand new player goes straight to the fight. Everyone else visits the shop.
  if (phase === "title" && saved.coins === 0 && saved.owned.length === 1 && saved.jumps === 0 && saved.income === 0 && saved.rebirths === 0) return startFight(0);
  const next = nextLevel();
  phase = "shop";
  shopLevel = next;
  openShop(() => startFight(shopLevel));
}

let shopLevel = 0; // who you fight when you leave the shop
function nextLevel() {
  if (phase === "shop") return shopLevel;
  if (phase === "won") return level + 1;
  if (phase === "lost") return level;
  return 0;
}

canvas.addEventListener("pointerdown", (event) => {
  if (phase !== "choose") return choose(hero); // any tap closes a pop-up
  const spot = squareAt(event.clientX, event.clientY);
  if (!spot) return;
  cursor = spot;
  choose({ x: spot.x, y: spot.y });
});
// With a mouse, the arrow follows along so you can see where you would go.
canvas.addEventListener("pointermove", (event) => {
  if (phase !== "choose" || event.pointerType !== "mouse") return;
  cursor = squareAt(event.clientX, event.clientY) || cursor;
});

const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
window.addEventListener("keydown", (event) => {
  if (phase === "shop") return; // the shop has its own buttons
  if (arrows[event.key]) {
    event.preventDefault(); // don't scroll the page
    if (phase !== "choose") return;
    const [dx, dy] = arrows[event.key];
    cursor.x = Math.max(0, Math.min(columns - 1, cursor.x + dx));
    cursor.y = Math.max(0, Math.min(rows - 1, cursor.y + dy));
  }
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (!event.repeat) choose({ x: cursor.x, y: cursor.y });
  }
});

