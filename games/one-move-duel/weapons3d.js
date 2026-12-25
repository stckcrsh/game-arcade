// ===== 3D WEAPONS =====
// Everything points toward +z, the way the hero is facing.

// Blaster colors: body, stripes, and what is in the tank on top.
const blasterLooks = {
  freeze: ["#5cc8f2", "#ffffff", "#d6f6ff"],   banana: ["#ffd84d", "#8a5f3b", "#fff1a8"],
  rainbow: ["#ffffff", "#c77dff", "#ff8fd8"],  bubble: ["#ff9ecb", "#ffffff", "#bdf0ff"],
  water: ["#2fb5e8", "#ffd84d", "#7fdcff"],    foam: ["#ff8c42", "#2a6ff0", "#ffe066"],
  popcorn: ["#e63946", "#ffffff", "#fff3c4"],  paint: ["#8a6be0", "#6fd15a", "#ff5fa2"],
  marsh: ["#ffb3cf", "#ffffff", "#ffffff"],    hotdog: ["#d9743a", "#ffd84d", "#c0392b"],
  coin: ["#3d9a5f", "#ffd84d", "#ffd84d"],     blizzard: ["#dff4ff", "#3f8fe0", "#ffffff"],
  confetti: ["#c77dff", "#ffd84d", "#6fd15a"], pizza: ["#d9485f", "#ffe08a", "#ffcf5a"],
  zapper: ["#3a3560", "#ffe066", "#fff27a"],   donut: ["#f59ac0", "#8a5f3b", "#ff9ecb"],
  galaxy: ["#2b1f5c", "#ff8fd8", "#8ee6ff"],
};
const rainbowColors = ["#ff5f5f", "#ffa34d", "#ffe066", "#6fd15a", "#4cc9f0", "#c77dff"];

function drawBlaster(id) {
  const [body, stripe, tank] = blasterLooks[id];
  const long = 0.55 + weapons.find((weapon) => weapon.id === id).reach * 0.05;
  shape3D("box", 0, -0.12, -0.06, 0.1, 0.26, 0.13, stripe); // handle
  shape3D("box", 0, 0.06, 0.1, 0.2, 0.2, 0.46, body);
  shape3D("box", 0, 0.06, 0.02, 0.215, 0.05, 0.3, stripe);
  save3D();
  move3D(0, 0.07, 0.3);
  turnX(Math.PI / 2);
  shape3D("tube", 0, 0, 0, 0.085, long, 0.085, body);
  for (let i = 1; i <= 3; i++) shape3D("tube", 0, long * i / 3 - 0.06, 0, 0.115, 0.06, 0.115, id === "rainbow" ? rainbowColors[i * 2 - 1] : stripe);
  shape3D("tube", 0, long, 0, 0.13, 0.09, 0.13, stripe); // the wide end
  shape3D("disc", 0, long + 0.095, 0, 0.085, 1, 0.085, tank, 0.8);
  restore3D();
  shape3D("tube", 0, 0.15, 0.1, 0.07, 0.07, 0.07, stripe);
  shape3D("ball", 0, 0.33, 0.1, 0.17, 0.15, 0.17, tank, 0.35); // the tank
  shape3D("ball", -0.05, 0.4, 0.2, 0.04, 0.03, 0.03, "#ffffff", 1); // shiny spot
  for (const side of [-1, 1]) { // little fins and a glowing dot
    shape3D("box", side * 0.13, 0.12, -0.12, 0.04, 0.2, 0.16, stripe);
    shape3D("ball", side * 0.11, 0.08, 0.2, 0.035, 0.035, 0.035, tank, 1);
  }
}

