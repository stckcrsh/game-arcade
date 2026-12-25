// ===== SETTINGS: change these numbers and see what happens! =====
const gameSeconds = 180;          // how long one game lasts
const playersPerTeam = 5;         // 5 against 5 (1 to 5 works)
const runSpeed = 7.8;             // how fast you go when you hold A
const jogSpeed = 5.6;             // how fast you go with just the arrows
const shootingMoveSpeed = 2.2;    // you can still move a little while you hold S
const quickness = 11;             // how fast you start, stop and turn (small = slippery)
const meterSeconds = 1.1;         // how long the shot meter takes to fill up
const greenSize = 0.32;           // how big the green part is, up close (1 = the whole meter)
const stealChance = 0.4;          // how often your steal works (1 = always)
const computerSpeed = 5.2;
const computerShotChance = 0.6;   // how good the computer players are at shooting
const computerStealChance = 0.1;
const teamNames = ["RED", "BLUE"];
const teamColors = ["#e63946", "#2a6ff0"];

// ===== THE COURT (1 is about 1 meter) =====
// x goes from one hoop to the other. z goes toward you. y is up.
const court = { endX: 14, sideZ: 7.5 };
const extraRoom = 0.9; // you can run this far past the lines
const hoopX = 12.6;
const hoopHeight = 3.05;
const threePointDistance = 6.75;
const ballSize = 0.26;
const ballGravity = 13;

// ===== EVERYTHING THAT IS HAPPENING RIGHT NOW =====
let mode = "title"; // title, join (typing a code), lobby, play, basket (a short rest after a score) or over
let timeLeft = gameSeconds;
let overtime = false;
let score = [0, 0];
let players = [];
let ball = null;
let offense = 0;      // the team that has the ball, or had it last
let restTime = 0;     // counts down in "basket" mode
let gameClock = 0;
let myPlayer = 0;     // which player on the court is me
// The newest thing that happened. Everybody's screen watches this to make sounds and words.
let news = { count: 0, kind: "", team: 0, points: 0 };

// Players controlled by a real person. humans[3] means player 3 is a person.
let humans = {};
function newInput() { return { x: 0, z: 0, run: false, hold: false, passes: 0, shots: 0, good: false }; }
function addHuman(i) { humans[i] = { input: newInput(), seenPasses: 0, seenShots: 0 }; }

function tell(kind, team = 0, points = 0) {
  news = { count: news.count + 1, kind, team, points };
}

// ===== SMALL HELPERS =====
function keepBetween(number, smallest, biggest) {
  return Math.max(smallest, Math.min(biggest, number));
}
function distance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
// Red shoots at the right hoop (+1), blue at the left hoop (-1).
function attackSide(team) { return team === 0 ? 1 : -1; }
function hoopFor(team) { return { x: attackSide(team) * hoopX, z: 0 }; }
function teamOf(team) { return players.filter((p) => p.team === team); }
function nearest(list, spot) {
  return list.reduce((best, p) => (!best || distance(p, spot) < distance(best, spot) ? p : best), null);
}
function enemyDistance(p) { return distance(nearest(teamOf(1 - p.team), p), p); }

// ===== STARTING =====
function setUpCourt() {
  players = [];
  for (let team = 0; team < 2; team++) {
    for (let spot = 0; spot < playersPerTeam; spot++) {
      const side = -attackSide(team);
      players.push({
        i: players.length, team, spot, speedX: 0, speedZ: 0,
        x: side * [1.5, 4, 4, 7, 7][spot], z: [0, -4, 4, -2, 2][spot],
        face: attackSide(team) * Math.PI / 2,
        charging: false, windup: 0, hop: 0, think: 0, range: 5, heldTime: 0, stealRest: 0,
      });
    }
  }
  ball = { x: 0, y: 2.5, z: 0, speedX: 0, speedY: 6, speedZ: 0, state: "loose", holder: -1, safeTime: 0, age: 0 };
}

function startGame() {
  setUpCourt();
  humans = {};
  score = [0, 0];
  timeLeft = gameSeconds;
  overtime = false;
  gameClock = 0;
  mode = "play";
  tell("start");
}

// ===== THE BALL =====
function giveBall(p, safeTime = 0.8) {
  ball.state = "held";
  ball.holder = p.i;
  ball.safeTime = safeTime; // nobody can steal it for this long
  offense = p.team;
  p.heldTime = 0;
  p.range = 2 + Math.random() * 5.5; // how close a computer player wants to get
  p.charging = false;
  p.think = 0.6;
}

function placeHeldBall() {
  const p = players[ball.holder];
  if (!p) return;
  const reach = p.charging ? 0.25 : 0.55;
  ball.x = p.x + Math.sin(p.face) * reach + Math.cos(p.face) * (p.charging ? 0 : 0.35);
  ball.z = p.z + Math.cos(p.face) * reach - Math.sin(p.face) * (p.charging ? 0 : 0.35);
  ball.y = p.charging ? 2.35 : ballSize + Math.abs(Math.sin(performance.now() / 150)) * 0.85;
}

