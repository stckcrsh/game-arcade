// ===== PATHS: how goblins and robots find their way around walls and goo =====
// We put a dot near every corner of every box, then hop from dot to dot.
const pathRoom = 32; // how far to stay away from things
const pathDots = new Map(); // arena -> { dots, links }, worked out once

function pathBoxes(arena) { return [...arena.walls, ...arena.pits]; }

function lineHitsBox(ax, ay, bx, by, box, room) {
  // Trims the line against each side of the box. If anything is left, it hits.
  let from = 0, to = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [step, low, high] of [
    [dx, box.x - room - ax, box.x + box.w + room - ax], [dy, box.y - room - ay, box.y + box.h + room - ay],
  ]) {
    if (Math.abs(step) < 0.0001) { if (low > 0 || high < 0) return false; continue; }
    from = Math.max(from, Math.min(low / step, high / step));
    to = Math.min(to, Math.max(low / step, high / step));
  }
  return from < to;
}

function clearPath(arena, a, b) {
  const start = (box) => a.x > box.x - pathRoom && a.x < box.x + box.w + pathRoom && a.y > box.y - pathRoom && a.y < box.y + box.h + pathRoom;
  // If we already touch a box, only its real edges count. Otherwise we would be stuck there.
  return !pathBoxes(arena).some((box) => lineHitsBox(a.x, a.y, b.x, b.y, box, start(box) ? 4 : pathRoom));
}

function getDots(arena) {
  if (pathDots.has(arena)) return pathDots.get(arena);
  const gap = pathRoom + 6;
  const dots = [];
  for (const box of pathBoxes(arena)) {
    for (const x of [box.x - gap, box.x + box.w + gap]) {
      for (const y of [box.y - gap, box.y + box.h + gap]) {
        const inside = x > 28 && y > 28 && x < arena.width - 28 && y < arena.height - 28;
        const blocked = pathBoxes(arena).some((b) => x > b.x - pathRoom && x < b.x + b.w + pathRoom && y > b.y - pathRoom && y < b.y + b.h + pathRoom);
        if (inside && !blocked) dots.push({ x, y });
      }
    }
  }
  const links = dots.map((a) => dots.map((b) => a !== b && clearPath(arena, a, b)));
  pathDots.set(arena, { dots, links });
  return pathDots.get(arena);
}

// The next spot to walk to on the shortest way from a to b.
function nextStep(arena, a, b) {
  if (clearPath(arena, a, b)) return b;
  const { dots, links } = getDots(arena);
  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  // Work backward from the goal, so the first dot we can see is the one to walk to.
  const cost = dots.map((dot) => (clearPath(arena, b, dot) ? far(dot, b) : Infinity));
  const done = dots.map(() => false);
  for (let n = 0; n < dots.length; n++) {
    let best = -1;
    for (let i = 0; i < dots.length; i++) if (!done[i] && cost[i] < Infinity && (best < 0 || cost[i] < cost[best])) best = i;
    if (best < 0) break;
    done[best] = true;
    for (let i = 0; i < dots.length; i++) {
      if (links[best][i]) cost[i] = Math.min(cost[i], cost[best] + far(dots[best], dots[i]));
    }
  }
  let choice = b, bestCost = Infinity;
  dots.forEach((dot, i) => {
    const total = cost[i] + far(a, dot);
    if (total < bestCost && far(a, dot) > 6 && clearPath(arena, a, dot)) { choice = dot; bestCost = total; }
  });
  return choice;
}
