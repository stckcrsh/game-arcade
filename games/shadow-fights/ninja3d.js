// ===== Drawing a 3D ninja out of boxes, balls and cones =====
// look is everything about how a ninja looks:
//   colors: suit, band (headband), belt (belt and gloves), eyes
//   parts:  mask, hat, back, aura, size  (the choices are in maker.js)
//   alpha:  1 = solid, 0.5 = half see-through like a shadow
// If a part is missing, the ninja just doesn't have it.

const skinColor = "#e8c39e";
const sizeScale = { Small: 0.85, Medium: 1, Big: 1.15 };
const auraColor = { "Purple smoke": "#b36bff", "Blue flames": "#3fa9ff", "Green ghost": "#4dff9a", "Red fire": "#ff4a2a" };

// A leg with a foot, or an arm with a hand. They turn at the hip or shoulder.
function drawLimb(x, y, swing, length, color, endColor, isLeg, see, glow = 0) {
  save3D();
  move3D(x, y, 0);
  turnX(swing);
  shape3D("box", 0, -length / 2, 0, 0.22, length, 0.25, color, 0, see);
  if (isLeg) shape3D("box", 0, -length + 0.05, 0.08, 0.26, 0.12, 0.4, endColor, 0, see); // foot
  else shape3D("ball", 0, -length - 0.05, 0, 0.14, 0.14, 0.14, endColor, glow, see);    // hand
  restore3D();
}

function drawNinja(fighter, look) {
  // Blink while hurt, so you can see the hit.
  if (fighter.hurtTimer > 0 && Math.floor(fighter.hurtTimer * 20) % 2 === 0) return;

  const swing = Math.sin(fighter.walkTime * 12) * 0.6; // legs and arms swing while walking
  const see = look.alpha || 1;
  const belt = look.belt || look.band;
  const size = (sizeScale[look.size] || 1) * (look.boost || 1); // boost makes Giant Mode big

  save3D();
  move3D(fighter.x, fighter.y, fighter.z);
  turnY(fighter.angle);
  stretch3D(size, size, size);

  // Legs and feet
  drawLimb(-0.2, 0.9, swing, 0.85, look.suit, belt, true, see);
  drawLimb(0.2, 0.9, -swing, 0.85, look.suit, belt, true, see);

  // Body, a belt, and the two ends of the belt knot hanging down
  shape3D("box", 0, 1.35, 0, 0.7, 0.9, 0.45, look.suit, 0, see);
  shape3D("box", 0, 0.98, 0, 0.74, 0.12, 0.49, belt, 0, see);
  shape3D("box", 0.18, 0.82, 0.26, 0.08, 0.25, 0.04, belt, 0, see);
  shape3D("box", 0.28, 0.85, 0.26, 0.08, 0.2, 0.04, belt, 0, see);
  // An X-shaped wrap across the chest
  save3D(); move3D(0, 1.45, 0.23); turnZ(0.6);
  shape3D("box", 0, 0, 0, 0.08, 0.9, 0.02, look.band, 0, see);
  restore3D();

  // Head and headband with tails flapping behind
  shape3D("ball", 0, 2.05, 0, 0.33, 0.33, 0.33, look.suit, 0, see);
  shape3D("box", 0, 2.2, 0, 0.7, 0.1, 0.7, look.band, 0, see);
  const flap = Math.sin(clock * 8) * 0.15;
  save3D(); move3D(0.1, 2.15, -0.35); turnX(0.3 + flap);
  shape3D("box", 0, 0, -0.25, 0.08, 0.06, 0.5, look.band, 0, see);
  restore3D();

  const eyesOut = drawMask(look, see); // masks can push the eyes forward
  shape3D("ball", -0.12, 2.07, eyesOut, 0.06, 0.05, 0.05, look.eyes, 1, see);
  shape3D("ball", 0.12, 2.07, eyesOut, 0.06, 0.05, 0.05, look.eyes, 1, see);

  drawHat(look, see);
  drawBackThing(look, see);

  // Left arm swings. Right arm shoots forward to punch.
  drawLimb(-0.45, 1.75, -swing, 0.72, look.suit, belt, false, see);
  const punching = fighter.punchTimer > 0;
  drawLimb(0.45, 1.75, punching ? -Math.PI / 2 : swing, 0.72, look.suit, belt, false, see, punching ? 1 : 0);

  restore3D();

  drawAura(fighter, look, size);
}

