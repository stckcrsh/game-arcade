// ===== MOVING: walking, walls and finding a way around =====
// This file has no screen and no internet in it. Friends' phones use it too, to guess their own steps.
const pushFade = Math.exp(-4.5 * tickSeconds); // a push gets weaker every tick

function limit(value, low, high) { return Math.max(low, Math.min(high, value)); }
function farApart(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function angleGap(a, b) { return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); }

// Slide a round thing out of blocks and back inside the room.
function keepInRoom(room, thing, radius) {
  for (const [bx, by, bw, bh] of room.blocks) {
    const nearX = limit(thing.x, bx, bx + bw), nearY = limit(thing.y, by, by + bh);
    const dx = thing.x - nearX, dy = thing.y - nearY, far = Math.hypot(dx, dy);
    if (far >= radius) continue;
    if (far > 0.001) {
      thing.x = nearX + (dx / far) * radius;
      thing.y = nearY + (dy / far) * radius;
      continue;
    }
    // The middle is inside the block, so leave by the closest side.
    const ways = [[thing.x - bx, -1, 0], [bx + bw - thing.x, 1, 0], [thing.y - by, 0, -1], [by + bh - thing.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
    thing.x += ways[1] * (ways[0] + radius);
    thing.y += ways[2] * (ways[0] + radius);
  }
  thing.x = limit(thing.x, radius, room.w - radius);
  thing.y = limit(thing.y, radius, room.h - radius);
}

// One tick of walking. "speed" already includes everything that slows you down.
function walkStep(room, thing, moveX, moveY, speed, radius) {
  const stepX = (moveX * speed + thing.pushX) * tickSeconds, stepY = (moveY * speed + thing.pushY) * tickSeconds;
  // Fast things take small steps so they can't jump through a thin wall.
  const steps = Math.ceil(Math.hypot(stepX, stepY) / 14) || 1;
  for (let i = 0; i < steps; i++) {
    thing.x += stepX / steps;
    thing.y += stepY / steps;
    keepInRoom(room, thing, radius);
  }
  thing.pushX *= pushFade;
  thing.pushY *= pushFade;
  if (Math.hypot(thing.pushX, thing.pushY) < 8) thing.pushX = thing.pushY = 0;
}

// Does a straight line hit a block? Water doesn't count, because arrows fly over it.
function lineBlocked(room, x1, y1, x2, y2, countWater = false) {
  const dx = x2 - x1, dy = y2 - y1;
  return room.blocks.some(([bx, by, bw, bh, kind]) => {
    if (kind === "water" && !countWater) return false;
    let from = 0, to = 1;
    for (const [start, change, low, high] of [[x1, dx, bx, bx + bw], [y1, dy, by, by + bh]]) {
      if (Math.abs(change) < 0.0001) { if (start < low || start > high) return false; continue; }
      const a = (low - start) / change, b = (high - start) / change;
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    return from < to;
  });
}

// ----- Finding a way around walls -----
// Pour "water" out from the hero over a grid. Each square remembers how far it flowed,
// and a monster just walks downhill.
const gridSize = 50;
function openSquares(room) {
  if (room.open) return room.open;
  const across = Math.ceil(room.w / gridSize), down = Math.ceil(room.h / gridSize), free = [];
  for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
    const cx = (x + 0.5) * gridSize, cy = (y + 0.5) * gridSize;
    free.push(!room.blocks.some(([bx, by, bw, bh]) => cx > bx - 20 && cx < bx + bw + 20 && cy > by - 20 && cy < by + bh + 20));
  }
  room.open = { across, down, free };
  return room.open;
}
function squareOf(room, x, y) {
  const { across, down } = openSquares(room);
  return limit(Math.floor(y / gridSize), 0, down - 1) * across + limit(Math.floor(x / gridSize), 0, across - 1);
}
function flowFrom(room, target) {
  const { across, down, free } = openSquares(room), far = new Array(across * down).fill(Infinity);
  const start = squareOf(room, target.x, target.y), line = [start];
  far[start] = 0;
  for (let i = 0; i < line.length; i++) {
    const at = line[i], x = at % across, y = Math.floor(at / across);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const next = ny * across + nx;
      if (nx < 0 || ny < 0 || nx >= across || ny >= down || !free[next] || far[next] < Infinity) continue;
      far[next] = far[at] + 1;
      line.push(next);
    }
  }
  return far;
}
function downhill(room, far, from) {
  const { across, down } = openSquares(room), here = squareOf(room, from.x, from.y), x = here % across, y = Math.floor(here / across);
  let best = null, bestFar = Infinity;
  for (let ny = y - 1; ny <= y + 1; ny++) for (let nx = x - 1; nx <= x + 1; nx++) {
    if (nx < 0 || ny < 0 || nx >= across || ny >= down || (nx === x && ny === y)) continue;
    // No cutting corners between two blocked squares.
    if (nx !== x && ny !== y && (far[y * across + nx] === Infinity || far[ny * across + x] === Infinity)) continue;
    const score = far[ny * across + nx] + (nx !== x && ny !== y ? 0.4 : 0);
    if (score < bestFar) { bestFar = score; best = [nx, ny]; }
  }
  if (!best || bestFar === Infinity) return null;
  return Math.atan2((best[1] + 0.5) * gridSize - from.y, (best[0] + 0.5) * gridSize - from.x);
}
