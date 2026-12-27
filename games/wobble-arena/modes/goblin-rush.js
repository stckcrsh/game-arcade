// ===== GOBLIN RUSH: help goblins carry sacks to the other team's gate =====
// A goblin starts in the middle. Stand near it to get it on your team. Then it
// walks to the other team's gate by itself. Goblins wobble just like players do.
const goblinJobs = { waiting: 0, marching: 1, dazed: 2, fetching: 3, goingHome: 4 };

addMode({
  id: "goblin", name: "Goblin Rush", emoji: "💰", arena: "goblinLane", teams: 2,
  players: { min: 2, max: 4 },
  gear: goblinRush.gear,
  how: "Stand by a goblin to win it over. Guard it on the way to the other gate. " + goblinRush.winScore + " sacks wins!",

  createState() { return { goblins: [], loose: {}, nextGoblin: goblinRush.firstGoblin }; },
  onStart(tools) { tools.clock.left = goblinRush.matchSeconds; },

  onTick(tools, seconds) {
    const { state } = tools;
    state.nextGoblin -= seconds;
    // Count sacks, not goblins, because a sack can be loose without its goblin.
    if (state.nextGoblin <= 0 && tools.items.filter((i) => i.kind === "supply").length < goblinRush.mostGoblins) {
      spawnGoblin(tools);
      state.nextGoblin = goblinRush.spawnEvery;
    }
    for (const goblin of [...state.goblins]) runGoblin(tools, goblin, seconds);
    fadeLooseSacks(tools, seconds);
    runClock(tools, seconds);
  },

  onNews(tools, news) {
    const goblin = tools.state.goblins.find((g) => g.id === news.who);
    if (!goblin) return;
    if (news.type === "Dropped") {
      goblin.job = goblinJobs.dazed;
      goblin.wait = goblinRush.dazedSeconds;
      goblin.sack = news.item;
    }
    if (news.type === "FellOut") poofGoblin(tools, goblin);
  },

  getInteraction(tools, fighter) {
    const sack = tools.item(fighter.holding);
    if (sack) {
      const gate = tools.spots.goals[1 - fighter.team];
      return sack.kind === "supply" && nearGate(fighter, gate) ? { id: "deliver", label: "DELIVER", target: 0 } : null;
    }
    const loose = tools.items.find((i) => i.kind === "supply" && tools.canGrab(fighter, i));
    return loose ? { id: "grab-sack", label: "GRAB", target: loose.id } : null;
  },
  doInteraction(tools, fighter, offer) {
    if (offer.id === "grab-sack") tools.grab(fighter, tools.item(offer.target));
    if (offer.id === "deliver") deliver(tools, fighter);
  },

  getResult(tools) { return clockResult(tools, goblinRush); },
  getPublicState(tools) {
    return {
      goal: goblinRush.winScore,
      goblins: tools.state.goblins.map((g) => [g.id, g.job, Math.round(g.claim * 100) / 100, g.claimTeam, g.stuck ? 1 : 0]),
      next: Math.ceil(Math.max(0, tools.state.nextGoblin)),
    };
  },

  markers(view) {
    return view.items.filter((i) => i.kind === "supply").map((sack) => {
      const carrier = view.fighters.find((f) => f.id === sack.holder);
      const team = carrier ? carrier.team : neutralTeam;
      return { x: sack.x, y: sack.y, z: sack.z, color: team >= 0 ? teamColors[team].color : "#ffffff", text: team >= 0 ? teamColors[team].mark : "?" };
    });
  },

  robotGoal(tools, me) {
    const gate = tools.spots.goals[1 - me.team];
    if (me.holding && me.holdingKind === "supply") {
      return { x: gate.x + gate.w / 2, y: gate.y + gate.h / 2, close: 0, useLabel: "DELIVER" };
    }
    // Go to the sack that is closest. Even robots chase, odd robots guard.
    const sacks = tools.items.filter((i) => i.kind === "supply").map((sack) => {
      const goblin = tools.fighter(sack.holder);
      const team = goblin ? goblin.team : neutralTeam;
      const far = Math.hypot(sack.x - me.x, sack.y - me.y);
      return { sack, team, far: far + (team === me.team ? 260 : 0) };
    }).sort((a, b) => a.far - b.far);
    if (!sacks.length) return { ...tools.spots.treasure, close: 90 };
    const { sack, team } = sacks[0];
    return { x: sack.x, y: sack.y, close: team === neutralTeam && sack.holder ? 60 : team === me.team ? 70 : sack.holder ? 45 : 0, useLabel: "GRAB" };
  },
});

function nearGate(thing, gate) {
  return thing.x > gate.x - 40 && thing.x < gate.x + gate.w + 40 && thing.y > gate.y - 30 && thing.y < gate.y + gate.h + 30;
}

