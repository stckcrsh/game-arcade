// ===== TOPPINGS: how each decoration looks, and sticking them on =====
// Every decoration you put on is saved as { id, ball, yaw, tilt }:
//   ball: which snowball (0 is the bottom one)
//   yaw:  how far around the ball (0 is the front, facing you)
//   tilt: how far down from the top (0 is the very top, PI/2 is the middle)

// The snowman's balls, as { y, r }: how high each middle is, and how big.
// game.js fills this in every time it draws the snowman.
let snowmanPlaces = [];

// Each drawer draws its decoration standing on the snow.
// "up" (y) points straight out of the snowball, and "-z" points toward the top of the ball.
// s is the size of the snowman's head, so decorations match the snowman.
const toppingDrawers = {
  tophat(s) {
    shape3D("disc", 0, -0.2 * s, 0, s * 0.95, 1, s * 0.95, "#1a1a1a"); // brim
    shape3D("box", 0, 0.3 * s, 0, s, s, s, "#1a1a1a");
    shape3D("box", 0, -0.08 * s, 0, s * 1.04, s * 0.2, s * 1.04, "#c62828"); // red band
  },

  crown(s) {
    shape3D("ball", 0, -0.18 * s, 0, s * 0.6, s * 0.18, s * 0.6, "#ffcc33", 0.3);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * s * 0.48;
      const z = Math.sin(angle) * s * 0.48;
      shape3D("cone", x, -0.18 * s, z, s * 0.14, s * 0.5, s * 0.14, "#ffcc33", 0.3);
      shape3D("ball", x * 1.15, -0.13 * s, z * 1.15, s * 0.07, s * 0.07, s * 0.07, "#e0245e", 0.5); // jewels
    }
  },

  earmuffs(s) {
    // Made to sit on top of the head: a band over the top, muffs on the sides.
    for (const side of [-1, 1]) {
      shape3D("ball", side * s * 0.95, -0.9 * s, 0, s * 0.28, s * 0.28, s * 0.2, "#ff7eb6");
    }
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * Math.PI;
      shape3D("ball", Math.cos(angle) * s, -0.9 * s + Math.sin(angle) * s, 0, s * 0.08, s * 0.08, s * 0.08, "#ff7eb6");
    }
  },

  sunglasses(s) {
    // A disc lies flat, so here it faces straight out from the snowball.
    for (const side of [-1, 1]) {
      shape3D("disc", side * s * 0.35, 0.03 * s, 0, s * 0.22, 1, s * 0.22, "#111111");
    }
    shape3D("box", 0, 0.03 * s, 0, s * 0.5, s * 0.05, s * 0.05, "#111111");
  },

  arms(s) {
    const length = s * 1.6;
    turnX(-0.5); // tip the arm up a bit
    shape3D("box", 0, length / 2, 0, s * 0.1, length, s * 0.1, "#6b4226");
    // A little twig like a hand.
    move3D(0, length * 0.8, 0);
    turnX(0.8);
    shape3D("box", 0, s * 0.18, 0, s * 0.07, s * 0.36, s * 0.07, "#6b4226");
  },

  scarf() {
    // The scarf is special: it wraps all the way around (see drawScarf).
  },
};

// Where a spot on a snowball is in 3D. push moves it out past the snow.
function surfacePoint(place, yaw, tilt, push = 0) {
  const out = place.r + push;
  return {
    x: Math.sin(tilt) * Math.sin(yaw) * out,
    y: place.y + Math.cos(tilt) * out,
    z: Math.sin(tilt) * Math.cos(yaw) * out,
  };
}

// The scarf wraps around the snowball at the height where you tapped.
function drawScarf(place, tilt, s) {
  const height = place.y + Math.cos(tilt) * place.r;
  const around = Math.sin(tilt) * place.r + s * 0.08;
  shape3D("ball", 0, height, 0, around, s * 0.22, around, "#d32f2f");
  shape3D("box", around * 0.4, height - s * 0.45, around * 0.9, s * 0.3, s * 0.8, s * 0.1, "#d32f2f"); // the end hanging down
}

// Draw every decoration you've put on.
function drawToppings() {
  const head = snowmanPlaces[snowmanPlaces.length - 1];
  for (const deco of placed) {
    const place = snowmanPlaces[deco.ball];
    if (!place || !toppingDrawers[deco.id]) continue;
    if (deco.id === "scarf") {
      drawScarf(place, deco.tilt, head.r);
      continue;
    }
    // Walk the "hand" out to the spot on the snowball, facing outward, then draw.
    save3D();
    move3D(0, place.y, 0);
    turnY(deco.yaw);
    turnX(deco.tilt);
    move3D(0, place.r, 0);
    toppingDrawers[deco.id](head.r);
    restore3D();
  }
}

// ===== TAPPING THE SNOWMAN =====
// Where does a 3D spot show up on the flat screen?
function toScreen(x, y, z) {
  const m = cameraMatrix;
  const part = (row) => m[row] * x + m[4 + row] * y + m[8 + row] * z + m[12 + row];
  return { x: (part(0) / part(3) + 1) * 400, y: (1 - part(1) / part(3)) * 250 };
}

// Is this spot hidden inside a different snowball?
function insideAnotherBall(point, ballIndex) {
  return snowmanPlaces.some((other, i) =>
    i !== ballIndex && Math.hypot(point.x, point.y - other.y, point.z) < other.r);
}

// Try lots of spots on the front of each snowball, and find the one
// that shows up closest to where you tapped.
function findSnowmanSpot(tap) {
  let best = null;
  let bestGap = 45; // you must tap within 45 pixels of the snowman
  snowmanPlaces.forEach((place, ballIndex) => {
    for (let tilt = 0; tilt <= Math.PI; tilt += 0.08) {
      for (let yaw = -Math.PI / 2; yaw <= Math.PI / 2; yaw += 0.08) {
        const point = surfacePoint(place, yaw, tilt);
        if (insideAnotherBall(point, ballIndex)) continue;
        const spot = toScreen(point.x, point.y, point.z);
        const gap = Math.hypot(spot.x - tap.x, spot.y - tap.y);
        if (gap < bestGap) {
          bestGap = gap;
          best = { ball: ballIndex, yaw: yaw, tilt: tilt };
        }
      }
    }
  });
  return best;
}

// Find the decoration you tapped on, so you can take it off.
function findPlacedDecoration(tap) {
  let best = -1;
  let bestGap = 40;
  placed.forEach((deco, i) => {
    const place = snowmanPlaces[deco.ball];
    if (!place) return;
    const point = surfacePoint(place, deco.yaw, deco.tilt, place.r * 0.1);
    const spot = toScreen(point.x, point.y, point.z);
    const gap = Math.hypot(spot.x - tap.x, spot.y - tap.y);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  });
  return best;
}

// Called when you tap the game while the shop is open.
function decorateTap(tap) {
  if (holding) {
    const spot = findSnowmanSpot(tap);
    if (!spot) return; // missed the snowman
    placed.push({ id: holding, ball: spot.ball, yaw: spot.yaw, tilt: spot.tilt });
    holding = null;
  } else {
    const index = findPlacedDecoration(tap);
    if (index >= 0) placed.splice(index, 1); // take it off
  }
  saveAll();
  showShop();
}
