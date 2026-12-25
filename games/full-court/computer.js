// ===== HOW THE COMPUTER PLAYERS THINK =====
// Each one asks: Do I have the ball? Is it loose? Is my team attacking? If not, I guard someone.

// Where each player likes to stand: how far from the hoop, and which side.
const attackSpots = [[7.6, 0], [5.5, -5], [5.5, 5], [2, -3.2], [2, 3.2]];

function runTo(p, x, z, seconds) {
  const far = Math.hypot(x - p.x, z - p.z);
  if (far < 0.2) return;
  movePlayer(p, x - p.x, z - p.z, Math.min(computerSpeed, far * 5), seconds);
}

function moveComputer(p, seconds) {
  p.think -= seconds;
  if (ball.holder === p.i) { playWithBall(p, seconds); return; }
  p.charging = false;
  if (ball.state === "pass" && ball.to === p.i) return; // stand still to catch it
  if (ball.state === "loose" && mode === "play" && isChaser(p)) { runTo(p, ball.x, ball.z, seconds); return; }
  if (offense === p.team) getOpen(p, seconds);
  else guard(p, seconds);
}

// Only the two closest players on a team chase a loose ball.
function isChaser(p) {
  const closer = teamOf(p.team).filter((friend) => distance(friend, ball) < distance(p, ball));
  return closer.length < 2;
}

function getOpen(p, seconds) {
  const [away, side] = attackSpots[p.spot];
  const wander = Math.sin(gameClock * 0.7 + p.i * 2);
  runTo(p, attackSide(p.team) * (hoopX - away + wander), side + wander, seconds);
}

function playWithBall(p, seconds) {
  const hoop = hoopFor(p.team);
  const far = distance(p, hoop);
  const enemy = nearest(teamOf(1 - p.team), p);
  const guarded = distance(enemy, p) < 1.5;
  p.heldTime += seconds;

  if (p.charging) { // getting ready to shoot
    p.windup -= seconds;
    p.face = Math.atan2(hoop.x - p.x, hoop.z - p.z);
    if (p.windup <= 0) shoot(p, Math.random() < computerShotChance - far * 0.025 - (guarded ? 0.12 : 0));
    return;
  }
  if (far < p.range || (p.heldTime > 7 && far < 9)) {
    p.charging = true;
    p.windup = 0.65;
    return;
  }
  if (p.think <= 0) {
    p.think = 0.7;
    if (Math.random() < (guarded ? 0.4 : 0.1)) { pass(p, bestPass(p)); return; }
  }
  // Run at the hoop, but lean away from a defender who is close.
  let x = (hoop.x - p.x) / far, z = (hoop.z - p.z) / far;
  if (guarded) { x += (p.x - enemy.x) * 0.4; z += (p.z - enemy.z) * 0.7; }
  movePlayer(p, x, z, computerSpeed * 0.92, seconds);
}

function guard(p, seconds) {
  const holder = players[ball.holder];
  let mark = players.find((enemy) => enemy.team !== p.team && enemy.spot === p.spot);
  if (holder) {
    // The closest computer defender always goes to the player with the ball.
    const helpers = teamOf(p.team).filter((friend) => !humans[friend.i]);
    if (nearest(helpers, holder) === p) mark = holder;
  }
  // Stand between them and the hoop they want.
  const hoop = hoopFor(mark.team);
  const far = distance(mark, hoop) || 1;
  const gap = Math.min(far, mark === holder ? 1.1 : 1.9);
  runTo(p, mark.x + (hoop.x - mark.x) / far * gap, mark.z + (hoop.z - mark.z) / far * gap, seconds);
  if (mark === holder && p.think <= 0 && mode === "play") {
    p.think = 1;
    trySteal(p, computerStealChance);
  }
}