function spawnGoblin(tools) {
  const { x, y } = tools.spots.treasure;
  const side = tools.roll() * 60 - 30;
  const body = tools.addFighter("goblin", x, y + side, neutralTeam);
  const sack = tools.addItem("supply", x, y + side);
  tools.grab(body, sack);
  tools.state.goblins.push({ id: body.id, job: goblinJobs.waiting, claim: 0, claimTeam: -1, stuck: false, wait: 0, sack: sack.id, think: 0, step: null });
  tools.tell("Goblin", { x, y });
}

function runGoblin(tools, goblin, seconds) {
  const body = tools.fighter(goblin.id);
  const sack = tools.item(goblin.sack);
  body.input.x = body.input.y = 0;
  if (goblin.job === goblinJobs.waiting) { claimGoblin(tools, goblin, body, seconds); return; }

  if (goblin.job === goblinJobs.marching) {
    const gate = tools.spots.goals[1 - body.team];
    if (nearGate(body, { x: gate.x + 40, y: gate.y, w: gate.w - 80, h: gate.h })) { deliver(tools, body); poofGoblin(tools, goblin); return; }
    walkTo(tools, goblin, body, { x: gate.x + gate.w / 2, y: gate.y + gate.h / 2 }, seconds);
  }
  if (goblin.job === goblinJobs.dazed) {
    goblin.wait -= seconds;
    if (goblin.wait <= 0) goblin.job = sack && !sack.holder ? goblinJobs.fetching : goblinJobs.goingHome;
  }
  if (goblin.job === goblinJobs.fetching) {
    if (!sack || sack.holder) { goblin.job = goblinJobs.goingHome; return; }
    if (tools.canGrab(body, sack) && tools.grab(body, sack)) { goblin.job = goblinJobs.marching; return; }
    walkTo(tools, goblin, body, sack, seconds);
  }
  if (goblin.job === goblinJobs.goingHome) {
    const home = tools.spots.treasure;
    if (Math.hypot(home.x - body.x, home.y - body.y) < 50) poofGoblin(tools, goblin);
    else walkTo(tools, goblin, body, home, seconds);
  }
}

// One team alone fills the claim bar. If both teams are close, it waits.
function claimGoblin(tools, goblin, body, seconds) {
  const near = [0, 1].map((team) => tools.players.some((p) =>
    p.team === team && tools.isActive(p) && p.down <= 0 && Math.hypot(p.x - body.x, p.y - body.y) < goblinRush.claimRange));
  goblin.stuck = near[0] && near[1];
  if (goblin.stuck) return;
  if (!near[0] && !near[1]) { goblin.claim = Math.max(0, goblin.claim - seconds); return; }
  const team = near[0] ? 0 : 1;
  if (goblin.claimTeam !== team) { goblin.claimTeam = team; goblin.claim = 0; }
  goblin.claim += seconds;
  if (goblin.claim < goblinRush.claimSeconds) return;
  body.team = team;
  goblin.job = goblinJobs.marching;
  tools.tell("Claimed", { x: body.x, y: body.y, team });
}

function walkTo(tools, goblin, body, goal, seconds) {
  goblin.think -= seconds;
  if (goblin.think <= 0 || !goblin.step) { goblin.step = tools.nextStep(body, goal); goblin.think = 0.3; }
  const dx = goblin.step.x - body.x, dy = goblin.step.y - body.y, far = Math.hypot(dx, dy) || 1;
  body.input.x = dx / far;
  body.input.y = dy / far;
}

function deliver(tools, fighter) {
  const sack = tools.item(fighter.holding);
  // Check the gate again here, so nobody can score from far away.
  if (!sack || sack.kind !== "supply" || !nearGate(fighter, tools.spots.goals[1 - fighter.team])) return;
  tools.removeItem(sack);
  tools.addPoints(fighter.team, 1);
  tools.tell("Delivered", { x: fighter.x, y: fighter.y, team: fighter.team });
}

function poofGoblin(tools, goblin) {
  const body = tools.fighter(goblin.id);
  tools.tell("Poof", { x: body.x, y: body.y });
  tools.state.goblins = tools.state.goblins.filter((g) => g !== goblin);
  const lost = tools.item(body.holding); // still holding it, so it goes too
  if (lost) tools.removeItem(lost);
  tools.removeFighter(body);
}

function fadeLooseSacks(tools, seconds) {
  const { loose } = tools.state;
  for (const sack of tools.items.filter((i) => i.kind === "supply")) {
    loose[sack.id] = sack.holder ? 0 : (loose[sack.id] || 0) + seconds;
    if (loose[sack.id] > goblinRush.looseSackSeconds) {
      tools.tell("Poof", { x: sack.x, y: sack.y });
      tools.removeItem(sack);
    }
  }
  for (const id in loose) if (!tools.item(Number(id))) delete loose[id];
}