function flyBall(state, target, seconds, arc) {
  Object.assign(ball, { state, holder: -1, from: { x: ball.x, y: ball.y, z: ball.z }, target, flight: 0, seconds, arc });
}

// good is true when the meter was in the green.
function shoot(p, good) {
  const hoop = hoopFor(p.team);
  const far = distance(p, hoop);
  p.charging = false;
  p.hop = 0.5;
  ball.y = 2.5;
  let target = { x: hoop.x, y: hoopHeight, z: hoop.z };
  if (!good) { // aim at the edge of the rim so it bounces off
    const turn = Math.random() * Math.PI * 2;
    target = { x: hoop.x + Math.cos(turn) * 0.5, y: hoopHeight + 0.2, z: Math.sin(turn) * 0.5 };
  }
  flyBall("shot", target, 0.8 + far * 0.05, 1.2 + far * 0.18);
  ball.good = good;
  ball.team = p.team;
  ball.points = far > threePointDistance ? 3 : 2;
  tell("shot", p.team);
}

function pass(p, friend) {
  if (!friend) return;
  p.charging = false;
  p.face = Math.atan2(friend.x - p.x, friend.z - p.z);
  ball.y = 1.4;
  flyBall("pass", null, 0.15 + distance(p, friend) / 15, 0.5);
  ball.to = friend.i;
  ball.team = p.team;
  ball.tried = []; // defenders who already had a chance to catch this pass
  tell("pass", p.team);
}

function moveBall(seconds) {
  ball.safeTime -= seconds;
  if (ball.state === "held") { placeHeldBall(); return; }

  if (ball.state === "loose") {
    ball.age += seconds;
    ball.speedY -= ballGravity * seconds;
    ball.x += ball.speedX * seconds;
    ball.y += ball.speedY * seconds;
    ball.z += ball.speedZ * seconds;
    if (ball.y < ballSize) {
      ball.y = ballSize;
      ball.speedY *= -0.65;
      ball.speedX *= 0.8;
      ball.speedZ *= 0.8;
    }
    // Bounce off invisible walls, so the ball never leaves the court.
    if (Math.abs(ball.x) > court.endX) { ball.x = Math.sign(ball.x) * court.endX; ball.speedX *= -0.7; }
    if (Math.abs(ball.z) > court.sideZ) { ball.z = Math.sign(ball.z) * court.sideZ; ball.speedZ *= -0.7; }
    if (mode === "play" && ball.age > 0.35 && ball.y < 2.4) {
      const p = nearest(players, ball);
      if (distance(p, ball) < 0.95) giveBall(p);
    }
    return;
  }

  // A pass or a shot: slide from the start to the target, plus a curve upward.
  ball.flight = Math.min(1, ball.flight + seconds / ball.seconds);
  const t = ball.flight;
  const target = ball.state === "pass" ? { x: players[ball.to].x, y: 1.4, z: players[ball.to].z } : ball.target;
  ball.x = ball.from.x + (target.x - ball.from.x) * t;
  ball.z = ball.from.z + (target.z - ball.from.z) * t;
  ball.y = ball.from.y + (target.y - ball.from.y) * t + ball.arc * 4 * t * (1 - t);

  if (ball.state === "pass") {
    for (const p of teamOf(1 - ball.team)) {
      if (distance(p, ball) > 0.8 || ball.tried.includes(p.i)) continue;
      ball.tried.push(p.i);
      if (Math.random() < 0.3) { giveBall(p); tell("steal", p.team); return; }
    }
    if (t === 1) giveBall(players[ball.to]);
  } else if (t === 1) {
    if (ball.good) makeBasket();
    else dropBall(-Math.sign(ball.x) * (1 + Math.random() * 4), 3.5, Math.random() * 6 - 3);
  }
}

function dropBall(speedX, speedY, speedZ) {
  Object.assign(ball, { state: "loose", holder: -1, speedX, speedY, speedZ, age: 0 });
  if (mode === "play") tell("rim");
}

function makeBasket() {
  score[ball.team] += ball.points;
  mode = "basket";
  restTime = 2;
  offense = 1 - ball.team; // now it's the other team's turn
  tell("basket", ball.team, ball.points);
  dropBall(0, -2, 0);
}

function afterBasket() {
  if (overtime || timeLeft <= 0) {
    if (score[0] !== score[1]) { endGame(); return; }
    overtime = true;
  }
  mode = "play";
  // The team that got scored on starts under that hoop.
  const hoop = hoopFor(1 - offense);
  giveBall(nearest(teamOf(offense), hoop), 1.5);
}

function endGame() {
  mode = "over";
  tell("over", score[0] > score[1] ? 0 : 1);
}

