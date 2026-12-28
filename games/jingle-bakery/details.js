// ===== DETAILS: little things that make the bakery look cozy =====
const smokePuffs = []; // smoke from the oven chimneys
const smokeSeconds = 0.5; // a new puff comes out this often

// ----- Smoke from the oven chimneys -----
function updateSmoke(seconds) {
  for (const oven of ovens) {
    oven.smokeTimer = (oven.smokeTimer || 0) + seconds;
    // Only ovens that are baking make smoke (cocoa machines and workbenches have no chimney).
    if (oven.readyCookie === null && oven.smokeTimer > smokeSeconds && !counters[oven.section].cafe && !counters[oven.section].gift) {
      oven.smokeTimer = 0;
      smokePuffs.push({ x: oven.x + 0.8, y: 4.6, z: oven.z - 1, floor: oven.floor, age: 0, wobble: Math.random() * 6 });
    }
  }
  for (const puff of smokePuffs) {
    puff.y += 0.9 * seconds;
    puff.age += seconds;
  }
  while (smokePuffs.length > 0 && smokePuffs[0].age > 2.5) smokePuffs.shift();
}

function drawSmoke() {
  for (const puff of smokePuffs) {
    if (puff.floor !== player.floor) continue;
    const size = 0.2 + puff.age * 0.25;        // puffs grow bigger...
    const fade = 0.5 * (1 - puff.age / 2.5);   // ...and fade away
    const x = puff.x + Math.sin(puff.age * 2 + puff.wobble) * 0.2;
    shape3D("ball", x, puff.y, puff.z, size, size, size, "#c8ccd4", 0, fade);
  }
}

// ----- Oven details: knobs, feet, a flickering fire and the cookie baking inside -----
// These are drawn inside drawOven, so x 0, z 0 is the middle of the oven.
function drawOvenDetails(oven) {
  for (const x of [-0.6, 0, 0.6]) shape3D("ball", x, 2.45, 1.32, 0.1, 0.1, 0.06, "#2a2d33"); // knobs
  for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    shape3D("box", x, 0.05, z, 0.3, 0.1, 0.3, "#2a2d33"); // little feet
  }
  if (oven.readyCookie === null) {
    // Fire glow that flickers, with a cookie shape baking in the middle.
    const flicker = 0.5 + Math.sin(clock * 13 + oven.x) * 0.25 + Math.sin(clock * 7.3 + oven.z) * 0.15;
    shape3D("box", 0, 0.65, 1.34, 1.6, 0.2, 0.02, "#ffd23b", flicker);
    shape3D("ball", 0, 1.1, 1.35, 0.4, 0.12, 0.02, "#7a4a1e"); // cookie baking inside
  }
  shape3D("box", 0, 1.1, 1.33, 1.95, 0.08, 0.05, "#2a2d33"); // window frame line
}

// ----- Counter details: a cash register and a glass cookie jar -----
function drawCounterDetails(counter) {
  const { x, z } = counter;
  // White stripes on the front of the counter.
  for (let i = 0; i < 5; i++) shape3D("box", x - 1.1 + i * 0.55, 1, z + 1.21, 0.15, 1.6, 0.02, "#ffffff");
  // Cash register.
  shape3D("box", x - 0.75, 2.35, z, 0.9, 0.4, 0.7, "#f1c40f");
  shape3D("box", x - 0.75, 2.7, z - 0.15, 0.7, 0.35, 0.1, "#2d3436");
  shape3D("box", x - 0.75, 2.7, z - 0.09, 0.55, 0.22, 0.02, "#4cd964", 0.8); // glowing screen
  for (let i = 0; i < 3; i++) shape3D("box", x - 1.0 + i * 0.25, 2.57, z + 0.15, 0.15, 0.05, 0.15, "#ffffff"); // buttons
  drawGlassCase(counter);
}

// The glass case on the counter. The cookies inside sit in 4 rows of 3.
// Customers take them out by themselves, so you only need to keep it full.
function drawGlassCase(counter) {
  const left = counter.x - 0.15, right = counter.x + 1.35, top = 3.2, bottom = 2.13;
  const middleX = (left + right) / 2, z = counter.z, depth = 2.2;
  counter.glass.forEach((kind, i) => {
    const column = i % 3, row = Math.floor(i / 3);
    drawCookie(kind, left + 0.3 + column * 0.45, 2.35, z - 0.8 + row * 0.53, 0.2);
  });
  shape3D("box", middleX, bottom + 0.02, z, right - left, 0.04, depth, "#fff6e0"); // a cream mat inside
  // Gold frame: four corner posts and thin edges around the top.
  for (const cx of [left, right]) {
    for (const cz of [z - depth / 2, z + depth / 2]) shape3D("box", cx, (top + bottom) / 2, cz, 0.06, top - bottom, 0.06, "#d4af37");
  }
  for (const cz of [z - depth / 2, z + depth / 2]) shape3D("box", middleX, top, cz, right - left + 0.06, 0.06, 0.06, "#d4af37");
  for (const cx of [left, right]) shape3D("box", cx, top, z, 0.06, 0.06, depth, "#d4af37");
  // The see-through glass goes last, so the cookies show through it.
  shape3D("box", middleX, (top + bottom) / 2, z, right - left, top - bottom, depth, "#dff3ff", 0.2, 0.25);
}

