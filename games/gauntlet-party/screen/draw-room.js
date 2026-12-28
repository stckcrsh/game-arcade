// ===== DRAWING ROOMS: floors, walls, crates and lanterns =====
// The floor never changes, so we paint it once on a hidden canvas and reuse it.
const ink = "#241a33";
const roomLooks = {
  grass: { floor: "#7fb069", floor2: "#76a661", crack: "#5e8d4d", wall: "#8a7a63", wallTop: "#a8967a", glow: "255,240,180", outside: "#3d5a3a" },
  stone: { floor: "#6b6485", floor2: "#625b7b", crack: "#4b4563", wall: "#4a4266", wallTop: "#37304f", glow: "255,190,100", outside: "#1c1730" },
  moss: { floor: "#5f7a6b", floor2: "#577163", crack: "#41584c", wall: "#45566a", wallTop: "#313f50", glow: "170,255,190", outside: "#16232a" },
  gold: { floor: "#8a6f5c", floor2: "#806653", crack: "#65503f", wall: "#6d4c4c", wallTop: "#503636", glow: "255,215,120", outside: "#2a1a1e" },
  ember: { floor: "#7a5a5f", floor2: "#705257", crack: "#543c42", wall: "#5a3a44", wallTop: "#412a33", glow: "255,150,80", outside: "#25141b" },
  slime: { floor: "#59708a", floor2: "#516781", crack: "#3d5068", wall: "#3f4a70", wallTop: "#2d3654", glow: "140,230,255", outside: "#141b30" },
  throne: { floor: "#6e4f78", floor2: "#65486f", crack: "#4c3555", wall: "#513a63", wallTop: "#3a2949", glow: "255,170,220", outside: "#1d1228" },
};
const edge = 110; // how much wall we paint around the room
let paintedRoom = null, paintedFloor = null;

