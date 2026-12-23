// ===== Drawing a 3D ninja out of boxes and balls =====
// look is the ninja's colors: { suit, band, eyes }.
// Later, the character maker can change these colors.

function drawLimb(x, y, swing, length, color, see) {
  // Arms and legs turn around the shoulder or hip, so we move there first.
  save3D();
  move3D(x, y, 0);
  turnX(swing);
  shape3D("box", 0, -length / 2, 0, 0.22, length, 0.25, color, 0, see);
  restore3D();
}

function drawNinja(fighter, look) {
  // Blink while hurt, so you can see the hit.
  if (fighter.hurtTimer > 0 && Math.floor(fighter.hurtTimer * 20) % 2 === 0) return;

  const swing = Math.sin(fighter.walkTime * 12) * 0.6; // legs and arms swing while walking
  const see = look.alpha || 1; // 1 = solid, 0.5 = half see-through like a shadow

  save3D();
  move3D(fighter.x, fighter.y, fighter.z);
  turnY(fighter.angle);

  // Legs
  drawLimb(-0.2, 0.9, swing, 0.9, look.suit, see);
  drawLimb(0.2, 0.9, -swing, 0.9, look.suit, see);

  // Body and belt
  shape3D("box", 0, 1.35, 0, 0.7, 0.9, 0.45, look.suit, 0, see);
  shape3D("box", 0, 0.98, 0, 0.74, 0.12, 0.49, look.band, 0, see);

  // Head, headband, and the tail of the headband flapping behind
  shape3D("ball", 0, 2.05, 0, 0.33, 0.33, 0.33, look.suit, 0, see);
  shape3D("box", 0, 2.22, 0, 0.7, 0.1, 0.7, look.band, 0, see);
  shape3D("box", 0.1, 2.15, -0.5, 0.08, 0.08, 0.45, look.band, 0, see);

  // Glowing eyes peeking out of the mask
  shape3D("ball", -0.12, 2.07, 0.3, 0.06, 0.05, 0.05, look.eyes, 1, see);
  shape3D("ball", 0.12, 2.07, 0.3, 0.06, 0.05, 0.05, look.eyes, 1, see);

  // Left arm swings. Right arm shoots forward to punch.
  drawLimb(-0.45, 1.75, -swing, 0.75, look.suit, see);
  const punching = fighter.punchTimer > 0;
  save3D();
  move3D(0.45, 1.75, 0);
  turnX(punching ? -Math.PI / 2 : swing);
  shape3D("box", 0, -0.4, 0, 0.22, 0.8, 0.25, look.suit, 0, see);
  shape3D("ball", 0, -0.85, 0, 0.15, 0.15, 0.15, look.band, punching ? 1 : 0, see);
  restore3D();

  restore3D();
}
