// ===== TOPPINGS: how each shop item looks on the snowman =====
// head and middle are { y, r }: how high the ball's middle is, and how big it is.
// Each topping is built from the 3D kit's shapes: box, ball, cone and disc.

const toppingDrawers = {
  tophat(head) {
    const r = head.r;
    const bottom = head.y + r * 0.8;
    shape3D("disc", 0, bottom, 0, r * 0.95, 1, r * 0.95, "#1a1a1a"); // brim
    shape3D("box", 0, bottom + r * 0.5, 0, r, r, r, "#1a1a1a");
    shape3D("box", 0, bottom + r * 0.12, 0, r * 1.04, r * 0.2, r * 1.04, "#c62828"); // red band
  },

  crown(head) {
    const r = head.r;
    const bottom = head.y + r * 0.82;
    shape3D("ball", 0, bottom, 0, r * 0.6, r * 0.18, r * 0.6, "#ffcc33", 0.3);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * r * 0.48;
      const z = Math.sin(angle) * r * 0.48;
      shape3D("cone", x, bottom, z, r * 0.14, r * 0.5, r * 0.14, "#ffcc33", 0.3);
      shape3D("ball", x * 1.15, bottom + r * 0.05, z * 1.15, r * 0.07, r * 0.07, r * 0.07, "#e0245e", 0.5); // jewels
    }
  },

  scarf(head) {
    const r = head.r;
    const neck = head.y - r * 0.75;
    shape3D("ball", 0, neck, 0, r * 0.95, r * 0.22, r * 0.95, "#d32f2f");
    shape3D("box", r * 0.4, neck - r * 0.45, r * 0.8, r * 0.3, r * 0.8, r * 0.1, "#d32f2f"); // the end hanging down
  },

  earmuffs(head) {
    const r = head.r;
    for (const side of [-1, 1]) {
      shape3D("ball", side * r * 0.95, head.y + r * 0.1, 0, r * 0.28, r * 0.28, r * 0.2, "#ff7eb6");
    }
    // The band over the top is a curve of little balls.
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * Math.PI;
      shape3D("ball", Math.cos(angle) * r * 1.0, head.y + r * 0.1 + Math.sin(angle) * r * 1.0, 0, r * 0.08, r * 0.08, r * 0.08, "#ff7eb6");
    }
  },

  sunglasses(head) {
    const r = head.r;
    const y = head.y + r * 0.25;
    for (const side of [-1, 1]) {
      save3D();
      move3D(side * r * 0.35, y, r * 0.97);
      turnX(Math.PI / 2); // stand the flat disc up so it faces forward
      shape3D("disc", 0, 0, 0, r * 0.22, 1, r * 0.22, "#111111");
      restore3D();
    }
    shape3D("box", 0, y, r * 0.97, r * 0.5, r * 0.05, r * 0.05, "#111111");
  },

  arms(head, middle) {
    if (!middle) return;
    const length = middle.r * 1.3;
    for (const side of [-1, 1]) {
      save3D();
      move3D(side * middle.r * 0.85, middle.y + middle.r * 0.2, 0);
      turnZ(side * 0.4); // tip the arm up a bit
      shape3D("box", side * length / 2, 0, 0, length, 0.09, 0.09, "#6b4226");
      // A little twig like a hand.
      move3D(side * length * 0.8, 0, 0);
      turnZ(side * 0.7);
      shape3D("box", side * length * 0.12, 0, 0, length * 0.25, 0.06, 0.06, "#6b4226");
      restore3D();
    }
  },
};

// Draw everything the snowman is wearing.
function drawToppings(places) {
  const head = places[places.length - 1];
  const middle = places[places.length - 2];
  for (const id of wearing) {
    if (toppingDrawers[id]) toppingDrawers[id](head, middle);
  }
}
