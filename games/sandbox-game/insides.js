// ===== INSIDES: the rooms inside buildings =====
// Every building with a front door has a hollow ground floor you can walk into.
// The room is really there: its walls are solids with a gap for the door,
// and the floors above it are one big solid that starts at the ceiling.

const roomHeight = 3;     // how tall the ground floor is
const wallThickness = 0.3;
const doorHalf = 1;       // half the width of the door gap
const workers = [];       // the people working in shops, so their speech bubbles can be drawn
const roomTypes = ["food", "blaster", "food", "blaster", "cars", "cafe", "arcade", "lobby"]; // lots of shops!
const hellos = {
  food: ["Fresh food! Fill up your food bar!", "Apples, pizza and juice!"],
  blaster: ["Toy blasters! Foam and paint only!", "Try the Mega Blaster!"],
  cars: ["Shiny new cars! Have a look!", "The Super Car is SO fast!"],
  cafe: ["Want a cookie?", "Hot cocoa is ready!"],
  arcade: ["High score time!", "Try the claw machine!"],
  lobby: ["Hello! The elevator is broken today.", "Welcome home!"],
};

function makeHollow(b, cell) {
  b.hollow = true;
  b.noCollide = true; // the walls below do the bumping instead of one big box
  const left = b.x - b.w / 2, right = b.x + b.w / 2, front = b.z - b.d / 2, back = b.z + b.d / 2;
  const t = wallThickness;
  const walls = [
    { x: b.x, z: b.z, w: b.w, d: b.d, y0: roomHeight, h: b.h },        // all the floors above the room
    { x: b.x, z: back - t / 2, w: b.w, d: t, h: roomHeight },           // back wall
    { x: left + t / 2, z: b.z, w: t, d: b.d, h: roomHeight },           // side walls
    { x: right - t / 2, z: b.z, w: t, d: b.d, h: roomHeight },
    { x: (left + b.x - doorHalf) / 2, z: front + t / 2, w: b.x - doorHalf - left, d: t, h: roomHeight }, // front, left of the door
    { x: (b.x + doorHalf + right) / 2, z: front + t / 2, w: right - b.x - doorHalf, d: t, h: roomHeight },
    { x: b.x, z: front + t / 2, w: doorHalf * 2, d: t, y0: 2.6, h: roomHeight }, // above the door
  ];
  for (const wall of walls) cell.solids.push({ kind: "wall", ...wall });

  const type = pickWith(detailRandom, roomTypes);
  b.room = {
    type,
    wallColor: pickWith(detailRandom, ["#f3e9d2", "#d7ecf5", "#f5d7e0", "#e2f5d7", "#fff4c2"]),
    floorColor: type === "arcade" ? "#2a1f3d" : pickWith(detailRandom, ["#b07a4a", "#c9c2b5", "#8f6a4a", "#d9d2c5"]),
    things: [],
    worker: null,
  };
  styleShop(b);
  furnish(b, cell);
}

// Shops get a sign you can spot from the street: green for food, orange for blasters, blue for cars.
function styleShop(b) {
  const type = b.room.type;
  if (type === "food") { b.signColor = "#2a9d8f"; b.signShape = "ball"; b.room.wallColor = "#e2f5d7"; }
  if (type === "blaster") { b.signColor = "#ff6b35"; b.signShape = "cone"; b.room.wallColor = "#d7ecf5"; }
  if (type === "cars") { b.signColor = "#3a86ff"; b.signShape = "box"; b.room.wallColor = "#f8f9fa"; b.room.floorColor = "#d9d2c5"; }
}

// Turn a room into a different kind of room: take out the old furniture and worker, put in new ones.
function changeRoom(b, type) {
  const cell = cellAt(b.x, b.z);
  cell.solids = cell.solids.filter((s) => !(s.kind === "furniture" && Math.abs(s.x - b.x) < b.w / 2 && Math.abs(s.z - b.z) < b.d / 2));
  if (b.room.worker) workers.splice(workers.indexOf(b.room.worker), 1);
  b.room.type = type;
  b.room.things = [];
  b.room.worker = null;
  styleShop(b);
  furnish(b, cell);
}

