// ===== DRAWING ROOMS: floors, walls, crates and lanterns =====
// The floor never changes, so we paint it once on a hidden canvas and reuse it.
const ink = "#241a33";
// "tile" is which square of images/floors.png covers the floor
const roomLooks = {
  grass: { tile: 0, crack: "#4f9e42", wall: "#f3c886", wallTop: "#8fd670", glow: "255,240,180", outside: "#7ccbf5" },
  town: { tile: 0, crack: "#4f9e42", wall: "#f3b27a", wallTop: "#ffe08a", glow: "255,240,180", outside: "#7ccbf5" },
  stone: { tile: 1, crack: "#6d50c4", wall: "#9d88ec", wallTop: "#cbbdff", glow: "255,225,150", outside: "#7cc6f7", faces: true },
  moss: { tile: 2, crack: "#4d9a5c", wall: "#5fbd9d", wallTop: "#9ceac2", glow: "255,250,190", outside: "#86dcd8" },
  gold: { tile: 3, crack: "#b8811f", wall: "#eda24b", wallTop: "#ffd985", glow: "255,235,150", outside: "#8fd0f7", faces: true },
  ember: { tile: 4, crack: "#c07a3c", wall: "#ea8468", wallTop: "#ffb795", glow: "255,215,130", outside: "#ffb3a7" },
  slime: { tile: 5, crack: "#2f79b3", wall: "#5ea2ea", wallTop: "#a8d8ff", glow: "230,250,255", outside: "#8bb8ff", faces: true },
  // The Overgrown Wilds. "wild" rooms get ferns and mushrooms instead of flags.
  forest: { tile: 8, crack: "#3f8a55", wall: "#8a6a48", wallTop: "#6cc062", glow: "255,245,170", outside: "#8ed9b0", wild: true },
  glow: { tile: 9, crack: "#2f8d86", wall: "#4d7f86", wallTop: "#6fd0b0", glow: "150,255,230", outside: "#7cc9d8", wild: true, faces: true },
  bloom: { tile: 10, crack: "#4f9e42", wall: "#b98357", wallTop: "#a5dc6c", glow: "255,235,180", outside: "#a9e2f5", wild: true },
  pond: { tile: 11, crack: "#5f9a48", wall: "#7f9a58", wallTop: "#c3e07c", glow: "235,255,190", outside: "#86dcd8", wild: true },
  heart: { tile: 12, crack: "#5a9a58", wall: "#76a06a", wallTop: "#d4efa0", glow: "255,220,240", outside: "#a4dfc0", wild: true },
  throne: { tile: 6, crack: "#9a7fc4", wall: "#c874d8", wallTop: "#f0b2f5", glow: "255,220,245", outside: "#c9a4f5" },
};
const waterTile = 7;
const edge = 110; // how much wall we paint around the room
let paintedRoom = null, paintedFloor = null;