// ----- A present with a ribbon and a bow -----
function drawPresent(x, z, width, height, color, ribbon) {
  shape3D("box", x, height / 2, z, width, height, width, color);
  shape3D("box", x, height / 2, z, width + 0.02, height + 0.02, 0.1, ribbon);
  shape3D("box", x, height / 2, z, 0.1, height + 0.02, width + 0.02, ribbon);
  shape3D("ball", x - 0.1, height + 0.05, z, 0.12, 0.08, 0.08, ribbon); // bow
  shape3D("ball", x + 0.1, height + 0.05, z, 0.12, 0.08, 0.08, ribbon);
}

// ----- Shelves with jars (and stockings at Christmas), between the ovens -----
function drawShelf(x) {
  const z = -roomDepth + 0.25;
  shape3D("box", x, 3.4, z, 1.5, 0.1, 0.5, "#6b3e1f"); // wooden shelf
  shape3D("box", x - 0.6, 3.2, z - 0.1, 0.08, 0.3, 0.08, "#4e2c14"); // little holders under it
  shape3D("box", x + 0.6, 3.2, z - 0.1, 0.08, 0.3, 0.08, "#4e2c14");
  // Jars of sprinkles and candy.
  const jarColors = ["#ff4fa3", "#3bb4ff", "#ffd23b"];
  jarColors.forEach((color, i) => {
    const jx = x - 0.45 + i * 0.45;
    shape3D("box", jx, 3.65, z, 0.3, 0.4, 0.3, color);
    shape3D("box", jx, 3.9, z, 0.34, 0.1, 0.34, "#ffffff"); // lid
  });
  if (!christmas) return;
  // A Christmas stocking hanging under the shelf.
  shape3D("box", x, 2.95, z + 0.1, 0.35, 0.18, 0.1, "#ffffff");  // fluffy top
  shape3D("box", x, 2.6, z + 0.1, 0.3, 0.55, 0.08, "#e01b24");   // leg
  shape3D("box", x + 0.12, 2.35, z + 0.1, 0.5, 0.22, 0.08, "#e01b24"); // foot
  shape3D("ball", x - 0.05, 2.62, z + 0.15, 0.06, 0.06, 0.02, "#ffd700", 0.5); // gold star on it
}

// ----- Lamp posts outside -----
function drawLampPost(x, z) {
  shape3D("box", x, 1.6, z, 0.18, 3.2, 0.18, "#1c1c24");
  shape3D("box", x, 3.25, z, 0.5, 0.1, 0.5, "#1c1c24");
  shape3D("ball", x, 3.55, z, 0.3, 0.35, 0.3, "#fff1b8", 1); // glowing lamp
  shape3D("cone", x, 3.85, z, 0.32, 0.3, 0.32, "#1c1c24");
  if (!christmas) return;
  // A red bow on the post.
  shape3D("ball", x - 0.12, 2.6, z + 0.12, 0.13, 0.09, 0.06, "#e01b24");
  shape3D("ball", x + 0.12, 2.6, z + 0.12, 0.13, 0.09, 0.06, "#e01b24");
}

function drawDetails() {
  for (const counter of sectionsOn(player.floor)) {
    const cx = counter.x;
    // A round rug with a ring around it, in front of the ovens.
    shape3D("disc", cx, 0.03, -1.4, 2.6, 1, 1.4, bakeryColor);
    shape3D("disc", cx, 0.04, -1.4, 2.3, 1, 1.15, christmas ? "#1e7a34" : "#ffe3a8");
    // A brown doormat by the front where customers come in.
    shape3D("box", cx, 0.03, roomDepth - 0.5, 2, 0.04, 0.8, "#6b3e1f");
    drawShelf(cx - 2.25);
    drawShelf(cx + 2.25);
    if (floors[player.floor].ground) drawLampPost(cx + 3.2, roomDepth + 1.5); // lamp posts are outside
  }
  drawSmoke();
}