// Make the building with its door closest to where you start into a car shop.
function carShopNearStart() {
  let best = null, bestDistance = Infinity;
  for (const cell of cells.flat()) {
    for (const s of cell.solids) {
      if (!s.hollow) continue;
      const distance = Math.hypot(s.x - player.x, s.z - s.d / 2 - player.z); // from you to its front door
      if (distance < bestDistance) { best = s; bestDistance = distance; }
    }
  }
  if (best) changeRoom(best, "cars");
}

// Add one thing to the room. Solid things get bumped into.
function addThing(b, cell, thing, solid) {
  b.room.things.push(thing);
  if (solid) cell.solids.push({ kind: "furniture", x: thing.x, z: thing.z, w: thing.w, d: thing.d, h: thing.h });
}

function addWorker(b, x, z) {
  const look = randomLook();
  look.size = 1;
  const worker = { x, z, turn: Math.PI, look, saying: "", sayTime: 0, hopHeight: 0, room: b };
  b.room.worker = worker;
  workers.push(worker);
}

// Each kind of room gets its own furniture.
function furnish(b, cell) {
  const cx = b.x, cz = b.z;
  const halfW = b.w / 2 - wallThickness, halfD = b.d / 2 - wallThickness;
  const backZ = cz + halfD;
  const type = b.room.type;
  const add = (thing, solid = true) => addThing(b, cell, thing, solid);

  // Every room: a counter at the back with someone working there.
  add({ kind: "counter", x: cx, z: backZ - 2, w: 4, d: 1, h: 1.1 });
  addWorker(b, cx, backZ - 1.1);
  add({ kind: "plant", x: cx - halfW + 0.7, z: cz - halfD + 0.7, w: 0.6, d: 0.6, h: 1.2 });
  add({ kind: "plant", x: cx + halfW - 0.7, z: backZ - 0.7, w: 0.6, d: 0.6, h: 1.2 });
  if (type === "cafe" || type === "lobby") add({ kind: "painting", x: cx - halfW + 0.02, z: cz, w: 0.05, d: 2, h: 1.4, color: pickWith(detailRandom, signColors) }, false);
  if (type === "cafe" || type === "lobby") add({ kind: "painting", x: cx + halfW - 0.02, z: cz - 2, w: 0.05, d: 1.6, h: 1.2, color: pickWith(detailRandom, signColors) }, false);

  // Stands with things to buy, in a row across the middle (the door path stays clear).
  const addStands = (items, topColor) => {
    const spots = items.length === 4 ? [-4.4, -2.4, 2.4, 4.4] : [-3.8, -2, 2.6];
    items.forEach((item, n) => add({ kind: "stand", item, topColor, x: cx + spots[n], z: cz - 1, w: 0.8, d: 0.8, h: 0.95 }));
  };

  if (type === "food") {
    addStands(shopItems.food, "#2a9d8f");
    add({ kind: "register", x: cx + 1, z: backZ - 2, w: 0.6, d: 0.4, h: 1.4 }, false);
    add({ kind: "fridge", x: cx - halfW + 0.5, z: cz + 2, w: 0.9, d: 3.2, h: 2.2 });
    const colors = [];
    for (let n = 0; n < 30; n++) colors.push(pickWith(detailRandom, ["#e63946", "#ffd23f", "#f4a261", "#06d6a0", "#ff9f1c", "#8d5524", "#ffffff"]));
    add({ kind: "shelf", x: cx + halfW - 0.7, z: cz + 1.5, w: 0.8, d: 4, h: 1.8, colors });
    // Crates of fruit by the front windows.
    const fruit = [["#e63946", 0.13], ["#ff9f1c", 0.13], ["#ffe066", 0.1], ["#7bc950", 0.12]];
    for (let n = 0; n < 4; n++) {
      const side = n < 2 ? -1 : 1;
      const [color, size] = fruit[n];
      add({ kind: "crate", x: cx + side * (2.6 + (n % 2) * 1.1), z: cz - halfD + 1.1, w: 0.9, d: 0.7, h: 0.6, color, size });
    }
    add({ kind: "bigPizza", x: cx - 1.2, z: backZ - 2, w: 0.6, d: 0.6, h: 1.2 }, false); // on the counter
    add({ kind: "menu", x: cx, z: backZ - 0.03, w: 3, d: 0.05, h: 1 }, false);
  } else if (type === "blaster") {
    addStands(shopItems.blaster, "#ff6b35");
    add({ kind: "register", x: cx + 1, z: backZ - 2, w: 0.6, d: 0.4, h: 1.4 }, false);
    add({ kind: "target", x: cx - 3.5, z: backZ - 0.05, w: 1.6, d: 0.05, h: 1.6 }, false);
    add({ kind: "target", x: cx + 3.5, z: backZ - 0.05, w: 1.6, d: 0.05, h: 1.6 }, false);
    for (const side of [-1, 1]) {
      add({ kind: "rack", x: cx + side * (halfW - 0.05), z: cz + 1, w: 0.1, d: 4, h: 1.6, side }, false);
      add({ kind: "dartBarrel", x: cx + side * (halfW - 1), z: cz - halfD + 2.2, w: 0.7, d: 0.7, h: 0.8 });
    }
    add({ kind: "glassCase", x: cx - 1.2, z: backZ - 2, w: 1.2, d: 0.7, h: 1.5 }, false); // on the counter
  } else if (type === "cars") {
    // Four cars for sale, each turning slowly on a platform. The solid part stops you walking through them.
    shopItems.cars.forEach((item, n) => {
      const [sx, sz] = [[-3.8, -2], [3.8, -2], [-3.8, 2.3], [3.8, 2.3]][n]; // four corners, so you can walk down the middle
      add({ kind: "carStand", item, x: cx + sx, z: cz + sz, w: 2, d: 2, h: 1.3, reach: 3.4, tagY: 2.4, colorNumber: Math.floor(detailRandom() * 4) });
    });
    add({ kind: "register", x: cx + 1, z: backZ - 2, w: 0.6, d: 0.4, h: 1.4 }, false);
    add({ kind: "balloons", x: cx - 2, z: cz - halfD + 0.8, w: 0.5, d: 0.5, h: 2 }, false);
    add({ kind: "balloons", x: cx + 2, z: cz - halfD + 0.8, w: 0.5, d: 0.5, h: 2 }, false);
    add({ kind: "tires", x: cx - halfW + 0.8, z: backZ - 1, w: 0.9, d: 0.9, h: 1.2 });
  } else if (type === "cafe") {
    for (const [tx, tz] of [[-3.5, -2.5], [3.5, -2.5], [-3.5, 1.5], [3.5, 1.5]]) {
      add({ kind: "table", x: cx + tx, z: cz + tz, w: 0.9, d: 0.9, h: 0.75 });
      add({ kind: "chair", x: cx + tx - 1, z: cz + tz, w: 0.5, d: 0.5, h: 0.5, turn: Math.PI / 2 }, false);
      add({ kind: "chair", x: cx + tx + 1, z: cz + tz, w: 0.5, d: 0.5, h: 0.5, turn: -Math.PI / 2 }, false);
    }
    add({ kind: "cakes", x: cx - 1, z: backZ - 2, w: 1.6, d: 0.7, h: 1.5 }, false);
    add({ kind: "coffee", x: cx + 1.3, z: backZ - 2, w: 0.5, d: 0.4, h: 1.6 }, false);
  } else if (type === "arcade") {
    for (let z = cz - halfD + 2.5; z < backZ - 3; z += 1.7) {
      add({ kind: "machine", x: cx - halfW + 0.6, z, w: 1, d: 1.2, h: 2, turn: -Math.PI / 2, color: pickWith(detailRandom, signColors) });
      add({ kind: "machine", x: cx + halfW - 0.6, z, w: 1, d: 1.2, h: 2, turn: Math.PI / 2, color: pickWith(detailRandom, signColors) });
    }
    add({ kind: "claw", x: cx, z: cz + 0.5, w: 1.6, d: 1.6, h: 2.2 });
  } else { // lobby
    add({ kind: "elevator", x: cx + 3.5, z: backZ - 0.05, w: 2.4, d: 0.1, h: 2.6 }, false);
    add({ kind: "rug", x: cx - 3.2, z: cz, w: 4, d: 3, h: 0.02 }, false);
    add({ kind: "couch", x: cx - 3.2, z: cz + 1.2, w: 3, d: 1, h: 0.9 });
    add({ kind: "lowTable", x: cx - 3.2, z: cz - 0.4, w: 1.6, d: 0.8, h: 0.45 });
    add({ kind: "mailboxes", x: cx + halfW - 0.05, z: cz + 1.5, w: 0.1, d: 2.4, h: 1.6 }, false);
  }
}