const handWeapons = {
  hammer() {
    shape3D("tube", 0, -0.2, 0, 0.05, 0.95, 0.05, "#a9713f");
    shape3D("box", 0, 0.8, 0, 0.34, 0.34, 0.62, "#ff6b6b");
    for (const side of [-1, 1]) shape3D("box", 0, 0.8, side * 0.3, 0.4, 0.4, 0.08, "#ffe066");
    shape3D("ball", 0, -0.2, 0, 0.08, 0.08, 0.08, "#ffe066");
  },
  snowball() {
    shape3D("ball", 0, 0.16, 0.05, 0.25, 0.25, 0.25, "#ffffff", 0.2);
    for (let i = 0; i < 5; i++) shape3D("smallball", Math.cos(i * 1.3) * 0.2, 0.18 + Math.sin(i * 2) * 0.1, 0.05 + Math.sin(i * 1.3) * 0.2, 0.08, 0.08, 0.08, "#dcefff");
  },
  bow() {
    for (let i = -4; i <= 4; i++) shape3D("ball", 0, i * 0.13, 0.28 - i * i * 0.018, 0.04, 0.085, 0.05, i % 2 ? "#a9713f" : "#c98d55");
    shape3D("box", 0, 0, 0, 0.015, 1.05, 0.015, "#ffffff");
    shape3D("box", 0, 0, 0.25, 0.03, 0.03, 0.7, "#e8c48a");
    shape3D("ball", 0, 0, 0.62, 0.08, 0.08, 0.05, "#ff6b6b"); // sticky end
  },
  glove() {
    shape3D("ball", 0, 0.1, 0.22, 0.3, 0.28, 0.33, "#e63946");
    shape3D("ball", -0.2, 0.18, 0.12, 0.12, 0.12, 0.18, "#ff5f6d");
    shape3D("ball", 0, 0.08, -0.08, 0.2, 0.2, 0.1, "#ffffff");
    for (const y of [0, 0.1, 0.2]) shape3D("box", 0, y + 0.1, 0.46, 0.2, 0.03, 0.12, "#b82531");
  },
  boomerang() {
    turnZ(0.5);
    shape3D("box", 0.18, 0.1, 0.05, 0.6, 0.13, 0.06, "#e8a33d");
    shape3D("box", -0.06, 0.32, 0.05, 0.13, 0.55, 0.06, "#e8a33d");
    shape3D("box", 0.38, 0.1, 0.05, 0.12, 0.14, 0.07, "#e63946");
    shape3D("box", -0.06, 0.5, 0.05, 0.14, 0.12, 0.07, "#4cc9f0");
  },
  chicken() {
    shape3D("ball", 0, 0.3, 0, 0.2, 0.3, 0.2, "#ffd84d");
    shape3D("ball", 0, 0.68, 0, 0.1, 0.22, 0.1, "#ffd84d");
    shape3D("ball", 0, 0.9, 0.02, 0.14, 0.13, 0.14, "#ffe27a");
    shape3D("cone", 0, 0.88, 0.14, 0.05, 0.1, 0.05, "#ff8c42");
    for (const z of [-0.06, 0.02, 0.1]) shape3D("ball", 0, 1.04, z, 0.04, 0.07, 0.04, "#e63946");
    for (const side of [-1, 1]) { shape3D("ball", side * 0.09, 0.93, 0.1, 0.035, 0.035, 0.03, "#222222"); shape3D("ball", side * 0.2, 0.32, 0, 0.06, 0.17, 0.12, "#f5c431"); shape3D("box", side * 0.07, -0.05, 0, 0.04, 0.2, 0.04, "#ff8c42"); }
  },
  piggy() {
    shape3D("ball", 0, 0.18, 0.15, 0.27, 0.25, 0.32, "#ff9ecb");
    shape3D("tube", 0, 0.16, 0.4, 0.001, 0.001, 0.001, "#ff7fb5");
    shape3D("ball", 0, 0.18, 0.46, 0.11, 0.09, 0.07, "#ff7fb5");
    for (const side of [-1, 1]) {
      shape3D("ball", side * 0.04, 0.18, 0.52, 0.02, 0.03, 0.02, "#a03a68");
      shape3D("ball", side * 0.12, 0.28, 0.39, 0.03, 0.04, 0.03, "#222222");
      shape3D("cone", side * 0.15, 0.36, 0.25, 0.07, 0.15, 0.04, "#ff7fb5");
      for (const z of [0, 0.28]) shape3D("ball", side * 0.13, -0.05, z, 0.06, 0.08, 0.06, "#ff7fb5");
    }
    shape3D("box", 0, 0.43, 0.12, 0.05, 0.02, 0.16, "#7a2a4c"); // coin slot
  },
  wand() {
    shape3D("tube", 0, -0.2, 0, 0.04, 0.85, 0.04, "#3a2f5c");
    shape3D("tube", 0, 0.55, 0, 0.05, 0.1, 0.05, "#ffffff");
    const pulse = 1 + Math.sin(performance.now() / 200) * 0.12;
    for (let i = 0; i < 5; i++) { save3D(); move3D(0, 0.85, 0); turnZ(i * 1.257); shape3D("cone", 0, 0.04, 0, 0.1, 0.24 * pulse, 0.06, "#ffe066", 0.7); restore3D(); }
    shape3D("ball", 0, 0.85, 0, 0.11, 0.11, 0.08, "#fff6c9", 1);
    shape3D("ball", 0, 0.85, 0, 0.36 * pulse, 0.36 * pulse, 0.36 * pulse, "#c77dff", 1, 0.2);
  },
};

