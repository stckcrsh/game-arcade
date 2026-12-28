// ===== STATS: counting what happens, to help us tune the fighting =====
// These are for the people making the game. They are never points, and they never change
// the match. Tap the clock on the host's phone to see them.
function createStats() { return { players: new Map(), waiting: [] }; }

function statsFor(stats, id) {
  if (!stats.players.has(id)) {
    stats.players.set(id, { tries: 0, hits: 0, misses: 0, tooSoon: 0, dodges: 0, charges: 0, lostCharges: 0, knockdowns: 0,
      pushed: 0, pushes: 0, stuck: 0, time: 0, sameSpot: 0, worstSameSpot: 0, spot: null });
  }
  return stats.players.get(id);
}

// Call this once after every stepWorld, before the news is cleared.
function countStats(stats, world) {
  if (world.countdown > 0) return;
  const count = (id, what) => { if (id) statsFor(stats, id)[what]++; };
  for (const n of world.news) {
    if (n.type === "Swing") count(n.who, "tries");
    if (n.type === "Missed") count(n.who, "misses");
    if (n.type === "TooSoon") count(n.who, "tooSoon");
    if (n.type === "Dodged") count(n.who, "dodges");
    if (n.type === "Charged") count(n.who, "charges");
    if (n.type === "ChargeLost" || n.type === "Fizzle") count(n.who, "lostCharges");
    if (n.type === "Knockdown") count(n.who, "knockdowns");
    if (n.type !== "Impact" || !n.by) continue;
    count(n.by, "hits");
    stats.waiting.push({ ...n, at: world.time + 0.6 }); // see how far they went a moment later
    const me = findFighter(world, n.by), mine = statsFor(stats, n.by);
    if (!me) continue;
    // Landing hit after hit from one spot is exactly what we don't want.
    mine.sameSpot = mine.spot && Math.hypot(me.x - mine.spot.x, me.y - mine.spot.y) < 40 ? mine.sameSpot + 1 : 1;
    mine.spot = { x: me.x, y: me.y };
    mine.worstSameSpot = Math.max(mine.worstSameSpot, mine.sameSpot);
  }
  for (const n of stats.waiting.filter((w) => w.at <= world.time)) {
    const f = findFighter(world, n.who), by = statsFor(stats, n.by);
    if (f && f.out <= 0) { by.pushed += Math.hypot(f.x - n.x, f.y - n.y); by.pushes++; }
  }
  stats.waiting = stats.waiting.filter((w) => w.at > world.time);
  for (const f of world.fighters) {
    if (f.kind !== "player" || f.gone || f.out > 0) continue;
    const s = statsFor(stats, f.id);
    s.time += tickSeconds;
    if (!canAct(f)) s.stuck += tickSeconds;
  }
}

function describeStats(stats, world, nameOf) {
  return world.fighters.filter((f) => f.kind === "player").map((f) => {
    const s = statsFor(stats, f.id);
    return `${nameOf(f)}: ${s.tries} swings, ${s.hits} hits, ${s.misses} missed, ${s.tooSoon} too soon, ${s.dodges} dodged, ${s.charges} held (${s.lostCharges} lost), ` +
      `push ${Math.round(s.pushed / (s.pushes || 1))}, same spot ${s.worstSameSpot}, stuck ${Math.round(s.stuck / (s.time || 1) * 100)}%`;
  }).join("\n");
}