// Which room (if any) is this spot inside?
function roomAround(x, z) {
  const cell = cellAt(x, z);
  if (!cell) return null;
  for (const solid of cell.solids) {
    if (solid.hollow && Math.abs(x - solid.x) < solid.w / 2 && Math.abs(z - solid.z) < solid.d / 2) return solid;
  }
  return null;
}

// The worker says hello when you walk in, and bye when you leave.
let lastRoom = null;
function updateRooms(seconds) {
  for (const worker of workers) if (worker.sayTime > 0) worker.sayTime -= seconds;
  const room = myCar || player.y > roomHeight ? null : roomAround(player.x, player.z);
  if (room !== lastRoom) {
    if (room && room.room.worker) say(room.room.worker, pickWith(Math.random, hellos[room.room.type]));
    if (lastRoom && lastRoom.room.worker) say(lastRoom.room.worker, "Bye! Come back soon!");
    lastRoom = room;
  }
  // The worker turns to look at you while you're inside.
  if (room && room.room.worker) {
    const w = room.room.worker;
    w.turn = Math.atan2(player.x - w.x, player.z - w.z);
  }
}

function say(person, words) {
  person.saying = words;
  person.sayTime = 2.5;
}

// ----- Drawing the outside of a hollow building -----
function drawHollowOutside(b, glow) {
  const t = wallThickness;
  const left = b.x - b.w / 2, right = b.x + b.w / 2, front = b.z - b.d / 2, back = b.z + b.d / 2;
  shape3D("box", b.x, (roomHeight + b.h) / 2, b.z, b.w, b.h - roomHeight, b.d, b.color, glow); // floors above
  shape3D("box", b.x, roomHeight / 2, back - t / 2, b.w, roomHeight, t, b.color);
  shape3D("box", left + t / 2, roomHeight / 2, b.z, t, roomHeight, b.d, b.color);
  shape3D("box", right - t / 2, roomHeight / 2, b.z, t, roomHeight, b.d, b.color);
  // The front: big shop windows on both sides of the door.
  for (const [from, to] of [[left, b.x - doorHalf], [b.x + doorHalf, right]]) {
    const middle = (from + to) / 2, width = to - from;
    shape3D("box", middle, 0.2, front + t / 2, width, 0.4, t, b.color);            // low wall
    shape3D("box", middle, 2.8, front + t / 2, width, 0.4, t, b.color);            // top band
    shape3D("box", middle, 1.5, front + t / 2, width, 2.2, 0.06, "#bfe3f5", 0.2, 0.35); // glass
    shape3D("box", middle, 1.5, front + t / 2, 0.12, 2.2, t, "#5a3b22");           // window frame in the middle
  }
  shape3D("box", left + 0.3, 1.5, front + t / 2, 0.6, 3, t + 0.02, b.color);       // corner pillars
  shape3D("box", right - 0.3, 1.5, front + t / 2, 0.6, 3, t + 0.02, b.color);
  shape3D("box", b.x, 2.8, front + t / 2, doorHalf * 2, 0.4, t, b.color);          // above the door
  for (const side of [-1, 1]) shape3D("box", b.x + side * doorHalf, 1.3, front + t / 2, 0.15, 2.6, t + 0.04, "#5a3b22");
  // The door is open, swung inwards so you can walk in.
  shape3D("box", b.x - doorHalf + 0.1, 1.3, front + t + 0.95, 0.08, 2.5, 1.9, "#7a4a24");
  shape3D("box", b.x - doorHalf + 0.1, 1.6, front + t + 0.95, 0.1, 1, 1.2, "#bfe3f5", 0.2);
}

