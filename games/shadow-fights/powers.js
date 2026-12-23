// ===== SHADOW POWERS =====
// Each power uses up shadow energy. The energy bar fills up again by itself.
// The numbers for powers are in the settings at the top of game.js.

function updatePowers(wants, seconds) {
  player.energy = Math.min(100, player.energy + energyFillSpeed * seconds);

  if (wants.clone && !clone && player.energy >= cloneCost) makeClone();
  if (clone) updateClone(seconds);
}

// ----- Shadow Clone: a see-through copy of you that fights the enemy -----
function makeClone() {
  player.energy -= cloneCost;
  // Pop the clone out at your side.
  const side = player.angle + Math.PI / 2;
  clone = makeFighter(player.x + Math.sin(side) * 1.2, player.z + Math.cos(side) * 1.2);
  clone.y = player.y;
  clone.health = cloneHealth;
  clone.timeLeft = cloneTime;
  showMessage("SHADOW CLONE!", 0.8);
}

function updateClone(seconds) {
  // The clone uses the same brain as the computer, but chases the enemy.
  moveFighter(clone, enemy, computerWants(clone, enemy, seconds, playerSpeed), seconds);
  keepApart(clone, enemy);
  checkPunch(clone, enemy);
  checkPunch(enemy, clone); // the enemy can hit your clone too

  clone.timeLeft -= seconds;
  if (clone.timeLeft <= 0 || clone.health <= 0 || clone.y < -10) clone = null; // poof!
}