function roundBox(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shade(color, amount) { // amount below 0 is darker, above 0 is lighter
  const n = parseInt(color.slice(1), 16), mix = (v) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

function paintFloor(room) {
  if (paintedRoom === room) return paintedFloor;
  paintedRoom = room;
  const look = roomLooks[room.look], dice = makeDice(room.w * 31 + room.h * 7 + room.name.length);
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  canvas.width = room.w + edge * 2;
  canvas.height = room.h + edge * 2;
  c.translate(edge, edge);
  c.fillStyle = look.wallTop;
  c.fillRect(-edge, -edge, canvas.width, canvas.height);
  // Bricks on the back wall, which we see from the front
  c.fillStyle = look.wall;
  c.fillRect(-20, -78, room.w + 40, 78);
  for (let row = 0; row < 3; row++) for (let x = -40 - (row % 2) * 30; x < room.w + 20; x += 60) {
    c.fillStyle = shade(look.wall, (dice() - 0.5) * 0.16);
    roundBox(c, x + 2, -76 + row * 26, 56, 22, 5);
    c.fill();
  }
  // Floor stones
  c.fillStyle = look.crack;
  c.fillRect(0, 0, room.w, room.h);
  if (room.look === "grass") {
    c.fillStyle = look.floor;
    c.fillRect(0, 0, room.w, room.h);
    for (let i = 0; i < 260; i++) {
      const x = dice() * room.w, y = dice() * room.h;
      c.strokeStyle = dice() < 0.5 ? look.crack : shade(look.floor, 0.18);
      c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(x - 5, y - 6); c.lineTo(x, y); c.lineTo(x + 4, y - 8); c.stroke();
    }
    for (let i = 0; i < 26; i++) { c.fillStyle = ["#fff3b0", "#ffd1e8", "#d8f0ff"][i % 3]; c.beginPath(); c.arc(dice() * room.w, dice() * room.h, 4, 0, 7); c.fill(); }
  } else {
    for (let y = 0; y < room.h; y += 64) for (let x = -((y / 64) % 2) * 40; x < room.w; x += 80) {
      const left = Math.max(0, x), wide = Math.min(room.w, x + 80) - left;
      if (wide < 6) continue;
      c.fillStyle = shade(dice() < 0.5 ? look.floor : look.floor2, (dice() - 0.5) * 0.09);
      roundBox(c, left + 1.5, y + 1.5, wide - 3, Math.min(64, room.h - y) - 3, 9);
      c.fill();
      if (dice() < 0.12) { c.strokeStyle = look.crack; c.lineWidth = 2; c.beginPath(); c.moveTo(left + 14, y + 12); c.lineTo(left + wide * 0.5, y + 28); c.lineTo(left + wide * 0.6, y + 50); c.stroke(); }
    }
    for (let i = 0; i < room.w / 60; i++) { // moss and little mushrooms along the edges
      const x = dice() * room.w, y = dice() < 0.5 ? dice() * 40 : room.h - dice() * 40;
      c.fillStyle = "rgba(120,190,110,.35)";
      c.beginPath(); c.ellipse(x, y, 16 + dice() * 26, 8 + dice() * 8, 0, 0, 7); c.fill();
      if (dice() < 0.4) { c.fillStyle = "#f3e6d0"; c.fillRect(x - 2, y - 8, 4, 8); c.fillStyle = "#e86a5c"; c.beginPath(); c.arc(x, y - 8, 7, Math.PI, 0); c.fill(); }
    }
  }
  // A soft shadow under the back wall
  const under = c.createLinearGradient(0, 0, 0, 46);
  under.addColorStop(0, "rgba(20,10,30,.45)");
  under.addColorStop(1, "rgba(20,10,30,0)");
  c.fillStyle = under;
  c.fillRect(0, 0, room.w, 46);
  // Water sits flat on the floor
  for (const [x, y, w, h, kind] of room.blocks) {
    if (kind !== "water") continue;
    c.fillStyle = look.crack; roundBox(c, x - 6, y - 6, w + 12, h + 12, 26); c.fill();
    c.fillStyle = room.look === "slime" ? "#4fd0a5" : "#4aa3c7"; roundBox(c, x, y, w, h, 22); c.fill();
    c.fillStyle = "rgba(255,255,255,.28)";
    for (let i = 0; i < (w * h) / 5200; i++) { roundBox(c, x + 14 + dice() * (w - 50), y + 12 + dice() * (h - 24), 18 + dice() * 18, 4, 2); c.fill(); }
  }
  // Lanterns and their light
  for (let x = 130; x < room.w; x += 260) {
    c.fillStyle = ink; c.fillRect(x - 3, -66, 6, 16);
    c.fillStyle = `rgb(${look.glow})`; roundBox(c, x - 10, -52, 20, 26, 7); c.fill();
    c.strokeStyle = ink; c.lineWidth = 3; c.stroke();
    const light = c.createRadialGradient(x, -30, 10, x, 10, 230);
    light.addColorStop(0, `rgba(${look.glow},.38)`);
    light.addColorStop(1, `rgba(${look.glow},0)`);
    c.globalCompositeOperation = "lighter"; c.fillStyle = light; c.fillRect(x - 230, -78, 460, 330); c.globalCompositeOperation = "source-over";
  }
  // Side walls look like the top of a wall
  c.fillStyle = shade(look.wallTop, 0.1);
  c.fillRect(-20, -78, 20, room.h + 98);
  c.fillRect(room.w, -78, 20, room.h + 98);
  c.fillRect(-20, room.h, room.w + 40, 20);
  paintedFloor = canvas;
  return canvas;
}

function drawExit(c, view, time) {
  if (view.dungeon.yard) return;
  const { room } = view, y = room.h / 2, open = view.phase === "clear";
  c.fillStyle = open ? "#ffe9a8" : "#120c1c";
  roundBox(c, room.w - 6, y - 62, 80, 124, 14); c.fill();
  if (open) {
    const light = c.createRadialGradient(room.w, y, 10, room.w, y, 230);
    light.addColorStop(0, "rgba(255,225,130,.75)"); light.addColorStop(1, "rgba(255,225,130,0)");
    c.fillStyle = light; c.fillRect(room.w - 230, y - 230, 300, 460);
    c.strokeStyle = "#fff6d0"; c.lineWidth = 5; c.setLineDash([16, 12]); c.lineDashOffset = -time * 40;
    c.beginPath(); c.arc(room.w, y, tune.door.reach, Math.PI / 2, -Math.PI / 2); c.stroke(); c.setLineDash([]);
  } else {
    c.strokeStyle = "#7d5a3c"; c.lineWidth = 9;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(room.w - 4, y + i * 24); c.lineTo(room.w + 60, y + i * 24); c.stroke(); }
  }
}

const blockHeight = { crate: 34, wall: 48 };
function drawBlock(c, [x, y, w, h, kind], look) {
  const tall = blockHeight[kind];
  c.fillStyle = "rgba(20,10,30,.3)"; roundBox(c, x - 4, y + 6, w + 14, h + 4, 10); c.fill();
  const front = kind === "crate" ? "#9a6b3f" : look.wall, top = kind === "crate" ? "#c08a52" : shade(look.wallTop, 0.22);
  c.lineWidth = 3; c.strokeStyle = ink;
  c.fillStyle = front; roundBox(c, x, y + h - tall - 6, w, tall + 6, 7); c.fill(); c.stroke();
  c.fillStyle = top; roundBox(c, x, y - tall, w, h, 7); c.fill(); c.stroke();
  c.strokeStyle = kind === "crate" ? "#7a5230" : "rgba(0,0,0,.18)"; c.lineWidth = 2.5; c.beginPath();
  if (kind === "crate") {
    c.moveTo(x + 8, y - tall + 8); c.lineTo(x + w - 8, y - tall + h - 8); c.moveTo(x + w - 8, y - tall + 8); c.lineTo(x + 8, y - tall + h - 8);
    c.moveTo(x + 4, y + h - tall / 2); c.lineTo(x + w - 4, y + h - tall / 2);
  } else for (let i = x + 30; i < x + w - 8; i += 36) { c.moveTo(i, y + h - tall + 4); c.lineTo(i, y + h - 4); }
  c.stroke();
}
function drawChest(c, chest, time) {
  const { x, y } = chest;
  c.fillStyle = "rgba(20,10,30,.35)"; c.beginPath(); c.ellipse(x, y + 4, 40, 14, 0, 0, 7); c.fill();
  if (!chest.open) { c.fillStyle = `rgba(255,225,120,${0.25 + Math.sin(time * 4) * 0.1})`; c.beginPath(); c.arc(x, y - 16, 58, 0, 7); c.fill(); }
  c.strokeStyle = ink; c.lineWidth = 3;
  c.fillStyle = "#9c5a34"; roundBox(c, x - 34, y - 28, 68, 32, 6); c.fill(); c.stroke();
  c.fillStyle = chest.open ? "#5d3420" : "#b86f40"; roundBox(c, x - 34, y - (chest.open ? 58 : 46), 68, chest.open ? 26 : 24, [14, 14, 4, 4]); c.fill(); c.stroke();
  c.fillStyle = "#ffd24a"; c.fillRect(x - 6, y - 32, 12, 14); c.strokeRect(x - 6, y - 32, 12, 14);
  if (chest.open) { c.fillStyle = "#ffe48a"; c.beginPath(); c.ellipse(x, y - 30, 26, 7, 0, 0, 7); c.fill(); }
}