// ----- Drawing the inside of a room -----
// "close" is true when you are near enough to see tiny things, like items on shelves.
function drawRoom(b, time, close) {
  const r = b.room, t = wallThickness;
  const inW = b.w - t * 2, inD = b.d - t * 2;
  const left = b.x - b.w / 2 + t, right = b.x + b.w / 2 - t, back = b.z + b.d / 2 - t;
  shape3D("box", b.x, 0.17, b.z, inW, 0.02, inD, r.floorColor, 0.15);                 // floor
  shape3D("box", b.x, roomHeight - 0.03, b.z, inW, 0.04, inD, "#f4f1ea", 0.5);        // ceiling (glow = lit by the lamps)
  shape3D("box", b.x, 1.6, back - 0.01, inW, 2.8, 0.02, r.wallColor, 0.3);             // wallpaper
  shape3D("box", left + 0.01, 1.6, b.z, 0.02, 2.8, inD, r.wallColor, 0.3);
  shape3D("box", right - 0.01, 1.6, b.z, 0.02, 2.8, inD, r.wallColor, 0.3);
  for (const [lx, lz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { // ceiling lights
    shape3D("box", b.x + lx * inW, roomHeight - 0.07, b.z + lz * inD, 1.2, 0.05, 0.5, "#fffbe0", 1);
  }
  for (const thing of r.things) drawThing(thing, time, close);
  if (r.worker) {
    const w = r.worker;
    drawPerson(w.look, { x: w.x, feet: 0, z: w.z, turn: w.turn, walk: 0, run: 0, onGround: true, time, blinkOffset: 1, closeUp: true });
  }
}

function drawThing(thing, time, close) {
  const { x, z, w, d, h } = thing;
  if (thing.kind === "counter") {
    shape3D("box", x, h / 2, z, w, h, d, "#8b5e3c");
    shape3D("box", x, h + 0.03, z, w + 0.2, 0.06, d + 0.2, "#e8e2d6");
  } else if (thing.kind === "plant") {
    shape3D("box", x, 0.3, z, 0.5, 0.5, 0.5, "#b5653a");
    shape3D("ball", x, 0.9, z, 0.45, 0.5, 0.45, "#3e9b4a");
    shape3D("ball", x + 0.15, 1.25, z, 0.3, 0.3, 0.3, "#4fb35a");
  } else if (thing.kind === "painting") {
    shape3D("box", x, 1.7, z, w + 0.04, h, d, "#6b4528");
    shape3D("box", x, 1.7, z, w + 0.06, h - 0.2, d - 0.2, thing.color, 0.2);
    shape3D("ball", x, 1.8, z, 0.06, 0.25, 0.25, "#ffd23f", 0.4); // a sun in the picture
  } else if (thing.kind === "shelf") {
    shape3D("box", x, h / 2, z, w, h, d, "#d9d2c5");
    for (let level = 0; level < 3; level++) {
      const y = 0.45 + level * 0.55;
      shape3D("box", x, y - 0.18, z, w + 0.1, 0.05, d, "#a8a090");
      for (let n = 0; n < (close ? 5 : 0); n++) { // things for sale on both sides of the shelf
        const color = thing.colors[level * 10 + n * 2];
        for (const side of [-1, 1]) {
          shape3D("box", x + side * (w / 2 + 0.05), y, z - d / 2 + 0.5 + n * (d - 1) / 4, 0.15, 0.3, 0.3, color);
        }
      }
    }
  } else if (thing.kind === "register") {
    shape3D("box", x, 1.2, z, w, 0.2, d, "#333333");
    shape3D("box", x, 1.38, z + 0.1, 0.4, 0.25, 0.05, "#40c4ff", 0.8); // its little screen
  } else if (thing.kind === "table") {
    shape3D("disc", x, h, z, 0.6, 1, 0.6, "#f5f5f5");
    shape3D("box", x, h / 2, z, 0.1, h, 0.1, "#555555");
    shape3D("ball", x, h + 0.06, z, 0.08, 0.06, 0.08, "#ffffff"); // a cup
  } else if (thing.kind === "chair") {
    save3D();
    move3D(x, 0, z);
    turnY(thing.turn);
    shape3D("box", 0, 0.45, 0, 0.5, 0.08, 0.5, "#c0392b");
    shape3D("box", 0, 0.8, -0.22, 0.5, 0.6, 0.06, "#c0392b");
    for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) shape3D("box", lx, 0.22, lz, 0.05, 0.45, 0.05, "#333333");
    restore3D();
  } else if (thing.kind === "cakes") {
    shape3D("box", x, 1.3, z, w, 0.35, d, "#bfe3f5", 0.2, 0.4); // glass case
    for (let n = 0; n < 3; n++) {
      shape3D("disc", x - 0.5 + n * 0.5, 1.2, z, 0.18, 1, 0.18, "#ffffff");
      shape3D("box", x - 0.5 + n * 0.5, 1.27, z, 0.25, 0.14, 0.25, ["#ff8fab", "#7b4a2a", "#fff1a8"][n]);
      shape3D("ball", x - 0.5 + n * 0.5, 1.37, z, 0.04, 0.04, 0.04, "#e63946"); // cherry on top
    }
  } else if (thing.kind === "coffee") {
    shape3D("box", x, 1.4, z, w, 0.6, d, "#c0c0c0");
    shape3D("box", x, 1.3, z - d / 2, 0.15, 0.1, 0.05, "#40ff60", 1);
  } else if (thing.kind === "machine") {
    save3D();
    move3D(x, 0, z);
    turnY(thing.turn);
    shape3D("box", 0, 1, 0, 1, 2, 1.2, "#1a1a2e");
    shape3D("box", 0, 1.95, 0.05, 1.02, 0.25, 1.1, thing.color, 0.7);                       // glowing sign on top
    const flicker = 0.6 + 0.4 * Math.sin(time * 8 + x);                                     // the screen flickers
    shape3D("box", 0, 1.4, 0.61, 0.7, 0.5, 0.02, flicker > 0.8 ? "#9dffb0" : "#40c4ff", flicker);
    shape3D("box", 0, 0.95, 0.65, 0.9, 0.08, 0.3, "#333333");                               // control panel
    shape3D("ball", -0.2, 1.05, 0.68, 0.05, 0.1, 0.05, "#e63946");                          // joystick
    for (const bx of [0.1, 0.3]) shape3D("ball", bx, 1.0, 0.72, 0.05, 0.03, 0.05, "#ffd23f", 0.5); // buttons
    restore3D();
  } else if (thing.kind === "claw") {
    shape3D("box", x, 0.45, z, w, 0.9, d, "#e63946");
    shape3D("box", x, 1.5, z, w - 0.1, 1.2, d - 0.1, "#bfe3f5", 0.2, 0.3); // glass
    shape3D("box", x, 2.15, z, w, 0.15, d, "#e63946");
    for (let n = 0; n < 8; n++) { // prizes inside
      shape3D("ball", x - 0.5 + (n % 4) * 0.33, 1.05, z - 0.3 + Math.floor(n / 4) * 0.5, 0.15, 0.15, 0.15, signColors[n % signColors.length]);
    }
    const clawX = x + Math.sin(time) * 0.4; // the claw slides back and forth
    shape3D("box", clawX, 1.9, z, 0.03, 0.4, 0.03, "#cccccc");
    shape3D("cone", clawX, 1.6, z, 0.12, 0.15, 0.12, "#cccccc");
  } else if (thing.kind === "elevator") {
    shape3D("box", x, 1.3, z, w + 0.3, 2.7, 0.06, "#9a9ea3");
    shape3D("box", x - 0.6, 1.25, z - 0.02, 1.15, 2.4, 0.04, "#c9cdd2");
    shape3D("box", x + 0.6, 1.25, z - 0.02, 1.15, 2.4, 0.04, "#c9cdd2");
    shape3D("box", x, 2.7, z - 0.03, 0.6, 0.2, 0.04, "#222222");
    shape3D("box", x, 2.7, z - 0.05, 0.2, 0.12, 0.02, "#ff6b35", 1); // floor number
    shape3D("ball", x + w / 2 + 0.3, 1.2, z - 0.03, 0.06, 0.06, 0.03, "#ffd23f", 1); // the up button
  } else if (thing.kind === "rug") {
    shape3D("box", x, 0.21, z, w, 0.02, d, "#8338ec");
    shape3D("box", x, 0.22, z, w - 0.4, 0.02, d - 0.4, "#ffbe0b");
  } else if (thing.kind === "couch") {
    shape3D("box", x, 0.3, z, w, 0.4, d, "#2a9d8f");
    shape3D("box", x, 0.7, z + d / 2 - 0.15, w, 0.6, 0.3, "#2a9d8f");     // back
    for (const side of [-1, 1]) shape3D("box", x + side * (w / 2 - 0.1), 0.55, z, 0.2, 0.4, d, "#238276"); // arms
    for (const side of [-1, 1]) shape3D("box", x + side * w / 4.5, 0.55, z - 0.05, w / 2.4, 0.12, d - 0.35, "#3cb7a8"); // cushions
  } else if (thing.kind === "lowTable") {
    shape3D("box", x, h, z, w, 0.06, d, "#6b4528");
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shape3D("box", x + lx * (w / 2 - 0.1), h / 2, z + lz * (d / 2 - 0.1), 0.06, h, 0.06, "#6b4528");
    shape3D("box", x + 0.3, h + 0.06, z, 0.4, 0.05, 0.3, "#e63946"); // a book
  } else if (thing.kind === "mailboxes") {
    shape3D("box", x, 1.3, z, w, h, d, "#c9a227");
    for (let row = 0; row < (close ? 3 : 0); row++) {
      for (let col = 0; col < 4; col++) {
        shape3D("box", x - 0.03, 0.75 + row * 0.5, z - 0.9 + col * 0.6, 0.02, 0.35, 0.45, "#a8861f");
      }
    }
  } else if (thing.kind === "stand") {
    drawStand(thing, time, close); // in backpack.js, next to the things for sale
  } else if (thing.kind === "carStand") {
    drawCarStand(thing, time); // these three are in carshop.js
  } else if (thing.kind === "balloons") {
    drawBalloons(thing, time);
  } else if (thing.kind === "tires") {
    drawTireStack(thing);
  } else if (thing.kind === "fridge") {
    // A drinks fridge against the left wall, with a glowing glass door facing into the room.
    shape3D("box", x, h / 2, z, w, h, d, "#e8e8e8");
    shape3D("box", x + w / 2 + 0.01, h / 2 + 0.05, z, 0.03, h - 0.3, d - 0.2, "#bfe3f5", 0.6, 0.45);
    shape3D("box", x + w / 2 + 0.03, h / 2, z + d / 2 - 0.25, 0.05, 0.8, 0.06, "#888888"); // handle
    for (let row = 0; row < (close ? 3 : 0); row++) {
      for (let n = 0; n < 6; n++) {
        const color = ["#e63946", "#06d6a0", "#ff9f1c", "#3a86ff"][(row + n) % 4];
        shape3D("box", x + 0.2, 0.45 + row * 0.6, z - d / 2 + 0.4 + n * 0.48, 0.12, 0.32, 0.12, color, 0.3); // drinks
        shape3D("box", x + 0.2, 0.65 + row * 0.6, z - d / 2 + 0.4 + n * 0.48, 0.06, 0.06, 0.06, "#dddddd");  // lids
      }
      shape3D("box", x, 0.27 + row * 0.6, z, w - 0.1, 0.03, d - 0.2, "#cccccc"); // glass shelves
    }
  } else if (thing.kind === "crate") {
    shape3D("box", x, h / 2, z, w, h, d, "#b07a4a");
    for (const sy of [0.15, 0.4]) shape3D("box", x, sy, z, w + 0.02, 0.06, d + 0.02, "#8b5e3c"); // slats
    for (let n = 0; n < (close ? 6 : 0); n++) { // fruit piled on top
      shape3D("ball", x - 0.28 + (n % 3) * 0.28, h + thing.size * 0.7, z - 0.15 + Math.floor(n / 3) * 0.3, thing.size, thing.size, thing.size, thing.color);
    }
  } else if (thing.kind === "bigPizza") {
    shape3D("disc", x, 1.2, z, 0.4, 1, 0.4, "#d9a05b");
    shape3D("disc", x, 1.215, z, 0.34, 1, 0.34, "#ffd166");
    for (let n = 0; n < (close ? 7 : 0); n++) {
      shape3D("disc", x + Math.sin(n * 0.9) * 0.2, 1.225, z + Math.cos(n * 0.9) * 0.2, 0.05, 1, 0.05, "#c1121f");
    }
  } else if (thing.kind === "menu") {
    // A menu board above the counter: a dark board with colorful lines of pretend writing.
    shape3D("box", x, 2.25, z, w, h, d, "#2b2b2b");
    for (let line = 0; line < 4; line++) {
      shape3D("box", x - 0.3, 2.6 - line * 0.22, z - 0.03, 1.8, 0.08, 0.02, ["#ffd23f", "#06d6a0", "#ff9f1c", "#ff6b9d"][line], 0.7);
      shape3D("box", x + 1.1, 2.6 - line * 0.22, z - 0.03, 0.4, 0.08, 0.02, "#ffffff", 0.7); // the prices
    }
  } else if (thing.kind === "target") {
    // A round target on the back wall (made of flat discs stood up on their edge).
    save3D();
    move3D(x, 1.6, z);
    turnX(Math.PI / 2);
    const rings = ["#ffffff", "#e63946", "#ffffff", "#e63946", "#ffd23f"];
    rings.forEach((color, n) => shape3D("disc", 0, -0.01 - n * 0.01, 0, 0.8 - n * 0.16, 1, 0.8 - n * 0.16, color, 0.3));
    restore3D();
  } else if (thing.kind === "rack") {
    // A pegboard on the side wall with toy blasters hanging on it.
    shape3D("box", x, 1.5, z, w, h, d, "#c9a27a");
    const keys = ["foam", "splat", "mega"];
    for (let n = 0; n < (close ? 6 : 0); n++) {
      save3D();
      move3D(x - thing.side * 0.2, 1.2 + Math.floor(n / 3) * 0.6, z - 1.3 + (n % 3) * 1.3);
      drawBlasterModel(keys[n % 3]);
      restore3D();
    }
  } else if (thing.kind === "dartBarrel") {
    // A barrel full of foam darts sticking out the top.
    shape3D("ball", x, 0.4, z, 0.38, 0.42, 0.38, "#3a86ff");
    shape3D("box", x, 0.4, z, 0.75, 0.08, 0.75, "#1d4ed8");
    for (let n = 0; n < (close ? 9 : 0); n++) {
      const dx = (n % 3 - 1) * 0.15, dz = (Math.floor(n / 3) - 1) * 0.15;
      shape3D("box", x + dx, 0.85, z + dz, 0.06, 0.3, 0.06, "#ff9f1c");
      shape3D("ball", x + dx, 1.0, z + dz, 0.045, 0.045, 0.045, "#3a86ff");
    }
  } else if (thing.kind === "glassCase") {
    shape3D("box", x, 1.3, z, w, 0.4, d, "#bfe3f5", 0.2, 0.35);
    if (close) {
      save3D();
      move3D(x, 1.3, z);
      turnY(time);
      drawBlasterModel("mega");
      restore3D();
    }
  }
}