function drawWeapon(id) {
  save3D();
  if (handWeapons[id]) handWeapons[id]();
  else if (blasterLooks[id]) drawBlaster(id);
  else handWeapons.hammer(); // a brand new weapon you made up borrows the hammer
  restore3D();
}

// What flies through the air when you shoot.
function drawAmmo(id, time) {
  turnY(time * 12);
  if (id === "boomerang") { turnX(Math.PI / 2); handWeapons.boomerang(); return; }
  if (id === "bow") { turnY(-time * 12); shape3D("box", 0, 0, 0, 0.06, 0.06, 0.7, "#e8c48a"); shape3D("ball", 0, 0, 0.38, 0.12, 0.12, 0.08, "#ff6b6b"); return; }
  if (id === "pizza") {
    shape3D("tube", 0, 0, 0, 0.42, 0.07, 0.42, "#d9964a");
    shape3D("tube", 0, 0.05, 0, 0.36, 0.05, 0.36, "#ffd45e");
    for (let i = 0; i < 5; i++) shape3D("tube", Math.cos(i * 1.26) * 0.22, 0.09, Math.sin(i * 1.26) * 0.22, 0.07, 0.03, 0.07, "#d9382e");
    return;
  }
  if (id === "donut") {
    for (let i = 0; i < 10; i++) shape3D("ball", Math.cos(i * 0.628) * 0.25, 0, Math.sin(i * 0.628) * 0.25, 0.14, 0.13, 0.14, i % 2 ? "#ff9ecb" : "#ffb3d6");
    for (let i = 0; i < 10; i++) shape3D("box", Math.cos(i * 0.628) * 0.25, 0.13, Math.sin(i * 0.628) * 0.25, 0.03, 0.03, 0.09, rainbowColors[i % 6], 0.4);
    return;
  }
  if (id === "hotdog") {
    shape3D("ball", 0, 0, 0, 0.17, 0.13, 0.36, "#e8b06a");
    shape3D("ball", 0, 0.08, 0, 0.1, 0.1, 0.42, "#c0392b");
    for (let i = -3; i <= 3; i++) shape3D("ball", (i % 2) * 0.03, 0.18, i * 0.1, 0.03, 0.02, 0.06, "#ffd84d");
    return;
  }
  if (id === "banana") { for (let i = -3; i <= 3; i++) shape3D("ball", 0, i * i * 0.025, i * 0.1, 0.1, 0.1, 0.1, Math.abs(i) === 3 ? "#8a5f3b" : "#ffd84d"); return; }
  if (id === "popcorn" || id === "confetti") {
    for (let i = 0; i < 7; i++) shape3D("ball", Math.cos(i * 2.4) * 0.22, Math.sin(i * 1.7) * 0.2, Math.sin(i * 2.4) * 0.22, 0.1, 0.1, 0.1, id === "popcorn" ? "#fff3c4" : rainbowColors[i % 6], 0.2);
    return;
  }
  const color = (blasterLooks[id] || [])[2] || (id === "wand" ? "#e0b3ff" : id === "piggy" ? "#ffd84d" : "#ffffff");
  shape3D("ball", 0, 0, 0, 0.2, 0.2, 0.2, color, 0.7);
  shape3D("ball", 0, 0, 0, 0.36, 0.36, 0.36, color, 1, 0.3);
}
