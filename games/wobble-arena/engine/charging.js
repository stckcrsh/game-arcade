// ===== CHARGING: tap ACTION to hit, or hold it and let go for a hold move =====
// Only the host's clock measures how long you held. A phone just says "press number 7
// started" and "press number 7 ended", so nobody can pretend they held it for longer.
// One press can do one thing: a hit, or a hold move, or nothing. Never two.
//
//   f.press      which press is being held (0 = none)
//   f.hold       how many seconds so far
//   f.chargeWait seconds until the next hold move
//   f.aimAt      who a hold move is aiming at, for moves that pick a person

function chargeOf(f) { return weapons[f.weapon].charge; }
function isCharging(f) { return f.hold > chargeRules.tapSeconds && f.chargeWait <= 0; }
function isReallyCharging(f) { return isCharging(f) && f.hold > chargeRules.tapSeconds + chargeRules.letGoGrace; } // too late to be a tap
function isCharged(f) { return isCharging(f) && f.hold >= chargeOf(f).hold; }
function dropPress(f) { f.press = 0; f.hold = 0; f.aimAt = 0; }

// ACTION went down and there was nothing to pick up, throw or deliver, so it's for fighting.
function beginPress(world, f) {
  if (!canCommit(f) || f.hitWait > 0) { tell(world, "TooSoon", { who: f.id }); return; } // never saved up for later
  if (!world.charging || !chargeOf(f)) { startMove(world, f, "hit"); return; }
  dropPress(f);
  f.press = f.input.action;
}

// Runs every tick while ACTION is held.
function holdPress(world, f, seconds) {
  const { input } = f, move = chargeOf(f), grace = chargeRules.letGoGrace;
  if (input.canceled >= f.press) { loseCharge(world, f, "stopped"); return; }
  if (input.letGo >= f.press) {
    if (f.hold <= chargeRules.tapSeconds + grace) { dropPress(f); startMove(world, f, "hit"); return; }
    if (f.hold < move.hold - grace) { loseCharge(world, f, "early"); return; }
    if (f.hold >= move.hold) { f.press = 0; f.hold = 0; if (!startMove(world, f, "charge")) dropPress(f); return; }
    // So close! Wait the last tiny bit instead of throwing the charge away.
  }
  f.hold += seconds;
  if (f.hold > chargeRules.tapSeconds + grace && f.chargeWait > 0) { dropPress(f); tell(world, "ChargeLost", { who: f.id, why: "wait", x: f.x, y: f.y }); return; }
  if (f.hold >= chargeRules.longestHold) { loseCharge(world, f, "long"); return; }
  if (isCharging(f) && move.aim.shape === "target") {
    const target = pickTarget(world, f, move.aim);
    f.aimAt = target ? target.id : 0;
  }
}

// The charge is gone. It can't turn into a normal hit, and it's never free.
function loseCharge(world, f, why) {
  const charging = isCharging(f), really = isReallyCharging(f), move = chargeOf(f);
  dropPress(f);
  if (!charging) return; // it was still only a tap, so nothing had started
  tire(f, why === "hit" ? combat.interruptRecover : chargeRules.cancelRecover, move.pace);
  f.chargeWait = move.alwaysCosts && really ? move.cooldown : why === "hit" ? chargeRules.interruptWait : chargeRules.cancelWait;
  tell(world, "ChargeLost", { who: f.id, why, x: f.x, y: f.y });
}