function roundBox(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shade(color, amount) { // amount below 0 is darker, above 0 is lighter
  const n = parseInt(color.slice(1), 16), mix = (v) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

// Cover a box with one floor tile, twice as big, so the pixels look nice and chunky.
function layTiles(c, tile, x, y, w, h) {
  if (!art.floors) return;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let ty = y; ty < y + h; ty += 64) for (let tx = x; tx < x + w; tx += 64) c.drawImage(art.floors, tile * 32, 0, 32, 32, tx, ty, 64, 64);
  c.restore();
}
function drawDecor(c, which, x, foot) { if (art.decor) c.drawImage(art.decor, which * 48, 0, 48, 48, x - 48, foot - 96, 96, 96); }
const decor = { lantern: 0, starFlag: 1, crownFlag: 2, mushroom: 3, mushrooms: 4, flowers: 5, balloons: 6, fern: 9, blueMushrooms: 10, leafPot: 11 };

function paintFloor(room) {
  if (paintedRoom === room) return paintedFloor;
  paintedRoom = room;
  const look = roomLooks[room.look], dice = makeDice(room.w * 31 + room.h * 7 + room.name.length);
  const [canvas, c] = newCanvas(room.w + edge * 2, room.h + edge * 2);
  c.translate(edge, edge);
  c.fillStyle = look.outside;
  c.fillRect(-edge, -edge, canvas.width, canvas.height);
  for (let i = 0; i < 26; i++) { // the castle floats in the sky, so clouds drift by outside
    const along = dice() < 0.5, x = along ? dice() * canvas.width - edge : dice() < 0.5 ? -100 : room.w + 34, y = along ? (dice() < 0.5 ? -108 : room.h + 40) : dice() * room.h;
    c.fillStyle = "rgba(255,255,255,.75)";
    for (const [px, py, w, h] of [[0, 16, 64, 12], [10, 8, 40, 10], [20, 0, 18, 10]]) c.fillRect(Math.round(x / 2) * 2 + px, Math.round(y / 2) * 2 + py, w, h);
  }
  // Bricks on the back wall, which we see from the front
  c.fillStyle = shade(look.wall, -0.22);
  c.fillRect(-20, -78, room.w + 40, 78);
  for (let row = 0; row < 3; row++) for (let x = -40 - (row % 2) * 30; x < room.w + 20; x += 60) {
    const left = Math.max(-20, x + 2), wide = Math.min(room.w + 20, x + 58) - left, y = -76 + row * 26, color = shade(look.wall, (dice() - 0.5) * 0.16);
    if (wide < 4) continue;
    c.fillStyle = color; c.fillRect(left, y, wide, 22);
    c.fillStyle = "rgba(255,255,255,.32)"; c.fillRect(left, y, wide, 4);
    c.fillStyle = "rgba(60,20,110,.16)"; c.fillRect(left, y + 18, wide, 4);
  }
  layTiles(c, look.tile, 0, 0, room.w, room.h);
  if (look.faces) for (let y = 0; y < room.h; y += 64) for (let x = 0; x < room.w; x += 64) { // every stone gets its own candy color
    c.fillStyle = ["rgba(255,120,180,.16)", "rgba(90,200,255,.18)", "rgba(255,230,110,.2)", "rgba(120,235,170,.18)", "rgba(255,255,255,.2)"][Math.floor(dice() * 5)];
    c.fillRect(x + 10, y + 14, Math.min(46, room.w - x - 10), Math.min(44, room.h - y - 14));
  }
  if (look.faces) for (let y = 0; y + 64 <= room.h; y += 64) for (let x = 0; x + 64 <= room.w; x += 64) { // some stones are happy to see you
    if (dice() > 0.055) continue;
    c.fillStyle = look.crack;
    for (const [px, py, w, h] of [[24, 28, 4, 8], [40, 28, 4, 8], [26, 42, 4, 4], [30, 46, 8, 4], [38, 42, 4, 4]]) c.fillRect(x + px, y + py, w, h);
  }
  // Little flowers on the grass
  if (["grass", "bloom", "town"].includes(room.look)) for (let i = 0; i < 46; i++) {
    const x = Math.floor(dice() * (room.w - 20) / 2) * 2 + 8, y = Math.floor(dice() * (room.h - 20) / 2) * 2 + 8;
    c.fillStyle = ["#ffffff", "#ff9ccb", "#ffe14a", "#b9a4ff"][i % 4]; c.fillRect(x - 4, y, 12, 4); c.fillRect(x, y - 4, 4, 12);
    c.fillStyle = i % 4 === 2 ? "#ff9a3c" : "#ffd24a"; c.fillRect(x, y, 4, 4);
  }
  if (room.paths) paintTownFloor(c, room);
  // A soft shadow under the back wall
  const under = c.createLinearGradient(0, 0, 0, 40);
  under.addColorStop(0, "rgba(70,30,130,.32)");
  under.addColorStop(1, "rgba(70,30,130,0)");
  c.fillStyle = under;
  c.fillRect(0, 0, room.w, 40);
  // Water sits flat on the floor
  for (const [x, y, w, h, kind] of room.blocks) {
    if (kind !== "water") continue;
    c.fillStyle = look.crack; roundBox(c, x - 8, y - 8, w + 16, h + 16, 28); c.fill();
    c.fillStyle = "#e6fff6"; roundBox(c, x - 3, y - 3, w + 6, h + 6, 24); c.fill();
    c.save(); roundBox(c, x, y, w, h, 22); c.clip();
    layTiles(c, waterTile, x, y, w, h);
    c.fillStyle = "rgba(20,90,160,.28)"; c.fillRect(x, y, w, 8);
    c.restore();
  }
  // Lanterns with their light, and party things between them
  const flags = look.wild ? [decor.fern, decor.blueMushrooms] : [decor.starFlag, decor.crownFlag], plants = look.wild ? [decor.leafPot, decor.mushroom, decor.fern] : room.look === "moss" ? [decor.mushrooms, decor.mushroom] : [decor.flowers, decor.balloons, decor.mushrooms];
  const free = (x) => !(room.doors || room.clear || []).some((door) => Math.abs(door - x) < 96); // leave space for the doors
  for (let x = 130, i = 0; x < room.w; x += 260, i++) {
    if (free(x)) drawDecor(c, decor.lantern, x, -10);
    const light = c.createRadialGradient(x, -30, 10, x, 10, 230);
    light.addColorStop(0, `rgba(${look.glow},.42)`);
    light.addColorStop(1, `rgba(${look.glow},0)`);
    c.fillStyle = light; c.fillRect(x - 230, 0, 460, 250);
    if (x + 90 < room.w && free(x + 88)) drawDecor(c, flags[i % 2], x + 88, -8);
    if (x + 180 < room.w && free(x + 172)) drawDecor(c, plants[i % plants.length], x + 172, 10);
  }
  // Side walls look like the top of a wall
  for (const [x, y, w, h] of [[-20, -78, 20, room.h + 98], [room.w, -78, 20, room.h + 98], [-20, room.h, room.w + 40, 20], [-20, -92, room.w + 40, 16]]) {
    c.fillStyle = look.wallTop; c.fillRect(x, y, w, h);
    c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(x, y, w > h ? w : 4, w > h ? 4 : h);
    c.fillStyle = "rgba(60,20,110,.18)";
    if (w > h) for (let i = x + 40; i < x + w; i += 40) c.fillRect(i, y, 2, h); else for (let i = y + 40; i < y + h; i += 40) c.fillRect(x, i, w, 2);
  }
  paintedFloor = canvas;
  return canvas;
}

const blockHeight = { crate: 34, wall: 48, hedge: 42 };
// Crates and walls come in many sizes, so we build them from small boxes, once, and keep the picture.
const blockPictures = new Map();
function blockPicture(w, h, kind, lookName) {
  const key = [w, h, kind, lookName].join();
  if (blockPictures.has(key)) return blockPictures.get(key);
  // One pixel here is two steps in the game, the same chunky pixels as the floor.
  const look = roomLooks[lookName], wide = Math.round(w / 2), top = Math.round(h / 2), front = Math.round(blockHeight[kind] / 2), [canvas, c] = newCanvas(wide, top + front);
  const box = (color, x, y, bw, bh) => { c.fillStyle = color; c.fillRect(x, y, bw, bh); };
  box(ink, 1, 0, wide - 2, top + front); box(ink, 0, 1, wide, top + front - 2);
  if (kind === "crate") {
    box("#ffd06a", 1, 1, wide - 2, top - 1); box("#ffedb0", 1, 1, wide - 2, 1);
    box("#b8602a", 5, 5, wide - 10, top - 9);
    for (let y = 6; y < top - 5; y += 6) { box("#f7a24b", 6, y, wide - 12, Math.min(5, top - 5 - y)); box("#ffbf73", 6, y, wide - 12, 1); }
    box("#e58a35", 1, top, wide - 2, front - 1); box("#b8602a", 5, top + 3, wide - 10, front - 7);
    for (let x = 6; x < wide - 6; x += 8) box("#dd7a35", x, top + 3, Math.min(7, wide - 6 - x), front - 7);
    for (const [x, y] of [[1, 1], [wide - 5, 1], [1, top - 4], [wide - 5, top - 4], [1, top + front - 5], [wide - 5, top + front - 5]]) { box("#b7852f", x, y, 4, 4); box("#fff1b8", x, y, 3, 3); }
    const mid = Math.floor(wide / 2), y = top + 4; // a yellow star, like the ones on the flags
    [[0, 1], [0, 1], [-1, 3], [-4, 9], [-3, 7], [-2, 5], [-2, 5], [-3, 2], [1, 2]].forEach(([x, w2], i) => box("#ffe14a", mid + x, y + Math.min(i, 7), w2, 1));
  } else if (kind === "hedge") { // a leafy bush: lots of little leaves, darker at the bottom, with a few flowers
    const dice = makeDice(w * 13 + h * 7);
    box("#2f7d45", 1, 1, wide - 2, top + front - 2); box("#256339", 1, top + 4, wide - 2, front - 5);
    for (let i = 0; i < (wide * (top + front)) / 14; i++) {
      const x = 2 + Math.floor(dice() * (wide - 7)), y = 2 + Math.floor(dice() * (top + front - 7)), low = y > top;
      box(low ? "#2f7d45" : "#48a857", x, y, 4, 3); box(low ? "#3f9450" : "#7fd36c", x, y, 3, 1);
    }
    for (let i = 0; i < Math.max(3, (wide * top) / 260); i++) { const x = 5 + Math.floor(dice() * (wide - 11)), y = 5 + Math.floor(dice() * (top - 8)), color = ["#ff9ccb", "#fff3a0", "#d9b8ff"][i % 3]; box(color, x - 1, y, 5, 3); box(color, x, y - 1, 3, 5); box("#ffb13c", x + 1, y + 1, 1, 1); }
  } else {
    box(look.wallTop, 1, 1, wide - 2, top - 1); box("rgba(255,255,255,.5)", 1, 1, wide - 2, 2);
    box("rgba(60,20,110,.12)", 5, 6, wide - 10, top - 11); box(shade(look.wallTop, 0.3), 6, 7, wide - 12, top - 13);
    box(shade(look.wall, -0.25), 1, top, wide - 2, front - 1);
    for (let row = 0, y = top + 1; y < top + front - 2; row++, y += 8) for (let x = 1 - (row % 2) * 8; x < wide - 1; x += 16) {
      const left = Math.max(1, x), bw = Math.min(wide - 1, x + 15) - left, bh = Math.min(7, top + front - 1 - y);
      if (bw > 0) { box(look.wall, left, y, bw, bh); box("rgba(255,255,255,.35)", left, y, bw, 1); }
    }
  }
  blockPictures.set(key, canvas);
  return canvas;
}
function drawBlock(c, [x, y, w, h, kind], lookName) {
  const tall = blockHeight[kind];
  c.fillStyle = "rgba(50,20,90,.26)"; roundBox(c, x - 4, y + 6, w + 14, h + 4, 10); c.fill();
  c.drawImage(blockPicture(w, h, kind, lookName), x, y - tall, w, h + tall);
}
function drawChest(c, chest, time) {
  const { x, y } = chest, hop = chest.open ? 0 : Math.max(0, Math.sin(time * 5)) * 4; // it can't wait to be opened
  c.fillStyle = `rgba(255,240,140,${0.35 + Math.sin(time * 4) * 0.12})`; c.beginPath(); c.arc(x, y - 22, 56, 0, 7); c.fill();
  c.fillStyle = "rgba(50,20,90,.3)"; c.beginPath(); c.ellipse(x, y + 4, 38, 13, 0, 0, 7); c.fill();
  stamp(c, art.chest, 80, chest.open ? 1 : 0, 0, x - 40, y - 70 - hop);
  if (chest.open) for (let i = 0; i < 4; i++) { c.fillStyle = "#fffbd0"; star(c, x + Math.cos(i * 1.7 + 1) * 34, y - 40 - ((time * 26 + i * 17) % 50), 5); }
}