// ===== STEALING AND THE PASS BUTTON =====
function trySteal(p, chance) {
  const holder = players[ball.holder];
  if (!holder || holder.team === p.team || ball.safeTime > 0 || distance(p, holder) > 1.7) return;
  if (Math.random() < chance) { giveBall(p); tell("steal", p.team); }
}

// Pick a teammate who is open and in the direction you are facing.
function bestPass(p) {
  let best = null, bestPoints = -Infinity;
  for (const friend of teamOf(p.team)) {
    if (friend === p) continue;
    const far = distance(p, friend) || 1;
    const facing = ((friend.x - p.x) * Math.sin(p.face) + (friend.z - p.z) * Math.cos(p.face)) / far;
    let points = facing * 3 + Math.min(4, enemyDistance(friend)) - far * 0.15;
    if (humans[friend.i]) points += 1.5; // share with real people
    if (points > bestPoints) { best = friend; bestPoints = points; }
  }
  return best;
}

// D does three jobs: pass, ask a computer teammate for the ball, or steal.
function pressPass(p) {
  if (ball.state !== "held") return;
  const holder = players[ball.holder];
  if (holder === p) pass(p, bestPass(p));
  else if (holder.team === p.team) { if (!humans[holder.i]) pass(holder, p); }
  else if (p.stealRest <= 0) { p.stealRest = 0.7; trySteal(p, stealChance); }
}

// ===== THE GREEN PART OF THE METER =====
// Far away shots and guarded shots get a smaller green part.
function greenZone(p) {
  let size = greenSize - distance(p, hoopFor(p.team)) * 0.012;
  if (enemyDistance(p) < 1.5) size *= 0.7;
  size = Math.max(0.07, size);
  return { start: 0.72 - size / 2, end: 0.72 + size / 2 };
}

// ===== MOVING PLAYERS =====
function movePlayer(p, x, z, speed, seconds) {
  const length = Math.hypot(x, z);
  if (length < 0.05) return;
  p.face = Math.atan2(x, z);
  p.x += x / length * speed * seconds;
  p.z += z / length * speed * seconds;
}

function moveHuman(p, human, seconds) {
  const input = human.input;
  p.charging = input.hold && ball.holder === p.i;
  let speed = input.run ? runSpeed : jogSpeed;
  if (p.charging) speed = shootingMoveSpeed;
  // Speed up and slow down smoothly, in any direction you steer.
  const change = Math.min(1, quickness * seconds);
  p.speedX += (input.x * speed - p.speedX) * change;
  p.speedZ += (input.z * speed - p.speedZ) * change;
  p.x += p.speedX * seconds;
  p.z += p.speedZ * seconds;
  if (p.charging) p.face = Math.atan2(hoopFor(p.team).x - p.x, -p.z);
  else if (Math.hypot(input.x, input.z) > 0.1) p.face = Math.atan2(input.x, input.z);

  // The buttons are counted, so a press never gets lost or used twice.
  if (input.passes !== human.seenPasses) {
    human.seenPasses = input.passes;
    if (mode === "play") pressPass(p);
  }
  if (input.shots !== human.seenShots) {
    human.seenShots = input.shots;
    if (mode === "play" && ball.holder === p.i) shoot(p, input.good);
  }
}

// Players can't stand inside each other.
function pushApart() {
  for (const a of players) {
    for (const b of players) {
      const far = distance(a, b);
      if (a.i >= b.i || far > 0.85 || far === 0) continue;
      const push = (0.85 - far) / far;
      const x = (a.x - b.x) * push, z = (a.z - b.z) * push;
      // Computer players step out of the way of real people, so you never get stuck.
      const share = Boolean(humans[a.i]) === Boolean(humans[b.i]) ? 0.5 : humans[a.i] ? 0 : 1;
      a.x += x * share; a.z += z * share;
      b.x -= x * (1 - share); b.z -= z * (1 - share);
    }
  }
  for (const p of players) {
    p.x = keepBetween(p.x, -court.endX - extraRoom + 0.4, court.endX + extraRoom - 0.4);
    p.z = keepBetween(p.z, -court.sideZ - extraRoom, court.sideZ + extraRoom);
  }
}

// ===== ONE MOMENT OF THE GAME =====
function updateGame(seconds) {
  if (mode !== "play" && mode !== "basket") return;
  gameClock += seconds;
  if (mode === "play") {
    if (!overtime) timeLeft = Math.max(0, timeLeft - seconds);
    // A shot in the air still counts when time runs out.
    if (timeLeft === 0 && !overtime && ball.state !== "shot") {
      if (score[0] !== score[1]) { endGame(); return; }
      overtime = true;
      tell("overtime");
    }
  }
  for (const p of players) {
    p.hop = Math.max(0, p.hop - seconds);
    p.stealRest -= seconds;
    if (humans[p.i]) moveHuman(p, humans[p.i], seconds);
    else moveComputer(p, seconds);
  }
  pushApart();
  moveBall(seconds);
  if (mode === "basket") {
    restTime -= seconds;
    if (restTime <= 0) afterBasket();
  }
}