// Returns how far forward the eyes should be, so they peek out of the mask.
function drawMask(look, see) {
  if (look.mask === "Half") {
    shape3D("box", 0, 2.07, 0.2, 0.5, 0.16, 0.25, skinColor, 0, see); // skin around the eyes
    return 0.33;
  }
  if (look.mask === "Oni") {
    shape3D("box", 0, 2.0, 0.3, 0.48, 0.48, 0.1, "#b3261e", 0, see);
    shape3D("box", 0, 1.86, 0.36, 0.3, 0.06, 0.04, "#ffffff", 0, see); // teeth
    return 0.37;
  }
  if (look.mask === "Fox") {
    shape3D("box", 0, 2.03, 0.3, 0.46, 0.44, 0.1, "#f5f5f5", 0, see);
    shape3D("box", -0.16, 2.17, 0.36, 0.05, 0.12, 0.02, "#d62828", 0, see); // red marks
    shape3D("box", 0.16, 2.17, 0.36, 0.05, 0.12, 0.02, "#d62828", 0, see);
    save3D(); move3D(0, 1.95, 0.33); turnX(Math.PI / 2); // a pointy snout
    shape3D("cone", 0, 0, 0, 0.12, 0.25, 0.1, "#f5f5f5", 0, see);
    restore3D();
    return 0.37;
  }
  if (look.mask === "Skull") {
    shape3D("box", 0, 2.02, 0.3, 0.46, 0.46, 0.1, "#e8e4d8", 0, see);
    shape3D("box", 0, 1.88, 0.36, 0.26, 0.05, 0.03, "#333333", 0, see); // mouth line
    return 0.37;
  }
  return 0.3; // the normal ninja mask is just the head
}

function drawHat(look, see) {
  if (christmas && look.hat === "None") {
    // At Christmas, ninjas with no hat get a Santa hat.
    shape3D("ball", 0, 2.24, 0, 0.32, 0.07, 0.32, "#ffffff", 0, see);
    save3D(); move3D(0, 2.25, -0.03); turnX(-0.4);
    shape3D("cone", 0, 0, 0, 0.28, 0.6, 0.28, "#e02b2b", 0, see);
    shape3D("ball", 0, 0.6, 0, 0.1, 0.1, 0.1, "#ffffff", 0, see);
    restore3D();
  } else if (look.hat === "Straw hat") {
    shape3D("cone", 0, 2.28, 0, 0.8, 0.35, 0.8, "#d9b45a", 0, see);
  } else if (look.hat === "Hood") {
    shape3D("ball", 0, 2.1, -0.12, 0.4, 0.42, 0.42, look.suit, 0, see);
  } else if (look.hat === "Horns") {
    for (const side of [-1, 1]) {
      save3D(); move3D(side * 0.2, 2.28, 0); turnZ(-side * 0.45);
      shape3D("cone", 0, 0, 0, 0.08, 0.4, 0.08, "#f0ead6", 0, see);
      restore3D();
    }
  } else if (look.hat === "Cat ears") {
    for (const side of [-1, 1]) {
      shape3D("cone", side * 0.2, 2.25, 0, 0.13, 0.28, 0.06, look.suit, 0, see);
    }
  } else if (look.hat === "Spiky hair") {
    for (let i = 0; i < 6; i++) {
      const turn = i / 6 * Math.PI * 2;
      save3D(); move3D(Math.sin(turn) * 0.16, 2.3, Math.cos(turn) * 0.16 - 0.05);
      turnX(Math.cos(turn) * 0.5); turnZ(-Math.sin(turn) * 0.5);
      shape3D("cone", 0, 0, 0, 0.1, 0.3, 0.1, look.band, 0, see);
      restore3D();
    }
  }
}

function drawBackThing(look, see) {
  if (look.back === "Katana") {
    save3D(); move3D(0, 1.45, -0.3); turnZ(0.7);
    shape3D("box", 0, 0.1, 0, 0.07, 1.2, 0.04, "#d0d6e0", 0, see);  // blade
    shape3D("box", 0, -0.55, 0, 0.18, 0.05, 0.08, "#ffcc00", 0, see); // guard
    shape3D("box", 0, -0.75, 0, 0.09, 0.35, 0.09, look.band, 0, see); // handle
    restore3D();
  } else if (look.back === "Scarf") {
    // Pieces of scarf, each one waving a bit later than the one before.
    for (let i = 0; i < 5; i++) {
      const wave = Math.sin(clock * 6 - i * 0.8) * 0.12 * i;
      shape3D("box", wave, 1.8 - i * 0.05, -0.3 - i * 0.28, 0.25, 0.06, 0.3, look.band, 0, see);
    }
  } else if (look.back === "Cape") {
    save3D(); move3D(0, 1.85, -0.25); turnX(0.18 + Math.sin(clock * 3) * 0.05);
    shape3D("box", 0, -0.6, 0, 0.8, 1.2, 0.04, look.band, 0, see);
    restore3D();
  } else if (look.back === "Shadow wings") {
    for (const side of [-1, 1]) {
      save3D(); move3D(side * 0.15, 1.6, -0.28); turnY(side * (0.3 + Math.sin(clock * 4) * 0.15));
      turnX(-Math.PI / 2); stretch3D(side * 0.35, 0.35, 0.35);
      shape3D("wing", 0, 0, 0, 1, 1, 1, "#2a0a4a", 0.3, 0.85);
      restore3D();
    }
  }
}

// Glowing balls that circle around you.
function drawAura(fighter, look, size) {
  const color = auraColor[look.aura];
  if (!color) return;
  for (let i = 0; i < 6; i++) {
    const turn = clock * 2.5 + i / 6 * Math.PI * 2;
    const up = (0.4 + ((clock * 0.8 + i / 6) % 1) * 1.8) * size;
    shape3D("ball", fighter.x + Math.cos(turn) * 0.7 * size, fighter.y + up, fighter.z + Math.sin(turn) * 0.7 * size,
      0.09, 0.09, 0.09, color, 1, 0.7);
  }
}
